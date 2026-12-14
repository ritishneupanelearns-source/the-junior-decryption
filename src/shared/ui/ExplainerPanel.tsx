import type { ReactNode } from 'react';
import type { MascotMood } from './MascotGuide';
import styles from './ExplainerPanel.module.css';

interface ExplainerPanelProps {
  title: string;
  subtitle: string;
  mood?: MascotMood;
  howTitle: string;
  howSteps: readonly string[];
  funFact: string;
  factNumber: number;
  totalFacts: number;
  onNextFact: () => void;
  actions?: ReactNode;
}

export function ExplainerPanel({
  title,
  subtitle,
  mood = 'happy',
  howTitle,
  howSteps,
  funFact,
  factNumber,
  totalFacts,
  onNextFact,
  actions,
}: ExplainerPanelProps) {
  return (
    <section className="squircle-shadow-wrap" aria-label="Topic Guide and Fun Facts">
      <div className={`squircle-card ${styles.panel}`}>
        <div className={styles.topRow}>
          <div className={styles.avatarWrap} aria-hidden="true">
            <svg
              viewBox="0 0 96 96"
              className={`${styles.avatar} ${styles[mood]}`}
              role="img"
            >
              <circle cx="48" cy="50" r="36" fill="#6b35c4" />
              <circle cx="48" cy="54" r="28" fill="#8347e5" />
              <line
                x1="48"
                y1="14"
                x2="48"
                y2="6"
                stroke="#4f2791"
                strokeWidth="4"
                strokeLinecap="round"
              />
              <circle
                cx="48"
                cy="6"
                r="5"
                fill={mood === 'celebrate' ? '#22c55e' : '#f59e0b'}
              />
              <rect x="24" y="34" width="48" height="26" rx="13" fill="#21103d" />
              <circle cx="38" cy="47" r="5" fill="#22d3ee" />
              <circle cx="58" cy="47" r="5" fill="#22d3ee" />
              <circle cx="39.5" cy="45.5" r="1.8" fill="#ffffff" />
              <circle cx="59.5" cy="45.5" r="1.8" fill="#ffffff" />
              {mood === 'curious' || mood === 'hint' ? (
                <circle cx="48" cy="69" r="3.5" fill="#dfd0fe" />
              ) : (
                <path
                  d="M39 67 Q48 75 57 67"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
              )}
            </svg>
          </div>

          <div className={styles.introCol}>
            <div className={styles.badge}>Byte’s Explainer Guide</div>
            <h2 className={styles.title}>{title}</h2>
            <p className={styles.subtitle}>{subtitle}</p>
            {actions ? <div className={styles.actions}>{actions}</div> : null}
          </div>

          <div className={styles.howCol}>
            <h3 className={styles.howHeading}>{howTitle}</h3>
            <ol className={styles.howList}>
              {howSteps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>
        </div>

        <div className={styles.factStrip} role="note" aria-label="Fun Fact">
          <div className={styles.factLeft}>
            <span className={styles.factTag}>
              Fun Fact {factNumber}/{totalFacts}
            </span>
            <span className={styles.factText}>{funFact}</span>
          </div>
          <button type="button" onClick={onNextFact} className={styles.factBtn}>
            Next Fact ↻
          </button>
        </div>
      </div>
    </section>
  );
}
