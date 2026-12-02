import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/data/repository';
import { importAllFeeds } from '@/lib/ical/sync';

export const dynamic = 'force-dynamic';

/** Chamado pelo agendador (pg_cron) a cada 10 min com Authorization: Bearer CRON_SECRET. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const db = supabaseAdmin();
  if (!db) return NextResponse.json({ skipped: true });
  return NextResponse.json(await importAllFeeds(db));
}
