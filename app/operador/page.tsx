"use client";

import React, { useEffect, useState, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import type { GlpiTicket } from "@/lib/glpi";

const GLPI_STATUS_MAP: Record<
  number,
  { label: string; badgeClass: string; isOpen: boolean }
> = {
  1: {
    label: "Nuevo",
    badgeClass: "bg-[#00E5FF]/15 text-[#00E5FF] border-[#00E5FF]/40",
    isOpen: true,
  },
  2: {
    label: "En curso (Asignado)",
    badgeClass: "bg-blue-500/20 text-blue-300 border-blue-500/40",
    isOpen: true,
  },
  3: {
    label: "Planificado",
    badgeClass: "bg-indigo-500/20 text-indigo-300 border-indigo-500/40",
    isOpen: true,
  },
  4: {
    label: "En espera",
    badgeClass: "bg-amber-500/20 text-amber-300 border-amber-500/40",
    isOpen: true,
  },
  5: {
    label: "Resuelto",
    badgeClass: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
    isOpen: false,
  },
  6: {
    label: "Cerrado",
    badgeClass: "bg-slate-700/40 text-slate-400 border-slate-600/40",
    isOpen: false,
  },
};

const URGENCY_MAP: Record<number, { label: string; className: string }> = {
  1: {
    label: "1 • Muy Baja",
    className: "bg-slate-800 text-slate-300 border-slate-700",
  },
  2: {
    label: "2 • Baja",
    className: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  },
  3: {
    label: "3 • Media",
    className: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  },
  4: {
    label: "4 • Alta",
    className: "bg-orange-500/20 text-orange-300 border-orange-500/40",
  },
  5: {
    label: "5 • Crítica",
    className: "bg-red-500/20 text-red-300 border-red-500/50 animate-pulse",
  },
};

function decodeHtmlEntities(text: string): string {
  if (!text) return "";
  return text
    .replace(/&#60;/g, "<")
    .replace(/&#62;/g, ">")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export default function OperadorConsolePage() {
  const [tickets, setTickets] = useState<GlpiTicket[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [takingTicketId, setTakingTicketId] = useState<number | null>(null);
  const [onlyOpen, setOnlyOpen] = useState(true);
  const [rolOperador, setRolOperador] = useState<
    "Técnico Sinergia" | "Partner Externo"
  >("Técnico Sinergia");
  const [selectedTicket, setSelectedTicket] = useState<GlpiTicket | null>(null);

  const fetchTickets = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/tickets", {
        method: "GET",
        cache: "no-store",
      });
      const data = await response.json();

      if (!response.ok || !data.ok) {
        throw new Error(
          data?.error || "No se pudo obtener la lista de tickets desde GLPI."
        );
      }

      setTickets(Array.isArray(data.tickets) ? data.tickets : []);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Error de conexión con el servidor GLPI.";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchTickets();
  }, [fetchTickets]);

  const handleTomarTicket = async (ticket: GlpiTicket, openRemote: boolean) => {
    setTakingTicketId(ticket.id);
    try {
      const response = await fetch("/api/tickets", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticket_id: ticket.id,
          status: 2, // 2 = En curso (Asignado)
          operador: rolOperador,
        }),
      });

      const data = await response.json();
      if (!response.ok || !data?.ok) {
        throw new Error(data?.error || "No se pudo asignar el ticket.");
      }

      setTickets((prev) =>
        prev.map((t) => (t.id === ticket.id ? { ...t, status: 2 } : t))
      );

      if (selectedTicket?.id === ticket.id) {
        setSelectedTicket({ ...selectedTicket, status: 2 });
      }

      if (openRemote) {
        window.open(
          "https://remoto.sinergiadigital.tech",
          "_blank",
          "noopener,noreferrer"
        );
      }
    } catch (err) {
      alert(
        err instanceof Error
          ? err.message
          : "Ocurrió un error al tomar el ticket."
      );
    } finally {
      setTakingTicketId(null);
    }
  };

  const visibleTickets = tickets.filter((ticket) => {
    if (!onlyOpen) return true;
    const statusInfo = GLPI_STATUS_MAP[ticket.status] ?? { isOpen: true };
    return statusInfo.isOpen;
  });

  const openCount = tickets.filter(
    (t) => (GLPI_STATUS_MAP[t.status]?.isOpen ?? true) === true
  ).length;
  const criticalCount = visibleTickets.filter(
    (t) => Number(t.urgency) >= 4
  ).length;

  return (
    <div className="flex-1 bg-[#040811] text-slate-100 relative overflow-x-hidden">
      {/* Retícula de Centro de Datos */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div
          className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #00E5FF 1px, transparent 1px), linear-gradient(to bottom, #00E5FF 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />
        <div className="absolute -top-32 right-1/4 w-[520px] h-[300px] bg-[#00E5FF]/10 blur-[140px] rounded-full" />
      </div>

      <main className="relative z-10 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
        {/* Cabecera NOC del Portal Técnico / Partners */}
        <section className="rounded-3xl bg-gradient-to-r from-[#0A1628] via-[#071224] to-[#050B14] border border-cyan-500/25 p-6 sm:p-8 shadow-[0_0_50px_rgba(0,0,0,0.7)] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <div className="bg-white px-4 py-2 rounded-2xl border border-cyan-400/40 shadow-[0_0_24px_rgba(0,229,255,0.2)] w-fit shrink-0">
              <Image
                src="/images/logo-sinergia.png"
                alt="Sinergia Digital"
                width={150}
                height={56}
                priority
                className="h-11 w-auto object-contain"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Nodos Activos
                </span>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase px-2.5 py-0.5 rounded-full bg-[#00E5FF]/15 text-[#00E5FF] border border-[#00E5FF]/30">
                  GLPI API • RANGE 0-20
                </span>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase px-2.5 py-0.5 rounded-full bg-blue-500/15 text-blue-300 border border-blue-500/30">
                  Soporte Remoto Encriptado
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                Consola Operativa de Ingeniería &amp; Red de Partners
              </h1>
              <p className="text-xs sm:text-sm text-slate-400">
                Despacho técnico en tiempo real, toma de folios GLPI y conexión
                directa a nodos remotos de Sinergia Digital.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Selector de Perfil Operativo */}
            <div className="flex items-center bg-[#050B14] p-1 rounded-xl border border-slate-800">
              {(["Técnico Sinergia", "Partner Externo"] as const).map((rol) => (
                <button
                  key={rol}
                  type="button"
                  onClick={() => setRolOperador(rol)}
                  className={`text-xs font-semibold px-3.5 py-2 rounded-lg transition-all cursor-pointer ${
                    rolOperador === rol
                      ? "bg-[#00E5FF] text-[#050B14] font-bold shadow"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {rol}
                </button>
              ))}
            </div>

            <a
              href="https://remoto.sinergiadigital.tech"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl text-xs sm:text-sm font-bold text-[#050B14] bg-gradient-to-r from-[#00E5FF] to-cyan-400 hover:from-cyan-300 hover:to-[#00E5FF] shadow-[0_0_25px_rgba(0,229,255,0.4)] hover:shadow-[0_0_35px_rgba(0,229,255,0.65)] transition-all"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                />
              </svg>
              <span>Abrir Consola Remota</span>
            </a>
          </div>
        </section>

        {/* Smartcards de Métricas y Controles de Cola */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div className="rounded-2xl bg-[#0A1628]/90 border border-cyan-500/25 hover:border-[#00E5FF]/70 hover:shadow-[0_0_30px_rgba(0,229,255,0.15)] transition-all p-5 flex items-center justify-between">
            <div>
              <span className="text-xs font-mono uppercase text-slate-400">
                Tickets Abiertos (Rango 0-20)
              </span>
              <div className="text-3xl font-extrabold text-white mt-1">
                {openCount}
              </div>
              <span className="text-[11px] font-mono text-[#00E5FF] mt-1 block">
                Mesa de Ayuda GLPI Operativa
              </span>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-[#00E5FF]/10 border border-[#00E5FF]/30 flex items-center justify-center text-[#00E5FF]">
              <svg
                className="w-6 h-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                />
              </svg>
            </div>
          </div>

          <div className="rounded-2xl bg-[#0A1628]/90 border border-red-500/25 hover:border-red-400/70 hover:shadow-[0_0_30px_rgba(239,68,68,0.15)] transition-all p-5 flex items-center justify-between">
            <div>
              <span className="text-xs font-mono uppercase text-slate-400">
                Prioridad Alta / Crítica (SLA)
              </span>
              <div className="text-3xl font-extrabold text-red-400 mt-1">
                {criticalCount}
              </div>
              <span className="text-[11px] font-mono text-red-300/80 mt-1 block">
                Atención inmediata requerida
              </span>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-400">
              <svg
                className="w-6 h-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
            </div>
          </div>

          <div className="rounded-2xl bg-[#0A1628]/90 border border-cyan-500/20 hover:border-cyan-400/60 transition-all p-5 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase text-slate-400">
                Sincronización de Bandeja
              </span>
              <button
                type="button"
                onClick={() => void fetchTickets()}
                disabled={isLoading}
                className="text-xs font-bold text-[#00E5FF] hover:underline flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <svg
                  className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  />
                </svg>
                Refrescar GLPI
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setOnlyOpen(true)}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                  onlyOpen
                    ? "bg-[#00E5FF]/15 text-[#00E5FF] border-[#00E5FF]/40"
                    : "bg-[#050B14] text-slate-400 border-slate-800"
                }`}
              >
                Activos ({openCount})
              </button>
              <button
                type="button"
                onClick={() => setOnlyOpen(false)}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                  !onlyOpen
                    ? "bg-[#00E5FF]/15 text-[#00E5FF] border-[#00E5FF]/40"
                    : "bg-[#050B14] text-slate-400 border-slate-800"
                }`}
              >
                Histórico ({tickets.length})
              </button>
            </div>
          </div>
        </div>

        {/* Estado de Error */}
        {error && (
          <div className="rounded-2xl bg-red-950/50 border border-red-500/40 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-red-200">
                Alerta de Comunicación con Nodo GLPI
              </h3>
              <p className="text-xs text-red-300/90">{error}</p>
            </div>
            <button
              type="button"
              onClick={() => void fetchTickets()}
              className="px-4 py-2.5 rounded-xl text-xs font-bold bg-red-500/20 hover:bg-red-500/30 text-red-200 border border-red-400/40 transition-colors shrink-0 cursor-pointer"
            >
              Reintentar Sincronización
            </button>
          </div>
        )}

        {/* Listado de Tickets como Smartcards */}
        {isLoading ? (
          <div className="rounded-3xl bg-[#0A1628] border border-cyan-500/20 p-14 flex flex-col items-center justify-center gap-3">
            <div className="w-10 h-10 border-2 border-[#00E5FF] border-t-transparent rounded-full animate-spin" />
            <p className="text-sm text-slate-300 font-mono">
              Sincronizando órdenes de servicio desde GLPI (GET
              /Ticket?range=0-20)...
            </p>
          </div>
        ) : visibleTickets.length === 0 ? (
          <div className="rounded-3xl bg-[#0A1628] border border-slate-800 p-12 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#00E5FF]/10 border border-[#00E5FF]/30 mx-auto flex items-center justify-center text-[#00E5FF]">
              <svg
                className="w-6 h-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>
            <h3 className="text-lg font-bold text-white">
              Sin tickets pendientes en la cola operativa
            </h3>
            <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto">
              Todos los incidentes del rango actual han sido atendidos. Puedes
              actualizar la bandeja o volver al portal principal.
            </p>
            <div>
              <Link
                href="/"
                className="inline-flex items-center gap-2 text-xs font-bold text-[#00E5FF] hover:underline"
              >
                ← Volver al Centro de Diagnóstico
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {visibleTickets.map((ticket) => {
              const statusInfo = GLPI_STATUS_MAP[ticket.status] ?? {
                label: `Estado #${ticket.status}`,
                badgeClass: "bg-slate-800 text-slate-300 border-slate-700",
                isOpen: true,
              };
              const urgencyInfo =
                URGENCY_MAP[ticket.urgency] ?? URGENCY_MAP[3];
              const cleanContent = decodeHtmlEntities(ticket.content);
              const isTaking = takingTicketId === ticket.id;

              return (
                <article
                  key={ticket.id}
                  className="group rounded-2xl bg-[#0A1628]/95 border border-cyan-500/20 hover:border-[#00E5FF] hover:shadow-[0_0_35px_rgba(0,229,255,0.16)] p-5 sm:p-6 transition-all duration-300 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                >
                  <div className="space-y-2.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold px-3 py-1 rounded-lg bg-[#050B14] text-[#00E5FF] border border-cyan-500/35">
                        FOLIO #{ticket.id}
                      </span>

                      <span
                        className={`text-xs font-semibold px-2.5 py-1 rounded-lg border ${statusInfo.badgeClass}`}
                      >
                        {statusInfo.label}
                      </span>

                      <span
                        className={`text-xs font-semibold px-2.5 py-1 rounded-lg border ${urgencyInfo.className}`}
                      >
                        Urgencia {urgencyInfo.label}
                      </span>

                      {ticket.date && (
                        <span className="text-xs text-slate-400 font-mono ml-auto lg:ml-2">
                          {ticket.date}
                        </span>
                      )}
                    </div>

                    <h2 className="text-base sm:text-lg font-bold text-white group-hover:text-[#00E5FF] transition-colors truncate">
                      {ticket.name || `Orden de Soporte #${ticket.id}`}
                    </h2>

                    <p className="text-xs sm:text-sm text-slate-300 line-clamp-2 leading-relaxed">
                      {cleanContent || "Sin descripción técnica adjunta."}
                    </p>
                  </div>

                  {/* Acciones operativas */}
                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-800/80">
                    <button
                      type="button"
                      onClick={() => setSelectedTicket(ticket)}
                      className="px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-[#050B14] hover:bg-slate-900 text-slate-200 border border-slate-700 hover:border-cyan-500/40 transition-colors cursor-pointer"
                    >
                      Expediente
                    </button>

                    <button
                      type="button"
                      disabled={isTaking}
                      onClick={() => void handleTomarTicket(ticket, false)}
                      className="px-4 py-2.5 rounded-xl text-xs font-bold bg-blue-600/20 hover:bg-blue-600/35 text-cyan-300 border border-cyan-500/40 transition-all cursor-pointer disabled:opacity-50"
                    >
                      {isTaking
                        ? "Asignando..."
                        : ticket.status === 2
                        ? "Reasignar Folio"
                        : "Tomar Ticket"}
                    </button>

                    <button
                      type="button"
                      disabled={isTaking}
                      onClick={() => void handleTomarTicket(ticket, true)}
                      className="px-4 py-2.5 rounded-xl text-xs font-bold text-[#050B14] bg-gradient-to-r from-[#00E5FF] to-cyan-400 hover:from-cyan-300 hover:to-[#00E5FF] shadow-[0_0_20px_rgba(0,229,255,0.35)] transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <span>Tomar + Conectar Remoto</span>
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2.2}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                        />
                      </svg>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Modal de Detalle del Ticket */}
      {selectedTicket && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0A1628] border border-cyan-500/40 rounded-3xl max-w-2xl w-full p-6 sm:p-7 space-y-5 shadow-[0_0_60px_rgba(0,229,255,0.22)] max-h-[90vh] flex flex-col">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-800">
              <div>
                <span className="text-xs font-mono text-[#00E5FF]">
                  EXPEDIENTE TÉCNICO GLPI #{selectedTicket.id} • OPERADOR:{" "}
                  {rolOperador.toUpperCase()}
                </span>
                <h3 className="text-lg sm:text-xl font-bold text-white mt-0.5">
                  {selectedTicket.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTicket(null)}
                className="p-2 rounded-xl bg-[#050B14] text-slate-400 hover:text-white border border-slate-800 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="overflow-y-auto flex-1 rounded-2xl bg-[#050B14] border border-slate-800 p-4 text-xs sm:text-sm text-slate-200 whitespace-pre-wrap font-mono leading-relaxed">
              {decodeHtmlEntities(selectedTicket.content) ||
                "Sin contenido detallado."}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-2">
              <a
                href="https://remoto.sinergiadigital.tech"
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-3 rounded-xl text-xs font-bold text-center bg-[#050B14] hover:bg-slate-900 text-[#00E5FF] border border-cyan-500/40 transition-colors"
              >
                Abrir remoto.sinergiadigital.tech
              </a>
              <button
                type="button"
                onClick={() => void handleTomarTicket(selectedTicket, true)}
                className="px-5 py-3 rounded-xl text-xs font-bold text-[#050B14] bg-gradient-to-r from-[#00E5FF] to-cyan-400 hover:from-cyan-300 hover:to-[#00E5FF] cursor-pointer"
              >
                Tomar Ticket y Conectar Ahora
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
