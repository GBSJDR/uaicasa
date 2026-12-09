import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin/auth';
import { sendWhatsApp, whatsappConnect, whatsappLogout, whatsappSaveConfig, whatsappStatus } from '@/lib/notify/whatsapp';

export const dynamic = 'force-dynamic';

export async function GET() {
  await requireAdmin();
  return NextResponse.json(await whatsappStatus());
}

export async function POST(req: Request) {
  const user = await requireAdmin();
  const body = await req.json().catch(() => ({}));
  switch (body.action) {
    case 'config':
      try {
        await whatsappSaveConfig({ url: String(body.url ?? ''), key: body.key ? String(body.key) : undefined, numbers: String(body.numbers ?? '') });
        return NextResponse.json({ ok: true });
      } catch (e) {
        return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 400 });
      }
    case 'connect':
      return NextResponse.json(await whatsappConnect());
    case 'logout':
      return NextResponse.json(await whatsappLogout());
    case 'test':
      return NextResponse.json(await sendWhatsApp(`🔔 Teste de aviso da UaiCasa, enviado por ${user.name.split(' ')[0]} pelo painel. Está funcionando!`));
    default:
      return NextResponse.json({ error: 'ação inválida' }, { status: 400 });
  }
}
