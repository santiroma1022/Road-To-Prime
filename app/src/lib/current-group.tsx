// El grupo que estás mirando. Inicio, Tabla, Muro y Progreso muestran siempre el mismo,
// y se recuerda para la próxima vez que abras la app.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

import {
  groupGoals, groupMembers, groupsOverview, groupWorkouts, myWorkouts, screenTimes, signedUrls,
  type Goal, type GroupOverview, type Member, type MyWorkout, type ScreenTime, type Workout,
} from './db';
import { addDays, todayAR } from './dates';
import { useSession } from './session';

const KEY = 'currentGroup';
export type GroupData = {
  groupId: string; members: Member[]; goals: Goal[]; workouts: Workout[]; screen: ScreenTime[]; urls: Record<string, string>;
};
type State = {
  groups: GroupOverview[] | null; group: GroupOverview | null; data: GroupData | null; mine: MyWorkout[];
  error: string | null; select: (id: string) => void; reload: () => Promise<void>;
};
const Ctx = createContext<State>({
  groups: null, group: null, data: null, mine: [], error: null, select: () => {}, reload: async () => {},
});

async function loadGroup(g: GroupOverview): Promise<GroupData> {
  const [members, goals] = await Promise.all([groupMembers(g.id), groupGoals(g.id)]);
  const workouts = g.kind === 'entrenamiento' ? await groupWorkouts(g.id) : [];
  const screen = g.kind === 'pantalla' ? await screenTimes(members.map((m) => m.user_id), addDays(todayAR(), -13)) : [];
  const urls = await signedUrls([...workouts.flatMap((w) => w.media), ...screen.map((r) => r.proof_path)]);
  return { groupId: g.id, members, goals, workouts, screen, urls };
}

export function CurrentGroupProvider({ children }: { children: ReactNode }) {
  const { session, profile } = useSession();
  const uid = profile ? session?.user.id : undefined;
  const [groups, setGroups] = useState<GroupOverview[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [data, setData] = useState<GroupData | null>(null);
  const [mine, setMine] = useState<MyWorkout[]>([]);
  const [error, setError] = useState<string | null>(null);
  const turn = useRef(0); // si pedís otro grupo antes de que llegue el anterior, gana el último

  const load = useCallback(async (wanted?: string) => {
    if (!uid) return;
    const t = ++turn.current;
    try {
      const id = wanted ?? await AsyncStorage.getItem(KEY);
      const [list, own] = await Promise.all([groupsOverview(uid), myWorkouts(uid)]);
      if (t !== turn.current) return;
      const g = list.find((x) => x.id === id) ?? list[0];
      setGroups(list); setMine(own); setSelected(g?.id ?? null);
      const d = g ? await loadGroup(g) : null;
      if (t !== turn.current) return;
      setData(d); setError(null);
    } catch (e) {
      if (t === turn.current) setError(e instanceof Error ? e.message : String(e));
    }
  }, [uid]);

  // Al salir de la cuenta (o entrar con otra) no queda nada de la anterior.
  useEffect(() => () => { turn.current++; setGroups(null); setData(null); setMine([]); setSelected(null); setError(null); }, [uid]);

  const select = useCallback((id: string) => {
    setSelected(id);
    AsyncStorage.setItem(KEY, id).catch(() => {});
    load(id);
  }, [load]);
  const reload = useCallback(() => load(), [load]);

  const group = groups?.find((g) => g.id === selected) ?? null;
  return (
    <Ctx.Provider value={{ groups, group, data: data?.groupId === selected ? data : null, mine, error, select, reload }}>
      {children}
    </Ctx.Provider>
  );
}

export const useCurrentGroup = () => useContext(Ctx);
// Igual, pero además recarga cada vez que volvés a la pantalla.
export function useFreshGroup() {
  const state = useContext(Ctx);
  const { reload } = state;
  useFocusEffect(useCallback(() => { reload(); }, [reload]));
  return state;
}
