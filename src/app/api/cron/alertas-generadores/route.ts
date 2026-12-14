import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  formatearFecha,
  hoyISO,
  type EstadoVencimiento,
} from "@/lib/formato";
import {
  descripcionProgramacion,
  estadoProgramacionGenerador,
} from "@/lib/generadores";
import { CONFIG_ALERTAS_POR_DEFECTO } from "@/lib/alertas";
import type {
  ConfigAlertas,
  GeneradorProgramacion,
  NivelAlerta,
} from "@/types/database";

const NIVELES_NOTIFICABLES: NivelAlerta[] = [
  "proximo_vencer",
  "urgente",
  "vencido",
];

interface AlertaGeneradorCron {
  id: string;
  generador_id: string;
  programacion_id: string | null;
  nivel: NivelAlerta;
  titulo: string;
  descripcion: string | null;
  fecha_alerta: string;
  resuelta: boolean;
  generadores?: { nombre: string } | null;
}

function nivelDesdeEstado(estado: EstadoVencimiento): NivelAlerta | null {
  switch (estado) {
    case "vencido":
      return "vencido";
    case "urgente":
      return "urgente";
    case "proximo_vencer":
      return "proximo_vencer";
    default:
      return null;
  }
}

function etiquetaNivelAlerta(nivel: NivelAlerta): string {
  switch (nivel) {
    case "vencido":
      return "Vencido";
    case "urgente":
      return "Urgente";
    case "proximo_vencer":
      return "Próximo a vencer";
    default:
      return "—";
  }
}

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const autorizacion = request.headers.get("authorization");
  if (!secret || autorizacion !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false, error: "No autorizado" }, { status: 401 });
  }

  const supabase = createAdminClient();
  const hoy = hoyISO();

  const { data: configData, error: configError } = await supabase
    .from("configuracion")
    .select("valor")
    .eq("clave", "alertas")
    .maybeSingle();
  if (configError) {
    return NextResponse.json(
      { ok: false, error: `Error al leer configuración: ${configError.message}` },
      { status: 500 }
    );
  }
  const config: ConfigAlertas = {
    ...CONFIG_ALERTAS_POR_DEFECTO,
    ...((configData?.valor ?? {}) as Partial<ConfigAlertas>),
  };

  const { data: programacionesData, error: errorProgramaciones } = await supabase
    .from("generador_programaciones")
    .select("*, generadores (id, nombre, ubicacion)")
    .eq("activo", true);

  if (errorProgramaciones) {
    return NextResponse.json(
      {
        ok: false,
        error: `Error al leer recordatorios de generadores: ${errorProgramaciones.message}`,
      },
      { status: 500 }
    );
  }

  const { data: alertasActivasData, error: errorAlertas } = await supabase
    .from("generador_alertas")
    .select("*")
    .eq("resuelta", false);

  if (errorAlertas) {
    return NextResponse.json(
      { ok: false, error: `Error al leer alertas de generadores: ${errorAlertas.message}` },
      { status: 500 }
    );
  }

  const programaciones = (programacionesData ?? []) as unknown as GeneradorProgramacion[];
  const activas = (alertasActivasData ?? []) as AlertaGeneradorCron[];
  const indiceActivas = new Map(
    activas
      .filter((a) => a.programacion_id)
      .map((a) => [a.programacion_id as string, a])
  );

  let creadas = 0;
  let actualizadas = 0;
  const programacionesConAlerta = new Set<string>();

  try {
    for (const prog of programaciones) {
      const nivel = nivelDesdeEstado(estadoProgramacionGenerador(prog));
      if (!nivel) continue;
      programacionesConAlerta.add(prog.id);

      const nombre = prog.generadores?.nombre ?? "Generador";
      const titulo = `${prog.titulo} · ${nombre}`;
      const descripcion = descripcionProgramacion(prog, hoy);
      const existente = indiceActivas.get(prog.id);

      if (existente) {
        if (
          existente.nivel !== nivel ||
          existente.titulo !== titulo ||
          existente.descripcion !== descripcion
        ) {
          const { error } = await supabase
            .from("generador_alertas")
            .update({
              nivel,
              titulo,
              descripcion,
              fecha_alerta: hoy,
              generador_id: prog.generador_id,
            })
            .eq("id", existente.id);
          if (error) throw new Error(error.message);
          actualizadas += 1;
        }
      } else {
        const { error } = await supabase.from("generador_alertas").insert({
          generador_id: prog.generador_id,
          programacion_id: prog.id,
          nivel,
          titulo,
          descripcion,
          fecha_alerta: hoy,
        });
        if (error) throw new Error(error.message);
        creadas += 1;
      }
    }

    // Resolver alertas de recordatorios que ya no están vencidos/próximos.
    const aResolver = activas.filter(
      (a) => !a.programacion_id || !programacionesConAlerta.has(a.programacion_id)
    );
    for (const alerta of aResolver) {
      const { error } = await supabase
        .from("generador_alertas")
        .update({ resuelta: true })
        .eq("id", alerta.id);
      if (error) throw new Error(error.message);
    }
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error:
          error instanceof Error ? error.message : "Error al registrar alertas de generadores",
      },
      { status: 500 }
    );
  }

  const { data: notificablesData, error: errorNotificables } = await supabase
    .from("generador_alertas")
    .select("*, generadores (nombre)")
    .eq("resuelta", false)
    .in("nivel", NIVELES_NOTIFICABLES);

  if (errorNotificables) {
    return NextResponse.json(
      { ok: false, error: `Error al listar alertas: ${errorNotificables.message}` },
      { status: 500 }
    );
  }
  const listaNotificable = (notificablesData ?? []) as AlertaGeneradorCron[];

  let estadoEmail = "Deshabilitado en la configuración.";
  if (listaNotificable.length === 0) {
    estadoEmail = "Sin alertas activas para notificar.";
  } else if (!config.email_habilitado) {
    estadoEmail = "Deshabilitado en la configuración.";
  } else if (!config.email_destino) {
    estadoEmail = "Sin destinatario configurado.";
  } else if (!process.env.RESEND_API_KEY) {
    estadoEmail = "Falta configurar RESEND_API_KEY en el entorno.";
  } else {
    const conteo = listaNotificable.reduce<Record<string, number>>((acc, a) => {
      acc[a.nivel] = (acc[a.nivel] ?? 0) + 1;
      return acc;
    }, {});
    const filas = listaNotificable
      .map(
        (a) =>
          `<tr><td style="padding:6px 10px;border-bottom:1px solid #e5e7eb">${etiquetaNivelAlerta(a.nivel)}</td>` +
          `<td style="padding:6px 10px;border-bottom:1px solid #e5e7eb">${a.generadores?.nombre ?? "—"}</td>` +
          `<td style="padding:6px 10px;border-bottom:1px solid #e5e7eb">${a.titulo}</td>` +
          `<td style="padding:6px 10px;border-bottom:1px solid #e5e7eb">${a.descripcion ?? ""}</td></tr>`
      )
      .join("");
    const html = `<p>Resumen de alertas de generadores al ${formatearFecha(hoy)}:</p>
      <p style="color:#6b7280;font-size:13px">${NIVELES_NOTIFICABLES.map((n) => `${conteo[n] ?? 0} ${etiquetaNivelAlerta(n).toLowerCase()}`).join(" · ")}</p>
      <table style="border-collapse:collapse;font-size:14px">
        <tr>${["Nivel", "Generador", "Recordatorio", "Detalle"].map((h) => `<th style="padding:6px 10px;text-align:left;border-bottom:2px solid #d1d5db">${h}</th>`).join("")}</tr>
        ${filas}
      </table>`;
    try {
      const respuesta = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: "Flota <onboarding@resend.dev>",
          to: [config.email_destino],
          subject: `Alertas de generadores · ${listaNotificable.length} activa(s) · ${formatearFecha(hoy)}`,
          html,
        }),
      });
      if (!respuesta.ok) {
        const detalle = await respuesta.text();
        estadoEmail = `Resend respondió con error: ${detalle.slice(0, 200)}`;
      } else {
        const { error: errorRegistro } = await supabase
          .from("generador_notificaciones_enviadas")
          .upsert(
            listaNotificable.map((a) => ({
              alerta_id: a.id,
              canal: "email",
              nivel_al_enviar: a.nivel,
            })),
            { onConflict: "alerta_id,canal,nivel_al_enviar", ignoreDuplicates: true }
          );
        if (errorRegistro) {
          estadoEmail = `Correo enviado, pero no se pudo registrar: ${errorRegistro.message}`;
        } else {
          estadoEmail = `Enviado a ${config.email_destino} (${listaNotificable.length} alertas).`;
        }
      }
    } catch (error) {
      estadoEmail = `Error al contactar Resend: ${error instanceof Error ? error.message : "desconocido"}`;
    }
  }

  return NextResponse.json({
    ok: true,
    fecha: hoy,
    alertas_creadas: creadas,
    alertas_actualizadas: actualizadas,
    alertas_activas_notificables: listaNotificable.length,
    email: estadoEmail,
  });
}
