export type TimerMode = 'focus' | 'short' | 'long';
export type TimerStatus = 'idle' | 'running' | 'paused';

export interface TimerDurations {
  focus: number;
  shortBreak: number;
  longBreak: number;
  sessionsBeforeLong: number;
}

export interface TimerState {
  mode: TimerMode;
  status: TimerStatus;
  endTimestamp: number | null;
  remainingMs: number;
  roundInCycle: number;
  completedFocus: number;
}

export interface TickResult {
  state: TimerState;
  completed: boolean;
  prevMode: TimerMode | null;
  nextMode: TimerMode | null;
}

export const MODE_LABELS: Record<TimerMode, string> = {
  focus: 'Focus',
  short: 'Short Break',
  long: 'Long Break',
};

export const MODE_NEXT_MESSAGES: Record<TimerMode, string> = {
  focus: 'Ready for a focus sprint',
  short: 'Time for a short break',
  long: 'Time for a long break',
};

export function getModeDurationMs(mode: TimerMode, durations: TimerDurations): number {
  const minutesByMode: Record<TimerMode, number> = {
    focus: durations.focus,
    short: durations.shortBreak,
    long: durations.longBreak,
  };
  return minutesByMode[mode] * 60 * 1000;
}

export function createInitialTimerState(durations: TimerDurations): TimerState {
  return {
    mode: 'focus',
    status: 'idle',
    endTimestamp: null,
    remainingMs: getModeDurationMs('focus', durations),
    roundInCycle: 1,
    completedFocus: 0,
  };
}

export function formatClock(remainingMs: number): string {
  // Ceil so 59,001 ms displays as 01:00 and 1 ms displays as 00:01 instead of jumping to 00:00 early.
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function getProgressFraction(
  state: TimerState,
  durations: TimerDurations,
): number {
  const totalMs = getModeDurationMs(state.mode, durations);
  if (totalMs <= 0) {
    return 0;
  }
  return Math.max(0, Math.min(1, state.remainingMs / totalMs));
}

export function getFilledCycleDots(
  state: TimerState,
  sessionsBeforeLong: number,
): number {
  const cappedRounds = Math.max(1, sessionsBeforeLong);
  if (state.mode === 'long') {
    return cappedRounds;
  }
  if (state.mode === 'short') {
    return Math.min(cappedRounds, Math.max(0, state.roundInCycle));
  }
  return Math.min(cappedRounds, Math.max(0, state.roundInCycle - 1));
}

export function startTimer(
  state: TimerState,
  durations: TimerDurations,
  now: number,
): TimerState {
  if (state.status === 'running') {
    return state;
  }
  const baseRemaining =
    state.remainingMs > 0 ? state.remainingMs : getModeDurationMs(state.mode, durations);
  return {
    ...state,
    status: 'running',
    remainingMs: baseRemaining,
    endTimestamp: now + baseRemaining,
  };
}

export function pauseTimer(state: TimerState, now: number): TimerState {
  if (state.status !== 'running') {
    return state;
  }
  const remainingMs =
    state.endTimestamp !== null
      ? Math.max(0, state.endTimestamp - now)
      : state.remainingMs;
  return {
    ...state,
    status: 'paused',
    endTimestamp: null,
    remainingMs,
  };
}

export function resetTimer(state: TimerState, durations: TimerDurations): TimerState {
  return {
    ...state,
    status: 'idle',
    endTimestamp: null,
    remainingMs: getModeDurationMs(state.mode, durations),
  };
}

export function switchMode(
  state: TimerState,
  mode: TimerMode,
  durations: TimerDurations,
): TimerState {
  return {
    ...state,
    mode,
    status: 'idle',
    endTimestamp: null,
    remainingMs: getModeDurationMs(mode, durations),
  };
}

function getNextPhaseMeta(
  state: TimerState,
  durations: TimerDurations,
  countCompletion: boolean,
): { nextMode: TimerMode; nextRound: number; nextCompleted: number } {
  const maxRounds = Math.max(2, durations.sessionsBeforeLong);

  if (state.mode === 'focus') {
    const nextCompleted = countCompletion
      ? state.completedFocus + 1
      : state.completedFocus;
    const reachedLongBreak = state.roundInCycle >= maxRounds;
    return {
      nextMode: reachedLongBreak ? 'long' : 'short',
      nextRound: state.roundInCycle,
      nextCompleted,
    };
  }

  if (state.mode === 'short') {
    return {
      nextMode: 'focus',
      nextRound: Math.min(maxRounds, state.roundInCycle + 1),
      nextCompleted: state.completedFocus,
    };
  }

  return {
    nextMode: 'focus',
    nextRound: 1,
    nextCompleted: state.completedFocus,
  };
}

export function advancePhase(
  state: TimerState,
  durations: TimerDurations,
  options: { autoStart: boolean; countCompletion: boolean; now: number },
): TimerState {
  const { nextMode, nextRound, nextCompleted } = getNextPhaseMeta(
    state,
    durations,
    options.countCompletion,
  );
  const nextRemaining = getModeDurationMs(nextMode, durations);

  if (options.autoStart) {
    return {
      mode: nextMode,
      status: 'running',
      endTimestamp: options.now + nextRemaining,
      remainingMs: nextRemaining,
      roundInCycle: nextRound,
      completedFocus: nextCompleted,
    };
  }

  return {
    mode: nextMode,
    status: 'idle',
    endTimestamp: null,
    remainingMs: nextRemaining,
    roundInCycle: nextRound,
    completedFocus: nextCompleted,
  };
}

/**
 * Skip advances immediately to the next phase and intentionally does not count
 * the skipped focus sprint as completed.
 */
export function skipPhase(
  state: TimerState,
  durations: TimerDurations,
  autoStart: boolean,
  now: number,
): TimerState {
  return advancePhase(state, durations, {
    autoStart,
    countCompletion: false,
    now,
  });
}

export function syncTimer(
  state: TimerState,
  durations: TimerDurations,
  autoStart: boolean,
  now: number,
): TickResult {
  if (state.status !== 'running' || state.endTimestamp === null) {
    return {
      state,
      completed: false,
      prevMode: null,
      nextMode: null,
    };
  }

  const remainingMs = Math.max(0, state.endTimestamp - now);
  if (remainingMs > 0) {
    return {
      state: remainingMs === state.remainingMs ? state : { ...state, remainingMs },
      completed: false,
      prevMode: null,
      nextMode: null,
    };
  }

  const prevMode = state.mode;
  const nextState = advancePhase(state, durations, {
    autoStart,
    countCompletion: true,
    now,
  });

  return {
    state: nextState,
    completed: true,
    prevMode,
    nextMode: nextState.mode,
  };
}

export function applyDurationChanges(
  state: TimerState,
  durations: TimerDurations,
): TimerState {
  const clampedRound = Math.max(
    1,
    Math.min(durations.sessionsBeforeLong, state.roundInCycle),
  );
  if (state.status !== 'idle') {
    return clampedRound === state.roundInCycle
      ? state
      : { ...state, roundInCycle: clampedRound };
  }
  return {
    ...state,
    roundInCycle: clampedRound,
    remainingMs: getModeDurationMs(state.mode, durations),
  };
}

export function buildDocumentTitle(
  state: TimerState,
  justCompletedMode: TimerMode | null,
  brandName: string,
): string {
  if (state.status === 'running') {
    return `${formatClock(state.remainingMs)} · ${MODE_LABELS[state.mode]}`;
  }
  if (justCompletedMode !== null) {
    return `✓ Done · ${MODE_LABELS[justCompletedMode]}`;
  }
  return `Free Pomodoro Timer – ${brandName}`;
}
