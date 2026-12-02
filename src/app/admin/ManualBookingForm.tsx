'use client';

import { useEffect, useMemo, useState } from 'react';
import { applyAdjustment, type AdjustKind } from '@/lib/domain/adjust';
import { parseBR } from '@/lib/admin/parseBR';
import { brl } from '@/lib/domain/pricing';
import type { Quote } from '@/lib/domain/types';

export interface ManualBookingInput {
  mode: 'stay' | 'event'; guest: string; phone: string; document: string;
  start: string; end: string; guests: number; extraHours: number;
  finalTotalCents: number; paidCents: number;
}

const inp = 'focus-ring mt-1 w-full rounded-lg border border-pedra/60 bg-white px-3 py-2 text-sm';
const lbl = 'block text-xs font-medium text-musgo';
const ADJ: [AdjustKind, string][] = [
  ['none', 'Sem ajuste'], ['pct_up', 'Acréscimo (%)'], ['pct_down', 'Desconto (%)'],
  ['add', 'Acréscimo (R$)'], ['sub', 'Desconto (R$)'], ['final', 'Definir valor final (R$)'],
];

export default function ManualBookingForm({ onSubmit, onCancel, requireDocument }: {
  onSubmit: (i: ManualBookingInput) => void; onCancel: () => void; requireDocument: boolean;
}) {
  const [mode, setMode] = useState<'stay' | 'event'>('stay');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [guests, setGuests] = useState(4);
  const [extraHours, setExtraHours] = useState(0);
  const [guest, setGuest] = useState({ name: '', phone: '', document: '' });
  const [quote, setQuote] = useState<Quote | null>(null);
  const [loading, setLoading] = useState(false);
  const [adjKind, setAdjKind] = useState<AdjustKind>('none');
  const [adjTxt, setAdjTxt] = useState('');
  const [paidTxt, setPaidTxt] = useState('');

  // Cotação automática pelo motor de preços (mesmo cálculo do site)
  const ready = mode === 'stay' ? !!(start && end && end > start) : !!start;
  useEffect(() => {
    if (!ready || guests < 1) return setQuote(null);
    const body = mode === 'stay' ? { mode, checkIn: start, checkOut: end, guests } : { mode, date: start, guests, extraHours };
    const ctrl = new AbortController();
    setLoading(true);
    const t = setTimeout(() => {
      fetch('/api/quote', { method: 'POST', body: JSON.stringify(body), signal: ctrl.signal })
        .then((r) => r.json()).then(setQuote).catch(() => {}).finally(() => setLoading(false));
    }, 250);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [ready, mode, start, end, guests, extraHours]);

  const adjValue = parseBR(adjTxt);
  const base = quote?.totalCents ?? 0;
  const final = useMemo(() => applyAdjustment(base, adjKind, Number.isNaN(adjValue) ? null : adjValue), [base, adjKind, adjValue]);
  const diff = final - base;
  const paid = parseBR(paidTxt);
  const paidCents = paid == null || Number.isNaN(paid) ? 0 : Math.round(paid * 100);

  const blocking = quote?.errors.find((e) => e.code === 'UNAVAILABLE' || e.code === 'INVALID_DATES');
  const warnings = quote?.errors.filter((e) => e !== blocking) ?? [];

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quote || blocking || final <= 0) return;
    onSubmit({
      mode, guest: guest.name, phone: guest.phone, document: guest.document, start,
      end: mode === 'event' ? start : end, guests, extraHours, finalTotalCents: final, paidCents: Math.min(paidCents, final),
    });
  };

  return (
    <form onSubmit={submit} className="space-y-4 border-t border-areia bg-creme p-5">
      <div className="grid gap-3 sm:grid-cols-6">
        <label className={lbl}>Tipo
          <select value={mode} onChange={(e) => { setMode(e.target.value as 'stay' | 'event'); setGuests(e.target.value === 'event' ? 30 : 4); }} className={inp}>
            <option value="stay">Hospedagem</option><option value="event">Evento</option>
          </select>
        </label>
        <label className={lbl}>{mode === 'stay' ? 'Check-in' : 'Data do evento'}
          <input type="date" required value={start} onChange={(e) => setStart(e.target.value)} className={inp} />
        </label>
        {mode === 'stay' ? (
          <label className={lbl}>Check-out
            <input type="date" required value={end} min={start} onChange={(e) => setEnd(e.target.value)} className={inp} />
          </label>
        ) : (
          <label className={lbl}>Horas extras
            <select value={extraHours} onChange={(e) => setExtraHours(+e.target.value)} className={inp}>
              {[0, 1, 2, 3, 4].map((h) => <option key={h} value={h}>{h === 0 ? 'Nenhuma' : `+${h}h`}</option>)}
            </select>
          </label>
        )}
        <label className={lbl}>{mode === 'stay' ? 'Hóspedes' : 'Convidados'}
          <input type="number" min={1} required value={guests} onChange={(e) => setGuests(Math.max(1, +e.target.value || 1))} className={inp} />
        </label>
        <label className={`${lbl} sm:col-span-2`}>Nome do locatário
          <input required value={guest.name} onChange={(e) => setGuest({ ...guest, name: e.target.value })} className={inp} />
        </label>
        <label className={`${lbl} sm:col-span-2`}>WhatsApp
          <input required inputMode="tel" value={guest.phone} onChange={(e) => setGuest({ ...guest, phone: e.target.value })} placeholder="(32) 9…" className={inp} />
        </label>
        <label className={`${lbl} sm:col-span-2`}>CPF/CNPJ
          <input required={requireDocument} inputMode="numeric" value={guest.document} onChange={(e) => setGuest({ ...guest, document: e.target.value })} className={inp} />
        </label>
      </div>

      {/* Cotação + ajuste */}
      <div className="grid gap-4 rounded-xl bg-white p-4 ring-1 ring-areia lg:grid-cols-2">
        <div className="space-y-1.5 text-sm">
          <p className="font-display text-base">Cálculo pelo sistema</p>
          {!ready && <p className="text-musgo">Escolha as datas para calcular.</p>}
          {ready && loading && !quote && <p className="text-musgo">Calculando…</p>}
          {quote && (
            <>
              {quote.lines.map((l, i) => (
                <div key={i} className="flex justify-between gap-3">
                  <span className="text-musgo">{l.label}{l.overrideLabel && <em className="ml-1 not-italic text-terra">• {l.overrideLabel}</em>}</span>
                  <span className="whitespace-nowrap">{brl(l.amountCents)}</span>
                </div>
              ))}
              {quote.extraGuestsCents > 0 && <div className="flex justify-between"><span className="text-musgo">Pessoas extras</span><span>{brl(quote.extraGuestsCents)}</span></div>}
              <div className="flex justify-between"><span className="text-musgo">Taxa de limpeza</span><span>{brl(quote.cleaningFeeCents)}</span></div>
              <div className="flex justify-between border-t border-areia pt-1.5 font-semibold"><span>Total pelo sistema</span><span>{brl(base)}</span></div>
              <p className="text-xs text-musgo">Caução sugerida: {brl(quote.securityDepositCents)}</p>
              {blocking && <p className="rounded-lg bg-red-50 p-2 text-xs text-red-700">⛔ {blocking.message}</p>}
              {warnings.map((w) => <p key={w.code} className="rounded-lg bg-amber-50 p-2 text-xs text-amber-800">⚠️ {w.message} (como anfitrião, você pode salvar mesmo assim)</p>)}
            </>
          )}
        </div>

        <div className="space-y-3">
          <p className="font-display text-base">Ajuste do valor</p>
          <div className="grid grid-cols-2 gap-2">
            <label className={lbl}>Tipo de ajuste
              <select value={adjKind} onChange={(e) => setAdjKind(e.target.value as AdjustKind)} className={inp}>
                {ADJ.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select>
            </label>
            {adjKind !== 'none' && (
              <label className={lbl}>{adjKind.startsWith('pct') ? 'Percentual' : 'Valor (R$)'}
                <input inputMode="decimal" value={adjTxt} onChange={(e) => setAdjTxt(e.target.value)} placeholder={adjKind.startsWith('pct') ? '10' : '150,00'} className={`${inp} ${Number.isNaN(adjValue) ? 'border-red-400 bg-red-50' : ''}`} />
              </label>
            )}
          </div>
          {diff !== 0 && <p className="text-sm text-musgo">{diff > 0 ? 'Acréscimo' : 'Desconto'}: <strong className={diff > 0 ? 'text-terra' : 'text-serra'}>{brl(Math.abs(diff))}</strong></p>}
          <div className="flex items-baseline justify-between rounded-xl bg-serra/10 px-4 py-3">
            <span className="text-sm font-medium text-serra-escuro">Total a cobrar</span>
            <span className="font-display text-2xl text-serra-escuro">{brl(final)}</span>
          </div>
          <label className={lbl}>Valor já recebido (R$)
            <div className="mt-1 flex gap-2">
              <input inputMode="decimal" value={paidTxt} onChange={(e) => setPaidTxt(e.target.value)} placeholder="0,00" className={`${inp} mt-0`} />
              <button type="button" onClick={() => setPaidTxt((final / 200).toFixed(2).replace('.', ','))} className="rounded-lg px-2 text-xs ring-1 ring-pedra/60">50%</button>
              <button type="button" onClick={() => setPaidTxt((final / 100).toFixed(2).replace('.', ','))} className="rounded-lg px-2 text-xs ring-1 ring-pedra/60">100%</button>
            </div>
          </label>
          {paidCents > 0 && <p className="text-xs text-musgo">Saldo a receber: {brl(Math.max(0, final - paidCents))}</p>}
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} className="rounded-xl px-4 py-2.5 text-sm text-musgo hover:bg-areia">Cancelar</button>
        <button disabled={!quote || !!blocking || final <= 0} className="rounded-xl bg-serra px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-40">
          Salvar reserva de {brl(final)}
        </button>
      </div>
    </form>
  );
}
