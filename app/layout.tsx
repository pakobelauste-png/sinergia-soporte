import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  manifest: "/manifest.json",
  title: "Sinergia Digital | Centro de Operaciones, Soporte On-Demand & Mesa de Ayuda",
  description:
    "Plataforma corporativa de asistencia técnica inmediata, pólizas empresariales, diagnóstico asistido por SinergIA y soporte remoto encriptado de Sinergia Digital.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased dark scroll-smooth`}
    >
      <body className="min-h-full flex flex-col bg-[#040811] text-slate-100 selection:bg-[#00E5FF]/30 selection:text-[#00E5FF]">
        {/* Barra Superior de Telemetría de Infraestructura */}
        <div className="bg-[#02050B] border-b border-cyan-500/15 text-[11px] font-mono text-slate-400">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-1.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5 text-emerald-400 font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                Nodos Activos: CDMX-NOC-01
              </span>
              <span className="hidden sm:inline-flex items-center gap-1.5 text-cyan-300">
                <span className="w-1.5 h-1.5 rounded-full bg-[#00E5FF]" />
                Mesa de Ayuda GLPI Operativa
              </span>
              <span className="hidden md:inline-flex items-center gap-1.5 text-slate-300">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                Soporte Remoto Encriptado TLS 1.3
              </span>
            </div>
            <div className="flex items-center gap-4 ml-auto">
              <a
                href="https://wa.me/525597537370"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#00E5FF] transition-colors"
              >
                Línea Directa NOC: +52 55 9753 7370
              </a>
              <span className="hidden sm:inline text-slate-700">|</span>
              <a
                href="https://sinergiadigital.tech"
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline text-cyan-400 hover:underline"
              >
                sinergiadigital.tech
              </a>
            </div>
          </div>
        </div>

        {/* Navbar Corporativo Fijo */}
        <header className="sticky top-0 z-40 backdrop-blur-2xl bg-[#050B14]/90 border-b border-cyan-500/20 shadow-[0_8px_32px_rgba(0,0,0,0.55)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between gap-4">
            {/* Logotipo Oficial Sinergia Digital */}
            <Link
              href="/"
              className="group flex items-center gap-3.5 focus:outline-none shrink-0"
            >
              <div className="relative bg-white/95 group-hover:bg-white px-3.5 py-1.5 rounded-2xl border border-cyan-400/40 shadow-[0_0_24px_rgba(0,229,255,0.22)] group-hover:shadow-[0_0_32px_rgba(0,229,255,0.4)] transition-all flex items-center justify-center">
                <Image
                  src="/images/logo-sinergia.png"
                  alt="Sinergia Digital"
                  width={150}
                  height={56}
                  priority
                  className="h-11 w-auto object-contain select-none"
                />
              </div>
              <div className="hidden lg:flex flex-col">
                <span className="text-xs font-mono uppercase tracking-[0.2em] text-[#00E5FF] font-semibold">
                  NOC &amp; Service Desk
                </span>
                <span className="text-xs text-slate-400">
                  Infraestructura &amp; Soporte Crítico
                </span>
              </div>
            </Link>

            {/* Navegación Principal */}
            <nav className="flex items-center gap-1.5 sm:gap-2">
              <Link
                href="/#soporte-express"
                className="px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-medium text-slate-200 hover:text-[#00E5FF] hover:bg-[#0A1628] border border-transparent hover:border-cyan-500/30 transition-all"
              >
                Soporte Express
              </Link>
              <Link
                href="/#polizas-empresariales"
                className="px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-medium text-slate-200 hover:text-[#00E5FF] hover:bg-[#0A1628] border border-transparent hover:border-cyan-500/30 transition-all"
              >
                Pólizas Empresariales
              </Link>
              <Link
                href="/operador"
                className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-[#050B14] bg-gradient-to-r from-[#00E5FF] to-cyan-400 hover:from-cyan-300 hover:to-[#00E5FF] shadow-[0_0_20px_rgba(0,229,255,0.3)] hover:shadow-[0_0_28px_rgba(0,229,255,0.55)] transition-all"
              >
                <svg
                  className="w-4 h-4 shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2.2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                  />
                </svg>
                <span>Portal Técnico / Partners</span>
              </Link>
            </nav>
          </div>
        </header>

        {/* Contenido Dinámico de la Vista */}
        <div className="flex-1 flex flex-col">{children}</div>

        {/* Footer Corporativo Oficial Sinergia Digital */}
        <footer className="relative z-20 bg-[#03070E] border-t border-cyan-500/20 text-slate-400">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-slate-800/80">
              {/* Columna 1: Identidad y Logotipo Prominente */}
              <div className="md:col-span-5 space-y-4">
                <div className="inline-flex items-center bg-white px-5 py-2.5 rounded-2xl border border-cyan-400/40 shadow-[0_0_30px_rgba(0,229,255,0.2)]">
                  <Image
                    src="/images/logo-sinergia.png"
                    alt="Logotipo Oficial Sinergia Digital"
                    width={210}
                    height={80}
                    className="h-14 w-auto object-contain select-none"
                  />
                </div>
                <p className="text-sm text-slate-300 leading-relaxed max-w-md">
                  Ingeniería en infraestructura tecnológica, telecomunicaciones,
                  ciberseguridad, pólizas de mantenimiento corporativo y mesa de
                  ayuda crítica de alta disponibilidad.
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-300 border border-emerald-500/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Nodos Activos 99.98%
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-1 rounded-lg bg-[#00E5FF]/10 text-[#00E5FF] border border-[#00E5FF]/30">
                    Motor Diagnóstico SinergIA
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-1 rounded-lg bg-blue-500/10 text-blue-300 border border-blue-500/30">
                    GLPI ITSM &amp; Telemetría Remota
                  </span>
                </div>
              </div>

              {/* Columna 2: Navegación Operativa */}
              <div className="md:col-span-3 space-y-3">
                <h3 className="text-xs font-mono uppercase tracking-widest text-[#00E5FF] font-semibold">
                  Servicios &amp; Accesos
                </h3>
                <ul className="space-y-2.5 text-sm">
                  <li>
                    <Link
                      href="/#soporte-express"
                      className="text-slate-300 hover:text-[#00E5FF] transition-colors"
                    >
                      Soporte Express (Personas y Pymes)
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/#polizas-empresariales"
                      className="text-slate-300 hover:text-[#00E5FF] transition-colors"
                    >
                      Pólizas Empresariales &amp; SLA
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/operador"
                      className="text-slate-300 hover:text-[#00E5FF] transition-colors"
                    >
                      Portal Técnico / Red de Partners
                    </Link>
                  </li>
                  <li>
                    <a
                      href="https://remoto.sinergiadigital.tech"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-slate-300 hover:text-[#00E5FF] transition-colors"
                    >
                      Consola de Acceso Remoto Seguro
                    </a>
                  </li>
                </ul>
              </div>

              {/* Columna 3: Contacto Oficial Sinergia Digital */}
              <div className="md:col-span-4 space-y-3">
                <h3 className="text-xs font-mono uppercase tracking-widest text-[#00E5FF] font-semibold">
                  Contacto Corporativo Oficial
                </h3>
                <ul className="space-y-3 text-sm text-slate-300">
                  <li className="flex items-start gap-2.5">
                    <svg
                      className="w-4 h-4 text-[#00E5FF] shrink-0 mt-0.5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9"
                      />
                    </svg>
                    <div>
                      <span className="text-xs font-mono text-slate-400 block">
                        Sitio Web Oficial
                      </span>
                      <a
                        href="https://sinergiadigital.tech"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-white hover:text-[#00E5FF] font-semibold transition-colors"
                      >
                        sinergiadigital.tech
                      </a>
                    </div>
                  </li>

                  <li className="flex items-start gap-2.5">
                    <svg
                      className="w-4 h-4 text-[#00E5FF] shrink-0 mt-0.5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                      />
                    </svg>
                    <div>
                      <span className="text-xs font-mono text-slate-400 block">
                        Teléfono / WhatsApp NOC
                      </span>
                      <a
                        href="https://wa.me/525597537370"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-white hover:text-[#00E5FF] font-semibold transition-colors"
                      >
                        +52 55 9753 7370
                      </a>
                    </div>
                  </li>

                  <li className="flex items-start gap-2.5">
                    <svg
                      className="w-4 h-4 text-[#00E5FF] shrink-0 mt-0.5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                    </svg>
                    <div>
                      <span className="text-xs font-mono text-slate-400 block">
                        Centro de Operaciones CDMX
                      </span>
                      <span className="text-slate-200">
                        Nte. 25 72-A, Lindavista Vallejo III Secc, Gustavo A.
                        Madero, CDMX.
                      </span>
                    </div>
                  </li>
                </ul>
              </div>
            </div>

            <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
              <p>
                © {new Date().getFullYear()} Sinergia Digital. Todos los
                derechos reservados.
              </p>
              <p className="font-mono text-slate-400">
                Arquitectura de Soporte Crítico • SinergIA Engine &amp; GLPI
                Service Desk
              </p>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
