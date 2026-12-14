"use client";

import { useState } from "react";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  generadorSchema,
  type GeneradorFormValues,
  type GeneradorInput,
} from "@/lib/validaciones/generador";
import { crearGenerador, actualizarGenerador } from "@/services/generadores";
import { hoyISO } from "@/lib/formato";
import { ESTADOS_GENERADOR, type Generador } from "@/types/database";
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

function valoresIniciales(generador?: Generador | null): GeneradorFormValues {
  return {
    nombre: generador?.nombre ?? "",
    ubicacion: generador?.ubicacion ?? "",
    marca: generador?.marca ?? "",
    modelo: generador?.modelo ?? "",
    numero_serie: generador?.numero_serie ?? "",
    potencia_kva:
      generador?.potencia_kva != null ? String(generador.potencia_kva) : "",
    tipo_combustible: generador?.tipo_combustible ?? "Diésel",
    capacidad_tanque_litros:
      generador?.capacidad_tanque_litros != null
        ? String(generador.capacidad_tanque_litros)
        : "",
    fecha_alta: generador?.fecha_alta ?? hoyISO(),
    estado: generador?.estado ?? "activo",
    observaciones: generador?.observaciones ?? "",
  };
}

interface GeneradorFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  generador?: Generador | null;
  onGuardado: (generador: Generador) => void;
}

export function GeneradorFormDialog({
  open,
  onOpenChange,
  generador,
  onGuardado,
}: GeneradorFormDialogProps) {
  const esEdicion = !!generador;
  const [guardando, setGuardando] = useState(false);

  const form = useForm<GeneradorFormValues, undefined, GeneradorInput>({
    resolver: zodResolver(generadorSchema),
    defaultValues: valoresIniciales(generador),
  });

  async function onSubmit(values: GeneradorInput) {
    setGuardando(true);
    try {
      const resultado = esEdicion
        ? await actualizarGenerador(generador.id, values)
        : await crearGenerador(values);
      toast.success(esEdicion ? "Generador actualizado" : "Generador registrado", {
        description: resultado.nombre,
      });
      form.reset(valoresIniciales(resultado));
      onGuardado(resultado);
      onOpenChange(false);
    } catch (error) {
      toast.error("No se pudo guardar el generador", {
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
        if (!nuevoEstado) form.reset(valoresIniciales(generador));
        onOpenChange(nuevoEstado);
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {esEdicion ? "Editar generador" : "Nuevo generador"}
          </DialogTitle>
          <DialogDescription>
            Datos técnicos e identificación del generador. Los campos con (*)
            son obligatorios.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit((v) => onSubmit(v))} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="nombre"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nombre *</FormLabel>
                    <FormControl>
                      <Input placeholder="Ej.: Generador Planta" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="ubicacion"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Ubicación</FormLabel>
                    <FormControl>
                      <Input placeholder="Ej.: Planta" {...field} value={field.value ?? ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="marca"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Marca</FormLabel>
                    <FormControl>
                      <Input placeholder="Ej.: Cummins" {...field} value={field.value ?? ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="modelo"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Modelo</FormLabel>
                    <FormControl>
                      <Input placeholder="Ej.: C150D5" {...field} value={field.value ?? ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="numero_serie"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Número de serie</FormLabel>
                    <FormControl>
                      <Input placeholder="Opcional" {...field} value={field.value ?? ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="potencia_kva"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Potencia (kVA)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        inputMode="decimal"
                        step="0.01"
                        placeholder="Ej.: 150"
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
                name="tipo_combustible"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tipo de combustible *</FormLabel>
                    <FormControl>
                      <Input placeholder="Diésel" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="capacidad_tanque_litros"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Capacidad del tanque (L)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        inputMode="decimal"
                        step="0.01"
                        placeholder="Ej.: 200"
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
                name="fecha_alta"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Fecha de alta *</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="estado"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Estado *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {ESTADOS_GENERADOR.map((estado) => (
                          <SelectItem key={estado.valor} value={estado.valor}>
                            {estado.etiqueta}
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
              name="observaciones"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Observaciones</FormLabel>
                  <FormControl>
                    <Textarea
                      rows={2}
                      placeholder="Observaciones adicionales (opcional)"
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
                  form.reset(valoresIniciales(generador));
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
                    : "Registrar generador"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
