export const DN = ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab'] as const;
export const DL = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'] as const;
export const MNF = [
  'Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno',
  'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre',
] as const;

const FIXED_HOLIDAYS = new Set([
  '01-01', // Capodanno
  '01-06', // Epifania
  '04-25', // Liberazione
  '05-01', // Festa del Lavoro
  '06-02', // Festa della Repubblica
  '08-15', // Ferragosto
  '11-01', // Ognissanti
  '12-08', // Immacolata Concezione
  '12-25', // Natale
  '12-26', // Santo Stefano
]);

/** Meeus/Jones/Butcher Gregorian Easter Monday [month0, day] */
export function easterMonday(year: number): [number, number] {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  const em = new Date(Date.UTC(year, month - 1, day + 1));
  return [em.getUTCMonth(), em.getUTCDate()];
}

export function isItalianHolidayDate(isoDate: string): boolean {
  const y = Number(isoDate.slice(0, 4));
  const m = Number(isoDate.slice(5, 7)) - 1;
  const d = Number(isoDate.slice(8, 10));
  if (FIXED_HOLIDAYS.has(isoDate.slice(5))) return true;
  const [emM, emD] = easterMonday(y);
  return m === emM && d === emD;
}

export function isItalianHoliday(year: number, month0: number, day: number): boolean {
  const mm = String(month0 + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  if (FIXED_HOLIDAYS.has(`${mm}-${dd}`)) return true;
  const [emM, emD] = easterMonday(year);
  return month0 === emM && day === emD;
}

export const monthKeyOf = (y: number, m0: number): string =>
  `${y}-${String(m0 + 1).padStart(2, '0')}`;

export const daysInMonth = (y: number, m0: number): number =>
  new Date(y, m0 + 1, 0).getDate();

export const dowOf = (y: number, m0: number, d: number): number =>
  new Date(y, m0, d).getDay();

export const wkendOf = (y: number, m0: number, d: number): boolean =>
  dowOf(y, m0, d) % 6 === 0;

export const wkOf = (y: number, m0: number, d: number): number =>
  Math.floor((d - 1 + ((dowOf(y, m0, 1) + 6) % 7)) / 7);

export const wsOf = (y: number, m0: number, k: number): number =>
  7 * k - ((dowOf(y, m0, 1) + 6) % 7) + 1;

export const isoFromDate = (d: Date): string => d.toISOString().slice(0, 10);

export const isoYMD = (y: number, m0: number, d: number): string =>
  `${y}-${String(m0 + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

export const fd = (isoStr: string): string =>
  isoStr && isoStr.length >= 10
    ? `${isoStr.slice(8, 10)}/${isoStr.slice(5, 7)}/${isoStr.slice(0, 4)}`
    : '—';

export const parseYMD = (isoStr: string): { y: number; m: number; d: number } => ({
  y: Number(isoStr.slice(0, 4)),
  m: Number(isoStr.slice(5, 7)) - 1,
  d: Number(isoStr.slice(8, 10)),
});

export function workingDaysBetween(startIso: string, endIso: string): string[] {
  const out: string[] = [];
  if (!startIso) return out;
  const end = endIso && endIso >= startIso ? endIso : startIso;
  for (
    let t = Date.parse(`${startIso}T12:00:00Z`), z = Date.parse(`${end}T12:00:00Z`);
    t <= z;
    t += 864e5
  ) {
    const s = isoFromDate(new Date(t));
    const w = new Date(t).getUTCDay();
    if (w > 0 && w < 6 && !isItalianHolidayDate(s)) out.push(s);
  }
  return out;
}

export function workingHoursInMonth(y: number, m0: number): number {
  const nd = daysInMonth(y, m0);
  let n = 0;
  for (let d = 1; d <= nd; d++) {
    if (!wkendOf(y, m0, d) && !isItalianHoliday(y, m0, d)) n++;
  }
  return n * 8;
}
