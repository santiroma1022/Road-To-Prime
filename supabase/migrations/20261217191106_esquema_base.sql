-- =====================================================================
-- Road To Prime · migración 1: esquema base (varios grupos, dos tipos)
-- Probada en Postgres 16 con usuarios de prueba.
-- =====================================================================

-- ---------- Tipos fijos ----------
create type public.group_kind  as enum ('entrenamiento', 'pantalla');
create type public.member_role as enum ('admin', 'miembro');
create type public.nudge_kind  as enum ('aliento', 'recordatorio');
create type public.goal_period as enum ('dia', 'semana');

-- ---------- Fechas con la hora de Argentina ----------
-- La semana va de lunes a domingo. Estas dos funciones se usan en reglas de abajo.
create function public.today_ar() returns date
language sql stable as $$ select (now() at time zone 'America/Argentina/Buenos_Aires')::date $$;

create function public.week_start(d date) returns date
language sql immutable as $$ select date_trunc('week', d)::date $$;  -- el lunes de esa semana

-- ---------- 1. Perfiles: la parte pública de cada cuenta ----------
create table public.profiles (
  id          uuid primary key references auth.users on delete cascade,
  name        text not null check (char_length(name) between 1 and 24),
  avatar_path text,
  bio         text check (char_length(bio) <= 280),  -- metas a largo plazo, a la vista del grupo
  created_at  timestamptz not null default now()
);

-- ---------- 2. Grupos ----------
create table public.groups (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 1 and 40),
  kind        public.group_kind not null,
  -- Va dentro del link de invitación: 32 caracteres al azar, imposible de adivinar.
  invite_code text not null unique default replace(gen_random_uuid()::text, '-', ''),
  created_by  uuid not null default auth.uid() references public.profiles on delete cascade,
  created_at  timestamptz not null default now()
);

-- ---------- 3. Miembros: quién está en qué grupo ----------
-- El rol admin es provisorio (decidido 2026-12-17): el creador queda como admin.
-- Si más adelante todos son iguales, se quita con una migración nueva.
create table public.group_members (
  group_id  uuid not null references public.groups on delete cascade,
  user_id   uuid not null references public.profiles on delete cascade,
  role      public.member_role not null default 'miembro',
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index group_members_user_idx on public.group_members (user_id);

-- ---------- 4. Metas: comunes (user_id vacío) o individuales ----------
create table public.goals (
  id         uuid primary key default gen_random_uuid(),
  group_id   uuid not null references public.groups on delete cascade,
  user_id    uuid references public.profiles on delete cascade,  -- null = meta del grupo
  title      text not null check (char_length(title) between 1 and 60),
  target     int  not null check (target > 0),  -- entrenos o minutos
  period     public.goal_period not null,
  starts_on  date not null default current_date,
  ends_on    date check (ends_on is null or ends_on >= starts_on),
  created_at timestamptz not null default now(),
  -- Una meta semanal va de lunes a domingo (se propone al principio de cada semana).
  check (period <> 'semana' or (starts_on = public.week_start(starts_on) and ends_on = starts_on + 6))
);
create index goals_group_idx on public.goals (group_id);

-- ---------- 5. Entrenos (los check-ins del prototipo) ----------
create table public.workouts (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references public.profiles on delete cascade,
  done_on    date not null default public.today_ar(),
  activity   text check (char_length(activity) <= 20),
  minutes    int check (minutes between 0 and 600),
  km         numeric(5,1) check (km between 0 and 500),
  note       text check (char_length(note) <= 280),
  -- Rutas de fotos y videos en Storage. Al menos una foto como prueba.
  media      jsonb not null check (jsonb_typeof(media) = 'array' and jsonb_array_length(media) >= 1),
  created_at timestamptz not null default now()
);
create index workouts_user_idx on public.workouts (user_id, done_on);

-- En qué grupos se publica cada entreno (se carga una vez y se elige dónde mostrarlo)
create table public.workout_shares (
  workout_id uuid not null references public.workouts on delete cascade,
  group_id   uuid not null references public.groups on delete cascade,
  primary key (workout_id, group_id)
);
create index workout_shares_group_idx on public.workout_shares (group_id);

-- ---------- 6. Tiempo en pantalla (una fila por persona y día) ----------
create table public.screen_time (
  user_id    uuid not null default auth.uid() references public.profiles on delete cascade,
  day        date not null,
  minutes    int not null check (minutes between 0 and 1440),
  source     text not null default 'manual' check (source in ('manual', 'automatico')),
  proof_path text not null,  -- captura del reporte de tiempo en pantalla, en Storage
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);

-- ---------- Voto semanal: al que más se esforzó (en el resumen del lunes) ----------
create table public.weekly_votes (
  group_id   uuid not null references public.groups on delete cascade,
  week       date not null check (week = public.week_start(week)),  -- el lunes de la semana votada
  voter      uuid not null default auth.uid() references public.profiles on delete cascade,
  voted_for  uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (group_id, week, voter),  -- un voto por persona, grupo y semana
  check (voter <> voted_for)
);

-- ---------- 7. Reacciones a entrenos ----------
create table public.reactions (
  user_id    uuid not null default auth.uid() references public.profiles on delete cascade,
  workout_id uuid not null references public.workouts on delete cascade,
  emoji      text not null check (char_length(emoji) between 1 and 16),
  created_at timestamptz not null default now(),
  primary key (user_id, workout_id)
);

-- ---------- 8. Empujones: alientos y recordatorios entre miembros ----------
create table public.nudges (
  id         uuid primary key default gen_random_uuid(),
  group_id   uuid not null references public.groups on delete cascade,
  from_user  uuid not null default auth.uid() references public.profiles on delete cascade,
  to_user    uuid not null references public.profiles on delete cascade,
  kind       public.nudge_kind not null,
  message    text check (char_length(message) <= 140),
  created_at timestamptz not null default now(),
  check (from_user <> to_user)
);
create index nudges_to_idx on public.nudges (to_user, created_at);

-- ---------- 9. Dispositivos para notificaciones push ----------
create table public.push_devices (
  token      text primary key,
  user_id    uuid not null default auth.uid() references public.profiles on delete cascade,
  platform   text not null check (platform in ('ios', 'android', 'web')),
  created_at timestamptz not null default now()
);

-- =====================================================================
-- Funciones de ayuda para los permisos
-- =====================================================================

-- ¿Soy miembro de este grupo?
create function public.is_member(g uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from group_members where group_id = g and user_id = auth.uid())
$$;

-- ¿Soy admin de este grupo?
create function public.is_group_admin(g uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from group_members
                 where group_id = g and user_id = auth.uid() and role = 'admin')
$$;

-- ¿Comparto con esta persona algún grupo de este tipo?
create function public.shares_group(other uuid, k public.group_kind) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from group_members me
    join group_members them on them.group_id = me.group_id
    join groups g on g.id = me.group_id
    where me.user_id = auth.uid() and them.user_id = other and g.kind = k
  )
$$;

-- ¿Comparto con esta persona algún grupo, del tipo que sea?
create function public.shares_any_group(other uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from group_members me
    join group_members them on them.group_id = me.group_id
    where me.user_id = auth.uid() and them.user_id = other
  )
$$;

-- ¿Puedo ver este entreno? (es mío o está publicado en un grupo donde estoy)
create function public.can_see_workout(w uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from workouts where id = w and user_id = auth.uid())
      or exists (select 1 from workout_shares s
                 join group_members m on m.group_id = s.group_id
                 where s.workout_id = w and m.user_id = auth.uid())
$$;

-- Los entrenos se aceptan hasta el domingo a la noche: ni de semanas cerradas ni del futuro.
-- (Desde el SQL Editor, donde auth.uid() es null, se puede corregir igual.)
create function public.check_workout_date() returns trigger
language plpgsql as $$
begin
  if auth.uid() is not null then
    if new.done_on > public.today_ar() then raise exception 'La fecha no puede ser futura'; end if;
    if new.done_on < public.week_start(public.today_ar()) then
      raise exception 'Esa semana ya cerró: los entrenos se cargan hasta el domingo';
    end if;
  end if;
  return new;
end $$;
create trigger check_workout_date before insert or update on public.workouts
  for each row execute function public.check_workout_date();

-- Al crear un grupo, su creador entra como admin.
create function public.add_creator_as_admin() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into group_members (group_id, user_id, role) values (new.id, new.created_by, 'admin');
  return new;
end $$;
create trigger add_creator_as_admin after insert on public.groups
  for each row execute function public.add_creator_as_admin();

-- Unirse a un grupo con el código de invitación (quien no es miembro no puede ver el grupo).
create function public.join_group(code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare g uuid;
begin
  if auth.uid() is null then raise exception 'Tenés que iniciar sesión'; end if;
  select id into g from groups where invite_code = code;
  if g is null then raise exception 'Código inválido'; end if;
  insert into group_members (group_id, user_id) values (g, auth.uid())
    on conflict do nothing;
  return g;
end $$;
revoke all on function public.join_group(text) from public, anon;
grant execute on function public.join_group(text) to authenticated;

-- =====================================================================
-- Permisos por fila (RLS)
-- =====================================================================
alter table public.profiles      enable row level security;
alter table public.groups        enable row level security;
alter table public.group_members enable row level security;
alter table public.goals         enable row level security;
alter table public.workouts      enable row level security;
alter table public.workout_shares enable row level security;
alter table public.screen_time   enable row level security;
alter table public.weekly_votes  enable row level security;
alter table public.reactions     enable row level security;
alter table public.nudges        enable row level security;
alter table public.push_devices  enable row level security;

-- Perfiles: ves el tuyo y el de quienes comparten grupo con vos; editás solo el tuyo.
create policy "ver" on public.profiles for select to authenticated
  using (id = auth.uid() or public.shares_any_group(id));
create policy "crear propio" on public.profiles for insert to authenticated
  with check (id = auth.uid());
create policy "editar propio" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- Grupos: los ven sus miembros; cualquiera crea; el admin edita o borra.
create policy "ver" on public.groups for select to authenticated
  using (created_by = auth.uid() or public.is_member(id));
create policy "crear" on public.groups for insert to authenticated
  with check (created_by = auth.uid());
create policy "editar admin" on public.groups for update to authenticated
  using (public.is_group_admin(id)) with check (public.is_group_admin(id));
create policy "borrar admin" on public.groups for delete to authenticated
  using (public.is_group_admin(id));

-- Miembros: los ven los del mismo grupo; uno se va solo o lo saca el admin.
-- (Entrar se hace con join_group o con el trigger del creador, nunca con insert directo.)
create policy "ver" on public.group_members for select to authenticated
  using (public.is_member(group_id));
create policy "cambiar rol admin" on public.group_members for update to authenticated
  using (public.is_group_admin(group_id)) with check (public.is_group_admin(group_id));
create policy "salir o sacar" on public.group_members for delete to authenticated
  using (user_id = auth.uid() or public.is_group_admin(group_id));

-- Metas: las ven los miembros; la común la maneja el admin, la individual su dueño.
create policy "ver" on public.goals for select to authenticated
  using (public.is_member(group_id));
create policy "crear" on public.goals for insert to authenticated
  with check (public.is_member(group_id) and
              ((user_id is null and public.is_group_admin(group_id)) or user_id = auth.uid()));
create policy "editar" on public.goals for update to authenticated
  using ((user_id is null and public.is_group_admin(group_id)) or user_id = auth.uid())
  with check ((user_id is null and public.is_group_admin(group_id)) or user_id = auth.uid());
create policy "borrar" on public.goals for delete to authenticated
  using ((user_id is null and public.is_group_admin(group_id)) or user_id = auth.uid());

-- Entrenos: los tuyos y los publicados en grupos donde estás.
create policy "ver" on public.workouts for select to authenticated
  using (public.can_see_workout(id));
create policy "crear propio" on public.workouts for insert to authenticated
  with check (user_id = auth.uid());
create policy "editar propio" on public.workouts for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "borrar propio" on public.workouts for delete to authenticated
  using (user_id = auth.uid());

-- Publicaciones de entrenos: las ven los miembros del grupo; el dueño del entreno
-- publica solo en grupos de entrenamiento donde está, y puede despublicar.
create policy "ver" on public.workout_shares for select to authenticated
  using (public.is_member(group_id));
create policy "publicar" on public.workout_shares for insert to authenticated
  with check (exists (select 1 from public.workouts w where w.id = workout_id and w.user_id = auth.uid())
              and public.is_member(group_id)
              and exists (select 1 from public.groups g where g.id = group_id and g.kind = 'entrenamiento'));
create policy "despublicar" on public.workout_shares for delete to authenticated
  using (exists (select 1 from public.workouts w where w.id = workout_id and w.user_id = auth.uid()));

-- Tiempo en pantalla: el tuyo y el de quienes comparten un grupo de pantalla con vos.
create policy "ver" on public.screen_time for select to authenticated
  using (user_id = auth.uid() or public.shares_group(user_id, 'pantalla'));
create policy "cargar propio" on public.screen_time for insert to authenticated
  with check (user_id = auth.uid());
create policy "editar propio" on public.screen_time for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Voto semanal: lo ven los miembros; votás vos, a otro miembro, en un grupo de entrenamiento.
create policy "ver" on public.weekly_votes for select to authenticated
  using (public.is_member(group_id));
create policy "votar" on public.weekly_votes for insert to authenticated
  with check (voter = auth.uid() and public.is_member(group_id)
              and exists (select 1 from public.group_members m where m.group_id = weekly_votes.group_id and m.user_id = voted_for)
              and exists (select 1 from public.groups g where g.id = group_id and g.kind = 'entrenamiento'));
create policy "cambiar voto" on public.weekly_votes for update to authenticated
  using (voter = auth.uid())
  with check (voter = auth.uid()
              and exists (select 1 from public.group_members m where m.group_id = weekly_votes.group_id and m.user_id = voted_for));
create policy "borrar voto" on public.weekly_votes for delete to authenticated
  using (voter = auth.uid());

-- Reacciones: se ven y se ponen sobre entrenos que podés ver.
create policy "ver" on public.reactions for select to authenticated
  using (public.can_see_workout(workout_id));
create policy "crear propia" on public.reactions for insert to authenticated
  with check (user_id = auth.uid() and public.can_see_workout(workout_id));
create policy "editar propia" on public.reactions for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "borrar propia" on public.reactions for delete to authenticated
  using (user_id = auth.uid());

-- Empujones: los ve quien manda y quien recibe; solo entre miembros del mismo grupo.
create policy "ver" on public.nudges for select to authenticated
  using (from_user = auth.uid() or to_user = auth.uid());
create policy "mandar" on public.nudges for insert to authenticated
  with check (from_user = auth.uid() and public.is_member(group_id)
              and exists (select 1 from public.group_members m
                          where m.group_id = nudges.group_id and m.user_id = to_user));

-- Dispositivos: cada uno ve y maneja solo los suyos.
create policy "propios" on public.push_devices for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Nadie sin sesión toca nada.
revoke all on all tables in schema public from anon;
grant select, insert, update, delete on all tables in schema public to authenticated;

-- =====================================================================
-- Storage: fotos de entrenos y capturas de pantalla
-- =====================================================================
-- Bucket privado: cada uno sube a una carpeta con su id ("<id>/archivo.jpg").
-- Ven los archivos su dueño y quienes comparten algún grupo con él.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('pruebas', 'pruebas', false, 52428800,
        array['image/jpeg','image/png','image/webp','image/heic','video/mp4','video/quicktime'])
on conflict (id) do nothing;

create policy "pruebas ver" on storage.objects for select to authenticated
  using (bucket_id = 'pruebas' and ((storage.foldername(name))[1] = auth.uid()::text
         or public.shares_any_group(((storage.foldername(name))[1])::uuid)));
create policy "pruebas subir propias" on storage.objects for insert to authenticated
  with check (bucket_id = 'pruebas' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "pruebas borrar propias" on storage.objects for delete to authenticated
  using (bucket_id = 'pruebas' and (storage.foldername(name))[1] = auth.uid()::text);
