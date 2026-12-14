import { createClient } from "@/lib/supabase/server";
import {
  descripcionProgramacion,
  estadoProgramacionGenerador,
} from "@/lib/generadores";
import type { EstadoVencimiento } from "@/lib/formato";
import type { Generador, GeneradorProgramacion } from "@/types/database";

export async function obtenerGeneradorServidor(
  id: string
): Promise<Generador | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("generadores")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error || !data) return null;
  return data as Generador;
}

export interface AlertaGeneradorDashboard {
  generadorId: string;
  nombre: string;
  titulo: string;
  detalle: string;
  nivel: EstadoVencimiento;
  fecha: string | null;
}

/**
 * Alertas de mantenimiento de generadores para el dashboard principal.
 * Si el módulo todavía no fue migrado, devuelve una lista vacía sin romper
 * el dashboard de vehículos.
 */
export async function obtenerAlertasGeneradoresDashboard(): Promise<
  AlertaGeneradorDashboard[]
> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("generador_programaciones")
      .select("*, generadores (id, nombre, ubicacion)")
      .eq("activo", true);

    if (error) return [];

    const programaciones = (data ?? []) as unknown as GeneradorProgramacion[];
    const JERARQUIA: Record<EstadoVencimiento, number> = {
      sin_dato: -1,
      vigente: 0,
      proximo_vencer: 1,
      urgente: 2,
      vencido: 3,
    };

    const resultado: AlertaGeneradorDashboard[] = [];
    for (const prog of programaciones) {
      const nivel = estadoProgramacionGenerador(prog);
      if (
        nivel !== "proximo_vencer" &&
        nivel !== "urgente" &&
        nivel !== "vencido"
      ) {
        continue;
      }
      resultado.push({
        generadorId: prog.generador_id,
        nombre: prog.generadores?.nombre ?? "Generador",
        titulo: `${prog.titulo} · ${prog.generadores?.nombre ?? "Generador"}`,
        detalle: descripcionProgramacion(prog),
        nivel,
        fecha: prog.proxima_fecha,
      });
    }

    resultado.sort((a, b) => {
      const dif = JERARQUIA[b.nivel] - JERARQUIA[a.nivel];
      if (dif !== 0) return dif;
      return (a.fecha ?? "").localeCompare(b.fecha ?? "");
    });
    return resultado.slice(0, 6);
  } catch {
    return [];
  }
}
