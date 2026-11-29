cat << 'EOF' > /home/ubuntu/sinergia-soporte/app/page.tsx
'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import {
  Shield,
  Terminal,
  Cpu,
  Headphones,
  ArrowRight,
  CheckCircle2,
  Server,
  Clock,
  Building2,
  Users,
  ExternalLink,
  AlertCircle,
  Send,
  RefreshCw,
  Ticket,
  Lock,
  Layers,
  Zap,
} from 'lucide-react';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

interface DiagnosticoData {
  categoria: string;
  urgencia: string;
  resumen_tecnico: string;
  requiere_remoto: boolean;
}

export default function SinergiaSoporteHome() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content:
        'Bienvenido al Centro de Diagnóstico SinergIA de Sinergia Digital. Describe brevemente la falla o incidente técnico que presentas para iniciar el protocolo de atención.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [diagnostico, setDiagnostico] = useState<DiagnosticoData | null>(null);

  // Formulario de ticket GLPI
  const [clienteNombre, setClienteNombre] = useState('');
  const [clienteEmail, setClienteEmail] = useState('');
  const [clienteTelefono, setClienteTelefono] = useState('');
  const [clienteEmpresa, setClienteEmpresa] = useState('');
  const [creatingTicket, setCreatingTicket] = useState(false);
  const [ticketCreado, setTicketCreado] = useState<{
    id: number | string;
    mensaje: string;
  } | null>(null);

  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, diagnostico, ticketCreado]);

  const sintomasRapidos = [
    'Caída de Red / Enlace Dedicado',
    'Correo Corporativo / Microsoft 365',
    'Estación de Trabajo / Endpoint',
    'Servidores / Virtualización / NAS',
  ];

  const handleSend = async (textoDirecto?: string) => {
    const query = (textoDirecto ?? input).trim();
    if (!query || loading) return;

    setErrorMsg(null);
    const updatedMessages: Message[] = [
      ...messages,
      { role: 'user', content: query },
    ];
    setMessages(updatedMessages);
    if (!textoDirecto) setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/triaje', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: updatedMessages }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error(
          `El servidor devolvió un estado HTTP ${res.status}. Verifica la conexión con el motor de IA.`
        );
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Error al procesar el diagnóstico.');
      }

      if (data.diagnostico_completo && data.diagnostico) {
        setDiagnostico(data.diagnostico);
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content:
              data.respuesta ||
              'Diagnóstico preliminar completado. Confirma tus datos para generar el folio de atención en nuestro NOC.',
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: data.respuesta },
        ]);
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'No se pudo conectar con SinergIA en este momento.';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleCrearTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!diagnostico || creatingTicket) return;

    setCreatingTicket(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/tickets/crear', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: clienteNombre,
          email: clienteEmail,
          telefono: clienteTelefono,
          empresa: clienteEmpresa,
          diagnostico,
          historial: messages,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'No se pudo registrar el ticket en GLPI.');
      }

      setTicketCreado({
        id: data.ticketId || data.id || 'Asignado',
        mensaje:
          data.message ||
          'Tu incidente fue registrado en nuestra mesa de servicio.',
      });
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Error al generar el folio.';
      setErrorMsg(msg);
    } finally {
      setCreatingTicket(false);
    }
  };

  const reiniciarDiagnostico = () => {
    setMessages([
      {
        role: 'assistant',
        content:
          'Bienvenido al Centro de Diagnóstico SinergIA de Sinergia Digital. Describe brevemente la falla o incidente técnico que presentas para iniciar el protocolo de atención.',
      },
    ]);
    setDiagnostico(null);
    setTicketCreado(null);
    setErrorMsg(null);
    setInput('');
  };

  const meshExpressUrl =
    'https://remoto.sinergiadigital.tech/meshagents?id=obta9iGxRd20PmefeIU3wgCos8l4HT49zbQQDeApbtcXjkcpzhCwpOVr6MIMGUZk6jMzDweQPU0HRtme5Q5V9BxCyElqL6$j4tXrwLI0u1NNlmiQGJCeEzqvso5KVgQYdss3csTJRgPwEXCmT7xGQHRja1a3V7ePzw8Pk7DMuIgQ0vNmRUgrZ6@lfF2IPsUU69BbbMU=&installflags=2';

  return (
    <div className="min-h-screen bg-[#040B14] text-slate-100 selection:bg-cyan-500/30 selection:text-cyan-200">
      {/* HERO & PROPUESTA DE VALOR */}
      <section className="relative overflow-hidden border-b border-slate-800/80 bg-gradient-to-b from-[#071324] via-[#040B14] to-[#040B14] pt-10 pb-12">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(6,182,212,0.12),transparent_45%)]" />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3.5 py-1 text-xs font-mono uppercase tracking-wider text-cyan-300 mb-4">
                <span className="h-2 w-2 rounded-full bg-cyan-400 animate-pulse" />
                Infraestructura TI • Mesa de Ayuda • Despliegue Híbrido
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white leading-tight">
                Soporte Técnico Corporativo{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">
                  Impulsado por IA
                </span>
              </h1>
              <p className="mt-4 text-base sm:text-lg text-slate-300 leading-relaxed">
                Resolvemos incidentes críticos de redes, servidores, correo
                corporativo, endpoints y ciberseguridad para{' '}
                <strong className="text-white">
                  personas físicas, PyMEs y corporativos
                </strong>
                . Combinamos triaje automatizado con ingenieros de nivel 2/3 y
                una red certificada de partners en sitio.
              </p>
            </div>

            {/* Indicadores operativos */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-3 shrink-0 lg:w-72">
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 backdrop-blur">
                <div className="flex items-center gap-2 text-cyan-400 text-xs font-mono uppercase">
                  <Zap className="h-4 w-4" /> Tiempo de Triaje
                </div>
                <p className="mt-1 text-xl font-bold text-white">&lt; 2 min</p>
                <p className="text-xs text-slate-400">
                  Clasificación automática IA
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 backdrop-blur">
                <div className="flex items-center gap-2 text-emerald-400 text-xs font-mono uppercase">
                  <Lock className="h-4 w-4" /> Conexión Cifrada
                </div>
                <p className="mt-1 text-xl font-bold text-white">TLS 1.3</p>
                <p className="text-xs text-slate-400">
                  Sesión temporal sin huella
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ÁREA CENTRAL DE ACCESOS DIRECTOS A SOPORTES */}
      <section
        id="accesos-soporte"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-6 gap-2">
          <div>
            <span className="text-xs font-mono uppercase tracking-widest text-cyan-400">
              Ecosistema Operativo
            </span>
            <h2 className="text-2xl font-bold text-white mt-1">
              Accesos Directos a Plataformas de Soporte
            </h2>
          </div>
          <p className="text-sm text-slate-400">
            Herramientas oficiales de atención remota, gestión de tickets y
            operación técnica.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Acceso 1: Soporte Remoto Express */}
          <a
            href={meshExpressUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group relative rounded-2xl border border-slate-800 bg-[#081220] p-6 transition-all duration-300 hover:-translate-y-1 hover:border-cyan-500/60 hover:shadow-[0_0_30px_rgba(6,182,212,0.15)] flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="rounded-xl bg-cyan-500/10 p-3 text-cyan-400 group-hover:bg-cyan-500 group-hover:text-slate-950 transition-colors">
                  <Terminal className="h-6 w-6" />
                </div>
                <span className="rounded-full bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-0.5 text-[11px] font-mono text-emerald-300">
                  SESIÓN ÚNICA
                </span>
              </div>
              <h3 className="text-lg font-semibold text-white group-hover:text-cyan-300 transition-colors">
                Soporte Remoto Express
              </h3>
              <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                Descarga el agente temporal de acceso remoto para que un
                ingeniero intervenga tu equipo sin instalación permanente.
              </p>
            </div>
            <div className="mt-6 flex items-center gap-2 text-xs font-semibold text-cyan-400 group-hover:translate-x-1 transition-transform">
              Descargar Agente Windows <ArrowRight className="h-4 w-4" />
            </div>
          </a>

          {/* Acceso 2: Mesa de Ayuda GLPI */}
          <a
            href="https://soporte.sinergiadigital.tech"
            target="_blank"
            rel="noopener noreferrer"
            className="group relative rounded-2xl border border-slate-800 bg-[#081220] p-6 transition-all duration-300 hover:-translate-y-1 hover:border-blue-500/60 hover:shadow-[0_0_30px_rgba(59,130,246,0.15)] flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400 group-hover:bg-blue-500 group-hover:text-white transition-colors">
                  <Ticket className="h-6 w-6" />
                </div>
                <span className="rounded-full bg-blue-500/10 border border-blue-500/30 px-2.5 py-0.5 text-[11px] font-mono text-blue-300">
                  ITSM / GLPI
                </span>
              </div>
              <h3 className="text-lg font-semibold text-white group-hover:text-blue-300 transition-colors">
                Mesa de Ayuda & Folios
              </h3>
              <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                Consulta el historial de tus tickets, bitácoras de resolución,
                inventarios de activos y acuerdos SLA vigentes.
              </p>
            </div>
            <div className="mt-6 flex items-center gap-2 text-xs font-semibold text-blue-400 group-hover:translate-x-1 transition-transform">
              Ir a soporte.sinergiadigital.tech{' '}
              <ExternalLink className="h-3.5 w-3.5" />
            </div>
          </a>

          {/* Acceso 3: Consola Central de Administración Remota */}
          <a
            href="https://remoto.sinergiadigital.tech"
            target="_blank"
            rel="noopener noreferrer"
            className="group relative rounded-2xl border border-slate-800 bg-[#081220] p-6 transition-all duration-300 hover:-translate-y-1 hover:border-indigo-500/60 hover:shadow-[0_0_30px_rgba(99,102,241,0.15)] flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="rounded-xl bg-indigo-500/10 p-3 text-indigo-400 group-hover:bg-indigo-500 group-hover:text-white transition-colors">
                  <Server className="h-6 w-6" />
                </div>
                <span className="rounded-full bg-indigo-500/10 border border-indigo-500/30 px-2.5 py-0.5 text-[11px] font-mono text-indigo-300">
                  NOC / RMM
                </span>
              </div>
              <h3 className="text-lg font-semibold text-white group-hover:text-indigo-300 transition-colors">
                Consola de Control NOC
              </h3>
              <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                Acceso directo a la infraestructura de monitoreo y gestión
                desatendida para clientes con póliza administrada.
              </p>
            </div>
            <div className="mt-6 flex items-center gap-2 text-xs font-semibold text-indigo-400 group-hover:translate-x-1 transition-transform">
              Entrar a remoto.sinergiadigital.tech{' '}
              <ExternalLink className="h-3.5 w-3.5" />
            </div>
          </a>

          {/* Acceso 4: Portal de Operadores y Partners */}
          <Link
            href="/operador"
            className="group relative rounded-2xl border border-slate-800 bg-[#081220] p-6 transition-all duration-300 hover:-translate-y-1 hover:border-emerald-500/60 hover:shadow-[0_0_30px_rgba(16,185,129,0.15)] flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="rounded-xl bg-emerald-500/10 p-3 text-emerald-400 group-hover:bg-emerald-500 group-hover:text-slate-950 transition-colors">
                  <Shield className="h-6 w-6" />
                </div>
                <span className="rounded-full bg-slate-800 border border-slate-700 px-2.5 py-0.5 text-[11px] font-mono text-slate-300">
                  INGENIEROS
                </span>
              </div>
              <h3 className="text-lg font-semibold text-white group-hover:text-emerald-300 transition-colors">
                Portal Técnico / Partners
              </h3>
              <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                Bandeja operativa para ingenieros internos y especialistas
                aliados: toma de tickets, diagnóstico y conexión remota.
              </p>
            </div>
            <div className="mt-6 flex items-center gap-2 text-xs font-semibold text-emerald-400 group-hover:translate-x-1 transition-transform">
              Abrir Consola de Operación <ArrowRight className="h-4 w-4" />
            </div>
          </Link>
        </div>
      </section>

      {/* CONSOLA DE DIAGNÓSTICO ASISTIDO SINERGIA */}
      <section
        id="consola-triaje"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6"
      >
        <div className="rounded-2xl border border-slate-800 bg-[#07101D] shadow-2xl overflow-hidden">
          {/* Header de la consola */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 bg-[#0A1628] px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400">
                <Cpu className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="text-base sm:text-lg font-bold text-white">
                    Consola de Diagnóstico Asistido SinergIA
                  </h2>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-0.5 text-[11px] font-mono text-emerald-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
                    EN LÍNEA
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Evaluación técnica automatizada en máximo 2 preguntas •
                  Generación automática de ticket en GLPI
                </p>
              </div>
            </div>

            <button
              onClick={reiniciarDiagnostico}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-700 hover:text-white transition-colors"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Reiniciar Diagnóstico
            </button>
          </div>

          {/* Síntomas frecuentes */}
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-800/70 bg-[#060E1A] px-6 py-3">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mr-1">
              Síntomas frecuentes:
            </span>
            {sintomasRapidos.map((sintoma) => (
              <button
                key={sintoma}
                onClick={() => handleSend(`Tengo una falla de: ${sintoma}`)}
                disabled={loading || !!diagnostico}
                className="rounded-lg border border-slate-700/80 bg-slate-900/80 px-3 py-1 text-xs text-slate-300 hover:border-cyan-500/50 hover:text-cyan-300 disabled:opacity-40 transition-colors"
              >
                {sintoma}
              </button>
            ))}
          </div>

          {/* Área de conversación */}
          <div className="p-6 space-y-4 max-h-[420px] overflow-y-auto">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${
                  m.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`max-w-2xl rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-blue-600 text-white shadow-md'
                      : 'border border-slate-800 bg-[#0B172A] text-slate-200'
                  }`}
                >
                  {m.role === 'assistant' && (
                    <div className="mb-1 flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-cyan-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
                      Asistente Técnico Sinergia Digital
                    </div>
                  )}
                  <p className="whitespace-pre-line">{m.content}</p>
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="rounded-2xl border border-slate-800 bg-[#0B172A] px-4 py-3 text-xs font-mono text-cyan-400 animate-pulse">
                  Analizando parámetros técnicos del incidente...
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-red-500/40 bg-red-950/40 px-4 py-3 text-xs text-red-200">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-red-400 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
                <button
                  onClick={() => setErrorMsg(null)}
                  className="underline hover:text-white shrink-0"
                >
                  Cerrar
                </button>
              </div>
            )}

            {/* Tarjeta de resultado y registro de ticket */}
            {diagnostico && !ticketCreado && (
              <div className="mt-4 rounded-2xl border border-cyan-500/40 bg-[#09182D] p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
                  <span className="text-xs font-mono uppercase tracking-wider text-cyan-400">
                    Dictamen Técnico Preliminar
                  </span>
                  <div className="flex gap-2">
                    <span className="rounded-md bg-slate-800 px-2.5 py-0.5 text-xs font-mono text-slate-200">
                      Categoría: {diagnostico.categoria}
                    </span>
                    <span className="rounded-md bg-amber-500/20 border border-amber-500/40 px-2.5 py-0.5 text-xs font-mono text-amber-300">
                      Prioridad: {diagnostico.urgencia}
                    </span>
                  </div>
                </div>
                <p className="mt-3 text-sm text-slate-300">
                  {diagnostico.resumen_tecnico}
                </p>

                <form
                  onSubmit={handleCrearTicket}
                  className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3"
                >
                  <input
                    type="text"
                    required
                    placeholder="Nombre completo *"
                    value={clienteNombre}
                    onChange={(e) => setClienteNombre(e.target.value)}
                    className="rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                  />
                  <input
                    type="email"
                    required
                    placeholder="Correo electrónico corporativo *"
                    value={clienteEmail}
                    onChange={(e) => setClienteEmail(e.target.value)}
                    className="rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                  />
                  <input
                    type="tel"
                    required
                    placeholder="Teléfono / WhatsApp *"
                    value={clienteTelefono}
                    onChange={(e) => setClienteTelefono(e.target.value)}
                    className="rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Empresa u organización (Opcional)"
                    value={clienteEmpresa}
                    onChange={(e) => setClienteEmpresa(e.target.value)}
                    className="rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                  />
                  <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-2">
                    <span className="text-xs text-slate-400">
                      Se generará un folio en GLPI y se asignará a un
                      especialista.
                    </span>
                    <button
                      type="submit"
                      disabled={creatingTicket}
                      className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50 transition-colors"
                    >
                      {creatingTicket
                        ? 'Registrando en GLPI...'
                        : 'Generar Ticket de Soporte'}
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Confirmación de ticket creado */}
            {ticketCreado && (
              <div className="mt-4 rounded-2xl border border-emerald-500/40 bg-emerald-950/25 p-5">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-6 w-6 text-emerald-400 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <h4 className="text-base font-bold text-white">
                      Ticket Registrado — Folio #{ticketCreado.id}
                    </h4>
                    <p className="mt-1 text-sm text-slate-300">
                      {ticketCreado.mensaje}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-3">
                      <a
                        href={meshExpressUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition-colors"
                      >
                        <Terminal className="h-4 w-4" /> Permitir Acceso Remoto
                        Seguro
                      </a>
                      <a
                        href="https://soporte.sinergiadigital.tech"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-200 hover:border-slate-500 transition-colors"
                      >
                        Ver Ticket en Mesa de Ayuda{' '}
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          {/* Barra de entrada de texto */}
          <div className="border-t border-slate-800 bg-[#060E1A] p-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-3"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={loading || !!diagnostico}
                placeholder={
                  diagnostico
                    ? 'Diagnóstico completado. Completa tus datos arriba o reinicia la consulta.'
                    : 'Describe tu incidente técnico aquí (ej. No tenemos salida a Internet en la red principal)...'
                }
                className="flex-1 rounded-xl border border-slate-700/90 bg-slate-900/90 px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={loading || !input.trim() || !!diagnostico}
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-40 transition-colors"
              >
                <span>Enviar</span>
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* CÓMO FUNCIONA & MODELO DE NEGOCIO */}
      <section
        id="modelo-negocio"
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 border-t border-slate-800/70 mt-10"
      >
        <div className="text-center max-w-3xl mx-auto mb-12">
          <span className="text-xs font-mono uppercase tracking-widest text-cyan-400">
            Arquitectura de Servicio & Modelo Comercial
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-white mt-2">
            Cómo Operamos y Esquemas de Contratación
          </h2>
          <p className="mt-3 text-sm sm:text-base text-slate-400">
            Diseñamos un modelo híbrido que elimina tiempos muertos: diagnóstico
            inmediato por inteligencia artificial, trazabilidad auditada y
            resolución remota o en sitio.
          </p>
        </div>

        {/* 4 pasos operativos */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-14">
          {[
            {
              step: '01',
              title: 'Triaje Inteligente',
              desc: 'SinergIA identifica la raíz probable de la falla, clasifica la criticidad y prepara el contexto técnico.',
              icon: Cpu,
            },
            {
              step: '02',
              title: 'Registro Auditado (GLPI)',
              desc: 'Se genera un folio único con SLA medible, historial de bitácora y asignación automática al área especialista.',
              icon: Layers,
            },
            {
              step: '03',
              title: 'Intervención Remota Cifrada',
              desc: 'Conexión bajo demanda con autorización explícita del usuario mediante túnel TLS 1.3 sin dejar puertas traseras.',
              icon: Lock,
            },
            {
              step: '04',
              title: 'Escalamiento & Red Partner',
              desc: 'Si el incidente requiere reemplazo físico o visita en sitio, activamos a nuestra red de ingenieros certificados.',
              icon: Users,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="rounded-2xl border border-slate-800/90 bg-[#07111F] p-6 relative"
              >
                <span className="text-3xl font-black font-mono text-slate-800 absolute top-4 right-5">
                  {item.step}
                </span>
                <div className="inline-flex rounded-xl bg-cyan-500/10 p-2.5 text-cyan-400 mb-4">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-white">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>

        {/* 3 Modalidades de Negocio */}
        <div
          id="polizas"
          className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch"
        >
          {/* Modalidad 1: Pago por Evento */}
          <div className="rounded-2xl border border-slate-800 bg-[#081220] p-7 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase tracking-wider text-cyan-400">
                  On-Demand / Personas & Profesionistas
                </span>
                <Clock className="h-5 w-5 text-slate-500" />
              </div>
              <h3 className="text-xl font-bold text-white mt-2">
                Soporte por Evento
              </h3>
              <p className="mt-2 text-sm text-slate-400">
                Atención inmediata sin contratos forzosos para resolver fallas
                puntuales en equipos de cómputo, correo o redes.
              </p>
              <ul className="mt-6 space-y-3 text-sm text-slate-300">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
                  <span>Diagnóstico inicial gratuito con SinergIA</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
                  <span>Sesión remota segura de resolución</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
                  <span>Garantía de solución sobre el incidente reportado</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
                  <span>Facturación CFDI 4.0 inmediata</span>
                </li>
              </ul>
            </div>
            <a
              href="#consola-triaje"
              className="mt-8 block w-full rounded-xl border border-cyan-500/40 bg-cyan-500/10 py-3 text-center text-sm font-semibold text-cyan-300 hover:bg-cyan-500 hover:text-slate-950 transition-colors"
            >
              Iniciar Diagnóstico Ahora
            </a>
          </div>

          {/* Modalidad 2: Pólizas Empresariales (Destacada) */}
          <div className="rounded-2xl border-2 border-cyan-500/70 bg-gradient-to-b from-[#0B1D36] to-[#081220] p-7 flex flex-col justify-between shadow-[0_0_40px_rgba(6,182,212,0.12)] relative">
            <div className="absolute -top-3.5 right-6 rounded-full bg-cyan-500 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-950">
              Más Solicitado PyMEs
            </div>
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase tracking-wider text-cyan-300">
                  Continuidad Operativa / Empresas
                </span>
                <Building2 className="h-5 w-5 text-cyan-400" />
              </div>
              <h3 className="text-xl font-bold text-white mt-2">
                Pólizas Administradas SLA
              </h3>
              <p className="mt-2 text-sm text-slate-300">
                Departamento de TI externo con monitoreo proactivo 24/7,
                mantenimiento preventivo y atención prioritaria multi-sucursal.
              </p>
              <ul className="mt-6 space-y-3 text-sm text-slate-200">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
                  <span>
                    Mesa de ayuda dedicada y tickets ilimitados según plan
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
                  <span>
                    Inventario de hardware/software y monitoreo RMM continuo
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
                  <span>
                    Administración de servidores, redes, respaldos y Microsoft
                    365 / Google Workspace
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
                  <span>Visitas programadas y emergencias en sitio</span>
                </li>
              </ul>
            </div>
            <a
              href="https://sinergiadigital.tech/#contacto"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-8 block w-full rounded-xl bg-cyan-500 py-3 text-center text-sm font-bold text-slate-950 hover:bg-cyan-400 transition-colors"
            >
              Cotizar Póliza Empresarial
            </a>
          </div>

          {/* Modalidad 3: Red de Partners Especialistas */}
          <div className="rounded-2xl border border-slate-800 bg-[#081220] p-7 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase tracking-wider text-emerald-400">
                  Ecosistema Colaborativo B2B
                </span>
                <Headphones className="h-5 w-5 text-slate-500" />
              </div>
              <h3 className="text-xl font-bold text-white mt-2">
                Red de Partners Técnicos
              </h3>
              <p className="mt-2 text-sm text-slate-400">
                Integramos ingenieros independientes y firmas regionales de
                infraestructura, cableado, nube y ciberseguridad para cobertura
                nacional.
              </p>
              <ul className="mt-6 space-y-3 text-sm text-slate-300">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    Asignación de tickets pre-diagnosticados listos para
                    ejecutar
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    Acceso a herramientas NOC y sesiones remotas sin costo de
                    licencia
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    Cobertura multi-ciudad (CDMX, Puebla, Querétaro, Chiapas y
                    más)
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>Esquema transparente de participación por servicio</span>
                </li>
              </ul>
            </div>
            <Link
              href="/operador"
              className="mt-8 block w-full rounded-xl border border-emerald-500/40 bg-emerald-500/10 py-3 text-center text-sm font-semibold text-emerald-300 hover:bg-emerald-500 hover:text-slate-950 transition-colors"
            >
              Acceder al Portal de Partners
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
EOF