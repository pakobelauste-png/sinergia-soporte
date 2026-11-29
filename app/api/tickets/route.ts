import { NextResponse } from "next/server";
import { glpiClient, type GlpiTicket } from "@/lib/glpi";

/**
 * GET /api/tickets
 * Consulta los tickets en GLPI (GET /Ticket?range=0-20) para la consola de operadores.
 */
export async function GET() {
  try {
    const tickets = await glpiClient.get<GlpiTicket[]>(
      "/Ticket?range=0-20&sort=id&order=DESC"
    );

    const list = Array.isArray(tickets) ? tickets : [];
    return NextResponse.json({
      ok: true,
      tickets: list,
    });
  } catch (error) {
    console.error("[Tickets/GET] Error obteniendo tickets de GLPI:", error);
    const message =
      error instanceof Error ? error.message : "Error al consultar tickets en GLPI.";
    return NextResponse.json(
      {
        ok: false,
        error: message,
        tickets: [],
      },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/tickets
 * Permite a un Técnico Sinergia o Partner Externo tomar el ticket (cambia status a 2 = En curso / Asignado).
 */
export async function PUT(request: Request) {
  try {
    const body = (await request.json()) as {
      ticket_id?: number;
      status?: number;
      operador?: string;
    };

    const ticketId = Number(body?.ticket_id);
    if (!ticketId || Number.isNaN(ticketId)) {
      return NextResponse.json(
        { ok: false, error: "ID de ticket inválido." },
        { status: 400 }
      );
    }

    const newStatus = Number(body?.status) || 2; // 2 = En curso (Asignado)

    await glpiClient.put(`/Ticket/${ticketId}`, {
      input: {
        id: ticketId,
        status: newStatus,
      },
    });

    return NextResponse.json({
      ok: true,
      ticket_id: ticketId,
      status: newStatus,
    });
  } catch (error) {
    console.error("[Tickets/PUT] Error actualizando ticket en GLPI:", error);
    const message =
      error instanceof Error ? error.message : "No se pudo actualizar el ticket en GLPI.";
    return NextResponse.json(
      { ok: false, error: message },
      { status: 500 }
    );
  }
}
