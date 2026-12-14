"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BellRing,
  CalendarClock,
  CirclePlus,
  Pencil,
  Power,
} from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/shared/empty-state";
import { StatCard } from "@/components/shared/stat-card";
import { ProgramacionGeneradorFormDialog } from "@/components/generadores/programacion-generador-form-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  desactivarProgramacionGenerador,
  listarProgramacionesPorGenerador,
  reactivarProgramacionGenerador,
} from "@/services/generadores-programaciones";
import {
  diasDeFrecuencia,
  estadoProgramacionGenerador,
} from "@/lib/generadores";
import { formatearFecha, type EstadoVencimiento } from "@/lib/formato";
import {
  FRECUENCIAS_GENERADOR,
  type Generador,
  type GeneradorProgramacion,
} from "@/types/database";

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

function EstadoBadge({ estado }: { estado: EstadoVencimiento }) {
  const etiquetas: Record<EstadoVencimiento, string> = {
    vigente: "Al día",
    proximo_vencer: "Próximo",
    urgente: "Urgente",
    vencido: "Vencido",
    sin_dato: "Sin dato",
  };
  return (
    <Badge variant="outline" className={CLASES_ESTADO[estado]}>
      {etiquetas[estado]}
    </Badge>
  );
}

export function GeneradorRecordatoriosTab({ generador }: { generador: Generador }) {
  const [programaciones, setProgramaciones] = useState<GeneradorProgramacion[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formAbierto, setFormAbierto] = useState(false);
  const [edicion, setEdicion] = useState<GeneradorProgramacion | null>(null);

  const cargar = useCallback(async () => {
    setError(null);
    try {
      setProgramaciones(await listarProgramacionesPorGenerador(generador.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error desconocido");
    } finally {
      setCargando(false);
    }
  }, [generador.id]);

  useEffect(() => {
    let activo = true;
    listarProgramacionesPorGenerador(generador.id)
      .then((lista) => {
        if (!activo) return;
        setProgramaciones(lista);
        setCargando(false);
      })
      .catch((e) => {
        if (!activo) return;
        setError(e instanceof Error ? e.message : "Error desconocido");
        setCargando(false);
      });
    return () => {
      activo = false;
    };
  }, [generador.id]);

  const resumen = useMemo(() => {
    const activas = programaciones.filter((p) => p.activo);
    let proximos = 0;
    let vencidos = 0;
    for (const p of activas) {
      const estado = estadoProgramacionGenerador(p);
      if (estado === "proximo_vencer" || estado === "urgente") proximos += 1;
      if (estado === "vencido") vencidos += 1;
    }
    return { activas: activas.length, proximos, vencidos };
  }, [programaciones]);

  async function alternarActivo(p: GeneradorProgramacion) {
    try {
      if (p.activo) {
        await desactivarProgramacionGenerador(p.id);
        toast.success("Recordatorio desactivado");
      } else {
        await reactivarProgramacionGenerador(p.id);
        toast.success("Recordatorio reactivado");
      }
      await cargar();
    } catch (e) {
      toast.error("No se pudo actualizar el recordatorio", {
        description: e instanceof Error ? e.message : "Error desconocido.",
      });
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-3">
        <StatCard title="Activos" value={resumen.activas} icon={CalendarClock} />
        <StatCard
          title="Próximos"
          value={resumen.proximos}
          icon={BellRing}
          tone="warning"
        />
        <StatCard
          title="Vencidos"
          value={resumen.vencidos}
          icon={BellRing}
          tone="destructive"
        />
      </div>

      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold">Recordatorios de mantenimiento</p>
        <Button
          size="sm"
          onClick={() => {
            setEdicion(null);
            setFormAbierto(true);
          }}
        >
          <CirclePlus className="size-4" />
          Nuevo recordatorio
        </Button>
      </div>

      {cargando ? (
        <p className="text-sm text-muted-foreground">Cargando recordatorios...</p>
      ) : error ? (
        <EmptyState icon={CalendarClock} title="Error al cargar los recordatorios" description={error} />
      ) : programaciones.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="Sin recordatorios"
          description="Creá recordatorios por fecha para recibir avisos de mantenimiento."
        >
          <Button
            size="sm"
            className="mt-2"
            onClick={() => {
              setEdicion(null);
              setFormAbierto(true);
            }}
          >
            <CirclePlus className="size-4" />
            Nuevo recordatorio
          </Button>
        </EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Título</TableHead>
                <TableHead className="hidden sm:table-cell">Frecuencia</TableHead>
                <TableHead>Próximo</TableHead>
                <TableHead className="hidden md:table-cell text-right">Anticipación</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {programaciones.map((p) => {
                const estado = estadoProgramacionGenerador(p);
                const dias = diasDeFrecuencia(p.frecuencia, p.intervalo_dias);
                return (
                  <TableRow key={p.id} className={!p.activo ? "opacity-60" : undefined}>
                    <TableCell>
                      <p className="font-medium">{p.titulo}</p>
                      {p.observaciones ? (
                        <p className="max-w-xs truncate text-xs text-muted-foreground">
                          {p.observaciones}
                        </p>
                      ) : null}
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      {FRECUENCIAS_GENERADOR.find((f) => f.valor === p.frecuencia)?.etiqueta ??
                        p.frecuencia}
                      {dias ? ` · ${dias} días` : ""}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {formatearFecha(p.proxima_fecha)}
                    </TableCell>
                    <TableCell className="hidden text-right tabular-nums md:table-cell">
                      {p.anticipo_dias} días
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <EstadoBadge estado={estado} />
                        {!p.activo ? (
                          <Badge variant="outline" className="text-xs text-muted-foreground">
                            Inactivo
                          </Badge>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label="Editar recordatorio"
                          onClick={() => {
                            setEdicion(p);
                            setFormAbierto(true);
                          }}
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={p.activo ? "Desactivar" : "Reactivar"}
                          onClick={() => alternarActivo(p)}
                        >
                          <Power className="size-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <ProgramacionGeneradorFormDialog
        open={formAbierto}
        onOpenChange={setFormAbierto}
        programacion={edicion}
        generadores={[generador]}
        generadorPreseleccionado={generador.id}
        onGuardado={() => cargar()}
      />
    </div>
  );
}
