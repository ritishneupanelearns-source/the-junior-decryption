import { useCallback, useEffect, useRef, useState } from 'react';
import { playCompletionChime, primeAudioContext } from '../logic/audio';
import {
  getNotificationPermission,
  isNotificationSupported,
  requestNotificationPermission,
  sendPhaseNotification,
} from '../logic/notify';
import {
  BRAND_NAME,
  clampSettingNumber,
  getTodayDateKey,
  loadCookieNoticeDismissed,
  loadSettings,
  loadThemePreference,
  loadTimerState,
  saveCookieNoticeDismissed,
  saveSettings,
  saveThemePreference,
  saveTimerState,
  type PomodoroSettings,
  type ThemePreference,
} from '../logic/settings';
import {
  applyDurationChanges,
  buildDocumentTitle,
  MODE_LABELS,
  MODE_NEXT_MESSAGES,
  pauseTimer,
  resetTimer,
  skipPhase,
  startTimer,
  switchMode,
  syncTimer,
  type TimerDurations,
  type TimerMode,
  type TimerState,
} from '../logic/timerEngine';
import { createWakeLockController, isWakeLockSupported } from '../logic/wakelock';

interface InitialBootstrap {
  settings: PomodoroSettings;
  timer: TimerState;
  notice: string | null;
  cookieDismissed: boolean;
  theme: ThemePreference;
}

function createInitialBootstrap(): InitialBootstrap {
  const settings = loadSettings();
  const loaded = loadTimerState(settings);
  const notice =
    loaded.completedWhileAway && loaded.previousMode !== null
      ? `Your previous ${MODE_LABELS[loaded.previousMode].toLowerCase()} finished while you were away. ${MODE_NEXT_MESSAGES[loaded.state.mode]}.`
      : null;

  return {
    settings,
    timer: loaded.state,
    notice,
    cookieDismissed: loadCookieNoticeDismissed(),
    theme: loadThemePreference(),
  };
}

function isEditableKeyboardTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tag = target.tagName.toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') {
    return true;
  }
  return target.isContentEditable;
}

function isInteractiveControlTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tag = target.tagName.toLowerCase();
  return tag === 'button' || tag === 'a' || tag === 'summary';
}

export function usePomodoroTimer(widgetRef: React.RefObject<HTMLElement | null>) {
  const [bootstrap] = useState<InitialBootstrap>(createInitialBootstrap);

  const [settings, setSettings] = useState<PomodoroSettings>(bootstrap.settings);
  const [timer, setTimer] = useState<TimerState>(bootstrap.timer);
  const [pendingModeSwitch, setPendingModeSwitch] = useState<TimerMode | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>(bootstrap.notice ?? '');
  const [announcement, setAnnouncement] = useState<string>(bootstrap.notice ?? '');
  const [justCompletedMode, setJustCompletedMode] = useState<TimerMode | null>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [cookieDismissed, setCookieDismissed] = useState<boolean>(
    bootstrap.cookieDismissed,
  );
  const [theme, setTheme] = useState<ThemePreference>(bootstrap.theme);

  const settingsRef = useRef(settings);
  const timerRef = useRef(timer);
  const [wakeLockController] = useState(createWakeLockController);

  const wakeLockSupported = isWakeLockSupported();
  const notificationSupported = isNotificationSupported();
  const fullscreenSupported =
    typeof document !== 'undefined' && Boolean(document.fullscreenEnabled);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    timerRef.current = timer;
  }, [timer]);

  // Persist settings whenever updated.
  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  // Persist timer state on meaningful transitions (avoid writing every 250ms tick while running).
  const lastPersistedKeyRef = useRef<string>('');
  useEffect(() => {
    const key = [
      timer.mode,
      timer.status,
      timer.endTimestamp ?? 'null',
      timer.roundInCycle,
      timer.completedFocus,
      timer.status === 'running' ? 'run' : timer.remainingMs,
    ].join('|');
    if (key === lastPersistedKeyRef.current) {
      return;
    }
    lastPersistedKeyRef.current = key;
    saveTimerState(timer, getTodayDateKey());
  }, [timer]);

  // Update browser tab title dynamically.
  useEffect(() => {
    const previousTitle = document.title;
    document.title = buildDocumentTitle(timer, justCompletedMode, BRAND_NAME);
    return () => {
      document.title = previousTitle;
    };
  }, [timer, justCompletedMode]);

  const handlePhaseCompleted = useCallback((prevMode: TimerMode, nextMode: TimerMode) => {
    const currentSettings = settingsRef.current;
    const nextMessage = `${MODE_LABELS[prevMode]} complete. ${MODE_NEXT_MESSAGES[nextMode]}.`;
    setJustCompletedMode(prevMode);
    setAnnouncement(nextMessage);
    setStatusMessage(nextMessage);

    if (currentSettings.sound) {
      playCompletionChime(nextMode === 'focus' ? 'focus' : 'break');
    }

    if (currentSettings.notify && getNotificationPermission() === 'granted') {
      sendPhaseNotification(BRAND_NAME, MODE_NEXT_MESSAGES[nextMode]);
    }
  }, []);

  // Wall-clock timestamp sync loop every 250ms while running.
  useEffect(() => {
    if (timer.status !== 'running') {
      return;
    }

    const tick = () => {
      const result = syncTimer(
        timerRef.current,
        settingsRef.current,
        settingsRef.current.autoStart,
        Date.now(),
      );
      if (result.state !== timerRef.current) {
        timerRef.current = result.state;
        setTimer(result.state);
      }
      if (result.completed && result.prevMode && result.nextMode) {
        handlePhaseCompleted(result.prevMode, result.nextMode);
      }
    };

    const intervalId = window.setInterval(tick, 250);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        tick();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [timer.status, handlePhaseCompleted]);

  // Manage Screen Wake Lock while running and toggled on.
  useEffect(() => {
    const shouldHold = settings.keepAwake && timer.status === 'running';

    if (!shouldHold) {
      void wakeLockController.release();
      return;
    }

    void wakeLockController.acquire();

    const onVisibility = () => {
      if (
        document.visibilityState === 'visible' &&
        settingsRef.current.keepAwake &&
        timerRef.current.status === 'running'
      ) {
        void wakeLockController.acquire();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      void wakeLockController.release();
    };
  }, [settings.keepAwake, timer.status, wakeLockController]);

  // Sync fullscreen state with native Escape / browser exit.
  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === widgetRef.current);
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
    };
  }, [widgetRef]);

  const handleToggleStartPause = useCallback(() => {
    setPendingModeSwitch(null);
    setJustCompletedMode(null);
    setStatusMessage('');

    const current = timerRef.current;
    if (current.status === 'running') {
      const paused = pauseTimer(current, Date.now());
      timerRef.current = paused;
      setTimer(paused);
      setAnnouncement(`${MODE_LABELS[paused.mode]} paused.`);
      return;
    }

    primeAudioContext();
    const started = startTimer(current, settingsRef.current, Date.now());
    timerRef.current = started;
    setTimer(started);
    setAnnouncement(`${MODE_LABELS[started.mode]} started.`);
  }, []);

  const handleReset = useCallback(() => {
    setPendingModeSwitch(null);
    setJustCompletedMode(null);
    const reset = resetTimer(timerRef.current, settingsRef.current);
    timerRef.current = reset;
    setTimer(reset);
    setAnnouncement(`${MODE_LABELS[reset.mode]} reset.`);
    setStatusMessage('');
  }, []);

  const handleSkip = useCallback(() => {
    setPendingModeSwitch(null);
    setJustCompletedMode(null);
    const prevMode = timerRef.current.mode;
    const next = skipPhase(
      timerRef.current,
      settingsRef.current,
      settingsRef.current.autoStart,
      Date.now(),
    );
    timerRef.current = next;
    setTimer(next);
    const msg = `Skipped ${MODE_LABELS[prevMode].toLowerCase()}. ${MODE_NEXT_MESSAGES[next.mode]}.`;
    setAnnouncement(msg);
    setStatusMessage('');
  }, []);

  const performModeSwitch = useCallback((mode: TimerMode) => {
    setPendingModeSwitch(null);
    setJustCompletedMode(null);
    setStatusMessage('');
    const next = switchMode(timerRef.current, mode, settingsRef.current);
    timerRef.current = next;
    setTimer(next);
    setAnnouncement(`Switched to ${MODE_LABELS[mode]}.`);
  }, []);

  const handleRequestModeSwitch = useCallback(
    (mode: TimerMode) => {
      if (mode === timerRef.current.mode) {
        return;
      }
      if (timerRef.current.status === 'running') {
        setPendingModeSwitch(mode);
        return;
      }
      performModeSwitch(mode);
    },
    [performModeSwitch],
  );

  const handleCancelModeSwitch = useCallback(() => {
    setPendingModeSwitch(null);
  }, []);

  const handleUpdateDuration = useCallback(
    (key: keyof TimerDurations, rawValue: number | string) => {
      const clamped = clampSettingNumber(rawValue, key);
      const nextSettings: PomodoroSettings = {
        ...settingsRef.current,
        [key]: clamped,
      };
      settingsRef.current = nextSettings;
      setSettings(nextSettings);

      const nextTimer = applyDurationChanges(timerRef.current, nextSettings);
      timerRef.current = nextTimer;
      setTimer(nextTimer);
    },
    [],
  );

  const handleToggleAutoStart = useCallback(() => {
    setSettings((prev) => ({ ...prev, autoStart: !prev.autoStart }));
  }, []);

  const handleToggleSound = useCallback(() => {
    setSettings((prev) => {
      const nextSound = !prev.sound;
      if (nextSound) {
        primeAudioContext();
      }
      setAnnouncement(nextSound ? 'Sound chime unmuted.' : 'Sound chime muted.');
      return { ...prev, sound: nextSound };
    });
  }, []);

  const handleToggleNotify = useCallback(async () => {
    if (settingsRef.current.notify) {
      setSettings((prev) => ({ ...prev, notify: false }));
      setStatusMessage('');
      return;
    }

    if (!isNotificationSupported()) {
      setSettings((prev) => ({ ...prev, notify: false }));
      setStatusMessage('Desktop notifications are not supported in this browser.');
      return;
    }

    const permission = await requestNotificationPermission();
    if (permission === 'granted') {
      setSettings((prev) => ({ ...prev, notify: true }));
      setStatusMessage('Desktop notifications enabled.');
      return;
    }

    setSettings((prev) => ({ ...prev, notify: false }));
    setStatusMessage(
      'Notifications are blocked. Allow them in your browser settings to turn alerts on.',
    );
  }, []);

  const handleToggleKeepAwake = useCallback(() => {
    if (!wakeLockSupported) {
      setStatusMessage('Keep-screen-awake is not supported in this browser.');
      return;
    }
    setSettings((prev) => ({ ...prev, keepAwake: !prev.keepAwake }));
  }, [wakeLockSupported]);

  const handleToggleFullscreen = useCallback(async () => {
    const el = widgetRef.current;
    if (!el || !fullscreenSupported) {
      setStatusMessage('Fullscreen mode is not available in this browser.');
      return;
    }
    try {
      if (document.fullscreenElement === el) {
        await document.exitFullscreen();
      } else {
        await el.requestFullscreen();
      }
    } catch {
      setStatusMessage('Could not toggle fullscreen mode in this browser.');
    }
  }, [widgetRef, fullscreenSupported]);

  const handleDismissCookieNotice = useCallback(() => {
    saveCookieNoticeDismissed();
    setCookieDismissed(true);
  }, []);

  const handleCycleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: ThemePreference =
        prev === 'system' ? 'dark' : prev === 'dark' ? 'light' : 'system';
      saveThemePreference(next);
      return next;
    });
  }, []);

  // Global keyboard shortcuts: Space, S, R, F, M.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      if (isEditableKeyboardTarget(event.target)) {
        return;
      }

      const key = event.key.toLowerCase();
      if (event.code === 'Space' || key === ' ') {
        if (isInteractiveControlTarget(event.target)) {
          return;
        }
        event.preventDefault();
        handleToggleStartPause();
        return;
      }

      if (key === 's') {
        event.preventDefault();
        handleSkip();
        return;
      }
      if (key === 'r') {
        event.preventDefault();
        handleReset();
        return;
      }
      if (key === 'f') {
        event.preventDefault();
        void handleToggleFullscreen();
        return;
      }
      if (key === 'm') {
        event.preventDefault();
        handleToggleSound();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleToggleStartPause,
    handleSkip,
    handleReset,
    handleToggleFullscreen,
    handleToggleSound,
  ]);

  return {
    settings,
    timer,
    pendingModeSwitch,
    statusMessage,
    announcement,
    isFullscreen,
    wakeLockSupported,
    notificationSupported,
    fullscreenSupported,
    cookieDismissed,
    theme,
    handleToggleStartPause,
    handleReset,
    handleSkip,
    handleRequestModeSwitch,
    handleConfirmModeSwitch: () => {
      if (pendingModeSwitch !== null) {
        performModeSwitch(pendingModeSwitch);
      }
    },
    handleCancelModeSwitch,
    handleUpdateDuration,
    handleToggleAutoStart,
    handleToggleSound,
    handleToggleNotify,
    handleToggleKeepAwake,
    handleToggleFullscreen,
    handleDismissCookieNotice,
    handleCycleTheme,
  };
}
