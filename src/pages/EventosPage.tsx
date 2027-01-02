import { useState } from 'react';
import { Cake, ExternalLink, Image as ImageIcon, Play, Video } from 'lucide-react';
import {
  CATEGORY_LABELS,
  getEventoMediaList,
  getItemLinks,
} from '../data/store';
import { isVideoMediaSrc } from '../services/githubSync';
import type { EventoCategoria, EventoFilter, EventoItem } from '../types';
import { sortEventosByMostRecent } from '../utils/dateSort';
import { MediaImage } from '../components/MediaImage';

interface EventosPageProps {
  eventos: EventoItem[];
  onSelectEvento: (evento: EventoItem, initialMediaIndex?: number) => void;
}

const FILTER_OPTIONS: {
  key: EventoFilter;
  label: string;
  icon?: typeof ImageIcon;
}[] = [
  { key: 'todas', label: 'Todas' },
  { key: 'fotos', label: 'Fotos', icon: ImageIcon },
  { key: 'videos', label: 'Videos', icon: Video },
  { key: 'cumpleanos', label: 'Cumpleaños', icon: Cake },
];

function getCategoryIcon(categoria: EventoCategoria) {
  if (categoria === 'videos') return Video;
  if (categoria === 'cumpleanos') return Cake;
  return ImageIcon;
}

export function EventosPage({ eventos, onSelectEvento }: EventosPageProps) {
  const [filter, setFilter] = useState<EventoFilter>('todas');

  const filtered = sortEventosByMostRecent(
    filter === 'todas' ? eventos : eventos.filter((ev) => ev.categoria === filter)
  );

  return (
    <section aria-labelledby="titulo-eventos" className="flex flex-col gap-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1 px-1">
          <h1
            id="titulo-eventos"
            className="font-display text-2xl font-bold tracking-tight text-[#F2F4FF] sm:text-[28px]"
          >
            Eventos
          </h1>
          <p className="text-sm text-[#B8BCE0]">
            Galerías, videos y celebraciones de nuestra comunidad.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Filtrar publicaciones"
          className="glass-surface grid w-full grid-cols-4 gap-1 rounded-full p-1 sm:w-auto sm:inline-flex"
        >
          {FILTER_OPTIONS.map((opt) => {
            const active = filter === opt.key;
            const Icon = opt.icon;
            return (
              <button
                key={opt.key}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={opt.label}
                title={opt.label}
                onClick={() => setFilter(opt.key)}
                className={`flex min-h-[42px] min-w-[44px] items-center justify-center rounded-full px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#3B82F6] sm:px-4 ${
                  active
                    ? 'bg-[#1C2147] text-[#F2F4FF]'
                    : 'text-[#B8BCE0] hover:text-[#F2F4FF]'
                }`}
              >
                {Icon ? (
                  <>
                    <Icon
                      className="h-[18px] w-[18px]"
                      strokeWidth={active ? 2.3 : 1.9}
                      aria-hidden="true"
                    />
                    <span className="sr-only">{opt.label}</span>
                  </>
                ) : (
                  opt.label
                )}
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="glass-surface rounded-2xl p-6 sm:p-8">
          <p className="text-[15px] text-[#B8BCE0]">
            No hay publicaciones en esta categoría por el momento.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((ev) => {
            const Icon = getCategoryIcon(ev.categoria);
            const mediaList = getEventoMediaList(ev);
            const mediaCount = mediaList.length;
            const hasVideoInList = mediaList.some(
              (m) => m.type === 'video' || isVideoMediaSrc(m.src)
            );
            const links = getItemLinks(ev);

            return (
              <article
                key={ev.id}
                className="glass-surface group flex h-full flex-col overflow-hidden rounded-2xl p-3 shadow-sm"
              >
                {mediaCount <= 1 ? (
                  <button
                    type="button"
                    onClick={() => onSelectEvento(ev, 0)}
                    aria-label={`Abrir ${ev.titulo}`}
                    className="relative aspect-video w-full overflow-hidden rounded-xl bg-[#0E1128] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6]"
                  >
                    {mediaList[0].type === 'video' || isVideoMediaSrc(mediaList[0].src) ? (
                      <video
                        src={mediaList[0].src}
                        preload="metadata"
                        muted
                        playsInline
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <MediaImage
                        src={mediaList[0].src}
                        alt={ev.titulo}
                        categoria={ev.categoria}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    )}
                    {(ev.categoria === 'videos' ||
                      mediaList[0].type === 'video' ||
                      isVideoMediaSrc(mediaList[0].src)) && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/25 transition-colors duration-150 group-hover:bg-black/35">
                        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#11142D]/85 text-[#F2F4FF] shadow-lg backdrop-blur-md ring-1 ring-white/15">
                          <Play className="ml-0.5 h-5 w-5 fill-current" aria-hidden="true" />
                        </span>
                      </div>
                    )}
                  </button>
                ) : (
                  <div
                    className={`grid aspect-video w-full gap-1 overflow-hidden rounded-xl bg-[#0E1128] ${
                      mediaCount === 2 ? 'grid-cols-2' : 'grid-cols-2 grid-rows-2'
                    }`}
                  >
                    {mediaList.slice(0, 4).map((item, idx) => {
                      const isVid = item.type === 'video' || isVideoMediaSrc(item.src);
                      const showMoreOverlay = idx === 3 && mediaCount > 4;
                      const spanFullRow = mediaCount === 3 && idx === 0;
                      return (
                        <button
                          key={`${ev.id}-media-${idx}`}
                          type="button"
                          onClick={() => onSelectEvento(ev, idx)}
                          aria-label={`Ver archivo ${idx + 1} de ${mediaCount} en ${ev.titulo}`}
                          className={`group/tile relative h-full w-full overflow-hidden bg-[#141836] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#3B82F6] ${
                            spanFullRow ? 'row-span-2' : ''
                          }`}
                        >
                          {isVid ? (
                            <video
                              src={item.src}
                              preload="metadata"
                              muted
                              playsInline
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <MediaImage
                              src={item.src}
                              alt={item.name || `${ev.titulo} (${idx + 1})`}
                              categoria={ev.categoria}
                              className="h-full w-full object-cover transition-transform duration-300 group-hover/tile:scale-105"
                            />
                          )}
                          {isVid && !showMoreOverlay && (
                            <div className="absolute inset-0 flex items-center justify-center bg-black/25 transition-colors group-hover/tile:bg-black/35">
                              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#11142D]/85 text-[#F2F4FF] ring-1 ring-white/15">
                                <Play className="ml-0.5 h-3.5 w-3.5 fill-current" aria-hidden="true" />
                              </span>
                            </div>
                          )}
                          {showMoreOverlay && (
                            <div className="absolute inset-0 flex items-center justify-center bg-[#08091A]/70 backdrop-blur-[2px] transition-colors group-hover/tile:bg-[#08091A]/60">
                              <span className="font-display text-xl font-bold text-[#F2F4FF] tabular-nums">
                                +{mediaCount - 4}
                              </span>
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="flex flex-1 flex-col gap-2.5 px-2 pt-4 pb-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#B8BCE0]">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#F2F4FF]">
                      <Icon className="h-3.5 w-3.5 text-[#3B82F6]" aria-hidden="true" />
                      <span>{CATEGORY_LABELS[ev.categoria]}</span>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{ev.fecha}</span>
                    {mediaCount > 1 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {mediaCount} {hasVideoInList ? 'archivos' : 'fotos'}
                        </span>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectEvento(ev, 0)}
                    className="text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6]"
                  >
                    <h2 className="font-display text-[17px] font-semibold tracking-tight text-[#F2F4FF] transition-colors duration-150 group-hover:text-white">
                      {ev.titulo}
                    </h2>
                  </button>

                  <p className="flex-1 text-[15px] leading-relaxed text-[#B8BCE0] text-pretty">
                    {ev.descripcion}
                  </p>

                  {links.length > 0 && (
                    <div className="mt-1 flex flex-col gap-1.5">
                      {links.map((url, idx) => (
                        <a
                          key={`${ev.id}-link-${idx}`}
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
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
