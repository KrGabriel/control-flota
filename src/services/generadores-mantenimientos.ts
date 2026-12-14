import { createClient } from "@/lib/supabase/client";
import { mensajeSupabase } from "@/lib/supabase/errores";
import { proximaFechaDesde } from "@/lib/generadores";
import type { GeneradorMantenimiento, GeneradorProgramacion } from "@/types/database";
import type { MantenimientoGeneradorInput } from "@/lib/validaciones/generador";

const SELECT_MANTENIMIENTO =
  "*, generadores (id, nombre, ubicacion), generador_programaciones (id, titulo)";

/**
 * Al registrar un mantenimiento asociado a un recordatorio, recalcula la
 * próxima fecha de ese recordatorio y marca sus alertas activas como resueltas.
 */
async function sincronizarProgramacion(
  programacionId: string,
  fechaMantenimiento: string
): Promise<void> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("generador_programaciones")
    .select("*")
    .eq("id", programacionId)
    .maybeSingle();

  if (error) throw new Error(mensajeSupabase(error));
  const programacion = data as GeneradorProgramacion | null;
  if (!programacion) return;

  const proxima = proximaFechaDesde(
    fechaMantenimiento,
    programacion.frecuencia,
    programacion.intervalo_dias
  );

  const { error: errorUpdate } = await supabase
    .from("generador_programaciones")
    .update({
      fecha_ultimo_mantenimiento: fechaMantenimiento,
      ...(proxima ? { proxima_fecha: proxima } : {}),
    })
    .eq("id", programacionId);

  if (errorUpdate) throw new Error(mensajeSupabase(errorUpdate));

  const { error: errorAlertas } = await supabase
    .from("generador_alertas")
    .update({ resuelta: true })
    .eq("programacion_id", programacionId)
    .eq("resuelta", false);

  if (errorAlertas) throw new Error(mensajeSupabase(errorAlertas));
}

export async function listarMantenimientosGenerador(): Promise<
  GeneradorMantenimiento[]
> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("generador_mantenimientos")
    .select(SELECT_MANTENIMIENTO)
    .order("fecha", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(mensajeSupabase(error));
  }
  return (data ?? []) as GeneradorMantenimiento[];
}

export async function listarMantenimientosPorGenerador(
  generadorId: string
): Promise<GeneradorMantenimiento[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("generador_mantenimientos")
    .select(SELECT_MANTENIMIENTO)
    .eq("generador_id", generadorId)
    .order("fecha", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(mensajeSupabase(error));
  }
  return (data ?? []) as GeneradorMantenimiento[];
}

export async function crearMantenimientoGenerador(
  input: MantenimientoGeneradorInput
): Promise<GeneradorMantenimiento> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("generador_mantenimientos")
    .insert(input)
    .select(SELECT_MANTENIMIENTO)
    .single();

  if (error) {
    throw new Error(mensajeSupabase(error));
  }
  if (input.programacion_id) {
    await sincronizarProgramacion(input.programacion_id, input.fecha);
  }
  return data as GeneradorMantenimiento;
}

export async function actualizarMantenimientoGenerador(
  id: string,
  input: MantenimientoGeneradorInput
): Promise<GeneradorMantenimiento> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("generador_mantenimientos")
    .update(input)
    .eq("id", id)
    .select(SELECT_MANTENIMIENTO)
    .single();

  if (error) {
    throw new Error(mensajeSupabase(error));
  }
  if (input.programacion_id) {
    await sincronizarProgramacion(input.programacion_id, input.fecha);
  }
  return data as GeneradorMantenimiento;
}

export async function eliminarMantenimientoGenerador(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("generador_mantenimientos")
    .delete()
    .eq("id", id);

  if (error) {
    throw new Error(mensajeSupabase(error));
  }
}
