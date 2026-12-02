import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/data/repository';
import { syncC6Payment } from '@/lib/payments/c6Sync';

export const runtime = 'nodejs';

/**
 * Aviso do C6 (o banco chama {webhookUrl}/pix). O corpo é só um gatilho: cada txid é
 * reconsultado no C6 antes da baixa. Responde sempre 200 (o banco repete o aviso se falhar).
 */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const db = supabaseAdmin();
  const txids: string[] = Array.isArray(body?.pix) ? body.pix.map((p: any) => String(p?.txid ?? '')).filter(Boolean) : [];
  if (db) {
    for (const txid of txids.slice(0, 20)) {
      const { data: p } = await db.from('payments').select('id').eq('gateway', 'c6').eq('gateway_payment_id', txid).maybeSingle();
      if (!p) continue; // Pix de outro sistema ou desconhecido
      try { await syncC6Payment(db, p.id); } catch (e) { console.error('webhook C6', txid, (e as Error).message); }
    }
  }
  return NextResponse.json({ ok: true });
}
