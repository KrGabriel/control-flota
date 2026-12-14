"use client";

import { useMemo, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import {
  mantenimientoGeneradorSchema,
  type MantenimientoGeneradorFormValues,
  type MantenimientoGeneradorInput,
} from "@/lib/validaciones/generador";
import {
  crearMantenimientoGenerador,
  actualizarMantenimientoGenerador,
} from "@/services/generadores-mantenimientos";
import { formatearMoneda, hoyISO } from "@/lib/formato";
import {
  TIPOS_MANTENIMIENTO_GENERADOR,
  type Generador,
  type GeneradorMantenimiento,
  type GeneradorProgramacion,
} from "@/types/database";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

const SIN_PROGRAMACION = "__sin_programacion__";

function valoresIniciales(
  mantenimiento?: GeneradorMantenimiento | null,
  generadorPreseleccionado?: string
): MantenimientoGeneradorFormValues {
  return {
    generador_id: mantenimiento?.generador_id ?? generadorPreseleccionado ?? "",
    programacion_id: mantenimiento?.programacion_id ?? "",
    tipo: mantenimiento?.tipo ?? "preventivo",
    fecha: mantenimiento?.fecha ?? hoyISO(),
    descripcion: mantenimiento?.descripcion ?? "",
    diagnostico: mantenimiento?.diagnostico ?? "",
    reparacion: mantenimiento?.reparacion ?? "",
    repuestos: mantenimiento?.repuestos ?? "",
    costo_materiales:
      mantenimiento?.costo_materiales != null
        ? String(mantenimiento.costo_materiales)
        : "0",
    costo_mano_obra:
      mantenimiento?.costo_mano_obra != null
        ? String(mantenimiento.costo_mano_obra)
        : "0",
    responsable: mantenimiento?.responsable ?? "",
    observaciones: mantenimiento?.observaciones ?? "",
  };
}

interface MantenimientoGeneradorFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mantenimiento?: GeneradorMantenimiento | null;
  generadores: Generador[];
  programaciones: GeneradorProgramacion[];
  generadorPreseleccionado?: string;
  onGuardado: (mantenimiento: GeneradorMantenimiento) => void;
}

export function MantenimientoGeneradorFormDialog({
  open,
  onOpenChange,
  mantenimiento,
  generadores,
  programaciones,
  generadorPreseleccionado,
  onGuardado,
}: MantenimientoGeneradorFormDialogProps) {
  const esEdicion = !!mantenimiento;
  const [guardando, setGuardando] = useState(false);

  const form = useForm<
    MantenimientoGeneradorFormValues,
    undefined,
    MantenimientoGeneradorInput
  >({
    resolver: zodResolver(mantenimientoGeneradorSchema),
    defaultValues: valoresIniciales(mantenimiento, generadorPreseleccionado),
  });

  const generadorSeleccionado = useWatch({
    control: form.control,
    name: "generador_id",
  });
  const programacionesFiltradas = useMemo(
    () =>
      programaciones.filter(
        (p) => p.generador_id === generadorSeleccionado && p.activo
      ),
    [programaciones, generadorSeleccionado]
  );

  function totalCalculado(): string {
    const materiales = Number(
      String(form.getValues("costo_materiales") ?? "0").replace(",", ".")
    );
    const manoObra = Number(
      String(form.getValues("costo_mano_obra") ?? "0").replace(",", ".")
    );
    const total = (Number.isFinite(materiales) ? materiales : 0) +
      (Number.isFinite(manoObra) ? manoObra : 0);
    return total > 0 ? formatearMoneda(total) : "";
  }

  async function onSubmit(values: MantenimientoGeneradorInput) {
    setGuardando(true);
    try {
      const resultado = esEdicion
        ? await actualizarMantenimientoGenerador(mantenimiento.id, values)
        : await crearMantenimientoGenerador(values);
      toast.success(
        esEdicion ? "Mantenimiento actualizado" : "Mantenimiento registrado",
        {
          description: `${resultado.generadores?.nombre ?? "Generador"} · ${resultado.descripcion.slice(0, 60)}`,
        }
      );
      form.reset(valoresIniciales(resultado, generadorPreseleccionado));
      onGuardado(resultado);
      onOpenChange(false);
    } catch (error) {
      toast.error("No se pudo guardar el mantenimiento", {
        description: error instanceof Error ? error.message : "Error desconocido.",
      });
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nuevoEstado) => {
        if (!nuevoEstado) {
          form.reset(valoresIniciales(mantenimiento, generadorPreseleccionado));
        }
        onOpenChange(nuevoEstado);
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {esEdicion ? "Editar mantenimiento" : "Nuevo mantenimiento"}
          </DialogTitle>
          <DialogDescription>
            Si asociás un recordatorio, al guardar se recalcula automáticamente la
            próxima fecha y se resuelven sus alertas.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit((v) => onSubmit(v))} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="generador_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Generador *</FormLabel>
                    <Select
                      onValueChange={(valor) => {
                        field.onChange(valor);
                        form.setValue("programacion_id", "");
                      }}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Seleccionar generador..." />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {generadores.map((g) => (
                          <SelectItem key={g.id} value={g.id}>
                            {g.nombre}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="tipo"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tipo *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {TIPOS_MANTENIMIENTO_GENERADOR.map((tipo) => (
                          <SelectItem key={tipo.valor} value={tipo.valor}>
                            {tipo.etiqueta}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="fecha"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Fecha *</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="programacion_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Recordatorio asociado</FormLabel>
                    <Select
                      onValueChange={(valor) =>
                        field.onChange(valor === SIN_PROGRAMACION ? "" : valor)
                      }
                      value={field.value || SIN_PROGRAMACION}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Sin asociar" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value={SIN_PROGRAMACION}>Sin asociar</SelectItem>
                        {programacionesFiltradas.map((p) => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.titulo}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="descripcion"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Descripción del trabajo *</FormLabel>
                  <FormControl>
                    <Textarea
                      rows={2}
                      placeholder="Ej.: cambio de aceite, filtros y revisión general"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField
                control={form.control}
                name="diagnostico"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Diagnóstico</FormLabel>
                    <FormControl>
                      <Textarea
                        rows={2}
                        placeholder="Opcional"
                        {...field}
                        value={field.value ?? ""}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="reparacion"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Reparación realizada</FormLabel>
                    <FormControl>
                      <Textarea
                        rows={2}
                        placeholder="Opcional"
                        {...field}
                        value={field.value ?? ""}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="repuestos"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Repuestos utilizados</FormLabel>
                    <FormControl>
                      <Textarea
                        rows={2}
                        placeholder="Opcional"
                        {...field}
                        value={field.value ?? ""}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <Separator />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField
                control={form.control}
                name="costo_materiales"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Costo materiales (ARS)</FormLabel>
                    <FormControl>
                      <Input
                        inputMode="decimal"
                        placeholder="0,00"
                        {...field}
                        onChange={(e) => {
                          field.onChange(e);
                          totalCalculado();
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="costo_mano_obra"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Costo mano de obra (ARS)</FormLabel>
                    <FormControl>
                      <Input
                        inputMode="decimal"
                        placeholder="0,00"
                        {...field}
                        onChange={(e) => {
                          field.onChange(e);
                          totalCalculado();
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="responsable"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Responsable</FormLabel>
                    <FormControl>
                      <Input placeholder="Opcional" {...field} value={field.value ?? ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {totalCalculado() ? (
              <p className="text-sm">
                <span className="text-muted-foreground">Costo total: </span>
                <span className="font-heading font-semibold tabular-nums">
                  {totalCalculado()}
                </span>
              </p>
            ) : null}

            <FormField
              control={form.control}
              name="observaciones"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Observaciones</FormLabel>
                  <FormControl>
                    <Textarea
                      rows={2}
                      placeholder="Opcional"
                      {...field}
                      value={field.value ?? ""}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={guardando}
                onClick={() => {
                  form.reset(valoresIniciales(mantenimiento, generadorPreseleccionado));
                  onOpenChange(false);
                }}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={guardando}>
                {guardando ? <LoaderCircle className="size-4 animate-spin" /> : null}
                {guardando
                  ? "Guardando..."
                  : esEdicion
                    ? "Guardar cambios"
                    : "Registrar mantenimiento"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
