-- =====================================================================
-- Migración 0003: roles de acceso (administrador / solo consulta)
-- Ejecutar en: Dashboard de Supabase > SQL Editor
--
-- El rol se guarda en auth.users.app_metadata.role. Solo el service role
-- puede modificarlo; el cliente no puede cambiarlo. Si no existe el rol,
-- el usuario se considera administrador (compatibilidad con la cuenta
-- existente).
-- =====================================================================

create or replace function public.es_admin()
returns boolean
language sql
stable
as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'role', 'admin') <> 'consulta';
$$;

-- ---------------------------------------------------------------------
-- Tablas con acceso completo de administrador y lectura para consulta
-- ---------------------------------------------------------------------
drop policy if exists "acceso_administrador" on public.tecnicos;
drop policy if exists "acceso_administrador" on public.vehiculos;
drop policy if exists "acceso_administrador" on public.categorias_mantenimiento;
drop policy if exists "acceso_administrador" on public.mantenimientos;
drop policy if exists "acceso_administrador" on public.programaciones_mantenimiento;
drop policy if exists "acceso_administrador" on public.cargas_combustible;
drop policy if exists "acceso_administrador" on public.configuracion;

create policy "admin_total" on public.tecnicos for all
  to authenticated using (public.es_admin()) with check (public.es_admin());
create policy "admin_total" on public.vehiculos for all
  to authenticated using (public.es_admin()) with check (public.es_admin());
create policy "admin_total" on public.categorias_mantenimiento for all
  to authenticated using (public.es_admin()) with check (public.es_admin());
create policy "admin_total" on public.mantenimientos for all
  to authenticated using (public.es_admin()) with check (public.es_admin());
create policy "admin_total" on public.programaciones_mantenimiento for all
  to authenticated using (public.es_admin()) with check (public.es_admin());
create policy "admin_total" on public.cargas_combustible for all
  to authenticated using (public.es_admin()) with check (public.es_admin());
create policy "admin_total" on public.configuracion for all
  to authenticated using (public.es_admin()) with check (public.es_admin());

create policy "consulta_lectura" on public.tecnicos for select
  to authenticated using (not public.es_admin());
create policy "consulta_lectura" on public.vehiculos for select
  to authenticated using (not public.es_admin());
create policy "consulta_lectura" on public.categorias_mantenimiento for select
  to authenticated using (not public.es_admin());
create policy "consulta_lectura" on public.mantenimientos for select
  to authenticated using (not public.es_admin());
create policy "consulta_lectura" on public.programaciones_mantenimiento for select
  to authenticated using (not public.es_admin());
create policy "consulta_lectura" on public.cargas_combustible for select
  to authenticated using (not public.es_admin());
create policy "consulta_lectura" on public.configuracion for select
  to authenticated using (not public.es_admin());

-- ---------------------------------------------------------------------
-- Tablas exclusivas del administrador (consulta no necesita leerlas)
-- ---------------------------------------------------------------------
drop policy if exists "acceso_administrador" on public.asignaciones;
drop policy if exists "acceso_administrador" on public.documentos_equipamiento;
drop policy if exists "acceso_administrador" on public.adjuntos;
drop policy if exists "acceso_administrador" on public.alertas;
drop policy if exists "acceso_administrador" on public.notificaciones_enviadas;

create policy "admin_total" on public.asignaciones for all
  to authenticated using (public.es_admin()) with check (public.es_admin());
create policy "admin_total" on public.documentos_equipamiento for all
  to authenticated using (public.es_admin()) with check (public.es_admin());
create policy "admin_total" on public.adjuntos for all
  to authenticated using (public.es_admin()) with check (public.es_admin());
create policy "admin_total" on public.alertas for all
  to authenticated using (public.es_admin()) with check (public.es_admin());
create policy "admin_total" on public.notificaciones_enviadas for all
  to authenticated using (public.es_admin()) with check (public.es_admin());

-- ---------------------------------------------------------------------
-- Storage: solo el administrador puede subir/editar/borrar archivos
-- ---------------------------------------------------------------------
drop policy if exists "archivos_admin" on storage.objects;

create policy "archivos_admin" on storage.objects for all
  to authenticated
  using (bucket_id = 'documentos-vehiculos' and public.es_admin())
  with check (bucket_id = 'documentos-vehiculos' and public.es_admin());
