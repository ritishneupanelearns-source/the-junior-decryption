import { useCallback, useEffect, useRef, useState } from 'react';
import type { ObjectTransform, SceneSnapshot } from '../logic/paintTypes';
import {
  computeTimelineSchedule,
  evaluateSceneAt,
  evaluateSingleStepAt,
} from '../logic/timelineEvaluator';

export type PlaybackMode = 'idle' | 'playingAll' | 'previewStep';

export interface PlaybackViewState {
  mode: PlaybackMode;
  activeStepIds: string[];
  elapsedMs: number;
  overrides: Record<string, ObjectTransform> | undefined;
  glowById: Record<string, number> | undefined;
}

const IDLE_PLAYBACK: PlaybackViewState = {
  mode: 'idle',
  activeStepIds: [],
  elapsedMs: 0,
  overrides: undefined,
  glowById: undefined,
};

const EDITOR_CLICK_BEAT_MS = 350;

export function useAnimationPlayback(scene: SceneSnapshot) {
  const [playback, setPlayback] = useState<PlaybackViewState>(IDLE_PLAYBACK);
  const rafRef = useRef<number | null>(null);
  const endTimerRef = useRef<number | null>(null);
  const sceneRef = useRef(scene);

  useEffect(() => {
    sceneRef.current = scene;
  }, [scene]);

  const clearHandles = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (endTimerRef.current !== null) {
      window.clearTimeout(endTimerRef.current);
      endTimerRef.current = null;
    }
  }, []);

  const stopPlayback = useCallback(() => {
    clearHandles();
    setPlayback(IDLE_PLAYBACK);
  }, [clearHandles]);

  useEffect(() => stopPlayback, [stopPlayback]);

  const playAll = useCallback(() => {
    const currentScene = sceneRef.current;
    if (currentScene.animations.length === 0) return;

    clearHandles();

    const schedule = computeTimelineSchedule(
      currentScene.animations,
      EDITOR_CLICK_BEAT_MS,
    );
    const totalMs = Math.max(150, schedule.totalDurationMs);
    const startTs = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTs;
      const clamped = Math.min(totalMs, elapsed);
      const evalResult = evaluateSceneAt(sceneRef.current, clamped, EDITOR_CLICK_BEAT_MS);

      setPlayback({
        mode: 'playingAll',
        activeStepIds: evalResult.activeStepIds,
        elapsedMs: clamped,
        overrides: evalResult.overrides,
        glowById: evalResult.glowById,
      });

      if (elapsed < totalMs) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
        endTimerRef.current = window.setTimeout(() => {
          endTimerRef.current = null;
          setPlayback(IDLE_PLAYBACK);
        }, 320);
      }
    };

    rafRef.current = window.requestAnimationFrame(tick);
  }, [clearHandles]);

  const previewStep = useCallback(
    (stepId: string) => {
      const step = sceneRef.current.animations.find((s) => s.id === stepId);
      if (!step) return;

      clearHandles();

      const duration = Math.max(150, step.durationMs);
      const startTs = performance.now();

      const tick = (now: number) => {
        const elapsed = now - startTs;
        const clamped = Math.min(duration, elapsed);
        const overrides = evaluateSingleStepAt(sceneRef.current, step, clamped);

        setPlayback({
          mode: 'previewStep',
          activeStepIds: [step.id],
          elapsedMs: clamped,
          overrides,
          glowById: step.effect === 'glow' ? { [step.targetId]: 1 } : undefined,
        });

        if (elapsed < duration) {
          rafRef.current = window.requestAnimationFrame(tick);
        } else {
          rafRef.current = null;
          endTimerRef.current = window.setTimeout(() => {
            endTimerRef.current = null;
            setPlayback(IDLE_PLAYBACK);
          }, 260);
        }
      };

      rafRef.current = window.requestAnimationFrame(tick);
    },
    [clearHandles],
  );

  return {
    playback,
    isPlaying: playback.mode !== 'idle',
    playAll,
    previewStep,
    stopPlayback,
  };
}
