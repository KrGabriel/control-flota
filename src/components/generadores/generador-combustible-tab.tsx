"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CirclePlus, Fuel, Paperclip, Pencil, Trash2, Wallet } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/shared/empty-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { StatCard } from "@/components/shared/stat-card";
import { CargaGeneradorFormDialog } from "@/components/generadores/carga-generador-form-dialog";
import { AdjuntosGeneradorDialog } from "@/components/generadores/generador-adjuntos";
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
  eliminarCargaGenerador,
  listarCargasPorGenerador,
} from "@/services/generadores-combustible";
import { formatearFecha, formatearMoneda } from "@/lib/formato";
import type { Generador, GeneradorCarga } from "@/types/database";

export function GeneradorCombustibleTab({ generador }: { generador: Generador }) {
  const [cargas, setCargas] = useState<GeneradorCarga[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formAbierto, setFormAbierto] = useState(false);
  const [cargaEditando, setCargaEditando] = useState<GeneradorCarga | null>(null);
  const [paraEliminar, setParaEliminar] = useState<GeneradorCarga | null>(null);
  const [adjuntos, setAdjuntos] = useState<GeneradorCarga | null>(null);

  const cargar = useCallback(async () => {
    setError(null);
    try {
      setCargas(await listarCargasPorGenerador(generador.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error desconocido");
    } finally {
      setCargando(false);
    }
  }, [generador.id]);

  useEffect(() => {
    let activo = true;
    listarCargasPorGenerador(generador.id)
      .then((lista) => {
        if (!activo) return;
        setCargas(lista);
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
    const gastoTotal = cargas.reduce((s, c) => s + Number(c.costo_total), 0);
    const litrosTotal = cargas.reduce((s, c) => s + Number(c.litros), 0);
    return {
      gastoTotal,
      litrosTotal,
      precioPromedio: litrosTotal > 0 ? gastoTotal / litrosTotal : null,
    };
  }, [cargas]);

  async function confirmarEliminar() {
    if (!paraEliminar) return;
    try {
      await eliminarCargaGenerador(paraEliminar.id);
      toast.success("Carga eliminada");
      setParaEliminar(null);
      await cargar();
    } catch (e) {
      toast.error("No se pudo eliminar la carga", {
        description: e instanceof Error ? e.message : "Error desconocido.",
      });
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          title="Gasto en combustible"
          value={formatearMoneda(stats.gastoTotal)}
          icon={Wallet}
          hint={`${cargas.length} carga(s)`}
        />
        <StatCard
          title="Litros totales"
          value={`${stats.litrosTotal.toLocaleString("es-AR", { maximumFractionDigits: 2 })} L`}
          icon={Fuel}
        />
        <StatCard
          title="Precio promedio"
          value={
            stats.precioPromedio !== null
              ? `${formatearMoneda(stats.precioPromedio)}/L`
              : "—"
          }
          icon={Fuel}
        />
      </div>

      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold">Historial de cargas</p>
        <Button
          size="sm"
          onClick={() => {
            setCargaEditando(null);
            setFormAbierto(true);
          }}
        >
          <CirclePlus className="size-4" />
          Nueva carga
        </Button>
      </div>

      {cargando ? (
        <p className="text-sm text-muted-foreground">Cargando combustible...</p>
      ) : error ? (
        <EmptyState icon={Fuel} title="Error al cargar el combustible" description={error} />
      ) : cargas.length === 0 ? (
        <EmptyState
          icon={Fuel}
          title="Sin cargas de combustible"
          description="Registrá la primera carga para comenzar a controlar el gasto del generador."
        >
          <Button
            size="sm"
            className="mt-2"
            onClick={() => {
              setCargaEditando(null);
              setFormAbierto(true);
            }}
          >
            <CirclePlus className="size-4" />
            Nueva carga
          </Button>
        </EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fecha</TableHead>
                <TableHead className="hidden sm:table-cell">Hora</TableHead>
                <TableHead className="text-right">Litros</TableHead>
                <TableHead className="hidden sm:table-cell text-right">Precio/L</TableHead>
                <TableHead className="text-right">Costo</TableHead>
                <TableHead className="hidden lg:table-cell">Proveedor</TableHead>
                <TableHead className="hidden xl:table-cell">Responsable</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {cargas.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="tabular-nums">{formatearFecha(c.fecha)}</TableCell>
                  <TableCell className="hidden tabular-nums sm:table-cell">
                    {c.hora ? c.hora.slice(0, 5) : "—"}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {Number(c.litros).toLocaleString("es-AR", { maximumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell className="hidden text-right tabular-nums sm:table-cell">
                    {formatearMoneda(Number(c.precio_por_litro))}
                  </TableCell>
                  <TableCell className="text-right font-medium tabular-nums">
                    {formatearMoneda(Number(c.costo_total))}
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">{c.proveedor ?? "—"}</TableCell>
                  <TableCell className="hidden xl:table-cell">{c.responsable ?? "—"}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Comprobante"
                        onClick={() => setAdjuntos(c)}
                      >
                        <Paperclip className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Editar carga"
                        onClick={() => {
                          setCargaEditando(c);
                          setFormAbierto(true);
                        }}
                      >
                        <Pencil className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Eliminar carga"
                        onClick={() => setParaEliminar(c)}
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

      <CargaGeneradorFormDialog
        open={formAbierto}
        onOpenChange={setFormAbierto}
        carga={cargaEditando}
        generadores={[generador]}
        generadorPreseleccionado={generador.id}
        onGuardado={() => cargar()}
      />

      <AdjuntosGeneradorDialog
        open={!!adjuntos}
        onOpenChange={(abierto) => {
          if (!abierto) setAdjuntos(null);
        }}
        entidad="generador_carga"
        entidadId={adjuntos?.id ?? ""}
        titulo={`Comprobante · ${adjuntos ? formatearFecha(adjuntos.fecha) : ""}`}
      />

      <ConfirmDialog
        open={!!paraEliminar}
        onOpenChange={(abierto) => {
          if (!abierto) setParaEliminar(null);
        }}
        title={`¿Eliminar la carga del ${paraEliminar ? formatearFecha(paraEliminar.fecha) : ""}?`}
        description="Se eliminará el registro de la carga. Los archivos adjuntos quedarán huérfanos."
        confirmLabel="Eliminar"
        destructive
        onConfirm={confirmarEliminar}
      />
    </div>
  );
}
