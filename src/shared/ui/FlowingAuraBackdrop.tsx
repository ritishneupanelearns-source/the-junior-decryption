import styles from './FlowingAuraBackdrop.module.css';

export type AuraTheme = 'cream-coral' | 'mint-meadow' | 'sand-sky' | 'studio-pastel';

export interface FlowingAuraBackdropProps {
  theme: AuraTheme;
  /** Optional subtle rolling hills along the bottom edge (e.g. Switch Lab). */
  showHills?: boolean;
}

const THEME_CLASS: Record<AuraTheme, string> = {
  'cream-coral': styles.themeCreamCoral ?? '',
  'mint-meadow': styles.themeMintMeadow ?? '',
  'sand-sky': styles.themeSandSky ?? '',
  'studio-pastel': styles.themeStudioPastel ?? '',
};

/**
 * Ambient pastel blur orbs and gently flowing edge ribbon lines aligned with the
 * Brainy Game UI Design Guide palette. Keeps the center calm for high-contrast reading
 * and freezes cleanly under prefers-reduced-motion.
 */
export function FlowingAuraBackdrop({
  theme,
  showHills = false,
}: FlowingAuraBackdropProps) {
  return (
    <div aria-hidden="true" className={`${styles.layer} ${THEME_CLASS[theme]}`}>
      {/* Slowly drifting blurred pastel color fields */}
      <span className={`${styles.orb} ${styles.orbOne}`} />
      <span className={`${styles.orb} ${styles.orbTwo}`} />
      <span className={`${styles.orb} ${styles.orbThree}`} />
      <span className={`${styles.orb} ${styles.orbFour}`} />

      {/* Gently flowing edge ribbon lines — leaves center clear for tasks */}
      <svg viewBox="0 0 1440 900" preserveAspectRatio="none" className={styles.ribbons}>
        <path
          d="M-80 120 C 260 40, 520 210, 880 110 S 1300 40, 1520 140"
          className={`${styles.ribbon} ${styles.ribbonTop}`}
        />
        <path
          d="M-80 165 C 320 95, 620 245, 960 155 S 1320 95, 1520 190"
          className={`${styles.ribbon} ${styles.ribbonTopAlt}`}
        />
        <path
          d="M-80 740 C 300 660, 620 820, 980 720 S 1320 670, 1520 760"
          className={`${styles.ribbon} ${styles.ribbonBottom}`}
        />
        <path
          d="M-80 800 C 340 725, 700 865, 1080 775 S 1340 735, 1520 815"
          className={`${styles.ribbon} ${styles.ribbonBottomAlt}`}
        />
      </svg>

      {showHills ? (
        <svg viewBox="0 0 1200 200" preserveAspectRatio="none" className={styles.hills}>
          <path
            d="M0 90C200 20 380 150 620 100S1000 40 1200 90V200H0Z"
            fill="rgba(180, 232, 209, 0.72)"
          />
          <path
            d="M0 150C260 90 500 200 780 140S1100 130 1200 150V200H0Z"
            fill="rgba(143, 219, 188, 0.78)"
          />
        </svg>
      ) : null}
    </div>
  );
}
