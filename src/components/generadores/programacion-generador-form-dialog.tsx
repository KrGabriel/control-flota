"use client";

import { useState } from "react";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import {
  programacionGeneradorSchema,
  type ProgramacionGeneradorFormValues,
  type ProgramacionGeneradorInput,
} from "@/lib/validaciones/generador";
import {
  crearProgramacionGenerador,
  actualizarProgramacionGenerador,
} from "@/services/generadores-programaciones";
import {
  diasDeFrecuencia,
  proximaFechaDesde,
} from "@/lib/generadores";
import { hoyISO, sumarDias } from "@/lib/formato";
import {
  FRECUENCIAS_GENERADOR,
  type FrecuenciaMantenimiento,
  type Generador,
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

function valoresIniciales(
  programacion?: GeneradorProgramacion | null,
  generadorPreseleccionado?: string
): ProgramacionGeneradorFormValues {
  return {
    generador_id: programacion?.generador_id ?? generadorPreseleccionado ?? "",
    titulo: programacion?.titulo ?? "",
    frecuencia: programacion?.frecuencia ?? "anual",
    intervalo_dias:
      programacion?.intervalo_dias != null
        ? String(programacion.intervalo_dias)
        : "",
    fecha_ultimo_mantenimiento: programacion?.fecha_ultimo_mantenimiento ?? "",
    proxima_fecha: programacion?.proxima_fecha ?? sumarDias(hoyISO(), 30),
    anticipo_dias: String(programacion?.anticipo_dias ?? 15),
    observaciones: programacion?.observaciones ?? "",
  };
}

interface ProgramacionGeneradorFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  programacion?: GeneradorProgramacion | null;
  generadores: Generador[];
  generadorPreseleccionado?: string;
  onGuardado: (programacion: GeneradorProgramacion) => void;
}

export function ProgramacionGeneradorFormDialog({
  open,
  onOpenChange,
  programacion,
  generadores,
  generadorPreseleccionado,
  onGuardado,
}: ProgramacionGeneradorFormDialogProps) {
  const esEdicion = !!programacion;
  const [guardando, setGuardando] = useState(false);

  const form = useForm<
    ProgramacionGeneradorFormValues,
    undefined,
    ProgramacionGeneradorInput
  >({
    resolver: zodResolver(programacionGeneradorSchema),
    defaultValues: valoresIniciales(programacion, generadorPreseleccionado),
  });

  const frecuencia = useWatch({
    control: form.control,
    name: "frecuencia",
  });
  const intervaloDias = useWatch({
    control: form.control,
    name: "intervalo_dias",
  });

  function sugerirProxima(frecuenciaActual?: FrecuenciaMantenimiento) {
    const frec =
      frecuenciaActual ?? (form.getValues("frecuencia") as FrecuenciaMantenimiento);
    const fechaUltimo = form.getValues("fecha_ultimo_mantenimiento");
    if (!fechaUltimo) return;
    const intervaloTexto = form.getValues("intervalo_dias");
    const intervalo = intervaloTexto ? Number(intervaloTexto) : null;
    if (frec === "personalizada" && !intervalo) return;
    const sugerida = proximaFechaDesde(fechaUltimo, frec, intervalo);
    if (sugerida) form.setValue("proxima_fecha", sugerida);
  }

  async function onSubmit(values: ProgramacionGeneradorInput) {
    setGuardando(true);
    try {
      const resultado = esEdicion
        ? await actualizarProgramacionGenerador(programacion.id, values)
        : await crearProgramacionGenerador(values);
      toast.success(
        esEdicion ? "Recordatorio actualizado" : "Recordatorio creado",
        { description: `${resultado.generadores?.nombre ?? "Generador"} · ${resultado.titulo}` }
      );
      form.reset(valoresIniciales(resultado, generadorPreseleccionado));
      onGuardado(resultado);
      onOpenChange(false);
    } catch (error) {
      toast.error("No se pudo guardar el recordatorio", {
        description: error instanceof Error ? error.message : "Error desconocido.",
      });
    } finally {
      setGuardando(false);
    }
  }

  const dias = diasDeFrecuencia(
    frecuencia as FrecuenciaMantenimiento,
    intervaloDias ? Number(intervaloDias) : null
  );

  return (
    <Dialog
      open={open}
      onOpenChange={(nuevoEstado) => {
        if (!nuevoEstado) {
          form.reset(valoresIniciales(programacion, generadorPreseleccionado));
        }
        onOpenChange(nuevoEstado);
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {esEdicion ? "Editar recordatorio" : "Nuevo recordatorio de mantenimiento"}
          </DialogTitle>
          <DialogDescription>
            Los recordatorios se controlan por fecha. Se avisa según los días de
            anticipación indicados.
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
                    <Select onValueChange={field.onChange} value={field.value}>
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
                name="titulo"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Título *</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Ej.: Service anual"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="frecuencia"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Frecuencia *</FormLabel>
                    <Select
                      onValueChange={(valor) => {
                        field.onChange(valor);
                        sugerirProxima(valor as FrecuenciaMantenimiento);
                      }}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {FRECUENCIAS_GENERADOR.map((f) => (
                          <SelectItem key={f.valor} value={f.valor}>
                            {f.etiqueta}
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
                name="intervalo_dias"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Intervalo en días{" "}
                      {frecuencia === "personalizada" ? "*" : "(opcional)"}
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        inputMode="numeric"
                        placeholder={
                          dias ? `Sugerido: ${dias}` : "Ej.: 120"
                        }
                        disabled={frecuencia !== "personalizada"}
                        {...field}
                        onChange={(e) => {
                          field.onChange(e);
                          sugerirProxima();
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="fecha_ultimo_mantenimiento"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Último mantenimiento</FormLabel>
                    <FormControl>
                      <Input
                        type="date"
                        {...field}
                        value={field.value ?? ""}
                        onChange={(e) => {
                          field.onChange(e);
                          sugerirProxima();
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="proxima_fecha"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Próximo mantenimiento *</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="anticipo_dias"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Avisar con anticipación (días) *</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        inputMode="numeric"
                        placeholder="Ej.: 15"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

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
                  form.reset(valoresIniciales(programacion, generadorPreseleccionado));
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
                    : "Crear recordatorio"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
