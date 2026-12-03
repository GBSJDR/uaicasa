import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { c6GetCob, c6RemoveCob } from './c6';
import { notifyHosts } from '../notify/whatsapp';
import { msgPaid } from '../notify/messages';

/**
 * Confere no C6 um pagamento pendente e, se pago com o valor certo, dá baixa:
 * payments → received, bookings → confirmed. Idempotente (pode ser chamado várias vezes).
 * O aviso do banco (webhook) é só um gatilho: a decisão vem sempre desta consulta.
 */
export async function syncC6Payment(db: SupabaseClient, paymentId: string): Promise<'paid' | 'pending' | 'other'> {
  const { data: p } = await db.from('payments')
    .select('id, booking_id, gateway_payment_id, amount_cents, status, bookings(status)')
    .eq('id', paymentId).single();
  if (!p || !p.gateway_payment_id) return 'other';
  if (p.status === 'received' || p.status === 'confirmed') return 'paid';

  const cob = await c6GetCob(p.gateway_payment_id);
  if (cob.status === 'CONCLUIDA' && cob.paidCents >= p.amount_cents) {
    const { data: upd } = await db.from('payments')
      .update({ status: 'received', paid_at: cob.paidAt ?? new Date().toISOString(), net_amount_cents: cob.paidCents, raw_last_event: cob.raw })
      .eq('id', p.id).eq('status', 'pending').select('id');
    if (upd?.length) {
      const { error } = await db.from('bookings').update({ status: 'confirmed', expires_at: null })
        .eq('id', p.booking_id).in('status', ['pending_payment', 'expired']);
      // Se as datas foram ocupadas enquanto o PIX expirava, o banco recusa: fica registrado para devolução manual.
      if (error) console.error('C6 pago mas reserva não confirmada (conflito de datas)', p.booking_id, error.message);
      const { data: b } = await db.from('bookings').select('code, start_date, end_date, guests(full_name)').eq('id', p.booking_id).single();
      notifyHosts(
        error
          ? `⚠️ PIX de ${(cob.paidCents / 100).toFixed(2)} recebido na reserva ${b?.code}, mas as datas já tinham sido ocupadas. Devolva o valor ao cliente.`
          : msgPaid({ code: b?.code ?? '', amountCents: cob.paidCents, name: (b as any)?.guests?.full_name, start: b?.start_date, end: b?.end_date }),
      );
    }
    return 'paid';
  }
  if (cob.status.startsWith('REMOVIDA')) {
    await db.from('payments').update({ status: 'cancelled' }).eq('id', p.id).eq('status', 'pending');
    return 'other';
  }
  return 'pending';
}

/** Rotina: confere pendentes e remove cobranças de reservas que expiraram ou foram canceladas. */
export async function syncAllC6(db: SupabaseClient) {
  const since = new Date(Date.now() - 3 * 86_400_000).toISOString();
  const { data: rows } = await db.from('payments')
    .select('id, gateway_payment_id, bookings(status)')
    .eq('gateway', 'c6').eq('status', 'pending').gte('created_at', since).limit(50);
  const out = { checked: 0, paid: 0, removed: 0, errors: 0 };
  for (const r of rows ?? []) {
    out.checked++;
    try {
      const res = await syncC6Payment(db, r.id);
      if (res === 'paid') { out.paid++; continue; }
      const st = (r as any).bookings?.status;
      if (res === 'pending' && (st === 'expired' || st === 'cancelled')) {
        if (await c6RemoveCob(r.gateway_payment_id!)) {
          await db.from('payments').update({ status: 'cancelled' }).eq('id', r.id).eq('status', 'pending');
          out.removed++;
        }
      }
    } catch (e) {
      out.errors++;
      console.error('syncAllC6', r.id, (e as Error).message);
    }
  }
  return out;
}
