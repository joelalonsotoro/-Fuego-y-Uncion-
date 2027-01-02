import { ExternalLink } from 'lucide-react';
import { getItemLinks } from '../data/store';
import type { CultoItem, RouteKey } from '../types';
import { sortCultosByEarliest } from '../utils/dateSort';

interface CultosPageProps {
  cultos: CultoItem[];
  onNavigate: (route: RouteKey) => void;
}

export function CultosPage({ cultos, onNavigate }: CultosPageProps) {
  const orderedCultos = sortCultosByEarliest(cultos);

  return (
    <section aria-labelledby="titulo-cultos" className="flex flex-col gap-5">
      <div className="flex items-baseline justify-between gap-4 px-1">
        <div className="flex flex-col gap-1">
          <h1
            id="titulo-cultos"
            className="font-display text-2xl font-bold tracking-tight text-[#F2F4FF] sm:text-[28px]"
          >
            Próximos cultos
          </h1>
          <p className="text-sm text-[#B8BCE0]">
            Programación y personas con parte para esta semana.
          </p>
        </div>
        <span className="text-xs font-medium text-[#B8BCE0] whitespace-nowrap shrink-0 tabular-nums">
          {cultos.length} {cultos.length === 1 ? 'culto' : 'cultos'}
        </span>
      </div>

      {cultos.length === 0 ? (
        <div className="glass-surface flex flex-col items-start gap-4 rounded-2xl p-6 sm:p-8">
          <p className="text-[15px] text-[#B8BCE0]">
            No hay cultos programados en este momento.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('administrador')}
            className="rounded-full bg-[#F2F4FF] px-5 py-2.5 text-xs font-semibold text-[#08091A] transition-opacity duration-150 hover:opacity-90"
          >
            Programar culto
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          {orderedCultos.map((culto) => {
            const links = getItemLinks(culto);
            return (
              <article
                key={culto.id}
                className="glass-surface flex h-full flex-col gap-4 rounded-2xl p-5 shadow-sm sm:p-6"
              >
                <header className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-col gap-1">
                    <h2 className="font-display text-lg font-semibold tracking-tight text-[#F2F4FF]">
                      {culto.nombre}
                    </h2>
                    <span className="text-xs font-medium text-[#B8BCE0]">{culto.fecha}</span>
                  </div>
                  <span className="font-mono text-sm font-medium text-[#F2F4FF] tabular-nums whitespace-nowrap shrink-0">
                    {culto.hora}
                  </span>
                </header>

                <div className="flex flex-1 flex-col gap-2 border-t border-[#2D3366]/60 pt-4">
                  <span className="text-xs font-semibold text-[#B8BCE0]">Personas con parte</span>
                  <ul className="divide-y divide-[#2D3366]/45">
                    {culto.partes.map((parte, idx) => (
                      <li
                        key={`${culto.id}-parte-${idx}`}
                        className="flex items-center justify-between gap-4 py-2.5 first:pt-1 last:pb-0"
                      >
                        <span className="text-[15px] text-[#F2F4FF]">{parte.nombre}</span>
                        <span className="text-xs font-medium text-[#B8BCE0] whitespace-nowrap shrink-0">
                          {parte.rol}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                {links.length > 0 && (
                  <div className="flex flex-col gap-1.5 border-t border-[#2D3366]/60 pt-3">
                    {links.map((url, idx) => (
                      <a
                        key={`${culto.id}-link-${idx}`}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-w-0 items-center gap-1.5 text-xs font-semibold text-[#93C5FD] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6]"
                      >
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{url}</span>
                      </a>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
