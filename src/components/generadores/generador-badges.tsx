import { Badge } from "@/components/ui/badge";
import type { EstadoVencimiento } from "@/lib/formato";
import {
  TIPOS_MANTENIMIENTO_GENERADOR,
  type TipoMantenimientoGenerador,
} from "@/types/database";

const CLASES_TIPO: Record<TipoMantenimientoGenerador, string> = {
  preventivo:
    "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-900",
  correctivo:
    "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-900",
  otro: "bg-muted text-muted-foreground",
};

export function TipoMantenimientoGeneradorBadge({
  tipo,
}: {
  tipo: TipoMantenimientoGenerador;
}) {
  const etiqueta =
    TIPOS_MANTENIMIENTO_GENERADOR.find((t) => t.valor === tipo)?.etiqueta ?? tipo;
  return (
    <Badge variant="outline" className={CLASES_TIPO[tipo]}>
      {etiqueta}
    </Badge>
  );
}

const CLASES_ESTADO: Record<EstadoVencimiento, string> = {
  vigente:
    "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-900",
  proximo_vencer:
    "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-900",
  urgente:
    "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950 dark:text-orange-300 dark:border-orange-900",
  vencido:
    "bg-red-50 text-red-700 border-red-200 dark:bg-red-950 dark:text-red-300 dark:border-red-900",
  sin_dato: "bg-muted text-muted-foreground",
};

const ETIQUETAS_ESTADO: Record<EstadoVencimiento, string> = {
  vigente: "Al día",
  proximo_vencer: "Próximo",
  urgente: "Urgente",
  vencido: "Vencido",
  sin_dato: "Sin dato",
};

export function EstadoRecordatorioGeneradorBadge({
  estado,
}: {
  estado: EstadoVencimiento;
}) {
  return (
    <Badge variant="outline" className={CLASES_ESTADO[estado]}>
      {ETIQUETAS_ESTADO[estado]}
    </Badge>
  );
}
