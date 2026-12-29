import { useBackdropFocus } from '../../../shared';
import { formatMorseSymbols, type MorseToken } from '../logic/morseCode';
import type { MorseMode } from '../logic/morseChallenges';
import type { MorseAttemptStatus } from '../slice/morseSlice';
import styles from './MorseMonitor.module.css';

interface MorseMonitorProps {
  mode: MorseMode;
  tokens: readonly MorseToken[];
  isPlaying: boolean;
  activeCharIndex: number | null;
  activeSignalIndex: number | null;
  activeFlashOn: boolean;
  attemptStatus: MorseAttemptStatus;
  isMastered: boolean;
  onSelectTokenChar: (char: string) => void;
}

/** Primary "Your message" readout displaying current Morse tokens and flasher. */
export function MorseMonitor({
  mode,
  tokens,
  isPlaying,
  activeCharIndex,
  activeSignalIndex,
  activeFlashOn,
  attemptStatus,
  isMastered,
  onSelectTokenChar,
}: MorseMonitorProps) {
  const hideDecodedLetters = mode === 'decode' && attemptStatus !== 'correct';
  const showClickableTokens = mode === 'explore' || attemptStatus === 'correct';
  const focusRef = useBackdropFocus<HTMLDivElement>(
    isPlaying || attemptStatus === 'correct',
    {
      color: attemptStatus === 'correct' ? '#16a34a' : '#eab308',
      strength: isPlaying ? 0.65 : 0.55,
      radius: 170,
      priority: 2,
    },
  );

  return (
    <section className={styles.monitorUnit} aria-label="Your message">
      <div ref={focusRef} className={`squircle-card ${styles.monitorBezel}`}>
        <div className={styles.monitorTopBar}>
          <span className={styles.heading}>Your message</span>
          <div className={styles.lampWrap}>
            <span className={styles.lampLabel}>
              {activeFlashOn ? 'BEEP!' : isPlaying ? 'Playing…' : 'Ready'}
            </span>
            <span
              className={`${styles.signalLamp} ${activeFlashOn ? styles.signalLampLit : ''}`}
              aria-hidden="true"
            />
          </div>
        </div>

        <div className={styles.screen}>
          {tokens.length === 0 ? (
            <div className={styles.emptySignal}>
              Tap Dot or Dash below, or click any letter on the chart!
            </div>
          ) : (
            <div className={styles.tokenStrip} aria-live="polite">
              {tokens.map((token) => {
                if (token.isWordGap) {
                  return (
                    <span
                      key={token.index}
                      className={styles.wordGap}
                      aria-label="word gap"
                    >
                      /
                    </span>
                  );
                }

                const isActiveChar = activeCharIndex === token.index;
                return (
                  <button
                    key={`${token.index}-${token.char}`}
                    type="button"
                    onClick={() => {
                      if (showClickableTokens) {
                        onSelectTokenChar(token.char);
                      }
                    }}
                    className={`${styles.tokenCard} ${
                      isActiveChar ? styles.tokenCardActive : ''
                    }`}
                  >
                    <span className={styles.tokenChar}>
                      {hideDecodedLetters ? '?' : token.char}
                    </span>
                    <span className={styles.tokenSignals}>
                      {token.signals.map((sig, sIdx) => {
                        const lit =
                          isActiveChar && activeSignalIndex === sIdx && activeFlashOn;
                        return (
                          <span
                            key={sIdx}
                            className={`${
                              sig === '.' ? styles.miniDot : styles.miniDash
                            } ${lit ? styles.miniSignalLit : ''}`}
                          />
                        );
                      })}
                    </span>
                    <span className={styles.tokenCode}>
                      {formatMorseSymbols(token.code)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {isMastered ? (
        <div className={`squircle-btn ${styles.masteryBadge}`} role="status">
          Morse Mastered! 6 puzzles solved cleanly!
        </div>
      ) : null}
    </section>
  );
}
