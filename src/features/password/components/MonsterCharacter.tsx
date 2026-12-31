import { BrainyArt } from '../../../shared';
import type { MonsterState } from '../logic/monsterPassword';
import styles from './MonsterCharacter.module.css';

interface MonsterCharacterProps {
  state: MonsterState;
  bubbleText: string;
}

/**
 * Password Monster powered by the official Brainy asset library:
 * fluffy horned Yak (`yak cm.png`) waiting/munching, and Pink Brainy with the Yak
 * (`pink yak cm.png`) celebrating when a strong password earns a star!
 * Rendered with grounded 3D pedestal shadow and subtle depth lift.
 */
export function MonsterCharacter({ state, bubbleText }: MonsterCharacterProps) {
  const statusBadge =
    state === 'blocked'
      ? 'Strong! Star won!'
      : state === 'munching'
        ? 'Munch! Weak!'
        : 'Ready to try';

  const monsterAsset = state === 'blocked' ? 'pinkYakFriends' : 'yakMonster';
  const monsterAlt =
    state === 'blocked'
      ? 'Pink Brainy smiling beside the happy yak monster because your password is strong'
      : state === 'munching'
        ? 'The friendly horned yak monster happily munches a weak password'
        : 'A friendly fluffy horned yak monster waiting for a pretend password';

  return (
    <div className={`${styles.stage} ${styles[state]}`}>
      <div className={styles.bubble} role="status" aria-live="polite">
        <span className={styles.statePill}>{statusBadge}</span>
        <p className={styles.bubbleText}>{bubbleText}</p>
      </div>

      <div className={styles.artRow}>
        <span className={styles.pedestalGlow} aria-hidden="true" />
        <span className={styles.groundShadow} aria-hidden="true" />

        <div className={styles.characterWrap}>
          <BrainyArt
            asset={monsterAsset}
            alt={monsterAlt}
            priority
            className={styles.monsterImg}
          />
        </div>

        {state === 'blocked' ? (
          <div className={styles.starBadge} aria-label="You earned a gold star!">
            <BrainyArt asset="propStar" decorative priority className={styles.starImg} />
            <span className={styles.starText}>Star!</span>
          </div>
        ) : null}
      </div>
    </div>
  );
}
