"use client";

import { forwardRef, useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from "recharts";
import type {
  CargaCombustible,
  EstadoDocumento,
  GeneradorCarga,
  GeneradorMantenimiento,
  Mantenimiento,
} from "@/types/database";

const AZUL = "#2563eb";
const VERDE = "#16a34a";
const AMBAR = "#d97706";
const ROJO = "#dc2626";
const TEXTO = "#0f172a";
const MUTED = "#64748b";
const BORDE = "#e2e8f0";

export interface CostoFilaPdf {
  tipo: "vehiculo" | "generador";
  nombre: string;
  combustible: number;
  mantenimiento: number;
  movimientos: number;
}

export interface ConsumoFilaPdf {
  patente: string;
  kmRecorridos: number;
  litros: number;
  kmPorLitro: number | null;
  costoPorKm: number | null;
}

export interface VencimientoFilaPdf {
  activo: string;
  concepto: string;
  fecha: string | null;
  estado: EstadoDocumento | "sin_dato";
  detalle: string;
}

export interface InformePdfProps {
  desde: string;
  hasta: string;
  filtroActivo: string;
  filtroTecnico: string;
  filtroCategoria: string;
  totalCombustible: number;
  totalMantenimiento: number;
  costos: CostoFilaPdf[];
  consumo: ConsumoFilaPdf[];
  cargas: CargaCombustible[];
  mantenimientos: Mantenimiento[];
  cargasGenerador: GeneradorCarga[];
  mantenimientosGenerador: GeneradorMantenimiento[];
  vencimientos: VencimientoFilaPdf[];
  generadoEl: string;
}

function moneda(valor: number): string {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(valor);
}

function monedaCompacta(valor: number): string {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(valor);
}

function fechaCorta(fecha: string): string {
  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "America/Argentina/Buenos_Aires",
  }).format(new Date(`${fecha}T12:00:00Z`));
}

function etiquetaMes(periodo: string): string {
  const [anio, mes] = periodo.split("-");
  const fecha = new Date(Number(anio), Number(mes) - 1, 1);
  return new Intl.DateTimeFormat("es-AR", {
    month: "short",
    year: "numeric",
  }).format(fecha);
}

const TOP_VEHICULOS = 12;

export const InformePdf = forwardRef<HTMLDivElement, InformePdfProps>(
  function InformePdf(props, ref) {
    const {
      desde,
      hasta,
      filtroActivo,
      filtroTecnico,
      filtroCategoria,
      totalCombustible,
      totalMantenimiento,
      costos,
      consumo,
      cargas,
      mantenimientos,
      cargasGenerador,
      mantenimientosGenerador,
      vencimientos,
      generadoEl,
    } = props;

    const totalGeneral = totalCombustible + totalMantenimiento;
    const movimientos =
      cargas.length +
      mantenimientos.length +
      cargasGenerador.length +
      mantenimientosGenerador.length;

    const costosTop = useMemo(
      () =>
        [...costos]
          .sort((a, b) => b.combustible + b.mantenimiento - (a.combustible + a.mantenimiento))
          .slice(0, TOP_VEHICULOS),
      [costos]
    );

    const costosGenerador = useMemo(
      () =>
        [...costos]
          .filter((c) => c.tipo === "generador")
          .sort((a, b) => b.combustible + b.mantenimiento - (a.combustible + a.mantenimiento)),
      [costos]
    );

    const consumoGenerador = useMemo(() => {
      const mapa = new Map<
        string,
        { nombre: string; litros: number; costo: number; cargas: number }
      >();
      cargasGenerador.forEach((c) => {
        const fila = mapa.get(c.generador_id) ?? {
          nombre: c.generadores?.nombre ?? "—",
          litros: 0,
          costo: 0,
          cargas: 0,
        };
        fila.litros += Number(c.litros);
        fila.costo += Number(c.costo_total);
        fila.cargas += 1;
        mapa.set(c.generador_id, fila);
      });
      return [...mapa.values()]
        .map((f) => ({
          ...f,
          precioPromedio: f.litros > 0 ? f.costo / f.litros : null,
        }))
        .sort((a, b) => b.costo - a.costo);
    }, [cargasGenerador]);

    const consumoTop = useMemo(
      () =>
        [...consumo]
          .filter((c) => c.kmPorLitro !== null)
          .sort((a, b) => (b.kmPorLitro ?? 0) - (a.kmPorLitro ?? 0))
          .slice(0, TOP_VEHICULOS),
      [consumo]
    );

    const datosMensuales = useMemo(() => {
      const mapa = new Map<string, { combustible: number; mantenimiento: number }>();
      const agregar = (fecha: string, tipo: "combustible" | "mantenimiento", monto: number) => {
        if (fecha < desde || fecha > hasta) return;
        const periodo = fecha.slice(0, 7);
        const fila = mapa.get(periodo) ?? { combustible: 0, mantenimiento: 0 };
        fila[tipo] += monto;
        mapa.set(periodo, fila);
      };
      cargas.forEach((c) => agregar(c.fecha, "combustible", Number(c.costo_total)));
      mantenimientos.forEach((m) => agregar(m.fecha, "mantenimiento", Number(m.costo_total)));
      cargasGenerador.forEach((c) => agregar(c.fecha, "combustible", Number(c.costo_total)));
      mantenimientosGenerador.forEach((m) =>
        agregar(m.fecha, "mantenimiento", Number(m.costo_total))
      );
      return [...mapa.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([periodo, valores]) => ({
          periodo,
          label: etiquetaMes(periodo),
          combustible: valores.combustible,
          mantenimiento: valores.mantenimiento,
          total: valores.combustible + valores.mantenimiento,
        }));
    }, [cargas, mantenimientos, cargasGenerador, mantenimientosGenerador, desde, hasta]);

    const datosDona = useMemo(
      () =>
        [
          { name: "Combustible", value: totalCombustible, color: AZUL },
          { name: "Mantenimiento", value: totalMantenimiento, color: VERDE },
        ].filter((d) => d.value > 0),
      [totalCombustible, totalMantenimiento]
    );

    const datosVencimientos = useMemo(() => {
      const contar = (estado: VencimientoFilaPdf["estado"]) =>
        vencimientos.filter((v) => v.estado === estado).length;
      return [
        { estado: "Vencidos", cantidad: contar("vencido"), color: ROJO },
        { estado: "Urgentes", cantidad: contar("urgente"), color: AMBAR },
        { estado: "Próximos", cantidad: contar("proximo_vencer"), color: AZUL },
      ];
    }, [vencimientos]);

    return (
      <div
        ref={ref}
        aria-hidden
        style={{
          position: "fixed",
          left: "-10000px",
          top: 0,
          width: "760px",
          background: "#ffffff",
          color: TEXTO,
          fontFamily:
            "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
        }}
      >
        <section
          data-pdf-section
          style={{ padding: "24px 24px 18px", borderBottom: `1px solid ${BORDE}` }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", gap: "16px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <div
                style={{
                  width: "44px",
                  height: "44px",
                  borderRadius: "10px",
                  background: AZUL,
                  color: "#ffffff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 700,
                  fontSize: "14px",
                }}
              >
                SN
              </div>
              <div>
                <p style={{ margin: 0, fontSize: "18px", fontWeight: 700 }}>SwissNet</p>
                <p style={{ margin: 0, fontSize: "11px", color: MUTED }}>
                  Gestión de flota vehicular y generadores
                </p>
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <p style={{ margin: 0, fontSize: "16px", fontWeight: 700 }}>
                Informe de flota y generadores
              </p>
              <p style={{ margin: 0, fontSize: "11px", color: MUTED }}>
                Generado el {generadoEl}
              </p>
            </div>
          </div>
          <div
            style={{
              marginTop: "16px",
              padding: "10px 12px",
              borderRadius: "8px",
              background: "#f8fafc",
              border: `1px solid ${BORDE}`,
              fontSize: "11px",
              color: MUTED,
              lineHeight: 1.7,
            }}
          >
            <strong style={{ color: TEXTO }}>Período:</strong> {fechaCorta(desde)} →{" "}
            {fechaCorta(hasta)}
            <span style={{ margin: "0 8px", color: BORDE }}>|</span>
            <strong style={{ color: TEXTO }}>Activo:</strong> {filtroActivo}
            <span style={{ margin: "0 8px", color: BORDE }}>|</span>
            <strong style={{ color: TEXTO }}>Técnico:</strong> {filtroTecnico}
            <span style={{ margin: "0 8px", color: BORDE }}>|</span>
            <strong style={{ color: TEXTO }}>Categoría:</strong> {filtroCategoria}
          </div>
        </section>

        <section
          data-pdf-section
          style={{ padding: "18px 24px", borderBottom: `1px solid ${BORDE}` }}
        >
          <h2 style={{ margin: "0 0 12px", fontSize: "14px", fontWeight: 700 }}>
            Resumen ejecutivo
          </h2>
          <div style={{ display: "flex", gap: "10px" }}>
            <Tarjeta titulo="Combustible" valor={moneda(totalCombustible)} color={AZUL} />
            <Tarjeta titulo="Mantenimiento" valor={moneda(totalMantenimiento)} color={VERDE} />
            <Tarjeta titulo="Total general" valor={moneda(totalGeneral)} color={TEXTO} />
            <Tarjeta titulo="Movimientos" valor={String(movimientos)} color={MUTED} />
          </div>
        </section>

        <SeccionGrafico
          titulo="Costos por activo"
          descripcion="Gasto de combustible y mantenimiento acumulado por vehículo o generador en el período."
        >
          {costosTop.length === 0 ? (
            <SinDatos />
          ) : (
            <>
              <BarChart
                width={700}
                height={220}
                data={costosTop}
                margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={BORDE} vertical={false} />
                <XAxis
                  dataKey="nombre"
                  tick={{ fontSize: 10, fill: MUTED }}
                  tickLine={false}
                  axisLine={{ stroke: BORDE }}
                  interval={0}
                  angle={-30}
                  textAnchor="end"
                  height={50}
                />
                <YAxis
                  tickFormatter={monedaCompacta}
                  tick={{ fontSize: 10, fill: MUTED }}
                  tickLine={false}
                  axisLine={false}
                  width={64}
                />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Bar dataKey="combustible" name="Combustible" stackId="g" fill={AZUL} />
                <Bar
                  dataKey="mantenimiento"
                  name="Mantenimiento"
                  stackId="g"
                  fill={VERDE}
                  radius={[3, 3, 0, 0]}
                />
              </BarChart>
              <TablaResumen
                encabezados={["Activo", "Tipo", "Combustible", "Mantenimiento", "Total"]}
                filas={costosTop.map((c) => [
                  c.nombre,
                  c.tipo === "generador" ? "Generador" : "Vehículo",
                  moneda(c.combustible),
                  moneda(c.mantenimiento),
                  moneda(c.combustible + c.mantenimiento),
                ])}
                alineaciones={["left", "left", "right", "right", "right"]}
                nota={
                  costos.length > TOP_VEHICULOS
                    ? `Se muestran los ${TOP_VEHICULOS} activos con mayor gasto de ${costos.length}.`
                    : undefined
                }
              />
            </>
          )}
        </SeccionGrafico>

        <SeccionGrafico
          titulo="Gastos de generadores"
          descripcion="Combustible y mantenimiento acumulado por generador en el período."
        >
          {costosGenerador.length === 0 ? (
            <SinDatos texto="Sin gastos de generadores en el período." />
          ) : (
            <>
              <BarChart
                width={700}
                height={220}
                data={costosGenerador}
                margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={BORDE} vertical={false} />
                <XAxis
                  dataKey="nombre"
                  tick={{ fontSize: 10, fill: MUTED }}
                  tickLine={false}
                  axisLine={{ stroke: BORDE }}
                  interval={0}
                  angle={-30}
                  textAnchor="end"
                  height={50}
                />
                <YAxis
                  tickFormatter={monedaCompacta}
                  tick={{ fontSize: 10, fill: MUTED }}
                  tickLine={false}
                  axisLine={false}
                  width={64}
                />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Bar dataKey="combustible" name="Combustible" stackId="g" fill={AZUL} />
                <Bar
                  dataKey="mantenimiento"
                  name="Mantenimiento"
                  stackId="g"
                  fill={VERDE}
                  radius={[3, 3, 0, 0]}
                />
              </BarChart>
              <TablaResumen
                encabezados={["Generador", "Combustible", "Mantenimiento", "Total"]}
                filas={costosGenerador.map((c) => [
                  c.nombre,
                  moneda(c.combustible),
                  moneda(c.mantenimiento),
                  moneda(c.combustible + c.mantenimiento),
                ])}
                alineaciones={["left", "right", "right", "right"]}
              />
            </>
          )}
        </SeccionGrafico>

        <SeccionGrafico
          titulo="Combustible por generador"
          descripcion="Litros cargados, costo total y precio promedio por litro en el período."
        >
          {consumoGenerador.length === 0 ? (
            <SinDatos texto="Sin cargas de combustible de generadores en el período." />
          ) : (
            <TablaResumen
              encabezados={[
                "Generador",
                "Cargas",
                "Litros",
                "Precio prom./L",
                "Costo total",
              ]}
              filas={consumoGenerador.map((f) => [
                f.nombre,
                String(f.cargas),
                f.litros.toLocaleString("es-AR", { maximumFractionDigits: 2 }),
                f.precioPromedio === null ? "—" : moneda(f.precioPromedio),
                moneda(f.costo),
              ])}
              alineaciones={["left", "right", "right", "right", "right"]}
            />
          )}
        </SeccionGrafico>

        <SeccionGrafico
          titulo="Combustible vs mantenimiento"
          descripcion="Distribución del gasto total entre los dos grandes rubros del período."
        >
          {datosDona.length === 0 ? (
            <SinDatos />
          ) : (
            <div style={{ display: "flex", alignItems: "center", gap: "24px" }}>
              <PieChart width={300} height={220}>
                <Pie
                  data={datosDona}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={55}
                  outerRadius={90}
                  paddingAngle={2}
                >
                  {datosDona.map((d) => (
                    <Cell key={d.name} fill={d.color} />
                  ))}
                </Pie>
                <Legend wrapperStyle={{ fontSize: "11px" }} />
              </PieChart>
              <div style={{ flex: 1 }}>
                <TablaResumen
                  encabezados={["Rubro", "Monto", "Participación"]}
                  filas={datosDona.map((d) => [
                    d.name,
                    moneda(d.value),
                    `${((d.value / totalGeneral) * 100).toFixed(1)}%`,
                  ])}
                  alineaciones={["left", "right", "right"]}
                />
              </div>
            </div>
          )}
        </SeccionGrafico>

        <SeccionGrafico
          titulo="Evolución mensual de gastos"
          descripcion="Gasto de combustible y mantenimiento de vehículos y generadores mes a mes dentro del período."
        >
          {datosMensuales.length === 0 ? (
            <SinDatos />
          ) : (
            <>
              <LineChart
                width={700}
                height={220}
                data={datosMensuales}
                margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={BORDE} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10, fill: MUTED }}
                  tickLine={false}
                  axisLine={{ stroke: BORDE }}
                  interval="preserveStartEnd"
                />
                <YAxis
                  tickFormatter={monedaCompacta}
                  tick={{ fontSize: 10, fill: MUTED }}
                  tickLine={false}
                  axisLine={false}
                  width={64}
                />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Line
                  type="monotone"
                  dataKey="combustible"
                  name="Combustible"
                  stroke={AZUL}
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="mantenimiento"
                  name="Mantenimiento"
                  stroke={VERDE}
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
              <TablaResumen
                encabezados={["Mes", "Combustible", "Mantenimiento", "Total"]}
                filas={datosMensuales.map((d) => [
                  d.label,
                  moneda(d.combustible),
                  moneda(d.mantenimiento),
                  moneda(d.total),
                ])}
                alineaciones={["left", "right", "right", "right"]}
              />
            </>
          )}
        </SeccionGrafico>

        <SeccionGrafico
          titulo="Consumo por vehículo"
          descripcion="Rendimiento estimado en km/L según las cargas del período."
        >
          {consumoTop.length === 0 ? (
            <SinDatos texto="Sin datos de consumo suficientes en el período." />
          ) : (
            <>
              <BarChart
                width={700}
                height={220}
                data={consumoTop}
                margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={BORDE} vertical={false} />
                <XAxis
                  dataKey="patente"
                  tick={{ fontSize: 10, fill: MUTED }}
                  tickLine={false}
                  axisLine={{ stroke: BORDE }}
                  interval={0}
                  angle={-30}
                  textAnchor="end"
                  height={50}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: MUTED }}
                  tickLine={false}
                  axisLine={false}
                  width={40}
                />
                <Bar dataKey="kmPorLitro" name="Km/L" fill={AMBAR} radius={[3, 3, 0, 0]} />
              </BarChart>
              <TablaResumen
                encabezados={["Vehículo", "Km recorridos", "Litros", "Km/L"]}
                filas={consumoTop.map((c) => [
                  c.patente,
                  c.kmRecorridos.toLocaleString("es-AR"),
                  c.litros.toLocaleString("es-AR", { maximumFractionDigits: 0 }),
                  c.kmPorLitro?.toFixed(2) ?? "—",
                ])}
                alineaciones={["left", "right", "right", "right"]}
              />
            </>
          )}
        </SeccionGrafico>

        <SeccionGrafico
          titulo="Vencimientos por estado"
          descripcion="Documentación de vehículos y programaciones de vehículos y generadores que requieren atención."
        >
          {vencimientos.length === 0 ? (
            <SinDatos texto="No hay vencimientos ni mantenimientos pendientes." />
          ) : (
            <>
              <BarChart
                width={700}
                height={200}
                data={datosVencimientos}
                margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={BORDE} vertical={false} />
                <XAxis
                  dataKey="estado"
                  tick={{ fontSize: 11, fill: MUTED }}
                  tickLine={false}
                  axisLine={{ stroke: BORDE }}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 10, fill: MUTED }}
                  tickLine={false}
                  axisLine={false}
                  width={30}
                />
                <Bar dataKey="cantidad" name="Cantidad" radius={[3, 3, 0, 0]}>
                  {datosVencimientos.map((d) => (
                    <Cell key={d.estado} fill={d.color} />
                  ))}
                </Bar>
              </BarChart>
              <TablaResumen
                encabezados={["Estado", "Cantidad"]}
                filas={datosVencimientos.map((d) => [d.estado, String(d.cantidad)])}
                alineaciones={["left", "right"]}
              />
            </>
          )}
        </SeccionGrafico>
      </div>
    );
  }
);

function SeccionGrafico({
  titulo,
  descripcion,
  children,
}: {
  titulo: string;
  descripcion: string;
  children: React.ReactNode;
}) {
  return (
    <section
      data-pdf-section
      style={{ padding: "18px 24px", borderBottom: `1px solid ${BORDE}` }}
    >
      <h2 style={{ margin: 0, fontSize: "14px", fontWeight: 700 }}>{titulo}</h2>
      <p style={{ margin: "2px 0 12px", fontSize: "11px", color: MUTED }}>
        {descripcion}
      </p>
      {children}
    </section>
  );
}

function Tarjeta({
  titulo,
  valor,
  color,
}: {
  titulo: string;
  valor: string;
  color: string;
}) {
  return (
    <div
      style={{
        flex: 1,
        padding: "10px 12px",
        borderRadius: "8px",
        border: `1px solid ${BORDE}`,
        background: "#f8fafc",
      }}
    >
      <p style={{ margin: 0, fontSize: "10px", color: MUTED }}>{titulo}</p>
      <p style={{ margin: "2px 0 0", fontSize: "15px", fontWeight: 700, color }}>
        {valor}
      </p>
    </div>
  );
}

function TablaResumen({
  encabezados,
  filas,
  alineaciones,
  nota,
}: {
  encabezados: string[];
  filas: string[][];
  alineaciones: ("left" | "right")[];
  nota?: string;
}) {
  return (
    <div style={{ marginTop: "10px" }}>
      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          fontSize: "10.5px",
        }}
      >
        <thead>
          <tr>
            {encabezados.map((h, i) => (
              <th
                key={h}
                style={{
                  textAlign: alineaciones[i],
                  padding: "6px 8px",
                  borderBottom: `1px solid ${BORDE}`,
                  color: MUTED,
                  fontWeight: 600,
                }}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map((fila, idx) => (
            <tr key={idx} style={{ background: idx % 2 === 1 ? "#f8fafc" : "#ffffff" }}>
              {fila.map((celda, i) => (
                <td
                  key={i}
                  style={{
                    textAlign: alineaciones[i],
                    padding: "5px 8px",
                    borderBottom: `1px solid ${BORDE}`,
                  }}
                >
                  {celda}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {nota ? (
        <p style={{ margin: "6px 0 0", fontSize: "10px", color: MUTED }}>{nota}</p>
      ) : null}
    </div>
  );
}

function SinDatos({ texto }: { texto?: string }) {
  return (
    <p style={{ margin: 0, padding: "16px 0", textAlign: "center", fontSize: "11px", color: MUTED }}>
      {texto ?? "No hay datos para el período o los filtros seleccionados."}
    </p>
  );
}

export async function descargarInformePdf(
  contenedor: HTMLElement,
  nombreArchivo: string
): Promise<void> {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import("html2canvas-pro"),
    import("jspdf"),
  ]);

  await new Promise<void>((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
  );

  const secciones = Array.from(
    contenedor.querySelectorAll<HTMLElement>("[data-pdf-section]")
  );
  if (secciones.length === 0) {
    throw new Error("No se encontraron secciones para generar el informe.");
  }

  const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  const anchoPagina = pdf.internal.pageSize.getWidth();
  const altoPagina = pdf.internal.pageSize.getHeight();
  const margen = 12;
  const anchoContenido = anchoPagina - margen * 2;
  let y = margen;

  for (const seccion of secciones) {
    const canvas = await html2canvas(seccion, {
      scale: 2,
      backgroundColor: "#ffffff",
      useCORS: true,
      logging: false,
    });

    const alto = (canvas.height * anchoContenido) / canvas.width;

    if (y + alto > altoPagina - margen && y > margen) {
      pdf.addPage();
      y = margen;
    }

    if (alto > altoPagina - margen * 2) {
      const escala = (altoPagina - margen * 2) / alto;
      pdf.addImage(canvas, "PNG", margen, margen, anchoContenido * escala, alto * escala);
      pdf.addPage();
      y = margen;
      continue;
    }

    pdf.addImage(canvas, "PNG", margen, y, anchoContenido, alto);
    y += alto + 4;
  }

  pdf.save(nombreArchivo);
}
