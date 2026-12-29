import { useId, useRef, useState, type KeyboardEvent, type RefObject } from 'react';
import {
  Bell,
  BellOff,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Settings2,
  SkipForward,
  Sun,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { SETTING_BOUNDS, type PomodoroSettings } from '../logic/settings';
import {
  formatClock,
  getFilledCycleDots,
  getProgressFraction,
  MODE_LABELS,
  type TimerDurations,
  type TimerMode,
  type TimerState,
} from '../logic/timerEngine';
import styles from './TimerWidget.module.css';

const MODE_ORDER: readonly TimerMode[] = ['focus', 'short', 'long'];

const RING_RADIUS = 128;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const DURATION_FIELDS: readonly {
  key: keyof TimerDurations;
  label: string;
  unit: string;
}[] = [
  { key: 'focus', label: 'Focus length', unit: 'min' },
  { key: 'shortBreak', label: 'Short break', unit: 'min' },
  { key: 'longBreak', label: 'Long break', unit: 'min' },
  { key: 'sessionsBeforeLong', label: 'Sessions / cycle', unit: 'rounds' },
];

interface TimerWidgetProps {
  widgetRef: RefObject<HTMLElement | null>;
  dialFocusRef?: (node: HTMLDivElement | null) => void;
  timer: TimerState;
  settings: PomodoroSettings;
  pendingModeSwitch: TimerMode | null;
  statusMessage: string;
  announcement: string;
  isFullscreen: boolean;
  wakeLockSupported: boolean;
  notificationSupported: boolean;
  fullscreenSupported: boolean;
  onToggleStartPause: () => void;
  onSkip: () => void;
  onReset: () => void;
  onRequestModeSwitch: (mode: TimerMode) => void;
  onConfirmModeSwitch: () => void;
  onCancelModeSwitch: () => void;
  onUpdateDuration: (key: keyof TimerDurations, value: number | string) => void;
  onToggleAutoStart: () => void;
  onToggleSound: () => void;
  onToggleNotify: () => void;
  onToggleKeepAwake: () => void;
  onToggleFullscreen: () => void;
}

interface DurationInputProps {
  fieldKey: keyof TimerDurations;
  label: string;
  unit: string;
  value: number;
  onCommit: (key: keyof TimerDurations, value: number | string) => void;
}

function DurationInput({ fieldKey, label, unit, value, onCommit }: DurationInputProps) {
  const inputId = useId();
  const hintId = useId();
  const bounds = SETTING_BOUNDS[fieldKey];
  const [draft, setDraft] = useState<string | null>(null);
  const [validationHint, setValidationHint] = useState<string>('');

  const displayedValue = draft ?? String(value);

  const handleChange = (nextRaw: string) => {
    setDraft(nextRaw);
    if (nextRaw.trim() === '') {
      setValidationHint(`Enter a number between ${bounds.min} and ${bounds.max}.`);
      return;
    }
    const parsed = Number(nextRaw);
    if (!Number.isFinite(parsed) || parsed < bounds.min || parsed > bounds.max) {
      setValidationHint(`Clamped to ${bounds.min}–${bounds.max} ${unit} when saved.`);
      return;
    }
    setValidationHint('');
    onCommit(fieldKey, parsed);
  };

  const handleBlur = () => {
    if (draft !== null) {
      onCommit(fieldKey, draft);
      setDraft(null);
      setValidationHint('');
    }
  };

  return (
    <div className={styles.fieldGroup}>
      <label htmlFor={inputId} className={styles.fieldLabel}>
        {label}
      </label>
      <div className={styles.inputRow}>
        <input
          id={inputId}
          type="number"
          inputMode="numeric"
          min={bounds.min}
          max={bounds.max}
          step={1}
          value={displayedValue}
          aria-describedby={hintId}
          onChange={(e) => handleChange(e.target.value)}
          onBlur={handleBlur}
          className={styles.numberInput}
        />
        <span className={styles.unitLabel}>{unit}</span>
      </div>
      <span id={hintId} className={validationHint ? styles.fieldError : styles.fieldHint}>
        {validationHint || `${bounds.min}–${bounds.max} ${unit}`}
      </span>
    </div>
  );
}

interface SwitchToggleProps {
  label: string;
  checked: boolean;
  disabled?: boolean;
  title?: string;
  keyShortcut?: string;
  icon: React.ReactNode;
  onToggle: () => void;
}

function SwitchToggle({
  label,
  checked,
  disabled = false,
  title,
  keyShortcut,
  icon,
  onToggle,
}: SwitchToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-keyshortcuts={keyShortcut}
      disabled={disabled}
      title={title}
      onClick={onToggle}
      className={styles.toggleBtn}
    >
      <span className={styles.toggleIcon} aria-hidden="true">
        {icon}
      </span>
      <span className={styles.toggleLabel}>{label}</span>
      <span className={styles.switchTrack} aria-hidden="true">
        <span className={styles.switchThumb} />
      </span>
    </button>
  );
}

export function TimerWidget({
  widgetRef,
  dialFocusRef,
  timer,
  settings,
  pendingModeSwitch,
  statusMessage,
  announcement,
  isFullscreen,
  wakeLockSupported,
  notificationSupported,
  fullscreenSupported,
  onToggleStartPause,
  onSkip,
  onReset,
  onRequestModeSwitch,
  onConfirmModeSwitch,
  onCancelModeSwitch,
  onUpdateDuration,
  onToggleAutoStart,
  onToggleSound,
  onToggleNotify,
  onToggleKeepAwake,
  onToggleFullscreen,
}: TimerWidgetProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsPanelId = useId();
  const tabRefs = useRef<Partial<Record<TimerMode, HTMLButtonElement | null>>>({});

  const timeText = formatClock(timer.remainingMs);
  const progressFraction = getProgressFraction(timer, settings);
  const dashOffset = RING_CIRCUMFERENCE * (1 - progressFraction);
  const filledDots = getFilledCycleDots(timer, settings.sessionsBeforeLong);
  const isRunning = timer.status === 'running';

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % MODE_ORDER.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + MODE_ORDER.length) % MODE_ORDER.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = MODE_ORDER.length - 1;
    }

    if (nextIndex === null) {
      return;
    }
    event.preventDefault();
    const targetMode = MODE_ORDER[nextIndex];
    if (!targetMode) {
      return;
    }
    tabRefs.current[targetMode]?.focus();
    onRequestModeSwitch(targetMode);
  };

  const dots = Array.from({ length: settings.sessionsBeforeLong }, (_, idx) => ({
    index: idx + 1,
    filled: idx < filledDots,
    current: timer.mode === 'focus' && idx === filledDots,
  }));

  return (
    <section
      ref={widgetRef}
      data-mode={timer.mode}
      aria-label="Pomodoro timer widget"
      className={styles.card}
    >
      {/* Visually hidden polite live region for phase transitions only */}
      <div className={styles.srOnly} role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      {/* Mode tabs + quiet corner icon switches (Sound & Fullscreen) */}
      <div className={styles.topRow}>
        <div className={styles.tabRow} role="tablist" aria-label="Timer mode">
          {MODE_ORDER.map((mode, idx) => {
            const selected = timer.mode === mode;
            return (
              <button
                key={mode}
                ref={(el) => {
                  tabRefs.current[mode] = el;
                }}
                type="button"
                role="tab"
                aria-selected={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => onRequestModeSwitch(mode)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                className={selected ? `${styles.tab} ${styles.tabActive}` : styles.tab}
              >
                {MODE_LABELS[mode]}
              </button>
            );
          })}
        </div>

        <div className={styles.cornerActions} role="group" aria-label="Quick controls">
          <button
            type="button"
            role="switch"
            aria-checked={settings.sound}
            aria-label="Sound"
            aria-keyshortcuts="M"
            title={settings.sound ? 'Mute chime (M)' : 'Unmute chime (M)'}
            onClick={onToggleSound}
            className={
              settings.sound
                ? `${styles.cornerBtn} ${styles.cornerBtnActive}`
                : styles.cornerBtn
            }
          >
            {settings.sound ? (
              <Volume2 size={18} aria-hidden="true" />
            ) : (
              <VolumeX size={18} aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            role="switch"
            aria-checked={isFullscreen}
            aria-label="Fullscreen"
            aria-keyshortcuts="F"
            disabled={!fullscreenSupported}
            title={
              fullscreenSupported
                ? 'Toggle fullscreen clock (F)'
                : 'Fullscreen mode is not supported in this browser'
            }
            onClick={onToggleFullscreen}
            className={
              isFullscreen
                ? `${styles.cornerBtn} ${styles.cornerBtnActive}`
                : styles.cornerBtn
            }
          >
            {isFullscreen ? (
              <Minimize2 size={18} aria-hidden="true" />
            ) : (
              <Maximize2 size={18} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Inline confirmation banner when switching mode during active session */}
      {pendingModeSwitch !== null ? (
        <div className={styles.confirmBanner} role="alert">
          <p className={styles.confirmText}>
            A session is running. Switch to{' '}
            <strong>{MODE_LABELS[pendingModeSwitch]}</strong> and reset the clock?
          </p>
          <div className={styles.confirmActions}>
            <button
              type="button"
              onClick={onConfirmModeSwitch}
              className={styles.confirmYes}
            >
              Switch mode
            </button>
            <button
              type="button"
              onClick={onCancelModeSwitch}
              className={styles.confirmNo}
            >
              Keep running
            </button>
          </div>
        </div>
      ) : null}

      {/* Progress ring + huge tabular MM:SS clock */}
      <div ref={dialFocusRef} className={styles.dialWrap}>
        <svg
          className={styles.ringSvg}
          viewBox="0 0 288 288"
          aria-hidden="true"
          focusable="false"
        >
          <circle
            className={styles.ringTrack}
            cx="144"
            cy="144"
            r={RING_RADIUS}
            strokeWidth="11"
            fill="none"
          />
          <circle
            className={styles.ringProgress}
            cx="144"
            cy="144"
            r={RING_RADIUS}
            strokeWidth="11"
            fill="none"
            strokeLinecap="round"
            strokeDasharray={RING_CIRCUMFERENCE}
            strokeDashoffset={dashOffset}
          />
        </svg>

        <div
          className={styles.dialCenter}
          role="timer"
          aria-label={MODE_LABELS[timer.mode]}
        >
          <span className={styles.modeLabel}>{MODE_LABELS[timer.mode]}</span>
          <span className={styles.clock}>{timeText}</span>
          <span className={styles.statusPill}>
            {timer.status === 'running'
              ? 'Running'
              : timer.status === 'paused'
                ? 'Paused'
                : 'Ready'}
          </span>
        </div>
      </div>

      {/* Round counter & session dots */}
      <div className={styles.progressMeta}>
        <p className={styles.roundText}>
          Round {timer.roundInCycle} of {settings.sessionsBeforeLong} ·{' '}
          {timer.completedFocus} completed
        </p>
        <div
          className={styles.dots}
          aria-label={`${filledDots} of ${settings.sessionsBeforeLong} rounds completed in this cycle`}
        >
          {dots.map((dot) => (
            <span
              key={dot.index}
              className={[
                styles.dot,
                dot.filled ? styles.dotFilled : '',
                dot.current ? styles.dotCurrent : '',
              ]
                .filter(Boolean)
                .join(' ')}
              aria-hidden="true"
            />
          ))}
        </div>
      </div>

      {/* Primary controls */}
      <div className={styles.controls}>
        <button
          type="button"
          onClick={onToggleStartPause}
          aria-keyshortcuts="Space"
          title={isRunning ? 'Pause timer (Space)' : 'Start timer (Space)'}
          className={styles.primaryBtn}
        >
          {isRunning ? (
            <>
              <Pause size={20} aria-hidden="true" />
              <span>Pause</span>
            </>
          ) : (
            <>
              <Play size={20} aria-hidden="true" />
              <span>{timer.status === 'paused' ? 'Resume' : 'Start'}</span>
            </>
          )}
        </button>

        <div className={styles.secondaryControls}>
          <button
            type="button"
            onClick={onSkip}
            aria-keyshortcuts="S"
            title="Skip to next phase (S)"
            className={styles.secondaryBtn}
          >
            <SkipForward size={18} aria-hidden="true" />
            <span>Skip</span>
          </button>

          <button
            type="button"
            onClick={onReset}
            aria-keyshortcuts="R"
            title="Reset current timer (R)"
            className={styles.secondaryBtn}
          >
            <RotateCcw size={18} aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Fullscreen-only exit button */}
      {isFullscreen ? (
        <button
          type="button"
          onClick={onToggleFullscreen}
          className={styles.exitFsBtn}
          aria-keyshortcuts="F"
        >
          <Minimize2 size={18} aria-hidden="true" />
          <span>Exit fullscreen</span>
        </button>
      ) : null}

      {/* Inline status / notice feedback */}
      {statusMessage ? (
        <p className={styles.inlineNotice} role="status">
          {statusMessage}
        </p>
      ) : null}

      {/* Collapsible Settings disclosure (includes secondary toggles to keep the clock serene) */}
      <div className={styles.settingsSection}>
        <button
          type="button"
          aria-expanded={settingsOpen}
          aria-controls={settingsPanelId}
          onClick={() => setSettingsOpen((prev) => !prev)}
          className={styles.settingsToggle}
        >
          <span className={styles.settingsToggleLeft}>
            <Settings2 size={17} aria-hidden="true" />
            <span>Settings</span>
          </span>
          <span className={styles.settingsSummary}>
            {settings.focus} / {settings.shortBreak} / {settings.longBreak} min ·{' '}
            {settings.sessionsBeforeLong}x
          </span>
        </button>

        {settingsOpen ? (
          <div id={settingsPanelId} className={styles.settingsPanel}>
            <div className={styles.settingsGrid}>
              {DURATION_FIELDS.map((field) => (
                <DurationInput
                  key={field.key}
                  fieldKey={field.key}
                  label={field.label}
                  unit={field.unit}
                  value={settings[field.key]}
                  onCommit={onUpdateDuration}
                />
              ))}
            </div>

            <div className={styles.toggleGrid} role="group" aria-label="Timer options">
              <SwitchToggle
                label="Auto-start"
                checked={settings.autoStart}
                title="Automatically start the next phase"
                icon={<Zap size={16} aria-hidden="true" />}
                onToggle={onToggleAutoStart}
              />
              <SwitchToggle
                label="Notify"
                checked={settings.notify}
                title={
                  notificationSupported
                    ? 'Toggle desktop phase notifications'
                    : 'Desktop notifications are not supported in this browser'
                }
                icon={
                  settings.notify ? (
                    <Bell size={16} aria-hidden="true" />
                  ) : (
                    <BellOff size={16} aria-hidden="true" />
                  )
                }
                onToggle={onToggleNotify}
              />
              <SwitchToggle
                label="Keep awake"
                checked={settings.keepAwake}
                disabled={!wakeLockSupported}
                title={
                  wakeLockSupported
                    ? 'Keep your screen awake while the timer runs'
                    : 'Screen Wake Lock is not supported in this browser'
                }
                icon={<Sun size={16} aria-hidden="true" />}
                onToggle={onToggleKeepAwake}
              />
            </div>

            <p className={styles.settingsNote}>
              Duration edits update immediately while idle, or take effect on the next
              phase if a session is already running.
            </p>
          </div>
        ) : null}
      </div>
    </section>
  );
}
