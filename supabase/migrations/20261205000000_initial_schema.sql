-- =============================================================================
-- AG Trainer 360° · Esquema inicial del MVP
-- =============================================================================
-- Ideas clave (explicadas en docs/SUPABASE.md):
--   * Cada fila pertenece a un entrenador: columna trainer_id = auth.users.id.
--   * trainer_id se rellena solo con default auth.uid() (el usuario que inicia sesión).
--   * Row Level Security (RLS) hace que cada entrenador vea y cambie solo sus filas.
--   * Las claves foráneas compuestas (padre_id, trainer_id) impiden colgar una fila
--     de un padre que pertenece a otro entrenador.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Utilidad: mantener updated_at al día en cada UPDATE.
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- profiles: datos visibles del entrenador. 1 a 1 con auth.users.
-- -----------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  role text not null default 'trainer' check (role in ('trainer')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Crea el perfil automáticamente cuando se crea un usuario en Auth.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- clients: las personas que entrena.
-- -----------------------------------------------------------------------------
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  trainer_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  dni text,
  full_name text not null check (length(trim(full_name)) > 0),
  birth_date date,
  goal text not null default 'Recomposición corporal'
    check (goal in ('Recomposición corporal', 'Hipertrofia', 'Fuerza', 'Rendimiento', 'Readaptación', 'Movilidad/control')),
  phase text not null default 'Evaluación inicial'
    check (phase in ('Evaluación inicial', 'Control', 'Progresión', 'Deload', 'Retorno al entrenamiento')),
  notes text not null default '',
  -- Ley 1581 de 2012: fecha en que el cliente autorizó el tratamiento de sus datos de salud.
  consent_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, trainer_id)
);

create unique index clients_trainer_dni_unique
  on public.clients (trainer_id, dni)
  where dni is not null and dni <> '';

-- -----------------------------------------------------------------------------
-- cases: una lesión o motivo de consulta de un cliente. Un cliente tiene varios.
-- -----------------------------------------------------------------------------
create table public.cases (
  id uuid primary key default gen_random_uuid(),
  trainer_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  client_id uuid not null,
  region text not null
    check (region in ('hombro', 'columna_lumbar', 'cadera', 'rodilla', 'cervical', 'torácica', 'codo', 'muñeca', 'tobillo', 'pie')),
  side text not null default 'Derecha' check (side in ('Derecha', 'Izquierda', 'Bilateral', 'Central')),
  limitation text not null default 'Dolor/molestia'
    check (limitation in ('Dolor/molestia', 'Rigidez', 'Control motor', 'Debilidad', 'Inestabilidad', 'Limitación de rango', 'Sin limitación relevante')),
  provoker text not null default '',
  notes text not null default '',
  status text not null default 'abierto' check (status in ('abierto', 'cerrado')),
  opened_at date not null default current_date,
  closed_at date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, trainer_id),
  foreign key (client_id, trainer_id) references public.clients (id, trainer_id) on delete cascade
);

-- -----------------------------------------------------------------------------
-- assessments: evaluación + resultado del motor de decisión (src/domain/decisionEngine.ts).
-- -----------------------------------------------------------------------------
create table public.assessments (
  id uuid primary key default gen_random_uuid(),
  trainer_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  case_id uuid not null,
  pain smallint not null check (pain between 0 and 10),
  response_24h smallint check (response_24h between 0 and 10),
  rom text not null check (rom in ('Completo', 'Leve limitado', 'Moderado limitado', 'Severo limitado')),
  irritability text not null check (irritability in ('Baja', 'Media', 'Alta')),
  compensation text not null check (compensation in ('No', 'Leve', 'Marcada')),
  function_status text not null check (function_status in ('Estable', 'Mejoró', 'Empeoró', 'Limitada')),
  red_flags boolean not null default false,
  decision text not null check (decision in ('PROGRESAR', 'MANTENER', 'REDUCIR', 'DERIVAR')),
  decision_reason text not null,
  decision_action text not null,
  decision_score smallint not null check (decision_score between 0 and 100),
  assessed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  foreign key (case_id, trainer_id) references public.cases (id, trainer_id) on delete cascade
);

-- -----------------------------------------------------------------------------
-- exercises: biblioteca. trainer_id null = biblioteca base (solo lectura).
-- -----------------------------------------------------------------------------
create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  trainer_id uuid default auth.uid() references auth.users (id) on delete cascade,
  legacy_code text,
  name text not null check (length(trim(name)) > 0),
  pattern text not null default '',
  region text not null
    check (region in ('hombro', 'columna_lumbar', 'cadera', 'rodilla', 'cervical', 'torácica', 'codo', 'muñeca', 'tobillo', 'pie')),
  muscles text not null default '',
  level text not null default 'Principiante' check (level in ('Principiante', 'Intermedio', 'Avanzado')),
  stability text not null default 'Baja' check (stability in ('Baja', 'Media', 'Alta')),
  range_note text not null default '',
  restrictions text not null default '',
  category text not null default 'Fuerza'
    check (category in ('Fuerza', 'Movilidad', 'Estabilidad y core', 'Cardio', 'Pliometría')),
  -- Imagen propia en Storage (bucket exercise-media) o enlace https externo.
  image_path text,
  image_url text check (image_url is null or image_url like 'https://%'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index exercises_base_legacy_code
  on public.exercises (legacy_code)
  where trainer_id is null;

-- -----------------------------------------------------------------------------
-- protocols + protocol_items: lo prescrito para un caso.
-- -----------------------------------------------------------------------------
create table public.protocols (
  id uuid primary key default gen_random_uuid(),
  trainer_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  case_id uuid not null,
  is_active boolean not null default true,
  applied_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, trainer_id),
  foreign key (case_id, trainer_id) references public.cases (id, trainer_id) on delete cascade
);

-- Solo un protocolo activo por caso.
create unique index protocols_one_active_per_case
  on public.protocols (case_id)
  where is_active;

create table public.protocol_items (
  id uuid primary key default gen_random_uuid(),
  trainer_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  protocol_id uuid not null,
  exercise_id uuid not null references public.exercises (id) on delete restrict,
  position smallint not null default 0,
  sets smallint check (sets between 1 and 10),
  reps text not null default '',
  rir smallint check (rir between 0 and 5),
  rpe numeric(3, 1) check (rpe between 1 and 10),
  load_kg numeric(6, 2) check (load_kg between 0 and 1000),
  tempo text not null default '',
  rest_seconds smallint check (rest_seconds between 0 and 900),
  rom text not null default '',
  foreign key (protocol_id, trainer_id) references public.protocols (id, trainer_id) on delete cascade
);

-- -----------------------------------------------------------------------------
-- sessions + session_items: lo que realmente se hizo.
-- -----------------------------------------------------------------------------
create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  trainer_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  case_id uuid not null,
  protocol_id uuid references public.protocols (id) on delete set null,
  performed_at date not null default current_date,
  notes text not null default '',
  created_at timestamptz not null default now(),
  unique (id, trainer_id),
  foreign key (case_id, trainer_id) references public.cases (id, trainer_id) on delete cascade
);

create table public.session_items (
  id uuid primary key default gen_random_uuid(),
  trainer_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  session_id uuid not null,
  exercise_id uuid not null references public.exercises (id) on delete restrict,
  sets smallint check (sets between 0 and 20),
  reps text not null default '',
  load_kg numeric(6, 2) check (load_kg between 0 and 1000),
  rir smallint check (rir between 0 and 5),
  rpe numeric(3, 1) check (rpe between 1 and 10),
  pain smallint check (pain between 0 and 10),
  technique text not null default '',
  notes text not null default '',
  foreign key (session_id, trainer_id) references public.sessions (id, trainer_id) on delete cascade
);

-- -----------------------------------------------------------------------------
-- followups: respuesta a las 24 horas.
-- -----------------------------------------------------------------------------
create table public.followups (
  id uuid primary key default gen_random_uuid(),
  trainer_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  case_id uuid not null,
  session_id uuid references public.sessions (id) on delete set null,
  pain smallint not null check (pain between 0 and 10),
  function_status text not null default '',
  recovery text not null default '',
  notes text not null default '',
  recorded_at date not null default current_date,
  created_at timestamptz not null default now(),
  foreign key (case_id, trainer_id) references public.cases (id, trainer_id) on delete cascade
);

-- -----------------------------------------------------------------------------
-- load_log: libreta de cargas. El volumen (series x reps x peso) se calcula, no se guarda.
-- -----------------------------------------------------------------------------
create table public.load_log (
  id uuid primary key default gen_random_uuid(),
  trainer_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  client_id uuid not null,
  exercise_id uuid not null references public.exercises (id) on delete restrict,
  logged_on date not null default current_date,
  sets smallint not null check (sets between 1 and 20),
  reps smallint not null check (reps between 1 and 200),
  weight_kg numeric(6, 2) not null check (weight_kg between 0 and 1000),
  note text not null default '',
  created_at timestamptz not null default now(),
  foreign key (client_id, trainer_id) references public.clients (id, trainer_id) on delete cascade
);

-- -----------------------------------------------------------------------------
-- case_events: historial del caso (línea de tiempo).
-- -----------------------------------------------------------------------------
create table public.case_events (
  id uuid primary key default gen_random_uuid(),
  trainer_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  case_id uuid not null,
  kind text not null,
  summary text not null,
  happened_at timestamptz not null default now(),
  foreign key (case_id, trainer_id) references public.cases (id, trainer_id) on delete cascade
);

-- -----------------------------------------------------------------------------
-- Índices para las consultas habituales.
-- -----------------------------------------------------------------------------
create index on public.clients (trainer_id, archived_at);
create index on public.cases (client_id);
create index on public.assessments (case_id, assessed_at desc);
create index on public.exercises (trainer_id);
create index on public.protocol_items (protocol_id, position);
create index on public.sessions (case_id, performed_at desc);
create index on public.session_items (session_id);
create index on public.followups (case_id, recorded_at desc);
create index on public.load_log (client_id, logged_on desc);
create index on public.case_events (case_id, happened_at desc);

-- -----------------------------------------------------------------------------
-- updated_at automático.
-- -----------------------------------------------------------------------------
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger clients_updated_at before update on public.clients
  for each row execute function public.set_updated_at();
create trigger cases_updated_at before update on public.cases
  for each row execute function public.set_updated_at();
create trigger exercises_updated_at before update on public.exercises
  for each row execute function public.set_updated_at();
create trigger protocols_updated_at before update on public.protocols
  for each row execute function public.set_updated_at();

-- =============================================================================
-- Row Level Security
-- =============================================================================
alter table public.profiles enable row level security;
alter table public.clients enable row level security;
alter table public.cases enable row level security;
alter table public.assessments enable row level security;
alter table public.exercises enable row level security;
alter table public.protocols enable row level security;
alter table public.protocol_items enable row level security;
alter table public.sessions enable row level security;
alter table public.session_items enable row level security;
alter table public.followups enable row level security;
alter table public.load_log enable row level security;
alter table public.case_events enable row level security;

-- (select auth.uid()) entre paréntesis: Postgres lo evalúa una vez por consulta y no por fila.
create policy "trainer reads own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "trainer updates own profile" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "trainer manages own clients" on public.clients
  for all to authenticated
  using (trainer_id = (select auth.uid())) with check (trainer_id = (select auth.uid()));
create policy "trainer manages own cases" on public.cases
  for all to authenticated
  using (trainer_id = (select auth.uid())) with check (trainer_id = (select auth.uid()));
create policy "trainer manages own assessments" on public.assessments
  for all to authenticated
  using (trainer_id = (select auth.uid())) with check (trainer_id = (select auth.uid()));
create policy "trainer manages own protocols" on public.protocols
  for all to authenticated
  using (trainer_id = (select auth.uid())) with check (trainer_id = (select auth.uid()));
create policy "trainer manages own protocol items" on public.protocol_items
  for all to authenticated
  using (trainer_id = (select auth.uid())) with check (trainer_id = (select auth.uid()));
create policy "trainer manages own sessions" on public.sessions
  for all to authenticated
  using (trainer_id = (select auth.uid())) with check (trainer_id = (select auth.uid()));
create policy "trainer manages own session items" on public.session_items
  for all to authenticated
  using (trainer_id = (select auth.uid())) with check (trainer_id = (select auth.uid()));
create policy "trainer manages own followups" on public.followups
  for all to authenticated
  using (trainer_id = (select auth.uid())) with check (trainer_id = (select auth.uid()));
create policy "trainer manages own load log" on public.load_log
  for all to authenticated
  using (trainer_id = (select auth.uid())) with check (trainer_id = (select auth.uid()));
create policy "trainer manages own case events" on public.case_events
  for all to authenticated
  using (trainer_id = (select auth.uid())) with check (trainer_id = (select auth.uid()));

-- Ejercicios: se leen los base (trainer_id null) y los propios; solo se escriben los propios.
create policy "trainer reads base and own exercises" on public.exercises
  for select to authenticated
  using (trainer_id is null or trainer_id = (select auth.uid()));
create policy "trainer inserts own exercises" on public.exercises
  for insert to authenticated with check (trainer_id = (select auth.uid()));
create policy "trainer updates own exercises" on public.exercises
  for update to authenticated
  using (trainer_id = (select auth.uid())) with check (trainer_id = (select auth.uid()));
create policy "trainer deletes own exercises" on public.exercises
  for delete to authenticated using (trainer_id = (select auth.uid()));

-- =============================================================================
-- Storage: imágenes de ejercicios en un bucket privado.
-- Ruta obligatoria: {trainer_id}/{exercise_id}/{archivo}
-- =============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('exercise-media', 'exercise-media', false, 5242880,
        array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "trainer reads own exercise media" on storage.objects
  for select to authenticated
  using (bucket_id = 'exercise-media' and (storage.foldername(name))[1] = (select auth.uid()::text));
create policy "trainer uploads own exercise media" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'exercise-media' and (storage.foldername(name))[1] = (select auth.uid()::text));
create policy "trainer deletes own exercise media" on storage.objects
  for delete to authenticated
  using (bucket_id = 'exercise-media' and (storage.foldername(name))[1] = (select auth.uid()::text));
