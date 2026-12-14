import {
  estadoVencimiento,
  formatearFecha,
  hoyISO,
  sumarDias,
  type EstadoVencimiento,
} from "@/lib/formato";
import {
  DIAS_FRECUENCIA,
  type FrecuenciaMantenimiento,
  type GeneradorCarga,
  type GeneradorMantenimiento,
  type GeneradorProgramacion,
} from "@/types/database";

const ZONA = "America/Argentina/Buenos_Aires";

/** Días entre servicios según la frecuencia elegida. */
export function diasDeFrecuencia(
  frecuencia: FrecuenciaMantenimiento,
  intervaloDias: number | null
): number | null {
  if (frecuencia === "personalizada") return intervaloDias;
  return DIAS_FRECUENCIA[frecuencia];
}

/** Próxima fecha a partir de un mantenimiento realizado. */
export function proximaFechaDesde(
  fecha: string,
  frecuencia: FrecuenciaMantenimiento,
  intervaloDias: number | null
): string | null {
  const dias = diasDeFrecuencia(frecuencia, intervaloDias);
  if (!dias) return null;
  return sumarDias(fecha, dias);
}

export function estadoProgramacionGenerador(
  programacion: Pick<GeneradorProgramacion, "proxima_fecha" | "anticipo_dias">
): EstadoVencimiento {
  const anticipo = Math.max(programacion.anticipo_dias, 0);
  const diasProximo = Math.max(anticipo, 0);
  const diasUrgente = Math.min(7, diasProximo);
  return estadoVencimiento(
    programacion.proxima_fecha,
    diasUrgente,
    diasProximo || diasUrgente
  );
}

export function diasHasta(fecha: string, hoy: string = hoyISO()): number {
  return Math.round(
    (new Date(`${fecha}T12:00:00Z`).getTime() -
      new Date(`${hoy}T12:00:00Z`).getTime()) /
      86400000
  );
}

export interface CostosGenerador {
  combustible: number;
  preventivo: number;
  correctivo: number;
  otros: number;
  materiales: number;
  manoObra: number;
  mantenimiento: number;
  total: number;
}

export function calcularCostos(
  cargas: Pick<GeneradorCarga, "costo_total">[],
  mantenimientos: Pick<
    GeneradorMantenimiento,
    "tipo" | "costo_total" | "costo_materiales" | "costo_mano_obra"
  >[]
): CostosGenerador {
  const combustible = cargas.reduce((s, c) => s + Number(c.costo_total), 0);
  const preventivo = mantenimientos
    .filter((m) => m.tipo === "preventivo")
    .reduce((s, m) => s + Number(m.costo_total), 0);
  const correctivo = mantenimientos
    .filter((m) => m.tipo === "correctivo")
    .reduce((s, m) => s + Number(m.costo_total), 0);
  const otros = mantenimientos
    .filter((m) => m.tipo === "otro")
    .reduce((s, m) => s + Number(m.costo_total), 0);
  const materiales = mantenimientos.reduce(
    (s, m) => s + Number(m.costo_materiales),
    0
  );
  const manoObra = mantenimientos.reduce(
    (s, m) => s + Number(m.costo_mano_obra),
    0
  );
  const mantenimiento = preventivo + correctivo + otros;
  return {
    combustible,
    preventivo,
    correctivo,
    otros,
    materiales,
    manoObra,
    mantenimiento,
    total: combustible + mantenimiento,
  };
}

export function claveMes(fecha: string): string {
  return fecha.slice(0, 7);
}

export function mesActual(desplazamiento = 0): string {
  const ahora = new Date();
  const offsetBsAs = -3 * 60;
  const fechaBsAs = new Date(
    ahora.getTime() + (ahora.getTimezoneOffset() + offsetBsAs) * 60000
  );
  fechaBsAs.setUTCDate(1);
  fechaBsAs.setUTCMonth(fechaBsAs.getUTCMonth() + desplazamiento);
  return fechaBsAs.toISOString().slice(0, 7);
}

export function etiquetaMes(clave: string): string {
  return new Intl.DateTimeFormat("es-AR", {
    month: "short",
    year: "2-digit",
    timeZone: ZONA,
  }).format(new Date(`${clave}-15T12:00:00Z`));
}

export interface PuntoMensualGenerador {
  mes: string;
  combustible: number;
  mantenimiento: number;
}

export function serieMensual(
  cargas: Pick<GeneradorCarga, "fecha" | "costo_total">[],
  mantenimientos: Pick<GeneradorMantenimiento, "fecha" | "costo_total">[],
  meses = 12
): PuntoMensualGenerador[] {
  const puntos: PuntoMensualGenerador[] = [];
  for (let i = meses - 1; i >= 0; i--) {
    const clave = mesActual(-i);
    puntos.push({
      mes: etiquetaMes(clave),
      combustible: cargas
        .filter((c) => claveMes(c.fecha) === clave)
        .reduce((s, c) => s + Number(c.costo_total), 0),
      mantenimiento: mantenimientos
        .filter((m) => claveMes(m.fecha) === clave)
        .reduce((s, m) => s + Number(m.costo_total), 0),
    });
  }
  return puntos;
}

export interface CostoPorGenerador {
  generador: string;
  combustible: number;
  mantenimiento: number;
}

export function costosPorGenerador(
  cargas: (Pick<GeneradorCarga, "costo_total"> & { generadores?: { nombre: string } | null })[],
  mantenimientos: (Pick<GeneradorMantenimiento, "costo_total"> & {
    generadores?: { nombre: string } | null;
  })[]
): CostoPorGenerador[] {
  const mapa = new Map<string, CostoPorGenerador>();
  const acumular = (
    generador: string | undefined,
    campo: "combustible" | "mantenimiento",
    monto: number
  ) => {
    if (!generador) return;
    const actual = mapa.get(generador) ?? {
      generador,
      combustible: 0,
      mantenimiento: 0,
    };
    actual[campo] += Number(monto);
    mapa.set(generador, actual);
  };
  for (const c of cargas) acumular(c.generadores?.nombre, "combustible", c.costo_total);
  for (const m of mantenimientos) acumular(m.generadores?.nombre, "mantenimiento", m.costo_total);
  return [...mapa.values()].sort(
    (a, b) => b.combustible + b.mantenimiento - (a.combustible + a.mantenimiento)
  );
}

export function descripcionProgramacion(
  programacion: Pick<GeneradorProgramacion, "proxima_fecha" | "anticipo_dias">,
  hoy: string = hoyISO()
): string {
  const dias = diasHasta(programacion.proxima_fecha, hoy);
  if (dias < 0) return `Venció el ${formatearFecha(programacion.proxima_fecha)}.`;
  if (dias === 0) return `Vence hoy (${formatearFecha(programacion.proxima_fecha)}).`;
  return `Próximo ${formatearFecha(programacion.proxima_fecha)} (en ${dias} días).`;
}
