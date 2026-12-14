import type { FormEvent } from 'react';
import { StateFeedback, SuperellipseButton } from '../../../shared';
import {
  getTierLabel,
  MASTERY_GOAL,
  type BinaryMode,
  type ChallengeTier,
} from '../logic/binaryChallenges';
import type { AttemptStatus } from '../slice/binarySlice';
import styles from './ChallengeControls.module.css';

interface ChallengeControlsProps {
  mode: BinaryMode;
  tier: ChallengeTier;
  targetNumber: number | null;
  currentDecimal: number;
  solvedCount: number;
  streak: number;
  attemptStatus: AttemptStatus;
  feedbackMessage: string | null;
  errorMessage: string | null;
  decimalDraft: string;
  binaryDraft: string;
  decodeGuessDraft: string;
  speedTimerEnabled: boolean;
  secondsLeft: number;
  speedRoundFinished: boolean;
  onDecimalChange: (value: string) => void;
  onBinaryChange: (value: string) => void;
  onDecodeGuessChange: (value: string) => void;
  onDecodeSubmit: () => void;
  onResetBits: () => void;
  onRequestHint: () => void;
  onNextChallenge: () => void;
  onSelectTier: (tier: ChallengeTier) => void;
  onToggleSpeedTimer: (enabled: boolean) => void;
  onClearError: () => void;
}

export function ChallengeControls({
  mode,
  tier,
  targetNumber,
  currentDecimal,
  solvedCount,
  streak,
  attemptStatus,
  feedbackMessage,
  errorMessage,
  decimalDraft,
  binaryDraft,
  decodeGuessDraft,
  speedTimerEnabled,
  secondsLeft,
  speedRoundFinished,
  onDecimalChange,
  onBinaryChange,
  onDecodeGuessChange,
  onDecodeSubmit,
  onResetBits,
  onRequestHint,
  onNextChallenge,
  onSelectTier,
  onToggleSpeedTimer,
  onClearError,
}: ChallengeControlsProps) {
  function handleDecodeFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onDecodeSubmit();
  }

  return (
    <section className="squircle-shadow-wrap" aria-label="Controls and Challenges">
      <div className={`squircle-card ${styles.panel}`}>
        {mode === 'explore' ? (
          <div className={styles.exploreArea}>
            <div className={styles.inputRow}>
              <label className={styles.field}>
                <span className={styles.fieldLabel}>Type a Decimal Number (0–255)</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={decimalDraft}
                  onChange={(e) => onDecimalChange(e.target.value)}
                  placeholder="e.g. 42"
                  className={styles.input}
                  aria-label="Decimal number input"
                />
              </label>

              <label className={styles.field}>
                <span className={styles.fieldLabel}>Or Type Binary (0s and 1s)</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={binaryDraft}
                  onChange={(e) => onBinaryChange(e.target.value)}
                  placeholder="e.g. 00101010"
                  className={styles.input}
                  aria-label="Binary digits input"
                />
              </label>
            </div>

            <div className={styles.quickBar}>
              <SuperellipseButton variant="secondary" onClick={onResetBits}>
                Turn All OFF (Reset)
              </SuperellipseButton>
              <SuperellipseButton variant="ghost" onClick={() => onDecimalChange('42')}>
                Try 42
              </SuperellipseButton>
              <SuperellipseButton variant="ghost" onClick={() => onDecimalChange('65')}>
                Try Letter A (65)
              </SuperellipseButton>
              <SuperellipseButton variant="ghost" onClick={() => onDecimalChange('255')}>
                Try Max (255)
              </SuperellipseButton>
            </div>
          </div>
        ) : (
          <div className={styles.challengeArea}>
            <div className={styles.statsBar}>
              <span className={styles.statPill}>
                Solved: {solvedCount}/{MASTERY_GOAL}
              </span>
              <span className={styles.statPill}>Streak: {streak}</span>
              <div
                className={styles.tierGroup}
                role="group"
                aria-label="Difficulty level"
              >
                <button
                  type="button"
                  onClick={() => onSelectTier('starter-4bit')}
                  className={`${styles.tierBtn} ${
                    tier === 'starter-4bit' ? styles.tierBtnActive : ''
                  }`}
                >
                  4-Bit Starter
                </button>
                <button
                  type="button"
                  onClick={() => onSelectTier('full-8bit')}
                  className={`${styles.tierBtn} ${
                    tier === 'full-8bit' ? styles.tierBtnActive : ''
                  }`}
                >
                  8-Bit Explorer
                </button>
              </div>
              <label className={styles.timerToggle}>
                <input
                  type="checkbox"
                  checked={speedTimerEnabled}
                  onChange={(e) => onToggleSpeedTimer(e.target.checked)}
                />
                <span>
                  {speedTimerEnabled ? `Speed Timer: ${secondsLeft}s` : '60s Speed Mode'}
                </span>
              </label>
            </div>

            <div className={styles.tierCaption}>{getTierLabel(tier)}</div>

            {speedRoundFinished ? (
              <StateFeedback
                kind="empty"
                title="Time’s Up on Speed Round!"
                description={`You solved ${solvedCount} puzzles total! Turn Speed Mode off or restart for another 60s sprint.`}
                actionLabel="Play Another 60s Sprint"
                onAction={() => onToggleSpeedTimer(true)}
              />
            ) : mode === 'build' ? (
              <div className={styles.missionBox}>
                <div>
                  <span className={styles.missionEyebrow}>
                    MISSION: BUILD THIS NUMBER
                  </span>
                  <div className={styles.targetRow}>
                    <span className={styles.targetNumber}>{targetNumber}</span>
                    <span className={styles.currentStatus}>
                      Your switches currently equal: <strong>{currentDecimal}</strong>
                    </span>
                  </div>
                </div>

                <div className={styles.challengeActions}>
                  <SuperellipseButton variant="secondary" onClick={onRequestHint}>
                    Need a Hint?
                  </SuperellipseButton>
                  <SuperellipseButton variant="ghost" onClick={onResetBits}>
                    Reset Switches
                  </SuperellipseButton>
                  {attemptStatus === 'correct' ? (
                    <SuperellipseButton variant="success" onClick={onNextChallenge}>
                      Next Puzzle →
                    </SuperellipseButton>
                  ) : (
                    <SuperellipseButton variant="ghost" onClick={onNextChallenge}>
                      Skip Number
                    </SuperellipseButton>
                  )}
                </div>
              </div>
            ) : (
              <form className={styles.missionBox} onSubmit={handleDecodeFormSubmit}>
                <div className={styles.decodePrompt}>
                  <span className={styles.missionEyebrow}>
                    MISSION: READ THE SWITCHES & TYPE THE NUMBER
                  </span>
                  <div className={styles.decodeInputRow}>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={decodeGuessDraft}
                      onChange={(e) => onDecodeGuessChange(e.target.value)}
                      placeholder="Type decimal (0–255)"
                      className={styles.input}
                      aria-label="Decoded decimal answer"
                      disabled={attemptStatus === 'correct'}
                    />
                    {attemptStatus === 'correct' ? (
                      <SuperellipseButton variant="success" onClick={onNextChallenge}>
                        Next Puzzle →
                      </SuperellipseButton>
                    ) : (
                      <SuperellipseButton type="submit" variant="primary">
                        Check Answer
                      </SuperellipseButton>
                    )}
                  </div>
                </div>

                <div className={styles.challengeActions}>
                  <SuperellipseButton variant="secondary" onClick={onRequestHint}>
                    Need a Hint?
                  </SuperellipseButton>
                  <SuperellipseButton variant="ghost" onClick={onNextChallenge}>
                    Skip Puzzle
                  </SuperellipseButton>
                </div>
              </form>
            )}

            {feedbackMessage ? (
              <div
                role="status"
                aria-live="polite"
                className={`${styles.feedbackBanner} ${
                  attemptStatus === 'correct'
                    ? styles.feedbackCorrect
                    : styles.feedbackHint
                }`}
              >
                {feedbackMessage}
              </div>
            ) : null}
          </div>
        )}

        {errorMessage ? (
          <div className={styles.errorWrap}>
            <StateFeedback
              kind="error"
              title="Let’s fix that number"
              description={errorMessage}
              actionLabel="Dismiss"
              onAction={onClearError}
            />
          </div>
        ) : null}
      </div>
    </section>
  );
}
