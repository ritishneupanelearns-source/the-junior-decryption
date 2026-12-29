import type { ReactNode } from 'react';
import type { BrainyAssetKey } from '../assets/brainyAssets';
import { BrainyArt } from './BrainyArt';
import { SuperellipseButton } from './SuperellipseButton';
import styles from './StateFeedback.module.css';

interface StateFeedbackProps {
  kind: 'loading' | 'empty' | 'error';
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  extra?: ReactNode;
}

const BADGE_LABEL: Record<StateFeedbackProps['kind'], string> = {
  loading: 'Loading...',
  empty: 'Nothing Here Yet',
  error: 'Let’s Check That',
};

const STATE_ART: Record<StateFeedbackProps['kind'], BrainyAssetKey> = {
  loading: 'brainyPoint',
  empty: 'studentThink',
  error: 'brainyPoint',
};

export function StateFeedback({
  kind,
  title,
  description,
  actionLabel,
  onAction,
  extra,
}: StateFeedbackProps) {
  return (
    <div
      className={`squircle-card ${styles.box} ${styles[kind]}`}
      role={kind === 'error' ? 'alert' : 'status'}
      aria-live="polite"
    >
      <BrainyArt asset={STATE_ART[kind]} decorative className={styles.art} />
      <span className={styles.pill}>{BADGE_LABEL[kind]}</span>
      <h3 className={styles.title}>{title}</h3>
      <p className={styles.description}>{description}</p>
      {extra}
      {actionLabel && onAction ? (
        <div className={styles.action}>
          <SuperellipseButton variant="secondary" onClick={onAction}>
            {actionLabel}
          </SuperellipseButton>
        </div>
      ) : null}
    </div>
  );
}
