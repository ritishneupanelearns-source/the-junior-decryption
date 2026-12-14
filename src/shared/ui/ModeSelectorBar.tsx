import { useId } from 'react';
import styles from './ModeSelectorBar.module.css';

export interface ModeOption<T extends string> {
  id: T;
  label: string;
  shortHint: string;
  hoverSummary: string;
}

interface ModeSelectorBarProps<T extends string> {
  ariaLabel: string;
  options: readonly ModeOption<T>[];
  activeMode: T;
  onSelect: (mode: T) => void;
}

/**
 * Shared 3-mode selector placed directly above Controls & Challenges.
 * Shows clear action labels on click and an accessible hover/focus tooltip popup.
 */
export function ModeSelectorBar<T extends string>({
  ariaLabel,
  options,
  activeMode,
  onSelect,
}: ModeSelectorBarProps<T>) {
  const baseId = useId();

  return (
    <nav className={styles.bar} aria-label={ariaLabel}>
      {options.map((option) => {
        const isActive = activeMode === option.id;
        const tooltipId = `${baseId}-${option.id}-tip`;

        return (
          <div key={option.id} className={styles.itemWrap}>
            <button
              type="button"
              aria-pressed={isActive}
              aria-describedby={tooltipId}
              onClick={() => onSelect(option.id)}
              className={`squircle-btn ${styles.tab} ${isActive ? styles.tabActive : ''}`}
            >
              <span className={styles.label}>{option.label}</span>
              <span className={styles.shortHint}>{option.shortHint}</span>
            </button>
            <div id={tooltipId} role="tooltip" className={styles.tooltip}>
              {option.hoverSummary}
            </div>
          </div>
        );
      })}
    </nav>
  );
}
