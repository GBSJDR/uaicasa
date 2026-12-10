import { describe, expect, it } from 'vitest';
import { buildICS, daysToRanges, parseICS } from './ics';

// Formato real do calendário exportado pelo Airbnb
const AIRBNB = [
  'BEGIN:VCALENDAR', 'PRODID:-//Airbnb Inc//Hosting Calendar 1.0//EN', 'CALSCALE:GREGORIAN', 'VERSION:2.0',
  'BEGIN:VEVENT', 'DTEND;VALUE=DATE:20270110', 'DTSTART;VALUE=DATE:20270107', 'UID:1418fb94e984-3c5c1b6a2e3a0a7a9d6d5f5c',
  ' 3f1b2a0e@airbnb.com', 'DESCRIPTION:Reservation URL: https://www.airbnb.com/hosting/reservations/details/HMABC\\nPhone',
  'SUMMARY:Reserved', 'END:VEVENT',
  'BEGIN:VEVENT', 'DTEND;VALUE=DATE:20270201', 'DTSTART;VALUE=DATE:20270130', 'UID:7f662ec65913-x@airbnb.com',
  'SUMMARY:Airbnb (Not available)', 'END:VEVENT',
  'END:VCALENDAR',
].join('\r\n');

describe('iCal', () => {
  it('lê o calendário do Airbnb (inclusive UID dobrado em duas linhas)', () => {
    const ev = parseICS(AIRBNB);
    expect(ev).toEqual([
      { uid: '1418fb94e984-3c5c1b6a2e3a0a7a9d6d5f5c3f1b2a0e@airbnb.com', start: '2027-01-07', end: '2027-01-10', summary: 'Reserved' },
      { uid: '7f662ec65913-x@airbnb.com', start: '2027-01-30', end: '2027-02-01', summary: 'Airbnb (Not available)' },
    ]);
  });

  it('agrupa dias ocupados e gera .ics válido', () => {
    const r = daysToRanges(['2027-03-02', '2027-03-01', '2027-03-03', '2027-03-10']);
    expect(r).toEqual([{ start: '2027-03-01', end: '2027-03-04' }, { start: '2027-03-10', end: '2027-03-11' }]);
    const ics = buildICS(r.map((x, i) => ({ ...x, uid: `u${i}` })), { name: 'UaiCasa', stamp: new Date('2026-12-02T00:00:00Z') });
    expect(ics).toContain('DTSTART;VALUE=DATE:20270301\r\nDTEND;VALUE=DATE:20270304');
    expect(parseICS(ics).map((e) => [e.start, e.end])).toEqual([['2027-03-01', '2027-03-04'], ['2027-03-10', '2027-03-11']]);
  });
});

describe('marcador de fim de janela do Airbnb', () => {
  it('ignora "Not available" a mais de 300 dias; mantém reservas e bloqueios próximos', async () => {
    const { isWindowMarker } = await import('./sync');
    expect(isWindowMarker({ summary: 'Airbnb (Not available)', start: '2027-12-10' }, '2026-12-10')).toBe(true);
    expect(isWindowMarker({ summary: 'Airbnb (Not available)', start: '2027-02-10' }, '2026-12-10')).toBe(false);
    expect(isWindowMarker({ summary: 'Reserved', start: '2027-12-10' }, '2026-12-10')).toBe(false);
  });
});
