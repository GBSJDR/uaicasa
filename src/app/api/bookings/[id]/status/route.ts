import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/data/repository';
import { syncC6Payment } from '@/lib/payments/c6Sync';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** A página de pagamento consulta aqui a cada poucos segundos. Só devolve o status. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = supabaseAdmin();
  if (!db || !/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ status: 'unknown' });
  const { data: b } = await db.from('bookings').select('status').eq('id', id).maybeSingle();
  if (!b) return NextResponse.json({ status: 'unknown' });
  if (b.status === 'pending_payment') {
    const { data: p } = await db.from('payments').select('id').eq('booking_id', id).eq('gateway', 'c6').eq('status', 'pending')
      .order('created_at', { ascending: false }).limit(1).maybeSingle();
    if (p) {
      try {
        if ((await syncC6Payment(db, p.id)) === 'paid') return NextResponse.json({ status: 'confirmed' });
      } catch (e) {
        console.error('status C6', (e as Error).message);
      }
    }
  }
  return NextResponse.json({ status: b.status });
}
