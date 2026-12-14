import { SuperellipseButton } from '../../../shared';
import { formatMorseSymbols, type MorseToken } from '../logic/morseCode';
import type { MorseMode } from '../logic/morseChallenges';
import type { MorseAttemptStatus, MorseFeedLine } from '../slice/morseSlice';
import styles from './MorseMonitor.module.css';

interface MorseMonitorProps {
  mode: MorseMode;
  tokens: readonly MorseToken[];
  isPlaying: boolean;
  activeCharIndex: number | null;
  activeSignalIndex: number | null;
  activeFlashOn: boolean;
  wpm: number;
  muted: boolean;
  feedLines: readonly MorseFeedLine[];
  attemptStatus: MorseAttemptStatus;
  isMastered: boolean;
  onPlay: () => void;
  onStop: () => void;
  onToggleMute: () => void;
  onSetWpm: (wpm: number) => void;
  onClearFeed: () => void;
  onSelectTokenChar: (char: string) => void;
}

const SPEED_OPTIONS: ReadonlyArray<{ wpm: number; label: string }> = [
  { wpm: 8, label: 'Slow' },
  { wpm: 12, label: 'Learner' },
  { wpm: 18, label: 'Fast' },
];

export function MorseMonitor({
  mode,
  tokens,
  isPlaying,
  activeCharIndex,
  activeSignalIndex,
  activeFlashOn,
  wpm,
  muted,
  feedLines,
  attemptStatus,
  isMastered,
  onPlay,
  onStop,
  onToggleMute,
  onSetWpm,
  onClearFeed,
  onSelectTokenChar,
}: MorseMonitorProps) {
  const hideDecodedLetters = mode === 'decode' && attemptStatus !== 'correct';
  const showInsertedChars = mode === 'explore' || attemptStatus === 'correct';

  return (
    <aside className={styles.monitorUnit} aria-label="Morse Telegraph Output Monitor">
      <div className={`squircle-card ${styles.monitorBezel}`}>
        <div className={styles.monitorTopBar}>
          <span className={styles.brandBadge}>MORSE-OS TELEGRAPH</span>
          <div className={styles.lampWrap}>
            <span className={styles.lampLabel}>
              {activeFlashOn ? 'BEEP!' : isPlaying ? 'Sending…' : 'Ready'}
            </span>
            <span
              className={`${styles.signalLamp} ${activeFlashOn ? styles.signalLampLit : ''}`}
              aria-hidden="true"
            />
          </div>
        </div>

        <div className={styles.screen}>
          <div className={styles.screenGrid}>
            <div className={styles.signalCol}>
              <div className={styles.screenHeader}>
                <span className={styles.channelLabel}>
                  {mode === 'decode' ? 'INCOMING TRANSMISSION' : 'INSERTED SIGNAL OUTPUT'}
                </span>
                <span className={styles.speedBadge}>{wpm} WPM</span>
              </div>

              {/* Live character-to-Morse chips */}
              {tokens.length === 0 ? (
                <div className={styles.emptySignal}>
                  Type letters or tap Dot / Dash to see Morse signals light up!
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
                          if (showInsertedChars) {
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

              {/* Audio & Speed Controls */}
              <div className={styles.audioControls}>
                {isPlaying ? (
                  <SuperellipseButton variant="secondary" onClick={onStop}>
                    ■ Stop Beep
                  </SuperellipseButton>
                ) : (
                  <SuperellipseButton variant="primary" onClick={onPlay}>
                    ▶ Play Beep
                  </SuperellipseButton>
                )}

                <button
                  type="button"
                  onClick={onToggleMute}
                  className={styles.muteBtn}
                  aria-pressed={muted}
                >
                  {muted ? 'Sound: OFF' : 'Sound: ON'}
                </button>

                <div
                  className={styles.speedGroup}
                  role="group"
                  aria-label="Playback speed"
                >
                  {SPEED_OPTIONS.map((opt) => (
                    <button
                      key={opt.wpm}
                      type="button"
                      onClick={() => onSetWpm(opt.wpm)}
                      className={`${styles.speedBtn} ${
                        wpm === opt.wpm ? styles.speedBtnActive : ''
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Incoming Telegraph Feed of Lines */}
            <div className={styles.feedBox}>
              <div className={styles.feedHeader}>
                <span className={styles.feedTitle}>LIVE INCOMING FEED</span>
                {feedLines.length > 0 ? (
                  <button
                    type="button"
                    onClick={onClearFeed}
                    className={styles.clearFeedBtn}
                  >
                    Clear Feed
                  </button>
                ) : null}
              </div>

              {feedLines.length === 0 ? (
                <p className={styles.feedEmpty}>
                  No incoming lines yet — send or play a signal!
                </p>
              ) : (
                <ul className={styles.feedList} aria-label="Incoming Morse feed lines">
                  {feedLines
                    .slice()
                    .reverse()
                    .map((line) => (
                      <li key={line.id} className={styles.feedRow}>
                        <span
                          className={`${styles.feedTag} ${styles[`tag_${line.kind}`]}`}
                        >
                          {line.label}
                        </span>
                        <span className={styles.feedMorse}>{line.morse}</span>
                        <span className={styles.feedDecoded}>{line.decoded}</span>
                      </li>
                    ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>

      {isMastered ? (
        <div className={`squircle-btn ${styles.masteryBadge}`} role="status">
          Morse Mastered! 6 transmissions decoded cleanly!
        </div>
      ) : null}
    </aside>
  );
}
