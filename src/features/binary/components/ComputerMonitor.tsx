import type { BitValue } from '../logic/binaryMath';
import type { BinaryMode, DecodeDirection } from '../logic/binaryChallenges';
import type { AttemptStatus } from '../slice/binarySlice';
import styles from './ComputerMonitor.module.css';

interface ComputerMonitorProps {
  bits: readonly BitValue[];
  binaryString: string;
  decimalValue: number;
  decodeDirection?: DecodeDirection;
  equationText: string;
  funFact: string;
  mode: BinaryMode;
  attemptStatus: AttemptStatus;
  isMastered: boolean;
}

export function ComputerMonitor({
  bits,
  binaryString,
  decimalValue,
  decodeDirection = 'binary-to-decimal',
  equationText,
  funFact,
  mode,
  attemptStatus,
  isMastered,
}: ComputerMonitorProps) {
  const hideAnswerInDecode =
    mode === 'decode' &&
    attemptStatus !== 'correct' &&
    decodeDirection === 'binary-to-decimal';
  const hideBinaryInReverseDecode =
    mode === 'decode' &&
    attemptStatus !== 'correct' &&
    decodeDirection === 'decimal-to-binary';
  const isSuccess = attemptStatus === 'correct';

  return (
    <aside className={styles.monitorUnit} aria-label="Animated Computer Output Monitor">
      <div className={`squircle-card ${styles.monitorBezel}`}>
        <div className={styles.monitorTopBar}>
          <span className={styles.brandBadge}>BYTE-OS MONITOR</span>
          <span
            className={`${styles.powerDot} ${isSuccess ? styles.powerSuccess : ''}`}
            aria-hidden="true"
          />
        </div>

        <div
          key={binaryString}
          className={`${styles.screen} ${isSuccess ? styles.screenCelebrate : ''}`}
        >
          <div className={styles.scanBeam} aria-hidden="true" />

          <div className={styles.screenHeader}>
            <span className={styles.channelLabel}>
              {mode === 'decode' ? 'DECODE SIGNAL' : 'LIVE OUTPUT'}
            </span>
            <span className={styles.binaryChip}>{binaryString}</span>
          </div>

          <div className={styles.ledStrip} aria-hidden="true">
            {bits.map((bit, index) => (
              <span
                key={index}
                className={`${styles.miniLed} ${bit === 1 ? styles.miniLedOn : ''}`}
              />
            ))}
          </div>

          <div className={styles.bigReadout} aria-live="polite">
            <span className={styles.readoutCaption}>Decimal Number</span>
            <span className={styles.readoutValue}>
              {hideAnswerInDecode ? '???' : decimalValue}
            </span>
          </div>

          <div className={styles.equationBox}>
            {hideAnswerInDecode
              ? 'Add the GREEN switches to reveal the hidden number!'
              : hideBinaryInReverseDecode
                ? `Convert ${decimalValue} into 8-bit 0s and 1s!`
                : equationText}
          </div>

          <p className={styles.factBox}>
            {hideAnswerInDecode
              ? 'Tip: Add the numbers under each glowing GREEN switch.'
              : hideBinaryInReverseDecode
                ? 'Tip: Subtract the biggest power of 2 (128, 64, 32...) that fits!'
                : funFact}
          </p>
        </div>
      </div>

      {/* Stand sits beneath the monitor bezel so squircle curves frame only the screen */}
      <div className={styles.standNeck} aria-hidden="true" />
      <div className={styles.standBase} aria-hidden="true" />

      {isMastered ? (
        <div className={`squircle-btn ${styles.masteryBadge}`} role="status">
          Binary Mastered! Try Morse Code next!
        </div>
      ) : null}
    </aside>
  );
}
