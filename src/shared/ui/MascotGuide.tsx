import type { ReactNode } from 'react';
import type { BrainyAssetKey } from '../assets/brainyAssets';
import { BrainyArt } from './BrainyArt';
import styles from './MascotGuide.module.css';

export type MascotMood = 'happy' | 'curious' | 'celebrate' | 'hint';

interface MascotGuideProps {
  title: string;
  message: string;
  mood?: MascotMood;
  assetOverride?: BrainyAssetKey;
  actions?: ReactNode;
}

const MOOD_ASSET: Record<MascotMood, BrainyAssetKey> = {
  happy: 'brainyThumbsUp',
  curious: 'brainyPoint',
  celebrate: 'brainyPinkIdea',
  hint: 'studentThink',
};

const MOOD_BADGE: Record<MascotMood, string> = {
  happy: 'Brainy • Learning Guide',
  curious: 'Brainy • Try This Next',
  celebrate: 'Brainy • Nice Work!',
  hint: 'Need a Hint?',
};

export function MascotGuide({
  title,
  message,
  mood = 'happy',
  assetOverride,
  actions,
}: MascotGuideProps) {
  const chosenAsset = assetOverride ?? MOOD_ASSET[mood];

  return (
    <section className="squircle-shadow-wrap" aria-label="Brainy the Guide">
      <div className={`squircle-card ${styles.container} ${styles[mood]}`}>
        <div className={styles.avatarWrap}>
          <BrainyArt asset={chosenAsset} className={styles.avatarImg} />
        </div>
        <div className={styles.bubble}>
          <div className={styles.badge}>{MOOD_BADGE[mood]}</div>
          <h2 className={styles.title}>{title}</h2>
          <p className={styles.message}>{message}</p>
          {actions ? <div className={styles.actions}>{actions}</div> : null}
        </div>
      </div>
    </section>
  );
}
