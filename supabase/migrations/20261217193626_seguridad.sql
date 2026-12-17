-- =====================================================================
-- Road To Prime · migración 2: ajustes de seguridad del asesor de Supabase
-- =====================================================================

-- 1) Fijar search_path: así nadie puede "engañar" a estas funciones
--    creando objetos con el mismo nombre en otro esquema.
alter function public.today_ar()             set search_path = public;
alter function public.week_start(date)       set search_path = public;
alter function public.check_workout_date()   set search_path = public;

-- 2) Funciones de ayuda de los permisos: solo para usuarios con sesión.
--    Las políticas RLS las siguen usando; quien no inició sesión ya no puede llamarlas.
revoke execute on function public.is_member(uuid)                      from public, anon;
revoke execute on function public.is_group_admin(uuid)                 from public, anon;
revoke execute on function public.shares_group(uuid, public.group_kind) from public, anon;
revoke execute on function public.shares_any_group(uuid)               from public, anon;
revoke execute on function public.can_see_workout(uuid)                from public, anon;
grant  execute on function public.is_member(uuid)                      to authenticated;
grant  execute on function public.is_group_admin(uuid)                 to authenticated;
grant  execute on function public.shares_group(uuid, public.group_kind) to authenticated;
grant  execute on function public.shares_any_group(uuid)               to authenticated;
grant  execute on function public.can_see_workout(uuid)                to authenticated;

-- 3) La función del trigger que suma al creador como admin no se llama desde la app:
--    nadie necesita ejecutarla directo (el trigger funciona igual).
revoke execute on function public.add_creator_as_admin() from public, anon, authenticated;
