import type { ReactNode } from 'react';
import styles from './MascotGuide.module.css';

export type MascotMood = 'happy' | 'curious' | 'celebrate' | 'hint';

interface MascotGuideProps {
  title: string;
  message: string;
  mood?: MascotMood;
  actions?: ReactNode;
}

export function MascotGuide({
  title,
  message,
  mood = 'happy',
  actions,
}: MascotGuideProps) {
  return (
    <section className={`squircle-shadow-wrap`} aria-label="Byte the Guide">
      <div className={`squircle-card ${styles.container}`}>
        <div className={styles.avatarWrap} aria-hidden="true">
          <svg
            viewBox="0 0 96 96"
            className={`${styles.avatar} ${styles[mood]}`}
            role="img"
          >
            <circle cx="48" cy="50" r="36" fill="#6b35c4" />
            <circle cx="48" cy="54" r="28" fill="#8347e5" />
            {/* Antenna */}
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
            {/* Visor */}
            <rect x="24" y="34" width="48" height="26" rx="13" fill="#21103d" />
            {/* Eyes */}
            <circle cx="38" cy="47" r="5" fill="#22d3ee" />
            <circle cx="58" cy="47" r="5" fill="#22d3ee" />
            <circle cx="39.5" cy="45.5" r="1.8" fill="#ffffff" />
            <circle cx="59.5" cy="45.5" r="1.8" fill="#ffffff" />
            {/* Smile */}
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
        <div className={styles.bubble}>
          <div className={styles.badge}>Byte • Your AI Coach</div>
          <h2 className={styles.title}>{title}</h2>
          <p className={styles.message}>{message}</p>
          {actions ? <div className={styles.actions}>{actions}</div> : null}
        </div>
      </div>
    </section>
  );
}
