// =====================================================================
// Capa de datos: TODAS las llamadas a la base están en este archivo.
// Las pantallas nunca hablan con Supabase directamente: usan estas funciones.
// Así, si mañana cambia una tabla, se arregla acá y no en cada pantalla.
// =====================================================================
import * as Crypto from 'expo-crypto';

import { supabase } from './supabase';
import { addDays, weekStart } from './dates';

const BUCKET = 'pruebas'; // bucket privado con fotos de entrenos y capturas

export type GroupKind = 'entrenamiento' | 'pantalla';
export type Direction = 'al_menos' | 'como_maximo';
export type Profile = { id: string; name: string; bio: string | null; avatar_path: string | null };
type Author = { name: string; avatar_path: string | null };
export type Group = { id: string; name: string; kind: GroupKind; invite_code: string; role?: string };
export type Member = { user_id: string; role: string; profiles: { name: string; bio: string | null; avatar_path: string | null } | null };
export type Workout = {
  id: string; user_id: string; done_on: string; activity: string | null; minutes: number | null;
  km: number | null; note: string | null; media: string[]; created_at: string;
  profiles: Author | null; reactions: { user_id: string; emoji: string; profiles: { name: string } | null }[];
};
export type ScreenTime = { user_id: string; day: string; minutes: number; proof_path: string };
export type Goal = {
  id: string; group_id: string; user_id: string | null; title: string; target: number;
  direction: Direction; period: string; starts_on: string; ends_on: string | null;
};
// Una foto elegida en el celular, antes de subirla.
export type LocalFile = { uri: string; mimeType?: string | null; fileName?: string | null };

// Si Supabase devuelve un error lo convertimos en excepción, para mostrarlo en pantalla.
// (Si no hubo error, los datos están: por eso devolvemos el tipo sin "null".)
function check<T>(res: { data: T; error: { message: string } | null }): NonNullable<T> {
  if (res.error) throw new Error(res.error.message);
  return res.data as NonNullable<T>;
}

// ---------- Cuenta ----------
export async function signUp(email: string, password: string) {
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) throw new Error(error.message);
  return data; // data.session es null si hay que confirmar el mail primero
}
export async function signIn(email: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message === 'Invalid login credentials'
    ? 'Mail o contraseña incorrectos (o la cuenta todavía no está confirmada).' : error.message);
}
// Manda el mail para elegir una contraseña nueva. El link abre la versión web de la app.
export async function sendPasswordReset(email: string, redirectTo?: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
  if (error) throw new Error(error.message);
}
export async function setNewPassword(password: string) {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw new Error(error.message);
}
export async function signOut() {
  await supabase.auth.signOut();
}

// ---------- Perfil ----------
// La cuenta (auth.users) la maneja Supabase; el perfil público (nombre, bio) lo creamos nosotros.
export async function getProfile(uid: string): Promise<Profile | null> {
  const { data, error } = await supabase.from('profiles').select('id, name, bio, avatar_path').eq('id', uid).maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}
export async function saveProfile(uid: string, name: string, bio: string) {
  check(await supabase.from('profiles').upsert({ id: uid, name, bio: bio || null }));
}
// La foto de perfil va al mismo bucket privado: la ven quienes comparten un grupo con vos.
export async function saveAvatar(uid: string, file: LocalFile) {
  const avatar_path = await uploadProof(uid, file);
  check(await supabase.from('profiles').update({ avatar_path }).eq('id', uid));
}

// ---------- Grupos ----------
export async function myGroups(uid: string): Promise<Group[]> {
  const rows = check(await supabase.from('group_members')
    .select('role, groups(id, name, kind, invite_code)').eq('user_id', uid));
  return (rows as any[]).filter((r) => r.groups).map((r) => ({ ...r.groups, role: r.role }));
}
// Para la pantalla de inicio: cada grupo con sus caras y cuánto se movió esta semana.
export type GroupOverview = Group & { members: { id: string; name: string; avatar: string | null }[]; weekCount: number };
export async function groupsOverview(uid: string): Promise<GroupOverview[]> {
  const groups = await myGroups(uid);
  if (!groups.length) return [];
  const ids = groups.map((g) => g.id);
  const monday = weekStart();
  const [members, shares] = await Promise.all([
    supabase.from('group_members').select('group_id, user_id, profiles(name, avatar_path)').in('group_id', ids).then(check),
    // "!inner" = solo las publicaciones cuyo entreno cumple el filtro de fecha.
    supabase.from('workout_shares').select('group_id, workouts!inner(done_on)').in('group_id', ids)
      .gte('workouts.done_on', monday).then(check),
  ]);
  const screenIds = [...new Set((members as any[]).filter((m) =>
    groups.find((g) => g.id === m.group_id)?.kind === 'pantalla').map((m) => m.user_id))];
  const screen = screenIds.length
    ? check(await supabase.from('screen_time').select('user_id').in('user_id', screenIds).gte('day', monday))
    : [];
  return groups.map((g) => {
    const mem = (members as any[]).filter((m) => m.group_id === g.id)
      .map((m) => ({ id: m.user_id as string, name: (m.profiles?.name ?? '¿?') as string, avatar: (m.profiles?.avatar_path ?? null) as string | null }));
    const weekCount = g.kind === 'entrenamiento'
      ? (shares as any[]).filter((x) => x.group_id === g.id).length
      : (screen as any[]).filter((x) => mem.some((m) => m.id === x.user_id)).length;
    return { ...g, members: mem, weekCount };
  });
}
export async function createGroup(name: string, kind: GroupKind): Promise<Group> {
  // created_by lo completa la base con tu id, y un trigger te agrega como admin.
  return check(await supabase.from('groups').insert({ name, kind }).select().single());
}
export async function joinGroup(code: string): Promise<string> {
  // Función de la base: valida el código y te suma como miembro. Devuelve el id del grupo.
  return check(await supabase.rpc('join_group', { code }));
}
export async function getGroup(id: string): Promise<Group | null> {
  const { data, error } = await supabase.from('groups').select('id, name, kind, invite_code').eq('id', id).maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}
export async function groupMembers(groupId: string): Promise<Member[]> {
  return check(await supabase.from('group_members')
    .select('user_id, role, profiles(name, bio, avatar_path)').eq('group_id', groupId)) as any;
}
export async function leaveGroup(groupId: string, uid: string) {
  check(await supabase.from('group_members').delete().eq('group_id', groupId).eq('user_id', uid));
}

// ---------- Archivos (fotos y capturas) ----------
// Cada uno sube a su carpeta: "<tu id>/<nombre al azar>.<ext>" (la base lo exige así).
export async function uploadProof(uid: string, file: LocalFile): Promise<string> {
  const type = file.mimeType || 'image/jpeg';
  const ext = (file.fileName?.split('.').pop() || type.split('/')[1] || 'jpg').toLowerCase();
  const path = `${uid}/${Crypto.randomUUID()}.${ext}`;
  const body = await (await fetch(file.uri)).arrayBuffer(); // leemos el archivo del celular
  check(await supabase.storage.from(BUCKET).upload(path, body, { contentType: type }));
  return path;
}
// El bucket es privado: para mostrar una imagen pedimos links que duran 1 hora.
export async function signedUrls(paths: string[]): Promise<Record<string, string>> {
  if (!paths.length) return {};
  const rows = check(await supabase.storage.from(BUCKET).createSignedUrls(paths, 3600));
  const out: Record<string, string> = {};
  for (const r of rows) if (r.path && r.signedUrl) out[r.path] = r.signedUrl;
  return out;
}

// ---------- Entrenos ----------
export async function addWorkout(uid: string, w: {
  activity: string; minutes: number | null; km: number | null; note: string;
  done_on: string; files: LocalFile[]; groupIds: string[];
}) {
  const media: string[] = [];
  for (const f of w.files) media.push(await uploadProof(uid, f));
  // Creamos el id acá (y no pedimos que la base lo devuelva) porque el permiso para VER
  // un entreno se revisa con una función que todavía no ve la fila recién insertada.
  const row = { id: Crypto.randomUUID() };
  check(await supabase.from('workouts').insert({
    id: row.id, activity: w.activity || null, minutes: w.minutes, km: w.km, note: w.note || null,
    done_on: w.done_on, media,
  }));
  // El entreno se publica solo en los grupos que elegiste.
  check(await supabase.from('workout_shares')
    .insert(w.groupIds.map((group_id) => ({ workout_id: row.id, group_id }))));
}
// "profiles!workouts_user_id_fkey": aclaramos que queremos el perfil del AUTOR del entreno.
// Sin esto la base no sabe si nos referimos al autor o a quienes reaccionaron (la tabla
// reactions también une entrenos con perfiles).
const WORKOUT = 'id, user_id, done_on, activity, minutes, km, note, media, created_at, ' +
  'profiles!workouts_user_id_fkey(name, avatar_path), reactions(user_id, emoji, profiles!reactions_user_id_fkey(name))';
export async function groupWorkouts(groupId: string): Promise<Workout[]> {
  // Ordenado en la base: si el grupo tiene más de 200 entrenos, llegan los más nuevos.
  const rows = check(await supabase.from('workout_shares').select(`workouts(${WORKOUT})`)
    .eq('group_id', groupId).order('workouts(created_at)', { ascending: false }).limit(200));
  return (rows as any[]).map((r) => r.workouts).filter(Boolean)
    .sort((a: Workout, b: Workout) => b.created_at.localeCompare(a.created_at));
}
export async function getWorkout(id: string): Promise<Workout | null> {
  const { data, error } = await supabase.from('workouts').select(WORKOUT).eq('id', id).maybeSingle();
  if (error) throw new Error(error.message);
  return data as any;
}
// Todos mis entrenos (estén o no publicados en un grupo): para la racha y el progreso.
export type MyWorkout = Pick<Workout, 'id' | 'done_on' | 'activity' | 'minutes' | 'media'>;
export async function myWorkouts(uid: string): Promise<MyWorkout[]> {
  return check(await supabase.from('workouts').select('id, done_on, activity, minutes, media')
    .eq('user_id', uid).order('done_on', { ascending: false }).order('created_at', { ascending: false })) as any;
}
export async function setReaction(uid: string, workoutId: string, emoji: string) {
  check(await supabase.from('reactions')
    .upsert({ user_id: uid, workout_id: workoutId, emoji }, { onConflict: 'user_id,workout_id' }));
}
export async function removeReaction(uid: string, workoutId: string) {
  check(await supabase.from('reactions').delete().eq('user_id', uid).eq('workout_id', workoutId));
}

// ---------- Tiempo en pantalla ----------
export async function saveScreenTime(uid: string, day: string, minutes: number, file: LocalFile) {
  const proof_path = await uploadProof(uid, file);
  // Una fila por persona y día: si ya cargaste ese día, se reemplaza.
  check(await supabase.from('screen_time').upsert(
    { user_id: uid, day, minutes, proof_path, updated_at: new Date().toISOString() },
    { onConflict: 'user_id,day' }));
}
export async function screenTimes(userIds: string[], fromDay: string): Promise<ScreenTime[]> {
  if (!userIds.length) return [];
  return check(await supabase.from('screen_time').select('user_id, day, minutes, proof_path')
    .in('user_id', userIds).gte('day', fromDay).order('day', { ascending: false }));
}

// ---------- Metas ----------
export async function groupGoals(groupId: string): Promise<Goal[]> {
  return check(await supabase.from('goals').select('*').eq('group_id', groupId)
    .order('created_at', { ascending: false }));
}
// Tu meta semanal en un grupo. longTerm = sin fecha de fin (vale todas las semanas).
export async function addMyGoal(uid: string, groupId: string, g: {
  title: string; target: number; direction: Direction; longTerm: boolean;
}) {
  const monday = weekStart();
  check(await supabase.from('goals').insert({
    group_id: groupId, user_id: uid, title: g.title, target: g.target, direction: g.direction,
    period: 'semana', starts_on: monday, ends_on: g.longTerm ? null : addDays(monday, 6),
  }));
}
export async function deleteGoal(goalId: string) {
  check(await supabase.from('goals').delete().eq('id', goalId));
}
// La meta que vale en una semana (por defecto, esta) para una persona: la más nueva.
export function activeGoal(goals: Goal[], uid: string, monday = weekStart()): Goal | undefined {
  return goals.find((g) => g.user_id === uid && g.starts_on <= monday && (g.ends_on == null || g.ends_on >= monday));
}
export function goalMet(goal: Goal, value: number): boolean {
  return goal.direction === 'como_maximo' ? value <= goal.target : value >= goal.target;
}

// ---------- Empujones (alientos y recordatorios) ----------
export type NudgeKind = 'aliento' | 'recordatorio';
export async function sendNudge(groupId: string, toUser: string, kind: NudgeKind) {
  // from_user lo completa la base con tu id.
  check(await supabase.from('nudges').insert({ group_id: groupId, to_user: toUser, kind }));
}
// Lo que te mandaron: empujones y reacciones a tus entrenos, lo más nuevo primero.
export type Notice = {
  key: string; at: string; from: { id: string; name: string; avatar: string | null };
  kind: NudgeKind | 'reaccion'; text: string; workoutId?: string;
};
export async function myNotices(uid: string): Promise<Notice[]> {
  const [nudges, reactions] = await Promise.all([
    supabase.from('nudges').select('id, kind, message, created_at, from_user, profiles!nudges_from_user_fkey(name, avatar_path), groups(name)')
      .eq('to_user', uid).order('created_at', { ascending: false }).limit(50).then(check),
    supabase.from('reactions').select('user_id, emoji, created_at, workout_id, profiles!reactions_user_id_fkey(name, avatar_path), workouts!inner(user_id, activity)')
      .eq('workouts.user_id', uid).neq('user_id', uid).order('created_at', { ascending: false }).limit(50).then(check),
  ]);
  const person = (id: string, p: Author | null) => ({ id, name: p?.name ?? '¿?', avatar: p?.avatar_path ?? null });
  return [
    ...(nudges as any[]).map((n): Notice => ({
      key: n.id, at: n.created_at, from: person(n.from_user, n.profiles), kind: n.kind,
      text: (n.kind === 'aliento' ? 'te mandó aliento' : 'te recordó tu meta') + (n.groups ? ` en ${n.groups.name}` : '')
        + (n.message ? `: “${n.message}”` : ''),
    })),
    ...(reactions as any[]).map((r): Notice => ({
      key: r.workout_id + r.user_id, at: r.created_at, from: person(r.user_id, r.profiles), kind: 'reaccion',
      text: `reaccionó ${r.emoji} a tu ${r.workouts.activity || 'entreno'}`, workoutId: r.workout_id,
    })),
  ].sort((a, b) => b.at.localeCompare(a.at));
}

// ---------- Voto del lunes: quién se esforzó más ----------
export type Vote = { voter: string; voted_for: string };
export async function weekVotes(groupId: string, week: string): Promise<Vote[]> {
  return check(await supabase.from('weekly_votes').select('voter, voted_for').eq('group_id', groupId).eq('week', week));
}
export async function castVote(uid: string, groupId: string, week: string, votedFor: string) {
  // Un voto por persona, grupo y semana: si ya votaste, se cambia.
  check(await supabase.from('weekly_votes').upsert(
    { group_id: groupId, week, voter: uid, voted_for: votedFor }, { onConflict: 'group_id,week,voter' }));
}
