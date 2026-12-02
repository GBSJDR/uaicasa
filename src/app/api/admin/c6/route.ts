import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin/auth';
import { c6Diagnose, c6RegisterWebhook } from '@/lib/payments/c6';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Diagnóstico: testa a autenticação no C6 a partir da Vercel (o banco pode bloquear IP de nuvem). */
export async function GET() {
  await requireAdmin();
  return NextResponse.json(await c6Diagnose());
}

/** Registra o webhook na chave Pix própria do UaiCasa. */
export async function POST(req: Request) {
  await requireAdmin();
  try {
    await c6RegisterWebhook(new URL('/api/webhooks/c6', req.url).toString().replace('http://', 'https://'));
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 400 });
  }
}
