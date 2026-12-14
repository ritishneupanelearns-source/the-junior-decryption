import type { FormEvent } from 'react';
import { StateFeedback, SuperellipseButton } from '../../../shared';
import { formatMorseSymbols, MORSE_DIGITS, type MorseSignal } from '../logic/morseCode';
import {
  getMorseTierLabel,
  MORSE_MASTERY_GOAL,
  type MorseMode,
  type MorseTier,
} from '../logic/morseChallenges';
import type { MorseAttemptStatus, MorseFeedLine } from '../slice/morseSlice';
import styles from './MorseControls.module.css';

interface MorseControlsProps {
  mode: MorseMode;
  targetWord: string | null;
  morseDraft: string;
  decodeGuessDraft: string;
  isPlaying: boolean;
  muted: boolean;
  attemptStatus: MorseAttemptStatus;
  feedbackMessage: string | null;
  errorMessage: string | null;
  onDecodeGuessChange: (value: string) => void;
  onTapKeyer: (symbol: MorseSignal) => void;
  onTapSpace: () => void;
  onBackspaceMorse: () => void;
  onClearExplore: () => void;
  onPlaySignal: () => void;
  onStopSignal: () => void;
  onSubmitChallenge: () => void;
  onRequestHint: () => void;
  onNextChallenge: () => void;
  onClearError: () => void;
}

/** Primary Morse buttons (large Dot, Dash, Play >=75x75) and active mission controls. */
export function MorseControls({
  mode,
  targetWord,
  morseDraft,
  decodeGuessDraft,
  isPlaying,
  muted,
  attemptStatus,
  feedbackMessage,
  errorMessage,
  onDecodeGuessChange,
  onTapKeyer,
  onTapSpace,
  onBackspaceMorse,
  onClearExplore,
  onPlaySignal,
  onStopSignal,
  onSubmitChallenge,
  onRequestHint,
  onNextChallenge,
  onClearError,
}: MorseControlsProps) {
  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmitChallenge();
  }

  const keyerLocked = mode === 'encode' && attemptStatus === 'correct';

  const primaryActionRow = (
    <div className={styles.bigThreeRow}>
      {mode !== 'decode' ? (
        <>
          <button
            type="button"
            disabled={keyerLocked}
            onClick={() => onTapKeyer('.')}
            className={`squircle-btn ${styles.bigDotBtn}`}
          >
            <span className={styles.dotGlyph} aria-hidden="true" />
            <span>Dot (•)</span>
          </button>

          <button
            type="button"
            disabled={keyerLocked}
            onClick={() => onTapKeyer('-')}
            className={`squircle-btn ${styles.bigDashBtn}`}
          >
            <span className={styles.dashGlyph} aria-hidden="true" />
            <span>Dash (—)</span>
          </button>
        </>
      ) : null}

      <button
        type="button"
        onClick={isPlaying ? onStopSignal : onPlaySignal}
        className={`squircle-btn ${styles.bigPlayBtn}`}
      >
        <span className={styles.playGlyph} aria-hidden="true">
          {isPlaying ? '■' : '▶'}
        </span>
        <span>{isPlaying ? 'Stop' : muted ? 'Flash' : 'Play'}</span>
      </button>
    </div>
  );

  function renderMainSection() {
    switch (mode) {
      case 'explore':
        return (
          <div className={styles.controlsStack}>
            {primaryActionRow}
            <div className={styles.secondaryRow}>
              <SuperellipseButton variant="ghost" onClick={onTapSpace}>
                Space
              </SuperellipseButton>
              <SuperellipseButton
                variant="secondary"
                disabled={!morseDraft}
                onClick={onBackspaceMorse}
              >
                ⌫ Undo
              </SuperellipseButton>
              <SuperellipseButton variant="secondary" onClick={onClearExplore}>
                Clear
              </SuperellipseButton>
            </div>
          </div>
        );

      case 'encode':
        return (
          <form className={styles.controlsStack} onSubmit={handleFormSubmit}>
            <div className={styles.missionBar}>
              <span className={styles.missionLabel}>Make Morse for:</span>
              <strong className={styles.targetWord}>{targetWord}</strong>
              {morseDraft ? (
                <span className={styles.draftPreview}>
                  {formatMorseSymbols(morseDraft)}
                </span>
              ) : null}
            </div>

            {primaryActionRow}

            <div className={styles.secondaryRow}>
              <SuperellipseButton
                variant="ghost"
                disabled={keyerLocked}
                onClick={onTapSpace}
              >
                Space
              </SuperellipseButton>
              <SuperellipseButton
                variant="secondary"
                disabled={keyerLocked || !morseDraft}
                onClick={onBackspaceMorse}
              >
                ⌫ Undo
              </SuperellipseButton>
              {attemptStatus === 'correct' ? (
                <SuperellipseButton variant="success" onClick={onNextChallenge}>
                  Next Puzzle →
                </SuperellipseButton>
              ) : (
                <>
                  <SuperellipseButton type="submit" variant="primary">
                    Check
                  </SuperellipseButton>
                  <SuperellipseButton variant="secondary" onClick={onRequestHint}>
                    Hint
                  </SuperellipseButton>
                  <SuperellipseButton variant="ghost" onClick={onNextChallenge}>
                    Skip
                  </SuperellipseButton>
                </>
              )}
            </div>
          </form>
        );

      case 'decode':
        return (
          <form className={styles.controlsStack} onSubmit={handleFormSubmit}>
            {primaryActionRow}

            <div className={styles.decodeRow}>
              <input
                type="text"
                value={decodeGuessDraft}
                onChange={(e) => onDecodeGuessChange(e.target.value)}
                placeholder="Type decoded letter or word"
                className={styles.input}
                aria-label="Decoded Morse guess"
                disabled={attemptStatus === 'correct'}
                maxLength={20}
              />
              {attemptStatus === 'correct' ? (
                <SuperellipseButton variant="success" onClick={onNextChallenge}>
                  Next Puzzle →
                </SuperellipseButton>
              ) : (
                <>
                  <SuperellipseButton type="submit" variant="primary">
                    Check
                  </SuperellipseButton>
                  <SuperellipseButton variant="secondary" onClick={onRequestHint}>
                    Hint
                  </SuperellipseButton>
                  <SuperellipseButton variant="ghost" onClick={onNextChallenge}>
                    Skip
                  </SuperellipseButton>
                </>
              )}
            </div>
          </form>
        );
    }
  }

  return (
    <section className="squircle-shadow-wrap" aria-label="Morse Controls">
      <div className={`squircle-card ${styles.panel}`}>
        {renderMainSection()}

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
            title="Check that signal"
            description={errorMessage}
            actionLabel="Dismiss"
            onAction={onClearError}
          />
        ) : null}
      </div>
    </section>
  );
}

interface MorseMoreToolsProps {
  mode: MorseMode;
  tier: MorseTier;
  solvedCount: number;
  streak: number;
  wpm: number;
  muted: boolean;
  textDraft: string;
  morseDraft: string;
  skippedNote: string | null;
  feedLines: readonly MorseFeedLine[];
  activeChar: string | null;
  onTextChange: (value: string) => void;
  onSignalChange: (value: string) => void;
  onSendPreset: (word: string) => void;
  onSelectNumber: (digit: string) => void;
  onSetWpm: (wpm: number) => void;
  onToggleMute: () => void;
  onSelectTier: (tier: MorseTier) => void;
  onClearFeed: () => void;
}

const SPEED_OPTIONS: ReadonlyArray<{ wpm: number; label: string }> = [
  { wpm: 8, label: 'Slow' },
  { wpm: 12, label: 'Normal' },
  { wpm: 18, label: 'Fast' },
];

/** Secondary Morse controls tucked cleanly inside "More": History, Numbers, Speed, raw text/signal inputs. */
export function MorseMoreTools({
  mode,
  tier,
  solvedCount,
  streak,
  wpm,
  muted,
  textDraft,
  morseDraft,
  skippedNote,
  feedLines,
  activeChar,
  onTextChange,
  onSignalChange,
  onSendPreset,
  onSelectNumber,
  onSetWpm,
  onToggleMute,
  onSelectTier,
  onClearFeed,
}: MorseMoreToolsProps) {
  return (
    <div className={styles.moreStack}>
      {mode === 'explore' ? (
        <div className={styles.inputRow}>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Type Words (A–Z, 0–9)</span>
            <input
              type="text"
              value={textDraft}
              onChange={(e) => onTextChange(e.target.value)}
              placeholder="e.g. SOS or HELLO"
              className={styles.input}
              aria-label="Text to Morse input"
              maxLength={64}
            />
          </label>

          <label className={styles.field}>
            <span className={styles.fieldLabel}>Raw Morse Signals (. and -)</span>
            <input
              type="text"
              value={morseDraft}
              onChange={(e) => onSignalChange(e.target.value)}
              placeholder="e.g. ... --- ..."
              className={`${styles.input} ${styles.monoInput}`}
              aria-label="Morse signal input"
            />
          </label>
        </div>
      ) : null}

      {mode === 'encode' ? (
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Raw Morse Signals (. and -)</span>
          <input
            type="text"
            value={morseDraft}
            onChange={(e) => onSignalChange(e.target.value)}
            placeholder="e.g. ... --- ..."
            className={`${styles.input} ${styles.monoInput}`}
            aria-label="Morse signal input"
          />
        </label>
      ) : null}

      {skippedNote ? (
        <p className={styles.warningNote} role="status">
          {skippedNote}
        </p>
      ) : null}

      <div className={styles.toolbarRow}>
        {mode === 'explore' ? (
          <div className={styles.presetsGroup}>
            <SuperellipseButton variant="ghost" onClick={() => onSendPreset('SOS')}>
              Try SOS
            </SuperellipseButton>
            <SuperellipseButton variant="ghost" onClick={() => onSendPreset('HI')}>
              Try HI
            </SuperellipseButton>
            <SuperellipseButton variant="ghost" onClick={() => onSendPreset('STAR')}>
              Try STAR
            </SuperellipseButton>
          </div>
        ) : (
          <div className={styles.presetsGroup}>
            <span className={styles.statPill}>
              Solved: {solvedCount}/{MORSE_MASTERY_GOAL}
            </span>
            <span className={styles.statPill}>Streak: {streak}</span>
            <div className={styles.tierGroup} role="group" aria-label="Morse difficulty">
              <button
                type="button"
                onClick={() => onSelectTier('letters')}
                className={`${styles.tierBtn} ${
                  tier === 'letters' ? styles.tierBtnActive : ''
                }`}
              >
                Letters
              </button>
              <button
                type="button"
                onClick={() => onSelectTier('words')}
                className={`${styles.tierBtn} ${
                  tier === 'words' ? styles.tierBtnActive : ''
                }`}
              >
                Words
              </button>
            </div>
            <span className={styles.tierNote}>{getMorseTierLabel(tier)}</span>
          </div>
        )}

        <div className={styles.audioRow}>
          <button
            type="button"
            onClick={onToggleMute}
            className={`squircle-btn ${styles.muteBtn}`}
            aria-pressed={muted}
          >
            {muted ? 'Sound: OFF' : 'Sound: ON'}
          </button>

          <div className={styles.speedGroup} role="group" aria-label="Playback speed">
            {SPEED_OPTIONS.map((opt) => (
              <button
                key={opt.wpm}
                type="button"
                onClick={() => onSetWpm(opt.wpm)}
                className={`${styles.speedBtn} ${
                  wpm === opt.wpm ? styles.speedBtnActive : ''
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Numbers 0-9 */}
      <div className={styles.digitsSection}>
        <span className={styles.fieldLabel}>Numbers (tap to play):</span>
        <div className={styles.digitsRow} aria-label="Morse code numbers reference">
          {MORSE_DIGITS.map((item) => (
            <button
              key={item.char}
              type="button"
              onClick={() => onSelectNumber(item.char)}
              className={`${styles.digitChip} ${
                activeChar === item.char ? styles.digitChipActive : ''
              }`}
            >
              <strong>{item.char}</strong> <span>{formatMorseSymbols(item.code)}</span>
            </button>
          ))}
        </div>
      </div>

      {/* History (renamed from Live Incoming Feed) */}
      <div className={styles.historyBox}>
        <div className={styles.historyHeader}>
          <span className={styles.fieldLabel}>History</span>
          {feedLines.length > 0 ? (
            <button type="button" onClick={onClearFeed} className={styles.clearBtn}>
              Clear History
            </button>
          ) : null}
        </div>

        {feedLines.length === 0 ? (
          <p className={styles.historyEmpty}>No history yet — play or check a signal!</p>
        ) : (
          <ul className={styles.historyList} aria-label="History">
            {feedLines
              .slice()
              .reverse()
              .map((line) => (
                <li key={line.id} className={styles.historyRow}>
                  <span className={styles.historyTag}>{line.label}</span>
                  <span className={styles.historyMorse}>{line.morse}</span>
                  <span className={styles.historyDecoded}>{line.decoded}</span>
                </li>
              ))}
          </ul>
        )}
      </div>
    </div>
  );
}
