'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { OverrideRow, PricingAdmin, RuleRow, SettingsRow } from '@/lib/admin/pricing';
import { addOverride, deleteOverride, saveRule, saveSettings } from './pricingActions';
import { parseBR } from '@/lib/admin/parseBR';
import { priceForDate } from '@/lib/domain/pricing';
import { addDays, eachDay } from '@/lib/domain/dates';
import type { BookingMode, DateOverride, PricingRule } from '@/lib/domain/types';

const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const fmt = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;
const box = 'rounded-2xl bg-white p-5 ring-1 ring-areia';
const inp = 'focus-ring mt-1 w-full rounded-lg border border-pedra/60 px-3 py-2 text-sm';

const showBR = (v: number | null, money: boolean) =>
  v == null ? '' : money ? v.toLocaleString('pt-BR', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }) : String(v);

function Num({ label, value, onChange, step = '0.01', prefix, hint, optional }: {
  label: string; value: number | null; onChange: (v: number | null) => void; step?: string; prefix?: string; hint?: string; optional?: boolean;
}) {
  const money = step !== '1';
  const [txt, setTxt] = useState(showBR(value, money));
  const parsed = parseBR(txt);
  const invalid = Number.isNaN(parsed) || (!money && parsed != null && !Number.isInteger(parsed));
  return (
    <label className="block text-xs font-medium text-musgo">
      {label}
      <div className="relative">
        {prefix && <span className="pointer-events-none absolute left-3 top-1/2 mt-0.5 -translate-y-1/2 text-sm text-musgo">{prefix}</span>}
        <input
          type="text" inputMode={money ? 'decimal' : 'numeric'}
          value={txt} placeholder={optional ? '—' : undefined}
          onChange={(e) => {
            setTxt(e.target.value);
            const n = parseBR(e.target.value);
            onChange(n == null ? null : n);
          }}
          className={`${inp} ${prefix ? 'pl-9' : ''} ${invalid ? 'border-red-400 bg-red-50' : ''}`}
        />
      </div>
      {invalid ? <span className="mt-0.5 block text-[11px] font-normal text-red-700">Valor inválido</span> : hint && <span className="mt-0.5 block text-[11px] font-normal">{hint}</span>}
    </label>
  );
}

function RuleCard({ rule, onSave, pending }: { rule: RuleRow; onSave: (r: RuleRow) => void; pending: boolean }) {
  const [r, setR] = useState(rule);
  const set = (k: keyof RuleRow) => (v: number | null) => setR((x) => ({ ...x, [k]: v }));
  const stay = r.mode === 'stay';
  return (
    <section className={box}>
      <h3 className={`font-display text-lg ${stay ? 'text-serra-escuro' : 'text-terra'}`}>{stay ? '🛏️ Hospedagem' : '🎉 Eventos / Day use'}</h3>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <Num label={stay ? 'Diária (seg a qui)' : 'Evento (seg a sex)'} prefix="R$" value={r.base} onChange={set('base')} />
        <Num label={stay ? 'Diária sex e sáb' : 'Evento sáb e dom'} prefix="R$" value={r.weekend} onChange={set('weekend')} optional hint="Vazio = mesmo valor" />
        <Num label="Taxa de limpeza" prefix="R$" value={r.cleaning} onChange={set('cleaning')} />
        <Num label="Caução (reembolsável)" prefix="R$" value={r.deposit} onChange={set('deposit')} />
        <Num label={stay ? 'Hóspedes inclusos' : 'Convidados inclusos'} step="1" value={r.included} onChange={(v) => set('included')(v ?? 1)} />
        <Num label={stay ? 'Hóspede extra (por noite)' : 'Convidado extra'} prefix="R$" value={r.extraGuest} onChange={set('extraGuest')} />
        {!stay && <Num label="Hora extra" prefix="R$" value={r.extraHour} onChange={set('extraHour')} />}
        <Num label="Sinal no PIX (%)" step="1" value={r.percentNow} onChange={(v) => set('percentNow')(v ?? 50)} hint="Cobrado na reserva; o resto até a entrada" />
      </div>
      <button disabled={pending} onClick={() => onSave(r)} className={`mt-4 w-full rounded-xl px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60 ${stay ? 'bg-serra' : 'bg-terra'}`}>
        {pending ? 'Salvando…' : `Salvar ${stay ? 'hospedagem' : 'eventos'}`}
      </button>
    </section>
  );
}

function SettingsCard({ settings, onSave, pending }: { settings: SettingsRow; onSave: (s: SettingsRow) => void; pending: boolean }) {
  const [s, setS] = useState(settings);
  const n = (k: keyof SettingsRow) => (v: number | null) => setS((x) => ({ ...x, [k]: v ?? 0 }));
  const t = (k: keyof SettingsRow, label: string) => (
    <label className="block text-xs font-medium text-musgo">
      {label}
      <input type="time" value={s[k] as string} onChange={(e) => setS((x) => ({ ...x, [k]: e.target.value }))} className={inp} />
    </label>
  );
  return (
    <section className={box}>
      <h3 className="font-display text-lg">🏡 Regras da casa</h3>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <Num label="Máx. hóspedes" step="1" value={s.maxGuestsStay} onChange={n('maxGuestsStay')} />
        <Num label="Máx. convidados (festa)" step="1" value={s.maxGuestsEvent} onChange={n('maxGuestsEvent')} />
        <Num label="Mínimo de diárias" step="1" value={s.defaultMinNights} onChange={n('defaultMinNights')} />
        <Num label="Antecedência p/ festa (dias)" step="1" value={s.eventMinLeadDays} onChange={n('eventMinLeadDays')} />
        {t('checkinTime', 'Check-in')}
        {t('checkoutTime', 'Check-out')}
        {t('eventStartTime', 'Festa começa')}
        {t('eventEndTime', 'Festa termina')}
        {t('loudMusicUntil', 'Som alto até')}
      </div>
      <button disabled={pending} onClick={() => onSave(s)} className="mt-4 w-full rounded-xl bg-tinta px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{pending ? 'Salvando…' : 'Salvar regras'}</button>
    </section>
  );
}

type PriceMode = 'none' | 'pct_up' | 'pct_down' | 'add' | 'sub' | 'fixed';
const PRICE_MODES: [PriceMode, string][] = [
  ['pct_up', 'Acréscimo em %'], ['pct_down', 'Desconto em %'],
  ['add', 'Acréscimo em R$ por diária'], ['sub', 'Desconto em R$ por diária'],
  ['fixed', 'Valor fixo por diária'], ['none', 'Manter o preço (só regras)'],
];
const EMPTY = {
  label: '', scope: 'stay' as 'stay' | 'event' | 'both', from: '', until: '',
  priceMode: 'pct_up' as PriceMode, valueTxt: '', minNights: null as number | null,
  closedToArrival: false, eventsAllowed: true, priority: 50,
};
const WD = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

/** Converte a linha do formulário no formato do motor de preços */
function toEngineOverride(f: typeof EMPTY, value: number | null): DateOverride {
  const v = value ?? 0;
  return {
    label: f.label || 'Nova data', scope: f.scope, from: f.from, to: addDays(f.until || f.from, 1), priority: f.priority,
    priceCents: f.priceMode === 'fixed' ? Math.round(v * 100) : null,
    priceMultiplier: f.priceMode === 'pct_up' ? 1 + v / 100 : f.priceMode === 'pct_down' ? 1 - Math.min(v, 100) / 100 : null,
    priceDeltaCents: f.priceMode === 'add' ? Math.round(v * 100) : f.priceMode === 'sub' ? -Math.round(v * 100) : null,
  };
}

export default function PricingPanel({ data, run, pending }: { data: PricingAdmin; run: (fn: () => Promise<{ ok: boolean; error?: string }>, msg: string, onOk?: () => void) => void; pending: boolean }) {
  const [f, setF] = useState(EMPTY);
  const value = parseBR(f.valueTxt);
  const valueInvalid = Number.isNaN(value) || (value != null && value < 0);

  // Regras e datas atuais no formato do motor (para mostrar o preço de hoje e o novo)
  const engine = useMemo(() => {
    const rule = (r: RuleRow): PricingRule => ({
      mode: r.mode, basePriceCents: Math.round(r.base * 100), weekendPriceCents: r.weekend == null ? null : Math.round(r.weekend * 100),
      cleaningFeeCents: 0, securityDepositCents: 0, includedGuests: r.included, extraGuestFeeCents: 0, extraHourFeeCents: 0, depositPercentDueNow: r.percentNow,
    });
    const rules = Object.fromEntries(data.rules.map((r) => [r.mode, rule(r)])) as Record<BookingMode, PricingRule>;
    const overrides: DateOverride[] = data.overrides.map((o) => ({
      label: o.label, scope: o.scope, from: o.from, to: addDays(o.until, 1), priority: o.priority,
      priceCents: o.price == null ? null : Math.round(o.price * 100), priceMultiplier: o.multiplier,
      priceDeltaCents: o.delta == null ? null : Math.round(o.delta * 100), minNights: o.minNights,
    }));
    return { rules, overrides };
  }, [data]);

  // Prévia dia a dia: preço atual × preço com a nova data especial
  const preview = useMemo(() => {
    if (!f.from) return null;
    const until = f.until && f.until >= f.from ? f.until : f.from;
    const days = eachDay(f.from, addDays(until, 1));
    if (days.length > 120) return { tooLong: true as const };
    const modes: BookingMode[] = f.scope === 'both' ? ['stay', 'event'] : [f.scope];
    const ov = f.priceMode === 'none' || valueInvalid ? null : toEngineOverride(f, value);
    const withNew = ov ? { ...engine, overrides: [...engine.overrides, ov] } : engine;
    return {
      tooLong: false as const,
      modes,
      rows: days.map((d) => ({
        date: d,
        cells: modes.map((m) => ({ now: priceForDate(d, m, engine), next: priceForDate(d, m, withNew) })),
      })),
    };
  }, [f, value, valueInvalid, engine]);

  const totals = preview && !preview.tooLong
    ? preview.modes.map((_, i) => ({
        now: preview.rows.reduce((s, r) => s + r.cells[i].now.amountCents, 0),
        next: preview.rows.reduce((s, r) => s + r.cells[i].next.amountCents, 0),
      }))
    : [];

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (valueInvalid || (f.priceMode !== 'none' && value == null)) return;
    const v = value ?? 0;
    const o: Omit<OverrideRow, 'id'> = {
      label: f.label, scope: f.scope, from: f.from, until: f.until || f.from,
      price: f.priceMode === 'fixed' ? v : null,
      multiplier: f.priceMode === 'pct_up' ? Math.round((1 + v / 100) * 100) / 100 : f.priceMode === 'pct_down' ? Math.round((1 - v / 100) * 100) / 100 : null,
      delta: f.priceMode === 'add' ? v : f.priceMode === 'sub' ? -v : null,
      minNights: f.scope === 'event' ? null : f.minNights, closedToArrival: f.closedToArrival, eventsAllowed: f.eventsAllowed, priority: f.priority,
    };
    run(() => addOverride(data.settings.id, o), '✓ Data especial salva.', () => setF(EMPTY));
  };

  const fmtC = (c: number) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const modeLabel = (m: BookingMode) => (m === 'stay' ? 'Diária' : 'Evento');

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-3">
        {data.rules.map((r) => <RuleCard key={r.id} rule={r} pending={pending} onSave={(x) => run(() => saveRule(x), '✓ Tarifas salvas — o site já usa os novos valores.')} />)}
        <SettingsCard settings={data.settings} pending={pending} onSave={(s) => run(() => saveSettings(s), '✓ Regras da casa salvas.')} />
      </div>

      <section className={box}>
        <h3 className="font-display text-lg">📅 Datas especiais</h3>
        <p className="text-xs text-musgo">Escolha o período: o sistema mostra o preço atual de cada dia e calcula o novo na hora, conforme o ajuste.</p>

        <form onSubmit={submit} className="mt-4 space-y-4 rounded-xl bg-creme p-4">
          <div className="grid gap-3 sm:grid-cols-6">
            <label className="block text-xs font-medium text-musgo sm:col-span-2">Nome
              <input required value={f.label} onChange={(e) => setF({ ...f, label: e.target.value })} placeholder="Ex.: Carnaval 2027" className={inp} />
            </label>
            <label className="block text-xs font-medium text-musgo">De
              <input type="date" required value={f.from} onChange={(e) => setF({ ...f, from: e.target.value, until: f.until && f.until >= e.target.value ? f.until : e.target.value })} className={inp} />
            </label>
            <label className="block text-xs font-medium text-musgo">Até (inclusive)
              <input type="date" required value={f.until} min={f.from} onChange={(e) => setF({ ...f, until: e.target.value })} className={inp} />
            </label>
            <label className="block text-xs font-medium text-musgo sm:col-span-2">Vale para
              <select value={f.scope} onChange={(e) => setF({ ...f, scope: e.target.value as 'stay' | 'event' | 'both' })} className={inp}>
                <option value="stay">Hospedagem</option><option value="event">Eventos</option><option value="both">Hospedagem e eventos</option>
              </select>
            </label>
            <label className="block text-xs font-medium text-musgo sm:col-span-2">Ajuste do preço
              <select value={f.priceMode} onChange={(e) => setF({ ...f, priceMode: e.target.value as PriceMode })} className={inp}>
                {PRICE_MODES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select>
            </label>
            {f.priceMode !== 'none' && (
              <label className="block text-xs font-medium text-musgo">{f.priceMode.startsWith('pct') ? 'Percentual (%)' : 'Valor (R$)'}
                <input required inputMode="decimal" value={f.valueTxt} onChange={(e) => setF({ ...f, valueTxt: e.target.value })}
                  placeholder={f.priceMode.startsWith('pct') ? '30' : '150,00'} className={`${inp} ${valueInvalid ? 'border-red-400 bg-red-50' : ''}`} />
              </label>
            )}
            {f.scope !== 'event' && <Num label="Mínimo de diárias" step="1" value={f.minNights} onChange={(v) => setF({ ...f, minNights: v })} optional />}
            <div className="flex flex-col justify-end gap-1 text-xs text-musgo sm:col-span-2">
              {f.scope !== 'event' && (
                <label className="flex items-center gap-2"><input type="checkbox" checked={f.closedToArrival} onChange={(e) => setF({ ...f, closedToArrival: e.target.checked })} /> Não permitir check-in nesses dias</label>
              )}
              {f.scope !== 'stay' && (
                <label className="flex items-center gap-2"><input type="checkbox" checked={!f.eventsAllowed} onChange={(e) => setF({ ...f, eventsAllowed: !e.target.checked })} /> Não alugar para festas nesses dias</label>
              )}
            </div>
          </div>

          {/* Prévia */}
          {preview?.tooLong && <p className="text-sm text-terra-escuro">Período muito longo para a prévia (máx. 120 dias).</p>}
          {preview && !preview.tooLong && (
            <div className="overflow-x-auto rounded-xl bg-white p-3 ring-1 ring-areia">
              <table className="w-full min-w-[420px] text-sm">
                <thead className="text-left text-xs uppercase tracking-wide text-musgo">
                  <tr>
                    <th className="py-1.5 font-medium">Dia</th>
                    {preview.modes.map((m) => (
                      <th key={m} colSpan={2} className="py-1.5 text-right font-medium">{modeLabel(m)}: hoje → novo</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-areia">
                  {preview.rows.map((r) => (
                    <tr key={r.date}>
                      <td className="whitespace-nowrap py-1.5">{WD[new Date(r.date + 'T12:00:00Z').getUTCDay()]} {fmt(r.date).slice(0, 5)}</td>
                      {r.cells.map((c, i) => {
                        const up = c.next.amountCents > c.now.amountCents, down = c.next.amountCents < c.now.amountCents;
                        return [
                          <td key={`n${i}`} className="py-1.5 text-right text-musgo">
                            {fmtC(c.now.amountCents)}{c.now.override && <span className="ml-1 text-[10px] text-terra">({c.now.override.label})</span>}
                          </td>,
                          <td key={`x${i}`} className={`py-1.5 pl-3 text-right font-semibold ${up ? 'text-terra' : down ? 'text-serra' : ''}`}>
                            {fmtC(c.next.amountCents)}
                          </td>,
                        ];
                      })}
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-areia font-semibold">
                    <td className="py-2">Total ({preview.rows.length} {preview.rows.length > 1 ? 'dias' : 'dia'})</td>
                    {totals.map((t, i) => [
                      <td key={`tn${i}`} className="py-2 text-right text-musgo">{fmtC(t.now)}</td>,
                      <td key={`tx${i}`} className="py-2 pl-3 text-right">
                        {fmtC(t.next)}
                        {t.next !== t.now && (
                          <span className={`block text-[11px] font-normal ${t.next > t.now ? 'text-terra' : 'text-serra'}`}>
                            {t.next > t.now ? '+' : '−'}{fmtC(Math.abs(t.next - t.now))} ({t.now ? `${t.next > t.now ? '+' : '−'}${Math.abs(Math.round(((t.next - t.now) / t.now) * 1000) / 10).toLocaleString('pt-BR')}%` : '—'})
                          </span>
                        )}
                      </td>,
                    ])}
                  </tr>
                </tfoot>
              </table>
              <p className="mt-2 text-[11px] text-musgo">Valores das diárias/eventos, sem taxa de limpeza e pessoas extras. Se o período já tiver outra data especial, a nova passa a valer.</p>
            </div>
          )}

          <button disabled={pending || valueInvalid} className="w-full rounded-xl bg-serra px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{pending ? 'Salvando…' : 'Salvar data especial'}</button>
        </form>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-musgo">
              <tr>{['Período', 'Nome', 'Vale para', 'Preço', 'Mín.', 'Regras', ''].map((h) => <th key={h} className="py-2 font-medium">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-areia">
              {data.overrides.length === 0 && <tr><td colSpan={7} className="py-4 text-center text-musgo">Nenhuma data especial cadastrada.</td></tr>}
              {data.overrides.map((o) => (
                <tr key={o.id}>
                  <td className="whitespace-nowrap py-2">{fmt(o.from)}{o.until !== o.from && ` → ${fmt(o.until)}`}</td>
                  <td className="py-2">{o.label}</td>
                  <td className="py-2">{o.scope === 'stay' ? 'Hospedagem' : o.scope === 'event' ? 'Eventos' : 'Ambos'}</td>
                  <td className="py-2">{o.price != null ? `${brl(o.price)} fixo` : o.multiplier != null ? `${o.multiplier >= 1 ? '+' : '−'}${Math.abs(Math.round((o.multiplier - 1) * 100))}%` : o.delta != null ? `${o.delta >= 0 ? '+' : '−'}${brl(Math.abs(o.delta))}/dia` : '—'}</td>
                  <td className="py-2">{o.minNights ?? '—'}</td>
                  <td className="py-2 text-xs">{[o.closedToArrival && 'sem check-in', !o.eventsAllowed && 'sem festas'].filter(Boolean).join(', ') || '—'}</td>
                  <td className="py-2 text-right">
                    <button onClick={() => confirm(`Excluir "${o.label}"?`) && run(() => deleteOverride(o.id), 'Data especial excluída.')} className="rounded-lg px-2 py-1 text-xs text-red-700 ring-1 ring-red-200">Excluir</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
