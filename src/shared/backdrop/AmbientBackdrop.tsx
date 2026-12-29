import { useEffect, useRef } from 'react';
import {
  createParticles,
  DEFAULT_PARTICLE_COLOR,
  getTargetParticleCount,
  lerpColor,
  lerpNumber,
  stepParticles,
  type Particle,
  type RgbColor,
} from './backdropEngine';
import { useBackdropStore } from './useBackdrop';
import styles from './AmbientBackdrop.module.css';

/**
 * Lightweight, non-invasive ambient particulate backdrop rendered on a single fixed
 * canvas. Pauses automatically when hidden, disabled, or under prefers-reduced-motion.
 */
export function AmbientBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const store = useBackdropStore();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !store) {
      return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    const reducedMotionQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let particles: Particle[] = [];
    let rafId: number | null = null;
    let lastTimeMs = 0;
    let elapsedSec = 0;

    let currentColor: RgbColor = { ...DEFAULT_PARTICLE_COLOR };
    let currentStrength = 0;
    let currentAttractorX = width / 2;
    let currentAttractorY = height / 2;
    let currentRadius = 130;

    let cachedRectX: number | null = null;
    let cachedRectY: number | null = null;
    let cachedRadius = 130;
    let observedEl: HTMLElement | null = null;
    let resizeObserver: ResizeObserver | null = null;

    const measureActiveTarget = () => {
      const { activeTarget } = store.getSnapshot();
      const el = activeTarget?.element ?? null;
      if (!el || !el.isConnected) {
        cachedRectX = null;
        cachedRectY = null;
        return;
      }
      const rect = el.getBoundingClientRect();
      cachedRectX = rect.left + rect.width / 2;
      cachedRectY = rect.top + rect.height / 2;
      // Gently hug the target element bounds when radius isn't larger than half the box.
      const naturalRadius = Math.max(rect.width, rect.height) * 0.42;
      cachedRadius = Math.max(activeTarget?.radius ?? 130, Math.min(240, naturalRadius));
    };

    const syncObserver = () => {
      const nextEl = store.getSnapshot().activeTarget?.element ?? null;
      if (nextEl === observedEl) {
        return;
      }
      resizeObserver?.disconnect();
      observedEl = nextEl;
      if (nextEl && typeof ResizeObserver === 'function') {
        resizeObserver = new ResizeObserver(measureActiveTarget);
        resizeObserver.observe(nextEl);
      }
      measureActiveTarget();
    };

    const resizeCanvas = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = getTargetParticleCount(width, height);
      if (particles.length === 0) {
        particles = createParticles(targetCount, width, height);
      } else if (particles.length < targetCount) {
        particles = particles.concat(
          createParticles(targetCount - particles.length, width, height),
        );
      } else if (particles.length > targetCount) {
        particles = particles.slice(0, targetCount);
      }
      measureActiveTarget();
    };

    const drawFrame = () => {
      const snap = store.getSnapshot();
      ctx.clearRect(0, 0, width, height);
      if (snap.disabled) {
        return;
      }

      const r = Math.round(currentColor.r);
      const g = Math.round(currentColor.g);
      const b = Math.round(currentColor.b);

      // Soft nebula lensing halo around the active focal point (no per-star shadowBlur).
      if (currentStrength > 0.04) {
        const haloRadius = Math.max(170, currentRadius * 1.65);
        const gradient = ctx.createRadialGradient(
          currentAttractorX,
          currentAttractorY,
          0,
          currentAttractorX,
          currentAttractorY,
          haloRadius,
        );
        gradient.addColorStop(
          0,
          `rgba(${r}, ${g}, ${b}, ${(0.22 * currentStrength).toFixed(4)})`,
        );
        gradient.addColorStop(
          0.45,
          `rgba(${r}, ${g}, ${b}, ${(0.09 * currentStrength).toFixed(4)})`,
        );
        gradient.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
        ctx.fillStyle = gradient;
        ctx.fillRect(
          currentAttractorX - haloRadius,
          currentAttractorY - haloRadius,
          haloRadius * 2,
          haloRadius * 2,
        );
      }

      // Render crisp twinkling starlight with faint parallax motion trails when pulled.
      const starBaseR = 248;
      const starBaseG = 244;
      const starBaseB = 255;

      for (const p of particles) {
        const twinkle =
          0.58 + 0.42 * Math.sin(elapsedSec * (0.75 + p.depth * 1.15) + p.phase);
        const alpha = p.alpha * twinkle;
        const mix = p.tintMix * Math.max(0.22, currentStrength * 0.9);
        const sr = Math.round(starBaseR + (r - starBaseR) * mix);
        const sg = Math.round(starBaseG + (g - starBaseG) * mix);
        const sb = Math.round(starBaseB + (b - starBaseB) * mix);

        // Micro motion streak only when a star is actively curving toward an attractor.
        const speed = Math.hypot(p.vx, p.vy);
        if (currentStrength > 0.12 && speed > 16) {
          const tailLen = Math.min(18, speed * 0.24);
          const tx = p.x - (p.vx / speed) * tailLen;
          const ty = p.y - (p.vy / speed) * tailLen;
          ctx.strokeStyle = `rgba(${sr}, ${sg}, ${sb}, ${(alpha * 0.4).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.6, p.radius * 0.65);
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        }

        ctx.fillStyle = `rgba(${sr}, ${sg}, ${sb}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();

        // Rare hero stars emit a delicate 4-point diffraction glint at peak twinkle.
        if (p.isGlint && twinkle > 0.72) {
          const arm = p.radius * (2.6 + (twinkle - 0.72) * 3.8);
          ctx.strokeStyle = `rgba(${sr}, ${sg}, ${sb}, ${(alpha * 0.48).toFixed(3)})`;
          ctx.lineWidth = 0.75;
          ctx.beginPath();
          ctx.moveTo(p.x - arm, p.y);
          ctx.lineTo(p.x + arm, p.y);
          ctx.moveTo(p.x, p.y - arm);
          ctx.lineTo(p.x, p.y + arm);
          ctx.stroke();
        }
      }
    };

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const renderStaticOrResume = () => {
      const snap = store.getSnapshot();
      syncObserver();
      if (snap.disabled) {
        stopLoop();
        ctx.clearRect(0, 0, width, height);
        return;
      }

      const prefersReduced = Boolean(reducedMotionQuery?.matches);
      if (prefersReduced) {
        stopLoop();
        currentColor = { ...snap.color };
        currentStrength = 0;
        drawFrame();
        return;
      }

      if (document.visibilityState !== 'visible') {
        stopLoop();
        return;
      }

      if (rafId === null) {
        lastTimeMs = performance.now();
        rafId = window.requestAnimationFrame(loop);
      }
    };

    const loop = (nowMs: number) => {
      rafId = null;
      const snap = store.getSnapshot();
      if (snap.disabled || document.visibilityState !== 'visible') {
        return;
      }

      const dtSec = Math.min(0.05, Math.max(0.001, (nowMs - lastTimeMs) / 1000));
      lastTimeMs = nowMs;
      elapsedSec += dtSec;

      const smooth = 1 - Math.exp(-dtSec * 3.2);
      currentColor = lerpColor(currentColor, snap.color, smooth);

      const hasActiveRect =
        snap.activeTarget !== null && cachedRectX !== null && cachedRectY !== null;
      const desiredStrength = hasActiveRect ? snap.activeTarget!.strength : 0;
      currentStrength = lerpNumber(currentStrength, desiredStrength, smooth);

      if (hasActiveRect && cachedRectX !== null && cachedRectY !== null) {
        currentAttractorX = lerpNumber(currentAttractorX, cachedRectX, smooth * 1.4);
        currentAttractorY = lerpNumber(currentAttractorY, cachedRectY, smooth * 1.4);
        currentRadius = lerpNumber(currentRadius, cachedRadius, smooth);
      }

      stepParticles(particles, {
        width,
        height,
        elapsedSec,
        dtSec,
        attractor:
          currentStrength > 0.01
            ? {
                x: currentAttractorX,
                y: currentAttractorY,
                radius: currentRadius,
                strength: currentStrength,
              }
            : null,
      });

      drawFrame();
      rafId = window.requestAnimationFrame(loop);
    };

    let scrollRafPending = false;
    const onScroll = () => {
      if (scrollRafPending) {
        return;
      }
      scrollRafPending = true;
      window.requestAnimationFrame(() => {
        scrollRafPending = false;
        measureActiveTarget();
      });
    };

    const onVisibility = () => renderStaticOrResume();
    const onReducedChange = () => renderStaticOrResume();
    const unsubscribe = store.subscribe(renderStaticOrResume);

    resizeCanvas();
    renderStaticOrResume();

    window.addEventListener('resize', resizeCanvas, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    reducedMotionQuery?.addEventListener('change', onReducedChange);

    return () => {
      stopLoop();
      unsubscribe();
      resizeObserver?.disconnect();
      window.removeEventListener('resize', resizeCanvas);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVisibility);
      reducedMotionQuery?.removeEventListener('change', onReducedChange);
    };
  }, [store]);

  return (
    <canvas
      ref={canvasRef}
      className={styles.canvas}
      aria-hidden="true"
      data-testid="ambient-backdrop"
    />
  );
}
