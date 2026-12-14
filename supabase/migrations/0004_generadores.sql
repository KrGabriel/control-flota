-- =====================================================================
-- Migración 0004: módulo de generadores
-- Ejecutar en: Dashboard de Supabase > SQL Editor
--
-- Módulo independiente del de vehículos. No modifica tablas existentes
-- salvo agregar valores al enum de adjuntos (operación aditiva y segura).
-- =====================================================================

-- ---------------------------------------------------------------------
-- Rol administrador (idempotente, por si no se ejecutó la 0003)
-- ---------------------------------------------------------------------
create or replace function public.es_admin()
returns boolean
language sql
stable
as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'role', 'admin') <> 'consulta';
$$;

-- ---------------------------------------------------------------------
-- Tipos del módulo de generadores
-- ---------------------------------------------------------------------
do $$ begin
  if not exists (select 1 from pg_type where typname = 'generador_estado') then
    create type public.generador_estado as enum ('activo', 'fuera_de_servicio', 'en_mantenimiento');
  end if;
end $$;

do $$ begin
  if not exists (select 1 from pg_type where typname = 'generador_mantenimiento_tipo') then
    create type public.generador_mantenimiento_tipo as enum ('preventivo', 'correctivo', 'otro');
  end if;
end $$;

do $$ begin
  if not exists (select 1 from pg_type where typname = 'generador_frecuencia') then
    create type public.generador_frecuencia as enum ('mensual', 'trimestral', 'semestral', 'anual', 'personalizada');
  end if;
end $$;

-- Valores adicionales para reutilizar la tabla polimórfica de adjuntos.
alter type public.entidad_adjunto add value if not exists 'generador';
alter type public.entidad_adjunto add value if not exists 'generador_carga';
alter type public.entidad_adjunto add value if not exists 'generador_mantenimiento';

-- ---------------------------------------------------------------------
-- Generadores
-- ---------------------------------------------------------------------
create table if not exists public.generadores (
  id uuid primary key default gen_random_uuid(),
  nombre text not null unique,
  ubicacion text,
  marca text,
  modelo text,
  numero_serie text unique,
  potencia_kva numeric(10, 2) check (potencia_kva is null or potencia_kva > 0),
  tipo_combustible text not null default 'Diésel',
  capacidad_tanque_litros numeric(10, 2) check (
    capacidad_tanque_litros is null or capacidad_tanque_litros > 0
  ),
  fecha_alta date not null default current_date,
  estado public.generador_estado not null default 'activo',
  activo boolean not null default true,
  observaciones text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Programaciones de mantenimiento (recordatorios por fecha)
-- ---------------------------------------------------------------------
create table if not exists public.generador_programaciones (
  id uuid primary key default gen_random_uuid(),
  generador_id uuid not null references public.generadores(id) on delete cascade,
  titulo text not null,
  frecuencia public.generador_frecuencia not null default 'anual',
  intervalo_dias integer check (intervalo_dias is null or intervalo_dias > 0),
  fecha_ultimo_mantenimiento date,
  proxima_fecha date not null,
  anticipo_dias integer not null default 15 check (anticipo_dias between 0 and 365),
  activo boolean not null default true,
  observaciones text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Cargas de combustible
-- ---------------------------------------------------------------------
create table if not exists public.generador_cargas_combustible (
  id uuid primary key default gen_random_uuid(),
  generador_id uuid not null references public.generadores(id) on delete cascade,
  fecha date not null,
  hora time,
  litros numeric(12, 2) not null check (litros > 0),
  precio_por_litro numeric(14, 2) not null check (precio_por_litro >= 0),
  costo_total numeric(16, 2) generated always as (round(litros * precio_por_litro, 2)) stored,
  proveedor text,
  responsable text,
  observaciones text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Mantenimientos (preventivos, correctivos u otros)
-- ---------------------------------------------------------------------
create table if not exists public.generador_mantenimientos (
  id uuid primary key default gen_random_uuid(),
  generador_id uuid not null references public.generadores(id) on delete cascade,
  programacion_id uuid references public.generador_programaciones(id) on delete set null,
  tipo public.generador_mantenimiento_tipo not null,
  fecha date not null,
  descripcion text not null,
  diagnostico text,
  reparacion text,
  repuestos text,
  costo_materiales numeric(14, 2) not null default 0 check (costo_materiales >= 0),
  costo_mano_obra numeric(14, 2) not null default 0 check (costo_mano_obra >= 0),
  costo_total numeric(16, 2) generated always as (round(costo_materiales + costo_mano_obra, 2)) stored,
  responsable text,
  observaciones text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Alertas y notificaciones de generadores
-- ---------------------------------------------------------------------
create table if not exists public.generador_alertas (
  id uuid primary key default gen_random_uuid(),
  generador_id uuid not null references public.generadores(id) on delete cascade,
  programacion_id uuid references public.generador_programaciones(id) on delete cascade,
  nivel public.nivel_alerta not null,
  titulo text not null,
  descripcion text,
  fecha_alerta date not null default current_date,
  resuelta boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.generador_notificaciones_enviadas (
  id uuid primary key default gen_random_uuid(),
  alerta_id uuid not null references public.generador_alertas(id) on delete cascade,
  canal public.canal_notificacion not null,
  nivel_al_enviar public.nivel_alerta not null,
  fecha_envio timestamptz not null default now(),
  unique (alerta_id, canal, nivel_al_enviar)
);

-- ---------------------------------------------------------------------
-- Índices
-- ---------------------------------------------------------------------
create index if not exists idx_generadores_activo on public.generadores (activo);
create index if not exists idx_gen_cargas_generador_fecha
  on public.generador_cargas_combustible (generador_id, fecha desc);
create index if not exists idx_gen_cargas_fecha on public.generador_cargas_combustible (fecha desc);
create index if not exists idx_gen_mant_generador_fecha
  on public.generador_mantenimientos (generador_id, fecha desc);
create index if not exists idx_gen_mant_fecha on public.generador_mantenimientos (fecha desc);
create index if not exists idx_gen_mant_programacion
  on public.generador_mantenimientos (programacion_id);
create index if not exists idx_gen_prog_generador on public.generador_programaciones (generador_id);
create index if not exists idx_gen_prog_activa on public.generador_programaciones (activo, proxima_fecha);
create index if not exists idx_gen_alertas_activas
  on public.generador_alertas (resuelta, nivel) where resuelta = false;
create unique index if not exists idx_gen_alertas_programacion_unica
  on public.generador_alertas (programacion_id) where resuelta = false;

-- ---------------------------------------------------------------------
-- updated_at automático
-- ---------------------------------------------------------------------
drop trigger if exists trg_updated_at on public.generadores;
create trigger trg_updated_at before update on public.generadores
  for each row execute function public.set_updated_at();

drop trigger if exists trg_updated_at on public.generador_programaciones;
create trigger trg_updated_at before update on public.generador_programaciones
  for each row execute function public.set_updated_at();

drop trigger if exists trg_updated_at on public.generador_cargas_combustible;
create trigger trg_updated_at before update on public.generador_cargas_combustible
  for each row execute function public.set_updated_at();

drop trigger if exists trg_updated_at on public.generador_mantenimientos;
create trigger trg_updated_at before update on public.generador_mantenimientos
  for each row execute function public.set_updated_at();

drop trigger if exists trg_updated_at on public.generador_alertas;
create trigger trg_updated_at before update on public.generador_alertas
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- RLS: exclusivo del administrador
-- ---------------------------------------------------------------------
alter table public.generadores enable row level security;
alter table public.generador_programaciones enable row level security;
alter table public.generador_cargas_combustible enable row level security;
alter table public.generador_mantenimientos enable row level security;
alter table public.generador_alertas enable row level security;
alter table public.generador_notificaciones_enviadas enable row level security;

drop policy if exists "admin_total" on public.generadores;
drop policy if exists "admin_total" on public.generador_programaciones;
drop policy if exists "admin_total" on public.generador_cargas_combustible;
drop policy if exists "admin_total" on public.generador_mantenimientos;
drop policy if exists "admin_total" on public.generador_alertas;
drop policy if exists "admin_total" on public.generador_notificaciones_enviadas;

create policy "admin_total" on public.generadores for all
  to authenticated using (public.es_admin()) with check (public.es_admin());
create policy "admin_total" on public.generador_programaciones for all
  to authenticated using (public.es_admin()) with check (public.es_admin());
create policy "admin_total" on public.generador_cargas_combustible for all
  to authenticated using (public.es_admin()) with check (public.es_admin());
create policy "admin_total" on public.generador_mantenimientos for all
  to authenticated using (public.es_admin()) with check (public.es_admin());
create policy "admin_total" on public.generador_alertas for all
  to authenticated using (public.es_admin()) with check (public.es_admin());
create policy "admin_total" on public.generador_notificaciones_enviadas for all
  to authenticated using (public.es_admin()) with check (public.es_admin());

-- ---------------------------------------------------------------------
-- Datos iniciales: los 3 generadores
-- ---------------------------------------------------------------------
insert into public.generadores (nombre, ubicacion)
values
  ('Generador Planta', 'Planta'),
  ('Generador Central', 'Central'),
  ('Generador San Ignacio', 'San Ignacio')
on conflict (nombre) do nothing;
