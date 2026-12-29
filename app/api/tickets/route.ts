import { NextResponse } from "next/server";
import { glpiClient, type GlpiTicket } from "@/lib/glpi";
import { createOrGetClient, logActivityInCRM } from "@/lib/crm";

export async function GET() {
  try {
    const tickets = await glpiClient.get<GlpiTicket[]>(
      "/Ticket?range=0-20&sort=id&order=DESC"
    );
    const list = Array.isArray(tickets) ? tickets : [];
    return NextResponse.json({ ok: true, tickets: list });
  } catch (error) {
    console.error("[Tickets/GET] Error obteniendo tickets de GLPI:", error);
    const message =
      error instanceof Error ? error.message : "Error al consultar tickets en GLPI.";
    return NextResponse.json({ ok: false, error: message, tickets: [] }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      nombre?: string;
      empresa?: string;
      email?: string;
      telefono?: string;
      titulo?: string;
      resumen_tecnico?: string;
      categoria?: string;
      urgencia?: number;
      modalidad?: "remoto" | "sitio";
      tipo_plan?: "evento" | "poliza" | "sin_plan";
    };

    if (!body?.email || !body?.titulo) {
      return NextResponse.json(
        { ok: false, error: "Faltan datos obligatorios (email y titulo)." },
        { status: 400 }
      );
    }

    const urgencia =
      Number(body.urgencia) >= 1 && Number(body.urgencia) <= 5
        ? Math.round(Number(body.urgencia))
        : 3;

    const description = [
      `Cliente: ${body.nombre || "No especificado"}`,
      `Empresa: ${body.empresa || "No especificada"}`,
      `Correo: ${body.email}`,
      `Teléfono: ${body.telefono || "No especificado"}`,
      `Categoría: ${body.categoria || "Equipos"}`,
      `Modalidad: ${body.modalidad || "remoto"}`,
      `Plan: ${body.tipo_plan || "sin_plan"}`,
      "",
      "--- Resumen Técnico ---",
      body.resumen_tecnico || "Sin descripción adicional.",
    ].join("\n");

    const glpiRes = await glpiClient.post<{ id?: number }>("/Ticket", {
      input: {
        name: body.titulo,
        content: description,
        urgency: urgencia,
        status: 1,
      },
    });

    const ticketId = glpiRes?.id ?? null;

    try {
      const client = await createOrGetClient({
        companyName: body.empresa || body.nombre || body.email,
        contactName: body.nombre || body.email,
        email: body.email,
        phone: body.telefono,
        source: "Portal Soporte",
        stage: body.tipo_plan === "poliza" ? "GANADA" : "LEAD",
        notes: `Último ticket GLPI #${ticketId ?? "N/A"} (${body.categoria || "Equipos"})`,
      });

      if (client?.id) {
        await logActivityInCRM({
          clientId: client.id,
          type: "NOTA",
          summary: `Ticket GLPI #${ticketId ?? "N/A"} [${body.modalidad || "remoto"} | Urgencia ${urgencia}]: ${body.titulo}`,
        });
      }
    } catch (crmError) {
      console.error("[Tickets/POST] Error sincronizando con CRM:", crmError);
    }

    return NextResponse.json({ ok: true, ticket_id: ticketId }, { status: 201 });
  } catch (error) {
    console.error("[Tickets/POST] Error creando ticket en GLPI:", error);
    const message =
      error instanceof Error ? error.message : "No se pudo crear el ticket en GLPI.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const body = (await request.json()) as {
      ticket_id?: number;
      status?: number;
      operador?: string;
      email?: string;
    };

    const ticketId = Number(body?.ticket_id);
    if (!ticketId || Number.isNaN(ticketId)) {
      return NextResponse.json(
        { ok: false, error: "ID de ticket inválido." },
        { status: 400 }
      );
    }

    const newStatus = Number(body?.status) || 2;

    await glpiClient.put(`/Ticket/${ticketId}`, {
      input: { id: ticketId, status: newStatus },
    });

    if (body?.email) {
      try {
        const client = await createOrGetClient({
          companyName: body.email,
          contactName: body.email,
          email: body.email,
          source: "Portal Soporte",
        });
        if (client?.id) {
          await logActivityInCRM({
            clientId: client.id,
            type: "NOTA",
            summary: `Ticket GLPI #${ticketId} actualizado a estado ${newStatus}${body.operador ? ` por ${body.operador}` : ""}.`,
          });
        }
      } catch (crmError) {
        console.error("[Tickets/PUT] Error sincronizando con CRM:", crmError);
      }
    }

    return NextResponse.json({ ok: true, ticket_id: ticketId, status: newStatus });
  } catch (error) {
    console.error("[Tickets/PUT] Error actualizando ticket en GLPI:", error);
    const message =
      error instanceof Error ? error.message : "No se pudo actualizar el ticket en GLPI.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
