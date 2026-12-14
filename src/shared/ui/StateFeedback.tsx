import type { ReactNode } from 'react';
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
  error: 'Oops! Check Input',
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
