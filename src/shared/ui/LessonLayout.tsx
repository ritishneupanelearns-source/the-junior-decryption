import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { type BrainyAssetKey } from '../assets/brainyAssets';
import { APP_COPY } from '../text/appCopy';
import { BrainyArt } from './BrainyArt';
import { FlowingAuraBackdrop, type AuraTheme } from './FlowingAuraBackdrop';
import { MascotGuide, type MascotMood } from './MascotGuide';
import { ModeSelectorBar, type ModeOption } from './ModeSelectorBar';
import styles from './LessonLayout.module.css';

interface LessonLayoutProps<TMode extends string> {
  title: string;
  eyebrow?: string;
  modeAriaLabel: string;
  modeOptions: readonly ModeOption<TMode>[];
  activeMode: TMode;
  onSelectMode: (mode: TMode) => void;
  instructionLine: string;
  instructionAsset?: BrainyAssetKey;
  themeBackdrop?: BrainyAssetKey;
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
 * Shared light-and-open Brainy learning shell:
 * Top bar (All Topics, Title, Help ?) -> Mode Tabs -> One-line instruction ->
 * Main activity + Controls -> Collapsed "More" panel.
 */
const BACKDROP_BASE_COLOR: Partial<Record<BrainyAssetKey, string>> = {
  bgCreamWave: '#fef8ea',
  bgCreamCoral: '#fef8ea',
  bgSandWave: '#fdebbd',
  bgStoneMint: '#f0ebe8',
};

const BACKDROP_AURA_THEME: Partial<Record<BrainyAssetKey, AuraTheme>> = {
  bgCreamWave: 'cream-coral',
  bgCreamCoral: 'cream-coral',
  bgSandWave: 'sand-sky',
  bgStoneMint: 'mint-meadow',
};

export function LessonLayout<TMode extends string>({
  title,
  eyebrow,
  modeAriaLabel,
  modeOptions,
  activeMode,
  onSelectMode,
  instructionLine,
  instructionAsset,
  themeBackdrop = 'bgCreamWave',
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
  const helpTriggerRef = useRef<HTMLButtonElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const morePanelId = useId();
  const helpDialogTitleId = useId();

  useEffect(() => {
    if (!helpOpen) {
      return;
    }
    const triggerEl = helpTriggerRef.current;
    closeButtonRef.current?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setHelpOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      triggerEl?.focus();
    };
  }, [helpOpen]);

  const bgColor = BACKDROP_BASE_COLOR[themeBackdrop] ?? '#fef8ea';
  const auraTheme = BACKDROP_AURA_THEME[themeBackdrop] ?? 'sand-sky';

  return (
    <div className={styles.backdropWrap} style={{ backgroundColor: bgColor }}>
      <FlowingAuraBackdrop theme={auraTheme} />
      <main className={styles.page}>
        {/* 1. Top Bar: Back, Brand/Title, Help ? */}
        <header className={styles.header}>
          <Link to="/" className={styles.backLink}>
            <span aria-hidden="true">←</span>
            <span>{APP_COPY.backHomeLabel}</span>
          </Link>

          <div className={styles.titleBlock}>
            {eyebrow ? <span className={styles.eyebrow}>{eyebrow}</span> : null}
            <h1 className={styles.title}>{title}</h1>
          </div>

          <button
            ref={helpTriggerRef}
            type="button"
            aria-label="Help and fun facts"
            aria-expanded={helpOpen}
            onClick={() => setHelpOpen(true)}
            className={styles.helpButton}
          >
            <span className={styles.helpText}>Help</span>
            <span className={styles.helpCircle} aria-hidden="true">
              ?
            </span>
          </button>
        </header>

        {/* 2. Mode Tabs */}
        <ModeSelectorBar
          ariaLabel={modeAriaLabel}
          options={modeOptions}
          activeMode={activeMode}
          onSelect={onSelectMode}
        />

        {/* 3. Concise instruction strip with optional purposeful character cue */}
        <div className={styles.instructionBar} role="status" aria-live="polite">
          {instructionAsset ? (
            <BrainyArt
              asset={instructionAsset}
              decorative
              className={styles.instructionArt}
            />
          ) : null}
          <p className={styles.instructionLine}>{instructionLine}</p>
        </div>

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
              className={styles.moreToggle}
            >
              <span className={styles.moreLabelWrap}>
                <BrainyArt asset="propGears" decorative className={styles.moreGearIcon} />
                <span>More — {moreLabel}</span>
              </span>
              <span className={styles.moreChevron} aria-hidden="true">
                {moreOpen ? 'Hide ▲' : 'Show ▼'}
              </span>
            </button>

            {moreOpen ? (
              <div id={morePanelId} className={`squircle-card ${styles.moreBody}`}>
                {moreContent}
              </div>
            ) : null}
          </section>
        ) : null}

        {/* Help Modal with real Brainy artwork, How-to steps, and Fun Facts */}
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
                  ref={closeButtonRef}
                  type="button"
                  aria-label="Close help"
                  onClick={() => setHelpOpen(false)}
                  className={styles.closeButton}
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
                    <BrainyArt
                      asset="propStar"
                      decorative
                      className={styles.factStarIcon}
                    />
                    Fun Fact {factNumber}/{totalFacts}
                  </span>
                  <button
                    type="button"
                    onClick={onNextFact}
                    className={styles.nextFactButton}
                  >
                    Next fact ↻
                  </button>
                </div>
                <p className={styles.helpFactText}>{funFact}</p>
              </div>
            </div>
          </div>
        ) : null}
      </main>
    </div>
  );
}
