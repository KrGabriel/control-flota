import { createClient } from "@/lib/supabase/client";
import { mensajeSupabase } from "@/lib/supabase/errores";
import type { Generador } from "@/types/database";
import type { GeneradorInput } from "@/lib/validaciones/generador";

const SELECT_GENERADOR = "*";

export async function listarGeneradores(): Promise<Generador[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("generadores")
    .select(SELECT_GENERADOR)
    .order("activo", { ascending: false })
    .order("nombre");

  if (error) {
    throw new Error(mensajeSupabase(error));
  }
  return (data ?? []) as Generador[];
}

export async function listarGeneradoresActivos(): Promise<Generador[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("generadores")
    .select(SELECT_GENERADOR)
    .eq("activo", true)
    .order("nombre");

  if (error) {
    throw new Error(mensajeSupabase(error));
  }
  return (data ?? []) as Generador[];
}

export async function obtenerGenerador(id: string): Promise<Generador | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("generadores")
    .select(SELECT_GENERADOR)
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new Error(mensajeSupabase(error));
  }
  return (data as Generador) ?? null;
}

export async function crearGenerador(input: GeneradorInput): Promise<Generador> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("generadores")
    .insert(input)
    .select(SELECT_GENERADOR)
    .single();

  if (error) {
    throw new Error(mensajeSupabase(error));
  }
  return data as Generador;
}

export async function actualizarGenerador(
  id: string,
  input: GeneradorInput
): Promise<Generador> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("generadores")
    .update(input)
    .eq("id", id)
    .select(SELECT_GENERADOR)
    .single();

  if (error) {
    throw new Error(mensajeSupabase(error));
  }
  return data as Generador;
}

export async function desactivarGenerador(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("generadores")
    .update({ activo: false, estado: "fuera_de_servicio" })
    .eq("id", id);

  if (error) {
    throw new Error(mensajeSupabase(error));
  }
}

export async function reactivarGenerador(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("generadores")
    .update({ activo: true, estado: "activo" })
    .eq("id", id);

  if (error) {
    throw new Error(mensajeSupabase(error));
  }
}
