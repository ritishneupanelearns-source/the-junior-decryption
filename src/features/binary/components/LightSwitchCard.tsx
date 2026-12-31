import { getKeyLabelFromRight, getSwitchColor } from '../logic/binaryDotMachine';
import styles from './BinaryDotLab.module.css';

export interface LightSwitchCardProps {
  value: number;
  on: boolean;
  compact: boolean;
  guideTap: boolean;
  disabled?: boolean;
  onToggle: () => void;
  onHoverChange: (val: number | null) => void;
}

/**
 * Tactile Grade 2 glowing lightbulb switch card.
 * Shows the exact dot color, value, ON/OFF word, giant 1/0 bit, and optional "Tap me" pointer.
 */
export function LightSwitchCard({
  value,
  on,
  compact,
  guideTap,
  disabled = false,
  onToggle,
  onHoverChange,
}: LightSwitchCardProps) {
  const color = getSwitchColor(value);
  const keyNum = getKeyLabelFromRight(value);

  return (
    <div className={styles.switchCol}>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={`Key ${keyNum}, value ${value}, ${on ? 'ON (1)' : 'OFF (0)'}`}
        disabled={disabled}
        onClick={onToggle}
        onMouseEnter={() => onHoverChange(value)}
        onMouseLeave={() => onHoverChange(null)}
        onFocus={() => onHoverChange(value)}
        onBlur={() => onHoverChange(null)}
        className={`${styles.switchCard} ${compact ? styles.switchCompact : ''} ${on ? styles.switchOn : ''} ${guideTap ? styles.switchGuide : ''}`}
      >
        <span className={styles.keyPill} aria-hidden="true">
          {keyNum}
        </span>

        {/* Friendly Glowing Lightbulb */}
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className={`${styles.bulbSvg} ${compact ? styles.bulbCompact : ''} ${on ? styles.bulbGlow : ''}`}
        >
          <path
            d="M12 2a7 7 0 00-4 12.7V18h8v-3.3A7 7 0 0012 2z"
            fill={on ? '#FFD23F' : '#FFFFFF'}
            stroke="#192B3A"
            strokeWidth="1.6"
          />
          <path
            d="M9 21h6"
            stroke="#192B3A"
            strokeWidth="2"
            strokeLinecap="round"
          />
          {on ? (
            <path
              d="M12 5.5v2M7.5 8.5l1.3 1.3M16.5 8.5l-1.3 1.3"
              stroke="#B36B00"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          ) : null}
        </svg>

        <span className={styles.valueRow}>
          <span
            aria-hidden="true"
            className={styles.swatchDot}
            style={{ backgroundColor: color }}
          />
          <span className={styles.switchVal}>{value}</span>
        </span>

        <span className={`${styles.wordPill} ${on ? styles.wordPillOn : ''}`}>
          {on ? 'ON' : 'OFF'}
        </span>

        <span className={styles.bitBig}>{on ? '1' : '0'}</span>
      </button>

      <span className={styles.tapSlot}>
        {guideTap ? <span className={styles.tapBadge}>▲ Tap me</span> : null}
      </span>
    </div>
  );
}

