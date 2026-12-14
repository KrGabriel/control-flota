"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CirclePlus,
  Paperclip,
  Pencil,
  Trash2,
  Wallet,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/shared/empty-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { StatCard } from "@/components/shared/stat-card";
import { MantenimientoGeneradorFormDialog } from "@/components/generadores/mantenimiento-generador-form-dialog";
import { AdjuntosGeneradorDialog } from "@/components/generadores/generador-adjuntos";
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
  eliminarMantenimientoGenerador,
  listarMantenimientosPorGenerador,
} from "@/services/generadores-mantenimientos";
import { listarProgramacionesPorGenerador } from "@/services/generadores-programaciones";
import { formatearFecha, formatearMoneda } from "@/lib/formato";
import {
  TIPOS_MANTENIMIENTO_GENERADOR,
  type Generador,
  type GeneradorMantenimiento,
  type GeneradorProgramacion,
  type TipoMantenimientoGenerador,
} from "@/types/database";

const CLASES_TIPO: Record<TipoMantenimientoGenerador, string> = {
  preventivo:
    "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-900",
  correctivo:
    "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-900",
  otro: "bg-muted text-muted-foreground",
};

function TipoBadge({ tipo }: { tipo: TipoMantenimientoGenerador }) {
  const etiqueta =
    TIPOS_MANTENIMIENTO_GENERADOR.find((t) => t.valor === tipo)?.etiqueta ?? tipo;
  return (
    <Badge variant="outline" className={CLASES_TIPO[tipo]}>
      {etiqueta}
    </Badge>
  );
}

export function GeneradorMantenimientoTab({ generador }: { generador: Generador }) {
  const [mantenimientos, setMantenimientos] = useState<GeneradorMantenimiento[]>([]);
  const [programaciones, setProgramaciones] = useState<GeneradorProgramacion[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formAbierto, setFormAbierto] = useState(false);
  const [edicion, setEdicion] = useState<GeneradorMantenimiento | null>(null);
  const [paraEliminar, setParaEliminar] = useState<GeneradorMantenimiento | null>(null);
  const [adjuntos, setAdjuntos] = useState<GeneradorMantenimiento | null>(null);

  const cargar = useCallback(async () => {
    setError(null);
    try {
      const [listaMant, listaProg] = await Promise.all([
        listarMantenimientosPorGenerador(generador.id),
        listarProgramacionesPorGenerador(generador.id),
      ]);
      setMantenimientos(listaMant);
      setProgramaciones(listaProg);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error desconocido");
    } finally {
      setCargando(false);
    }
  }, [generador.id]);

  useEffect(() => {
    let activo = true;
    Promise.all([
      listarMantenimientosPorGenerador(generador.id),
      listarProgramacionesPorGenerador(generador.id),
    ])
      .then(([listaMant, listaProg]) => {
        if (!activo) return;
        setMantenimientos(listaMant);
        setProgramaciones(listaProg);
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

  const stats = useMemo(() => {
    const total = mantenimientos.reduce((s, m) => s + Number(m.costo_total), 0);
    const materiales = mantenimientos.reduce(
      (s, m) => s + Number(m.costo_materiales),
      0
    );
    const manoObra = mantenimientos.reduce(
      (s, m) => s + Number(m.costo_mano_obra),
      0
    );
    const preventivo = mantenimientos
      .filter((m) => m.tipo === "preventivo")
      .reduce((s, m) => s + Number(m.costo_total), 0);
    const correctivo = mantenimientos
      .filter((m) => m.tipo === "correctivo")
      .reduce((s, m) => s + Number(m.costo_total), 0);
    return { total, materiales, manoObra, preventivo, correctivo };
  }, [mantenimientos]);

  async function confirmarEliminar() {
    if (!paraEliminar) return;
    try {
      await eliminarMantenimientoGenerador(paraEliminar.id);
      toast.success("Mantenimiento eliminado");
      setParaEliminar(null);
      await cargar();
    } catch (e) {
      toast.error("No se pudo eliminar el mantenimiento", {
        description: e instanceof Error ? e.message : "Error desconocido.",
      });
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          title="Gasto en mantenimiento"
          value={formatearMoneda(stats.total)}
          icon={Wallet}
          hint={`${mantenimientos.length} registro(s)`}
        />
        <StatCard
          title="Preventivo"
          value={formatearMoneda(stats.preventivo)}
          icon={Wrench}
          tone="success"
        />
        <StatCard
          title="Correctivo"
          value={formatearMoneda(stats.correctivo)}
          icon={Wrench}
          tone="warning"
        />
        <StatCard
          title="Repuestos / mano de obra"
          value={`${formatearMoneda(stats.materiales)} / ${formatearMoneda(stats.manoObra)}`}
          icon={Wallet}
        />
      </div>

      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold">Historial de mantenimientos</p>
        <Button
          size="sm"
          onClick={() => {
            setEdicion(null);
            setFormAbierto(true);
          }}
        >
          <CirclePlus className="size-4" />
          Nuevo mantenimiento
        </Button>
      </div>

      {cargando ? (
        <p className="text-sm text-muted-foreground">Cargando mantenimiento...</p>
      ) : error ? (
        <EmptyState icon={Wrench} title="Error al cargar el mantenimiento" description={error} />
      ) : mantenimientos.length === 0 ? (
        <EmptyState
          icon={Wrench}
          title="Sin mantenimientos registrados"
          description="Registrá el primer mantenimiento para llevar el historial y los costos del generador."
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
            Nuevo mantenimiento
          </Button>
        </EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fecha</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Trabajo</TableHead>
                <TableHead className="hidden md:table-cell">Recordatorio</TableHead>
                <TableHead className="hidden sm:table-cell text-right">Materiales</TableHead>
                <TableHead className="hidden sm:table-cell text-right">Mano de obra</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mantenimientos.map((m) => (
                <TableRow key={m.id}>
                  <TableCell className="tabular-nums">{formatearFecha(m.fecha)}</TableCell>
                  <TableCell>
                    <TipoBadge tipo={m.tipo} />
                  </TableCell>
                  <TableCell className="max-w-xs">
                    <p className="truncate text-sm" title={m.descripcion}>
                      {m.descripcion}
                    </p>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    {m.generador_programaciones?.titulo ?? "—"}
                  </TableCell>
                  <TableCell className="hidden text-right tabular-nums sm:table-cell">
                    {formatearMoneda(Number(m.costo_materiales))}
                  </TableCell>
                  <TableCell className="hidden text-right tabular-nums sm:table-cell">
                    {formatearMoneda(Number(m.costo_mano_obra))}
                  </TableCell>
                  <TableCell className="text-right font-medium tabular-nums">
                    {formatearMoneda(Number(m.costo_total))}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Adjuntos"
                        onClick={() => setAdjuntos(m)}
                      >
                        <Paperclip className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Editar mantenimiento"
                        onClick={() => {
                          setEdicion(m);
                          setFormAbierto(true);
                        }}
                      >
                        <Pencil className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Eliminar mantenimiento"
                        onClick={() => setParaEliminar(m)}
                      >
                        <Trash2 className="size-3.5 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <MantenimientoGeneradorFormDialog
        open={formAbierto}
        onOpenChange={setFormAbierto}
        mantenimiento={edicion}
        generadores={[generador]}
        programaciones={programaciones}
        generadorPreseleccionado={generador.id}
        onGuardado={() => cargar()}
      />

      <AdjuntosGeneradorDialog
        open={!!adjuntos}
        onOpenChange={(abierto) => {
          if (!abierto) setAdjuntos(null);
        }}
        entidad="generador_mantenimiento"
        entidadId={adjuntos?.id ?? ""}
        titulo={`Adjuntos · ${adjuntos ? formatearFecha(adjuntos.fecha) : ""}`}
      />

      <ConfirmDialog
        open={!!paraEliminar}
        onOpenChange={(abierto) => {
          if (!abierto) setParaEliminar(null);
        }}
        title={`¿Eliminar el mantenimiento del ${paraEliminar ? formatearFecha(paraEliminar.fecha) : ""}?`}
        description="Se eliminará el registro del historial. Los archivos adjuntos quedarán huérfanos."
        confirmLabel="Eliminar"
        destructive
        onConfirm={confirmarEliminar}
      />
    </div>
  );
}
