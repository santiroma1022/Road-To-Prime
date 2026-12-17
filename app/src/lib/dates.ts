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
  return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`;
}
