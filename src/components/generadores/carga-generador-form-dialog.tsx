"use client";

import { useState } from "react";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  cargaGeneradorSchema,
  type CargaGeneradorFormValues,
  type CargaGeneradorInput,
} from "@/lib/validaciones/generador";
import {
  crearCargaGenerador,
  actualizarCargaGenerador,
} from "@/services/generadores-combustible";
import { formatearFecha, formatearMoneda, hoyISO } from "@/lib/formato";
import type { Generador, GeneradorCarga } from "@/types/database";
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

function horaActual(): string {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "America/Argentina/Buenos_Aires",
  }).format(new Date());
}

function valoresIniciales(
  carga?: GeneradorCarga | null,
  generadorPreseleccionado?: string
): CargaGeneradorFormValues {
  return {
    generador_id: carga?.generador_id ?? generadorPreseleccionado ?? "",
    fecha: carga?.fecha ?? hoyISO(),
    hora: carga?.hora?.slice(0, 5) ?? horaActual(),
    litros: carga ? String(carga.litros) : "",
    precio_por_litro: carga ? String(carga.precio_por_litro) : "",
    proveedor: carga?.proveedor ?? "",
    responsable: carga?.responsable ?? "",
    observaciones: carga?.observaciones ?? "",
  };
}

interface CargaGeneradorFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  carga?: GeneradorCarga | null;
  generadores: Generador[];
  generadorPreseleccionado?: string;
  onGuardado: (carga: GeneradorCarga) => void;
}

export function CargaGeneradorFormDialog({
  open,
  onOpenChange,
  carga,
  generadores,
  generadorPreseleccionado,
  onGuardado,
}: CargaGeneradorFormDialogProps) {
  const esEdicion = !!carga;
  const [guardando, setGuardando] = useState(false);
  const [totalCalculado, setTotalCalculado] = useState<string>(
    carga ? String(Number(carga.costo_total)) : ""
  );

  const form = useForm<CargaGeneradorFormValues, undefined, CargaGeneradorInput>({
    resolver: zodResolver(cargaGeneradorSchema),
    defaultValues: valoresIniciales(carga, generadorPreseleccionado),
  });

  function actualizarTotal() {
    const litros = String(form.getValues("litros") ?? "").replace(",", ".");
    const precio = String(form.getValues("precio_por_litro") ?? "").replace(",", ".");
    const total = Number(litros) * Number(precio);
    setTotalCalculado(Number.isFinite(total) && total > 0 ? formatearMoneda(total) : "");
  }

  async function onSubmit(values: CargaGeneradorInput) {
    setGuardando(true);
    try {
      const resultado = esEdicion
        ? await actualizarCargaGenerador(carga.id, values)
        : await crearCargaGenerador(values);
      toast.success(esEdicion ? "Carga actualizada" : "Carga registrada", {
        description: `${resultado.generadores?.nombre ?? "Generador"} · ${formatearFecha(resultado.fecha)} · ${formatearMoneda(Number(resultado.costo_total))}`,
      });
      form.reset(valoresIniciales(resultado, generadorPreseleccionado));
      setTotalCalculado(String(Number(resultado.costo_total)));
      onGuardado(resultado);
      onOpenChange(false);
    } catch (error) {
      toast.error("No se pudo guardar la carga", {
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
          form.reset(valoresIniciales(carga, generadorPreseleccionado));
          setTotalCalculado(carga ? String(Number(carga.costo_total)) : "");
        }
        onOpenChange(nuevoEstado);
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {esEdicion ? "Editar carga de combustible" : "Nueva carga de combustible"}
          </DialogTitle>
          <DialogDescription>
            El costo total se calcula automáticamente (litros × precio por litro).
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
                name="hora"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Hora</FormLabel>
                    <FormControl>
                      <Input type="time" {...field} value={field.value ?? ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="litros"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Litros cargados *</FormLabel>
                    <FormControl>
                      <Input
                        inputMode="decimal"
                        placeholder="Ej.: 120,50"
                        {...field}
                        onChange={(e) => {
                          field.onChange(e);
                          actualizarTotal();
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="precio_por_litro"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Precio por litro (ARS) *</FormLabel>
                    <FormControl>
                      <Input
                        inputMode="decimal"
                        placeholder="Ej.: 1195,50"
                        {...field}
                        onChange={(e) => {
                          field.onChange(e);
                          actualizarTotal();
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="proveedor"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Proveedor</FormLabel>
                    <FormControl>
                      <Input placeholder="Opcional" {...field} value={field.value ?? ""} />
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
                      <Input placeholder="Quién cargó (opcional)" {...field} value={field.value ?? ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {totalCalculado ? (
              <p className="text-sm">
                <span className="text-muted-foreground">Costo total calculado: </span>
                <span className="font-heading font-semibold tabular-nums">
                  {totalCalculado}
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
                      placeholder="Observaciones (opcional)"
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
                  form.reset(valoresIniciales(carga, generadorPreseleccionado));
                  setTotalCalculado(carga ? String(Number(carga.costo_total)) : "");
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
                    : "Registrar carga"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
