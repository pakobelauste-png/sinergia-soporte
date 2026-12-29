const CRM_API_URL = (process.env.CRM_API_URL || "https://crm.sinergiadigital.tech/api").replace(/\/$/, "");
const CRM_API_KEY = process.env.CRM_API_KEY || "";

async function crmFetch(path: string, options: RequestInit = {}) {
  const res = await fetch(`${CRM_API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${CRM_API_KEY}`,
      ...(options.headers || {}),
    },
    cache: "no-store",
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Error CRM (${res.status}): ${text}`);
  }
  return res.json();
}

export async function findClientByEmail(email: string) {
  const clients: Array<{ id: string; email?: string }> = await crmFetch("/clients");
  return clients.find((c) => c.email?.toLowerCase() === email.toLowerCase()) || null;
}

export async function createOrGetClient(payload: {
  companyName: string;
  contactName: string;
  email: string;
  phone?: string;
  source?: string;
  stage?: "LEAD" | "DIAGNOSTICO" | "COTIZACION" | "NEGOCIACION" | "GANADA" | "PERDIDA";
  notes?: string;
}) {
  const existing = await findClientByEmail(payload.email);
  if (existing) return existing;

  return crmFetch("/clients", {
    method: "POST",
    body: JSON.stringify({
      companyName: payload.companyName || payload.contactName,
      contactName: payload.contactName,
      email: payload.email,
      phone: payload.phone || null,
      source: payload.source || "Portal Soporte",
      stage: payload.stage || "LEAD",
      notes: payload.notes || null,
    }),
  });
}

export async function logActivityInCRM(payload: {
  clientId: string;
  type?: "LLAMADA" | "CORREO" | "REUNION" | "NOTA";
  summary: string;
}) {
  return crmFetch("/activities", {
    method: "POST",
    body: JSON.stringify({
      clientId: payload.clientId,
      type: payload.type || "NOTA",
      summary: payload.summary,
    }),
  });
}
