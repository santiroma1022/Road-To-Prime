// Fechas siempre con la hora de Argentina, igual que la base (today_ar, week_start).
// Formato 'AAAA-MM-DD', que es como Postgres guarda las fechas.

export function todayAR(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Argentina/Buenos_Aires', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)!.value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export function addDays(isoDate: string, n: number): string {
  const d = new Date(isoDate + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// El lunes de la semana de esa fecha (la semana va de lunes a domingo).
export function weekStart(isoDate: string = todayAR()): string {
  const dow = (new Date(isoDate + 'T12:00:00Z').getUTCDay() + 6) % 7; // lunes = 0
  return addDays(isoDate, -dow);
}

const DAYS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
export function prettyDay(isoDate: string): string {
  if (isoDate === todayAR()) return 'hoy';
  if (isoDate === addDays(todayAR(), -1)) return 'ayer';
  const d = new Date(isoDate + 'T12:00:00Z');
  return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()}/${d.getUTCMonth() + 1}`;
}

export function fmtMinutes(m: number): string {
  if (m < 60) return `${m} min`;
  return m % 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${Math.floor(m / 60)} h`;
}

// "hace 5 min", "hace 3 h", "ayer", "lun 14/12"
export function timeAgo(isoDateTime: string): string {
  const diff = (Date.now() - new Date(isoDateTime).getTime()) / 60000; // minutos
  if (diff < 1) return 'recién';
  if (diff < 60) return `hace ${Math.floor(diff)} min`;
  if (diff < 24 * 60) return `hace ${Math.floor(diff / 60)} h`;
  return prettyDay(isoDateTime.slice(0, 10));
}

// "14 al 20 de dic"
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
export function weekLabel(monday: string = weekStart()): string {
  const sunday = addDays(monday, 6);
  const d = (iso: string) => Number(iso.slice(8, 10));
  const m = (iso: string) => MONTHS[Number(iso.slice(5, 7)) - 1];
  return m(monday) === m(sunday)
    ? `${d(monday)} al ${d(sunday)} de ${m(sunday)}`
    : `${d(monday)} de ${m(monday)} al ${d(sunday)} de ${m(sunday)}`;
}
