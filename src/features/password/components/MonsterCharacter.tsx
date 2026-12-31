import { BrainyArt } from '../../../shared';
import type { MonsterState } from '../logic/monsterPassword';
import styles from './MonsterCharacter.module.css';

interface MonsterCharacterProps {
  state: MonsterState;
  bubbleText: string;
}

/**
 * Original friendly, silly Password Monster matching Brainy's rounded bold-outline style.
 * Communicates state through shape, expression, badge text, and optional star—never color alone.
 */
export function MonsterCharacter({ state, bubbleText }: MonsterCharacterProps) {
  const statusBadge =
    state === 'blocked'
      ? 'Strong! Star won!'
      : state === 'munching'
        ? 'Munch! Weak!'
        : 'Ready to try';

  return (
    <div className={`${styles.stage} ${styles[state]}`}>
      <div className={styles.bubble} role="status" aria-live="polite">
        <span className={styles.statePill}>{statusBadge}</span>
        <p className={styles.bubbleText}>{bubbleText}</p>
      </div>

      <div className={styles.artRow}>
        <svg
          viewBox="0 0 220 200"
          className={styles.monsterSvg}
          role="img"
          aria-label={
            state === 'blocked'
              ? 'The silly monster bounces back surprised because the password is too strong to bite'
              : state === 'munching'
                ? 'The silly monster happily munches a weak password'
                : 'A friendly silly purple monster waiting for a pretend password'
          }
        >
          {/* Little shadow */}
          <ellipse cx="110" cy="184" rx="68" ry="12" fill="rgba(25,43,58,0.12)" />

          {/* Tiny rounded horns */}
          <path
            d="M66 56 C54 28, 72 18, 86 42 Z"
            fill="#f4b73f"
            stroke="#192b3a"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <path
            d="M154 56 C166 28, 148 18, 134 42 Z"
            fill="#f4b73f"
            stroke="#192b3a"
            strokeWidth="5"
            strokeLinejoin="round"
          />

          {/* Little arms */}
          <path
            d="M44 122 C18 118, 18 152, 46 148"
            fill="#8e6bab"
            stroke="#192b3a"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M176 122 C202 118, 202 152, 174 148"
            fill="#8e6bab"
            stroke="#192b3a"
            strokeWidth="5"
            strokeLinecap="round"
          />

          {/* Feet */}
          <ellipse
            cx="80"
            cy="172"
            rx="22"
            ry="13"
            fill="#6d4f8a"
            stroke="#192b3a"
            strokeWidth="5"
          />
          <ellipse
            cx="140"
            cy="172"
            rx="22"
            ry="13"
            fill="#6d4f8a"
            stroke="#192b3a"
            strokeWidth="5"
          />

          {/* Fluffy round body */}
          <rect
            x="40"
            y="42"
            width="140"
            height="132"
            rx="62"
            fill="#8e6bab"
            stroke="#192b3a"
            strokeWidth="6"
          />

          {/* Soft tummy patch */}
          <ellipse cx="110" cy="144" rx="40" ry="20" fill="#c7b1dc" />

          {/* Goofy big eyes */}
          <circle
            cx="84"
            cy="88"
            r={state === 'blocked' ? 21 : 18}
            fill="#ffffff"
            stroke="#192b3a"
            strokeWidth="5"
          />
          <circle
            cx="136"
            cy="88"
            r={state === 'blocked' ? 21 : 18}
            fill="#ffffff"
            stroke="#192b3a"
            strokeWidth="5"
          />
          <circle
            cx={state === 'munching' ? 88 : 84}
            cy={state === 'blocked' ? 86 : 90}
            r={state === 'blocked' ? 6 : 8}
            fill="#192b3a"
          />
          <circle
            cx={state === 'munching' ? 132 : 136}
            cy={state === 'blocked' ? 86 : 90}
            r={state === 'blocked' ? 6 : 8}
            fill="#192b3a"
          />
          <circle cx="81" cy="85" r="3" fill="#ffffff" />
          <circle cx="133" cy="85" r="3" fill="#ffffff" />

          {/* Cheek spots */}
          <ellipse cx="62" cy="112" rx="10" ry="6" fill="#ef8688" opacity="0.65" />
          <ellipse cx="158" cy="112" rx="10" ry="6" fill="#ef8688" opacity="0.65" />

          {/* Mouth changes clearly per state */}
          {state === 'munching' ? (
            <g>
              <path
                d="M72 116 Q110 156 148 116 Q110 104 72 116 Z"
                fill="#192b3a"
                stroke="#192b3a"
                strokeWidth="4"
                strokeLinejoin="round"
              />
              <polygon points="88,113 96,126 104,113" fill="#ffffff" />
              <polygon points="116,113 124,126 132,113" fill="#ffffff" />
              <ellipse cx="110" cy="134" rx="16" ry="7" fill="#ef6062" />
            </g>
          ) : state === 'blocked' ? (
            <g>
              <circle
                cx="110"
                cy="126"
                r="14"
                fill="#192b3a"
                stroke="#192b3a"
                strokeWidth="4"
              />
              <path
                d="M100 134 Q110 124 120 134"
                stroke="#ef6062"
                strokeWidth="5"
                strokeLinecap="round"
                fill="none"
              />
            </g>
          ) : (
            <g>
              <path
                d="M78 122 Q110 144 142 122"
                fill="none"
                stroke="#192b3a"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <polygon
                points="90,126 96,136 102,128"
                fill="#ffffff"
                stroke="#192b3a"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              <polygon
                points="118,128 124,136 130,126"
                fill="#ffffff"
                stroke="#192b3a"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
            </g>
          )}
        </svg>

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
