/**
 * Avisos por WhatsApp para os anfitriões (Evolution API v2, a mesma do GB Consórcio).
 * A configuração fica na tabela whatsapp_config (editada pelo painel, como no GB Consórcio);
 * as variáveis EVOLUTION_URL / EVOLUTION_KEY / EVOLUTION_INSTANCE / NOTIFY_WHATSAPP servem de reserva.
 * Nunca derruba o fluxo da reserva: falhas só vão para o log.
 */
import 'server-only';
import { after } from 'next/server';
import { supabaseAdmin } from '../data/repository';

export interface WaConfig { url: string; key: string; instance: string; to: string[] }

const digits = (s: string) => s.split(',').map((n) => n.replace(/\D/g, '')).filter((n) => n.length >= 12);

let cache: { v: WaConfig | null; at: number } | null = null;
async function cfg(force = false): Promise<WaConfig | null> {
  if (!force && cache && Date.now() - cache.at < 60_000) return cache.v;
  let row: any = null;
  try {
    const db = supabaseAdmin();
    if (db) row = (await db.from('whatsapp_config').select('*').eq('id', 1).maybeSingle()).data;
  } catch { /* usa as variáveis */ }
  const url = String(row?.evolution_url || process.env.EVOLUTION_URL || '').replace(/\/+$/, '');
  const key = String(row?.evolution_key || process.env.EVOLUTION_KEY || '');
  const instance = String(row?.instance || process.env.EVOLUTION_INSTANCE || 'uaicasa');
  const to = digits(String(row?.notify_numbers || process.env.NOTIFY_WHATSAPP || ''));
  const v = url && key ? { url, key, instance, to } : null;
  cache = { v, at: Date.now() };
  return v;
}

async function evo(c: WaConfig, path: string, init?: RequestInit) {
  return fetch(`${c.url}${path}`, {
    ...init,
    headers: { apikey: c.key, 'Content-Type': 'application/json', ...(init?.headers || {}) },
    signal: AbortSignal.timeout(15_000),
  });
}

export async function sendWhatsApp(text: string, numbers?: string[]): Promise<{ sent: number; errors: string[] }> {
  const c = await cfg();
  const out = { sent: 0, errors: [] as string[] };
  if (!c) return out;
  for (const number of numbers ?? c.to) {
    try {
      const r = await evo(c, `/message/sendText/${c.instance}`, { method: 'POST', body: JSON.stringify({ number, text }) });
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
  const job = () => sendWhatsApp(text).then(() => undefined).catch(() => undefined);
  try { after(job); } catch { void job(); }
}

// ---- painel ----
export interface WaStatus {
  configured: boolean; state: string; connected: boolean;
  url: string; instance: string; recipients: string[]; hasKey: boolean;
}

export async function whatsappStatus(): Promise<WaStatus> {
  const c = await cfg(true);
  const db = supabaseAdmin();
  const row = db ? (await db.from('whatsapp_config').select('evolution_url, instance, notify_numbers, evolution_key').eq('id', 1).maybeSingle()).data : null;
  const base = {
    url: c?.url ?? row?.evolution_url ?? '', instance: c?.instance ?? row?.instance ?? 'uaicasa',
    recipients: c?.to ?? digits(row?.notify_numbers ?? ''), hasKey: !!(c?.key || row?.evolution_key),
  };
  if (!c) return { configured: false, state: 'não configurado', connected: false, ...base };
  try {
    const r = await evo(c, `/instance/connectionState/${c.instance}`);
    if (r.status === 404) return { configured: true, state: 'desconectado', connected: false, ...base };
    if (r.status === 401 || r.status === 403) return { configured: true, state: 'chave do servidor recusada', connected: false, ...base };
    const d = await r.json().catch(() => ({}));
    const state = d?.instance?.state ?? d?.state ?? 'desconhecido';
    return { configured: true, state: state === 'open' ? 'conectado' : state === 'close' ? 'desconectado' : state, connected: state === 'open', ...base };
  } catch (e) {
    return { configured: true, state: `servidor fora do ar (${(e as Error).message})`, connected: false, ...base };
  }
}

/** Salva endereço, chave (só se informada) e números. A chave nunca volta para o navegador. */
export async function whatsappSaveConfig(i: { url: string; key?: string; numbers: string }) {
  const db = supabaseAdmin();
  if (!db) throw new Error('Banco não configurado');
  const url = i.url.trim().replace(/\/+$/, '');
  if (!/^https?:\/\/\S+$/.test(url)) throw new Error('Endereço do servidor inválido (ex.: http://187.77.34.42:8080).');
  const nums = digits(i.numbers.split(/[,;\n]/).map((n) => (n.replace(/\D/g, '').length <= 11 ? '55' + n.replace(/\D/g, '') : n)).join(','));
  if (!nums.length) throw new Error('Informe ao menos um número com DDD.');
  const patch: Record<string, unknown> = { id: 1, evolution_url: url, notify_numbers: nums.join(','), updated_at: new Date().toISOString() };
  if (i.key?.trim()) patch.evolution_key = i.key.trim();
  const { error } = await db.from('whatsapp_config').upsert(patch);
  if (error) throw new Error('Erro ao salvar a configuração.');
  cache = null;
}

/** Cria a instância se não existir e devolve o QR Code para escanear com o celular que vai ENVIAR os avisos. */
export async function whatsappConnect(): Promise<{ qrBase64: string | null; pairingCode?: string | null; alreadyConnected: boolean; error?: string }> {
  const c = await cfg(true);
  if (!c) return { qrBase64: null, alreadyConnected: false, error: 'Salve primeiro o endereço e a chave do servidor.' };
  try {
    const st = await evo(c, `/instance/connectionState/${c.instance}`);
    if (st.status === 401 || st.status === 403) return { qrBase64: null, alreadyConnected: false, error: 'O servidor recusou a chave. Confira a chave da Evolution.' };
    if (st.ok) {
      const d = await st.json().catch(() => ({}));
      if ((d?.instance?.state ?? d?.state) === 'open') return { qrBase64: null, alreadyConnected: true };
    } else if (st.status === 404) {
      const r = await evo(c, '/instance/create', {
        method: 'POST',
        body: JSON.stringify({ instanceName: c.instance, integration: 'WHATSAPP-BAILEYS', qrcode: true }),
      });
      if (!r.ok) return { qrBase64: null, alreadyConnected: false, error: `Não consegui criar a conexão: HTTP ${r.status}` };
      const d = await r.json().catch(() => ({}));
      const qr = d?.qrcode?.base64 ?? d?.base64 ?? null;
      if (qr) return { qrBase64: qr, pairingCode: d?.qrcode?.pairingCode ?? null, alreadyConnected: false };
    }
    const r = await evo(c, `/instance/connect/${c.instance}`);
    const d = await r.json().catch(() => ({}));
    const qr = d?.base64 ?? d?.qrcode?.base64 ?? null;
    return { qrBase64: qr, pairingCode: d?.pairingCode ?? null, alreadyConnected: !qr && r.ok };
  } catch (e) {
    return { qrBase64: null, alreadyConnected: false, error: `Servidor do WhatsApp não respondeu: ${(e as Error).message}` };
  }
}

/** Desconecta o celular (para trocar de número). */
export async function whatsappLogout() {
  const c = await cfg(true);
  if (!c) return { ok: false };
  try { await evo(c, `/instance/logout/${c.instance}`, { method: 'DELETE' }); return { ok: true }; }
  catch { return { ok: false }; }
}
