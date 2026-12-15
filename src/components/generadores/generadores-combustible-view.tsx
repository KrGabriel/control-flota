"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CirclePlus, Fuel, Paperclip, Pencil, Search, Trash2, Wallet } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/shared/empty-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { StatCard } from "@/components/shared/stat-card";
import { CargaGeneradorFormDialog } from "@/components/generadores/carga-generador-form-dialog";
import { AdjuntosGeneradorDialog } from "@/components/generadores/generador-adjuntos";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { listarCargasGenerador, eliminarCargaGenerador } from "@/services/generadores-combustible";
import { listarGeneradores } from "@/services/generadores";
import { formatearFecha, formatearMoneda } from "@/lib/formato";
import type { Generador, GeneradorCarga } from "@/types/database";

const filasSkeleton = [0, 1, 2, 3, 4];

export function GeneradoresCombustibleView() {
  const [cargas, setCargas] = useState<GeneradorCarga[]>([]);
  const [generadores, setGeneradores] = useState<Generador[]>([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);

  const [busqueda, setBusqueda] = useState("");
  const [filtroGenerador, setFiltroGenerador] = useState("todos");
  const [formAbierto, setFormAbierto] = useState(false);
  const [cargaEditando, setCargaEditando] = useState<GeneradorCarga | null>(null);
  const [paraEliminar, setParaEliminar] = useState<GeneradorCarga | null>(null);
  const [adjuntos, setAdjuntos] = useState<GeneradorCarga | null>(null);

  async function cargar() {
    setErrorCarga(null);
    try {
      const [listaCargas, listaGeneradores] = await Promise.all([
        listarCargasGenerador(),
        listarGeneradores(),
      ]);
      setCargas(listaCargas);
      setGeneradores(listaGeneradores);
    } catch (error) {
      setErrorCarga(error instanceof Error ? error.message : "Error desconocido");
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    let activo = true;
    Promise.all([listarCargasGenerador(), listarGeneradores()])
      .then(([listaCargas, listaGeneradores]) => {
        if (!activo) return;
        setCargas(listaCargas);
        setGeneradores(listaGeneradores);
        setCargando(false);
      })
      .catch((error) => {
        if (!activo) return;
        setErrorCarga(error instanceof Error ? error.message : "Error desconocido");
        setCargando(false);
      });
    return () => {
      activo = false;
    };
  }, []);

  const filtradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return cargas.filter((c) => {
      if (filtroGenerador !== "todos" && c.generador_id !== filtroGenerador) return false;
      if (!q) return true;
      const campos = [
        c.generadores?.nombre,
        c.generadores?.ubicacion,
        c.proveedor,
        c.responsable,
        c.observaciones,
        c.fecha,
        c.hora,
      ];
      return campos.some((valor) => valor?.toLowerCase().includes(q));
    });
  }, [cargas, filtroGenerador, busqueda]);

  const stats = useMemo(() => {
    const gastoTotal = filtradas.reduce((s, c) => s + Number(c.costo_total), 0);
    const litrosTotal = filtradas.reduce((s, c) => s + Number(c.litros), 0);
    return {
      gastoTotal,
      litrosTotal,
      precioPromedio: litrosTotal > 0 ? gastoTotal / litrosTotal : null,
    };
  }, [filtradas]);

  function abrirNueva() {
    setCargaEditando(null);
    setFormAbierto(true);
  }

  function abrirEdicion(carga: GeneradorCarga) {
    setCargaEditando(carga);
    setFormAbierto(true);
  }

  async function confirmarEliminar() {
    if (!paraEliminar) return;
    try {
      await eliminarCargaGenerador(paraEliminar.id);
      toast.success("Carga eliminada");
      setParaEliminar(null);
      await cargar();
    } catch (error) {
      toast.error("No se pudo eliminar la carga", {
        description: error instanceof Error ? error.message : "Error desconocido.",
      });
    }
  }

  const generadorPreseleccionado =
    filtroGenerador !== "todos" ? filtroGenerador : undefined;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          title="Gasto en combustible"
          value={formatearMoneda(stats.gastoTotal)}
          icon={Wallet}
          hint={`${filtradas.length} carga(s)`}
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
        <div className="hidden lg:block" />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1 space-y-1.5">
          <Label htmlFor="buscar-cargas-generador" className="sr-only">
            Buscar
          </Label>
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="buscar-cargas-generador"
              placeholder="Buscar por generador, fecha, proveedor u observaciones..."
              className="pl-8"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>
        </div>
        <div className="space-y-1.5 sm:w-56">
          <Label className="sr-only" htmlFor="filtro-generador-cargas">
            Generador
          </Label>
          <Select value={filtroGenerador} onValueChange={setFiltroGenerador}>
            <SelectTrigger id="filtro-generador-cargas" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos los generadores</SelectItem>
              {generadores.map((g) => (
                <SelectItem key={g.id} value={g.id}>
                  {g.nombre}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button onClick={abrirNueva} className="shrink-0">
          <CirclePlus className="size-4" />
          Registrar carga
        </Button>
      </div>

      {cargando ? (
        <div className="rounded-xl border">
          {filasSkeleton.map((i) => (
            <div key={i} className="flex items-center gap-4 border-b px-4 py-3 last:border-b-0">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-32" />
              <Skeleton className="hidden h-4 w-36 sm:block" />
              <Skeleton className="ml-auto h-4 w-24" />
            </div>
          ))}
        </div>
      ) : errorCarga ? (
        <EmptyState
          icon={Fuel}
          title="Error al cargar el combustible de generadores"
          description={errorCarga}
        >
          <Button variant="outline" size="sm" onClick={cargar} className="mt-2">
            Reintentar
          </Button>
        </EmptyState>
      ) : filtradas.length === 0 ? (
        <EmptyState
          icon={Fuel}
          title={
            cargas.length === 0
              ? "No hay cargas de combustible en generadores"
              : "No se encontraron cargas"
          }
          description={
            cargas.length === 0
              ? "Registrá la primera carga para empezar a controlar el gasto de los generadores."
              : "Probá con otros términos de búsqueda o cambiá los filtros."
          }
        >
          {cargas.length === 0 ? (
            <Button size="sm" onClick={abrirNueva} className="mt-2">
              <CirclePlus className="size-4" />
              Registrar carga
            </Button>
          ) : null}
        </EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fecha</TableHead>
                <TableHead className="hidden sm:table-cell">Hora</TableHead>
                <TableHead>Generador</TableHead>
                <TableHead className="text-right">Litros</TableHead>
                <TableHead className="hidden sm:table-cell text-right">Precio/L</TableHead>
                <TableHead className="text-right">Costo</TableHead>
                <TableHead className="hidden lg:table-cell">Proveedor</TableHead>
                <TableHead className="hidden xl:table-cell">Responsable</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtradas.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="tabular-nums">{formatearFecha(c.fecha)}</TableCell>
                  <TableCell className="hidden tabular-nums sm:table-cell">
                    {c.hora ? c.hora.slice(0, 5) : "—"}
                  </TableCell>
                  <TableCell>
                    <div className="leading-tight">
                      <Link href={`/generadores/${c.generador_id}`} className="font-medium hover:underline">
                        {c.generadores?.nombre ?? "?"}
                      </Link>
                      {c.generadores?.ubicacion ? (
                        <p className="text-xs text-muted-foreground">{c.generadores.ubicacion}</p>
                      ) : null}
                    </div>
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
                        onClick={() => abrirEdicion(c)}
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

      <p className="text-xs text-muted-foreground">
        {cargando
          ? null
          : `${filtradas.length} carga(s) mostradas de ${cargas.length} en total`}
      </p>

      {formAbierto ? (
        <CargaGeneradorFormDialog
          key={`${cargaEditando?.id ?? "nueva"}-${generadorPreseleccionado ?? "sin-filtro"}`}
          open={formAbierto}
          onOpenChange={setFormAbierto}
          carga={cargaEditando}
          generadores={generadores}
          generadorPreseleccionado={generadorPreseleccionado}
          onGuardado={() => cargar()}
        />
      ) : null}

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
