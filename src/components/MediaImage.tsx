import { useState } from 'react';
import { Cake, Image as ImageIcon, Video } from 'lucide-react';
import type { EventoCategoria } from '../types';

interface MediaImageProps {
  src: string;
  alt: string;
  categoria?: EventoCategoria;
  className?: string;
}

export function MediaImage({ src, alt, categoria = 'fotos', className = '' }: MediaImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    const FallbackIcon =
      categoria === 'videos' ? Video : categoria === 'cumpleanos' ? Cake : ImageIcon;
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#1C2147] via-[#141836] to-[#0E1230] text-[#B8BCE0] ${className}`}
      >
        <FallbackIcon className="h-8 w-8 text-[#7E84B3]" aria-hidden="true" />
        <span className="max-w-[80%] truncate text-xs font-medium text-[#B8BCE0]">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
