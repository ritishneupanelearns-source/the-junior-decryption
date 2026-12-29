import { safeGetItem, safeSetItem } from './storage';
import {
  advancePhase,
  createInitialTimerState,
  getModeDurationMs,
  type TimerDurations,
  type TimerMode,
  type TimerState,
  type TimerStatus,
} from './timerEngine';

export const BRAND_SLUG = 'focuspulse';
export const BRAND_NAME = 'FocusPulse';

export const STORAGE_KEYS = {
  settings: `${BRAND_SLUG}.settings.v1`,
  state: `${BRAND_SLUG}.state.v1`,
  cookieNotice: `${BRAND_SLUG}.cookieNotice`,
  theme: `${BRAND_SLUG}.theme`,
} as const;

export interface PomodoroSettings extends TimerDurations {
  autoStart: boolean;
  sound: boolean;
  notify: boolean;
  keepAwake: boolean;
}

export interface SettingBounds {
  min: number;
  max: number;
  fallback: number;
}

export const SETTING_BOUNDS: Record<keyof TimerDurations, SettingBounds> = {
  focus: { min: 1, max: 180, fallback: 25 },
  shortBreak: { min: 1, max: 60, fallback: 5 },
  longBreak: { min: 1, max: 120, fallback: 15 },
  sessionsBeforeLong: { min: 2, max: 12, fallback: 4 },
};

export const DEFAULT_SETTINGS: PomodoroSettings = {
  focus: 25,
  shortBreak: 5,
  longBreak: 15,
  sessionsBeforeLong: 4,
  autoStart: false,
  sound: true,
  notify: false,
  keepAwake: false,
};

export interface PersistedTimerPayload extends TimerState {
  date: string;
}

export interface LoadedTimerResult {
  state: TimerState;
  completedWhileAway: boolean;
  previousMode: TimerMode | null;
}

export type ThemePreference = 'system' | 'light' | 'dark';

const VALID_MODES: readonly TimerMode[] = ['focus', 'short', 'long'];
const VALID_STATUSES: readonly TimerStatus[] = ['idle', 'running', 'paused'];

export function getTodayDateKey(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function clampSettingNumber(value: unknown, key: keyof TimerDurations): number {
  const bounds = SETTING_BOUNDS[key];
  const parsed =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && value.trim() !== ''
        ? Number(value)
        : Number.NaN;
  if (!Number.isFinite(parsed)) {
    return bounds.fallback;
  }
  return Math.max(bounds.min, Math.min(bounds.max, Math.round(parsed)));
}

export function sanitizeSettings(raw: unknown): PomodoroSettings {
  if (typeof raw !== 'object' || raw === null) {
    return { ...DEFAULT_SETTINGS };
  }
  const obj = raw as Record<string, unknown>;
  return {
    focus: clampSettingNumber(obj['focus'], 'focus'),
    shortBreak: clampSettingNumber(obj['shortBreak'], 'shortBreak'),
    longBreak: clampSettingNumber(obj['longBreak'], 'longBreak'),
    sessionsBeforeLong: clampSettingNumber(
      obj['sessionsBeforeLong'],
      'sessionsBeforeLong',
    ),
    autoStart:
      typeof obj['autoStart'] === 'boolean'
        ? obj['autoStart']
        : DEFAULT_SETTINGS.autoStart,
    sound: typeof obj['sound'] === 'boolean' ? obj['sound'] : DEFAULT_SETTINGS.sound,
    notify: typeof obj['notify'] === 'boolean' ? obj['notify'] : DEFAULT_SETTINGS.notify,
    keepAwake:
      typeof obj['keepAwake'] === 'boolean'
        ? obj['keepAwake']
        : DEFAULT_SETTINGS.keepAwake,
  };
}

export function loadSettings(): PomodoroSettings {
  const raw = safeGetItem(STORAGE_KEYS.settings);
  if (!raw) {
    return { ...DEFAULT_SETTINGS };
  }
  try {
    return sanitizeSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: PomodoroSettings): void {
  const clean = sanitizeSettings(settings);
  safeSetItem(STORAGE_KEYS.settings, JSON.stringify(clean));
}

function isValidMode(value: unknown): value is TimerMode {
  return typeof value === 'string' && VALID_MODES.includes(value as TimerMode);
}

function isValidStatus(value: unknown): value is TimerStatus {
  return typeof value === 'string' && VALID_STATUSES.includes(value as TimerStatus);
}

export function loadTimerState(
  settings: PomodoroSettings,
  nowMs: number = Date.now(),
  todayKey: string = getTodayDateKey(new Date(nowMs)),
): LoadedTimerResult {
  const fallback = createInitialTimerState(settings);
  const raw = safeGetItem(STORAGE_KEYS.state);
  if (!raw) {
    return { state: fallback, completedWhileAway: false, previousMode: null };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { state: fallback, completedWhileAway: false, previousMode: null };
  }

  if (typeof parsed !== 'object' || parsed === null) {
    return { state: fallback, completedWhileAway: false, previousMode: null };
  }

  const obj = parsed as Record<string, unknown>;
  const mode: TimerMode = isValidMode(obj['mode']) ? obj['mode'] : 'focus';
  const status: TimerStatus = isValidStatus(obj['status']) ? obj['status'] : 'idle';
  const maxRound = settings.sessionsBeforeLong;
  const rawRound =
    typeof obj['roundInCycle'] === 'number' && Number.isFinite(obj['roundInCycle'])
      ? Math.round(obj['roundInCycle'])
      : 1;
  const roundInCycle = Math.max(1, Math.min(maxRound, rawRound));

  const sameDay = obj['date'] === todayKey;
  const rawCompleted =
    typeof obj['completedFocus'] === 'number' && Number.isFinite(obj['completedFocus'])
      ? Math.max(0, Math.floor(obj['completedFocus']))
      : 0;
  const completedFocus = sameDay ? rawCompleted : 0;

  const fullModeMs = getModeDurationMs(mode, settings);
  const rawRemaining =
    typeof obj['remainingMs'] === 'number' && Number.isFinite(obj['remainingMs'])
      ? Math.max(0, Math.min(180 * 60 * 1000, obj['remainingMs']))
      : fullModeMs;

  const endTimestamp =
    typeof obj['endTimestamp'] === 'number' && Number.isFinite(obj['endTimestamp'])
      ? obj['endTimestamp']
      : null;

  if (status === 'running' && endTimestamp !== null) {
    if (endTimestamp > nowMs) {
      return {
        state: {
          mode,
          status: 'running',
          endTimestamp,
          remainingMs: endTimestamp - nowMs,
          roundInCycle,
          completedFocus,
        },
        completedWhileAway: false,
        previousMode: null,
      };
    }

    // Phase ended while tab was closed: advance once silently and land idle.
    const expiredState: TimerState = {
      mode,
      status: 'idle',
      endTimestamp: null,
      remainingMs: 0,
      roundInCycle,
      completedFocus,
    };
    const nextState = advancePhase(expiredState, settings, {
      autoStart: false,
      countCompletion: true,
      now: nowMs,
    });
    return {
      state: nextState,
      completedWhileAway: true,
      previousMode: mode,
    };
  }

  return {
    state: {
      mode,
      status: status === 'paused' ? 'paused' : 'idle',
      endTimestamp: null,
      remainingMs: status === 'paused' && rawRemaining > 0 ? rawRemaining : fullModeMs,
      roundInCycle,
      completedFocus,
    },
    completedWhileAway: false,
    previousMode: null,
  };
}

export function saveTimerState(
  state: TimerState,
  todayKey: string = getTodayDateKey(),
): void {
  const payload: PersistedTimerPayload = {
    ...state,
    date: todayKey,
  };
  safeSetItem(STORAGE_KEYS.state, JSON.stringify(payload));
}

export function loadCookieNoticeDismissed(): boolean {
  return safeGetItem(STORAGE_KEYS.cookieNotice) === 'dismissed';
}

export function saveCookieNoticeDismissed(): void {
  safeSetItem(STORAGE_KEYS.cookieNotice, 'dismissed');
}

export function loadThemePreference(): ThemePreference {
  const val = safeGetItem(STORAGE_KEYS.theme);
  if (val === 'light' || val === 'dark' || val === 'system') {
    return val;
  }
  return 'light';
}

export function saveThemePreference(theme: ThemePreference): void {
  safeSetItem(STORAGE_KEYS.theme, theme);
}
