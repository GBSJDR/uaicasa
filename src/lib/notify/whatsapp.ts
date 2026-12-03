/**
 * Avisos por WhatsApp para os anfitriões (Evolution API v2, a mesma do GB Consórcio).
 * Variáveis: EVOLUTION_URL, EVOLUTION_KEY (Sensitive), EVOLUTION_INSTANCE (padrão "uaicasa")
 * e NOTIFY_WHATSAPP = números que recebem, separados por vírgula (ex.: 5532998507373,5532999990000).
 * Nunca derruba o fluxo da reserva: falhas só vão para o log.
 */
import 'server-only';
import { after } from 'next/server';

const cfg = () => {
  const url = (process.env.EVOLUTION_URL ?? '').replace(/\/+$/, '');
  const key = process.env.EVOLUTION_KEY ?? '';
  const instance = process.env.EVOLUTION_INSTANCE || 'uaicasa';
  const to = (process.env.NOTIFY_WHATSAPP ?? '').split(',').map((n) => n.replace(/\D/g, '')).filter((n) => n.length >= 12);
  return url && key ? { url, key, instance, to } : null;
};

export const whatsappConfigured = () => !!cfg();

async function evo(path: string, init?: RequestInit) {
  const c = cfg();
  if (!c) throw new Error('WhatsApp não configurado');
  return fetch(`${c.url}${path}`, {
    ...init,
    headers: { apikey: c.key, 'Content-Type': 'application/json', ...(init?.headers || {}) },
    signal: AbortSignal.timeout(15_000),
  });
}

export async function sendWhatsApp(text: string, numbers?: string[]): Promise<{ sent: number; errors: string[] }> {
  const c = cfg();
  const out = { sent: 0, errors: [] as string[] };
  if (!c) return out;
  for (const number of numbers ?? c.to) {
    try {
      const r = await evo(`/message/sendText/${c.instance}`, { method: 'POST', body: JSON.stringify({ number, text }) });
      if (r.ok) out.sent++;
      else out.errors.push(`${number}: HTTP ${r.status} ${(await r.text()).slice(0, 120)}`);
    } catch (e) {
      out.errors.push(`${number}: ${(e as Error).message}`);
    }
  }
  if (out.errors.length) console.error('WhatsApp aviso falhou', out.errors);
  return out;
}

/** Envia depois da resposta ao cliente (não atrasa o checkout). */
export function notifyHosts(text: string) {
  if (!cfg()) return;
  try {
    after(() => sendWhatsApp(text).then(() => undefined));
  } catch {
    void sendWhatsApp(text); // fora de uma requisição
  }
}

// ---- conexão da instância (painel) ----
export async function whatsappStatus(): Promise<{ configured: boolean; state: string; connected: boolean; recipients: string[] }> {
  const c = cfg();
  if (!c) return { configured: false, state: 'não configurado', connected: false, recipients: [] };
  try {
    const r = await evo(`/instance/connectionState/${c.instance}`);
    if (r.status === 404) return { configured: true, state: 'inexistente', connected: false, recipients: c.to };
    const d = await r.json().catch(() => ({}));
    const state = d?.instance?.state ?? d?.state ?? 'desconhecido';
    return { configured: true, state, connected: state === 'open', recipients: c.to };
  } catch (e) {
    return { configured: true, state: `erro: ${(e as Error).message}`, connected: false, recipients: c.to };
  }
}

/** Cria a instância se não existir e devolve o QR Code para escanear com o celular que vai ENVIAR os avisos. */
export async function whatsappConnect(): Promise<{ qrBase64: string | null; alreadyConnected: boolean; error?: string }> {
  const c = cfg();
  if (!c) return { qrBase64: null, alreadyConnected: false, error: 'WhatsApp não configurado' };
  const st = await whatsappStatus();
  if (st.connected) return { qrBase64: null, alreadyConnected: true };
  if (st.state === 'inexistente') {
    const r = await evo('/instance/create', {
      method: 'POST',
      body: JSON.stringify({ instanceName: c.instance, integration: 'WHATSAPP-BAILEYS', qrcode: true }),
    });
    if (!r.ok) return { qrBase64: null, alreadyConnected: false, error: `Criar instância: HTTP ${r.status}` };
  }
  const r = await evo(`/instance/connect/${c.instance}`);
  const d = await r.json().catch(() => ({}));
  const qr = d?.base64 ?? d?.qrcode?.base64 ?? null;
  return { qrBase64: qr, alreadyConnected: !qr };
}
