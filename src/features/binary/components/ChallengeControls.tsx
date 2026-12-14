import type { FormEvent } from 'react';
import { StateFeedback, SuperellipseButton } from '../../../shared';
import {
  getTierLabel,
  MASTERY_GOAL,
  type BinaryMode,
  type ChallengeTier,
  type DecodeDirection,
} from '../logic/binaryChallenges';
import type { AttemptStatus } from '../slice/binarySlice';
import styles from './ChallengeControls.module.css';

interface ChallengeControlsProps {
  mode: BinaryMode;
  tier: ChallengeTier;
  decodeDirection: DecodeDirection;
  targetNumber: number | null;
  solvedCount: number;
  streak: number;
  attemptStatus: AttemptStatus;
  feedbackMessage: string | null;
  errorMessage: string | null;
  decodeGuessDraft: string;
  speedRoundFinished: boolean;
  onDecodeGuessChange: (value: string) => void;
  onDecodeSubmit: () => void;
  onResetBits: () => void;
  onRequestHint: () => void;
  onNextChallenge: () => void;
  onToggleSpeedTimer: (enabled: boolean) => void;
  onClearError: () => void;
}

/** Main above-the-fold controls: concise primary actions per mode. */
export function ChallengeControls({
  mode,
  targetNumber,
  attemptStatus,
  feedbackMessage,
  errorMessage,
  decodeGuessDraft,
  speedRoundFinished,
  solvedCount,
  onDecodeGuessChange,
  onDecodeSubmit,
  onResetBits,
  onRequestHint,
  onNextChallenge,
  onToggleSpeedTimer,
  onClearError,
}: ChallengeControlsProps) {
  function handleDecodeFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onDecodeSubmit();
  }

  function renderMainControls() {
    if (speedRoundFinished) {
      return (
        <StateFeedback
          kind="empty"
          title="Time’s Up on Speed Round!"
          description={`You solved ${solvedCount} puzzles total! Restart or turn off Speed Mode inside More.`}
          actionLabel="Play Another 60s Sprint"
          onAction={() => onToggleSpeedTimer(true)}
        />
      );
    }

    switch (mode) {
      case 'explore':
        return (
          <div className={styles.exploreControls}>
            <SuperellipseButton
              variant="secondary"
              onClick={onResetBits}
              className={styles.mainBtn}
            >
              Reset (0)
            </SuperellipseButton>
          </div>
        );

      case 'build':
        return (
          <div className={styles.missionRow}>
            <div className={styles.targetChip}>
              <span className={styles.missionLabel}>Make Number:</span>
              <strong className={styles.targetBig}>{targetNumber ?? 0}</strong>
            </div>

            <div className={styles.actionGroup}>
              <SuperellipseButton
                variant="secondary"
                disabled={attemptStatus === 'correct'}
                onClick={onRequestHint}
              >
                Hint
              </SuperellipseButton>
              <SuperellipseButton
                variant="ghost"
                disabled={attemptStatus === 'correct'}
                onClick={onResetBits}
              >
                Reset
              </SuperellipseButton>
              <SuperellipseButton
                variant={attemptStatus === 'correct' ? 'success' : 'ghost'}
                onClick={onNextChallenge}
              >
                {attemptStatus === 'correct' ? 'Next Puzzle →' : 'Skip'}
              </SuperellipseButton>
            </div>
          </div>
        );

      case 'decode':
        return (
          <form className={styles.missionRow} onSubmit={handleDecodeFormSubmit}>
            <input
              type="text"
              inputMode="numeric"
              value={decodeGuessDraft}
              onChange={(e) => onDecodeGuessChange(e.target.value)}
              placeholder={
                targetNumber !== null && decodeGuessDraft === ''
                  ? 'Type answer (0–255 or 0s/1s)'
                  : 'Type your answer'
              }
              className={styles.input}
              aria-label="Decoded answer"
              disabled={attemptStatus === 'correct'}
              maxLength={12}
            />

            <div className={styles.actionGroup}>
              {attemptStatus === 'correct' ? (
                <SuperellipseButton variant="success" onClick={onNextChallenge}>
                  Next Puzzle →
                </SuperellipseButton>
              ) : (
                <SuperellipseButton type="submit" variant="primary">
                  Check Answer
                </SuperellipseButton>
              )}
              <SuperellipseButton
                variant="secondary"
                disabled={attemptStatus === 'correct'}
                onClick={onRequestHint}
              >
                Hint
              </SuperellipseButton>
              <SuperellipseButton variant="ghost" onClick={onNextChallenge}>
                Skip
              </SuperellipseButton>
            </div>
          </form>
        );
    }
  }

  return (
    <section className="squircle-shadow-wrap" aria-label="Binary Controls">
      <div className={`squircle-card ${styles.panel}`}>
        {renderMainControls()}

        {feedbackMessage ? (
          <div
            role="status"
            aria-live="polite"
            className={`${styles.feedbackBanner} ${
              attemptStatus === 'correct' ? styles.feedbackCorrect : styles.feedbackHint
            }`}
          >
            {feedbackMessage}
          </div>
        ) : null}

        {errorMessage ? (
          <StateFeedback
            kind="error"
            title="Let’s fix that number"
            description={errorMessage}
            actionLabel="Dismiss"
            onAction={onClearError}
          />
        ) : null}
      </div>
    </section>
  );
}

interface BinaryMoreToolsProps {
  mode: BinaryMode;
  tier: ChallengeTier;
  solvedCount: number;
  streak: number;
  decimalDraft: string;
  binaryDraft: string;
  speedTimerEnabled: boolean;
  secondsLeft: number;
  onDecimalChange: (value: string) => void;
  onDecimalBlur: () => void;
  onBinaryChange: (value: string) => void;
  onBinaryBlur: () => void;
  onSelectTier: (tier: ChallengeTier) => void;
  onToggleSpeedTimer: (enabled: boolean) => void;
}

/** Secondary controls placed under the collapsed "More" disclosure. */
export function BinaryMoreTools({
  mode,
  tier,
  solvedCount,
  streak,
  decimalDraft,
  binaryDraft,
  speedTimerEnabled,
  secondsLeft,
  onDecimalChange,
  onDecimalBlur,
  onBinaryChange,
  onBinaryBlur,
  onSelectTier,
  onToggleSpeedTimer,
}: BinaryMoreToolsProps) {
  return (
    <div className={styles.moreStack}>
      {mode === 'explore' ? (
        <>
          <div className={styles.inputRow}>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>Type a Decimal Number (0–255)</span>
              <input
                type="text"
                inputMode="numeric"
                value={decimalDraft}
                onChange={(e) => onDecimalChange(e.target.value)}
                onBlur={onDecimalBlur}
                placeholder="e.g. 42"
                className={styles.input}
                aria-label="Decimal number input"
                maxLength={5}
              />
            </label>

            <label className={styles.field}>
              <span className={styles.fieldLabel}>Or Type Binary (0s and 1s)</span>
              <input
                type="text"
                inputMode="numeric"
                value={binaryDraft}
                onChange={(e) => onBinaryChange(e.target.value)}
                onBlur={onBinaryBlur}
                placeholder="e.g. 00101010"
                className={styles.input}
                aria-label="Binary digits input"
                maxLength={12}
              />
            </label>
          </div>

          <div className={styles.quickBar}>
            <SuperellipseButton variant="ghost" onClick={() => onDecimalChange('5')}>
              Try 5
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
        </>
      ) : (
        <div className={styles.challengeMore}>
          <div className={styles.statsRow}>
            <span className={styles.statPill}>
              Solved: {solvedCount}/{MASTERY_GOAL}
            </span>
            <span className={styles.statPill}>Streak: {streak}</span>
            <span className={styles.tierText}>{getTierLabel(tier)}</span>
          </div>

          <div className={styles.statsRow}>
            <div className={styles.tierGroup} role="group" aria-label="Difficulty level">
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
        </div>
      )}
    </div>
  );
}
