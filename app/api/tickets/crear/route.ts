import { NextResponse } from "next/server";
import { glpiClient } from "@/lib/glpi";

export interface CrearTicketRequestBody {
  cliente: {
    nombre: string;
    email: string;
    telefono: string;
    empresa?: string;
  };
  incidente: {
    titulo: string;
    resumen_tecnico: string;
    categoria?: "Redes" | "Correo" | "Equipos" | "Servidores" | string;
    urgencia: number;
    modalidad: "remoto" | "sitio" | string;
  };
}

interface GlpiCreateTicketResponse {
  id: number;
  message?: string;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as CrearTicketRequestBody;
    const { cliente, incidente } = body || {};

    if (
      !cliente?.nombre?.trim() ||
      !cliente?.email?.trim() ||
      !cliente?.telefono?.trim() ||
      !incidente?.titulo?.trim() ||
      !incidente?.resumen_tecnico?.trim()
    ) {
      return NextResponse.json(
        {
          ok: false,
          error: "Faltan datos obligatorios del cliente o del incidente técnico.",
        },
        { status: 400 }
      );
    }

    const urgenciaNum = Math.min(5, Math.max(1, Number(incidente.urgencia) || 3));
    const modalidadTexto =
      incidente.modalidad === "sitio" ? "En Sitio (Presencial)" : "Asistencia Remota";

    const ticketContent = [
      `=== REPORTE DE SOPORTE SINERGIA DIGITAL ===`,
      `Categoría: ${incidente.categoria || "General"}`,
      `Modalidad solicitada: ${modalidadTexto}`,
      `Urgencia reportada: Nivel ${urgenciaNum} / 5`,
      ``,
      `--- DATOS DEL CLIENTE ---`,
      `Nombre: ${cliente.nombre.trim()}`,
      `Correo: ${cliente.email.trim()}`,
      `Teléfono / WhatsApp: ${cliente.telefono.trim()}`,
      `Empresa: ${cliente.empresa?.trim() || "Particular / No especificada"}`,
      ``,
      `--- DIAGNÓSTICO TÉCNICO PRELIMINAR ---`,
      incidente.resumen_tecnico.trim(),
    ].join("\n");

    const glpiPayload = {
      input: {
        name: `[${(incidente.categoria || "SOPORTE").toUpperCase()}] ${incidente.titulo.trim()}`,
        content: ticketContent,
        urgency: urgenciaNum,
        status: 1, // 1 = Nuevo en GLPI
        type: 1, // 1 = Incidente
      },
    };

    const created = await glpiClient.post<GlpiCreateTicketResponse>("/Ticket", glpiPayload);
    const ticketId = created?.id;

    if (!ticketId) {
      throw new Error("GLPI no devolvió un ID de ticket válido tras la creación.");
    }

    const meshBaseUrl = (
      process.env.MESHCENTRAL_URL || "https://remoto.sinergiadigital.tech"
    ).replace(/\/+$/, "");
    const expressMeshId = process.env.MESHCENTRAL_EXPRESS_MESHID || "";

    const downloadAgentUrl = `${meshBaseUrl}/meshagents?id=4&meshid=${encodeURIComponent(
      expressMeshId
    )}&installflags=2`;

    return NextResponse.json({
      ok: true,
      ticket_id: ticketId,
      download_agent_url: downloadAgentUrl,
    });
  } catch (error) {
    console.error("[Tickets/Crear] Error creando ticket en GLPI:", error);
    const message =
      error instanceof Error
        ? error.message
        : "No se pudo registrar el ticket en GLPI.";

    return NextResponse.json(
      {
        ok: false,
        error: message,
      },
      { status: 500 }
    );
  }
}
