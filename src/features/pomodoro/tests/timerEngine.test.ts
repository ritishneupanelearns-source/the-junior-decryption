import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clampSettingNumber,
  DEFAULT_SETTINGS,
  loadSettings,
  loadTimerState,
  sanitizeSettings,
  saveSettings,
  saveTimerState,
  STORAGE_KEYS,
} from '../logic/settings';
import { clearMemoryFallbackForTests } from '../logic/storage';
import {
  applyDurationChanges,
  buildDocumentTitle,
  createInitialTimerState,
  formatClock,
  getFilledCycleDots,
  getProgressFraction,
  pauseTimer,
  resetTimer,
  skipPhase,
  startTimer,
  switchMode,
  syncTimer,
} from '../logic/timerEngine';

describe('timerEngine pure logic', () => {
  it('creates initial Focus idle state with configured duration', () => {
    const state = createInitialTimerState(DEFAULT_SETTINGS);
    expect(state.mode).toBe('focus');
    expect(state.status).toBe('idle');
    expect(state.endTimestamp).toBeNull();
    expect(state.remainingMs).toBe(25 * 60 * 1000);
    expect(state.roundInCycle).toBe(1);
    expect(state.completedFocus).toBe(0);
    expect(formatClock(state.remainingMs)).toBe('25:00');
  });

  it('tracks countdown from wall-clock endTimestamp rather than tick decrements', () => {
    const startNow = 1_000_000;
    const initial = createInitialTimerState({ ...DEFAULT_SETTINGS, focus: 2 });
    const running = startTimer(initial, { ...DEFAULT_SETTINGS, focus: 2 }, startNow);
    expect(running.status).toBe('running');
    expect(running.endTimestamp).toBe(startNow + 120_000);

    // Jump forward 45s in one step (simulating a throttled background tab)
    const after45 = syncTimer(running, DEFAULT_SETTINGS, false, startNow + 45_000);
    expect(after45.completed).toBe(false);
    expect(after45.state.remainingMs).toBe(75_000);
    expect(formatClock(after45.state.remainingMs)).toBe('01:15');
  });

  it('pauses by freezing remainingMs and resumes with a fresh endTimestamp', () => {
    const t0 = 500_000;
    const durations = { ...DEFAULT_SETTINGS, focus: 1 };
    const started = startTimer(createInitialTimerState(durations), durations, t0);
    const paused = pauseTimer(started, t0 + 18_500);

    expect(paused.status).toBe('paused');
    expect(paused.endTimestamp).toBeNull();
    expect(paused.remainingMs).toBe(41_500);

    const resumed = startTimer(paused, durations, t0 + 60_000);
    expect(resumed.status).toBe('running');
    expect(resumed.endTimestamp).toBe(t0 + 60_000 + 41_500);
  });

  it('resets the active phase duration without clearing round or completed counts', () => {
    const state = {
      mode: 'focus' as const,
      status: 'paused' as const,
      endTimestamp: null,
      remainingMs: 30_000,
      roundInCycle: 3,
      completedFocus: 2,
    };
    const reset = resetTimer(state, DEFAULT_SETTINGS);
    expect(reset.status).toBe('idle');
    expect(reset.remainingMs).toBe(25 * 60 * 1000);
    expect(reset.roundInCycle).toBe(3);
    expect(reset.completedFocus).toBe(2);
  });

  it('completes 4 focus sessions: focus -> short x3 -> long -> round 1 reset', () => {
    const durations = {
      focus: 1,
      shortBreak: 1,
      longBreak: 2,
      sessionsBeforeLong: 4,
    };
    let state = createInitialTimerState(durations);
    let now = 10_000;

    // Rounds 1, 2, 3 -> short break
    for (let round = 1; round <= 3; round += 1) {
      expect(state.mode).toBe('focus');
      expect(state.roundInCycle).toBe(round);
      expect(getFilledCycleDots(state, 4)).toBe(round - 1);

      state = startTimer(state, durations, now);
      const focusDone = syncTimer(state, durations, false, now + 60_000);
      expect(focusDone.completed).toBe(true);
      expect(focusDone.prevMode).toBe('focus');
      expect(focusDone.nextMode).toBe('short');
      expect(focusDone.state.completedFocus).toBe(round);
      expect(getFilledCycleDots(focusDone.state, 4)).toBe(round);

      now += 60_000;
      state = startTimer(focusDone.state, durations, now);
      const breakDone = syncTimer(state, durations, false, now + 60_000);
      expect(breakDone.completed).toBe(true);
      expect(breakDone.nextMode).toBe('focus');
      state = breakDone.state;
      now += 60_000;
    }

    // Round 4 -> long break
    expect(state.roundInCycle).toBe(4);
    expect(getFilledCycleDots(state, 4)).toBe(3);
    state = startTimer(state, durations, now);
    const fourthDone = syncTimer(state, durations, false, now + 60_000);
    expect(fourthDone.nextMode).toBe('long');
    expect(fourthDone.state.completedFocus).toBe(4);
    expect(getFilledCycleDots(fourthDone.state, 4)).toBe(4);

    // Long break -> round 1 focus, total completed preserved
    now += 60_000;
    state = startTimer(fourthDone.state, durations, now);
    const longDone = syncTimer(state, durations, false, now + 120_000);
    expect(longDone.nextMode).toBe('focus');
    expect(longDone.state.roundInCycle).toBe(1);
    expect(longDone.state.completedFocus).toBe(4);
    expect(getFilledCycleDots(longDone.state, 4)).toBe(0);
  });

  it('chains phases automatically when autoStart is enabled', () => {
    const durations = { focus: 1, shortBreak: 1, longBreak: 2, sessionsBeforeLong: 4 };
    const started = startTimer(createInitialTimerState(durations), durations, 1_000);
    const result = syncTimer(started, durations, true, 61_000);
    expect(result.completed).toBe(true);
    expect(result.state.mode).toBe('short');
    expect(result.state.status).toBe('running');
    expect(result.state.endTimestamp).toBe(121_000);
  });

  it('skip advances without counting a focus sprint as completed', () => {
    const durations = { focus: 25, shortBreak: 5, longBreak: 15, sessionsBeforeLong: 4 };
    const started = startTimer(createInitialTimerState(durations), durations, 1_000);
    const afterSkip = skipPhase(started, durations, false, 5_000);
    expect(afterSkip.mode).toBe('short');
    expect(afterSkip.status).toBe('idle');
    expect(afterSkip.completedFocus).toBe(0);
  });

  it('updates displayed duration while idle but leaves running countdown untouched', () => {
    const idle = createInitialTimerState(DEFAULT_SETTINGS);
    const updatedIdle = applyDurationChanges(idle, { ...DEFAULT_SETTINGS, focus: 40 });
    expect(updatedIdle.remainingMs).toBe(40 * 60 * 1000);

    const running = startTimer(idle, DEFAULT_SETTINGS, 1_000);
    const updatedRunning = applyDurationChanges(running, {
      ...DEFAULT_SETTINGS,
      focus: 40,
    });
    expect(updatedRunning.remainingMs).toBe(25 * 60 * 1000);
    expect(updatedRunning.endTimestamp).toBe(1_000 + 25 * 60 * 1000);
  });

  it('computes mode switch, progress fraction, and document title correctly', () => {
    const idle = createInitialTimerState(DEFAULT_SETTINGS);
    const longMode = switchMode(idle, 'long', DEFAULT_SETTINGS);
    expect(longMode.mode).toBe('long');
    expect(longMode.remainingMs).toBe(15 * 60 * 1000);
    expect(getProgressFraction(longMode, DEFAULT_SETTINGS)).toBe(1);

    const running = startTimer(idle, DEFAULT_SETTINGS, 0);
    expect(buildDocumentTitle(running, null, 'FocusPulse')).toBe('25:00 · Focus');
    expect(buildDocumentTitle(idle, 'short', 'FocusPulse')).toBe('✓ Done · Short Break');
    expect(buildDocumentTitle(idle, null, 'FocusPulse')).toBe(
      'Free Pomodoro Timer – FocusPulse',
    );
  });
});

describe('settings validation and persistence', () => {
  beforeEach(() => {
    window.localStorage.clear();
    clearMemoryFallbackForTests();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('clamps out-of-range durations and ignores invalid JSON', () => {
    expect(clampSettingNumber(500, 'focus')).toBe(180);
    expect(clampSettingNumber(0, 'focus')).toBe(1);
    expect(clampSettingNumber('abc', 'shortBreak')).toBe(5);
    expect(clampSettingNumber(20, 'sessionsBeforeLong')).toBe(12);

    const sanitized = sanitizeSettings({
      focus: -10,
      shortBreak: 999,
      longBreak: 20,
      sessionsBeforeLong: 1,
      autoStart: true,
      sound: 'nope',
    });
    expect(sanitized.focus).toBe(1);
    expect(sanitized.shortBreak).toBe(60);
    expect(sanitized.longBreak).toBe(20);
    expect(sanitized.sessionsBeforeLong).toBe(2);
    expect(sanitized.autoStart).toBe(true);
    expect(sanitized.sound).toBe(true);

    window.localStorage.setItem(STORAGE_KEYS.settings, '{bad json');
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('resumes a running session after reload when endTimestamp is in the future', () => {
    const now = 10_000_000;
    const saved = {
      mode: 'focus' as const,
      status: 'running' as const,
      endTimestamp: now + 120_000,
      remainingMs: 300_000,
      roundInCycle: 2,
      completedFocus: 1,
    };
    saveTimerState(saved, '2026-12-20');

    const loaded = loadTimerState(DEFAULT_SETTINGS, now, '2026-12-20');
    expect(loaded.completedWhileAway).toBe(false);
    expect(loaded.state.status).toBe('running');
    expect(loaded.state.remainingMs).toBe(120_000);
    expect(loaded.state.roundInCycle).toBe(2);
    expect(loaded.state.completedFocus).toBe(1);
  });

  it('advances once to idle when saved endTimestamp already passed', () => {
    const now = 10_000_000;
    saveTimerState(
      {
        mode: 'focus',
        status: 'running',
        endTimestamp: now - 5_000,
        remainingMs: 10_000,
        roundInCycle: 1,
        completedFocus: 0,
      },
      '2026-12-20',
    );

    const loaded = loadTimerState(DEFAULT_SETTINGS, now, '2026-12-20');
    expect(loaded.completedWhileAway).toBe(true);
    expect(loaded.previousMode).toBe('focus');
    expect(loaded.state.mode).toBe('short');
    expect(loaded.state.status).toBe('idle');
    expect(loaded.state.completedFocus).toBe(1);
  });

  it('resets completedFocus when the date stamp rolls over to a new day', () => {
    saveTimerState(
      {
        mode: 'focus',
        status: 'idle',
        endTimestamp: null,
        remainingMs: 25 * 60 * 1000,
        roundInCycle: 3,
        completedFocus: 7,
      },
      '2026-12-19',
    );

    const loaded = loadTimerState(DEFAULT_SETTINGS, Date.now(), '2026-12-20');
    expect(loaded.state.completedFocus).toBe(0);
  });

  it('falls back to in-memory storage when localStorage throws', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });

    expect(() => saveSettings({ ...DEFAULT_SETTINGS, focus: 30 })).not.toThrow();
    expect(loadSettings().focus).toBe(30);
  });
});
