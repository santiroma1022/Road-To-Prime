-- =====================================================================
-- Road To Prime · migración 3: metas de largo plazo y metas de "máximo"
-- =====================================================================

-- 1) Si el número de la meta es un mínimo o un máximo.
--    Entrenamiento: "al menos 4 entrenos". Menos pantalla: "como máximo 300 minutos".
create type public.goal_direction as enum ('al_menos', 'como_maximo');
alter table public.goals
  add column direction public.goal_direction not null default 'al_menos';

-- 2) Una meta semanal puede no tener fecha de fin: vale todas las semanas
--    hasta que se cambie (ej. "promedio semanal de 5 horas" en Menos pantalla).
--    Si tiene fin, sigue siendo una sola semana: de lunes a domingo.
alter table public.goals drop constraint goals_check1;
alter table public.goals add constraint goals_semana_check
  check (period <> 'semana'
         or (starts_on = public.week_start(starts_on)
             and (ends_on is null or ends_on = starts_on + 6)));
