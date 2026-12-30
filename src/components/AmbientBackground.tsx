import { useEffect, useRef } from 'react';

interface SoftGlow {
  baseX: number;
  baseY: number;
  x: number;
  y: number;
  radiusRatio: number;
  freqX: number;
  freqY: number;
  phase: number;
  ampX: number;
  ampY: number;
  scrollParallaxX: number;
  scrollParallaxY: number;
  color: [number, number, number];
  alpha: number;
}

interface Ripple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

export function AmbientBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = Math.max(1, window.innerWidth);
    let height = Math.max(1, window.innerHeight);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const glows: SoftGlow[] = [
      {
        baseX: 0.2,
        baseY: 0.16,
        x: 0.2,
        y: 0.16,
        radiusRatio: 0.56,
        freqX: 0.00014,
        freqY: 0.00011,
        phase: 0.4,
        ampX: 0.06,
        ampY: 0.04,
        scrollParallaxX: 0.22,
        scrollParallaxY: 0.38,
        color: [59, 130, 246], // Clean royal blue
        alpha: 0.2,
      },
      {
        baseX: 0.84,
        baseY: 0.78,
        x: 0.84,
        y: 0.78,
        radiusRatio: 0.52,
        freqX: 0.00012,
        freqY: 0.00015,
        phase: 2.6,
        ampX: 0.05,
        ampY: 0.05,
        scrollParallaxX: -0.18,
        scrollParallaxY: -0.42,
        color: [99, 102, 241], // Soft indigo
        alpha: 0.18,
      },
      {
        baseX: 0.76,
        baseY: 0.22,
        x: 0.76,
        y: 0.22,
        radiusRatio: 0.38,
        freqX: 0.0001,
        freqY: 0.00013,
        phase: 4.4,
        ampX: 0.04,
        ampY: 0.04,
        scrollParallaxX: -0.12,
        scrollParallaxY: 0.28,
        color: [168, 85, 247], // Subtle violet accent
        alpha: 0.11,
      },
    ];

    let ripples: Ripple[] = [];

    const pointer = {
      x: width * 0.5,
      y: height * 0.35,
      targetX: width * 0.5,
      targetY: height * 0.35,
      active: false,
      down: false,
      strength: 0,
    };

    const scroll = {
      rawY: window.scrollY || 0,
      smoothY: window.scrollY || 0,
      velocity: 0,
      ratio: 0,
    };

    let rafId: number | null = null;
    let lastTime = performance.now();

    const updateScrollTarget = () => {
      scroll.rawY = window.scrollY || 0;
    };

    const resize = () => {
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = (now: number, staticOnly = false) => {
      const dt = Math.min(48, Math.max(8, now - lastTime));
      const dtScale = dt / 16.67;
      lastTime = now;

      // Smooth scroll state & velocity
      const prevSmoothY = scroll.smoothY;
      if (staticOnly) {
        scroll.smoothY = scroll.rawY;
        scroll.velocity = 0;
      } else {
        scroll.smoothY += (scroll.rawY - scroll.smoothY) * Math.min(1, 0.1 * dtScale);
        scroll.velocity = (scroll.smoothY - prevSmoothY) / dtScale;
      }
      const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scroll.ratio = Math.min(1, Math.max(0, scroll.smoothY / docH));
      const speedBoost = Math.min(1, Math.abs(scroll.velocity) / 28);

      // Smooth pointer tracking
      if (!staticOnly) {
        pointer.x += (pointer.targetX - pointer.x) * Math.min(1, 0.14 * dtScale);
        pointer.y += (pointer.targetY - pointer.y) * Math.min(1, 0.14 * dtScale);
        const targetStrength = pointer.down ? 1 : pointer.active ? 0.65 : 0;
        pointer.strength += (targetStrength - pointer.strength) * Math.min(1, 0.1 * dtScale);
      }

      // 1. Clean midnight base gradient
      const baseGrad = ctx.createLinearGradient(0, 0, 0, height);
      baseGrad.addColorStop(0, '#070817');
      baseGrad.addColorStop(0.55, '#080A1D');
      baseGrad.addColorStop(1, '#0B0D24');
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, 0, width, height);

      // 2. Soft modern aurora glows with gentle drift & scroll parallax
      const maxDim = Math.max(width, height);
      const pointerNx = pointer.x / Math.max(1, width);
      const pointerNy = pointer.y / Math.max(1, height);

      for (const g of glows) {
        const driftX = staticOnly ? 0 : Math.sin(now * g.freqX + g.phase) * g.ampX;
        const driftY = staticOnly ? 0 : Math.cos(now * g.freqY + g.phase) * g.ampY;
        const parallaxX = (scroll.ratio - 0.5) * g.scrollParallaxX;
        const parallaxY = (scroll.ratio - 0.5) * g.scrollParallaxY;

        let targetX = g.baseX + driftX + parallaxX;
        let targetY = g.baseY + driftY + parallaxY;

        if (!staticOnly && pointer.strength > 0.05) {
          targetX += (pointerNx - targetX) * 0.09 * pointer.strength;
          targetY += (pointerNy - targetY) * 0.09 * pointer.strength;
        }

        if (staticOnly) {
          g.x = targetX;
          g.y = targetY;
        } else {
          g.x += (targetX - g.x) * Math.min(1, 0.06 * dtScale);
          g.y += (targetY - g.y) * Math.min(1, 0.06 * dtScale);
        }

        const cx = g.x * width;
        const cy = g.y * height;
        const r = Math.min(maxDim * g.radiusRatio, 680) * (1 + speedBoost * 0.08);
        const alpha = g.alpha + speedBoost * 0.035;
        const [cr, cg, cb] = g.color;

        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        grad.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${alpha})`);
        grad.addColorStop(0.5, `rgba(${cr}, ${cg}, ${cb}, ${alpha * 0.35})`);
        grad.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Soft diagonal light band moving subtly with scroll
      const bandY = height * (0.12 + scroll.ratio * 0.76);
      const bandGrad = ctx.createLinearGradient(0, bandY - 140, width * 0.35, bandY + 140);
      bandGrad.addColorStop(0, 'rgba(96, 165, 250, 0)');
      bandGrad.addColorStop(0.5, `rgba(129, 140, 248, ${0.035 + speedBoost * 0.035})`);
      bandGrad.addColorStop(1, 'rgba(96, 165, 250, 0)');
      ctx.fillStyle = bandGrad;
      ctx.fillRect(0, bandY - 140, width, 280);

      // 4. Minimal architectural dot grid reactive to scroll and touch
      const spacing = width < 640 ? 32 : 38;
      const scrollOffsetY = -(scroll.smoothY * 0.22) % spacing;
      const pointerRadius = width < 640 ? 150 : 210;
      const cols = Math.ceil(width / spacing) + 1;
      const rows = Math.ceil(height / spacing) + 2;

      // Update expanding ripples (used to subtly lift/brighten dots too)
      if (!staticOnly && ripples.length > 0) {
        const nextRipples: Ripple[] = [];
        for (const r of ripples) {
          r.radius += (r.maxRadius - r.radius) * 0.08 * dtScale + 1.6 * dtScale;
          r.alpha *= Math.pow(0.935, dtScale);
          if (r.alpha > 0.012 && r.radius < r.maxRadius * 1.05) {
            nextRipples.push(r);
          }
        }
        ripples = nextRipples;
      }

      for (let row = -1; row < rows; row += 1) {
        const baseY = row * spacing + scrollOffsetY;
        if (baseY < -spacing || baseY > height + spacing) continue;

        // Subtle fade near top/bottom edges
        const edgeFade = Math.min(1, baseY / 90, (height - baseY) / 90);
        if (edgeFade <= 0.02) continue;

        // Horizontal wave band from scroll position
        const distFromBand = Math.abs(baseY - bandY);
        const bandHighlight = Math.max(0, 1 - distFromBand / 170) * (0.14 + speedBoost * 0.14);

        for (let col = 0; col < cols; col += 1) {
          const baseX = col * spacing + (spacing * 0.5);
          let dxDot = 0;
          let dyDot = 0;
          let boost = bandHighlight;

          // Pointer / touch proximity illumination
          if (!staticOnly && pointer.strength > 0.03) {
            const dx = baseX - pointer.x;
            const dy = baseY - pointer.y;
            const dist = Math.hypot(dx, dy);
            if (dist < pointerRadius) {
              const t = 1 - dist / pointerRadius;
              const eased = t * t;
              boost += eased * 0.42 * pointer.strength;
              const push = eased * (pointer.down ? 7 : 3.5) * pointer.strength;
              if (dist > 0.5) {
                dxDot += (dx / dist) * push;
                dyDot += (dy / dist) * push;
              }
            }
          }

          // Subtle wave displacement when tapping
          if (!staticOnly && ripples.length > 0) {
            for (const rip of ripples) {
              const rdx = baseX - rip.x;
              const rdy = baseY - rip.y;
              const rdist = Math.hypot(rdx, rdy);
              const waveDiff = Math.abs(rdist - rip.radius);
              if (waveDiff < 44 && rdist > 0.5) {
                const waveT = (1 - waveDiff / 44) * rip.alpha;
                boost += waveT * 0.72;
                dxDot += (rdx / rdist) * waveT * 8;
                dyDot += (rdy / rdist) * waveT * 8;
              }
            }
          }

          const finalAlpha = Math.min(0.75, (0.095 + boost) * edgeFade);
          const dotSize = 1.05 + Math.min(1.6, boost * 2.2);

          if (boost > 0.08) {
            ctx.fillStyle = `rgba(147, 197, 253, ${finalAlpha})`;
          } else {
            ctx.fillStyle = `rgba(184, 188, 224, ${finalAlpha})`;
          }
          ctx.beginPath();
          ctx.arc(baseX + dxDot, baseY + dyDot, dotSize, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 5. Minimalist soft ripple rings on touch
      if (!staticOnly && ripples.length > 0) {
        for (const rip of ripples) {
          ctx.strokeStyle = `rgba(147, 197, 253, ${rip.alpha * 0.5})`;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.arc(rip.x, rip.y, rip.radius, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // 6. Soft spotlight under finger/cursor
      if (!staticOnly && pointer.strength > 0.04) {
        const spotR = width < 640 ? 180 : 240;
        const spot = ctx.createRadialGradient(
          pointer.x,
          pointer.y,
          0,
          pointer.x,
          pointer.y,
          spotR
        );
        spot.addColorStop(0, `rgba(96, 165, 250, ${0.12 * pointer.strength})`);
        spot.addColorStop(0.55, `rgba(99, 102, 241, ${0.045 * pointer.strength})`);
        spot.addColorStop(1, 'rgba(8, 9, 26, 0)');
        ctx.fillStyle = spot;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, spotR, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!staticOnly) {
        rafId = window.requestAnimationFrame((t) => drawFrame(t, false));
      }
    };

    const spawnRipple = (x: number, y: number, scale = 1) => {
      ripples.push({
        x,
        y,
        radius: 6,
        maxRadius: Math.min(width, height) * (0.26 * scale + 0.06),
        alpha: 0.55 * scale,
      });
      if (ripples.length > 6) ripples = ripples.slice(-6);
    };

    const handlePointerDown = (e: PointerEvent) => {
      pointer.targetX = e.clientX;
      pointer.targetY = e.clientY;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
      pointer.down = true;
      if (!prefersReduced) {
        spawnRipple(e.clientX, e.clientY, 1);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      pointer.targetX = e.clientX;
      pointer.targetY = e.clientY;
      pointer.active = true;
    };

    const handlePointerUp = () => {
      pointer.down = false;
    };

    const handlePointerLeave = () => {
      pointer.down = false;
      pointer.active = false;
    };

    const handleVisibility = () => {
      if (prefersReduced) return;
      if (document.hidden) {
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
      } else if (rafId === null) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame((t) => drawFrame(t, false));
      }
    };

    resize();
    if (prefersReduced) {
      drawFrame(performance.now(), true);
    } else {
      rafId = window.requestAnimationFrame((t) => drawFrame(t, false));
    }

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('scroll', updateScrollTarget, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', handlePointerUp, { passive: true });
    window.addEventListener('pointercancel', handlePointerUp, { passive: true });
    document.addEventListener('pointerleave', handlePointerLeave, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', updateScrollTarget);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      document.removeEventListener('pointerleave', handlePointerLeave);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      id="ambient-bg"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}
