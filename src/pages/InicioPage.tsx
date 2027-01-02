import { ArrowRight } from 'lucide-react';
import { WEEKLY_SCHEDULES } from '../data/store';
import type { CultoItem, EventoItem, RouteKey } from '../types';
import { buildOrderedUpcomingItems, formatRelativeDayLabel } from '../utils/dateSort';

interface InicioPageProps {
  cultos: CultoItem[];
  eventos: EventoItem[];
  onNavigate: (route: RouteKey) => void;
  onSelectEvento: (evento: EventoItem) => void;
}

export function InicioPage({ cultos, eventos, onNavigate, onSelectEvento }: InicioPageProps) {
  const proximos = buildOrderedUpcomingItems(cultos, eventos).slice(0, 4);

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start lg:gap-10">
      {/* Left column: Welcome verse + Weekly schedules */}
      <div className="flex flex-col gap-8 lg:col-span-5">
        <section aria-label="Versículo de bienvenida">
          <div className="mb-3 px-1">
            <p className="text-xs font-medium text-[#B8BCE0]">Bienvenidos a Fuego y Unción</p>
          </div>
          <article className="glass-surface flex flex-col gap-3 rounded-2xl p-6 shadow-sm">
            <span className="text-xs font-semibold text-[#B8BCE0]">Versículo de bienvenida</span>
            <p className="font-display text-lg font-semibold leading-snug tracking-tight text-[#F2F4FF] text-pretty sm:text-xl">
              «Porque donde están dos o tres congregados en mi nombre, allí estoy yo en medio de ellos.»
            </p>
            <span className="text-xs font-medium text-[#B8BCE0]">Mateo 18:20</span>
          </article>
        </section>

        <section id="horarios" aria-labelledby="titulo-horarios" className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-3 px-1">
            <h2
              id="titulo-horarios"
              className="font-display text-xl font-bold tracking-tight text-[#F2F4FF] sm:text-[22px]"
            >
              Horarios de los cultos
            </h2>
            <span className="text-xs font-medium text-[#B8BCE0] whitespace-nowrap shrink-0">
              Cada semana
            </span>
          </div>

          <ul className="glass-surface divide-y divide-[#2D3366]/60 rounded-2xl shadow-sm">
            {WEEKLY_SCHEDULES.map((item) => (
              <li
                key={item.day}
                className="flex min-h-[56px] items-center justify-between gap-4 px-5 py-4"
              >
                <span className="text-[16px] font-semibold text-[#F2F4FF]">{item.day}</span>
                <span className="font-mono text-sm font-medium text-[#F2F4FF] tabular-nums shrink-0">
                  {item.time}
                </span>
              </li>
            ))}
          </ul>

          <div className="px-1 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('cultos')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#B8BCE0] transition-colors duration-150 hover:text-[#F2F4FF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3B82F6]"
            >
              <span>Ver personas con parte</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      </div>

      {/* Right column: Upcoming events (today first, then nearest days) */}
      <section
        id="proximos-eventos"
        aria-labelledby="titulo-proximos-eventos"
        className="flex flex-col gap-3 lg:col-span-7"
      >
        <div className="flex items-baseline justify-between gap-3 px-1">
          <h2
            id="titulo-proximos-eventos"
            className="font-display text-xl font-bold tracking-tight text-[#F2F4FF] sm:text-[22px]"
          >
            Próximos eventos
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('eventos')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#B8BCE0] whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#F2F4FF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3B82F6]"
          >
            <span>Ver eventos</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {proximos.length === 0 ? (
          <div className="glass-surface flex flex-col items-start gap-3 rounded-2xl p-6">
            <p className="text-[15px] text-[#B8BCE0]">No hay eventos próximos registrados.</p>
            <button
              type="button"
              onClick={() => onNavigate('administrador')}
              className="rounded-full bg-[#1C2147] px-4 py-2 text-xs font-semibold text-[#F2F4FF] transition-colors duration-150 hover:bg-[#262C5C]"
            >
              Publicar desde Administrador
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {proximos.map((item) => {
              const relativeLabel = formatRelativeDayLabel(item.diffDays);
              const isToday = item.diffDays === 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.kind === 'culto') {
                      onNavigate('cultos');
                    } else if (item.evento) {
                      onSelectEvento(item.evento);
                    }
                  }}
                  className={`glass-surface group flex w-full flex-col gap-2.5 rounded-2xl p-5 text-left shadow-sm transition-transform duration-150 hover:-translate-y-0.5 hover:border-[#7E84B3]/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6] sm:p-6 ${
                    isToday ? 'ring-1 ring-[#3B82F6]/40' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-[#B8BCE0]">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[#F2F4FF]">{item.label}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{item.dateText}</span>
                      {item.timeText && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{item.timeText}</span>
                        </>
                      )}
                    </div>
                    {relativeLabel && (
                      <span
                        className={`font-semibold tabular-nums whitespace-nowrap shrink-0 ${
                          isToday ? 'text-[#93C5FD]' : 'text-[#B8BCE0]'
                        }`}
                      >
                        {relativeLabel}
                      </span>
                    )}
                  </div>

                  <h3 className="font-display text-[17px] font-semibold tracking-tight text-[#F2F4FF] transition-colors duration-150 group-hover:text-white">
                    {item.title}
                  </h3>

                  <p className="text-[15px] leading-relaxed text-[#B8BCE0] text-pretty">
                    {item.description}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
