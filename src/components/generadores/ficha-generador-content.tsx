"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Banknote,
  BellRing,
  Camera,
  FileText,
  Fuel,
  Pencil,
  Wrench,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GeneradorFormDialog } from "@/components/generadores/generador-form-dialog";
import { GeneradorCombustibleTab } from "@/components/generadores/generador-combustible-tab";
import { GeneradorMantenimientoTab } from "@/components/generadores/generador-mantenimiento-tab";
import { GeneradorRecordatoriosTab } from "@/components/generadores/generador-recordatorios-tab";
import { GeneradorResumenTab } from "@/components/generadores/generador-resumen-tab";
import { GeneradorAdjuntos } from "@/components/generadores/generador-adjuntos";
import { formatearFecha } from "@/lib/formato";
import {
  ESTADOS_GENERADOR,
  type EstadoGenerador,
  type Generador,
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

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-sm text-muted-foreground">{etiqueta}</span>
      <span className="text-sm font-medium">{valor}</span>
    </div>
  );
}

export function FichaGeneradorContent({
  generador: generadorInicial,
}: {
  generador: Generador;
}) {
  const router = useRouter();
  const [generador, setGenerador] = useState(generadorInicial);
  const [formAbierto, setFormAbierto] = useState(false);

  const TABS = [
    { value: "general", label: "Información general", icon: FileText },
    { value: "resumen", label: "Resumen y costos", icon: Banknote },
    { value: "combustible", label: "Combustible", icon: Fuel },
    { value: "mantenimiento", label: "Mantenimiento", icon: Wrench },
    { value: "recordatorios", label: "Recordatorios", icon: BellRing },
    { value: "archivos", label: "Archivos", icon: Camera },
  ];

  function guardarEdicion(actualizado: Generador) {
    setGenerador(actualizado);
    setFormAbierto(false);
    toast.success("Ficha actualizada");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Zap className="size-5 shrink-0 text-primary" />
            <h1 className="font-heading text-xl font-semibold tracking-tight sm:text-2xl">
              {generador.nombre}
            </h1>
            <EstadoGeneradorBadge estado={generador.estado} />
            {!generador.activo ? (
              <Badge variant="outline" className="text-xs text-muted-foreground">
                Dado de baja
              </Badge>
            ) : null}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {[generador.ubicacion, generador.marca, generador.modelo]
              .filter(Boolean)
              .join(" · ") || "Sin datos de ubicación o modelo"}
          </p>
        </div>
        <Button onClick={() => setFormAbierto(true)} className="shrink-0">
          <Pencil className="size-4" />
          Editar generador
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card size="sm" className="gap-0 py-3">
          <CardContent className="px-3">
            <p className="text-xs font-medium text-muted-foreground">Potencia</p>
            <p className="mt-1 font-heading text-xl font-semibold tabular-nums">
              {generador.potencia_kva != null
                ? `${Number(generador.potencia_kva).toLocaleString("es-AR")} kVA`
                : "—"}
            </p>
          </CardContent>
        </Card>
        <Card size="sm" className="gap-0 py-3">
          <CardContent className="px-3">
            <p className="text-xs font-medium text-muted-foreground">Combustible</p>
            <p className="mt-1 truncate font-heading text-xl font-semibold">
              {generador.tipo_combustible}
            </p>
          </CardContent>
        </Card>
        <Card size="sm" className="gap-0 py-3">
          <CardContent className="px-3">
            <p className="text-xs font-medium text-muted-foreground">Capacidad tanque</p>
            <p className="mt-1 font-heading text-xl font-semibold tabular-nums">
              {generador.capacidad_tanque_litros != null
                ? `${Number(generador.capacidad_tanque_litros).toLocaleString("es-AR")} L`
                : "—"}
            </p>
          </CardContent>
        </Card>
        <Card size="sm" className="gap-0 py-3">
          <CardContent className="px-3">
            <p className="text-xs font-medium text-muted-foreground">Fecha de alta</p>
            <p className="mt-1 font-heading text-xl font-semibold">
              {formatearFecha(generador.fecha_alta)}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent>
          <Tabs defaultValue="general">
            <TabsList className="h-auto w-full flex-wrap justify-start gap-1">
              {TABS.map((tab) => (
                <TabsTrigger
                  key={tab.value}
                  value={tab.value}
                  className="gap-1.5 text-xs sm:text-sm"
                >
                  <tab.icon className="hidden size-3.5 sm:inline" />
                  <span className="truncate">{tab.label}</span>
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="general" className="mt-4 space-y-6">
              <div>
                <p className="mb-3 text-sm font-semibold">Identificación</p>
                <div className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
                  <Dato etiqueta="Nombre" valor={generador.nombre} />
                  <Dato etiqueta="Ubicación" valor={generador.ubicacion ?? "—"} />
                  <Dato etiqueta="Marca" valor={generador.marca ?? "—"} />
                  <Dato etiqueta="Modelo" valor={generador.modelo ?? "—"} />
                  <Dato etiqueta="Número de serie" valor={generador.numero_serie ?? "—"} />
                  <Dato etiqueta="Estado" valor={ESTADOS_GENERADOR.find((e) => e.valor === generador.estado)?.etiqueta ?? generador.estado} />
                  <Dato
                    etiqueta="Potencia"
                    valor={
                      generador.potencia_kva != null
                        ? `${Number(generador.potencia_kva).toLocaleString("es-AR")} kVA`
                        : "—"
                    }
                  />
                  <Dato etiqueta="Tipo de combustible" valor={generador.tipo_combustible} />
                  <Dato
                    etiqueta="Capacidad del tanque"
                    valor={
                      generador.capacidad_tanque_litros != null
                        ? `${Number(generador.capacidad_tanque_litros).toLocaleString("es-AR")} L`
                        : "—"
                    }
                  />
                  <Dato etiqueta="Fecha de alta" valor={formatearFecha(generador.fecha_alta)} />
                </div>
              </div>
              <Separator />
              <div>
                <p className="mb-2 text-sm font-semibold">Observaciones</p>
                <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                  {generador.observaciones ?? "Sin observaciones."}
                </p>
              </div>
            </TabsContent>

            <TabsContent value="resumen" className="mt-4">
              <GeneradorResumenTab generador={generador} />
            </TabsContent>

            <TabsContent value="combustible" className="mt-4">
              <GeneradorCombustibleTab generador={generador} />
            </TabsContent>

            <TabsContent value="mantenimiento" className="mt-4">
              <GeneradorMantenimientoTab generador={generador} />
            </TabsContent>

            <TabsContent value="recordatorios" className="mt-4">
              <GeneradorRecordatoriosTab generador={generador} />
            </TabsContent>

            <TabsContent value="archivos" className="mt-4">
              <GeneradorAdjuntos
                entidad="generador"
                entidadId={generador.id}
                descripcion="Fotografías, manuales, fichas técnicas y documentación del generador. Máximo 10 MB por archivo."
              />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <GeneradorFormDialog
        open={formAbierto}
        onOpenChange={setFormAbierto}
        generador={generador}
        onGuardado={guardarEdicion}
      />
    </div>
  );
}
