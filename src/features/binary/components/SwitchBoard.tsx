import { useBackdropFocus } from '../../../shared';
import { getBitSlots, type BitValue } from '../logic/binaryMath';
import type {
  BinaryMode,
  ChallengeTier,
  DecodeDirection,
} from '../logic/binaryChallenges';
import type { AttemptStatus } from '../slice/binarySlice';
import styles from './SwitchBoard.module.css';

interface SwitchBoardProps {
  bits: readonly BitValue[];
  binaryString: string;
  decimalValue: number;
  equationText: string;
  mode: BinaryMode;
  tier: ChallengeTier;
  decodeDirection: DecodeDirection;
  attemptStatus: AttemptStatus;
  locked: boolean;
  onToggleBit: (index: number) => void;
}

export function SwitchBoard({
  bits,
  binaryString,
  decimalValue,
  equationText,
  mode,
  tier,
  decodeDirection,
  attemptStatus,
  locked,
  onToggleBit,
}: SwitchBoardProps) {
  const slots = getBitSlots(bits);
  const allOff = bits.every((bit) => bit === 0);
  const isInteractive = mode !== 'decode' && !locked;
  const focusRef = useBackdropFocus<HTMLElement>(
    attemptStatus === 'hint' || attemptStatus === 'correct',
    {
      color: attemptStatus === 'correct' ? '#16a34a' : '#d97706',
      strength: attemptStatus === 'correct' ? 0.68 : 0.55,
      radius: 210,
      priority: 2,
    },
  );

  const hideDecimalInDecode =
    mode === 'decode' &&
    attemptStatus !== 'correct' &&
    decodeDirection === 'binary-to-decimal';
  const hideSwitchesInReverseDecode =
    mode === 'decode' &&
    attemptStatus !== 'correct' &&
    decodeDirection === 'decimal-to-binary';

  return (
    <section
      ref={focusRef}
      className="squircle-shadow-wrap"
      aria-label="Binary Switchboard and Output"
    >
      <div className={`squircle-card ${styles.board}`}>
        {/* Single Big Answer + Sum directly above the switches */}
        <div className={styles.readoutBar} aria-live="polite">
          <div className={styles.bigDecimal}>
            {hideDecimalInDecode ? '???' : decimalValue}
          </div>
          <div className={styles.sumColumn}>
            <div className={styles.sumText}>
              {hideDecimalInDecode
                ? 'Add the green ON switches below'
                : hideSwitchesInReverseDecode
                  ? `Convert ${decimalValue} into 8-bit 0s and 1s`
                  : equationText}
            </div>
            <div className={styles.binaryBadge}>
              {hideSwitchesInReverseDecode ? '????????' : binaryString}
            </div>
          </div>
        </div>

        <div
          className={styles.arrowStrip}
          role="img"
          aria-label="Read and build from right (1) toward left (128)"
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
          <span className={styles.arrowLabel}>Start from the right (1 → 128)</span>
          <span className={styles.arrowDot} aria-hidden="true" />
        </div>

        <div className={styles.grid} role="group" aria-label="8 binary switches">
          {slots.map((slot) => {
            const shownBit: BitValue = hideSwitchesInReverseDecode ? 0 : slot.bit;
            const isOn = shownBit === 1;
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
                    <span className={styles.keyHint}>Key {slot.positionFromRight}</span>
                  )}
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={isOn}
                  aria-label={`Key ${slot.positionFromRight}, value ${slot.placeValue}, currently ${isOn ? 'ON 1' : 'OFF 0'}`}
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
                      <span className={styles.bitDigit}>{shownBit}</span>
                    </span>
                  </span>
                  <span className={styles.stateLabel}>{isOn ? 'ON' : 'OFF'}</span>
                </button>

                <span className={styles.placeValue}>{slot.placeValue}</span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
