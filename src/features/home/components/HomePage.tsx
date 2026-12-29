import { useState, useEffect, useId, useRef } from 'react';
import { Link } from 'react-router-dom';
import { getEnabledModules, type LearningModuleMeta } from '../../../app/moduleRegistry';
import {
  APP_COPY,
  BRAINY_ASSETS,
  BrainyArt,
  MascotGuide,
  StateFeedback,
  type BrainyAssetKey,
} from '../../../shared';
import styles from './HomePage.module.css';

interface ModuleVisual {
  art: BrainyAssetKey;
  stageClass: string;
  preview: string;
  cta: string;
  levelTag: string;
}

const MODULE_VISUALS: Partial<Record<LearningModuleMeta['id'], ModuleVisual>> = {
  binary: {
    art: 'propSwitch',
    stageClass: styles.stageSky ?? '',
    preview: '00101010  →  42',
    cta: 'Start Binary →',
    levelTag: 'Start here',
  },
  morse: {
    art: 'brainyPinkMic',
    stageClass: styles.stageSand ?? '',
    preview: '• • •   — — —   • • •',
    cta: 'Send Morse →',
    levelTag: 'Sound & light',
  },
  passwordLabs: {
    art: 'brainySafety',
    stageClass: styles.stageMint ?? '',
    preview: 'otter-42-sky!  →  Strong',
    cta: 'Test Passwords →',
    levelTag: 'Online safety',
  },
  paintStudio: {
    art: 'propPaintCup',
    stageClass: styles.stageLavender ?? '',
    preview: 'Draw  →  Animate  →  Video',
    cta: 'Open Studio →',
    levelTag: 'Creative lab',
  },
  pomodoroTimer: {
    art: 'propBell',
    stageClass: styles.stageCoral ?? '',
    preview: '25:00 Focus  →  05:00 Break',
    cta: 'Start Timer →',
    levelTag: 'Calm focus',
  },
};

const QUICK_TIPS = [
  'Pick any card below — every topic starts in Explore mode so you can play freely.',
  'Press the Help ? button inside any activity to see step-by-step instructions and fun facts.',
  'Everything works with mouse, touch, or keyboard — no accounts, no scores to lose.',
] as const;

export function HomePage() {
  const modules = getEnabledModules();
  const [helpOpen, setHelpOpen] = useState(false);
  const helpBtnRef = useRef<HTMLButtonElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const dialogTitleId = useId();

  useEffect(() => {
    if (!helpOpen) {
      return;
    }
    const trigger = helpBtnRef.current;
    closeBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setHelpOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      trigger?.focus();
    };
  }, [helpOpen]);

  return (
    <div
      className={styles.canvas}
      style={{ backgroundImage: `url("${BRAINY_ASSETS.bgCreamWave.src}")` }}
    >
      {/* Top Bar */}
      <header className={`brainy-container ${styles.topBar}`}>
        <Link to="/" className={styles.brand}>
          <span className={styles.brandMark} aria-hidden="true">
            B
          </span>
          <span className={styles.brandName}>{APP_COPY.brandTitle}</span>
        </Link>

        <button
          ref={helpBtnRef}
          type="button"
          className={styles.helpBtn}
          aria-expanded={helpOpen}
          onClick={() => setHelpOpen(true)}
        >
          <span className={styles.helpLabel}>Help</span>
          <span className={styles.helpDot} aria-hidden="true">
            ?
          </span>
        </button>
      </header>

      <main className={`brainy-container ${styles.main}`}>
        {/* Welcome Hero (6 / 6 desktop split inspired by Guide p.13) */}
        <section className={`brainy-grid ${styles.hero}`} aria-label="Welcome">
          <div className={styles.heroCopy}>
            <span className={styles.eyebrow}>{APP_COPY.homeEyebrow}</span>
            <h1 className={styles.headline}>
              Ready to learn{' '}
              <span className={styles.headlineAccent}>
                with Brainy?
                <svg
                  className={styles.underlineSvg}
                  viewBox="0 0 220 14"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M3 10C62 3 158 2 217 9"
                    stroke="#f4b73f"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>
            <p className={styles.subtitle}>{APP_COPY.homeMascotMessage}</p>

            <div className={styles.ctaRow}>
              <a href="#topics" className={styles.primaryCta}>
                {APP_COPY.homeStartCta}
              </a>
              <Link to="/binary" className={styles.secondaryCta}>
                Jump to Binary
              </Link>
            </div>

            <p className={styles.metaLine}>{APP_COPY.homeMetaLine}</p>
          </div>

          <div className={styles.heroVisual}>
            <div className={styles.heroHalo} aria-hidden="true" />
            <BrainyArt
              asset="propSparkles"
              decorative
              className={styles.sparkleTopLeft}
            />
            <BrainyArt asset="propStar" decorative className={styles.starBottomRight} />
            <BrainyArt asset="brainyWave" priority className={styles.heroCharacter} />
          </div>
        </section>

        {/* Learning Library (3-col desktop, 2-col tablet, 1-col phone) */}
        <section
          id="topics"
          className={styles.librarySection}
          aria-labelledby="topics-heading"
        >
          <div className={styles.sectionHeader}>
            <div className={styles.sectionHeadingGroup}>
              <BrainyArt asset="propBooks" decorative className={styles.sectionIcon} />
              <div>
                <h2 id="topics-heading" className={styles.sectionTitle}>
                  Pick a playground
                </h2>
                <p className={styles.sectionSub}>
                  Hands-on labs built for curious minds—start anywhere!
                </p>
              </div>
            </div>
            <span className={styles.countPill}>{modules.length} unlocked</span>
          </div>

          {modules.length === 0 ? (
            <StateFeedback
              kind="empty"
              title={APP_COPY.emptyModulesTitle}
              description={APP_COPY.emptyModulesDescription}
            />
          ) : (
            <div className={`brainy-grid ${styles.tileGrid}`}>
              {modules.map((mod) => {
                const visual = MODULE_VISUALS[mod.id];
                const artKey = visual?.art ?? 'brainyThumbsUp';

                return (
                  <Link
                    key={mod.id}
                    to={mod.route}
                    aria-label={`${mod.title} — ${mod.tagline}`}
                    className={styles.tileLink}
                  >
                    <article className={`squircle-card ${styles.tileCard}`}>
                      <div
                        className={`${styles.artStage} ${visual?.stageClass ?? styles.stageSky}`}
                      >
                        <span className={styles.levelBadge}>
                          {visual?.levelTag ?? mod.badgeText}
                        </span>
                        <BrainyArt asset={artKey} decorative className={styles.tileArt} />
                      </div>

                      <div className={styles.tileBody}>
                        <h3 className={styles.tileTitle}>{mod.title}</h3>
                        <p className={styles.tileTagline}>{mod.tagline}</p>

                        {visual?.preview ? (
                          <div className={styles.previewChip}>{visual.preview}</div>
                        ) : null}

                        <div className={styles.cardFooter}>
                          <span className={styles.tileWhy}>{mod.badgeText}</span>
                          <span className={styles.startCta}>
                            {visual?.cta ?? 'Open →'}
                          </span>
                        </div>
                      </div>
                    </article>
                  </Link>
                );
              })}

              {/* Friendly upcoming-labs card (non-link so hidden modules stay gated) */}
              <div
                className={styles.comingSoonCard}
                aria-label="More adventures coming soon"
              >
                <div className={styles.comingSoonArtWrap}>
                  <BrainyArt
                    asset="brainyPinkIdea"
                    decorative
                    className={styles.comingSoonArt}
                  />
                </div>
                <span className={styles.comingSoonBadge}>Coming soon</span>
                <h3 className={styles.comingSoonTitle}>Next adventures</h3>
                <p className={styles.comingSoonText}>
                  More hands-on labs are being crafted right now by Brainy’s workshop
                  team. Check back soon for new challenges!
                </p>
              </div>
            </div>
          )}
        </section>

        {/* How it works strip (3 quick calm cards) */}
        <div className={styles.howStrip} aria-label="How Brainy learning works">
          <div className={styles.howCard}>
            <BrainyArt
              asset="brainyPoint"
              decorative
              priority
              className={styles.howArt}
            />
            <div>
              <h3 className={styles.howTitle}>1. Explore freely</h3>
              <p className={styles.howText}>
                Flip switches, tap beeps, and test ideas right away with no pressure.
              </p>
            </div>
          </div>

          <div className={styles.howCard}>
            <BrainyArt
              asset="studentThink"
              decorative
              priority
              className={styles.howArt}
            />
            <div>
              <h3 className={styles.howTitle}>2. Hints when you want</h3>
              <p className={styles.howText}>
                Stuck on a puzzle? Ask for a friendly nudge instead of guessing blind.
              </p>
            </div>
          </div>

          <div className={styles.howCard}>
            <BrainyArt asset="propTrophy" decorative priority className={styles.howArt} />
            <div>
              <h3 className={styles.howTitle}>3. Celebrate progress</h3>
              <p className={styles.howText}>
                Master each lab at your own speed and jump smoothly to the next topic.
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Soft meadow horizon footer */}
      <footer className={styles.footer}>
        <div className={styles.horizonWrap} aria-hidden="true">
          <BrainyArt asset="propHorizon" decorative className={styles.horizonImg} />
        </div>
        <div className={styles.footerBar}>
          <p className={styles.footerText}>
            {APP_COPY.brandTitle} • Friendly computing labs powered by Brainy
          </p>
        </div>
      </footer>

      {/* Quick Welcome Help Modal */}
      {helpOpen ? (
        <div
          className={styles.modalBackdrop}
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setHelpOpen(false);
            }
          }}
        >
          <div
            className={`squircle-card ${styles.modalCard}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby={dialogTitleId}
          >
            <div className={styles.modalTop}>
              <h2 id={dialogTitleId} className={styles.modalTitle}>
                How to explore {APP_COPY.brandTitle}
              </h2>
              <button
                ref={closeBtnRef}
                type="button"
                aria-label="Close help"
                className={styles.modalClose}
                onClick={() => setHelpOpen(false)}
              >
                Close ✕
              </button>
            </div>

            <MascotGuide
              title="Welcome, Junior Decrypter!"
              message="Every playground is safe to poke around in. Click any card on this page to start learning!"
              mood="happy"
            />

            <ol className={styles.tipList}>
              {QUICK_TIPS.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ol>
          </div>
        </div>
      ) : null}
    </div>
  );
}
