/**
 * C6 Bank — API Pix (padrão Bacen, /v2/pix) com mTLS + OAuth client_credentials (/v1/auth/).
 * Baseado no módulo em produção no Gestão à Vista (guia "C6 - guia de integração", 02/12/2026).
 *
 * Variáveis (Vercel, marcar como Sensitive): C6_CLIENT_ID, C6_CLIENT_SECRET,
 * C6_CERT e C6_KEY (PEM como está, ou em base64). C6_PIX_KEY = chave Pix do UaiCasa.
 * C6_HOST opcional (padrão produção; sandbox: baas-api-sandbox.c6bank.info).
 * Só funciona em runtime Node.js (Edge não faz mTLS).
 */
import 'server-only';
import { randomBytes } from 'node:crypto';
import https from 'node:https';

const HOST = () => process.env.C6_HOST || 'baas-api.c6bank.info';
/** Chave CNPJ da Zanalo: o webhook dela é do GaV e não pode ser trocado por aqui. */
const GAV_PIX_KEY = '62147893000150';

function pem(v: string | undefined): string {
  const s = (v ?? '').trim().replace(/\\n/g, '\n');
  if (!s) return '';
  return s.includes('-----BEGIN') ? s : Buffer.from(s, 'base64').toString('utf8');
}

/** Aceita o mesmo segredo do GaV: C6_CREDENCIAIS = JSON { clientId, clientSecret, cert, key }. */
function fromJson(): { clientId?: string; clientSecret?: string; cert?: string; key?: string } {
  try { return JSON.parse(process.env.C6_CREDENCIAIS ?? '') ?? {}; } catch { return {}; }
}

function cred() {
  const j = fromJson();
  if (j.clientId && j.clientSecret && j.cert && j.key)
    return { clientId: j.clientId.trim(), clientSecret: j.clientSecret.trim(), cert: pem(j.cert), key: pem(j.key) };
  const c = {
    clientId: (process.env.C6_CLIENT_ID ?? '').trim(),
    clientSecret: (process.env.C6_CLIENT_SECRET ?? '').trim(),
    cert: pem(process.env.C6_CERT),
    key: pem(process.env.C6_KEY),
  };
  if (!c.clientId || !c.clientSecret || !c.cert || !c.key) throw new Error('C6: credenciais não configuradas');
  return c;
}

export const c6PixKey = () => (process.env.C6_PIX_KEY ?? '').trim();
export const c6Configured = () => {
  const j = fromJson();
  const viaJson = !!(j.clientId && j.clientSecret && j.cert && j.key);
  const viaVars = !!(process.env.C6_CLIENT_ID && process.env.C6_CLIENT_SECRET && process.env.C6_CERT && process.env.C6_KEY);
  return (viaJson || viaVars) && !!c6PixKey();
};

let agent: https.Agent | null = null;
function req(path: string, method: string, headers: Record<string, string>, body?: string): Promise<{ status: number; data: any }> {
  const c = cred();
  agent ??= new https.Agent({ cert: c.cert, key: c.key, keepAlive: true });
  return new Promise((resolve, reject) => {
    const r = https.request(
      { host: HOST().split(':')[0], port: Number(HOST().split(':')[1] || 443), path, method, agent: agent!, timeout: 20_000,
        headers: { ...headers, ...(body ? { 'Content-Length': String(Buffer.byteLength(body)) } : {}) } },
      (res) => {
        let d = '';
        res.on('data', (x) => (d += x));
        res.on('end', () => {
          let j: any = d;
          try { j = JSON.parse(d); } catch { /* texto */ }
          resolve({ status: res.statusCode ?? 0, data: j });
        });
      },
    );
    r.on('error', reject);
    r.on('timeout', () => { r.destroy(); reject(new Error('C6: tempo esgotado')); });
    if (body) r.write(body);
    r.end();
  });
}

let tk: { token: string; exp: number } | null = null;
async function token(): Promise<string> {
  if (tk && Date.now() < tk.exp) return tk.token;
  const c = cred();
  const form = `grant_type=client_credentials&client_id=${encodeURIComponent(c.clientId)}&client_secret=${encodeURIComponent(c.clientSecret)}`;
  const r = await req('/v1/auth/', 'POST', { 'Content-Type': 'application/x-www-form-urlencoded' }, form);
  if (r.status >= 300 || !r.data?.access_token) {
    throw new Error(`C6 autenticação: HTTP ${r.status} ${JSON.stringify(r.data).slice(0, 120)}`);
  }
  // token de 10 min: renova com 2 de folga
  tk = { token: r.data.access_token, exp: Date.now() + Math.max(60, (Number(r.data.expires_in) || 600) - 120) * 1000 };
  return tk.token;
}

export async function apiC6(path: string, method: string, body?: unknown) {
  const t = await token();
  return req(path, method, { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' }, body ? JSON.stringify(body) : undefined);
}

/** Testa a autenticação agora (diagnóstico do painel). */
export async function c6Diagnose(): Promise<{ configured: boolean; ok: boolean; detail: string; host: string }> {
  if (!c6Configured()) return { configured: false, ok: false, detail: 'Variáveis do C6 não configuradas na Vercel.', host: HOST() };
  tk = null;
  try { await token(); return { configured: true, ok: true, detail: 'Autenticação OK.', host: HOST() }; }
  catch (e) { return { configured: true, ok: false, detail: (e as Error).message, host: HOST() }; }
}

/** O C6 está respondendo? Falha fica guardada por 2 min para não atrasar cada reserva (igual ao GaV). */
let downUntil = 0;
export async function c6Available(): Promise<boolean> {
  if (!c6Configured() || Date.now() < downUntil) return false;
  try { await token(); return true; }
  catch (e) { downUntil = Date.now() + 120_000; console.error('C6 indisponível, usando PIX direto:', (e as Error).message); return false; }
}

const money = (cents: number) => (cents / 100).toFixed(2);

/** Cria Pix imediato (cob). txid: 32 hexadecimais. */
export async function c6CreateCob(i: { amountCents: number; expiresSec: number; description: string; payer?: { name: string; document: string } }) {
  const txid = randomBytes(16).toString('hex');
  const doc = i.payer?.document.replace(/\D/g, '') ?? '';
  const body: Record<string, unknown> = {
    calendario: { expiracao: i.expiresSec },
    valor: { original: money(i.amountCents) },
    chave: c6PixKey(),
    solicitacaoPagador: i.description.slice(0, 140),
  };
  if (i.payer && doc) body.devedor = { [doc.length === 14 ? 'cnpj' : 'cpf']: doc, nome: i.payer.name.slice(0, 200) };
  const r = await apiC6(`/v2/pix/cob/${txid}`, 'PUT', body);
  if (r.status >= 300 || !r.data?.pixCopiaECola) throw new Error(`C6 cob: HTTP ${r.status} ${JSON.stringify(r.data).slice(0, 160)}`);
  return { txid, copyPaste: String(r.data.pixCopiaECola), status: String(r.data.status) };
}

export interface CobStatus { status: string; paidCents: number; endToEndId: string | null; paidAt: string | null; raw: unknown }
export async function c6GetCob(txid: string): Promise<CobStatus> {
  const r = await apiC6(`/v2/pix/cob/${encodeURIComponent(txid)}`, 'GET');
  if (r.status >= 300) throw new Error(`C6 consulta: HTTP ${r.status}`);
  const pix = Array.isArray(r.data?.pix) ? r.data.pix : [];
  return {
    status: String(r.data?.status ?? ''),
    paidCents: pix.reduce((s: number, p: any) => s + Math.round(Number(p.valor) * 100), 0),
    endToEndId: pix[0]?.endToEndId ?? null,
    paidAt: pix[0]?.horario ?? null,
    raw: r.data,
  };
}

/** Remove cob não paga (reserva expirada/cancelada), para o código não ser pago depois. */
export async function c6RemoveCob(txid: string) {
  const r = await apiC6(`/v2/pix/cob/${encodeURIComponent(txid)}`, 'PATCH', { status: 'REMOVIDA_PELO_USUARIO_RECEBEDOR' });
  return r.status < 300;
}

/** Registra o webhook do UaiCasa na chave Pix PRÓPRIA (nunca na chave CNPJ, que é do GaV). */
export async function c6RegisterWebhook(url: string) {
  const key = c6PixKey();
  if (!key) throw new Error('C6_PIX_KEY não configurada.');
  if (key.replace(/\D/g, '') === GAV_PIX_KEY) throw new Error('A chave CNPJ é usada pelo Gestão à Vista. Crie uma chave aleatória para o UaiCasa.');
  const r = await apiC6(`/v2/pix/webhook/${encodeURIComponent(key)}`, 'PUT', { webhookUrl: url });
  if (r.status >= 300) throw new Error(`C6 webhook: HTTP ${r.status} ${JSON.stringify(r.data).slice(0, 160)}`);
  return true;
}
