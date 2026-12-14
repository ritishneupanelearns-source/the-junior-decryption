import { useEffect, useId, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { APP_COPY } from '../text/appCopy';
import { ModeSelectorBar, type ModeOption } from './ModeSelectorBar';
import { MascotGuide, type MascotMood } from './MascotGuide';
import styles from './LessonLayout.module.css';

interface LessonLayoutProps<TMode extends string> {
  title: string;
  modeAriaLabel: string;
  modeOptions: readonly ModeOption<TMode>[];
  activeMode: TMode;
  onSelectMode: (mode: TMode) => void;
  instructionLine: string;
  mainActivity: ReactNode;
  controls: ReactNode;
  moreLabel?: string;
  moreContent?: ReactNode;
  helpTitle: string;
  helpMessage: string;
  helpMood?: MascotMood;
  howTitle: string;
  howSteps: readonly string[];
  funFact: string;
  factNumber: number;
  totalFacts: number;
  onNextFact: () => void;
}

/**
 * Shared 5-part learning screen used across Binary and Morse pages:
 * Header (?, back, title) -> Mode Tabs -> One-line instruction ->
 * Main activity + Controls -> Collapsed "More" panel.
 */
export function LessonLayout<TMode extends string>({
  title,
  modeAriaLabel,
  modeOptions,
  activeMode,
  onSelectMode,
  instructionLine,
  mainActivity,
  controls,
  moreLabel = 'More tools & history',
  moreContent,
  helpTitle,
  helpMessage,
  helpMood = 'happy',
  howTitle,
  howSteps,
  funFact,
  factNumber,
  totalFacts,
  onNextFact,
}: LessonLayoutProps<TMode>) {
  const [helpOpen, setHelpOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const morePanelId = useId();
  const helpDialogTitleId = useId();

  useEffect(() => {
    if (!helpOpen) {
      return;
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setHelpOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [helpOpen]);

  return (
    <main className={styles.page}>
      {/* 1. Header: Back, Title, Help ? */}
      <header className={styles.header}>
        <Link to="/" className={`squircle-btn ${styles.backLink}`}>
          ← {APP_COPY.backHomeLabel}
        </Link>

        <h1 className={styles.title}>{title}</h1>

        <button
          type="button"
          aria-label="Help and fun facts"
          aria-expanded={helpOpen}
          onClick={() => setHelpOpen(true)}
          className={`squircle-btn ${styles.helpButton}`}
        >
          ?
        </button>
      </header>

      {/* 2. Mode Tabs */}
      <ModeSelectorBar
        ariaLabel={modeAriaLabel}
        options={modeOptions}
        activeMode={activeMode}
        onSelect={onSelectMode}
      />

      {/* 3. One short plain-English instruction line */}
      <p className={styles.instructionLine} role="status" aria-live="polite">
        {instructionLine}
      </p>

      {/* 4. Main Activity + Controls */}
      <div className={styles.activityArea}>{mainActivity}</div>

      <div className={styles.controlsArea}>{controls}</div>

      {/* 5. Collapsed "More" section */}
      {moreContent ? (
        <section className={styles.moreSection} aria-label="More tools">
          <button
            type="button"
            aria-expanded={moreOpen}
            aria-controls={morePanelId}
            onClick={() => setMoreOpen((prev) => !prev)}
            className={`squircle-btn ${styles.moreToggle}`}
          >
            <span>More — {moreLabel}</span>
            <span className={styles.moreChevron} aria-hidden="true">
              {moreOpen ? '▲' : '▼'}
            </span>
          </button>

          {moreOpen ? (
            <div id={morePanelId} className={`squircle-card ${styles.moreBody}`}>
              {moreContent}
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Help Modal / Drawer with Byte, How-to Steps, and Fun Facts */}
      {helpOpen ? (
        <div
          className={styles.helpBackdrop}
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setHelpOpen(false);
            }
          }}
        >
          <div
            className={`squircle-card ${styles.helpDialog}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby={helpDialogTitleId}
          >
            <div className={styles.helpDialogTop}>
              <h2 id={helpDialogTitleId} className={styles.helpDialogTitle}>
                {title} — Guide &amp; Fun Facts
              </h2>
              <button
                type="button"
                aria-label="Close help"
                onClick={() => setHelpOpen(false)}
                className={`squircle-btn ${styles.closeButton}`}
              >
                Close ✕
              </button>
            </div>

            <MascotGuide title={helpTitle} message={helpMessage} mood={helpMood} />

            <div className={styles.helpStepsCard}>
              <h3 className={styles.helpStepsHeading}>{howTitle}</h3>
              <ol className={styles.helpStepsList}>
                {howSteps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>

            <div className={styles.helpFactCard} role="note">
              <div className={styles.helpFactTop}>
                <span className={styles.helpFactBadge}>
                  Fun Fact {factNumber}/{totalFacts}
                </span>
                <button
                  type="button"
                  onClick={onNextFact}
                  className={`squircle-btn ${styles.nextFactButton}`}
                >
                  Next Fact ↻
                </button>
              </div>
              <p className={styles.helpFactText}>{funFact}</p>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
