import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/data/repository';
import { c6Configured, c6Diagnose } from '@/lib/payments/c6';
import { syncAllC6 } from '@/lib/payments/c6Sync';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Chamado a cada minuto (pg_cron no Supabase) com Authorization: Bearer CRON_SECRET. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const db = supabaseAdmin();
  if (!db || !c6Configured()) return NextResponse.json({ skipped: true });
  // resultado do teste de conexão vai junto (fica no log do agendador; sem segredos)
  const auth = await c6Diagnose();
  if (!auth.ok) return NextResponse.json({ auth });
  return NextResponse.json({ auth, ...(await syncAllC6(db)) });
}
