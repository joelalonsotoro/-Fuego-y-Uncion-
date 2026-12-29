import { useEffect } from 'react';
import { Cake, ExternalLink, Image as ImageIcon, Video, X } from 'lucide-react';
import { CATEGORY_LABELS, getFallbackMedia, getSafeExternalUrl } from '../data/store';
import { isVideoMediaSrc } from '../services/githubSync';
import type { EventoItem } from '../types';
import { MediaImage } from './MediaImage';

interface EventModalProps {
  evento: EventoItem | null;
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

export function EventModal({ evento, onClose }: EventModalProps) {
  useEffect(() => {
    if (!evento) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [evento, onClose]);

  if (!evento) return null;

  const safeLink = getSafeExternalUrl(evento.mediaLink);
  const youtubeEmbed = safeLink && evento.categoria === 'videos' ? getYouTubeEmbedUrl(safeLink) : null;
  const mediaSrc = evento.mediaSrc || getFallbackMedia(evento.categoria);
  const isNativeVideo = isVideoMediaSrc(evento.mediaSrc);

  const CategoryIcon =
    evento.categoria === 'videos' ? Video : evento.categoria === 'cumpleanos' ? Cake : ImageIcon;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-evento-titulo"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#08091A]/85 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="modal-enter glass-surface relative w-full max-w-2xl overflow-hidden rounded-2xl shadow-2xl shadow-black/60"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar vista previa"
          className="absolute top-3 right-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-[#08091A]/80 text-[#F2F4FF] backdrop-blur-md transition-colors duration-150 hover:bg-[#1C2147] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6]"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="relative aspect-video w-full bg-[#0E1128]">
          {youtubeEmbed ? (
            <iframe
              src={youtubeEmbed}
              title={evento.titulo}
              className="h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : isNativeVideo ? (
            <video src={mediaSrc} controls playsInline className="h-full w-full bg-black object-contain" />
          ) : (
            <MediaImage
              src={mediaSrc}
              alt={evento.titulo}
              categoria={evento.categoria}
              className="h-full w-full object-cover"
            />
          )}
        </div>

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

          {(safeLink || evento.mediaName) && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#2D3366]/60 pt-4">
              {evento.mediaName && !safeLink && (
                <span className="truncate text-xs text-[#B8BCE0]">
                  Archivo adjunto: {evento.mediaName}
                </span>
              )}
              {safeLink && (
                <a
                  href={safeLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-[#F2F4FF] px-5 py-2.5 text-xs font-semibold text-[#08091A] whitespace-nowrap shrink-0 transition-opacity duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6]"
                >
                  <span>Abrir enlace externo</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
