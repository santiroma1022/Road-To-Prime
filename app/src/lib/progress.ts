// Cuentas de rachas, metas y resúmenes. Son funciones puras: reciben datos ya cargados
// y no hablan con la base.
import { activeGoal, goalMet, type Goal, type Member, type MyWorkout, type ScreenTime, type Workout } from './db';
import { addDays, todayAR, weekStart } from './dates';

// Racha de días: seguidos hasta hoy, o hasta ayer si hoy todavía no entrenaste.
export function dayStreak(days: string[]): { current: number; record: number } {
  const set = new Set(days);
  let d = set.has(todayAR()) ? todayAR() : addDays(todayAR(), -1);
  let current = 0;
  for (; set.has(d); d = addDays(d, -1)) current++;
  let record = 0, run = 0, prev = '';
  for (const day of [...set].sort()) {
    run = prev && addDays(prev, 1) === day ? run + 1 : 1;
    record = Math.max(record, run);
    prev = day;
  }
  return { current, record };
}

// Semanas seguidas cumpliendo la meta de entrenos. La semana en curso suma recién cuando la cumplís,
// y no corta la racha mientras tanto.
export function weekStreak(goals: Goal[], uid: string, days: string[]): number {
  const count: Record<string, number> = {};
  for (const d of days) count[weekStart(d)] = (count[weekStart(d)] ?? 0) + 1;
  const met = (monday: string) => {
    const g = activeGoal(goals, uid, monday);
    return !!g && goalMet(g, count[monday] ?? 0);
  };
  const thisWeek = weekStart();
  let weeks = 0;
  // Un "como máximo" recién se puede dar por cumplido cuando la semana termina.
  if (met(thisWeek) && activeGoal(goals, uid)?.direction === 'al_menos') weeks++;
  for (let m = addDays(thisWeek, -7); met(m); m = addDays(m, -7)) weeks++;
  return weeks;
}

export type Standing = {
  id: string; name: string; avatar: string | null; goal?: Goal;
  value: number | null; // entrenos de la semana, o promedio de minutos de pantalla por día
  minutes: number; days: number; met: boolean;
};
const people = (members: Member[], uid: string) => members
  .map((m) => ({ id: m.user_id, name: m.profiles?.name ?? '¿?', avatar: m.profiles?.avatar_path ?? null }))
  // Vos primero y el resto por nombre: la tabla acompaña, no es un ranking.
  .sort((a, b) => (a.id === uid ? -1 : b.id === uid ? 1 : a.name.localeCompare(b.name)));

export function trainingWeek(members: Member[], goals: Goal[], workouts: Workout[], uid: string, monday = weekStart()): Standing[] {
  const inWeek = workouts.filter((w) => w.done_on >= monday && w.done_on <= addDays(monday, 6));
  return people(members, uid).map((p) => {
    const own = inWeek.filter((w) => w.user_id === p.id);
    const goal = activeGoal(goals, p.id, monday);
    return { ...p, goal, value: own.length, minutes: own.reduce((a, w) => a + (w.minutes ?? 0), 0),
      days: new Set(own.map((w) => w.done_on)).size, met: !!goal && goalMet(goal, own.length) };
  });
}

// SUPUESTO (de la primera versión): la meta de pantalla es un promedio diario en minutos.
export function screenWeek(members: Member[], goals: Goal[], rows: ScreenTime[], uid: string, monday = weekStart()): Standing[] {
  return people(members, uid).map((p) => {
    const own = rows.filter((r) => r.user_id === p.id && r.day >= monday && r.day <= addDays(monday, 6));
    const minutes = own.reduce((a, r) => a + r.minutes, 0);
    const value = own.length ? Math.round(minutes / own.length) : null;
    const goal = activeGoal(goals, p.id, monday);
    return { ...p, goal, value, minutes, days: own.length, met: !!goal && value != null && goalMet(goal, value) };
  });
}

// Actividades más frecuentes: [['Gym', 32], ['Correr', 14]]
export function topActivities(workouts: MyWorkout[]): [string, number][] {
  const count: Record<string, number> = {};
  for (const w of workouts) if (w.activity) count[w.activity] = (count[w.activity] ?? 0) + 1;
  return Object.entries(count).sort((a, b) => b[1] - a[1]);
}

// "Gym · 60 min · 5 km"
export const workoutLine = (w: Workout) => [w.activity, w.minutes != null && `${w.minutes} min`, w.km != null && `${String(w.km).replace('.', ',')} km`].filter(Boolean).join(' · ');
