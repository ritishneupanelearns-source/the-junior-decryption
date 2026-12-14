import { SuperellipseButton } from '../../../shared';
import type {
  MakeMission,
  PasswordMode,
  TrapOptionId,
} from '../logic/passwordChallenges';
import { TRAP_CHOICES } from '../logic/passwordChallenges';
import { PASSWORD_PRESETS } from '../logic/passwordCopy';
import type { PasswordAnalysis } from '../logic/passwordStrength';
import type {
  PasswordAttemptStatus,
  PasswordBoostKind,
  PasswordHistoryEntry,
} from '../slice/passwordSlice';
import styles from './PasswordControls.module.css';

interface PasswordControlsProps {
  mode: PasswordMode;
  draft: string;
  showCharacters: boolean;
  activeMakeMission: MakeMission;
  selectedTrapId: TrapOptionId | null;
  attemptStatus: PasswordAttemptStatus;
  feedbackMessage: string | null;
  onDraftChange: (value: string) => void;
  onToggleVisibility: () => void;
  onBoost: (kind: PasswordBoostKind) => void;
  onClearDraft: () => void;
  onSubmitMake: () => void;
  onSelectTrap: (choice: TrapOptionId) => void;
  onRequestHint: () => void;
  onNextChallenge: () => void;
}

interface PasswordMoreToolsProps {
  analysis: PasswordAnalysis;
  history: PasswordHistoryEntry[];
  copiedNote: string | null;
  onApplyPreset: (value: string) => void;
  onCopyPassword: () => void;
  onClearHistory: () => void;
}

export function PasswordControls({
  mode,
  draft,
  showCharacters,
  activeMakeMission,
  selectedTrapId,
  attemptStatus,
  feedbackMessage,
  onDraftChange,
  onToggleVisibility,
  onBoost,
  onClearDraft,
  onSubmitMake,
  onSelectTrap,
  onRequestHint,
  onNextChallenge,
}: PasswordControlsProps) {
  return (
    <section className="squircle-shadow-wrap" aria-label="Password builder controls">
      <div className={`squircle-card ${styles.panel}`}>
        <div className={styles.controlsStack}>
          {mode === 'make' ? (
            <div className={styles.missionBanner}>
              <p className={styles.missionPrompt}>{activeMakeMission.prompt}</p>
              <div className={styles.missionActions}>
                <SuperellipseButton variant="primary" onClick={onSubmitMake}>
                  Check
                </SuperellipseButton>
                <SuperellipseButton variant="secondary" onClick={onRequestHint}>
                  Hint
                </SuperellipseButton>
                <SuperellipseButton variant="secondary" onClick={onNextChallenge}>
                  Next
                </SuperellipseButton>
              </div>
            </div>
          ) : null}

          {mode === 'decode' ? (
            <>
              <div className={styles.missionBanner}>
                <p className={styles.missionPrompt}>
                  Look at the sample password above — what makes it weak or strong?
                </p>
                <div className={styles.missionActions}>
                  <SuperellipseButton variant="secondary" onClick={onRequestHint}>
                    Hint
                  </SuperellipseButton>
                  <SuperellipseButton variant="primary" onClick={onNextChallenge}>
                    Next Sample
                  </SuperellipseButton>
                </div>
              </div>

              <div
                className={styles.trapGrid}
                role="group"
                aria-label="Weakness detective choices"
              >
                {TRAP_CHOICES.map((choice) => {
                  const selected = selectedTrapId === choice.id;
                  return (
                    <button
                      key={choice.id}
                      type="button"
                      className={`squircle-card ${styles.trapButton} ${selected ? styles.trapButtonSelected : ''}`}
                      onClick={() => onSelectTrap(choice.id)}
                    >
                      {choice.label}
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <>
              <div className={styles.inputRow}>
                <input
                  id="pretend-password-input"
                  type={showCharacters ? 'text' : 'password'}
                  aria-label="Pretend password input"
                  className={styles.input}
                  value={draft}
                  onChange={(event) => onDraftChange(event.target.value)}
                  placeholder="Type a pretend password (never a real one)..."
                  autoComplete="off"
                  spellCheck={false}
                />
                <SuperellipseButton
                  variant="secondary"
                  aria-pressed={!showCharacters}
                  onClick={onToggleVisibility}
                >
                  {showCharacters ? 'Hide' : 'Show'}
                </SuperellipseButton>
                <SuperellipseButton variant="secondary" onClick={onClearDraft}>
                  Clear
                </SuperellipseButton>
              </div>

              <div className={styles.boostGrid}>
                <SuperellipseButton
                  variant="secondary"
                  className={styles.boostButton}
                  onClick={() => onBoost('word')}
                >
                  <span className={styles.boostGlyph}>+ Fun Word</span>
                  <span className={styles.boostSub}>Add length</span>
                </SuperellipseButton>
                <SuperellipseButton
                  variant="secondary"
                  className={styles.boostButton}
                  onClick={() => onBoost('upper')}
                >
                  <span className={styles.boostGlyph}>Aa Upper</span>
                  <span className={styles.boostSub}>Capital letter</span>
                </SuperellipseButton>
                <SuperellipseButton
                  variant="secondary"
                  className={styles.boostButton}
                  onClick={() => onBoost('number')}
                >
                  <span className={styles.boostGlyph}>+ Number</span>
                  <span className={styles.boostSub}>Add digits</span>
                </SuperellipseButton>
                <SuperellipseButton
                  variant="secondary"
                  className={styles.boostButton}
                  onClick={() => onBoost('symbol')}
                >
                  <span className={styles.boostGlyph}>+ Symbol</span>
                  <span className={styles.boostSub}>Add !@#</span>
                </SuperellipseButton>
                <SuperellipseButton
                  variant="primary"
                  className={`${styles.boostButton} ${styles.boostPrimary}`}
                  onClick={() => onBoost('passphrase')}
                >
                  <span className={styles.boostGlyph}>Safe Passphrase</span>
                  <span className={styles.boostSub}>3 words + digits + !</span>
                </SuperellipseButton>
              </div>
            </>
          )}

          {feedbackMessage ? (
            <div
              className={`${styles.feedback} ${attemptStatus === 'correct' ? styles.feedbackCorrect : styles.feedbackHint}`}
              role="status"
            >
              {feedbackMessage}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export function PasswordMoreTools({
  analysis,
  history,
  copiedNote,
  onApplyPreset,
  onCopyPassword,
  onClearHistory,
}: PasswordMoreToolsProps) {
  return (
    <div className={styles.moreStack}>
      <div className={styles.toolSection}>
        <span className={styles.sectionLabel}>Compare Famous Traps vs. Passphrases</span>
        <div className={styles.presetsRow}>
          {PASSWORD_PRESETS.map((preset) => (
            <SuperellipseButton
              key={preset.id}
              variant="secondary"
              onClick={() => onApplyPreset(preset.value)}
            >
              {preset.label}
            </SuperellipseButton>
          ))}
        </div>
      </div>

      <div className={styles.mathGrid} aria-label="Password math breakdown">
        <div className={styles.mathCard}>
          <span className={styles.mathTitle}>Character Pool</span>
          <span className={styles.mathValue}>{analysis.poolSize} symbols/letters</span>
        </div>
        <div className={styles.mathCard}>
          <span className={styles.mathTitle}>Estimated Guesses</span>
          <span className={styles.mathValue}>{analysis.combinationSummary}</span>
        </div>
        <div className={styles.mathCard}>
          <span className={styles.mathTitle}>Entropy Bits</span>
          <span className={styles.mathValue}>{analysis.entropyBits} bits</span>
        </div>
      </div>

      <div className={styles.copyRow}>
        <SuperellipseButton variant="secondary" onClick={onCopyPassword}>
          Copy Pretend Password
        </SuperellipseButton>
        {copiedNote ? <span className={styles.copiedNote}>{copiedNote}</span> : null}
      </div>

      <div className={styles.historyBox}>
        <div className={styles.historyHeader}>
          <span className={styles.sectionLabel}>Recent Tests</span>
          <button
            type="button"
            className={styles.clearSmallBtn}
            onClick={onClearHistory}
            disabled={history.length === 0}
          >
            Clear
          </button>
        </div>

        {history.length === 0 ? (
          <p className={styles.historyEmpty}>
            Tap booster buttons or test presets above to compare crack times here.
          </p>
        ) : (
          <ul className={styles.historyList}>
            {history.map((item) => (
              <li key={item.id} className={styles.historyRow}>
                <span className={styles.historyPreview}>
                  {item.preview} ({item.length} chars)
                </span>
                <span className={styles.historyTime}>{item.crackTimeLabel}</span>
                <span className={styles.historyTier}>{item.levelLabel}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
