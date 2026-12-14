import { createClient } from "@/lib/supabase/client";
import { mensajeSupabase } from "@/lib/supabase/errores";
import type { GeneradorProgramacion } from "@/types/database";
import type { ProgramacionGeneradorInput } from "@/lib/validaciones/generador";

const SELECT_PROGRAMACION = "*, generadores (id, nombre, ubicacion)";

export async function listarProgramacionesGenerador(): Promise<
  GeneradorProgramacion[]
> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("generador_programaciones")
    .select(SELECT_PROGRAMACION)
    .order("activo", { ascending: false })
    .order("proxima_fecha", { ascending: true });

  if (error) {
    throw new Error(mensajeSupabase(error));
  }
  return (data ?? []) as GeneradorProgramacion[];
}

export async function listarProgramacionesPorGenerador(
  generadorId: string
): Promise<GeneradorProgramacion[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("generador_programaciones")
    .select(SELECT_PROGRAMACION)
    .eq("generador_id", generadorId)
    .order("activo", { ascending: false })
    .order("proxima_fecha", { ascending: true });

  if (error) {
    throw new Error(mensajeSupabase(error));
  }
  return (data ?? []) as GeneradorProgramacion[];
}

export async function crearProgramacionGenerador(
  input: ProgramacionGeneradorInput
): Promise<GeneradorProgramacion> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("generador_programaciones")
    .insert(input)
    .select(SELECT_PROGRAMACION)
    .single();

  if (error) {
    throw new Error(mensajeSupabase(error));
  }
  return data as GeneradorProgramacion;
}

export async function actualizarProgramacionGenerador(
  id: string,
  input: ProgramacionGeneradorInput
): Promise<GeneradorProgramacion> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("generador_programaciones")
    .update(input)
    .eq("id", id)
    .select(SELECT_PROGRAMACION)
    .single();

  if (error) {
    throw new Error(mensajeSupabase(error));
  }
  return data as GeneradorProgramacion;
}

export async function desactivarProgramacionGenerador(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("generador_programaciones")
    .update({ activo: false })
    .eq("id", id);

  if (error) {
    throw new Error(mensajeSupabase(error));
  }
}

export async function reactivarProgramacionGenerador(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("generador_programaciones")
    .update({ activo: true })
    .eq("id", id);

  if (error) {
    throw new Error(mensajeSupabase(error));
  }
}
