"use client";

import { useEffect, useMemo, useState } from "react";
import { Banknote, Fuel, Gauge, Wrench } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { StatCard } from "@/components/shared/stat-card";
import {
  GraficoDistribucionCostos,
  GraficoGastosMensualGeneradores,
  type DatoDistribucion,
} from "@/components/generadores/generadores-charts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { listarCargasPorGenerador } from "@/services/generadores-combustible";
import { listarMantenimientosPorGenerador } from "@/services/generadores-mantenimientos";
import { listarProgramacionesPorGenerador } from "@/services/generadores-programaciones";
import {
  calcularCostos,
  estadoProgramacionGenerador,
  serieMensual,
} from "@/lib/generadores";
import { formatearFecha, formatearMoneda } from "@/lib/formato";
import type {
  Generador,
  GeneradorCarga,
  GeneradorMantenimiento,
  GeneradorProgramacion,
} from "@/types/database";

export function GeneradorResumenTab({ generador }: { generador: Generador }) {
  const [cargas, setCargas] = useState<GeneradorCarga[]>([]);
  const [mantenimientos, setMantenimientos] = useState<GeneradorMantenimiento[]>([]);
  const [programaciones, setProgramaciones] = useState<GeneradorProgramacion[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let activo = true;
    Promise.all([
      listarCargasPorGenerador(generador.id),
      listarMantenimientosPorGenerador(generador.id),
      listarProgramacionesPorGenerador(generador.id),
    ])
      .then(([listaCargas, listaMant, listaProg]) => {
        if (!activo) return;
        setCargas(listaCargas);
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

  const costos = useMemo(
    () => calcularCostos(cargas, mantenimientos),
    [cargas, mantenimientos]
  );
  const serie = useMemo(
    () => serieMensual(cargas, mantenimientos),
    [cargas, mantenimientos]
  );
  const distribucion: DatoDistribucion[] = [
    { nombre: "Combustible", valor: costos.combustible },
    { nombre: "Preventivo", valor: costos.preventivo },
    { nombre: "Correctivo", valor: costos.correctivo },
    { nombre: "Otros", valor: costos.otros },
  ];
  const litros = cargas.reduce((s, c) => s + Number(c.litros), 0);
  const proximo = programaciones
    .filter((p) => p.activo)
    .sort((a, b) => a.proxima_fecha.localeCompare(b.proxima_fecha))[0];

  if (cargando) {
    return <p className="text-sm text-muted-foreground">Cargando resumen...</p>;
  }
  if (error) {
    return <EmptyState icon={Gauge} title="Error al cargar el resumen" description={error} />;
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          title="Costo total acumulado"
          value={formatearMoneda(costos.total)}
          icon={Banknote}
        />
        <StatCard
          title="Combustible"
          value={formatearMoneda(costos.combustible)}
          icon={Fuel}
          hint={`${litros.toLocaleString("es-AR", { maximumFractionDigits: 2 })} L`}
        />
        <StatCard
          title="Mantenimiento"
          value={formatearMoneda(costos.mantenimiento)}
          icon={Wrench}
          hint={`${mantenimientos.length} registro(s)`}
        />
        <StatCard
          title="Próximo recordatorio"
          value={proximo ? formatearFecha(proximo.proxima_fecha) : "—"}
          icon={Gauge}
          hint={proximo ? proximo.titulo : "Sin recordatorios activos"}
          tone={
            proximo && estadoProgramacionGenerador(proximo) === "vencido"
              ? "destructive"
              : "default"
          }
        />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard title="Preventivo" value={formatearMoneda(costos.preventivo)} icon={Wrench} tone="success" />
        <StatCard title="Correctivo" value={formatearMoneda(costos.correctivo)} icon={Wrench} tone="warning" />
        <StatCard title="Repuestos" value={formatearMoneda(costos.materiales)} icon={Banknote} />
        <StatCard title="Mano de obra" value={formatearMoneda(costos.manoObra)} icon={Banknote} />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Evolución mensual</CardTitle>
            <CardDescription>Combustible y mantenimiento (últimos 12 meses)</CardDescription>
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
            <CardTitle>Distribución de costos</CardTitle>
            <CardDescription>Combustible, preventivo, correctivo y otros</CardDescription>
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
      </div>
    </div>
  );
}
