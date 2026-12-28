import { useEffect } from 'react';

export function RippleListener() {
  useEffect(() => {
    const handlePointerDown = (e: PointerEvent) => {
      if (
        typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        return;
      }
      const origin = e.target as HTMLElement | null;
      if (!origin) return;
      const target = origin.closest('button, nav a, header a, [data-ripple]') as HTMLElement | null;
      if (!target) return;

      target.classList.add('ripple-host');
      const rect = target.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const wave = document.createElement('span');
      wave.className = 'ripple-wave';
      wave.style.width = `${size}px`;
      wave.style.height = `${size}px`;
      wave.style.left = `${e.clientX - rect.left - size / 2}px`;
      wave.style.top = `${e.clientY - rect.top - size / 2}px`;
      target.appendChild(wave);
      window.setTimeout(() => wave.remove(), 540);
    };

    document.addEventListener('pointerdown', handlePointerDown, { passive: true });
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, []);

  return null;
}
