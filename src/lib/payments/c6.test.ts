/**
 * Testa o cliente do C6 contra um servidor falso com mTLS (exige certificado de cliente),
 * simulando /v1/auth/ e /v2/pix/cob/{txid} como descrito no guia do GaV.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import https from 'node:https';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

let server: https.Server;
const cobs = new Map<string, any>();
const calls: string[] = [];

beforeAll(async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'c6-'));
  const ssl = (...a: string[]) => execFileSync('openssl', a, { cwd: dir, stdio: 'ignore' });
  ssl('req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', 'srv.key', '-out', 'srv.crt', '-days', '1', '-subj', '/CN=localhost');
  ssl('req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', 'cli.key', '-out', 'cli.crt', '-days', '1', '-subj', '/CN=uaicasa');
  const cliCert = readFileSync(path.join(dir, 'cli.crt'), 'utf8');

  server = https.createServer(
    { key: readFileSync(path.join(dir, 'srv.key')), cert: readFileSync(path.join(dir, 'srv.crt')), requestCert: true, rejectUnauthorized: false },
    (req, res) => {
      const peer = (req.socket as any).getPeerCertificate();
      const send = (code: number, body: unknown) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };
      if (!peer?.raw) return send(403, { error: 'sem certificado de cliente' });
      let data = '';
      req.on('data', (c) => (data += c));
      req.on('end', () => {
        calls.push(`${req.method} ${req.url}`);
        if (req.url === '/v1/auth/' && req.method === 'POST') {
          return data.includes('client_id=cid') && data.includes('client_secret=sec')
            ? send(200, { access_token: 'tok', expires_in: 600 })
            : send(401, { error: 'bad' });
        }
        if (req.headers.authorization !== 'Bearer tok') return send(401, {});
        const m = req.url?.match(/^\/v2\/pix\/cob\/([0-9a-f]{32})$/);
        if (m && req.method === 'PUT') {
          const b = JSON.parse(data);
          cobs.set(m[1], { txid: m[1], status: 'ATIVA', valor: b.valor, chave: b.chave, devedor: b.devedor, pixCopiaECola: `000201PIXC6${m[1]}` });
          return send(201, cobs.get(m[1]));
        }
        if (m && req.method === 'GET') return send(200, cobs.get(m[1]));
        if (m && req.method === 'PATCH') { cobs.get(m[1]).status = JSON.parse(data).status; return send(200, cobs.get(m[1])); }
        send(404, {});
      });
    },
  );
  await new Promise<void>((r) => server.listen(0, r));
  const port = (server.address() as any).port;
  Object.assign(process.env, {
    C6_HOST: `localhost:${port}`, C6_CLIENT_ID: 'cid', C6_CLIENT_SECRET: 'sec',
    C6_CERT: Buffer.from(cliCert).toString('base64'), // aceita base64…
    C6_KEY: readFileSync(path.join(dir, 'cli.key'), 'utf8'), // …ou PEM puro
    C6_PIX_KEY: '1f0e2d3c-aaaa-bbbb-cccc-123456789abc',
    NODE_TLS_REJECT_UNAUTHORIZED: '0', // servidor de teste autoassinado
  });
});
afterAll(() => server?.close());

describe('cliente C6 (mTLS + token + Pix cob)', () => {
  it('autentica, cria, consulta, paga e remove', async () => {
    const c6 = await import('./c6');
    expect(c6.c6Configured()).toBe(true);
    expect((await c6.c6Diagnose()).ok).toBe(true);

    const cob = await c6.c6CreateCob({ amountCents: 97_500, expiresSec: 3600, description: 'UaiCasa reserva ABC', payer: { name: 'Maria', document: '529.982.247-25' } });
    expect(cob.txid).toMatch(/^[0-9a-f]{32}$/);
    expect(cob.copyPaste).toContain(cob.txid);
    const saved = cobs.get(cob.txid);
    expect(saved.valor.original).toBe('975.00');
    expect(saved.devedor).toEqual({ cpf: '52998224725', nome: 'Maria' });
    expect(saved.chave).toBe('1f0e2d3c-aaaa-bbbb-cccc-123456789abc');

    expect((await c6.c6GetCob(cob.txid)).status).toBe('ATIVA');
    Object.assign(cobs.get(cob.txid), { status: 'CONCLUIDA', pix: [{ valor: '975.00', endToEndId: 'E123', horario: '2026-12-02T15:00:00Z' }] });
    const paid = await c6.c6GetCob(cob.txid);
    expect(paid).toMatchObject({ status: 'CONCLUIDA', paidCents: 97_500, endToEndId: 'E123' });

    expect(await c6.c6RemoveCob(cob.txid)).toBe(true);
    expect(calls.filter((c) => c.startsWith('POST /v1/auth')).length).toBe(1); // token reaproveitado
  });

  it('aceita o segredo C6_CREDENCIAIS do GaV (JSON)', async () => {
    const c6 = await import('./c6');
    const saved = { id: process.env.C6_CLIENT_ID, sec: process.env.C6_CLIENT_SECRET, cert: process.env.C6_CERT, key: process.env.C6_KEY };
    const certPem = Buffer.from(saved.cert!, 'base64').toString('utf8');
    process.env.C6_CREDENCIAIS = JSON.stringify({ clientId: 'cid', clientSecret: 'sec', cert: certPem, key: saved.key });
    for (const k of ['C6_CLIENT_ID', 'C6_CLIENT_SECRET', 'C6_CERT', 'C6_KEY']) delete process.env[k];
    expect(c6.c6Configured()).toBe(true);
    expect((await c6.c6Diagnose()).ok).toBe(true);
  });

  it('recusa registrar webhook na chave CNPJ do GaV', async () => {
    const c6 = await import('./c6');
    process.env.C6_PIX_KEY = '62.147.893/0001-50';
    await expect(c6.c6RegisterWebhook('https://uaicasa.com.br/api/webhooks/c6')).rejects.toThrow(/Gestão à Vista/);
  });
});
