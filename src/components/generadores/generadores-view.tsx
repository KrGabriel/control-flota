"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Banknote,
  BellRing,
  CalendarClock,
  CirclePlus,
  Eye,
  Fuel,
  Gauge,
  Pencil,
  Power,
  Search,
  Wrench,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/shared/empty-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { StatCard } from "@/components/shared/stat-card";
import { GeneradorFormDialog } from "@/components/generadores/generador-form-dialog";
import {
  GraficoCostosPorGenerador,
  GraficoDistribucionCostos,
  GraficoGastosMensualGeneradores,
  type DatoDistribucion,
} from "@/components/generadores/generadores-charts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  desactivarGenerador,
  listarGeneradores,
  reactivarGenerador,
  obtenerGenerador,
} from "@/services/generadores";
import { listarCargasGenerador } from "@/services/generadores-combustible";
import { listarMantenimientosGenerador } from "@/services/generadores-mantenimientos";
import { listarProgramacionesGenerador } from "@/services/generadores-programaciones";
import {
  calcularCostos,
  costosPorGenerador,
  estadoProgramacionGenerador,
  serieMensual,
} from "@/lib/generadores";
import { formatearMoneda, hoyISO } from "@/lib/formato";
import {
  ESTADOS_GENERADOR,
  type EstadoGenerador,
  type Generador,
  type GeneradorCarga,
  type GeneradorMantenimiento,
  type GeneradorProgramacion,
} from "@/types/database";

const CLASES_ESTADO: Record<EstadoGenerador, string> = {
  activo:
    "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-900",
  en_mantenimiento:
    "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-900",
  fuera_de_servicio:
    "bg-red-50 text-red-700 border-red-200 dark:bg-red-950 dark:text-red-300 dark:border-red-900",
};

function EstadoGeneradorBadge({ estado }: { estado: EstadoGenerador }) {
  return (
    <Badge variant="outline" className={CLASES_ESTADO[estado]}>
      {ESTADOS_GENERADOR.find((e) => e.valor === estado)?.etiqueta ?? estado}
    </Badge>
  );
}

export function GeneradoresView() {
  const router = useRouter();
  const [generadores, setGeneradores] = useState<Generador[]>([]);
  const [cargas, setCargas] = useState<GeneradorCarga[]>([]);
  const [mantenimientos, setMantenimientos] = useState<GeneradorMantenimiento[]>([]);
  const [programaciones, setProgramaciones] = useState<GeneradorProgramacion[]>([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);

  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("todos");
  const [formAbierto, setFormAbierto] = useState(false);
  const [editando, setEditando] = useState<Generador | null>(null);
  const [generadorAccion, setGeneradorAccion] = useState<Generador | null>(null);

  const [desde, setDesde] = useState(`${hoyISO().slice(0, 4)}-01-01`);
  const [hasta, setHasta] = useState(hoyISO());
  const [filtroGenerador, setFiltroGenerador] = useState("todos");

  async function cargar() {
    setErrorCarga(null);
    try {
      const [listaGeneradores, listaCargas, listaMant, listaProg] = await Promise.all([
        listarGeneradores(),
        listarCargasGenerador(),
        listarMantenimientosGenerador(),
        listarProgramacionesGenerador(),
      ]);
      setGeneradores(listaGeneradores);
      setCargas(listaCargas);
      setMantenimientos(listaMant);
      setProgramaciones(listaProg);
    } catch (error) {
      setErrorCarga(error instanceof Error ? error.message : "Error desconocido");
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    let activo = true;
    Promise.all([
      listarGeneradores(),
      listarCargasGenerador(),
      listarMantenimientosGenerador(),
      listarProgramacionesGenerador(),
    ])
      .then(([listaGeneradores, listaCargas, listaMant, listaProg]) => {
        if (!activo) return;
        setGeneradores(listaGeneradores);
        setCargas(listaCargas);
        setMantenimientos(listaMant);
        setProgramaciones(listaProg);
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

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return generadores.filter((g) => {
      if (filtroEstado === "inactivos" && g.activo) return false;
      if (filtroEstado === "activos" && !g.activo) return false;
      if (
        filtroEstado !== "todos" &&
        filtroEstado !== "activos" &&
        filtroEstado !== "inactivos" &&
        g.estado !== filtroEstado
      ) {
        return false;
      }
      if (!q) return true;
      const campos = [
        g.nombre,
        g.ubicacion ?? "",
        g.marca ?? "",
        g.modelo ?? "",
        g.numero_serie ?? "",
      ];
      return campos.some((c) => c.toLowerCase().includes(q));
    });
  }, [generadores, busqueda, filtroEstado]);

  const cargasPeriodo = useMemo(
    () =>
      cargas.filter((c) => {
        if (c.fecha < desde || c.fecha > hasta) return false;
        if (filtroGenerador !== "todos" && c.generador_id !== filtroGenerador) return false;
        return true;
      }),
    [cargas, desde, hasta, filtroGenerador]
  );
  const mantenimientosPeriodo = useMemo(
    () =>
      mantenimientos.filter((m) => {
        if (m.fecha < desde || m.fecha > hasta) return false;
        if (filtroGenerador !== "todos" && m.generador_id !== filtroGenerador) return false;
        return true;
      }),
    [mantenimientos, desde, hasta, filtroGenerador]
  );

  const costosPeriodo = useMemo(
    () => calcularCostos(cargasPeriodo, mantenimientosPeriodo),
    [cargasPeriodo, mantenimientosPeriodo]
  );
  const litrosPeriodo = useMemo(
    () => cargasPeriodo.reduce((s, c) => s + Number(c.litros), 0),
    [cargasPeriodo]
  );

  const cargasPorGeneradorFiltro = useMemo(
    () =>
      filtroGenerador === "todos"
        ? cargas
        : cargas.filter((c) => c.generador_id === filtroGenerador),
    [cargas, filtroGenerador]
  );
  const mantenimientosPorGeneradorFiltro = useMemo(
    () =>
      filtroGenerador === "todos"
        ? mantenimientos
        : mantenimientos.filter((m) => m.generador_id === filtroGenerador),
    [mantenimientos, filtroGenerador]
  );

  const serie = useMemo(
    () => serieMensual(cargasPorGeneradorFiltro, mantenimientosPorGeneradorFiltro),
    [cargasPorGeneradorFiltro, mantenimientosPorGeneradorFiltro]
  );
  const comparativa = useMemo(
    () => costosPorGenerador(cargasPeriodo, mantenimientosPeriodo),
    [cargasPeriodo, mantenimientosPeriodo]
  );
  const distribucion: DatoDistribucion[] = [
    { nombre: "Combustible", valor: costosPeriodo.combustible },
    { nombre: "Preventivo", valor: costosPeriodo.preventivo },
    { nombre: "Correctivo", valor: costosPeriodo.correctivo },
    { nombre: "Otros", valor: costosPeriodo.otros },
  ];

  const costosPorId = useMemo(() => {
    const mapa = new Map<string, number>();
    for (const c of cargas) {
      mapa.set(c.generador_id, (mapa.get(c.generador_id) ?? 0) + Number(c.costo_total));
    }
    for (const m of mantenimientos) {
      mapa.set(m.generador_id, (mapa.get(m.generador_id) ?? 0) + Number(m.costo_total));
    }
    return mapa;
  }, [cargas, mantenimientos]);

  const resumenRecordatorios = useMemo(() => {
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

  const activos = generadores.filter((g) => g.activo);
  const estadoConteo = {
    activo: activos.filter((g) => g.estado === "activo").length,
    enMantenimiento: activos.filter((g) => g.estado === "en_mantenimiento").length,
    fueraServicio: activos.filter((g) => g.estado === "fuera_de_servicio").length,
  };

  async function confirmarAccion() {
    if (!generadorAccion) return;
    try {
      if (generadorAccion.activo) {
        await desactivarGenerador(generadorAccion.id);
        toast.success("Generador dado de baja", {
          description: `${generadorAccion.nombre}. El historial se conserva intacto.`,
        });
      } else {
        await reactivarGenerador(generadorAccion.id);
        toast.success("Generador reactivado", {
          description: generadorAccion.nombre,
        });
      }
      setGeneradorAccion(null);
      await cargar();
    } catch (error) {
      toast.error("No se pudo actualizar el generador", {
        description: error instanceof Error ? error.message : "Error desconocido.",
      });
    }
  }

  async function abrirEdicion(g: Generador) {
    try {
      const completo = await obtenerGenerador(g.id);
      setEditando(completo ?? g);
      setFormAbierto(true);
    } catch {
      setEditando(g);
      setFormAbierto(true);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {cargando ? null : errorCarga ? (
        <EmptyState
          icon={Zap}
          title="Error al cargar los generadores"
          description={errorCarga}
        >
          <Button variant="outline" size="sm" onClick={cargar} className="mt-2">
            Reintentar
          </Button>
        </EmptyState>
      ) : (
        <>
          <section aria-label="Estado de los generadores" className="space-y-3">
            <h2 className="text-sm font-semibold text-muted-foreground">
              Estado de los generadores
            </h2>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <StatCard title="Total" value={activos.length} icon={Zap} />
              <StatCard
                title="Activos"
                value={estadoConteo.activo}
                icon={Gauge}
                tone="success"
              />
              <StatCard
                title="En mantenimiento"
                value={estadoConteo.enMantenimiento}
                icon={Wrench}
                tone="warning"
              />
              <StatCard
                title="Fuera de servicio"
                value={estadoConteo.fueraServicio}
                icon={Power}
                tone="destructive"
              />
            </div>
          </section>

          <section aria-label="Control económico" className="space-y-3">
            <h2 className="text-sm font-semibold text-muted-foreground">
              Control económico
            </h2>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="space-y-1.5">
                <Label htmlFor="economia-desde">Desde</Label>
                <Input
                  id="economia-desde"
                  type="date"
                  value={desde}
                  onChange={(e) => setDesde(e.target.value)}
                  className="w-full sm:w-40"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="economia-hasta">Hasta</Label>
                <Input
                  id="economia-hasta"
                  type="date"
                  value={hasta}
                  onChange={(e) => setHasta(e.target.value)}
                  className="w-full sm:w-40"
                />
              </div>
              <div className="space-y-1.5 sm:w-56">
                <Label htmlFor="economia-generador">Generador</Label>
                <Select value={filtroGenerador} onValueChange={setFiltroGenerador}>
                  <SelectTrigger id="economia-generador" className="w-full">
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
            </div>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <StatCard
                title="Costo total del período"
                value={formatearMoneda(costosPeriodo.total)}
                icon={Banknote}
              />
              <StatCard
                title="Combustible"
                value={formatearMoneda(costosPeriodo.combustible)}
                icon={Fuel}
                hint={`${litrosPeriodo.toLocaleString("es-AR", { maximumFractionDigits: 2 })} L`}
              />
              <StatCard
                title="Mantenimiento"
                value={formatearMoneda(costosPeriodo.mantenimiento)}
                icon={Wrench}
                hint={`${mantenimientosPeriodo.length} registro(s)`}
              />
              <StatCard
                title="Repuestos / mano de obra"
                value={`${formatearMoneda(costosPeriodo.materiales)} / ${formatearMoneda(costosPeriodo.manoObra)}`}
                icon={Banknote}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Gastos mensuales</CardTitle>
                  <CardDescription>
                    Combustible y mantenimiento (últimos 12 meses)
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {serie.some((p) => p.combustible + p.mantenimiento > 0) ? (
                    <GraficoGastosMensualGeneradores datos={serie} />
                  ) : (
                    <EmptyState
                      icon={Gauge}
                      title="Sin datos para graficar"
                      description="El gráfico se activará cuando existan registros."
                      className="py-8"
                    />
                  )}
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Comparación entre generadores</CardTitle>
                  <CardDescription>Costos del período seleccionado</CardDescription>
                </CardHeader>
                <CardContent>
                  {comparativa.length > 0 ? (
                    <GraficoCostosPorGenerador datos={comparativa} />
                  ) : (
                    <EmptyState
                      icon={Gauge}
                      title="Sin datos para graficar"
                      description="El gráfico se activará cuando existan registros."
                      className="py-8"
                    />
                  )}
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Distribución de costos</CardTitle>
                  <CardDescription>
                    Combustible, preventivo, correctivo y otros
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {distribucion.some((d) => d.valor > 0) ? (
                    <GraficoDistribucionCostos datos={distribucion} />
                  ) : (
                    <EmptyState
                      icon={Gauge}
                      title="Sin datos para graficar"
                      description="El gráfico se activará cuando existan registros."
                      className="py-8"
                    />
                  )}
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Recordatorios</CardTitle>
                  <CardDescription>Mantenimientos programados por fecha</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-3 gap-3">
                    <StatCard
                      title="Activos"
                      value={resumenRecordatorios.activas}
                      icon={CalendarClock}
                    />
                    <StatCard
                      title="Próximos"
                      value={resumenRecordatorios.proximos}
                      icon={BellRing}
                      tone="warning"
                    />
                    <StatCard
                      title="Vencidos"
                      value={resumenRecordatorios.vencidos}
                      icon={BellRing}
                      tone="destructive"
                    />
                  </div>
                </CardContent>
              </Card>
            </div>
          </section>

          <section aria-label="Listado de generadores" className="space-y-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1 space-y-1.5">
                <Label htmlFor="buscar-generador" className="sr-only">
                  Buscar
                </Label>
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="buscar-generador"
                    placeholder="Buscar por nombre, ubicación, marca, modelo o serie..."
                    className="pl-8"
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1.5 sm:w-52">
                <Label className="sr-only" htmlFor="filtro-estado-generador">
                  Estado
                </Label>
                <Select value={filtroEstado} onValueChange={setFiltroEstado}>
                  <SelectTrigger id="filtro-estado-generador" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos</SelectItem>
                    <SelectItem value="activos">Activos</SelectItem>
                    <SelectItem value="inactivos">Dados de baja</SelectItem>
                    {ESTADOS_GENERADOR.map((estado) => (
                      <SelectItem key={estado.valor} value={estado.valor}>
                        {estado.etiqueta}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                onClick={() => {
                  setEditando(null);
                  setFormAbierto(true);
                }}
                className="shrink-0"
              >
                <CirclePlus className="size-4" />
                Nuevo generador
              </Button>
            </div>

            {filtrados.length === 0 ? (
              <EmptyState
                icon={Zap}
                title={
                  generadores.length === 0
                    ? "No hay generadores cargados"
                    : "No se encontraron generadores"
                }
                description={
                  generadores.length === 0
                    ? "Registrá el primer generador para comenzar."
                    : "Probá con otros términos de búsqueda o cambiá el filtro."
                }
              >
                {generadores.length === 0 ? (
                  <Button
                    size="sm"
                    onClick={() => {
                      setEditando(null);
                      setFormAbierto(true);
                    }}
                    className="mt-2"
                  >
                    <CirclePlus className="size-4" />
                    Nuevo generador
                  </Button>
                ) : null}
              </EmptyState>
            ) : (
              <div className="overflow-x-auto rounded-xl border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Generador</TableHead>
                      <TableHead className="hidden sm:table-cell">Marca / Modelo</TableHead>
                      <TableHead className="hidden lg:table-cell">Serie</TableHead>
                      <TableHead className="hidden md:table-cell text-right">Potencia</TableHead>
                      <TableHead className="hidden sm:table-cell text-right">Costo acumulado</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtrados.map((g) => (
                      <TableRow key={g.id} className={!g.activo ? "opacity-60" : undefined}>
                        <TableCell>
                          <Link
                            href={`/generadores/${g.id}`}
                            className="font-medium hover:underline"
                          >
                            {g.nombre}
                          </Link>
                          <p className="text-xs text-muted-foreground">
                            {g.ubicacion ?? "—"}
                          </p>
                        </TableCell>
                        <TableCell className="hidden sm:table-cell">
                          {[g.marca, g.modelo].filter(Boolean).join(" ") || "—"}
                        </TableCell>
                        <TableCell className="hidden lg:table-cell">
                          {g.numero_serie ?? "—"}
                        </TableCell>
                        <TableCell className="hidden text-right tabular-nums md:table-cell">
                          {g.potencia_kva != null
                            ? `${Number(g.potencia_kva).toLocaleString("es-AR")} kVA`
                            : "—"}
                        </TableCell>
                        <TableCell className="hidden text-right font-medium tabular-nums sm:table-cell">
                          {formatearMoneda(costosPorId.get(g.id) ?? 0)}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col items-start gap-1">
                            <EstadoGeneradorBadge estado={g.estado} />
                            {!g.activo ? (
                              <Badge
                                variant="outline"
                                className="text-xs text-muted-foreground"
                              >
                                Baja
                              </Badge>
                            ) : null}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Ver ficha de ${g.nombre}`}
                              onClick={() => router.push(`/generadores/${g.id}`)}
                            >
                              <Eye className="size-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Editar ${g.nombre}`}
                              onClick={() => abrirEdicion(g)}
                            >
                              <Pencil className="size-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={g.activo ? "Dar de baja" : "Reactivar"}
                              onClick={() => setGeneradorAccion(g)}
                            >
                              <Power className="size-3.5" />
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
                : `${filtrados.length} de ${generadores.length} generador(es) · ${activos.length} activo(s)`}
            </p>
          </section>
        </>
      )}

      <GeneradorFormDialog
        open={formAbierto}
        onOpenChange={setFormAbierto}
        generador={editando}
        onGuardado={() => cargar()}
      />

      <ConfirmDialog
        open={!!generadorAccion}
        onOpenChange={(abierto) => {
          if (!abierto) setGeneradorAccion(null);
        }}
        title={
          generadorAccion?.activo
            ? `¿Dar de baja ${generadorAccion?.nombre}?`
            : `¿Reactivar ${generadorAccion?.nombre}?`
        }
        description={
          generadorAccion?.activo
            ? "El generador quedará inactivo y fuera de servicio. No se elimina ningún registro: se conserva todo el historial."
            : "El generador volverá a estar activo."
        }
        confirmLabel={generadorAccion?.activo ? "Dar de baja" : "Reactivar"}
        destructive={generadorAccion?.activo}
        onConfirm={confirmarAccion}
      />
    </div>
  );
}
