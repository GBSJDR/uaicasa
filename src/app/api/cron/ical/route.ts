import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/data/repository';
import { importAllFeeds } from '@/lib/ical/sync';
import { sendGuestMessages } from '@/lib/notify/guest';

export const dynamic = 'force-dynamic';

/** Chamado pelo agendador (pg_cron) a cada 10 min com Authorization: Bearer CRON_SECRET. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const db = supabaseAdmin();
  if (!db) return NextResponse.json({ skipped: true });
  const feeds = await importAllFeeds(db);
  // Mensagens ao hóspede (guia na confirmação, lembrete na véspera): falha aqui não derruba a sincronização.
  const hospedes = await sendGuestMessages(db).catch((e) => ({ erro: (e as Error).message }));
  return NextResponse.json({ feeds, hospedes });
}
