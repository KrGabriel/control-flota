import { createClient } from "@/lib/supabase/client";
import { mensajeSupabase } from "@/lib/supabase/errores";
import type { GeneradorCarga } from "@/types/database";
import type { CargaGeneradorInput } from "@/lib/validaciones/generador";

const SELECT_CARGA = "*, generadores (id, nombre, ubicacion)";

export async function listarCargasGenerador(): Promise<GeneradorCarga[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("generador_cargas_combustible")
    .select(SELECT_CARGA)
    .order("fecha", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(mensajeSupabase(error));
  }
  return (data ?? []) as GeneradorCarga[];
}

export async function listarCargasPorGenerador(
  generadorId: string
): Promise<GeneradorCarga[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("generador_cargas_combustible")
    .select(SELECT_CARGA)
    .eq("generador_id", generadorId)
    .order("fecha", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(mensajeSupabase(error));
  }
  return (data ?? []) as GeneradorCarga[];
}

export async function crearCargaGenerador(
  input: CargaGeneradorInput
): Promise<GeneradorCarga> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("generador_cargas_combustible")
    .insert(input)
    .select(SELECT_CARGA)
    .single();

  if (error) {
    throw new Error(mensajeSupabase(error));
  }
  return data as GeneradorCarga;
}

export async function actualizarCargaGenerador(
  id: string,
  input: CargaGeneradorInput
): Promise<GeneradorCarga> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("generador_cargas_combustible")
    .update(input)
    .eq("id", id)
    .select(SELECT_CARGA)
    .single();

  if (error) {
    throw new Error(mensajeSupabase(error));
  }
  return data as GeneradorCarga;
}

export async function eliminarCargaGenerador(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("generador_cargas_combustible")
    .delete()
    .eq("id", id);

  if (error) {
    throw new Error(mensajeSupabase(error));
  }
}
