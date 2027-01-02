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
      if (!target || target.hasAttribute('data-no-ripple')) return;

      // Only add position: relative when the element is static, so absolute/fixed/sticky
      // buttons (such as modal close and gallery arrow controls) never lose their layout anchor.
      const computedPosition = window.getComputedStyle(target).position;
      const addedRel = computedPosition === 'static' && !target.classList.contains('ripple-rel');
      const addedHost = !target.classList.contains('ripple-host');

      if (addedRel) target.classList.add('ripple-rel');
      if (addedHost) target.classList.add('ripple-host');

      const rect = target.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const wave = document.createElement('span');
      wave.className = 'ripple-wave';
      wave.style.width = `${size}px`;
      wave.style.height = `${size}px`;
      wave.style.left = `${e.clientX - rect.left - size / 2}px`;
      wave.style.top = `${e.clientY - rect.top - size / 2}px`;
      target.appendChild(wave);

      window.setTimeout(() => {
        wave.remove();
        if (!target.querySelector('.ripple-wave')) {
          if (addedHost) target.classList.remove('ripple-host');
          if (addedRel) target.classList.remove('ripple-rel');
        }
      }, 540);
    };

    document.addEventListener('pointerdown', handlePointerDown, { passive: true });
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, []);

  return null;
}
