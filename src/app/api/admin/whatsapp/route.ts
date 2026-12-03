import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin/auth';
import { sendWhatsApp, whatsappConnect, whatsappStatus } from '@/lib/notify/whatsapp';

export const dynamic = 'force-dynamic';

export async function GET() {
  await requireAdmin();
  return NextResponse.json(await whatsappStatus());
}

export async function POST(req: Request) {
  const user = await requireAdmin();
  const { action } = await req.json().catch(() => ({}));
  if (action === 'connect') return NextResponse.json(await whatsappConnect());
  if (action === 'test')
    return NextResponse.json(await sendWhatsApp(`🔔 Teste de aviso da UaiCasa, enviado por ${user.name.split(' ')[0]} pelo painel. Está funcionando!`));
  return NextResponse.json({ error: 'ação inválida' }, { status: 400 });
}
