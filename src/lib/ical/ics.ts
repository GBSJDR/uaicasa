/** Leitura e geração de calendários iCal (RFC 5545) — o formato usado por Airbnb e Booking. */
import { addDays, type ISODate } from '../domain/dates';

export interface IcsEvent {
  uid: string;
  start: ISODate; // primeiro dia ocupado (check-in)
  end: ISODate; // dia da saída (exclusivo)
  summary: string;
}

/** Junta linhas "dobradas" (continuação começa com espaço/tab) */
function unfold(text: string): string[] {
  return text.replace(/\r\n/g, '\n').replace(/\n[ \t]/g, '').split('\n');
}

/** 20270105 ou 20270105T140000Z → 2027-01-05 */
function toDate(v: string): ISODate | null {
  const m = v.match(/^(\d{4})(\d{2})(\d{2})/);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
}

export function parseICS(text: string): IcsEvent[] {
  const out: IcsEvent[] = [];
  let cur: Partial<IcsEvent> | null = null;
  for (const line of unfold(text)) {
    if (line === 'BEGIN:VEVENT') cur = {};
    else if (line === 'END:VEVENT') {
      if (cur?.start) {
        const end = cur.end && cur.end > cur.start ? cur.end : addDays(cur.start, 1);
        out.push({ uid: cur.uid || `${cur.start}-${end}`, start: cur.start, end, summary: cur.summary ?? '' });
      }
      cur = null;
    } else if (cur) {
      const i = line.indexOf(':');
      if (i < 0) continue;
      const name = line.slice(0, i).split(';')[0].toUpperCase();
      const value = line.slice(i + 1).trim();
      if (name === 'UID') cur.uid = value;
      else if (name === 'DTSTART') cur.start = toDate(value) ?? undefined;
      else if (name === 'DTEND') cur.end = toDate(value) ?? undefined;
      else if (name === 'SUMMARY') cur.summary = value.replace(/\\,/g, ',').replace(/\;/g, ';').replace(/\\n/gi, ' ');
    }
  }
  return out;
}

const ymd = (d: ISODate) => d.replace(/-/g, '');

/** Gera um .ics com períodos ocupados (dias inteiros). */
export function buildICS(ranges: { start: ISODate; end: ISODate; uid: string }[], opts: { name: string; stamp: Date }): string {
  const stamp = opts.stamp.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//UaiCasa//Reservas//PT-BR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    `X-WR-CALNAME:${opts.name}`,
  ];
  for (const r of ranges) {
    lines.push(
      'BEGIN:VEVENT', `UID:${r.uid}@uaicasa.com.br`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${ymd(r.start)}`, `DTEND;VALUE=DATE:${ymd(r.end)}`,
      'SUMMARY:Indisponível (UaiCasa)', 'TRANSP:OPAQUE', 'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}

/** Agrupa dias ocupados consecutivos em intervalos [início, fim) */
export function daysToRanges(days: ISODate[]): { start: ISODate; end: ISODate }[] {
  const sorted = [...new Set(days)].sort();
  const out: { start: ISODate; end: ISODate }[] = [];
  for (const d of sorted) {
    const last = out[out.length - 1];
    if (last && last.end === d) last.end = addDays(d, 1);
    else out.push({ start: d, end: addDays(d, 1) });
  }
  return out;
}
