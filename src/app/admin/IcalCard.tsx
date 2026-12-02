'use client';

import { useState } from 'react';
import { saveIcalImport, syncIcalNow } from './icalActions';

export interface IcalFeedInfo {
  id: string; channel: string; exportUrl: string; importUrl: string;
  lastSyncedAt: string | null; lastError: string | null; lastConflicts: string | null;
}

export default function IcalCard({ feed, run, pending }: {
  feed: IcalFeedInfo; pending: boolean;
  run: (fn: () => Promise<{ ok: boolean; error?: string; msg?: string }>, msg: string) => void;
}) {
  const [url, setUrl] = useState(feed.importUrl);
  const [copied, setCopied] = useState(false);
  const when = feed.lastSyncedAt ? new Date(feed.lastSyncedAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : 'nunca';

  return (
    <section className="rounded-2xl bg-white p-5 ring-1 ring-areia">
      <h2 className="font-display text-lg">🔄 Sincronizar com o Airbnb</h2>
      <p className="text-xs text-musgo">O site lê o calendário do Airbnb a cada 10 minutos e bloqueia as datas aqui; o Airbnb lê o do site e bloqueia lá.</p>

      {feed.lastConflicts && (
        <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-700">
          ⚠️ <strong>Reserva duplicada:</strong> o Airbnb tem datas que já estão vendidas no site ({feed.lastConflicts}). Resolva cancelando uma das duas.
        </p>
      )}
      {feed.lastError && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Última leitura falhou: {feed.lastError}</p>}

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div>
          <p className="text-sm font-medium">1. Link do site → colar no Airbnb</p>
          <p className="text-xs text-musgo">No Airbnb: Calendário → Disponibilidade → Sincronizar calendários → <strong>Importar calendário</strong>. Nome: UaiCasa.</p>
          <div className="mt-2 flex gap-2">
            <input readOnly value={feed.exportUrl} className="w-full rounded-lg border border-pedra/60 bg-creme px-3 py-2 font-mono text-[11px]" onFocus={(e) => e.target.select()} />
            <button
              onClick={() => { navigator.clipboard.writeText(feed.exportUrl); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
              className="whitespace-nowrap rounded-lg bg-serra px-3 text-sm text-white"
            >
              {copied ? '✓ Copiado' : 'Copiar'}
            </button>
          </div>
        </div>
        <div>
          <p className="text-sm font-medium">2. Link do Airbnb → colar aqui</p>
          <p className="text-xs text-musgo">No Airbnb: Calendário → Disponibilidade → Sincronizar calendários → <strong>Exportar calendário</strong> → copiar.</p>
          <div className="mt-2 flex gap-2">
            <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.airbnb.com.br/calendar/ical/….ics?s=…" className="w-full rounded-lg border border-pedra/60 px-3 py-2 font-mono text-[11px]" />
            <button disabled={pending} onClick={() => run(() => saveIcalImport(feed.id, url), '✓ Link salvo e sincronizado.')} className="whitespace-nowrap rounded-lg bg-serra px-3 text-sm text-white disabled:opacity-50">
              Salvar
            </button>
          </div>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between text-xs text-musgo">
        <span>Última sincronização: {when}</span>
        {feed.importUrl && (
          <button disabled={pending} onClick={() => run(() => syncIcalNow(feed.id), '✓ Sincronizado.')} className="rounded-lg px-3 py-1.5 ring-1 ring-pedra/60 hover:bg-areia disabled:opacity-50">
            Sincronizar agora
          </button>
        )}
      </div>
    </section>
  );
}
