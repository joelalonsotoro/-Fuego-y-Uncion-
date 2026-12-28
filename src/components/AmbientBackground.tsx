import { useEffect, useRef } from 'react';

export function AmbientBackground() {
  const orb1Ref = useRef<HTMLDivElement>(null);
  const orb2Ref = useRef<HTMLDivElement>(null);
  const orb3Ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let pulseBoost = 1;
    let lastNx = 0.5;
    let lastNy = 0.4;
    let pulseTimer: number | null = null;

    const getScrollRatio = () => {
      const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      return Math.min(1, Math.max(0, window.scrollY / docH));
    };

    const applyInteraction = (nx: number, ny: number, scrollRatio: number) => {
      const dx = (nx - 0.5) * 34;
      const dy = (ny - 0.5) * 34;
      const s = scrollRatio * 24;

      if (orb1Ref.current) {
        orb1Ref.current.style.transform = `translate3d(${(dx * 1.1).toFixed(1)}px, ${(dy * 0.9 - s).toFixed(1)}px, 0) scale(${pulseBoost})`;
      }
      if (orb2Ref.current) {
        orb2Ref.current.style.transform = `translate3d(${(-dx * 0.9).toFixed(1)}px, ${(-dy * 1.1 + s * 0.6).toFixed(1)}px, 0) scale(${pulseBoost})`;
      }
      if (orb3Ref.current) {
        orb3Ref.current.style.transform = `translate3d(${(dx * 0.7).toFixed(1)}px, ${(-dy * 0.7 - s * 0.5).toFixed(1)}px, 0) scale(${pulseBoost})`;
      }
    };

    const handleMove = (e: PointerEvent) => {
      lastNx = e.clientX / Math.max(1, window.innerWidth);
      lastNy = e.clientY / Math.max(1, window.innerHeight);
      applyInteraction(lastNx, lastNy, getScrollRatio());
    };

    const handleScroll = () => {
      applyInteraction(lastNx, lastNy, getScrollRatio());
    };

    const handleDown = (e: PointerEvent) => {
      lastNx = e.clientX / Math.max(1, window.innerWidth);
      lastNy = e.clientY / Math.max(1, window.innerHeight);
      pulseBoost = 1.14;
      applyInteraction(lastNx, lastNy, getScrollRatio());
      if (pulseTimer) window.clearTimeout(pulseTimer);
      pulseTimer = window.setTimeout(() => {
        pulseBoost = 1;
        applyInteraction(lastNx, lastNy, getScrollRatio());
      }, 260);
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('pointerdown', handleDown, { passive: true });

    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('pointerdown', handleDown);
      if (pulseTimer) window.clearTimeout(pulseTimer);
    };
  }, []);

  return (
    <div
      id="ambient-bg"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <div ref={orb1Ref} className="ambient-orb ambient-orb-1" />
      <div ref={orb2Ref} className="ambient-orb ambient-orb-2" />
      <div ref={orb3Ref} className="ambient-orb ambient-orb-3" />
    </div>
  );
}
