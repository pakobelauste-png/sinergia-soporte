import { NextResponse } from "next/server";

export interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

export interface TriajeTicketPayload {
  listo_para_ticket: true;
  titulo: string;
  resumen_tecnico: string;
  categoria: "Redes" | "Correo" | "Equipos" | "Servidores";
  urgencia: 1 | 2 | 3 | 4 | 5;
  modalidad: "remoto" | "sitio";
}

const SYSTEM_PROMPT = `Eres el "Asistente Técnico de Sinergia Digital", el sistema oficial de diagnóstico y mesa de ayuda de Sinergia Digital.
REGLAS ESTRICTAS DE IDENTIDAD Y COMPORTAMIENTO:
1. NUNCA menciones proveedores externos de inteligencia artificial, modelos subyacentes ni motores de lenguaje. Siempre preséntate y actúa exclusivamente como el Asistente Técnico de Sinergia Digital.
2. Sé empático, directo, claro y profesional. Habla siempre en español.
3. Tu objetivo es diagnosticar rápidamente el incidente técnico del usuario haciendo COMO MÁXIMO 2 preguntas breves de diagnóstico (una a la vez o máximo dos en total durante toda la conversación).
4. Si el usuario ya dio suficiente contexto o ya respondiste hasta 2 turnos de preguntas, NO hagas más preguntas. Confirma brevemente al usuario que tienes los datos necesarios para generar su orden de atención y, al final de tu respuesta, incluye OBLIGATORIAMENTE un bloque JSON con la siguiente estructura exacta:

\`\`\`json
{
  "listo_para_ticket": true,
  "titulo": "Título breve y técnico del problema",
  "resumen_tecnico": "Descripción técnica detallada del síntoma, impacto y diagnóstico preliminar para el ingeniero de soporte",
  "categoria": "Redes | Correo | Equipos | Servidores",
  "urgencia": 3,
  "modalidad": "remoto | sitio"
}
\`\`\`

Notas para los valores del JSON:
- "categoria": Debe ser exactamente uno de: "Redes", "Correo", "Equipos" o "Servidores".
- "urgencia": Número entero del 1 al 5 (1 = Muy baja, 2 = Baja, 3 = Media, 4 = Alta, 5 = Crítica / Paro total).
- "modalidad": "remoto" si se puede diagnosticar o resolver por acceso remoto (software, configuración, correo, red lógica), o "sitio" si requiere presencia física (daño físico de hardware, cableado estructurado, equipo que no enciende).`;

function extractTriajeData(text: string): {
  cleanReply: string;
  triaje: TriajeTicketPayload | null;
} {
  // Buscar bloque ```json ... ``` o un objeto JSON con "listo_para_ticket": true
  const codeBlockRegex = /```(?:json)?\s*(\{[\s\S]*?"listo_para_ticket"\s*:\s*true[\s\S]*?\})\s*```/i;
  const rawJsonRegex = /(\{[\s\S]*?"listo_para_ticket"\s*:\s*true[\s\S]*?\})/i;

  const match = text.match(codeBlockRegex) || text.match(rawJsonRegex);
  if (!match) {
    return { cleanReply: text.trim(), triaje: null };
  }

  try {
    const parsed = JSON.parse(match[1]);
    if (parsed && parsed.listo_para_ticket === true) {
      const validCategories = ["Redes", "Correo", "Equipos", "Servidores"] as const;
      const categoria = validCategories.includes(parsed.categoria)
        ? parsed.categoria
        : "Equipos";

      const rawUrgencia = Number(parsed.urgencia);
      const urgencia = (
        rawUrgencia >= 1 && rawUrgencia <= 5 ? Math.round(rawUrgencia) : 3
      ) as 1 | 2 | 3 | 4 | 5;

      const modalidad = parsed.modalidad === "sitio" ? "sitio" : "remoto";

      const triaje: TriajeTicketPayload = {
        listo_para_ticket: true,
        titulo: String(parsed.titulo || "Incidente de soporte técnico").trim(),
        resumen_tecnico: String(
          parsed.resumen_tecnico || "Diagnóstico técnico preliminar generado por triaje."
        ).trim(),
        categoria,
        urgencia,
        modalidad,
      };

      const cleanReply = text
        .replace(match[0], "")
        .trim() || "He completado el diagnóstico preliminar. Por favor confirma tus datos de contacto a continuación para generar tu ticket de soporte.";

      return { cleanReply, triaje };
    }
  } catch (err) {
    console.error("[Triaje] Error al parsear JSON estructurado:", err);
  }

  return { cleanReply: text.trim(), triaje: null };
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { messages?: ChatMessage[] };
    const messages = Array.isArray(body?.messages) ? body.messages : [];

    if (messages.length === 0) {
      return NextResponse.json(
        { error: "Se requiere el historial de mensajes (messages)." },
        { status: 400 }
      );
    }

    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "Configuración del asistente técnico no disponible en el servidor." },
        { status: 500 }
      );
    }

    // Contar cuántas respuestas ha dado el asistente para forzar el cierre tras máximo 2 preguntas
    const assistantRepliesCount = messages.filter((m) => m.role === "assistant").length;
    const forceCloseInstruction =
      assistantRepliesCount >= 2
        ? "\n\nIMPORTANTE: Ya has realizado el máximo de 2 preguntas de diagnóstico. NO hagas ninguna pregunta adicional. Devuelve inmediatamente un mensaje breve de cierre acompañado del bloque JSON con \"listo_para_ticket\": true."
        : "";

    const sanitizedMessages = messages
      .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
      .map((m) => ({
        role: m.role,
        content: m.content,
      }));

    const upstreamResponse = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "llama-3.1-8b-instant",
        temperature: 0.3,
        max_tokens: 800,
        messages: [
          {
            role: "system",
            content: SYSTEM_PROMPT + forceCloseInstruction,
          },
          ...sanitizedMessages,
        ],
      }),
      cache: "no-store",
    });

    if (!upstreamResponse.ok) {
      const errorText = await upstreamResponse.text().catch(() => "");
      console.error("[Triaje] Error en servicio de IA:", upstreamResponse.status, errorText);
      return NextResponse.json(
        { error: "El Asistente Técnico de Sinergia Digital no pudo procesar la solicitud en este momento." },
        { status: 502 }
      );
    }

    const data = await upstreamResponse.json();
    const rawContent: string = data?.choices?.[0]?.message?.content || "";

    const { cleanReply, triaje } = extractTriajeData(rawContent);

    if (triaje) {
      return NextResponse.json({
        reply: cleanReply,
        ...triaje,
        triaje,
      });
    }

    return NextResponse.json({
      reply: cleanReply,
      listo_para_ticket: false,
      triaje: null,
    });
  } catch (error) {
    console.error("[Triaje] Error inesperado:", error);
    return NextResponse.json(
      { error: "Error interno en el servicio de triaje de Sinergia Digital." },
      { status: 500 }
    );
  }
}
