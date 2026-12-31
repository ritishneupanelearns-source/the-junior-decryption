import { useEffect, useRef } from 'react';
import { evaluateBrainyPose, renderBrainy3d } from '../logic/brainy3d';
import type { BrainyMood } from '../logic/brainyMascot';
import type { BrainyPaintTool } from '../logic/brainyPaintLogic';

export interface Brainy3dCanvasProps {
  mood: BrainyMood;
  activeTool: BrainyPaintTool;
  activeColor: string;
  className?: string;
}

const LOGICAL_SIZE = 112;

/**
 * Renders the zero-dependency articulated low-poly 3D Brainy mascot at 60fps.
 * Stays cozy in its footer pedestal, smoothly turning its 3D head, torso, and
 * glowing eyes to watch the user's cursor while holding the exact active tool.
 */
export function Brainy3dCanvas({
  mood,
  activeTool,
  activeColor,
  className,
}: Brainy3dCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const moodRef = useRef<BrainyMood>(mood);
  const toolRef = useRef<BrainyPaintTool>(activeTool);
  const colorRef = useRef<string>(activeColor);

  const cursorRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });
  const lookRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const moodStartRef = useRef<number>(0);

  useEffect(() => {
    moodRef.current = mood;
    moodStartRef.current = performance.now() * 0.001;
  }, [mood]);

  useEffect(() => {
    toolRef.current = activeTool;
  }, [activeTool]);

  useEffect(() => {
    colorRef.current = activeColor;
  }, [activeColor]);

  useEffect(() => {
    function onPointerMove(e: PointerEvent) {
      cursorRef.current = { x: e.clientX, y: e.clientY, active: true };
    }

    function onPointerLeaveWindow() {
      cursorRef.current.active = false;
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('mouseleave', onPointerLeaveWindow);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onPointerLeaveWindow);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = LOGICAL_SIZE * dpr;
    canvas.height = LOGICAL_SIZE * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const reduceMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduceMotion) {
      const pose = evaluateBrainyPose(moodRef.current, 0.25, 0, 0);
      renderBrainy3d(
        ctx,
        LOGICAL_SIZE,
        LOGICAL_SIZE,
        pose,
        toolRef.current,
        colorRef.current,
      );
      return;
    }

    let rafId = 0;
    const tick = (nowMs: number) => {
      const t = nowMs * 0.001;
      const cur = cursorRef.current;
      let targetLookX = 0;
      let targetLookY = 0;

      if (cur.active) {
        const rect = canvas.getBoundingClientRect();
        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top + rect.height * 0.5;
        const dx = (cur.x - cx) / Math.max(240, window.innerWidth * 0.5);
        const dy = (cur.y - cy) / Math.max(200, window.innerHeight * 0.5);
        targetLookX = Math.max(-1, Math.min(1, dx));
        targetLookY = Math.max(-1, Math.min(1, dy));
      }

      lookRef.current.x += (targetLookX - lookRef.current.x) * 0.14;
      lookRef.current.y += (targetLookY - lookRef.current.y) * 0.14;

      const localT = moodRef.current === 'giggle' ? t - moodStartRef.current : t;
      const pose = evaluateBrainyPose(
        moodRef.current,
        Math.max(0, localT),
        lookRef.current.x,
        lookRef.current.y,
      );
      renderBrainy3d(
        ctx,
        LOGICAL_SIZE,
        LOGICAL_SIZE,
        pose,
        toolRef.current,
        colorRef.current,
      );
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={LOGICAL_SIZE}
      height={LOGICAL_SIZE}
      aria-hidden="true"
      className={className}
    />
  );
}
