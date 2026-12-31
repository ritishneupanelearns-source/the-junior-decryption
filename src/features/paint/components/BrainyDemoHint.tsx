import { BrainyArt } from '../../../shared';
import type { DemoActionId } from '../logic/simplePaintLogic';
import styles from './BrainyDemoHint.module.css';

interface BrainyDemoHintProps {
  action: DemoActionId;
  text: string;
  onDismiss: () => void;
}

/**
 * Lightweight, one-time demonstration card.
 * Brainy shows a short motion clue for each action once, then steps out of the way.
 */
export function BrainyDemoHint({ action, text, onDismiss }: BrainyDemoHintProps) {
  return (
    <div className={styles.card} role="status" aria-live="polite">
      <BrainyArt asset="brainyPoint" decorative className={styles.mascot} />
      <div className={styles.body}>
        <div className={styles.demoStrip} aria-hidden="true">
          <span className={`${styles.demoDot} ${styles[`demo_${action}`]}`} />
          <span className={styles.demoTrack} />
        </div>
        <p className={styles.text}>{text}</p>
      </div>
      <button type="button" onClick={onDismiss} className={styles.gotItBtn}>
        Got it
      </button>
    </div>
  );
}
