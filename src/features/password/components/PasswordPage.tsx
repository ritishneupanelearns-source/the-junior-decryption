import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Circle, Star, Trash2, Volume2, VolumeX } from 'lucide-react';
import {
  APP_COPY,
  BrainyArt,
  FlowingAuraBackdrop,
  ReadAloudButton,
  useBackdropDisabled,
} from '../../../shared';
import { playMonsterSound } from '../logic/monsterAudio';
import {
  evaluateMonsterPassword,
  MONSTER_MAX_TILES,
  MONSTER_NUMBER_TILES,
  MONSTER_REQUIRED_NUMBERS,
  MONSTER_REQUIRED_SIGNS,
  MONSTER_REQUIRED_WORDS,
  MONSTER_SAFETY_MESSAGE,
  MONSTER_SIGN_TILES,
  MONSTER_WORD_TILES,
  type MonsterState,
  type MonsterTile,
} from '../logic/monsterPassword';
import { MonsterCharacter } from './MonsterCharacter';
import styles from './PasswordMonster.module.css';

/**
 * Grade 2 "Password Monster" activity.
 * Children build a pretend password using big picture tiles (no typing needed).
 * Sound is OFF by default and no crack times, bits, or timers are shown.
 */
export function PasswordPage() {
  useBackdropDisabled(true);
  const [selectedTiles, setSelectedTiles] = useState<MonsterTile[]>([]);
  const [monsterState, setMonsterState] = useState<MonsterState>('waiting');
  const [soundOn, setSoundOn] = useState(false);

  const evaluation = useMemo(
    () => evaluateMonsterPassword(selectedTiles),
    [selectedTiles],
  );

  const handleAddTile = useCallback(
    (tile: MonsterTile) => {
      if (selectedTiles.length >= MONSTER_MAX_TILES) {
        return;
      }
      if (soundOn) {
        playMonsterSound('tap');
      }
      setSelectedTiles((prev) => [...prev, tile]);
      setMonsterState('waiting');
    },
    [selectedTiles.length, soundOn],
  );

  const handleRemoveTileAt = useCallback((index: number) => {
    setSelectedTiles((prev) => prev.filter((_, i) => i !== index));
    setMonsterState('waiting');
  }, []);

  const handleClear = useCallback(() => {
    setSelectedTiles([]);
    setMonsterState('waiting');
  }, []);

  const handleFeedMonster = useCallback(() => {
    if (evaluation.isStrong) {
      setMonsterState('blocked');
      if (soundOn) {
        playMonsterSound('star');
      }
    } else {
      setMonsterState('munching');
      if (soundOn) {
        playMonsterSound('munch');
      }
    }
  }, [evaluation.isStrong, soundOn]);

  const brainyArtKey =
    monsterState === 'blocked'
      ? 'brainyPinkIdea'
      : monsterState === 'munching'
        ? 'studentThink'
        : 'brainyPoint';

  const readAloudText = `${evaluation.brainyMessage} ${
    monsterState === 'blocked' ? 'You win a star!' : ''
  } ${MONSTER_SAFETY_MESSAGE}`;

  return (
    <div className={styles.backdrop}>
      <FlowingAuraBackdrop theme="cream-coral" />
      <main className={styles.page}>
        {/* Top Bar: all controls >= 64px */}
        <header className={styles.header}>
          <Link to="/" className={styles.backLink}>
            <span aria-hidden="true">←</span>
            <span>{APP_COPY.backHomeLabel}</span>
          </Link>

          <h1 className={styles.title}>Password Monster</h1>

          <div className={styles.headerActions}>
            <button
              type="button"
              onClick={() => setSoundOn((prev) => !prev)}
              aria-pressed={soundOn}
              className={`${styles.soundBtn} ${soundOn ? styles.soundBtnOn : ''}`}
            >
              {soundOn ? (
                <Volume2 size={24} strokeWidth={2.4} aria-hidden="true" />
              ) : (
                <VolumeX size={24} strokeWidth={2.4} aria-hidden="true" />
              )}
              <span>{soundOn ? 'Sound On' : 'Sound Off'}</span>
            </button>
            <ReadAloudButton text={readAloudText} />
          </div>
        </header>

        {/* Monster + Password Tray */}
        <section className={styles.stageGrid} aria-label="Password Monster playground">
          <MonsterCharacter state={monsterState} bubbleText={evaluation.monsterBubble} />

          <div className={styles.builderCard}>
            {/* Checklist: icon + text, never color alone */}
            <div className={styles.goalRow} aria-label="Password goals">
              <span
                className={`${styles.goalChip} ${
                  evaluation.wordCount >= MONSTER_REQUIRED_WORDS ? styles.goalMet : ''
                }`}
              >
                {evaluation.wordCount >= MONSTER_REQUIRED_WORDS ? (
                  <Check size={20} strokeWidth={3} aria-hidden="true" />
                ) : (
                  <Circle size={18} strokeWidth={2.5} aria-hidden="true" />
                )}
                Words {Math.min(evaluation.wordCount, MONSTER_REQUIRED_WORDS)}/
                {MONSTER_REQUIRED_WORDS}
              </span>

              <span
                className={`${styles.goalChip} ${
                  evaluation.numberCount >= MONSTER_REQUIRED_NUMBERS ? styles.goalMet : ''
                }`}
              >
                {evaluation.numberCount >= MONSTER_REQUIRED_NUMBERS ? (
                  <Check size={20} strokeWidth={3} aria-hidden="true" />
                ) : (
                  <Circle size={18} strokeWidth={2.5} aria-hidden="true" />
                )}
                Number {Math.min(evaluation.numberCount, MONSTER_REQUIRED_NUMBERS)}/
                {MONSTER_REQUIRED_NUMBERS}
              </span>

              <span
                className={`${styles.goalChip} ${
                  evaluation.signCount >= MONSTER_REQUIRED_SIGNS ? styles.goalMet : ''
                }`}
              >
                {evaluation.signCount >= MONSTER_REQUIRED_SIGNS ? (
                  <Check size={20} strokeWidth={3} aria-hidden="true" />
                ) : (
                  <Circle size={18} strokeWidth={2.5} aria-hidden="true" />
                )}
                Sign {Math.min(evaluation.signCount, MONSTER_REQUIRED_SIGNS)}/
                {MONSTER_REQUIRED_SIGNS}
              </span>
            </div>

            {/* Selected Tiles Tray */}
            <div className={styles.tray} aria-label="Your pretend password">
              {selectedTiles.length === 0 ? (
                <p className={styles.trayEmpty}>Tap pictures below to fill this box.</p>
              ) : (
                selectedTiles.map((tile, idx) => (
                  <button
                    key={`${tile.id}-${idx}`}
                    type="button"
                    onClick={() => handleRemoveTileAt(idx)}
                    aria-label={`Remove ${tile.label}`}
                    className={styles.pickedTile}
                  >
                    <span className={styles.pickedPicture} aria-hidden="true">
                      {tile.picture}
                    </span>
                    {tile.kind === 'word' ? (
                      <span className={styles.pickedLabel}>{tile.label}</span>
                    ) : null}
                  </button>
                ))
              )}
            </div>

            {/* Brainy Short Feedback Strip */}
            <div
              className={`${styles.brainyStrip} ${
                monsterState === 'blocked'
                  ? styles.brainyWin
                  : monsterState === 'munching'
                    ? styles.brainyHint
                    : ''
              }`}
              role="status"
              aria-live="polite"
            >
              <BrainyArt asset={brainyArtKey} decorative className={styles.brainyImg} />
              <p className={styles.brainyText}>{evaluation.brainyMessage}</p>
              {monsterState === 'blocked' ? (
                <Star
                  size={28}
                  fill="#f4b73f"
                  stroke="#7c4d00"
                  strokeWidth={2.2}
                  aria-hidden="true"
                />
              ) : null}
            </div>

            {/* Primary teal action + separate Clear button */}
            <div className={styles.actionRow}>
              <button
                type="button"
                onClick={handleFeedMonster}
                className={styles.feedBtn}
              >
                Feed the monster a strong password
              </button>

              <button
                type="button"
                onClick={handleClear}
                disabled={selectedTiles.length === 0}
                className={styles.clearBtn}
              >
                <Trash2 size={22} strokeWidth={2.4} aria-hidden="true" />
                <span>Clear</span>
              </button>
            </div>
          </div>
        </section>

        {/* Big Picture Tile Pickers (every tile >= 72px) */}
        <section className={styles.pickerCard} aria-label="Picture tiles">
          <div className={styles.tileGroup}>
            <h2 className={styles.groupHeading}>1. Words</h2>
            <div className={styles.tileGrid}>
              {MONSTER_WORD_TILES.map((tile) => (
                <button
                  key={tile.id}
                  type="button"
                  onClick={() => handleAddTile(tile)}
                  disabled={selectedTiles.length >= MONSTER_MAX_TILES}
                  className={styles.tileBtn}
                >
                  <span className={styles.tilePic} aria-hidden="true">
                    {tile.picture}
                  </span>
                  <span className={styles.tileLabel}>{tile.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className={styles.bottomRows}>
            <div className={styles.tileGroup}>
              <h2 className={styles.groupHeading}>2. Numbers</h2>
              <div className={styles.smallTileGrid}>
                {MONSTER_NUMBER_TILES.map((tile) => (
                  <button
                    key={tile.id}
                    type="button"
                    onClick={() => handleAddTile(tile)}
                    disabled={selectedTiles.length >= MONSTER_MAX_TILES}
                    className={`${styles.tileBtn} ${styles.numTile}`}
                  >
                    <span className={styles.bigGlyph}>{tile.picture}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.tileGroup}>
              <h2 className={styles.groupHeading}>3. Signs</h2>
              <div className={styles.smallTileGrid}>
                {MONSTER_SIGN_TILES.map((tile) => (
                  <button
                    key={tile.id}
                    type="button"
                    onClick={() => handleAddTile(tile)}
                    disabled={selectedTiles.length >= MONSTER_MAX_TILES}
                    className={`${styles.tileBtn} ${styles.signTile}`}
                  >
                    <span className={styles.bigGlyph}>{tile.picture}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Closing Safety Card */}
        <footer className={styles.safetyCard}>
          <BrainyArt asset="brainySafety" decorative className={styles.safetyImg} />
          <p className={styles.safetyText}>{MONSTER_SAFETY_MESSAGE}</p>
          <ReadAloudButton text={MONSTER_SAFETY_MESSAGE} compact />
        </footer>
      </main>
    </div>
  );
}
