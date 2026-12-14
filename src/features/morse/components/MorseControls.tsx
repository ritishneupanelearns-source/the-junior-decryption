import type { FormEvent } from 'react';
import { StateFeedback, SuperellipseButton } from '../../../shared';
import type { MorseSignal } from '../logic/morseCode';
import {
  getMorseTierLabel,
  MORSE_MASTERY_GOAL,
  type MorseMode,
  type MorseTier,
} from '../logic/morseChallenges';
import type { MorseAttemptStatus } from '../slice/morseSlice';
import styles from './MorseControls.module.css';

interface MorseControlsProps {
  mode: MorseMode;
  tier: MorseTier;
  targetWord: string | null;
  solvedCount: number;
  streak: number;
  textDraft: string;
  morseDraft: string;
  decodeGuessDraft: string;
  skippedNote: string | null;
  attemptStatus: MorseAttemptStatus;
  feedbackMessage: string | null;
  errorMessage: string | null;
  muted: boolean;
  onTextChange: (value: string) => void;
  onSignalChange: (value: string) => void;
  onDecodeGuessChange: (value: string) => void;
  onTapKeyer: (symbol: MorseSignal) => void;
  onTapSpace: () => void;
  onTapSlash: () => void;
  onBackspaceMorse: () => void;
  onSendPreset: (word: string) => void;
  onClearExplore: () => void;
  onSelectTier: (tier: MorseTier) => void;
  onSubmitChallenge: () => void;
  onRequestHint: () => void;
  onNextChallenge: () => void;
  onPlaySignal: () => void;
  onClearError: () => void;
}

export function MorseControls({
  mode,
  tier,
  targetWord,
  solvedCount,
  streak,
  textDraft,
  morseDraft,
  decodeGuessDraft,
  skippedNote,
  attemptStatus,
  feedbackMessage,
  errorMessage,
  muted,
  onTextChange,
  onSignalChange,
  onDecodeGuessChange,
  onTapKeyer,
  onTapSpace,
  onTapSlash,
  onBackspaceMorse,
  onSendPreset,
  onClearExplore,
  onSelectTier,
  onSubmitChallenge,
  onRequestHint,
  onNextChallenge,
  onPlaySignal,
  onClearError,
}: MorseControlsProps) {
  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmitChallenge();
  }

  const keyerLocked = mode === 'encode' && attemptStatus === 'correct';

  const keyerPad = (
    <div className={styles.keyerCard}>
      <div className={styles.keyerHeader}>
        <span className={styles.keyerTitle}>
          Telegraph Keyer {muted ? '(Muted)' : '(Beep ON)'}
        </span>
        <span className={styles.keyerHint}>Tap Dot or Dash to compose Morse!</span>
      </div>

      <div className={styles.keyerButtons}>
        <button
          type="button"
          disabled={keyerLocked}
          onClick={() => onTapKeyer('.')}
          className={`squircle-btn ${styles.dotBtn}`}
        >
          <span className={styles.dotGlyph} aria-hidden="true" />
          <span>Dot (•)</span>
          <span className={styles.beatHint}>1 beat</span>
        </button>

        <button
          type="button"
          disabled={keyerLocked}
          onClick={() => onTapKeyer('-')}
          className={`squircle-btn ${styles.dashBtn}`}
        >
          <span className={styles.dashGlyph} aria-hidden="true" />
          <span>Dash (—)</span>
          <span className={styles.beatHint}>3 beats</span>
        </button>
      </div>

      <div className={styles.keyerUtilityRow}>
        <SuperellipseButton variant="ghost" disabled={keyerLocked} onClick={onTapSpace}>
          Next Letter (Space)
        </SuperellipseButton>
        <SuperellipseButton variant="ghost" disabled={keyerLocked} onClick={onTapSlash}>
          Word Gap ( / )
        </SuperellipseButton>
        <SuperellipseButton
          variant="secondary"
          disabled={keyerLocked || !morseDraft}
          onClick={onBackspaceMorse}
        >
          ⌫ Backspace
        </SuperellipseButton>
      </div>

      <label className={styles.field}>
        <span className={styles.fieldLabel}>
          Morse Signals (. and -, spaces between letters)
        </span>
        <input
          type="text"
          value={morseDraft}
          disabled={keyerLocked}
          onChange={(e) => onSignalChange(e.target.value)}
          placeholder="e.g. ... --- ..."
          className={`${styles.input} ${styles.monoInput}`}
          aria-label="Morse signal input"
        />
      </label>
    </div>
  );

  function renderModeBody() {
    switch (mode) {
      case 'explore':
        return (
          <div className={styles.sectionStack}>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>
                Type Words or Letters to Convert (A–Z, 0–9)
              </span>
              <input
                type="text"
                value={textDraft}
                onChange={(e) => onTextChange(e.target.value)}
                placeholder="Type e.g. SOS or HELLO"
                className={styles.input}
                aria-label="Text to Morse input"
                maxLength={64}
              />
            </label>

            {skippedNote ? (
              <p className={styles.warningNote} role="status">
                {skippedNote}
              </p>
            ) : null}

            <div className={styles.presetBar}>
              <SuperellipseButton variant="ghost" onClick={() => onSendPreset('SOS')}>
                Try SOS (Cry for Help)
              </SuperellipseButton>
              <SuperellipseButton variant="ghost" onClick={() => onSendPreset('HI')}>
                Try HI
              </SuperellipseButton>
              <SuperellipseButton variant="ghost" onClick={() => onSendPreset('STAR')}>
                Try STAR
              </SuperellipseButton>
              <SuperellipseButton variant="secondary" onClick={onClearExplore}>
                Clear
              </SuperellipseButton>
            </div>

            {keyerPad}
          </div>
        );

      case 'encode':
        return (
          <div className={styles.sectionStack}>
            <div className={styles.statsBar}>
              <span className={styles.statPill}>
                Solved: {solvedCount}/{MORSE_MASTERY_GOAL}
              </span>
              <span className={styles.statPill}>Streak: {streak}</span>
              <div
                className={styles.tierGroup}
                role="group"
                aria-label="Morse difficulty"
              >
                <button
                  type="button"
                  onClick={() => onSelectTier('letters')}
                  className={`${styles.tierBtn} ${
                    tier === 'letters' ? styles.tierBtnActive : ''
                  }`}
                >
                  Single Letters
                </button>
                <button
                  type="button"
                  onClick={() => onSelectTier('words')}
                  className={`${styles.tierBtn} ${
                    tier === 'words' ? styles.tierBtnActive : ''
                  }`}
                >
                  Short Words
                </button>
              </div>
            </div>

            <div className={styles.tierCaption}>{getMorseTierLabel(tier)}</div>

            <form className={styles.missionBox} onSubmit={handleFormSubmit}>
              <span className={styles.missionEyebrow}>
                MISSION: BUILD THIS WORD IN MORSE CODE
              </span>
              <div className={styles.targetRow}>
                <span className={styles.targetWord}>{targetWord}</span>
                <span className={styles.targetNote}>
                  Use the tree below (left = —, right = •)
                </span>
              </div>

              {keyerPad}

              <div className={styles.challengeActions}>
                {attemptStatus === 'correct' ? (
                  <SuperellipseButton variant="success" onClick={onNextChallenge}>
                    Next Mission →
                  </SuperellipseButton>
                ) : (
                  <>
                    <SuperellipseButton type="submit" variant="primary">
                      Check Morse Code
                    </SuperellipseButton>
                    <SuperellipseButton variant="secondary" onClick={onRequestHint}>
                      Need a Hint?
                    </SuperellipseButton>
                    <SuperellipseButton variant="ghost" onClick={onNextChallenge}>
                      Skip
                    </SuperellipseButton>
                  </>
                )}
              </div>
            </form>
          </div>
        );

      case 'decode':
        return (
          <div className={styles.sectionStack}>
            <div className={styles.statsBar}>
              <span className={styles.statPill}>
                Solved: {solvedCount}/{MORSE_MASTERY_GOAL}
              </span>
              <span className={styles.statPill}>Streak: {streak}</span>
              <div
                className={styles.tierGroup}
                role="group"
                aria-label="Morse difficulty"
              >
                <button
                  type="button"
                  onClick={() => onSelectTier('letters')}
                  className={`${styles.tierBtn} ${
                    tier === 'letters' ? styles.tierBtnActive : ''
                  }`}
                >
                  Single Letters
                </button>
                <button
                  type="button"
                  onClick={() => onSelectTier('words')}
                  className={`${styles.tierBtn} ${
                    tier === 'words' ? styles.tierBtnActive : ''
                  }`}
                >
                  Short Words
                </button>
              </div>
            </div>

            <div className={styles.tierCaption}>{getMorseTierLabel(tier)}</div>

            <form className={styles.missionBox} onSubmit={handleFormSubmit}>
              <span className={styles.missionEyebrow}>
                MISSION: DECODE THE INCOMING MORSE SIGNAL
              </span>
              <div className={styles.decodeInputRow}>
                <input
                  type="text"
                  value={decodeGuessDraft}
                  onChange={(e) => onDecodeGuessChange(e.target.value)}
                  placeholder="Type the decoded letter or word"
                  className={styles.input}
                  aria-label="Decoded Morse guess"
                  disabled={attemptStatus === 'correct'}
                  maxLength={20}
                />
                {attemptStatus === 'correct' ? (
                  <SuperellipseButton variant="success" onClick={onNextChallenge}>
                    Next Signal →
                  </SuperellipseButton>
                ) : (
                  <SuperellipseButton type="submit" variant="primary">
                    Check Signal
                  </SuperellipseButton>
                )}
              </div>

              <div className={styles.challengeActions}>
                <SuperellipseButton variant="secondary" onClick={onPlaySignal}>
                  Play Beep Again
                </SuperellipseButton>
                <SuperellipseButton
                  variant="ghost"
                  disabled={attemptStatus === 'correct'}
                  onClick={onRequestHint}
                >
                  Need a Hint?
                </SuperellipseButton>
                <SuperellipseButton variant="ghost" onClick={onNextChallenge}>
                  Skip
                </SuperellipseButton>
              </div>
            </form>
          </div>
        );
    }
  }

  return (
    <section className="squircle-shadow-wrap" aria-label="Morse Controls and Challenges">
      <div className={`squircle-card ${styles.panel}`}>
        {renderModeBody()}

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
          <div className={styles.errorWrap}>
            <StateFeedback
              kind="error"
              title="Check that signal"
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
