import { getBitSlots, type BitValue } from '../logic/binaryMath';
import type { BinaryMode, ChallengeTier } from '../logic/binaryChallenges';
import styles from './SwitchBoard.module.css';

interface SwitchBoardProps {
  bits: readonly BitValue[];
  mode: BinaryMode;
  tier: ChallengeTier;
  locked: boolean;
  onToggleBit: (index: number) => void;
}

export function SwitchBoard({ bits, mode, tier, locked, onToggleBit }: SwitchBoardProps) {
  const slots = getBitSlots(bits);
  const allOff = bits.every((bit) => bit === 0);
  const isInteractive = mode !== 'decode' && !locked;

  return (
    <section className="squircle-shadow-wrap" aria-label="8-Bit Binary Switchboard">
      <div className={`squircle-card ${styles.board}`}>
        <div
          className={styles.arrowStrip}
          role="img"
          aria-label="Direction arrow pointing from 1 toward 128"
        >
          <svg viewBox="0 0 24 24" className={styles.arrowHead} aria-hidden="true">
            <polyline
              points="16,4 6,12 16,20"
              fill="none"
              stroke="currentColor"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className={styles.arrowLine} aria-hidden="true" />
          <span className={styles.arrowDot} aria-hidden="true" />
        </div>

        <div className={styles.grid} role="group" aria-label="8 binary switches">
          {slots.map((slot) => {
            const isOn = slot.bit === 1;
            const isStarterDimmed =
              mode !== 'explore' && tier === 'starter-4bit' && slot.index < 4;

            return (
              <div
                key={slot.placeValue}
                className={`${styles.slot} ${isStarterDimmed ? styles.dimmed : ''}`}
              >
                <div className={styles.slotTop}>
                  {slot.isRightmost && allOff && isInteractive ? (
                    <span className={styles.startBadge}>Start!</span>
                  ) : (
                    <span className={styles.keyHint}>Key {slot.index + 1}</span>
                  )}
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={isOn}
                  aria-label={`Switch ${slot.index + 1}, value ${slot.placeValue}, currently ${isOn ? 'ON 1' : 'OFF 0'}`}
                  disabled={!isInteractive}
                  onClick={() => onToggleBit(slot.index)}
                  className={`squircle-switch ${styles.switchButton} ${
                    isOn ? styles.switchOn : styles.switchOff
                  }`}
                >
                  <span
                    className={`${styles.led} ${isOn ? styles.ledOn : styles.ledOff}`}
                    aria-hidden="true"
                  />
                  <span className={styles.toggleTrack} aria-hidden="true">
                    <span className={styles.toggleThumb}>
                      <span className={styles.bitDigit}>{slot.bit}</span>
                    </span>
                  </span>
                  <span className={styles.stateLabel}>{isOn ? 'ON' : 'OFF'}</span>
                </button>

                <div className={styles.placeBadge}>
                  <span className={styles.placeValue}>{slot.placeValue}</span>
                  <span className={styles.placeCaption}>
                    {slot.isRightmost ? '1s' : `${slot.placeValue}s`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
