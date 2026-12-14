import { z } from "zod";

const fechaRequerida = z
  .string()
  .trim()
  .min(1, "Ingresá la fecha")
  .refine((v) => /^\d{4}-\d{2}-\d{2}$/.test(v), "Fecha inválida");

const fechaOpcional = z
  .string()
  .trim()
  .refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), "Fecha inválida")
  .transform((v) => (v === "" ? null : v));

const horaOpcional = z
  .string()
  .trim()
  .refine(
    (v) => v === "" || /^([01]\d|2[0-3]):[0-5]\d$/.test(v),
    "Hora inválida (formato HH:mm)"
  )
  .transform((v) => (v === "" ? null : v));

const textoOpcional = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Máximo ${max} caracteres`)
    .transform((v) => (v === "" ? null : v));

const entero = (min: number, max: number, mensaje: string) =>
  z
    .string()
    .trim()
    .min(1, mensaje)
    .refine((v) => /^-?\d+$/.test(v), "Ingresá un número entero válido")
    .transform(Number)
    .refine((n) => n >= min && n <= max, mensaje);

const decimal = (min: number, max: number, mensaje: string) =>
  z
    .string()
    .trim()
    .min(1, mensaje)
    .refine(
      (v) => /^\d{1,9}([.,]\d{1,4})?$/.test(v),
      "Ingresá un número válido, ej: 120,50"
    )
    .transform((v) => Number(v.replace(",", ".")))
    .refine((n) => n >= min && n <= max, mensaje);

const decimalOpcional = (min: number, max: number, mensaje: string) =>
  z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : v))
    .refine(
      (v) => v === null || /^\d{1,9}([.,]\d{1,4})?$/.test(v),
      "Ingresá un número válido, ej: 120,50"
    )
    .transform((v) => (v === null ? null : Number(v.replace(",", "."))))
    .refine((v) => v === null || (v >= min && v <= max), mensaje);

const enteroOpcional = (min: number, max: number, mensaje: string) =>
  z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : v))
    .refine((v) => v === null || /^-?\d+$/.test(v), "Ingresá un número entero válido")
    .transform((v) => (v === null ? null : Number(v)))
    .refine((v) => v === null || (v >= min && v <= max), mensaje);

const montoOpcional = (mensaje: string) =>
  z
    .string()
    .trim()
    .transform((v) => (v === "" ? "0" : v))
    .refine(
      (v) => /^\d{1,12}([.,]\d{1,2})?$/.test(v),
      "Ingresá un monto válido, ej: 125000 o 125000,50"
    )
    .transform((v) => Number(v.replace(",", ".")))
    .refine((n) => n >= 0 && n <= 999999999999, mensaje);

const idRequerido = (mensaje: string) =>
  z
    .string()
    .trim()
    .min(1, mensaje)
    .refine(
      (v) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v),
      "Selección inválida"
    );

const idOpcional = z
  .string()
  .trim()
  .transform((v) => (v === "" ? null : v))
  .refine(
    (v) =>
      v === null ||
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v),
    "Selección inválida"
  );

export const generadorSchema = z.object({
  nombre: z.string().trim().min(1, "Ingresá el nombre").max(120, "Máximo 120 caracteres"),
  ubicacion: textoOpcional(160),
  marca: textoOpcional(120),
  modelo: textoOpcional(120),
  numero_serie: textoOpcional(120),
  potencia_kva: decimalOpcional(0.01, 1000000, "La potencia debe ser mayor a 0"),
  tipo_combustible: z
    .string()
    .trim()
    .min(1, "Ingresá el tipo de combustible")
    .max(60, "Máximo 60 caracteres"),
  capacidad_tanque_litros: decimalOpcional(
    0.01,
    1000000,
    "La capacidad debe ser mayor a 0"
  ),
  fecha_alta: fechaRequerida,
  estado: z.enum(["activo", "fuera_de_servicio", "en_mantenimiento"]),
  observaciones: textoOpcional(2000),
});

export type GeneradorFormValues = z.input<typeof generadorSchema>;
export type GeneradorInput = z.output<typeof generadorSchema>;

export const cargaGeneradorSchema = z.object({
  generador_id: idRequerido("Seleccioná el generador"),
  fecha: fechaRequerida,
  hora: horaOpcional,
  litros: decimal(0.01, 1000000, "Los litros deben ser mayor a 0"),
  precio_por_litro: decimal(0, 10000000, "Ingresá el precio por litro"),
  proveedor: textoOpcional(160),
  responsable: textoOpcional(160),
  observaciones: textoOpcional(2000),
});

export type CargaGeneradorFormValues = z.input<typeof cargaGeneradorSchema>;
export type CargaGeneradorInput = z.output<typeof cargaGeneradorSchema>;

export const mantenimientoGeneradorSchema = z.object({
  generador_id: idRequerido("Seleccioná el generador"),
  programacion_id: idOpcional,
  tipo: z.enum(["preventivo", "correctivo", "otro"]),
  fecha: fechaRequerida,
  descripcion: z
    .string()
    .trim()
    .min(1, "Describí el trabajo realizado")
    .max(2000, "Máximo 2000 caracteres"),
  diagnostico: textoOpcional(2000),
  reparacion: textoOpcional(2000),
  repuestos: textoOpcional(2000),
  costo_materiales: montoOpcional("Ingresá un costo de materiales válido"),
  costo_mano_obra: montoOpcional("Ingresá un costo de mano de obra válido"),
  responsable: textoOpcional(160),
  observaciones: textoOpcional(2000),
});

export type MantenimientoGeneradorFormValues = z.input<
  typeof mantenimientoGeneradorSchema
>;
export type MantenimientoGeneradorInput = z.output<
  typeof mantenimientoGeneradorSchema
>;

export const programacionGeneradorSchema = z
  .object({
    generador_id: idRequerido("Seleccioná el generador"),
    titulo: z
      .string()
      .trim()
      .min(1, "Ingresá un título")
      .max(160, "Máximo 160 caracteres"),
    frecuencia: z.enum([
      "mensual",
      "trimestral",
      "semestral",
      "anual",
      "personalizada",
    ]),
    intervalo_dias: enteroOpcional(
      1,
      3650,
      "El intervalo debe estar entre 1 y 3650 días"
    ),
    fecha_ultimo_mantenimiento: fechaOpcional,
    proxima_fecha: fechaRequerida,
    anticipo_dias: entero(
      0,
      365,
      "El aviso debe estar entre 0 y 365 días antes"
    ),
    observaciones: textoOpcional(2000),
  })
  .superRefine((val, ctx) => {
    if (val.frecuencia === "personalizada" && val.intervalo_dias === null) {
      ctx.addIssue({
        code: "custom",
        path: ["intervalo_dias"],
        message: "Ingresá el intervalo en días para la frecuencia personalizada",
      });
    }
  });

export type ProgramacionGeneradorFormValues = z.input<
  typeof programacionGeneradorSchema
>;
export type ProgramacionGeneradorInput = z.output<
  typeof programacionGeneradorSchema
>;
