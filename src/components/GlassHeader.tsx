import { ArrowLeft, Settings } from 'lucide-react';
import { ASSETS } from '../data/store';
import type { RouteKey } from '../types';

interface GlassHeaderProps {
  activeRoute: RouteKey;
  onNavigate: (route: RouteKey) => void;
}

const DESKTOP_LINKS: { key: Exclude<RouteKey, 'administrador'>; label: string }[] = [
  { key: 'inicio', label: 'Inicio' },
  { key: 'cultos', label: 'Cultos' },
  { key: 'eventos', label: 'Eventos' },
];

export function GlassHeader({ activeRoute, onNavigate }: GlassHeaderProps) {
  const isAdmin = activeRoute === 'administrador';

  return (
    <div className="sticky top-0 z-40 w-full isolate bg-gradient-to-b from-[#070817] via-[#070817]/80 to-transparent">
      <div className="mx-auto w-full max-w-6xl px-4 pt-3 pb-2 sm:px-6 md:px-8 md:pt-4">
        <header className="glass-island flex h-16 items-center justify-between gap-4 rounded-full px-3 shadow-lg shadow-black/40 md:gap-8 md:px-5">
        {/* Zone 1: Brand mark / mobile back affordance */}
        <div className="flex min-w-0 items-center gap-3 shrink-0">
          {isAdmin && (
            <button
              type="button"
              onClick={() => onNavigate('inicio')}
              aria-label="Volver a Inicio"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#1C2147]/90 text-[#F2F4FF] transition-colors duration-150 hover:bg-[#262C5C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6] md:hidden"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={() => onNavigate('inicio')}
            className="flex items-center gap-3 rounded-full pr-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6]"
          >
            <img
              src={ASSETS.logo}
              alt="Logo de Fuego y Unción"
              className="h-10 w-10 shrink-0 rounded-full object-cover ring-1 ring-white/15"
            />
            <span className="font-display text-lg font-bold tracking-tight text-[#F2F4FF] whitespace-nowrap shrink-0 md:text-[19px]">
              Fuego y Unción
            </span>
          </button>
        </div>

        {/* Zone 2: Clean single-line desktop navigation */}
        <nav aria-label="Navegación principal" className="hidden items-center gap-8 md:flex">
          {DESKTOP_LINKS.map((link) => {
            const active = activeRoute === link.key;
            return (
              <a
                key={link.key}
                href={`#${link.key}`}
                aria-current={active ? 'page' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(link.key);
                }}
                className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3B82F6] ${
                  active
                    ? 'text-[#F2F4FF]'
                    : 'text-[#B8BCE0] hover:text-[#F2F4FF]'
                }`}
              >
                {link.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-0.5 h-[2px] rounded-full bg-[#3B82F6]"
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex shrink-0 items-center gap-2">
          {isAdmin ? (
            <button
              type="button"
              onClick={() => onNavigate('inicio')}
              className="hidden h-10 items-center gap-2 rounded-full bg-[#1C2147] px-4 text-xs font-semibold text-[#F2F4FF] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#262C5C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6] md:inline-flex"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Volver a inicio</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onNavigate('administrador')}
                aria-label="Abrir panel de administrador"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#1C2147]/85 text-[#B8BCE0] transition-colors duration-150 hover:bg-[#262C5C] hover:text-[#F2F4FF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6] md:hidden"
              >
                <Settings className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('administrador')}
                className="hidden h-10 items-center rounded-full bg-[#F2F4FF] px-5 text-xs font-semibold text-[#08091A] whitespace-nowrap shrink-0 transition-opacity duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6] md:inline-flex"
              >
                Administrador
              </button>
            </>
          )}
        </div>
        </header>
      </div>
    </div>
  );
}
