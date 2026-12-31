import { BRAINY_MOOD_META, type BrainyMood } from '../logic/brainyMascot';
import type { BrainyPaintTool } from '../logic/brainyPaintLogic';
import { Brainy3dCanvas } from './Brainy3dCanvas';
import styles from './BrainyPaintMascot.module.css';

export interface BrainyPaintMascotProps {
  mood: BrainyMood;
  message: string;
  activeTool: BrainyPaintTool;
  activeColor: string;
  onTap: () => void;
}

/**
 * Animated low-poly 3D Brainy studio companion that reacts warmly to a Grade 2 artist
 * while drawing, picking tools, spraying, stamping stars, saving, or being tapped.
 */
export function BrainyPaintMascot({
  mood,
  message,
  activeTool,
  activeColor,
  onTap,
}: BrainyPaintMascotProps) {
  const meta = BRAINY_MOOD_META[mood];
  const showSparkles = mood === 'cheer' || mood === 'giggle' || mood === 'wave';
  const showNotes = mood === 'draw';

  return (
    <div className={styles.wrap}>
      <div className={styles.bubble} role="status" aria-live="polite">
        <span className={styles.bubbleText}>{message}</span>
        <span className={styles.bubbleTail} aria-hidden="true" />
      </div>

      <button
        type="button"
        onClick={onTap}
        aria-label={`${meta.ariaLabel}. Tap for a cheerful high five!`}
        title="Tap Brainy!"
        className={`${styles.stage} ${mood === 'cheer' || mood === 'giggle' ? styles.stageGlow : ''}`}
      >
        {showSparkles ? (
          <span className={styles.fxLayer} aria-hidden="true">
            <span className={`${styles.spark} ${styles.sparkOne}`}>✦</span>
            <span className={`${styles.spark} ${styles.sparkTwo}`}>★</span>
            <span className={`${styles.spark} ${styles.sparkThree}`}>♥</span>
          </span>
        ) : null}
        {showNotes ? (
          <span className={styles.fxLayer} aria-hidden="true">
            <span className={`${styles.note} ${styles.noteOne}`}>♪</span>
            <span className={`${styles.note} ${styles.noteTwo}`}>✦</span>
          </span>
        ) : null}

        <Brainy3dCanvas
          mood={mood}
          activeTool={activeTool}
          activeColor={activeColor}
          className={styles.modelCanvas}
        />
      </button>
    </div>
  );
}
