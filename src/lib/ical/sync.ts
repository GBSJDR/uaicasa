import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { dailyAvailability } from '../domain/availability';
import { addDays, diffDays, localInstant, todayInSaoPaulo } from '../domain/dates';
import type { Hold, PropertyConfig } from '../domain/types';
import { parseTstzRange } from '../data/pgRange';
import { buildICS, daysToRanges, parseICS } from './ics';
import { notifyHosts } from '../notify/whatsapp';
import { msgAirbnb } from '../notify/messages';

const MIN = 60_000;
const tag = (channel: string) => `ical:${channel}`;

async function propertyConfig(db: SupabaseClient, propertyId: string): Promise<PropertyConfig> {
  const { data: p } = await db.from('properties').select('*').eq('id', propertyId).single();
  const hhmm = (t: string) => t.slice(0, 5);
  return {
    id: p.id, slug: p.slug, name: p.name, maxGuestsStay: p.max_guests_stay, maxGuestsEvent: p.max_guests_event,
    checkinTime: hhmm(p.checkin_time), checkoutTime: hhmm(p.checkout_time), defaultMinNights: p.default_min_nights,
    eventStartTime: hhmm(p.event_start_time), eventEndTime: hhmm(p.event_end_time), loudMusicUntil: hhmm(p.loud_music_until),
    eventMinLeadDays: p.event_min_lead_days, bufferAfterStayMin: p.buffer_after_stay_min,
    bufferBeforeEventMin: p.buffer_before_event_min, bufferAfterEventMin: p.buffer_after_event_min, maxAdvanceDays: p.max_advance_days,
  };
}

/** .ics com as noites ocupadas no UaiCasa (reservas, festas com preparo/limpeza, bloqueios), sem reimportar o próprio canal. */
export async function exportCalendar(db: SupabaseClient, token: string): Promise<string | null> {
  const { data: feed } = await db.from('ical_feeds').select('property_id, channel').eq('export_token', token).maybeSingle();
  if (!feed) return null;
  const property = await propertyConfig(db, feed.property_id);
  const { data: occ } = await db.from('occupancy').select('period, reason').eq('property_id', feed.property_id).eq('active', true);
  const holds: Hold[] = (occ ?? [])
    .filter((o) => o.reason !== tag(feed.channel)) // não devolve ao Airbnb o que veio dele
    .map((o) => ({ ...parseTstzRange(o.period), kind: 'booking' }));
  const today = todayInSaoPaulo();
  const busy = dailyAvailability(addDays(today, -1), addDays(today, 540), property, holds).filter((d) => !d.nightFree).map((d) => d.date);
  const ranges = daysToRanges(busy).map((r) => ({ ...r, uid: `${feed.channel}-${r.start}-${r.end}` }));
  return buildICS(ranges, { name: 'UaiCasa', stamp: new Date() });
}

export interface ImportResult { channel: string; events: number; added: number; updated: number; removed: number; removedNotify?: number; conflicts: string[]; error?: string; addedList?: { start: string; end: string; summary: string }[] }

/** O Airbnb exporta um "Airbnb (Not available)" no fim da janela de reservas (~1 ano), que anda 1 dia por dia. Não é reserva nem bloqueio do anfitrião. */
export const WINDOW_MARKER_DAYS = 300;
export function isWindowMarker(e: { summary: string; start: string }, today: string): boolean {
  return /not available/i.test(e.summary) && diffDays(today, e.start) > WINDOW_MARKER_DAYS;
}

/** Lê o calendário do canal (ex.: Airbnb) e bloqueia as datas no UaiCasa. */
export async function importFeed(db: SupabaseClient, feed: { id: string; property_id: string; channel: string; import_url: string }): Promise<ImportResult> {
  const res: ImportResult = { channel: feed.channel, events: 0, added: 0, updated: 0, removed: 0, conflicts: [], addedList: [] };
  try {
    const r = await fetch(feed.import_url, { cache: 'no-store', signal: AbortSignal.timeout(20_000), headers: { 'User-Agent': 'UaiCasa-iCal/1.0' } });
    if (!r.ok) throw new Error(`HTTP ${r.status} ao ler o calendário`);
    const text = await r.text();
    if (!text.includes('BEGIN:VCALENDAR')) throw new Error('O link não devolveu um calendário iCal');

    const property = await propertyConfig(db, feed.property_id);
    const today = todayInSaoPaulo();
    // Ignora o marcador de "fim da janela de reservas" do Airbnb (anda 1 dia por dia, ~1 ano à frente)
    const events = parseICS(text).filter((e) => e.end > today && !isWindowMarker(e, today));
    res.events = events.length;

    const { data: existing } = await db.from('occupancy').select('id, external_uid, period, active')
      .eq('property_id', feed.property_id).eq('kind', 'ical_import').eq('reason', tag(feed.channel));
    const byUid = new Map((existing ?? []).map((o) => [o.external_uid as string, o]));
    const seen = new Set(events.map((e) => e.uid));

    // 1º libera o que saiu do canal (cancelado/alterado) — antes de gravar o novo, para não acusar falso conflito
    let removedNear = 0;
    const horizon = Date.parse(addDays(today, WINDOW_MARKER_DAYS) + 'T00:00:00-03:00');
    for (const o of existing ?? []) {
      if (o.active && !seen.has(o.external_uid as string)) {
        await db.from('occupancy').update({ active: false }).eq('id', o.id);
        res.removed++;
        if (parseTstzRange(o.period).start < horizon) removedNear++;
      }
    }

    // 2º grava o que é novo ou mudou
    for (const e of events) {
      const start = new Date(localInstant(e.start, property.checkinTime)).toISOString();
      const end = new Date(localInstant(e.end, property.checkoutTime) + property.bufferAfterStayMin * MIN).toISOString();
      const period = `[${start},${end})`;
      const cur = byUid.get(e.uid);
      if (cur) {
        const same = cur.active && Math.abs(parseTstzRange(cur.period).start - Date.parse(start)) < 1000 && Math.abs(parseTstzRange(cur.period).end - Date.parse(end)) < 1000;
        if (same) continue;
        const { error } = await db.from('occupancy').update({ period, active: true }).eq('id', cur.id);
        if (error) res.conflicts.push(`${e.start} a ${e.end}`); else res.updated++;
      } else {
        const { error } = await db.from('occupancy').insert({
          property_id: feed.property_id, kind: 'ical_import', period, active: true, reason: tag(feed.channel), external_uid: e.uid,
        });
        if (error) res.conflicts.push(`${e.start} a ${e.end}`); else { res.added++; res.addedList!.push(e); }
      }
    }
    res.removedNotify = removedNear;
  } catch (e) {
    res.error = (e as Error).message;
  }
  const { data: prev } = await db.from('ical_feeds').select('last_conflicts').eq('id', feed.id).maybeSingle();
  const prevConflicts = new Set((prev?.last_conflicts ?? '').split('; ').filter(Boolean));
  await db.from('ical_feeds').update({
    last_synced_at: new Date().toISOString(), last_error: res.error ?? null,
    last_conflicts: res.conflicts.length ? res.conflicts.join('; ') : null,
  }).eq('id', feed.id);
  // Aviso por WhatsApp só do que mudou (conflito avisa só quando muda, para não repetir a cada 10 min)
  const text = msgAirbnb({ added: res.addedList ?? [], removed: res.removedNotify ?? 0, conflicts: res.conflicts.filter((c) => !prevConflicts.has(c)) });
  if (text) notifyHosts(text);
  if (res.conflicts.length) console.error(`iCal ${feed.channel}: conflito com reservas do site em ${res.conflicts.join('; ')}`);
  return res;
}

export async function importAllFeeds(db: SupabaseClient) {
  const { data: feeds } = await db.from('ical_feeds').select('id, property_id, channel, import_url').not('import_url', 'is', null);
  const out: ImportResult[] = [];
  for (const f of feeds ?? []) out.push(await importFeed(db, f as any));
  return out;
}
