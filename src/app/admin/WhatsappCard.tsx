'use client';

import { useEffect, useRef, useState } from 'react';

interface Status {
  configured: boolean; state: string; connected: boolean;
  url: string; instance: string; recipients: string[]; hasKey: boolean;
}
const fmt = (n: string) => n.replace(/^55(\d{2})(\d{4,5})(\d{4})$/, '($1) $2-$3');
const inp = 'focus-ring mt-1 w-full rounded-lg border border-pedra/60 bg-white px-3 py-2 text-sm';

export default function WhatsappCard() {
  const [st, setSt] = useState<Status | null>(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ url: '', key: '', numbers: '' });
  const [qr, setQr] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const qrAt = useRef(0);

  const load = async () => {
    const s: Status = await fetch('/api/admin/whatsapp', { cache: 'no-store' }).then((r) => r.json());
    setSt(s);
    return s;
  };
  useEffect(() => {
    load().then((s) => {
      setForm({ url: s.url || 'http://187.77.34.42:8080', key: '', numbers: s.recipients.map(fmt).join(', ') });
      if (!s.configured) setEditing(true);
    }).catch(() => {});
  }, []);

  const post = (body: Record<string, unknown>) =>
    fetch('/api/admin/whatsapp', { method: 'POST', body: JSON.stringify(body) }).then((r) => r.json()).catch(() => ({ error: 'Falha de conexão' }));

  const connect = async () => {
    setBusy(true); setMsg(null);
    const r = await post({ action: 'connect' });
    setBusy(false);
    if (r.error) return setMsg({ ok: false, text: r.error });
    if (r.alreadyConnected) { setQr(null); setMsg({ ok: true, text: '✓ WhatsApp já está conectado.' }); return load(); }
    if (r.qrBase64) { setQr(r.qrBase64.startsWith('data:') ? r.qrBase64 : `data:image/png;base64,${r.qrBase64}`); qrAt.current = Date.now(); }
  };

  // Com o QR na tela: confere a cada 4 s se conectou e renova o QR a cada 30 s (ele expira)
  useEffect(() => {
    if (!qr) return;
    const t = setInterval(async () => {
      const s = await load().catch(() => null);
      if (s?.connected) { setQr(null); setMsg({ ok: true, text: '✓ WhatsApp conectado! Toque em "Enviar teste".' }); return; }
      if (Date.now() - qrAt.current > 30_000) connect();
    }, 4000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qr]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const r = await post({ action: 'config', url: form.url, key: form.key, numbers: form.numbers });
    setBusy(false);
    if (!r.ok) return setMsg({ ok: false, text: r.error ?? 'Erro ao salvar.' });
    setForm((f) => ({ ...f, key: '' }));
    setEditing(false);
    const s = await load();
    setMsg({ ok: true, text: s.configured ? '✓ Configuração salva. Agora conecte o WhatsApp.' : 'Salvo, mas falta a chave do servidor.' });
  };

  const test = async () => {
    setBusy(true); setMsg(null);
    const r = await post({ action: 'test' });
    setBusy(false);
    setMsg(r.sent ? { ok: true, text: `✓ Teste enviado para ${r.sent} número(s).` } : { ok: false, text: `Não enviou: ${(r.errors ?? []).join(' | ') || 'verifique a conexão'}` });
  };

  const logout = async () => {
    if (!confirm('Desconectar o WhatsApp? Os avisos param até conectar de novo.')) return;
    setBusy(true);
    await post({ action: 'logout' });
    setBusy(false);
    await load();
    setMsg({ ok: true, text: 'WhatsApp desconectado.' });
  };

  return (
    <section className="rounded-2xl bg-white p-5 ring-1 ring-areia">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-lg">💬 WhatsApp de avisos</h2>
          <p className="text-xs text-musgo">Nova reserva no site, PIX recebido e reservas do Airbnb chegam no WhatsApp de vocês.</p>
        </div>
        {st && (
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${st.connected ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
            {st.connected ? '● Conectado' : `● ${st.state}`}
          </span>
        )}
      </div>

      {!st && <p className="mt-3 text-sm text-musgo">Carregando…</p>}

      {st && editing && (
        <form onSubmit={save} className="mt-4 grid gap-3 rounded-xl bg-creme p-4 sm:grid-cols-2">
          <label className="block text-xs font-medium text-musgo">Servidor (Evolution API)
            <input required value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} className={inp} />
          </label>
          <label className="block text-xs font-medium text-musgo">Chave do servidor {st.hasKey && <span className="font-normal">(já salva — deixe em branco para manter)</span>}
            <input type="password" autoComplete="off" required={!st.hasKey} value={form.key} onChange={(e) => setForm({ ...form, key: e.target.value })} placeholder={st.hasKey ? '••••••••' : 'mesma chave usada no GB Consórcio'} className={inp} />
          </label>
          <label className="block text-xs font-medium text-musgo sm:col-span-2">Números que recebem os avisos (com DDD, separados por vírgula)
            <input required value={form.numbers} onChange={(e) => setForm({ ...form, numbers: e.target.value })} placeholder="(32) 99823-0001, (32) 99981-5005" className={inp} />
          </label>
          <div className="flex gap-2 sm:col-span-2">
            <button disabled={busy} className="rounded-lg bg-serra px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? 'Salvando…' : 'Salvar configuração'}</button>
            {st.configured && <button type="button" onClick={() => setEditing(false)} className="rounded-lg px-3 py-2 text-sm text-musgo">Cancelar</button>}
          </div>
        </form>
      )}

      {st && !editing && (
        <div className="mt-4 space-y-4">
          {qr ? (
            <div className="grid items-center gap-4 rounded-xl bg-creme p-4 sm:grid-cols-[auto_1fr]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qr} alt="QR Code para conectar o WhatsApp" className="mx-auto h-64 w-64 rounded-lg bg-white p-2" />
              <ol className="list-decimal space-y-1.5 pl-5 text-sm text-tinta">
                <li>Pegue o celular do <strong>UaiCasa — (32) 99850-7373</strong>.</li>
                <li>Abra o WhatsApp → <strong>⋮ / Configurações</strong> → <strong>Aparelhos conectados</strong>.</li>
                <li>Toque em <strong>Conectar um aparelho</strong> e aponte a câmera para este QR Code.</li>
                <li className="text-musgo">O QR Code se renova sozinho; esta tela avisa quando conectar.</li>
              </ol>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-2 text-sm">
            {!st.connected && st.configured && (
              <button disabled={busy} onClick={connect} className="rounded-lg bg-serra px-4 py-2 font-semibold text-white disabled:opacity-50">
                {qr ? 'Gerar novo QR Code' : 'Conectar WhatsApp (QR Code)'}
              </button>
            )}
            {st.connected && <button disabled={busy} onClick={test} className="rounded-lg bg-emerald-600 px-4 py-2 font-semibold text-white disabled:opacity-50">Enviar teste</button>}
            {st.connected && <button disabled={busy} onClick={logout} className="rounded-lg px-3 py-2 text-red-700 ring-1 ring-red-200">Desconectar</button>}
            <button onClick={() => setEditing(true)} className="rounded-lg px-3 py-2 text-musgo ring-1 ring-pedra/60">Configuração</button>
          </div>
          {st.recipients.length > 0 && <p className="text-xs text-musgo">Avisos vão para: {st.recipients.map(fmt).join(' • ')}</p>}
        </div>
      )}

      {msg && <p className={`mt-3 text-sm ${msg.ok ? 'text-serra' : 'text-red-700'}`}>{msg.text}</p>}
    </section>
  );
}
