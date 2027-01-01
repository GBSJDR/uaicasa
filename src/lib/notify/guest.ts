/**
 * Mensagens automáticas para o HÓSPEDE (WhatsApp, mesma conexão dos avisos aos anfitriões):
 *  1. Guia da casa, logo depois que a hospedagem é confirmada.
 *  2. Lembrete na véspera (ou no dia) da entrada, com horário e Wi-Fi.
 * Roda dentro da rotina agendada (a cada 10 min) e é idempotente: o envio fica marcado
 * nas observações internas da reserva, então nunca repete.
 * A senha do Wi-Fi vem da variável GUEST_WIFI_PASSWORD (nunca fica no código).
 * GUEST_MESSAGES=off desliga tudo.
 */
import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { addDays, formatBR, todayInSaoPaulo } from '../domain/dates';
import { sendWhatsApp } from './whatsapp';

const GUIA = 'https://uaicasa.com.br/guia';
const CONTATO = 'Bárbara (32) 98893-0613';
/** Só reservas confirmadas depois que a automação entrou no ar recebem o guia. */
const GUIA_DESDE = '2027-01-01T15:00:00Z';
const MARCA_GUIA = '[guia enviado';
const MARCA_LEMBRETE = '[lembrete enviado';
const ORIGENS = ['website', 'whatsapp', 'presencial', 'outro'];

type Row = {
  id: string; start_date: string; end_date: string; internal_notes: string | null;
  guests: { full_name?: string | null; phone?: string | null } | null;
};

const primeiroNome = (n?: string | null) => (n ?? '').trim().split(/\s+/)[0] || 'tudo bem';
const fone = (p?: string | null) => (p ?? '').replace(/\D/g, '');
const horaSP = (now = new Date()) => new Date(now.getTime() - 3 * 3_600_000).getUTCHours();

export function msgGuiaHospede(nome: string, start: string, end: string) {
  return [
    `Olá, ${nome}! Aqui é da UaiCasa. 🏡`,
    '',
    `Sua hospedagem de *${formatBR(start)}* a *${formatBR(end)}* está confirmada.`,
    '',
    'Preparamos um guia com tudo o que você precisa: horários de entrada e saída, como usar os chuveiros e o ar-condicionado, as regras da casa e dicas de passeios em São João del-Rei.',
    '',
    `👉 ${GUIA}`,
    '',
    `Qualquer dúvida, fale com a ${CONTATO}.`,
  ].join('\n');
}

export function msgLembreteHospede(nome: string, hoje: boolean, wifi: { ssid: string; senha: string } | null) {
  const linhas = [
    `Olá, ${nome}! ${hoje ? 'Hoje é' : 'Amanhã é'} o dia da sua chegada na UaiCasa. 🏡`,
    '',
    '🕑 A entrada é a partir das 14h.',
    `Avise o horário previsto de chegada para a ${CONTATO}, que recebe vocês no portão.`,
  ];
  if (wifi) linhas.push('', `📶 Wi-Fi: ${wifi.ssid}`, `🔑 Senha: ${wifi.senha}`);
  linhas.push('', `📖 Guia da casa: ${GUIA}`, '', 'Boa viagem e boa estadia!');
  return linhas.join('\n');
}

/** Marca a reserva antes de enviar (só uma execução consegue); desfaz se o envio falhar. */
async function enviarUmaVez(db: SupabaseClient, b: Row, marca: string, texto: string): Promise<'enviado' | 'pulado' | 'falhou'> {
  const numero = fone(b.guests?.phone);
  if (numero.length < 12) return 'pulado';
  const antes = b.internal_notes;
  const depois = `${antes ? `${antes}\n` : ''}${marca} ${formatBR(todayInSaoPaulo())}]`;
  let q = db.from('bookings').update({ internal_notes: depois }).eq('id', b.id);
  q = antes === null ? q.is('internal_notes', null) : q.eq('internal_notes', antes);
  const { data, error } = await q.select('id');
  if (error || !data?.length) return 'pulado';
  const r = await sendWhatsApp(texto, [numero]);
  if (r.sent > 0) return 'enviado';
  await db.from('bookings').update({ internal_notes: antes }).eq('id', b.id).eq('internal_notes', depois);
  return 'falhou';
}

export async function sendGuestMessages(db: SupabaseClient) {
  const out = { guia: 0, lembrete: 0, falhas: 0 };
  if ((process.env.GUEST_MESSAGES ?? '').toLowerCase() === 'off') return { ...out, desligado: true };
  const hoje = todayInSaoPaulo();
  const cols = 'id, start_date, end_date, internal_notes, guests(full_name, phone)';

  // 1. Guia: confirmadas nas últimas 48 h (e depois da entrada da automação no ar)
  const limite = new Date(Math.max(Date.parse(GUIA_DESDE), Date.now() - 48 * 3_600_000)).toISOString();
  const { data: novas } = await db.from('bookings').select(cols)
    .eq('mode', 'stay').eq('status', 'confirmed').in('source', ORIGENS)
    .gte('confirmed_at', limite).gte('end_date', hoje).limit(20);
  for (const b of (novas ?? []) as unknown as Row[]) {
    if ((b.internal_notes ?? '').includes(MARCA_GUIA)) continue;
    const r = await enviarUmaVez(db, b, MARCA_GUIA, msgGuiaHospede(primeiroNome(b.guests?.full_name), b.start_date, b.end_date));
    if (r === 'enviado') out.guia++; else if (r === 'falhou') out.falhas++;
  }

  // 2. Lembrete: quem entra amanhã (ou hoje, se reservou em cima da hora), em horário comercial
  const h = horaSP();
  if (h >= 9 && h < 20) {
    const senha = (process.env.GUEST_WIFI_PASSWORD ?? '').trim();
    const wifi = senha ? { ssid: (process.env.GUEST_WIFI_SSID ?? 'UAI CASA').trim(), senha } : null;
    const { data: chegando } = await db.from('bookings').select(cols)
      .eq('mode', 'stay').eq('status', 'confirmed').in('source', ORIGENS)
      .gte('start_date', hoje).lte('start_date', addDays(hoje, 1)).limit(20);
    for (const b of (chegando ?? []) as unknown as Row[]) {
      if ((b.internal_notes ?? '').includes(MARCA_LEMBRETE)) continue;
      const r = await enviarUmaVez(db, b, MARCA_LEMBRETE, msgLembreteHospede(primeiroNome(b.guests?.full_name), b.start_date === hoje, wifi));
      if (r === 'enviado') out.lembrete++; else if (r === 'falhou') out.falhas++;
    }
  }
  return out;
}
