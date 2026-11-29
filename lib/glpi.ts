export type GlpiHttpMethod = "GET" | "POST" | "PUT" | "DELETE";

export interface GlpiTicket {
  id: number;
  name: string;
  content: string;
  status: number;
  urgency: number;
  priority?: number;
  date?: string;
  date_mod?: string;
  itilcategories_id?: number;
  type?: number;
}

export interface GlpiRequestOptions {
  method?: GlpiHttpMethod;
  body?: unknown;
  headers?: Record<string, string>;
}

/**
 * Cliente REST para GLPI.
 * Gestiona automáticamente el ciclo de vida de la sesión:
 * 1. GET /initSession con App-Token y User-Token
 * 2. Petición autenticada (GET, POST o PUT) con Session-Token
 * 3. GET /killSession garantizado en bloque finally
 */
export async function glpiRequest<T = unknown>(
  endpoint: string,
  options: GlpiRequestOptions = {}
): Promise<T> {
  const rawBaseUrl = process.env.GLPI_API_URL;
  const appToken = process.env.GLPI_APP_TOKEN;
  const userToken = process.env.GLPI_USER_TOKEN;

  if (!rawBaseUrl || !appToken || !userToken) {
    throw new Error(
      "Configuración incompleta de GLPI: verifique GLPI_API_URL, GLPI_APP_TOKEN y GLPI_USER_TOKEN en las variables de entorno."
    );
  }

  const baseUrl = rawBaseUrl.replace(/\/+$/, "");
  const normalizedEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  const method: GlpiHttpMethod = options.method ?? "GET";

  let sessionToken: string | null = null;

  try {
    // 1. Iniciar sesión en GLPI
    const initResponse = await fetch(`${baseUrl}/initSession`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "App-Token": appToken,
        Authorization: `user_token ${userToken}`,
      },
      cache: "no-store",
    });

    if (!initResponse.ok) {
      const errorBody = await initResponse.text().catch(() => "");
      throw new Error(
        `Error al iniciar sesión en GLPI (${initResponse.status}): ${errorBody || initResponse.statusText}`
      );
    }

    const initData = (await initResponse.json()) as { session_token?: string };
    if (!initData?.session_token) {
      throw new Error("GLPI no devolvió un session_token válido en /initSession.");
    }

    sessionToken = initData.session_token;

    // 2. Ejecutar la petición principal con Session-Token
    const requestHeaders: Record<string, string> = {
      "Content-Type": "application/json",
      "App-Token": appToken,
      "Session-Token": sessionToken,
      ...options.headers,
    };

    const response = await fetch(`${baseUrl}${normalizedEndpoint}`, {
      method,
      headers: requestHeaders,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      cache: "no-store",
    });

    if (!response.ok) {
      const errorBody = await response.text().catch(() => "");
      throw new Error(
        `Error en petición GLPI [${method} ${normalizedEndpoint}] (${response.status}): ${
          errorBody || response.statusText
        }`
      );
    }

    if (response.status === 204) {
      return {} as T;
    }

    return (await response.json()) as T;
  } finally {
    // 3. Cerrar sesión siempre en el bloque finally
    if (sessionToken) {
      try {
        await fetch(`${baseUrl}/killSession`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            "App-Token": appToken,
            "Session-Token": sessionToken,
          },
          cache: "no-store",
        });
      } catch (killError) {
        console.error("[GLPI] Error al cerrar sesión en /killSession:", killError);
      }
    }
  }
}

/**
 * Helpers de conveniencia para operaciones comunes en GLPI
 */
export const glpiClient = {
  get: <T = unknown>(endpoint: string, headers?: Record<string, string>) =>
    glpiRequest<T>(endpoint, { method: "GET", headers }),

  post: <T = unknown>(endpoint: string, body: unknown, headers?: Record<string, string>) =>
    glpiRequest<T>(endpoint, { method: "POST", body, headers }),

  put: <T = unknown>(endpoint: string, body: unknown, headers?: Record<string, string>) =>
    glpiRequest<T>(endpoint, { method: "PUT", body, headers }),
};
