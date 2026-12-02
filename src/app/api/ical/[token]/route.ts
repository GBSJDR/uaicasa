import { supabaseAdmin } from '@/lib/data/repository';
import { exportCalendar } from '@/lib/ical/sync';

export const dynamic = 'force-dynamic';

/** Calendário do UaiCasa para o Airbnb importar: https://uaicasa.com.br/api/ical/{token}.ics */
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const db = supabaseAdmin();
  const clean = token.replace(/\.ics$/, '');
  if (!db || !/^[0-9a-f]{32}$/.test(clean)) return new Response('Not found', { status: 404 });
  const ics = await exportCalendar(db, clean);
  if (!ics) return new Response('Not found', { status: 404 });
  return new Response(ics, {
    headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Disposition': 'inline; filename="uaicasa.ics"' },
  });
}
