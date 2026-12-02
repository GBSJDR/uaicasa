'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/admin/auth';
import { supabaseAdmin } from '@/lib/data/repository';
import { importFeed } from '@/lib/ical/sync';

type Result = { ok: true; msg?: string } | { ok: false; error: string };

export async function saveIcalImport(feedId: string, url: string): Promise<Result> {
  await requireAdmin();
  const u = url.trim();
  if (u && !/^https:\/\/\S+$/i.test(u)) return { ok: false, error: 'Cole o link completo, começando com https://' };
  const db = supabaseAdmin()!;
  const { error } = await db.from('ical_feeds').update({ import_url: u || null }).eq('id', feedId);
  if (error) return { ok: false, error: 'Erro ao salvar o link.' };
  if (!u) {
    await db.from('occupancy').update({ active: false }).eq('kind', 'ical_import').eq('reason', 'ical:airbnb');
    revalidatePath('/admin');
    return { ok: true };
  }
  return syncIcalNow(feedId);
}

export async function syncIcalNow(feedId: string): Promise<Result> {
  await requireAdmin();
  const db = supabaseAdmin()!;
  const { data: f } = await db.from('ical_feeds').select('id, property_id, channel, import_url').eq('id', feedId).single();
  if (!f?.import_url) return { ok: false, error: 'Cole primeiro o link do calendário do Airbnb.' };
  const r = await importFeed(db, f as any);
  revalidatePath('/admin');
  revalidatePath('/');
  if (r.error) return { ok: false, error: `Não consegui ler o calendário: ${r.error}` };
  if (r.conflicts.length) return { ok: false, error: `⚠️ Reserva duplicada! O Airbnb tem datas que já estão vendidas no site: ${r.conflicts.join('; ')}` };
  return { ok: true, msg: `✓ Sincronizado: ${r.events} período(s) do Airbnb (${r.added} novo(s), ${r.removed} liberado(s)).` };
}
