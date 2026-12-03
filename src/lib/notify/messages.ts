import { formatBR } from '../domain/dates';
import { brl } from '../domain/pricing';
import type { Quote } from '../domain/types';

const PAINEL = 'https://uaicasa.com.br/admin';

export function msgNewBooking(i: { code: string; q: Quote; name: string; phone: string; payment: string }) {
  const { q } = i;
  const quando = q.mode === 'stay' ? `${formatBR(q.startDate)} → ${formatBR(q.endDate)} (${q.nights} diárias)` : `${formatBR(q.startDate)} (evento)`;
  return [
    `🏡 *Nova reserva no site* — ${i.code}`,
    `${q.mode === 'stay' ? '🛏️ Hospedagem' : '🎉 Evento'}: ${quando}`,
    `👤 ${i.name} • ${i.phone}`,
    `👥 ${q.guests} pessoa(s)`,
    `💰 Total ${brl(q.totalCents)} • Sinal ${brl(q.amountDueNowCents)}`,
    `⏳ ${i.payment}`,
    PAINEL,
  ].join('\n');
}

export function msgPaid(i: { code: string; amountCents: number; name?: string; start?: string; end?: string }) {
  const quando = i.start ? `\n📅 ${formatBR(i.start)}${i.end && i.end !== i.start ? ` → ${formatBR(i.end)}` : ''}` : '';
  return `✅ *PIX recebido* — reserva ${i.code} confirmada\n💰 ${brl(i.amountCents)}${i.name ? ` • ${i.name}` : ''}${quando}\n${PAINEL}`;
}

export function msgAirbnb(i: { added: { start: string; end: string; summary: string }[]; removed: number; conflicts: string[] }) {
  const lines: string[] = [];
  for (const a of i.added)
    lines.push(`🏠 *Airbnb:* ${/reserv/i.test(a.summary) ? 'nova reserva' : 'datas bloqueadas'} ${formatBR(a.start)} → ${formatBR(a.end)} (saída). Já bloqueado no site.`);
  if (i.removed) lines.push(`🏠 Airbnb liberou ${i.removed} período(s); as datas voltaram a ficar livres no site.`);
  for (const c of i.conflicts) lines.push(`⚠️ *RESERVA DUPLICADA*: o Airbnb ocupou ${c}, que já está vendido no site. Resolva cancelando uma das duas.`);
  return lines.length ? `${lines.join('\n')}\n${PAINEL}` : null;
}
