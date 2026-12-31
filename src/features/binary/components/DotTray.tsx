import {
  ALL_PLACE_VALUES,
  getDotSize,
  getSecretLetterHint,
  getSwitchColor,
} from '../logic/binaryDotMachine';
import type { BitValue } from '../logic/binaryMath';
import styles from './BinaryDotLab.module.css';

export interface DotTrayProps {
  visibleValues: readonly number[];
  bits: readonly BitValue[];
  target: number | null;
  goalText: string;
  hideAnswer?: boolean;
  hoveredValue: number | null;
}

/**
 * Visual circle-filling dot tray that makes binary place values immediately countable.
 * Each ON switch drops its exact number of matching colored dots; hovering a switch
 * highlights only its own dots so kids immediately connect switch <-> dots <-> bit.
 */
export function DotTray({
  visibleValues,
  bits,
  target,
  goalText,
  hideAnswer = false,
  hoveredValue,
}: DotTrayProps) {
  const activeValues = visibleValues.filter((v) => {
    const idx = ALL_PLACE_VALUES.indexOf(v as (typeof ALL_PLACE_VALUES)[number]);
    return bits[idx] === 1;
  });
  const total = activeValues.reduce((sum, v) => sum + v, 0);
  const want = Math.max(target ?? 0, hideAnswer ? 0 : total);
  const dotSize = getDotSize(want);

  const dots: { key: string; value: number; color: string; isOverflow: boolean }[] = [];
  if (!hideAnswer) {
    for (const v of activeValues) {
      const color = getSwitchColor(v);
      for (let i = 0; i < v; i += 1) {
        dots.push({
          key: `${v}-${i}`,
          value: v,
          color,
          isOverflow: target !== null && dots.length >= target,
        });
      }
    }
  }

  const emptyCount =
    hideAnswer || target === null ? 0 : Math.max(0, target - dots.length);

  const isTooBig = !hideAnswer && target !== null && total > target;
  const isExact = !hideAnswer && target !== null && total === target;
  const secretLetter = hideAnswer ? null : getSecretLetterHint(total);

  const sumLine = hideAnswer
    ? 'Add the yellow ON lights to solve!'
    : activeValues.length > 1
      ? `${activeValues.join(' + ')} = ${total}`
      : activeValues.length === 1
        ? `${total}`
        : 'All lights are OFF = 0';

  return (
    <section
      className={`${styles.trayCard} ${isExact ? styles.trayCardWin : ''} ${isTooBig ? styles.trayCardWarn : ''}`}
      aria-label="Dot counting tray"
    >
      <div className={styles.trayTop}>
        <h2 className={styles.goalHeading}>{goalText}</h2>
        <span
          className={`${styles.dotCounter} ${isExact ? styles.dotCounterWin : ''} ${isTooBig ? styles.dotCounterWarn : ''}`}
        >
          {hideAnswer ? '? dots' : `${total} ${total === 1 ? 'dot' : 'dots'}`}
        </span>
      </div>

      <div className={styles.dotField} aria-hidden="true">
        {dots.map((d) => {
          const dimmed = hoveredValue !== null && hoveredValue !== d.value;
          const highlighted = hoveredValue !== null && hoveredValue === d.value;
          return (
            <span
              key={d.key}
              className={`${styles.dot} ${d.isOverflow ? styles.dotOverflow : ''} ${dimmed ? styles.dotDim : ''} ${highlighted ? styles.dotGlow : ''}`}
              style={{
                width: `${dotSize}px`,
                height: `${dotSize}px`,
                backgroundColor: d.color,
              }}
            />
          );
        })}

        {Array.from({ length: emptyCount }, (_, i) => (
          <span
            key={`empty-${i}`}
            className={styles.dotEmpty}
            style={{
              width: `${dotSize}px`,
              height: `${dotSize}px`,
            }}
          />
        ))}

        {dots.length === 0 && emptyCount === 0 && !hideAnswer ? (
          <p className={styles.emptyPrompt}>Tap a light below to drop dots here!</p>
        ) : null}
        {hideAnswer ? (
          <p className={styles.emptyPrompt}>Mystery dots hidden — count the ON lights!</p>
        ) : null}
      </div>

      <div className={styles.sumRow}>
        <span className={styles.sumText}>{sumLine}</span>
        {secretLetter ? <span className={styles.letterBadge}>{secretLetter}</span> : null}
      </div>

      {/* Live binary digit strip directly mirroring the visible switches */}
      <div className={styles.binaryStrip} aria-label="Binary code readout">
        <span className={styles.stripLabel}>Binary code:</span>
        <div className={styles.stripDigits}>
          {visibleValues.map((v) => {
            const idx = ALL_PLACE_VALUES.indexOf(v as (typeof ALL_PLACE_VALUES)[number]);
            const on = bits[idx] === 1;
            const color = getSwitchColor(v);
            return (
              <span
                key={v}
                className={`${styles.stripBox} ${on ? styles.stripBoxOn : ''}`}
                style={
                  on ? { backgroundColor: color, borderColor: '#192b3a' } : undefined
                }
                title={`Switch ${v} is ${on ? 'ON (1)' : 'OFF (0)'}`}
              >
                {on ? '1' : '0'}
              </span>
            );
          })}
        </div>
      </div>
    </section>
  );
}
