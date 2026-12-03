'use client';

import { useEffect, useState } from 'react';

interface Status { configured: boolean; state: string; connected: boolean; recipients: string[] }
const fmt = (n: string) => n.replace(/^55(\d{2})(\d{4,5})(\d{4})$/, '($1) $2-$3');

export default function WhatsappCard() {
  const [st, setSt] = useState<Status | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = () => fetch('/api/admin/whatsapp', { cache: 'no-store' }).then((r) => r.json()).then(setSt).catch(() => {});
  useEffect(() => { load(); }, []);
  // enquanto o QR está na tela, confere se conectou
  useEffect(() => {
    if (!qr) return;
    const t = setInterval(async () => {
      const s: Status = await fetch('/api/admin/whatsapp', { cache: 'no-store' }).then((r) => r.json());
      setSt(s);
      if (s.connected) { setQr(null); setMsg('✓ WhatsApp conectado.'); }
    }, 4000);
    return () => clearInterval(t);
  }, [qr]);

  const post = async (action: 'connect' | 'test') => {
    setBusy(true); setMsg(null);
    const r = await fetch('/api/admin/whatsapp', { method: 'POST', body: JSON.stringify({ action }) }).then((x) => x.json()).catch(() => null);
    setBusy(false);
    if (action === 'connect') {
      if (r?.error) setMsg(r.error);
      else if (r?.alreadyConnected) { setMsg('✓ Já está conectado.'); load(); }
      else if (r?.qrBase64) setQr(r.qrBase64.startsWith('data:') ? r.qrBase64 : `data:image/png;base64,${r.qrBase64}`);
    } else setMsg(r?.sent ? `✓ Teste enviado para ${r.sent} número(s).` : `Não enviou: ${(r?.errors ?? []).join(' | ') || 'verifique a conexão'}`);
  };

  return (
    <section className="rounded-2xl bg-white p-5 ring-1 ring-areia">
      <h2 className="font-display text-lg">💬 Avisos no WhatsApp</h2>
      <p className="text-xs text-musgo">Nova reserva no site, PIX recebido e reservas do Airbnb chegam no WhatsApp de vocês.</p>
      {!st ? (
        <p className="mt-3 text-sm text-musgo">Carregando…</p>
      ) : !st.configured ? (
        <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Ainda não configurado no servidor (Evolution API).</p>
      ) : (
        <div className="mt-3 space-y-3 text-sm">
          <p>
            Status: <strong className={st.connected ? 'text-serra' : 'text-terra'}>{st.connected ? 'conectado' : st.state}</strong>
            {st.recipients.length > 0 && <span className="text-musgo"> • avisa: {st.recipients.map(fmt).join(', ')}</span>}
          </p>
          {qr && (
            <div className="rounded-xl bg-creme p-3 text-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qr} alt="QR Code do WhatsApp" className="mx-auto h-56 w-56" />
              <p className="mt-2 text-xs text-musgo">No celular que vai <strong>enviar</strong> os avisos: WhatsApp → Aparelhos conectados → Conectar aparelho → escaneie.</p>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            {!st.connected && <button disabled={busy} onClick={() => post('connect')} className="rounded-lg bg-serra px-3 py-2 text-white disabled:opacity-50">{qr ? 'Gerar novo QR' : 'Conectar WhatsApp'}</button>}
            {st.connected && <button disabled={busy} onClick={() => post('test')} className="rounded-lg bg-emerald-600 px-3 py-2 text-white disabled:opacity-50">Enviar teste</button>}
          </div>
          {msg && <p className="text-sm text-musgo">{msg}</p>}
        </div>
      )}
    </section>
  );
}
