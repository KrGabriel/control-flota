"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BellRing,
  CalendarClock,
  CirclePlus,
  Paperclip,
  Pencil,
  Power,
  Search,
  Trash2,
  Wallet,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/shared/empty-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { StatCard } from "@/components/shared/stat-card";
import { MantenimientoGeneradorFormDialog } from "@/components/generadores/mantenimiento-generador-form-dialog";
import { ProgramacionGeneradorFormDialog } from "@/components/generadores/programacion-generador-form-dialog";
import { AdjuntosGeneradorDialog } from "@/components/generadores/generador-adjuntos";
import {
  EstadoRecordatorioGeneradorBadge,
  TipoMantenimientoGeneradorBadge,
} from "@/components/generadores/generador-badges";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  eliminarMantenimientoGenerador,
  listarMantenimientosGenerador,
} from "@/services/generadores-mantenimientos";
import {
  desactivarProgramacionGenerador,
  listarProgramacionesGenerador,
  reactivarProgramacionGenerador,
} from "@/services/generadores-programaciones";
import { listarGeneradores } from "@/services/generadores";
import { diasDeFrecuencia, estadoProgramacionGenerador } from "@/lib/generadores";
import { formatearFecha, formatearMoneda } from "@/lib/formato";
import {
  FRECUENCIAS_GENERADOR,
  TIPOS_MANTENIMIENTO_GENERADOR,
  type Generador,
  type GeneradorMantenimiento,
  type GeneradorProgramacion,
} from "@/types/database";

const filasSkeleton = [0, 1, 2, 3, 4];

function FilasSkeleton() {
  return (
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
  );
}

export function GeneradoresMantenimientoView() {
  const [generadores, setGeneradores] = useState<Generador[]>([]);
  const [mantenimientos, setMantenimientos] = useState<GeneradorMantenimiento[]>([]);
  const [programaciones, setProgramaciones] = useState<GeneradorProgramacion[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [busquedaMant, setBusquedaMant] = useState("");
  const [filtroGeneradorMant, setFiltroGeneradorMant] = useState("todos");
  const [filtroTipo, setFiltroTipo] = useState("todos");
  const [formMantAbierto, setFormMantAbierto] = useState(false);
  const [edicionMant, setEdicionMant] = useState<GeneradorMantenimiento | null>(null);
  const [paraEliminarMant, setParaEliminarMant] = useState<GeneradorMantenimiento | null>(null);
  const [adjuntosMant, setAdjuntosMant] = useState<GeneradorMantenimiento | null>(null);

  const [busquedaProg, setBusquedaProg] = useState("");
  const [filtroGeneradorProg, setFiltroGeneradorProg] = useState("todos");
  const [formProgAbierto, setFormProgAbierto] = useState(false);
  const [edicionProg, setEdicionProg] = useState<GeneradorProgramacion | null>(null);

  async function cargar() {
    setError(null);
    try {
      const [listaGeneradores, listaMant, listaProg] = await Promise.all([
        listarGeneradores(),
        listarMantenimientosGenerador(),
        listarProgramacionesGenerador(),
      ]);
      setGeneradores(listaGeneradores);
      setMantenimientos(listaMant);
      setProgramaciones(listaProg);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error desconocido");
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    let activo = true;
    Promise.all([
      listarGeneradores(),
      listarMantenimientosGenerador(),
      listarProgramacionesGenerador(),
    ])
      .then(([listaGeneradores, listaMant, listaProg]) => {
        if (!activo) return;
        setGeneradores(listaGeneradores);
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
  }, []);

  const mantenimientosFiltrados = useMemo(() => {
    const q = busquedaMant.trim().toLowerCase();
    return mantenimientos.filter((m) => {
      if (filtroGeneradorMant !== "todos" && m.generador_id !== filtroGeneradorMant) return false;
      if (filtroTipo !== "todos" && m.tipo !== filtroTipo) return false;
      if (!q) return true;
      const campos = [
        m.generadores?.nombre,
        m.generadores?.ubicacion,
        m.descripcion,
        m.diagnostico,
        m.reparacion,
        m.repuestos,
        m.responsable,
        m.observaciones,
        m.generador_programaciones?.titulo,
      ];
      return campos.some((valor) => valor?.toLowerCase().includes(q));
    });
  }, [mantenimientos, filtroGeneradorMant, filtroTipo, busquedaMant]);

  const statsMant = useMemo(() => {
    const total = mantenimientosFiltrados.reduce((s, m) => s + Number(m.costo_total), 0);
    const materiales = mantenimientosFiltrados.reduce(
      (s, m) => s + Number(m.costo_materiales),
      0
    );
    const manoObra = mantenimientosFiltrados.reduce(
      (s, m) => s + Number(m.costo_mano_obra),
      0
    );
    const preventivo = mantenimientosFiltrados
      .filter((m) => m.tipo === "preventivo")
      .reduce((s, m) => s + Number(m.costo_total), 0);
    const correctivo = mantenimientosFiltrados
      .filter((m) => m.tipo === "correctivo")
      .reduce((s, m) => s + Number(m.costo_total), 0);
    return { total, materiales, manoObra, preventivo, correctivo };
  }, [mantenimientosFiltrados]);

  const programacionesFiltradas = useMemo(() => {
    const q = busquedaProg.trim().toLowerCase();
    return programaciones.filter((p) => {
      if (filtroGeneradorProg !== "todos" && p.generador_id !== filtroGeneradorProg) return false;
      if (!q) return true;
      const campos = [
        p.generadores?.nombre,
        p.generadores?.ubicacion,
        p.titulo,
        p.observaciones,
      ];
      return campos.some((valor) => valor?.toLowerCase().includes(q));
    });
  }, [programaciones, filtroGeneradorProg, busquedaProg]);

  const resumenProg = useMemo(() => {
    const activas = programacionesFiltradas.filter((p) => p.activo);
    let proximos = 0;
    let vencidos = 0;
    for (const p of activas) {
      const estado = estadoProgramacionGenerador(p);
      if (estado === "proximo_vencer" || estado === "urgente") proximos += 1;
      if (estado === "vencido") vencidos += 1;
    }
    return { activas: activas.length, proximos, vencidos };
  }, [programacionesFiltradas]);

  function abrirNuevoMant() {
    setEdicionMant(null);
    setFormMantAbierto(true);
  }

  function abrirEdicionMant(mantenimiento: GeneradorMantenimiento) {
    setEdicionMant(mantenimiento);
    setFormMantAbierto(true);
  }

  async function confirmarEliminarMant() {
    if (!paraEliminarMant) return;
    try {
      await eliminarMantenimientoGenerador(paraEliminarMant.id);
      toast.success("Mantenimiento eliminado");
      setParaEliminarMant(null);
      await cargar();
    } catch (e) {
      toast.error("No se pudo eliminar el mantenimiento", {
        description: e instanceof Error ? e.message : "Error desconocido.",
      });
    }
  }

  function abrirNuevoProg() {
    setEdicionProg(null);
    setFormProgAbierto(true);
  }

  function abrirEdicionProg(programacion: GeneradorProgramacion) {
    setEdicionProg(programacion);
    setFormProgAbierto(true);
  }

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

  const generadorPreseleccionadoMant =
    filtroGeneradorMant !== "todos" ? filtroGeneradorMant : undefined;
  const generadorPreseleccionadoProg =
    filtroGeneradorProg !== "todos" ? filtroGeneradorProg : undefined;

  return (
    <div className="flex flex-col gap-4">
      <Tabs defaultValue="registros" className="gap-4">
        <TabsList>
          <TabsTrigger value="registros">Registros</TabsTrigger>
          <TabsTrigger value="programados">Programados</TabsTrigger>
        </TabsList>

        <TabsContent value="registros" className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard
              title="Gasto en mantenimiento"
              value={formatearMoneda(statsMant.total)}
              icon={Wallet}
              hint={`${mantenimientosFiltrados.length} registro(s)`}
            />
            <StatCard
              title="Preventivo"
              value={formatearMoneda(statsMant.preventivo)}
              icon={Wrench}
              tone="success"
            />
            <StatCard
              title="Correctivo"
              value={formatearMoneda(statsMant.correctivo)}
              icon={Wrench}
              tone="warning"
            />
            <StatCard
              title="Repuestos / mano de obra"
              value={`${formatearMoneda(statsMant.materiales)} / ${formatearMoneda(statsMant.manoObra)}`}
              icon={Wallet}
            />
          </div>

          <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="buscar-mant-generador" className="sr-only">
                Buscar
              </Label>
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="buscar-mant-generador"
                  placeholder="Buscar por generador, trabajo, repuestos o responsable..."
                  className="pl-8"
                  value={busquedaMant}
                  onChange={(e) => setBusquedaMant(e.target.value)}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 lg:w-96">
              <div className="space-y-1.5">
                <Label className="sr-only" htmlFor="filtro-generador-mant">
                  Generador
                </Label>
                <Select value={filtroGeneradorMant} onValueChange={setFiltroGeneradorMant}>
                  <SelectTrigger id="filtro-generador-mant" className="w-full">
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
              <div className="space-y-1.5">
                <Label className="sr-only" htmlFor="filtro-tipo-mant">
                  Tipo
                </Label>
                <Select value={filtroTipo} onValueChange={setFiltroTipo}>
                  <SelectTrigger id="filtro-tipo-mant" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos los tipos</SelectItem>
                    {TIPOS_MANTENIMIENTO_GENERADOR.map((t) => (
                      <SelectItem key={t.valor} value={t.valor}>
                        {t.etiqueta}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <Button onClick={abrirNuevoMant} className="shrink-0">
              <CirclePlus className="size-4" />
              Registrar mantenimiento
            </Button>
          </div>

          {cargando ? (
            <FilasSkeleton />
          ) : error ? (
            <EmptyState
              icon={Wrench}
              title="Error al cargar los mantenimientos de generadores"
              description={error}
            >
              <Button variant="outline" size="sm" onClick={cargar} className="mt-2">
                Reintentar
              </Button>
            </EmptyState>
          ) : mantenimientosFiltrados.length === 0 ? (
            <EmptyState
              icon={Wrench}
              title={
                mantenimientos.length === 0
                  ? "No hay mantenimientos de generadores registrados"
                  : "No se encontraron mantenimientos"
              }
              description={
                mantenimientos.length === 0
                  ? "Registrá el primer mantenimiento para llevar el historial y los costos de los generadores."
                  : "Probá con otros términos de búsqueda o cambiá los filtros."
              }
            >
              {mantenimientos.length === 0 ? (
                <Button size="sm" onClick={abrirNuevoMant} className="mt-2">
                  <CirclePlus className="size-4" />
                  Registrar mantenimiento
                </Button>
              ) : null}
            </EmptyState>
          ) : (
            <div className="overflow-x-auto rounded-xl border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Generador</TableHead>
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
                  {mantenimientosFiltrados.map((m) => (
                    <TableRow key={m.id}>
                      <TableCell className="tabular-nums">{formatearFecha(m.fecha)}</TableCell>
                      <TableCell>
                        <div className="leading-tight">
                          <Link
                            href={`/generadores/${m.generador_id}`}
                            className="font-medium hover:underline"
                          >
                            {m.generadores?.nombre ?? "?"}
                          </Link>
                          {m.generadores?.ubicacion ? (
                            <p className="text-xs text-muted-foreground">
                              {m.generadores.ubicacion}
                            </p>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell>
                        <TipoMantenimientoGeneradorBadge tipo={m.tipo} />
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
                            onClick={() => setAdjuntosMant(m)}
                          >
                            <Paperclip className="size-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label="Editar mantenimiento"
                            onClick={() => abrirEdicionMant(m)}
                          >
                            <Pencil className="size-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label="Eliminar mantenimiento"
                            onClick={() => setParaEliminarMant(m)}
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
              : `${mantenimientosFiltrados.length} registro(s) mostrados de ${mantenimientos.length} en total`}
          </p>
        </TabsContent>

        <TabsContent value="programados" className="flex flex-col gap-4">
          <div className="grid grid-cols-3 gap-3">
            <StatCard title="Activos" value={resumenProg.activas} icon={CalendarClock} />
            <StatCard
              title="Próximos"
              value={resumenProg.proximos}
              icon={BellRing}
              tone="warning"
            />
            <StatCard
              title="Vencidos"
              value={resumenProg.vencidos}
              icon={BellRing}
              tone="destructive"
            />
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="buscar-prog-generador" className="sr-only">
                Buscar
              </Label>
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="buscar-prog-generador"
                  placeholder="Buscar por generador, recordatorio u observaciones..."
                  className="pl-8"
                  value={busquedaProg}
                  onChange={(e) => setBusquedaProg(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5 sm:w-56">
              <Label className="sr-only" htmlFor="filtro-generador-prog">
                Generador
              </Label>
              <Select value={filtroGeneradorProg} onValueChange={setFiltroGeneradorProg}>
                <SelectTrigger id="filtro-generador-prog" className="w-full">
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
            <Button onClick={abrirNuevoProg} className="shrink-0">
              <CirclePlus className="size-4" />
              Nuevo recordatorio
            </Button>
          </div>

          {cargando ? (
            <FilasSkeleton />
          ) : error ? (
            <EmptyState
              icon={CalendarClock}
              title="Error al cargar los recordatorios de generadores"
              description={error}
            >
              <Button variant="outline" size="sm" onClick={cargar} className="mt-2">
                Reintentar
              </Button>
            </EmptyState>
          ) : programacionesFiltradas.length === 0 ? (
            <EmptyState
              icon={CalendarClock}
              title={
                programaciones.length === 0
                  ? "No hay recordatorios de generadores"
                  : "No se encontraron recordatorios"
              }
              description={
                programaciones.length === 0
                  ? "Creá recordatorios por frecuencia para recibir avisos de mantenimiento de los generadores."
                  : "Probá con otros términos de búsqueda o cambiá los filtros."
              }
            >
              {programaciones.length === 0 ? (
                <Button size="sm" onClick={abrirNuevoProg} className="mt-2">
                  <CirclePlus className="size-4" />
                  Nuevo recordatorio
                </Button>
              ) : null}
            </EmptyState>
          ) : (
            <div className="overflow-x-auto rounded-xl border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Generador</TableHead>
                    <TableHead>Título</TableHead>
                    <TableHead className="hidden sm:table-cell">Frecuencia</TableHead>
                    <TableHead>Próximo</TableHead>
                    <TableHead className="hidden md:table-cell text-right">Anticipación</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {programacionesFiltradas.map((p) => {
                    const estado = estadoProgramacionGenerador(p);
                    const dias = diasDeFrecuencia(p.frecuencia, p.intervalo_dias);
                    return (
                      <TableRow key={p.id} className={!p.activo ? "opacity-60" : undefined}>
                        <TableCell>
                          <div className="leading-tight">
                            <Link
                              href={`/generadores/${p.generador_id}`}
                              className="font-medium hover:underline"
                            >
                              {p.generadores?.nombre ?? "?"}
                            </Link>
                            {p.generadores?.ubicacion ? (
                              <p className="text-xs text-muted-foreground">
                                {p.generadores.ubicacion}
                              </p>
                            ) : null}
                          </div>
                        </TableCell>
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
                            <EstadoRecordatorioGeneradorBadge estado={estado} />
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
                              onClick={() => abrirEdicionProg(p)}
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

          <p className="text-xs text-muted-foreground">
            {cargando
              ? null
              : `${programacionesFiltradas.length} recordatorio(s) mostrados de ${programaciones.length} en total`}
          </p>
        </TabsContent>
      </Tabs>

      {formMantAbierto ? (
        <MantenimientoGeneradorFormDialog
          key={`${edicionMant?.id ?? "nuevo"}-${generadorPreseleccionadoMant ?? "sin-filtro"}`}
          open={formMantAbierto}
          onOpenChange={setFormMantAbierto}
          mantenimiento={edicionMant}
          generadores={generadores}
          programaciones={programaciones}
          generadorPreseleccionado={generadorPreseleccionadoMant}
          onGuardado={() => cargar()}
        />
      ) : null}

      {formProgAbierto ? (
        <ProgramacionGeneradorFormDialog
          key={`${edicionProg?.id ?? "nueva"}-${generadorPreseleccionadoProg ?? "sin-filtro"}`}
          open={formProgAbierto}
          onOpenChange={setFormProgAbierto}
          programacion={edicionProg}
          generadores={generadores}
          generadorPreseleccionado={generadorPreseleccionadoProg}
          onGuardado={() => cargar()}
        />
      ) : null}

      <AdjuntosGeneradorDialog
        open={!!adjuntosMant}
        onOpenChange={(abierto) => {
          if (!abierto) setAdjuntosMant(null);
        }}
        entidad="generador_mantenimiento"
        entidadId={adjuntosMant?.id ?? ""}
        titulo={`Adjuntos · ${adjuntosMant ? formatearFecha(adjuntosMant.fecha) : ""}`}
      />

      <ConfirmDialog
        open={!!paraEliminarMant}
        onOpenChange={(abierto) => {
          if (!abierto) setParaEliminarMant(null);
        }}
        title={`¿Eliminar el mantenimiento del ${paraEliminarMant ? formatearFecha(paraEliminarMant.fecha) : ""}?`}
        description="Se eliminará el registro del historial. Los archivos adjuntos quedarán huérfanos."
        confirmLabel="Eliminar"
        destructive
        onConfirm={confirmarEliminarMant}
      />
    </div>
  );
}
