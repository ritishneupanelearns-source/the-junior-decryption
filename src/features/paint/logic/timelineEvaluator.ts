import type {
  AnimationEffectType,
  AnimationStartMode,
  AnimationStep,
  MotionPath,
  ObjectTransform,
  SceneSnapshot,
} from './paintTypes';
import { buildPresetMotionPath, sampleMotionPathAt } from './motionPathMath';

export interface OnionGhostFrame {
  timeMs: number;
  tint: string;
  alpha: number;
  overrides: Record<string, ObjectTransform>;
}

export interface ScheduledStepWindow {
  step: AnimationStep;
  index: number;
  cueIndex: number;
  startMs: number;
  endMs: number;
  anchorMs: number;
}

export interface TimelineSchedule {
  windows: ScheduledStepWindow[];
  totalDurationMs: number;
  cueEndTimesMs: number[];
}

export const DEFAULT_ANIMATION_DURATION_MS = 1000;
export const DEFAULT_CLICK_PAUSE_MS = 1000;

export const EFFECT_LABELS: Record<AnimationEffectType, string> = {
  fadeIn: 'Fade In',
  fadeOut: 'Fade Out',
  grow: 'Grow',
  shrink: 'Shrink',
  movePath: 'Move Path',
  reflect: 'Reflect',
  pulse: 'Pulse',
  heartbeat: 'Heartbeat',
  glow: 'Glow',
  bounce: 'Bounce',
  squashStretch: 'Squash & Stretch',
};

export const START_MODE_LABELS: Record<AnimationStartMode, string> = {
  onClick: 'On click',
  withPrevious: 'With previous',
  afterPrevious: 'After previous',
};

export function easeInOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

/**
 * Computes deterministic start/end windows and click-cue boundaries for a
 * PowerPoint-style animation list.
 *
 * When `onClickPauseMs > 0` (e.g. continuous preview or video export), each
 * subsequent `onClick` step waits `onClickPauseMs` after the previous cue completes.
 * When `onClickPauseMs === 0` (interactive click-to-advance or continuous Play All),
 * cues chain cleanly one after another.
 */
export function computeTimelineSchedule(
  steps: readonly AnimationStep[],
  onClickPauseMs = 0,
): TimelineSchedule {
  const windows: ScheduledStepWindow[] = [];
  const cueEndTimesMs: number[] = [];

  let currentCueIndex = -1;
  let currentCueMaxEnd = 0;
  let prevWindow: ScheduledStepWindow | null = null;

  for (let i = 0; i < steps.length; i += 1) {
    const step = steps[i];
    if (!step) continue;

    const duration = Math.max(100, step.durationMs);
    const delay = Math.max(0, step.delayMs);

    let anchorMs = 0;

    if (i === 0 || step.startMode === 'onClick') {
      if (currentCueIndex >= 0) {
        cueEndTimesMs.push(currentCueMaxEnd);
      }
      currentCueIndex += 1;
      const prevEnd = i === 0 ? 0 : currentCueMaxEnd + onClickPauseMs;
      anchorMs = prevEnd;
      currentCueMaxEnd = prevEnd;
    } else if (step.startMode === 'withPrevious' && prevWindow) {
      anchorMs = prevWindow.startMs;
    } else if (step.startMode === 'afterPrevious' && prevWindow) {
      anchorMs = prevWindow.endMs;
    }

    const startMs = anchorMs + delay;
    const endMs = startMs + duration;
    currentCueMaxEnd = Math.max(currentCueMaxEnd, endMs);

    const scheduled: ScheduledStepWindow = {
      step,
      index: i,
      cueIndex: Math.max(0, currentCueIndex),
      startMs,
      endMs,
      anchorMs,
    };
    windows.push(scheduled);
    prevWindow = scheduled;
  }

  if (currentCueIndex >= 0) {
    cueEndTimesMs.push(currentCueMaxEnd);
  }

  const totalDurationMs =
    windows.length === 0 ? 0 : Math.max(...windows.map((w) => w.endMs));

  return {
    windows,
    totalDurationMs,
    cueEndTimesMs,
  };
}

function resolveStepCurve(step: AnimationStep, rawProgress: number): number {
  const clamped = Math.max(0, Math.min(1, rawProgress));
  if (step.returnToOrigin) {
    // Smooth round-trip: animate 0 -> 1 in first half, then smoothly undo 1 -> 0.
    return clamped <= 0.5
      ? easeInOutCubic(clamped * 2)
      : easeInOutCubic((1 - clamped) * 2);
  }
  return easeInOutCubic(clamped);
}

function applyEffectProgress(
  acc: ObjectTransform,
  step: AnimationStep,
  eased: number,
  rawProgress: number,
  glowOut: Record<string, number>,
): void {
  switch (step.effect) {
    case 'fadeIn': {
      acc.opacity *= eased;
      return;
    }
    case 'fadeOut': {
      acc.opacity *= 1 - eased;
      return;
    }
    case 'grow': {
      const factor = 1 + 0.45 * eased;
      acc.scaleX *= factor;
      acc.scaleY *= factor;
      return;
    }
    case 'shrink': {
      const factor = 1 - 0.55 * eased;
      acc.scaleX *= factor;
      acc.scaleY *= factor;
      return;
    }
    case 'movePath': {
      const origin = sampleMotionPathAt(step.motionPath, 0);
      const curr = sampleMotionPathAt(step.motionPath, eased);
      acc.x += curr.x - origin.x;
      acc.y += curr.y - origin.y;
      return;
    }
    case 'reflect': {
      acc.scaleX *= 1 - 2 * eased;
      return;
    }
    case 'pulse': {
      const wave = step.returnToOrigin
        ? Math.sin(rawProgress * Math.PI * 2)
        : Math.sin(rawProgress * Math.PI * 1.5);
      const f = 1 + 0.24 * Math.abs(wave);
      acc.scaleX *= f;
      acc.scaleY *= f;
      return;
    }
    case 'heartbeat': {
      // Twin "lub-dub" beats; settles cleanly at 1 if returnToOrigin is on.
      const p1 = Math.exp(-Math.pow((rawProgress - 0.22) / 0.09, 2)) * 0.34;
      const p2 = Math.exp(-Math.pow((rawProgress - 0.44) / 0.1, 2)) * 0.24;
      const amp = step.returnToOrigin
        ? Math.max(0, 1 - Math.max(0, (rawProgress - 0.75) * 4))
        : 1;
      const f = 1 + (p1 + p2) * amp;
      acc.scaleX *= f;
      acc.scaleY *= f;
      return;
    }
    case 'glow': {
      glowOut[step.targetId] = Math.max(glowOut[step.targetId] ?? 0, eased);
      const f = 1 + 0.05 * eased;
      acc.scaleX *= f;
      acc.scaleY *= f;
      return;
    }
    case 'bounce': {
      const envelope = 1 - rawProgress * 0.45;
      const arc = Math.abs(Math.sin(rawProgress * Math.PI * 3)) * 52 * envelope;
      acc.y -=
        step.returnToOrigin || rawProgress >= 0.999
          ? arc * (1 - Math.pow(rawProgress, 6))
          : arc;
      return;
    }
    case 'squashStretch': {
      const wave = Math.sin(rawProgress * Math.PI * 2);
      const damp = step.returnToOrigin ? 1 - rawProgress * 0.35 : 1;
      const stretch = 0.28 * wave * damp;
      acc.scaleY *= 1 + stretch;
      acc.scaleX *= 1 - stretch * 0.75;
      return;
    }
  }
}

export function buildDefaultMotionPath(): MotionPath {
  return buildPresetMotionPath('line');
}

/**
 * Evaluates every object's transform and glow intensity at `elapsedMs` across
 * the timeline, composing combined effects on the same object cleanly.
 */
export function evaluateSceneAt(
  scene: SceneSnapshot,
  elapsedMs: number,
  onClickPauseMs = 0,
): {
  overrides: Record<string, ObjectTransform>;
  glowById: Record<string, number>;
  activeStepIds: string[];
  schedule: TimelineSchedule;
} {
  const schedule = computeTimelineSchedule(scene.animations, onClickPauseMs);
  const overrides: Record<string, ObjectTransform> = {};
  const glowById: Record<string, number> = {};
  const activeStepIds: string[] = [];

  for (const [id, obj] of Object.entries(scene.objectsById)) {
    if (obj) {
      overrides[id] = { ...obj.transform };
    }
  }

  // Group windows by targetId in timeline order
  const windowsByTarget = new Map<string, ScheduledStepWindow[]>();
  for (const w of schedule.windows) {
    const list = windowsByTarget.get(w.step.targetId) ?? [];
    list.push(w);
    windowsByTarget.set(w.step.targetId, list);
  }

  for (const [targetId, targetWindows] of windowsByTarget.entries()) {
    const acc = overrides[targetId];
    if (!acc) continue;

    // If the target's very first opacity step is Fade In and hasn't finished yet,
    // start invisible before it triggers (PowerPoint entrance behavior).
    const firstFadeIn = targetWindows.find((w) => w.step.effect === 'fadeIn');
    const firstFadeOut = targetWindows.find((w) => w.step.effect === 'fadeOut');
    const startsWithFadeIn =
      Boolean(firstFadeIn) && (!firstFadeOut || firstFadeIn!.index < firstFadeOut.index);

    if (startsWithFadeIn && firstFadeIn && elapsedMs < firstFadeIn.startMs) {
      acc.opacity = 0;
    }

    for (const w of targetWindows) {
      if (elapsedMs >= w.startMs && elapsedMs <= w.endMs) {
        activeStepIds.push(w.step.id);
      }

      if (elapsedMs < w.startMs) {
        continue;
      }

      const rawProgress =
        w.endMs <= w.startMs
          ? 1
          : Math.min(1, (elapsedMs - w.startMs) / (w.endMs - w.startMs));
      const eased = resolveStepCurve(w.step, rawProgress);

      // Avoid double-zeroing when startsWithFadeIn already set initial state
      if (w.step.effect === 'fadeIn' && w === firstFadeIn && startsWithFadeIn) {
        acc.opacity *= eased;
      } else {
        applyEffectProgress(acc, w.step, eased, rawProgress, glowById);
      }
    }
  }

  return { overrides, glowById, activeStepIds, schedule };
}

/**
 * Evaluates a single isolated animation step at `stepElapsedMs` (0..durationMs)
 * for instant "Preview Step" feedback in the Animation Panel.
 */
export function evaluateSingleStepAt(
  scene: SceneSnapshot,
  step: AnimationStep,
  stepElapsedMs: number,
): Record<string, ObjectTransform> {
  const overrides: Record<string, ObjectTransform> = {};
  for (const [id, obj] of Object.entries(scene.objectsById)) {
    if (obj) {
      overrides[id] = { ...obj.transform };
    }
  }
  const acc = overrides[step.targetId];
  if (!acc) return overrides;

  const duration = Math.max(100, step.durationMs);
  const raw = Math.max(0, Math.min(1, stepElapsedMs / duration));
  const glowOut: Record<string, number> = {};
  applyEffectProgress(acc, step, resolveStepCurve(step, raw), raw, glowOut);
  return overrides;
}

/**
 * Computes non-destructive onion-skinning ghost poses before and after `playheadMs`
 * so animators can inspect motion spacing without mutating live objects.
 */
export function buildOnionGhostFrames(
  scene: SceneSnapshot,
  playheadMs: number,
  frameCountPerSide = 2,
  stepIntervalMs = 220,
  onClickPauseMs = 350,
): OnionGhostFrame[] {
  if (scene.animations.length === 0) return [];
  const schedule = computeTimelineSchedule(scene.animations, onClickPauseMs);
  if (schedule.totalDurationMs <= 0) return [];

  const ghosts: OnionGhostFrame[] = [];
  const clampedCount = Math.max(1, Math.min(4, Math.round(frameCountPerSide)));

  for (let offset = clampedCount; offset >= 1; offset -= 1) {
    const tPrev = playheadMs - offset * stepIntervalMs;
    if (tPrev >= 0) {
      ghosts.push({
        timeMs: tPrev,
        tint: '#7c3aed',
        alpha: Math.max(0.12, 0.34 - offset * 0.08),
        overrides: evaluateSceneAt(scene, tPrev, onClickPauseMs).overrides,
      });
    }
  }

  for (let offset = 1; offset <= clampedCount; offset += 1) {
    const tNext = playheadMs + offset * stepIntervalMs;
    if (tNext <= schedule.totalDurationMs) {
      ghosts.push({
        timeMs: tNext,
        tint: '#059669',
        alpha: Math.max(0.12, 0.32 - offset * 0.08),
        overrides: evaluateSceneAt(scene, tNext, onClickPauseMs).overrides,
      });
    }
  }

  return ghosts;
}
