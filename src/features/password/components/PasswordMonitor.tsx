import { useBackdropFocus } from '../../../shared';
import type { PasswordMode } from '../logic/passwordChallenges';
import { PASSWORD_COPY } from '../logic/passwordCopy';
import type { PasswordAnalysis, StrengthLevel } from '../logic/passwordStrength';
import styles from './PasswordMonitor.module.css';

interface PasswordMonitorProps {
  mode: PasswordMode;
  analysis: PasswordAnalysis;
  samplePassword?: string;
  isMastered: boolean;
}

const LEVEL_STYLES: Record<
  StrengthLevel,
  { badgeClass: string; fillClass: string; icon: string }
> = {
  'too-easy': {
    badgeClass: styles.levelTooEasy ?? '',
    fillClass: styles.fillTooEasy ?? '',
    icon: '⚠',
  },
  weak: {
    badgeClass: styles.levelWeak ?? '',
    fillClass: styles.fillWeak ?? '',
    icon: '🔓',
  },
  okay: {
    badgeClass: styles.levelOkay ?? '',
    fillClass: styles.fillOkay ?? '',
    icon: '🔒',
  },
  strong: {
    badgeClass: styles.levelStrong ?? '',
    fillClass: styles.fillStrong ?? '',
    icon: '🛡',
  },
  unbreakable: {
    badgeClass: styles.levelUnbreakable ?? '',
    fillClass: styles.fillUnbreakable ?? '',
    icon: '⭐',
  },
};

export function PasswordMonitor({
  mode,
  analysis,
  samplePassword,
  isMastered,
}: PasswordMonitorProps) {
  const levelVisual = LEVEL_STYLES[analysis.level];
  const isStrong = analysis.level === 'strong' || analysis.level === 'unbreakable';
  const focusRef = useBackdropFocus<HTMLDivElement>(
    isStrong || (mode === 'make' && analysis.length > 0),
    {
      color: isStrong ? '#10b981' : '#7c3aed',
      strength: isStrong ? 0.62 : 0.4,
      radius: 190,
      priority: 2,
    },
  );
  const ingredientItems = [
    { id: 'len', label: '12+ chars', met: analysis.ingredients.hasMinLength },
    { id: 'lower', label: 'a-z lower', met: analysis.ingredients.hasLower },
    { id: 'upper', label: 'A-Z upper', met: analysis.ingredients.hasUpper },
    { id: 'num', label: '0-9 number', met: analysis.ingredients.hasNumber },
    { id: 'sym', label: '!@# symbol', met: analysis.ingredients.hasSymbol },
  ];

  return (
    <section className={styles.monitorUnit} aria-label="Password strength monitor">
      <div className="squircle-shadow-wrap">
        <div ref={focusRef} className={`squircle-card ${styles.monitorBezel}`}>
          <div className={styles.topBar}>
            <span className={styles.bezelLabel}>Hacker Crack Clock</span>
            <span className={styles.safetyPill}>{PASSWORD_COPY.safetyNote}</span>
          </div>

          <div className={styles.screen}>
            {mode === 'decode' && samplePassword ? (
              <div className={styles.decodeSampleBox}>
                <span className={styles.decodeLabel}>Sample Password to Inspect</span>
                <span className={styles.decodeSampleText}>{samplePassword}</span>
              </div>
            ) : null}

            <div className={styles.heroRow}>
              <div className={styles.crackTimeWrap}>
                <span className={styles.crackCaption}>
                  Estimated time for a fast computer to guess:
                </span>
                <span className={styles.crackTimeValue} aria-live="polite">
                  {analysis.crackTimeLabel}
                </span>
              </div>

              <div className={styles.badgeGroup}>
                <span className={`${styles.levelBadge} ${levelVisual.badgeClass}`}>
                  {levelVisual.icon} {analysis.levelLabel}
                </span>
                <span className={styles.metaPill}>
                  {analysis.length} chars • {analysis.entropyBits} bits
                </span>
              </div>
            </div>

            <div
              className={styles.meterTrack}
              role="progressbar"
              aria-label="Password strength meter"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={analysis.meterPercent}
              aria-valuetext={`${analysis.levelLabel} — ${analysis.crackTimeLabel}`}
            >
              <div
                className={`${styles.meterFill} ${levelVisual.fillClass}`}
                style={{ width: `${analysis.meterPercent}%` }}
              />
            </div>

            <div
              className={styles.ingredientRow}
              aria-label="Password ingredients checklist"
            >
              {ingredientItems.map((item) => (
                <span
                  key={item.id}
                  className={`${styles.ingredientChip} ${item.met ? styles.ingredientMet : ''}`}
                >
                  {item.met ? '✓' : '○'} {item.label}
                </span>
              ))}
            </div>

            {mode !== 'decode' && analysis.warnings.length > 0 ? (
              <div className={styles.warningList} aria-label="Weak spot alerts">
                {analysis.warnings.map((warning) => (
                  <div key={warning.kind} className={styles.warningChip}>
                    ⚠ {warning.message}
                  </div>
                ))}
              </div>
            ) : mode !== 'decode' && analysis.length >= 12 ? (
              <div className={styles.cleanChip}>
                ✓ No common patterns or keyboard traps detected!
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {isMastered ? (
        <div className={`squircle-card ${styles.masteryBanner}`} role="status">
          <strong>{PASSWORD_COPY.masteryTitle}</strong> {PASSWORD_COPY.masteryMessage}
        </div>
      ) : null}
    </section>
  );
}
