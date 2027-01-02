import { useEffect, useRef, useState } from 'react';
import {
  Cake,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Image as ImageIcon,
  Play,
  Video,
  X,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  getEventoMediaList,
  getItemLinks,
} from '../data/store';
import { isVideoMediaSrc } from '../services/githubSync';
import type { EventoItem } from '../types';
import { MediaImage } from './MediaImage';

interface EventModalProps {
  evento: EventoItem | null;
  initialMediaIndex?: number;
  onClose: () => void;
}

function getYouTubeEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '');
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const id = parsed.searchParams.get('v');
      if (id) return `https://www.youtube.com/embed/${encodeURIComponent(id)}`;
      if (parsed.pathname.startsWith('/shorts/')) {
        const shortId = parsed.pathname.split('/')[2];
        if (shortId) return `https://www.youtube.com/embed/${encodeURIComponent(shortId)}`;
      }
    }
    if (host === 'youtu.be') {
      const id = parsed.pathname.replace('/', '').trim();
      if (id) return `https://www.youtube.com/embed/${encodeURIComponent(id)}`;
    }
  } catch {
    return null;
  }
  return null;
}

export function EventModal({ evento, initialMediaIndex = 0, onClose }: EventModalProps) {
  const [activeIndex, setActiveIndex] = useState(initialMediaIndex);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const thumbRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    setActiveIndex(initialMediaIndex);
  }, [evento?.id, initialMediaIndex]);

  const mediaList = evento ? getEventoMediaList(evento) : [];
  const links = evento ? getItemLinks(evento) : [];
  const hasUploadedMedia = Boolean(
    evento &&
      (evento.mediaSrc || (Array.isArray(evento.mediaItems) && evento.mediaItems.length > 0))
  );
  const youtubeEmbeds =
    evento && evento.categoria === 'videos' && !hasUploadedMedia
      ? links
          .map((url) => ({ url, embed: getYouTubeEmbedUrl(url) }))
          .filter((entry): entry is { url: string; embed: string } => Boolean(entry.embed))
      : [];
  const showYoutubeCarousel = youtubeEmbeds.length > 0;
  const totalSlides = showYoutubeCarousel ? youtubeEmbeds.length : mediaList.length;
  const safeIndex = Math.min(Math.max(0, activeIndex), Math.max(0, totalSlides - 1));

  // Keep the active thumbnail centered in view when navigating
  useEffect(() => {
    if (!evento || totalSlides <= 1) return;
    const activeThumb = thumbRefs.current[safeIndex];
    if (activeThumb) {
      activeThumb.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [evento, safeIndex, totalSlides]);

  useEffect(() => {
    if (!evento) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' && totalSlides > 1) {
        setActiveIndex((prev) => (prev + 1) % totalSlides);
      } else if (e.key === 'ArrowLeft' && totalSlides > 1) {
        setActiveIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
      }
    };
    window.addEventListener('keydown', handleKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [evento, onClose, totalSlides]);

  if (!evento) return null;

  const activeMedia = mediaList[Math.min(safeIndex, Math.max(0, mediaList.length - 1))];
  const activeYoutube = showYoutubeCarousel ? youtubeEmbeds[safeIndex] : null;
  const isNativeVideo = activeMedia?.type === 'video' || isVideoMediaSrc(activeMedia?.src);

  const CategoryIcon =
    evento.categoria === 'videos' ? Video : evento.categoria === 'cumpleanos' ? Cake : ImageIcon;

  const goPrev = () => setActiveIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
  const goNext = () => setActiveIndex((prev) => (prev + 1) % totalSlides);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (totalSlides <= 1 || showYoutubeCarousel) return;
    const touch = e.touches[0];
    if (!touch) return;
    swipeStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start || totalSlides <= 1 || showYoutubeCarousel) return;
    const touch = e.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) goNext();
      else goPrev();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-evento-titulo"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060714]/90 p-3 backdrop-blur-md sm:p-5"
      onClick={onClose}
    >
      <div
        className="modal-enter glass-surface relative flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl shadow-2xl shadow-black/70"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Fixed media viewer stage with a single pinned close control and locked nav arrows */}
        <div
          className="relative flex w-full shrink-0 items-center justify-center overflow-hidden bg-[#050611] select-none"
          style={{ height: 'clamp(220px, 50dvh, 460px)' }}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {/* Single top-right close button locked inside the viewer stage */}
          <button
            type="button"
            data-no-ripple="true"
            onClick={onClose}
            aria-label="Cerrar vista previa"
            className="absolute top-3 right-3 z-30 flex h-10 w-10 items-center justify-center rounded-full bg-[#08091A]/85 text-[#F2F4FF] ring-1 ring-white/15 backdrop-blur-md transition-colors duration-150 hover:bg-[#1C2147] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>

          {/* Subtle slide counter opposite the close button */}
          {totalSlides > 1 && (
            <span
              aria-live="polite"
              className="pointer-events-none absolute top-3.5 left-3 z-20 rounded-full bg-[#08091A]/80 px-2.5 py-1 font-mono text-xs font-medium text-[#F2F4FF] tabular-nums ring-1 ring-white/10 backdrop-blur-md"
            >
              {safeIndex + 1} / {totalSlides}
            </span>
          )}

          {activeYoutube ? (
            <iframe
              key={activeYoutube.embed}
              src={activeYoutube.embed}
              title={`${evento.titulo} (${safeIndex + 1})`}
              className="h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : isNativeVideo ? (
            <video
              key={activeMedia.src}
              src={activeMedia.src}
              controls
              playsInline
              className="h-full w-full bg-black object-contain"
            />
          ) : (
            <MediaImage
              key={activeMedia.src}
              src={activeMedia.src}
              alt={activeMedia.name || `${evento.titulo} (${safeIndex + 1})`}
              categoria={evento.categoria}
              className="h-full w-full object-contain"
            />
          )}

          {totalSlides > 1 && (
            <>
              <button
                type="button"
                data-no-ripple="true"
                onClick={goPrev}
                aria-label={showYoutubeCarousel ? 'Video anterior' : 'Archivo anterior'}
                className="absolute top-1/2 left-2.5 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-[#08091A]/80 text-[#F2F4FF] ring-1 ring-white/15 backdrop-blur-md transition-colors duration-150 hover:bg-[#1C2147] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6] sm:left-3 sm:h-11 sm:w-11"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                data-no-ripple="true"
                onClick={goNext}
                aria-label={showYoutubeCarousel ? 'Siguiente video' : 'Siguiente archivo'}
                className="absolute top-1/2 right-2.5 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-[#08091A]/80 text-[#F2F4FF] ring-1 ring-white/15 backdrop-blur-md transition-colors duration-150 hover:bg-[#1C2147] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6] sm:right-3 sm:h-11 sm:w-11"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </>
          )}
        </div>

        {/* Scrollable details section below the fixed media stage */}
        <div className="flex flex-1 flex-col overflow-y-auto overscroll-contain">
          {showYoutubeCarousel && totalSlides > 1 && (
            <div className="flex gap-2 overflow-x-auto border-b border-[#2D3366]/50 bg-[#0B0D22]/85 px-4 py-2.5">
              {youtubeEmbeds.map((_, idx) => {
                const isSelected = idx === safeIndex;
                return (
                  <button
                    key={`${evento.id}-yt-${idx}`}
                    ref={(el) => {
                      thumbRefs.current[idx] = el;
                    }}
                    type="button"
                    data-no-ripple="true"
                    onClick={() => setActiveIndex(idx)}
                    aria-current={isSelected ? 'true' : undefined}
                    className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6] ${
                      isSelected
                        ? 'bg-[#3B82F6] text-[#F2F4FF]'
                        : 'bg-[#141836] text-[#B8BCE0] hover:bg-[#1C2147] hover:text-[#F2F4FF]'
                    }`}
                  >
                    <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    <span>Video {idx + 1}</span>
                  </button>
                );
              })}
            </div>
          )}

          {!showYoutubeCarousel && mediaList.length > 1 && (
            <div className="flex gap-2 overflow-x-auto border-b border-[#2D3366]/50 bg-[#0B0D22]/85 px-4 py-2.5">
              {mediaList.map((item, idx) => {
                const isSelected = idx === safeIndex;
                const isVid = item.type === 'video' || isVideoMediaSrc(item.src);
                return (
                  <button
                    key={`${evento.id}-thumb-${idx}`}
                    ref={(el) => {
                      thumbRefs.current[idx] = el;
                    }}
                    type="button"
                    data-no-ripple="true"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`Ver archivo ${idx + 1} de ${mediaList.length}`}
                    aria-current={isSelected ? 'true' : undefined}
                    className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-[#141836] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6] ${
                      isSelected
                        ? 'ring-2 ring-[#3B82F6] opacity-100'
                        : 'opacity-55 hover:opacity-95'
                    }`}
                  >
                    {isVid ? (
                      <>
                        <video
                          src={item.src}
                          preload="metadata"
                          muted
                          playsInline
                          className="h-full w-full object-cover"
                        />
                        <span
                          aria-hidden="true"
                          className="absolute inset-0 flex items-center justify-center bg-black/35 text-[#F2F4FF]"
                        >
                          <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                        </span>
                      </>
                    ) : (
                      <MediaImage
                        src={item.src}
                        alt={item.name || `Miniatura ${idx + 1}`}
                        categoria={evento.categoria}
                        className="h-full w-full object-cover"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex flex-col gap-3 p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#B8BCE0]">
              <span className="inline-flex items-center gap-1.5 text-[#F2F4FF]">
                <CategoryIcon className="h-3.5 w-3.5 text-[#3B82F6]" aria-hidden="true" />
                <span>{CATEGORY_LABELS[evento.categoria]}</span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{evento.fecha}</span>
            </div>

            <h3
              id="modal-evento-titulo"
              className="font-display text-xl font-bold tracking-tight text-[#F2F4FF] sm:text-2xl"
            >
              {evento.titulo}
            </h3>

            <p className="text-[15px] leading-relaxed text-[#B8BCE0] text-pretty">
              {evento.descripcion}
            </p>

            {(links.length > 0 || (activeMedia?.name && !showYoutubeCarousel)) && (
              <div className="flex flex-col gap-2.5 border-t border-[#2D3366]/60 pt-4">
                {activeMedia?.name && links.length === 0 && (
                  <span className="truncate text-xs text-[#B8BCE0]">
                    Archivo adjunto: {activeMedia.name}
                  </span>
                )}
                {links.length > 0 && (
                  <div className="flex flex-col gap-2">
                    {links.map((url, idx) => (
                      <a
                        key={`${evento.id}-modal-link-${idx}`}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex min-w-0 items-center justify-between gap-2 rounded-full px-4 py-2.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6] ${
                          idx === 0
                            ? 'bg-[#F2F4FF] text-[#08091A] hover:opacity-90'
                            : 'bg-[#1C2147] text-[#F2F4FF] hover:bg-[#262C5C]'
                        }`}
                      >
                        <span className="truncate">{url}</span>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
