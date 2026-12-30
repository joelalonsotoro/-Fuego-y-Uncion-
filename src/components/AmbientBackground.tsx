import { useEffect, useRef } from 'react';

interface Orb {
  baseX: number;
  baseY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radiusRatio: number;
  freqX: number;
  freqY: number;
  phase: number;
  ampX: number;
  ampY: number;
  color: [number, number, number];
  alpha: number;
  pullFactor: number;
}

interface DustParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  twinklePhase: number;
  twinkleSpeed: number;
  color: [number, number, number];
  glow: number;
}

interface TouchWave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  lineWidth: number;
  color: [number, number, number];
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: [number, number, number];
}

const PALETTE: [number, number, number][] = [
  [59, 130, 246],  // Royal blue
  [147, 51, 234],  // Deep violet
  [244, 63, 94],   // Rose
  [251, 146, 60],  // Warm flame amber
];

function createOrbs(): Orb[] {
  return [
    {
      baseX: 0.16,
      baseY: 0.82,
      x: 0.16,
      y: 0.82,
      vx: 0,
      vy: 0,
      radiusRatio: 0.44,
      freqX: 0.00022,
      freqY: 0.00018,
      phase: 0.2,
      ampX: 0.09,
      ampY: 0.07,
      color: [37, 99, 235],
      alpha: 0.34,
      pullFactor: 0.18,
    },
    {
      baseX: 0.86,
      baseY: 0.2,
      x: 0.86,
      y: 0.2,
      vx: 0,
      vy: 0,
      radiusRatio: 0.4,
      freqX: 0.00019,
      freqY: 0.00024,
      phase: 2.1,
      ampX: 0.08,
      ampY: 0.09,
      color: [244, 63, 94],
      alpha: 0.26,
      pullFactor: 0.22,
    },
    {
      baseX: 0.14,
      baseY: 0.38,
      x: 0.14,
      y: 0.38,
      vx: 0,
      vy: 0,
      radiusRatio: 0.38,
      freqX: 0.00017,
      freqY: 0.00021,
      phase: 4.0,
      ampX: 0.07,
      ampY: 0.08,
      color: [147, 51, 234],
      alpha: 0.28,
      pullFactor: 0.16,
    },
    {
      baseX: 0.72,
      baseY: 0.76,
      x: 0.72,
      y: 0.76,
      vx: 0,
      vy: 0,
      radiusRatio: 0.34,
      freqX: 0.00021,
      freqY: 0.00016,
      phase: 5.3,
      ampX: 0.08,
      ampY: 0.06,
      color: [251, 146, 60],
      alpha: 0.18,
      pullFactor: 0.24,
    },
  ];
}

function createDust(width: number, height: number): DustParticle[] {
  const count = width < 640 ? 34 : 56;
  const particles: DustParticle[] = [];
  for (let i = 0; i < count; i += 1) {
    const color =
      i % 5 === 0
        ? PALETTE[3]
        : i % 4 === 0
        ? PALETTE[2]
        : i % 3 === 0
        ? PALETTE[1]
        : [208, 220, 255];
    particles.push({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.24,
      vy: -(0.14 + Math.random() * 0.34),
      size: 1.0 + Math.random() * 2.1,
      alpha: 0.22 + Math.random() * 0.45,
      twinklePhase: Math.random() * Math.PI * 2,
      twinkleSpeed: 0.0014 + Math.random() * 0.0024,
      color: color as [number, number, number],
      glow: 0,
    });
  }
  return particles;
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

    const orbs = createOrbs();
    let dust = createDust(width, height);
    let waves: TouchWave[] = [];
    let sparks: Spark[] = [];

    const pointer = {
      x: width * 0.5,
      y: height * 0.42,
      active: false,
      down: false,
      glow: 0,
      lastTrailAt: 0,
    };

    let colorIndex = 0;
    let rafId: number | null = null;
    let lastTime = performance.now();
    let scrollRatio = 0;

    const updateScrollRatio = () => {
      const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scrollRatio = Math.min(1, Math.max(0, window.scrollY / docH));
    };

    const resize = () => {
      const prevW = width;
      const prevH = height;
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (Math.abs(width - prevW) > 120 || Math.abs(height - prevH) > 120) {
        dust = createDust(width, height);
      } else {
        const sx = width / prevW;
        const sy = height / prevH;
        for (const p of dust) {
          p.x *= sx;
          p.y *= sy;
        }
      }
      updateScrollRatio();
    };

    const spawnTouchBurst = (x: number, y: number, strength = 1) => {
      const color = PALETTE[colorIndex % PALETTE.length];
      colorIndex += 1;

      const baseMax = Math.min(width, height) * (0.28 + 0.08 * strength);
      waves.push({
        x,
        y,
        radius: 8,
        maxRadius: baseMax,
        alpha: 0.42 * strength,
        lineWidth: 2,
        color,
      });

      if (strength >= 0.9) {
        const secondaryColor = PALETTE[(colorIndex + 1) % PALETTE.length];
        waves.push({
          x,
          y,
          radius: 2,
          maxRadius: baseMax * 0.65,
          alpha: 0.28,
          lineWidth: 1.5,
          color: secondaryColor,
        });
      }

      // Repel nearby ambient motes and illuminate them
      const influenceRadius = Math.max(150, Math.min(width, height) * 0.32);
      for (const p of dust) {
        const dx = p.x - x;
        const dy = p.y - y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0 && dist < influenceRadius) {
          const factor = (1 - dist / influenceRadius) * 2.8 * strength;
          p.vx += (dx / dist) * factor;
          p.vy += (dy / dist) * factor;
          p.glow = Math.min(1, p.glow + (1 - dist / influenceRadius) * 0.95);
        }
      }

      // Delicate ember sparks radiating from touch point
      const sparkCount = strength >= 0.9 ? (width < 640 ? 11 : 14) : 4;
      for (let i = 0; i < sparkCount; i += 1) {
        const angle = (Math.PI * 2 * i) / sparkCount + (Math.random() - 0.5) * 0.45;
        const speed = (0.8 + Math.random() * 2.2) * strength;
        const sparkColor = Math.random() > 0.35 ? color : [242, 244, 255];
        sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.35,
          size: 1.2 + Math.random() * 2.2,
          life: 0,
          maxLife: 520 + Math.random() * 480,
          color: sparkColor as [number, number, number],
        });
      }

      // Keep arrays bounded on rapid taps
      if (waves.length > 14) waves = waves.slice(-14);
      if (sparks.length > 90) sparks = sparks.slice(-90);
    };

    const drawFrame = (now: number, staticOnly = false) => {
      const dt = Math.min(48, Math.max(8, now - lastTime));
      const dtScale = dt / 16.67;
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      // Subtle deep indigo base gradient for richer depth
      const baseGrad = ctx.createLinearGradient(0, 0, width * 0.3, height);
      baseGrad.addColorStop(0, '#090B20');
      baseGrad.addColorStop(0.5, '#08091A');
      baseGrad.addColorStop(1, '#0C0D26');
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, 0, width, height);

      // 1. Drifting aurora orbs with smooth touch attraction
      const minDim = Math.max(width, height);
      const pointerNx = pointer.x / Math.max(1, width);
      const pointerNy = pointer.y / Math.max(1, height);

      for (const orb of orbs) {
        const floatX = orb.baseX + Math.sin(now * orb.freqX + orb.phase) * orb.ampX;
        const floatY =
          orb.baseY +
          Math.cos(now * orb.freqY + orb.phase) * orb.ampY -
          (scrollRatio - 0.5) * 0.08;

        const targetX = pointer.active
          ? floatX + (pointerNx - floatX) * orb.pullFactor
          : floatX;
        const targetY = pointer.active
          ? floatY + (pointerNy - floatY) * orb.pullFactor
          : floatY;

        if (staticOnly) {
          orb.x = orb.baseX;
          orb.y = orb.baseY;
        } else {
          orb.x += (targetX - orb.x) * 0.035 * dtScale;
          orb.y += (targetY - orb.y) * 0.035 * dtScale;
        }

        const cx = orb.x * width;
        const cy = orb.y * height;
        const r = Math.min(minDim * orb.radiusRatio, 540);
        const pulse = staticOnly
          ? 1
          : 1 + Math.sin(now * 0.0007 + orb.phase) * 0.06 + pointer.glow * 0.05;

        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * pulse);
        const [cr, cg, cb] = orb.color;
        grad.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${orb.alpha})`);
        grad.addColorStop(0.45, `rgba(${cr}, ${cg}, ${cb}, ${orb.alpha * 0.42})`);
        grad.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, r * pulse, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Soft halo following active touch/cursor
      if (!staticOnly) {
        const targetGlow = pointer.down ? 1 : pointer.active ? 0.55 : 0;
        pointer.glow += (targetGlow - pointer.glow) * 0.08 * dtScale;

        if (pointer.glow > 0.02) {
          const haloRadius = Math.min(width, height) * (pointer.down ? 0.34 : 0.28);
          const halo = ctx.createRadialGradient(
            pointer.x,
            pointer.y,
            0,
            pointer.x,
            pointer.y,
            haloRadius
          );
          halo.addColorStop(0, `rgba(96, 165, 250, ${0.2 * pointer.glow})`);
          halo.addColorStop(0.45, `rgba(147, 51, 234, ${0.1 * pointer.glow})`);
          halo.addColorStop(1, 'rgba(8, 9, 26, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(pointer.x, pointer.y, haloRadius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 3. Expanding concentric touch waves
      if (!staticOnly && waves.length > 0) {
        const nextWaves: TouchWave[] = [];
        for (const w of waves) {
          w.radius += (w.maxRadius - w.radius) * 0.075 * dtScale + 1.4 * dtScale;
          w.alpha *= Math.pow(0.94, dtScale);
          if (w.alpha > 0.015 && w.radius < w.maxRadius * 1.05) {
            const [wr, wg, wb] = w.color;
            ctx.strokeStyle = `rgba(${wr}, ${wg}, ${wb}, ${w.alpha})`;
            ctx.lineWidth = w.lineWidth;
            ctx.beginPath();
            ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
            ctx.stroke();
            nextWaves.push(w);
          }
        }
        waves = nextWaves;
      }

      // 4. Floating luminous embers / sanctuary dust
      for (const p of dust) {
        if (!staticOnly) {
          const sway = Math.sin(now * 0.0008 + p.twinklePhase) * 0.02;
          p.x += (p.vx + sway) * dtScale;
          p.y += p.vy * dtScale;

          // Gentle velocity damping back to calm upward drift
          p.vx *= Math.pow(0.97, dtScale);
          p.vy = p.vy * Math.pow(0.97, dtScale) + -0.22 * (1 - Math.pow(0.97, dtScale));
          p.glow = Math.max(0, p.glow - 0.018 * dtScale);

          // Gentle swirl pull near active touch/drag
          if (pointer.active && pointer.glow > 0.2) {
            const dx = pointer.x - p.x;
            const dy = pointer.y - p.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 14 && dist < 130) {
              const swirl = (1 - dist / 130) * 0.06 * dtScale;
              p.vx += (-dy / dist) * swirl;
              p.vy += (dx / dist) * swirl;
              p.glow = Math.min(1, p.glow + 0.04 * dtScale);
            }
          }

          if (p.y < -12) {
            p.y = height + 12;
            p.x = Math.random() * width;
          }
          if (p.x < -12) p.x = width + 12;
          if (p.x > width + 12) p.x = -12;
        }

        const twinkle = 0.65 + 0.35 * Math.sin(now * p.twinkleSpeed + p.twinklePhase);
        const alpha = Math.min(0.95, p.alpha * twinkle + p.glow * 0.45);
        const radius = p.size * (1 + p.glow * 0.9);
        const [pr, pg, pb] = p.color;

        if (p.glow > 0.1 || p.size > 2.2) {
          const mg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius * 3.2);
          mg.addColorStop(0, `rgba(${pr}, ${pg}, ${pb}, ${alpha * 0.55})`);
          mg.addColorStop(1, `rgba(${pr}, ${pg}, ${pb}, 0)`);
          ctx.fillStyle = mg;
          ctx.beginPath();
          ctx.arc(p.x, p.y, radius * 3.2, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = `rgba(${pr}, ${pg}, ${pb}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // 5. Touch burst sparks
      if (!staticOnly && sparks.length > 0) {
        const nextSparks: Spark[] = [];
        for (const s of sparks) {
          s.life += dt;
          if (s.life < s.maxLife) {
            s.x += s.vx * dtScale;
            s.y += s.vy * dtScale;
            s.vx *= Math.pow(0.94, dtScale);
            s.vy = s.vy * Math.pow(0.94, dtScale) - 0.025 * dtScale;

            const progress = s.life / s.maxLife;
            const alpha = (1 - progress) * (1 - progress) * 0.85;
            const [sr, sg, sb] = s.color;
            const sparkR = s.size * (1 - progress * 0.45);

            const sgGrad = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, sparkR * 2.8);
            sgGrad.addColorStop(0, `rgba(${sr}, ${sg}, ${sb}, ${alpha})`);
            sgGrad.addColorStop(1, `rgba(${sr}, ${sg}, ${sb}, 0)`);
            ctx.fillStyle = sgGrad;
            ctx.beginPath();
            ctx.arc(s.x, s.y, sparkR * 2.8, 0, Math.PI * 2);
            ctx.fill();

            nextSparks.push(s);
          }
        }
        sparks = nextSparks;
      }

      if (!staticOnly) {
        rafId = window.requestAnimationFrame((t) => drawFrame(t, false));
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
      pointer.down = true;
      pointer.lastTrailAt = performance.now();
      if (!prefersReduced) {
        spawnTouchBurst(e.clientX, e.clientY, 1);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;

      if (!prefersReduced && (pointer.down || e.pointerType === 'mouse')) {
        const now = performance.now();
        if (now - pointer.lastTrailAt > (pointer.down ? 55 : 140)) {
          pointer.lastTrailAt = now;
          if (pointer.down) {
            spawnTouchBurst(e.clientX, e.clientY, 0.42);
          } else {
            // Subtle floating ember trail on desktop hover
            const color = PALETTE[Math.floor(Math.random() * PALETTE.length)];
            sparks.push({
              x: e.clientX + (Math.random() - 0.5) * 10,
              y: e.clientY + (Math.random() - 0.5) * 10,
              vx: (Math.random() - 0.5) * 0.5,
              vy: -0.4 - Math.random() * 0.6,
              size: 1.4 + Math.random() * 1.4,
              life: 0,
              maxLife: 480 + Math.random() * 320,
              color,
            });
            if (sparks.length > 90) sparks = sparks.slice(-90);
          }
        }
      }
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
    window.addEventListener('scroll', updateScrollRatio, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', handlePointerUp, { passive: true });
    window.addEventListener('pointercancel', handlePointerUp, { passive: true });
    document.addEventListener('pointerleave', handlePointerLeave, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', updateScrollRatio);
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
