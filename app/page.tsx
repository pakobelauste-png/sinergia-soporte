"use client";

import React, { useState, useRef, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface TriajeResult {
  listo_para_ticket: true;
  titulo: string;
  resumen_tecnico: string;
  categoria: "Redes" | "Correo" | "Equipos" | "Servidores";
  urgencia: number;
  modalidad: "remoto" | "sitio";
}

interface TicketCreado {
  ticket_id: number;
  download_agent_url: string;
}

const QUICK_PROBLEMS = [
  {
    label: "Caída de Red / Enlace Dedicado",
    prompt: "Tenemos pérdida de conectividad a Internet o intermitencia en la red local.",
  },
  {
    label: "Correo Corporativo / Microsoft 365",
    prompt: "Presentamos problemas para enviar o recibir correos corporativos.",
  },
  {
    label: "Estación de Trabajo / Endpoint",
    prompt: "Un equipo de cómputo presenta bloqueo, lentitud crítica o no inicia sistema.",
  },
  {
    label: "Servidores / Virtualización / NAS",
    prompt: "No tenemos acceso al servidor de aplicaciones o almacenamiento en red.",
  },
];

export default function SinergiaSoportePage() {
  const [activeMode, setActiveMode] = useState<"express" | "poliza">("express");

  // Estados del flujo de Diagnóstico SinergIA (/api/triaje)
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content:
        "Bienvenido al Centro de Diagnóstico SinergIA de Sinergia Digital. Describe brevemente la falla o incidente técnico que presentas para iniciar el protocolo de atención.",
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoadingTriaje, setIsLoadingTriaje] = useState(false);
  const [triajeError, setTriajeError] = useState<string | null>(null);
  const [triajeData, setTriajeData] = useState<TriajeResult | null>(null);

  // Estados del formulario de creación de ticket (/api/tickets/crear)
  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("");
  const [telefono, setTelefono] = useState("");
  const [empresa, setEmpresa] = useState("");
  const [isCreatingTicket, setIsCreatingTicket] = useState(false);
  const [ticketError, setTicketError] = useState<string | null>(null);
  const [ticketCreado, setTicketCreado] = useState<TicketCreado | null>(null);

  // Estados adicionales para la Smartcard 2: Clientes con Póliza y Corporativos
  const [codigoPoliza, setCodigoPoliza] = useState("");
  const [entidadCorporativa, setEntidadCorporativa] = useState("");
  const [contactoPoliza, setContactoPoliza] = useState("");
  const [correoPoliza, setCorreoPoliza] = useState("");
  const [telefonoPoliza, setTelefonoPoliza] = useState("");
  const [incidentePoliza, setIncidentePoliza] = useState("");
  const [categoriaPoliza, setCategoriaPoliza] = useState<
    "Servidores" | "Redes" | "Correo" | "Equipos"
  >("Servidores");
  const [entidadValidada, setEntidadValidada] = useState(false);

  const workspaceRef = useRef<HTMLDivElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoadingTriaje, triajeData, ticketCreado]);

  const handleSelectMode = (
    mode: "express" | "poliza",
    initialPrompt?: string
  ) => {
    setActiveMode(mode);
    setTimeout(() => {
      workspaceRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
      if (mode === "express") {
        inputRef.current?.focus();
      }
    }, 100);

    if (
      mode === "express" &&
      initialPrompt &&
      messages.length === 1 &&
      !isLoadingTriaje
    ) {
      void sendMessage(initialPrompt);
    }
  };

  const sendMessage = async (textToSend?: string) => {
    const content = (textToSend ?? input).trim();
    if (!content || isLoadingTriaje) return;

    const updatedMessages: ChatMessage[] = [
      ...messages,
      { role: "user", content },
    ];

    setMessages(updatedMessages);
    if (!textToSend) setInput("");
    setTriajeError(null);
    setIsLoadingTriaje(true);

    try {
      const response = await fetch("/api/triaje", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: updatedMessages }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data?.error ||
            "No fue posible establecer enlace con el motor SinergIA."
        );
      }

      if (data.reply) {
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: data.reply },
        ]);
      }

      if (data.listo_para_ticket === true) {
        setTriajeData({
          listo_para_ticket: true,
          titulo: data.titulo || "Incidente técnico reportado",
          resumen_tecnico:
            data.resumen_tecnico ||
            "Diagnóstico preliminar completado por SinergIA.",
          categoria: data.categoria || "Equipos",
          urgencia: Number(data.urgencia) || 3,
          modalidad: data.modalidad === "sitio" ? "sitio" : "remoto",
        });
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Error de comunicación con la Mesa de Ayuda Sinergia Digital.";
      setTriajeError(msg);
    } finally {
      setIsLoadingTriaje(false);
    }
  };

  const handleCrearTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!triajeData || isCreatingTicket) return;

    setTicketError(null);
    setIsCreatingTicket(true);

    try {
      const response = await fetch("/api/tickets/crear", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cliente: {
            nombre,
            email,
            telefono,
            empresa,
          },
          incidente: {
            titulo: triajeData.titulo,
            resumen_tecnico: triajeData.resumen_tecnico,
            categoria: triajeData.categoria,
            urgencia: triajeData.urgencia,
            modalidad: triajeData.modalidad,
          },
        }),
      });

      const data = await response.json();

      if (!response.ok || !data?.ok) {
        throw new Error(
          data?.error || "No se pudo registrar el folio en GLPI."
        );
      }

      setTicketCreado({
        ticket_id: data.ticket_id,
        download_agent_url: data.download_agent_url,
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Ocurrió un error al registrar tu orden de soporte.";
      setTicketError(msg);
    } finally {
      setIsCreatingTicket(false);
    }
  };

  const handleCrearTicketPoliza = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isCreatingTicket) return;

    setTicketError(null);
    setIsCreatingTicket(true);

    try {
      const response = await fetch("/api/tickets/crear", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cliente: {
            nombre: contactoPoliza,
            email: correoPoliza,
            telefono: telefonoPoliza,
            empresa: `${entidadCorporativa} (Póliza / ID: ${
              codigoPoliza || "SLA-CORP"
            })`,
          },
          incidente: {
            titulo: `[PÓLIZA PRIORITARIA] ${incidentePoliza.slice(0, 70)}`,
            resumen_tecnico: `Solicitud prioritaria de Cliente con Póliza Corporativa.\nEntidad: ${entidadCorporativa}\nID Póliza / Contrato: ${
              codigoPoliza || "Validación Corporativa"
            }\nDetalle del Incidente: ${incidentePoliza}`,
            categoria: categoriaPoliza,
            urgencia: 5,
            modalidad: "remoto",
          },
        }),
      });

      const data = await response.json();

      if (!response.ok || !data?.ok) {
        throw new Error(
          data?.error ||
            "No se pudo generar el ticket prioritario de póliza en GLPI."
        );
      }

      setTicketCreado({
        ticket_id: data.ticket_id,
        download_agent_url: data.download_agent_url,
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Error al procesar la solicitud prioritaria.";
      setTicketError(msg);
    } finally {
      setIsCreatingTicket(false);
    }
  };

  const handleReset = () => {
    setMessages([
      {
        role: "assistant",
        content:
          "Bienvenido al Centro de Diagnóstico SinergIA de Sinergia Digital. Describe brevemente la falla o incidente técnico que presentas para iniciar el protocolo de atención.",
      },
    ]);
    setTriajeData(null);
    setTicketCreado(null);
    setTriajeError(null);
    setTicketError(null);
    setInput("");
    setEntidadValidada(false);
  };

  const getUrgenciaBadge = (urgencia: number) => {
    if (urgencia >= 4) {
      return {
        label: `Prioridad Crítica (${urgencia}/5)`,
        classes: "bg-red-500/15 text-red-300 border-red-500/40",
      };
    }
    if (urgencia === 3) {
      return {
        label: `Prioridad Media (${urgencia}/5)`,
        classes: "bg-amber-500/15 text-amber-300 border-amber-500/40",
      };
    }
    return {
      label: `Prioridad Estándar (${urgencia}/5)`,
      classes: "bg-emerald-500/15 text-emerald-300 border-emerald-500/40",
    };
  };

  return (
    <div className="flex-1 bg-[#040811] text-slate-100 relative overflow-x-hidden">
      {/* Retícula e iluminación de Centro de Datos */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #00E5FF 1px, transparent 1px), linear-gradient(to bottom, #00E5FF 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[720px] h-[360px] bg-[#00E5FF]/10 blur-[150px] rounded-full" />
        <div className="absolute top-1/3 -right-40 w-[500px] h-[500px] bg-blue-600/10 blur-[160px] rounded-full" />
        <div className="absolute bottom-10 -left-40 w-[460px] h-[460px] bg-emerald-500/5 blur-[150px] rounded-full" />
      </div>

      <main className="relative z-10 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-10">
        {/* HERO CORPORATIVO ESTILO CENTRO DE DATOS */}
        <section className="rounded-3xl bg-gradient-to-br from-[#0A1628] via-[#071020] to-[#050B14] border border-cyan-500/25 p-6 sm:p-10 shadow-[0_0_60px_rgba(0,0,0,0.75)] relative overflow-hidden">
          <div className="absolute -right-20 -top-20 w-80 h-80 bg-[#00E5FF]/10 rounded-full blur-3xl pointer-events-none" />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-5">
              {/* Indicadores de estado de infraestructura en tiempo real */}
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-400/30 text-emerald-300 text-xs font-mono">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  Nodos Activos
                </span>
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#00E5FF]/10 border border-[#00E5FF]/30 text-[#00E5FF] text-xs font-mono">
                  <span className="w-2 h-2 rounded-full bg-[#00E5FF]" />
                  Mesa de Ayuda GLPI Operativa
                </span>
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/15 border border-blue-400/30 text-blue-300 text-xs font-mono">
                  <svg
                    className="w-3.5 h-3.5 text-blue-400"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2.2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                    />
                  </svg>
                  Soporte Remoto Encriptado
                </span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.12]">
                Centro de Operaciones &amp;{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#00E5FF] via-cyan-300 to-emerald-400">
                  Asistencia Técnica Crítica
                </span>
              </h1>

              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
                Plataforma oficial de respuesta inmediata de{" "}
                <strong className="text-white">Sinergia Digital</strong>.
                Diagnóstico automatizado mediante inteligencia operativa{" "}
                <span className="text-[#00E5FF] font-semibold">SinergIA</span>,
                orquestación directa de tickets en GLPI y despliegue de agentes
                remotos seguros en tiempo real.
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => handleSelectMode("express")}
                  className="group inline-flex items-center justify-center gap-3 px-6 py-4 rounded-2xl font-bold text-sm sm:text-base text-[#050B14] bg-gradient-to-r from-[#00E5FF] to-cyan-400 hover:from-cyan-300 hover:to-[#00E5FF] shadow-[0_0_30px_rgba(0,229,255,0.45)] hover:shadow-[0_0_40px_rgba(0,229,255,0.75)] transition-all cursor-pointer"
                >
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#050B14] opacity-75" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#050B14]" />
                  </span>
                  <span>Tengo un problema técnico</span>
                  <svg
                    className="w-5 h-5 transition-transform group-hover:translate-x-1"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2.4}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M13 7l5 5m0 0l-5 5m5-5H6"
                    />
                  </svg>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectMode("poliza")}
                  className="inline-flex items-center justify-center gap-2.5 px-5 py-4 rounded-2xl font-semibold text-sm text-cyan-200 bg-[#050B14]/80 hover:bg-[#050B14] border border-cyan-500/35 hover:border-[#00E5FF] transition-all cursor-pointer"
                >
                  <span>Acceso Clientes con Póliza</span>
                </button>

                <Link
                  href="/operador"
                  className="inline-flex items-center justify-center gap-2 px-5 py-4 rounded-2xl font-semibold text-sm text-slate-300 hover:text-white bg-[#050B14]/50 hover:bg-[#050B14] border border-slate-800 hover:border-cyan-500/40 transition-all"
                >
                  <span>Soy Partner / Técnico</span>
                </Link>
              </div>
            </div>

            {/* Panel lateral de identidad y telemetría NOC */}
            <div className="lg:col-span-4">
              <div className="rounded-2xl bg-[#050B14]/90 border border-cyan-500/25 p-5 space-y-4 shadow-inner">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3.5">
                  <div className="bg-white px-3.5 py-1.5 rounded-xl border border-cyan-400/40 shadow-sm">
                    <Image
                      src="/images/logo-sinergia.png"
                      alt="Sinergia Digital"
                      width={130}
                      height={48}
                      className="h-9 w-auto object-contain"
                    />
                  </div>
                  <span className="text-[11px] font-mono uppercase tracking-wider px-2.5 py-1 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                    SLA ACTIVO
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                  <div className="rounded-xl bg-[#0A1628] border border-slate-800/90 p-3">
                    <span className="text-slate-400 block text-[10px]">
                      TIEMPO DE TRIAJE
                    </span>
                    <span className="text-base font-bold text-[#00E5FF]">
                      &lt; 45 seg
                    </span>
                  </div>
                  <div className="rounded-xl bg-[#0A1628] border border-slate-800/90 p-3">
                    <span className="text-slate-400 block text-[10px]">
                      DISPONIBILIDAD NOC
                    </span>
                    <span className="text-base font-bold text-emerald-400">
                      99.98%
                    </span>
                  </div>
                  <div className="rounded-xl bg-[#0A1628] border border-slate-800/90 p-3">
                    <span className="text-slate-400 block text-[10px]">
                      CANAL REMOTO
                    </span>
                    <span className="text-sm font-bold text-white">
                      AES-256 / TLS
                    </span>
                  </div>
                  <div className="rounded-xl bg-[#0A1628] border border-slate-800/90 p-3">
                    <span className="text-slate-400 block text-[10px]">
                      MESA DE AYUDA
                    </span>
                    <span className="text-sm font-bold text-cyan-300">
                      GLPI Core
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* DOS CAMINOS CLAROS MEDIANTE SMARTCARDS CON HOVER GLOW */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <span className="text-xs font-mono uppercase tracking-widest text-[#00E5FF]">
                Arquitectura de Atención Dual
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-white mt-0.5">
                Selecciona tu Modalidad de Asistencia Técnica
              </h2>
            </div>
            <p className="text-xs font-mono text-slate-400">
              Conexión directa con ingenieros certificados de Sinergia Digital
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* SMARTCARD 1: Asistencia Inmediata (Personas y Pymes) */}
            <div
              id="soporte-express"
              onClick={() => handleSelectMode("express")}
              className={`group relative rounded-3xl p-6 sm:p-8 transition-all duration-300 cursor-pointer flex flex-col justify-between overflow-hidden ${
                activeMode === "express"
                  ? "bg-gradient-to-b from-[#0C1D36] to-[#081326] border-2 border-[#00E5FF] shadow-[0_0_45px_rgba(0,229,255,0.22)]"
                  : "bg-[#0A1628]/90 hover:bg-[#0C1B33] border border-cyan-500/25 hover:border-[#00E5FF]/80 hover:shadow-[0_0_40px_rgba(0,229,255,0.18)]"
              }`}
            >
              <div className="absolute -right-12 -top-12 w-44 h-44 bg-[#00E5FF]/10 rounded-full blur-3xl group-hover:bg-[#00E5FF]/20 transition-all pointer-events-none" />

              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider px-3 py-1 rounded-full bg-[#00E5FF]/15 text-[#00E5FF] border border-[#00E5FF]/40">
                    <span className="w-2 h-2 rounded-full bg-[#00E5FF] animate-pulse" />
                    Soporte Express On-Demand
                  </span>
                  {activeMode === "express" && (
                    <span className="text-xs font-mono font-bold text-emerald-400">
                      ● CANAL ACTIVO
                    </span>
                  )}
                </div>

                <h3 className="text-xl sm:text-2xl font-extrabold text-white group-hover:text-[#00E5FF] transition-colors">
                  Asistencia Inmediata (Personas y Pymes)
                </h3>

                <p className="text-sm text-slate-300 leading-relaxed">
                  Diagnóstico interactivo asistido por{" "}
                  <strong className="text-white">SinergIA</strong> en máximo 2
                  preguntas, generación instantánea de folio oficial en GLPI y
                  descarga del agente temporal de asistencia remota.
                </p>

                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 text-xs text-slate-300">
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#00E5FF]" />
                    Triaje inteligente SinergIA
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#00E5FF]" />
                    Sin contrato previo requerido
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#00E5FF]" />
                    Folio GLPI inmediato
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#00E5FF]" />
                    Atención remota o en sitio
                  </li>
                </ul>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-800/90 flex items-center justify-between">
                <span className="text-xs font-mono text-cyan-300">
                  Tiempo estimado de diagnóstico: 60s
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#00E5FF] group-hover:translate-x-1 transition-transform">
                  Iniciar Diagnóstico SinergIA →
                </span>
              </div>
            </div>

            {/* SMARTCARD 2: Clientes con Póliza y Corporativos */}
            <div
              id="polizas-empresariales"
              onClick={() => handleSelectMode("poliza")}
              className={`group relative rounded-3xl p-6 sm:p-8 transition-all duration-300 cursor-pointer flex flex-col justify-between overflow-hidden ${
                activeMode === "poliza"
                  ? "bg-gradient-to-b from-[#0C1D36] to-[#081326] border-2 border-emerald-400 shadow-[0_0_45px_rgba(16,185,129,0.22)]"
                  : "bg-[#0A1628]/90 hover:bg-[#0C1B33] border border-cyan-500/25 hover:border-emerald-400/80 hover:shadow-[0_0_40px_rgba(16,185,129,0.18)]"
              }`}
            >
              <div className="absolute -right-12 -top-12 w-44 h-44 bg-emerald-500/10 rounded-full blur-3xl group-hover:bg-emerald-500/20 transition-all pointer-events-none" />

              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/40">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    SLA Corporativo &amp; Misión Crítica
                  </span>
                  {activeMode === "poliza" && (
                    <span className="text-xs font-mono font-bold text-emerald-400">
                      ● CANAL ACTIVO
                    </span>
                  )}
                </div>

                <h3 className="text-xl sm:text-2xl font-extrabold text-white group-hover:text-emerald-300 transition-colors">
                  Clientes con Póliza y Corporativos
                </h3>

                <p className="text-sm text-slate-300 leading-relaxed">
                  Acceso directo con validación de entidad corporativa,
                  escalamiento Nivel 2/3 en GLPI con prioridad crítica y enlace
                  remoto prioritario para infraestructura, servidores y redes.
                </p>

                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 text-xs text-slate-300">
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    Validación rápida de Entidad
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    Despacho prioritario SLA
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    Conexión remota directa
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    Ingeniería Nivel 2 y Nivel 3
                  </li>
                </ul>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-800/90 flex items-center justify-between">
                <span className="text-xs font-mono text-emerald-300">
                  Atención Preferencial 24/7
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-emerald-300 group-hover:translate-x-1 transition-transform">
                  Validar Entidad y Conectar →
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* ÁREA DE TRABAJO DINÁMICA SEGÚN LA SMARTCARD SELECCIONADA */}
        <div ref={workspaceRef} className="space-y-8">
          {activeMode === "express" ? (
            <>
              {/* CONSOLA DE CHAT DE TRIAJE SINERGIA */}
              <section className="rounded-3xl bg-[#0A1628] border border-[#00E5FF]/40 shadow-[0_0_50px_rgba(0,229,255,0.12)] overflow-hidden flex flex-col">
                {/* Barra de título del Chat */}
                <div className="px-5 sm:px-6 py-4 bg-[#060E1B] border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-[#00E5FF]/15 border border-[#00E5FF]/40 flex items-center justify-center text-[#00E5FF]">
                      <svg
                        className="w-5 h-5"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
                        />
                      </svg>
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-sm sm:text-base font-bold text-white">
                          Consola de Diagnóstico Asistido SinergIA
                        </h2>
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          En Línea
                        </span>
                      </div>
                      <p className="text-xs text-slate-400">
                        Evaluación técnica automatizada en máximo 2 preguntas •
                        Sinergia Digital
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {(messages.length > 1 || triajeData || ticketCreado) && (
                      <button
                        type="button"
                        onClick={handleReset}
                        className="text-xs font-medium text-slate-300 hover:text-[#00E5FF] px-3.5 py-1.5 rounded-xl bg-[#050B14] border border-slate-800 hover:border-cyan-500/40 transition-colors cursor-pointer"
                      >
                        Reiniciar Diagnóstico
                      </button>
                    )}
                  </div>
                </div>

                {/* Botones rápidos de síntomas dentro de la consola */}
                <div className="px-5 sm:px-6 py-3 bg-[#050B14]/70 border-b border-slate-800/80 flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mr-1">
                    Síntomas frecuentes:
                  </span>
                  {QUICK_PROBLEMS.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => handleSelectMode("express", item.prompt)}
                      className="text-xs px-3 py-1.5 rounded-xl bg-[#0A1628] hover:bg-cyan-950/60 text-slate-300 hover:text-[#00E5FF] border border-slate-800 hover:border-[#00E5FF]/50 transition-all cursor-pointer"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                {/* Historial de Mensajes */}
                <div className="p-4 sm:p-6 space-y-4 max-h-[450px] overflow-y-auto bg-[#050B14]/45">
                  {messages.map((msg, idx) => {
                    const isUser = msg.role === "user";
                    return (
                      <div
                        key={idx}
                        className={`flex ${
                          isUser ? "justify-end" : "justify-start"
                        }`}
                      >
                        <div
                          className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3.5 text-sm leading-relaxed ${
                            isUser
                              ? "bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-br-xs shadow-md"
                              : "bg-[#0A1628] text-slate-100 border border-cyan-500/25 rounded-bl-xs shadow"
                          }`}
                        >
                          {!isUser && (
                            <div className="text-[11px] font-mono uppercase tracking-wider text-[#00E5FF] mb-1 flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#00E5FF]" />
                              Asistente Técnico Sinergia Digital
                            </div>
                          )}
                          <p className="whitespace-pre-line">{msg.content}</p>
                        </div>
                      </div>
                    );
                  })}

                  {isLoadingTriaje && (
                    <div className="flex justify-start">
                      <div className="bg-[#0A1628] border border-cyan-500/25 rounded-2xl rounded-bl-xs px-4 py-3 flex items-center gap-3">
                        <div className="flex gap-1">
                          <span className="w-2 h-2 rounded-full bg-[#00E5FF] animate-bounce" />
                          <span className="w-2 h-2 rounded-full bg-[#00E5FF] animate-bounce [animation-delay:150ms]" />
                          <span className="w-2 h-2 rounded-full bg-[#00E5FF] animate-bounce [animation-delay:300ms]" />
                        </div>
                        <span className="text-xs font-mono text-slate-300">
                          SinergIA procesando telemetría del incidente...
                        </span>
                      </div>
                    </div>
                  )}

                  {triajeError && (
                    <div className="rounded-xl bg-red-950/50 border border-red-500/40 p-3.5 text-xs sm:text-sm text-red-200 flex items-center justify-between gap-3">
                      <span>{triajeError}</span>
                      <button
                        type="button"
                        onClick={() => setTriajeError(null)}
                        className="text-xs underline text-red-300 hover:text-white shrink-0"
                      >
                        Cerrar
                      </button>
                    </div>
                  )}

                  <div ref={chatEndRef} />
                </div>

                {/* Input de envío */}
                {!ticketCreado && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void sendMessage();
                    }}
                    className="p-3.5 sm:p-4 bg-[#060E1B] border-t border-slate-800 flex items-center gap-2.5"
                  >
                    <input
                      ref={inputRef}
                      type="text"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      disabled={isLoadingTriaje}
                      placeholder={
                        triajeData
                          ? "Diagnóstico completado. Puedes añadir una nota o confirmar tu ticket abajo..."
                          : "Describe tu incidente técnico aquí (ej. No tenemos salida a Internet en la red principal)..."
                      }
                      className="flex-1 bg-[#050B14] text-sm text-white placeholder-slate-500 px-4 py-3.5 rounded-xl border border-slate-800 focus:outline-none focus:border-[#00E5FF] transition-colors"
                    />
                    <button
                      type="submit"
                      disabled={!input.trim() || isLoadingTriaje}
                      className="px-6 py-3.5 rounded-xl font-bold text-sm bg-[#00E5FF] text-[#050B14] hover:bg-cyan-300 disabled:opacity-40 disabled:pointer-events-none transition-all cursor-pointer shrink-0"
                    >
                      Enviar
                    </button>
                  </form>
                )}
              </section>

              {/* TARJETA DE CONFIRMACIÓN Y FORMULARIO RÁPIDO CUANDO listo_para_ticket === true */}
              {triajeData && !ticketCreado && (
                <section className="rounded-3xl bg-gradient-to-b from-[#0A1628] to-[#071224] border-2 border-[#00E5FF]/70 p-6 sm:p-8 shadow-[0_0_50px_rgba(0,229,255,0.2)] space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
                    <div>
                      <span className="text-xs font-mono uppercase tracking-wider text-[#00E5FF] block">
                        Dictamen Técnico SinergIA Completado
                      </span>
                      <h3 className="text-xl font-bold text-white mt-0.5">
                        Confirmación de Orden de Soporte GLPI
                      </h3>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold px-3 py-1 rounded-full bg-blue-500/15 text-blue-300 border border-blue-500/30">
                        Categoría: {triajeData.categoria}
                      </span>
                      <span
                        className={`text-xs font-semibold px-3 py-1 rounded-full border ${
                          getUrgenciaBadge(triajeData.urgencia).classes
                        }`}
                      >
                        {getUrgenciaBadge(triajeData.urgencia).label}
                      </span>
                      <span className="text-xs font-semibold px-3 py-1 rounded-full bg-cyan-500/15 text-[#00E5FF] border border-cyan-500/30 uppercase">
                        Modalidad: {triajeData.modalidad}
                      </span>
                    </div>
                  </div>

                  {/* Resumen técnico detectado */}
                  <div className="rounded-2xl bg-[#050B14]/90 border border-slate-800 p-4 space-y-2">
                    <div className="text-xs text-slate-400 font-mono">
                      RESUMEN DE INGENIERÍA:
                    </div>
                    <div className="text-base font-bold text-white">
                      {triajeData.titulo}
                    </div>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      {triajeData.resumen_tecnico}
                    </p>
                  </div>

                  {/* Formulario rápido del cliente */}
                  <form onSubmit={handleCrearTicket} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1.5">
                          Nombre completo *
                        </label>
                        <input
                          type="text"
                          required
                          value={nombre}
                          onChange={(e) => setNombre(e.target.value)}
                          placeholder="Ej. Ing. Roberto Sánchez"
                          className="w-full bg-[#050B14] text-sm text-white px-4 py-3 rounded-xl border border-slate-700 focus:outline-none focus:border-[#00E5FF]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1.5">
                          Correo electrónico *
                        </label>
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="contacto@empresa.com"
                          className="w-full bg-[#050B14] text-sm text-white px-4 py-3 rounded-xl border border-slate-700 focus:outline-none focus:border-[#00E5FF]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1.5">
                          Teléfono / WhatsApp *
                        </label>
                        <input
                          type="tel"
                          required
                          value={telefono}
                          onChange={(e) => setTelefono(e.target.value)}
                          placeholder="+52 55 0000 0000"
                          className="w-full bg-[#050B14] text-sm text-white px-4 py-3 rounded-xl border border-slate-700 focus:outline-none focus:border-[#00E5FF]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1.5">
                          Empresa{" "}
                          <span className="text-slate-500 font-normal">
                            (Opcional)
                          </span>
                        </label>
                        <input
                          type="text"
                          value={empresa}
                          onChange={(e) => setEmpresa(e.target.value)}
                          placeholder="Razón social o sucursal"
                          className="w-full bg-[#050B14] text-sm text-white px-4 py-3 rounded-xl border border-slate-700 focus:outline-none focus:border-[#00E5FF]"
                        />
                      </div>
                    </div>

                    {ticketError && (
                      <div className="rounded-xl bg-red-950/60 border border-red-500/40 p-3.5 text-xs sm:text-sm text-red-200">
                        {ticketError}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={isCreatingTicket}
                      className="w-full py-4 px-6 rounded-2xl font-bold text-base text-[#050B14] bg-gradient-to-r from-[#00E5FF] to-cyan-400 hover:from-cyan-300 hover:to-[#00E5FF] shadow-[0_0_28px_rgba(0,229,255,0.45)] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      {isCreatingTicket ? (
                        <>
                          <span className="w-4 h-4 border-2 border-[#050B14] border-t-transparent rounded-full animate-spin" />
                          <span>
                            Registrando Folio Oficial en Mesa de Ayuda GLPI...
                          </span>
                        </>
                      ) : (
                        <>
                          <span>Generar Ticket de Soporte</span>
                          <svg
                            className="w-5 h-5"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2.3}
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                            />
                          </svg>
                        </>
                      )}
                    </button>
                  </form>
                </section>
              )}
            </>
          ) : (
            /* PANEL DE CLIENTES CON PÓLIZA Y CORPORATIVOS */
            !ticketCreado && (
              <section className="rounded-3xl bg-gradient-to-b from-[#0A1628] to-[#06101E] border-2 border-emerald-400/50 p-6 sm:p-8 shadow-[0_0_50px_rgba(16,185,129,0.15)] space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-800">
                  <div>
                    <span className="text-xs font-mono uppercase tracking-widest text-emerald-400 block">
                      Canal Corporativo Directo • SLA Prioritario
                    </span>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-white mt-0.5">
                      Validación de Entidad &amp; Conexión Remota Prioritaria
                    </h2>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      Urgencia Nivel 5 Asignada Automáticamente
                    </span>
                  </div>
                </div>

                {/* Paso 1: Validación de Entidad y Acceso Directo */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-7">
                    <form
                      onSubmit={handleCrearTicketPoliza}
                      className="space-y-4"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-medium text-slate-300 mb-1.5">
                            Entidad Corporativa / Empresa *
                          </label>
                          <input
                            type="text"
                            required
                            value={entidadCorporativa}
                            onChange={(e) => {
                              setEntidadCorporativa(e.target.value);
                              if (e.target.value.trim().length > 2) {
                                setEntidadValidada(true);
                              }
                            }}
                            placeholder="Ej. Grupo Industrial del Norte S.A."
                            className="w-full bg-[#050B14] text-sm text-white px-4 py-3 rounded-xl border border-slate-700 focus:outline-none focus:border-emerald-400"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-300 mb-1.5">
                            ID de Póliza / Contrato SLA
                          </label>
                          <input
                            type="text"
                            value={codigoPoliza}
                            onChange={(e) => setCodigoPoliza(e.target.value)}
                            placeholder="Ej. SD-POL-2026 (o RFC)"
                            className="w-full bg-[#050B14] text-sm text-white px-4 py-3 rounded-xl border border-slate-700 focus:outline-none focus:border-emerald-400"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-300 mb-1.5">
                            Responsable / Solicitante *
                          </label>
                          <input
                            type="text"
                            required
                            value={contactoPoliza}
                            onChange={(e) => setContactoPoliza(e.target.value)}
                            placeholder="Nombre del contacto autorizado"
                            className="w-full bg-[#050B14] text-sm text-white px-4 py-3 rounded-xl border border-slate-700 focus:outline-none focus:border-emerald-400"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-300 mb-1.5">
                            Teléfono Directo / Extensión *
                          </label>
                          <input
                            type="tel"
                            required
                            value={telefonoPoliza}
                            onChange={(e) => setTelefonoPoliza(e.target.value)}
                            placeholder="+52 55 0000 0000"
                            className="w-full bg-[#050B14] text-sm text-white px-4 py-3 rounded-xl border border-slate-700 focus:outline-none focus:border-emerald-400"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-300 mb-1.5">
                            Correo Corporativo *
                          </label>
                          <input
                            type="email"
                            required
                            value={correoPoliza}
                            onChange={(e) => setCorreoPoliza(e.target.value)}
                            placeholder="ti@corporativo.com"
                            className="w-full bg-[#050B14] text-sm text-white px-4 py-3 rounded-xl border border-slate-700 focus:outline-none focus:border-emerald-400"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-300 mb-1.5">
                            Infraestructura Afectada *
                          </label>
                          <select
                            value={categoriaPoliza}
                            onChange={(e) =>
                              setCategoriaPoliza(
                                e.target.value as
                                  | "Servidores"
                                  | "Redes"
                                  | "Correo"
                                  | "Equipos"
                              )
                            }
                            className="w-full bg-[#050B14] text-sm text-white px-4 py-3 rounded-xl border border-slate-700 focus:outline-none focus:border-emerald-400"
                          >
                            <option value="Servidores">
                              Servidores / Clusters / Virtualización
                            </option>
                            <option value="Redes">
                              Redes / Firewalls / Enlaces VPN
                            </option>
                            <option value="Correo">
                              Correo Corporativo / Directorio Activo
                            </option>
                            <option value="Equipos">
                              Endpoints / Estaciones Críticas
                            </option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1.5">
                          Descripción ejecutiva del incidente crítico *
                        </label>
                        <textarea
                          rows={3}
                          required
                          value={incidentePoliza}
                          onChange={(e) => setIncidentePoliza(e.target.value)}
                          placeholder="Indica el nodo, servidor, segmento de red o servicio afectado para asignación directa a Ingeniería Nivel 2/3..."
                          className="w-full bg-[#050B14] text-sm text-white px-4 py-3 rounded-xl border border-slate-700 focus:outline-none focus:border-emerald-400"
                        />
                      </div>

                      {ticketError && (
                        <div className="rounded-xl bg-red-950/60 border border-red-500/40 p-3.5 text-xs sm:text-sm text-red-200">
                          {ticketError}
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={isCreatingTicket}
                        className="w-full py-4 px-6 rounded-2xl font-bold text-base text-[#050B14] bg-gradient-to-r from-emerald-400 via-cyan-300 to-[#00E5FF] hover:from-emerald-300 hover:to-cyan-300 shadow-[0_0_28px_rgba(16,185,129,0.4)] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                      >
                        {isCreatingTicket ? (
                          <>
                            <span className="w-4 h-4 border-2 border-[#050B14] border-t-transparent rounded-full animate-spin" />
                            <span>
                              Validando Entidad y Abriendo Folio Prioritario
                              GLPI...
                            </span>
                          </>
                        ) : (
                          <>
                            <span>
                              Generar Ticket Prioritario y Habilitar Agente
                              Remoto
                            </span>
                          </>
                        )}
                      </button>
                    </form>
                  </div>

                  {/* Tarjeta lateral de Estado de Entidad y Canal Directo */}
                  <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl bg-[#050B14] border border-slate-800 p-5 sm:p-6 space-y-5">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono uppercase text-slate-400">
                          Estado de Validación
                        </span>
                        <span
                          className={`text-xs font-mono px-2.5 py-0.5 rounded-full border ${
                            entidadValidada
                              ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/40"
                              : "bg-slate-800 text-slate-400 border-slate-700"
                          }`}
                        >
                          {entidadValidada
                            ? "ENTIDAD VERIFICADA"
                            : "ESPERANDO DATOS"}
                        </span>
                      </div>

                      <h3 className="text-base font-bold text-white">
                        Protocolo de Despacho Corporativo Sinergia Digital
                      </h3>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        Los tickets emitidos desde esta consola ingresan con
                        prioridad crítica a la bandeja de Ingeniería de
                        Sinergia Digital en GLPI y habilitan al instante el
                        descargable del asistente remoto encriptado.
                      </p>
                    </div>

                    <div className="rounded-xl bg-[#0A1628] border border-cyan-500/20 p-4 space-y-2.5 text-xs">
                      <div className="font-mono text-[#00E5FF] font-semibold">
                        ¿Requiere asistencia telefónica inmediata del NOC?
                      </div>
                      <p className="text-slate-300">
                        Línea directa para administradores de TI y clientes con
                        póliza vigente:
                      </p>
                      <a
                        href="https://wa.me/525597537370"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 font-mono font-bold text-white hover:text-[#00E5FF] transition-colors"
                      >
                        <span>+52 55 9753 7370 (WhatsApp / NOC CDMX)</span>
                        <span>→</span>
                      </a>
                    </div>
                  </div>
                </div>
              </section>
            )
          )}

          {/* TARJETA DE ÉXITO CON FOLIO GLPI Y DESCARGA DE AGENTE MESHCENTRAL */}
          {ticketCreado && (
            <section className="rounded-3xl bg-gradient-to-b from-[#0A1628] to-[#061522] border-2 border-emerald-400/70 p-6 sm:p-9 shadow-[0_0_55px_rgba(0,229,255,0.22)] space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-800">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center text-emerald-300 shrink-0">
                    <svg
                      className="w-8 h-8"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2.2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                  </div>
                  <div>
                    <span className="text-xs font-mono uppercase tracking-wider text-emerald-400">
                      Orden de Servicio Registrada en GLPI
                    </span>
                    <h3 className="text-2xl sm:text-3xl font-extrabold text-white">
                      Folio GLPI #{ticketCreado.ticket_id}
                    </h3>
                  </div>
                </div>

                <div className="px-4 py-2.5 rounded-xl bg-[#050B14] border border-cyan-500/30 text-right">
                  <span className="text-[11px] font-mono text-slate-400 block">
                    ESTADO DE INFRAESTRUCTURA
                  </span>
                  <span className="text-xs font-bold text-[#00E5FF]">
                    INGENIERÍA ASIGNADA • CANAL REMOTO LISTO
                  </span>
                </div>
              </div>

              <div className="space-y-4">
                <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                  Tu solicitud ha quedado registrada oficialmente en la Mesa de
                  Ayuda de <strong>Sinergia Digital</strong> con el folio{" "}
                  <span className="text-[#00E5FF] font-mono font-bold">
                    #{ticketCreado.ticket_id}
                  </span>
                  . Para que nuestro ingeniero tome control remoto seguro de tu
                  equipo ahora mismo, descarga y ejecuta el asistente temporal:
                </p>

                <a
                  href={ticketCreado.download_agent_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-4 px-6 rounded-2xl font-extrabold text-sm sm:text-base text-[#050B14] bg-gradient-to-r from-[#00E5FF] via-cyan-300 to-emerald-400 hover:from-cyan-300 hover:to-[#00E5FF] shadow-[0_0_35px_rgba(0,229,255,0.5)] hover:shadow-[0_0_48px_rgba(0,229,255,0.85)] transition-all flex items-center justify-center gap-3 text-center"
                >
                  <svg
                    className="w-6 h-6 shrink-0"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2.2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                    />
                  </svg>
                  <span>
                    Permitir Acceso Remoto Seguro (Descargar Asistente Temporal)
                  </span>
                </a>

                <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-2 text-xs text-slate-400">
                  <span>
                    Túnel encriptado de sesión única • Sinergia Digital NOC
                  </span>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="text-[#00E5FF] hover:underline font-semibold cursor-pointer"
                  >
                    Levantar otro reporte técnico →
                  </button>
                </div>
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
