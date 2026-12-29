import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { SceneSnapshot } from '../logic/paintTypes';
import { computeTimelineSchedule, evaluateSceneAt } from '../logic/timelineEvaluator';
import { DEFAULT_ARTBOARD } from '../logic/viewport';
import { getCachedImage } from '../render/assetStore';
import { renderPaintScene } from '../render/canvasRenderer';
import styles from './Stage5Modals.module.css';

interface FullscreenPlayerProps {
  scene: SceneSnapshot;
  onExit: () => void;
}

type CueRunnerPhase = 'playing' | 'waitingClick' | 'finished';

export function FullscreenPlayer({ scene, onExit }: FullscreenPlayerProps) {
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);

  const schedule = useMemo(
    () => computeTimelineSchedule(scene.animations, 0),
    [scene.animations],
  );
  const cueCount = Math.max(1, schedule.cueEndTimesMs.length);

  const [cueIndex, setCueIndex] = useState(0);
  const [phase, setPhase] = useState<CueRunnerPhase>(
    scene.animations.length === 0 ? 'finished' : 'playing',
  );

  // Try native browser fullscreen when supported, falling back silently to fixed full-viewport overlay
  useEffect(() => {
    const el = overlayRef.current;
    if (el && typeof el.requestFullscreen === 'function') {
      void el.requestFullscreen().catch(() => {});
    }
    return () => {
      if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
        void document.exitFullscreen().catch(() => {});
      }
    };
  }, []);

  const drawFrameAt = useCallback(
    (elapsedMs: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const targetW = Math.round(DEFAULT_ARTBOARD.width * dpr);
      const targetH = Math.round(DEFAULT_ARTBOARD.height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const evalRes = evaluateSceneAt(scene, elapsedMs, 0);
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderPaintScene(ctx, DEFAULT_ARTBOARD.width, DEFAULT_ARTBOARD.height, scene, {
        viewport: { zoom: 1, panX: 0, panY: 0 },
        transformOverrides: evalRes.overrides,
        glowById: evalRes.glowById,
        imageLookup: (url) => getCachedImage(url),
      });
      ctx.restore();
    },
    [scene],
  );

  // Drive playback for the active cue
  useEffect(() => {
    if (scene.animations.length === 0) {
      drawFrameAt(0);
      return;
    }
    if (phase !== 'playing') return;

    const cueStartMs = cueIndex === 0 ? 0 : (schedule.cueEndTimesMs[cueIndex - 1] ?? 0);
    const cueEndMs = schedule.cueEndTimesMs[cueIndex] ?? schedule.totalDurationMs;
    const startTs = performance.now();

    const tick = (now: number) => {
      const nextTime = Math.min(cueEndMs, cueStartMs + (now - startTs));
      drawFrameAt(nextTime);

      if (nextTime < cueEndMs) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
        if (cueIndex + 1 < cueCount) {
          setPhase('waitingClick');
        } else {
          setPhase('finished');
        }
      }
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [cueCount, cueIndex, drawFrameAt, phase, schedule, scene.animations.length]);

  const advanceOrReplay = useCallback(() => {
    if (phase === 'waitingClick') {
      setCueIndex((i) => i + 1);
      setPhase('playing');
    } else if (phase === 'finished' && scene.animations.length > 0) {
      setCueIndex(0);
      setPhase('playing');
    }
  }, [phase, scene.animations.length]);

  // Keyboard support: Space / ArrowRight / Enter advance cues; Escape exits
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        onExit();
      } else if (e.code === 'Space' || e.key === 'ArrowRight' || e.key === 'Enter') {
        e.preventDefault();
        advanceOrReplay();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [advanceOrReplay, onExit]);

  return (
    <div
      ref={overlayRef}
      className={styles.fullscreenOverlay}
      role="dialog"
      aria-modal="true"
      aria-label="Fullscreen animation player"
    >
      <div className={styles.fullscreenTopBar}>
        <span className={styles.cuePill}>
          {scene.animations.length === 0
            ? 'Static Preview'
            : `Step Cue ${Math.min(cueIndex + 1, cueCount)} of ${cueCount}`}
        </span>

        <div className={styles.fullscreenActions}>
          {scene.animations.length > 0 ? (
            <button
              type="button"
              className={styles.fsBtn}
              onClick={() => {
                setCueIndex(0);
                setPhase('playing');
              }}
            >
              ↺ Replay
            </button>
          ) : null}
          <button type="button" className={styles.fsBtn} onClick={onExit}>
            ✕ Exit Fullscreen (Esc)
          </button>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        className={styles.stageCanvas}
        onClick={advanceOrReplay}
        aria-label="Fullscreen presentation canvas"
      />

      <div className={styles.promptBar}>
        {phase === 'waitingClick' ? (
          <>
            <span>Paused for &ldquo;On click&rdquo; — click canvas or tap Next!</span>
            <button
              type="button"
              className={styles.fsPrimaryBtn}
              onClick={advanceOrReplay}
            >
              Next Cue →
            </button>
          </>
        ) : phase === 'finished' ? (
          <>
            <span>
              {scene.animations.length === 0
                ? 'Add animations in the right panel to watch them play!'
                : 'Presentation finished!'}
            </span>
            {scene.animations.length > 0 ? (
              <button
                type="button"
                className={styles.fsPrimaryBtn}
                onClick={advanceOrReplay}
              >
                ▶ Replay
              </button>
            ) : null}
          </>
        ) : (
          <span>Playing animation… (Esc to exit)</span>
        )}
      </div>
    </div>
  );
}
