import type { ToolId, WheelSlotTarget } from '../logic/paintTypes';
import { getToolMetadata } from '../logic/toolRegistry';
import { ToolIconGraphic } from './ToolIconGraphic';
import styles from './DualToolWheel.module.css';

interface DualToolWheelProps {
  primaryTool: ToolId;
  secondaryTool: ToolId;
  activeWheelTarget: WheelSlotTarget;
  strokeColor: string;
  fillColor: string | null;
  compact?: boolean;
  onSelectWheelTarget: (target: WheelSlotTarget) => void;
  onChangeStrokeColor: (hex: string) => void;
  onChangeFillColor: (hex: string | null) => void;
}

export function DualToolWheel({
  primaryTool,
  secondaryTool,
  activeWheelTarget,
  strokeColor,
  fillColor,
  compact = false,
  onSelectWheelTarget,
  onChangeStrokeColor,
  onChangeFillColor,
}: DualToolWheelProps) {
  const primaryMeta = getToolMetadata(primaryTool);
  const secondaryMeta = getToolMetadata(secondaryTool);
  const primaryName = primaryMeta?.shortLabel ?? primaryTool;
  const secondaryName = secondaryMeta?.shortLabel ?? secondaryTool;

  if (compact) {
    return (
      <div className={styles.compactWrap} aria-label="Primary and secondary tool wheels">
        <button
          type="button"
          className={`${styles.compactPrimaryBtn} ${
            activeWheelTarget === 'primary' ? styles.compactSelected : ''
          }`}
          style={{ '--ring-accent': strokeColor } as React.CSSProperties}
          onClick={() => onSelectWheelTarget('primary')}
          aria-label={`Primary tool (Left click): ${primaryMeta?.name ?? primaryTool}`}
          aria-pressed={activeWheelTarget === 'primary'}
          title={`Primary Left-Click: ${primaryMeta?.name ?? primaryTool}`}
        >
          <ToolIconGraphic id={primaryTool} />
          <span className={styles.slotTagCompactL} aria-hidden="true">
            L
          </span>
        </button>

        <button
          type="button"
          className={`${styles.compactSecondaryBtn} ${
            activeWheelTarget === 'secondary' ? styles.compactSelected : ''
          }`}
          onClick={() => onSelectWheelTarget('secondary')}
          aria-label={`Secondary tool (Right click): ${secondaryMeta?.name ?? secondaryTool}`}
          aria-pressed={activeWheelTarget === 'secondary'}
          title={`Secondary Right-Click: ${secondaryMeta?.name ?? secondaryTool}`}
        >
          <ToolIconGraphic id={secondaryTool} />
          <span className={styles.slotTagCompactR} aria-hidden="true">
            R
          </span>
        </button>
      </div>
    );
  }

  return (
    <div
      className={styles.circleOnlyWrapper}
      aria-label="Primary and secondary tool wheels"
    >
      <div className={styles.wheelStage}>
        {/* Big Primary Circle (Left Click) */}
        <div
          className={`${styles.primaryOrbit} ${
            activeWheelTarget === 'primary' ? styles.orbitSelected : ''
          }`}
        >
          <div className={styles.primaryAura} aria-hidden="true" />
          <div
            className={styles.primaryRing}
            style={{ '--ring-accent': strokeColor } as React.CSSProperties}
          >
            <button
              type="button"
              className={styles.primaryCenterBtn}
              onClick={() => onSelectWheelTarget('primary')}
              aria-label={`Primary tool (Left click): ${primaryMeta?.name ?? primaryTool}`}
              aria-pressed={activeWheelTarget === 'primary'}
              title={`Primary Left-Click Tool: ${primaryMeta?.name ?? primaryTool}`}
            >
              <span className={styles.slotTagLeft} aria-hidden="true">
                L
              </span>
              <span className={styles.bigIconWrap}>
                <ToolIconGraphic id={primaryTool} />
              </span>
              <span className={styles.wheelToolLabel}>{primaryName}</span>
            </button>
          </div>

          {/* Outer-ring bump: Outline / Stroke Color Picker */}
          <label
            className={styles.outlineBump}
            title={`Outline Color (${strokeColor}) — click to pick`}
          >
            <input
              type="color"
              value={strokeColor}
              onChange={(e) => onChangeStrokeColor(e.target.value)}
              aria-label="Primary outline color picker"
              className={styles.bumpColorInput}
            />
            <span className={styles.bumpMiniTag} aria-hidden="true">
              Ink
            </span>
          </label>

          {/* Central-area bump: Fill Color Picker */}
          <label
            className={styles.centerFillBump}
            title={
              fillColor
                ? `Fill Color (${fillColor}) — click to pick`
                : 'No fill — click to pick fill color'
            }
          >
            <input
              type="color"
              value={fillColor ?? '#ffffff'}
              onChange={(e) => onChangeFillColor(e.target.value)}
              aria-label="Primary fill color picker"
              className={styles.bumpColorInput}
            />
            {fillColor === null ? (
              <span className={styles.noFillSlash} aria-hidden="true" />
            ) : null}
            <span className={styles.bumpMiniTag} aria-hidden="true">
              Fill
            </span>
          </label>
        </div>

        {/* Small Secondary Circle (Right Click) */}
        <div
          className={`${styles.secondaryOrbit} ${
            activeWheelTarget === 'secondary' ? styles.orbitSelected : ''
          }`}
        >
          <div className={styles.secondaryAura} aria-hidden="true" />
          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={() => onSelectWheelTarget('secondary')}
            aria-label={`Secondary tool (Right click): ${secondaryMeta?.name ?? secondaryTool}`}
            aria-pressed={activeWheelTarget === 'secondary'}
            title={`Secondary Right-Click Tool: ${secondaryMeta?.name ?? secondaryTool}`}
          >
            <span className={styles.slotTagRight} aria-hidden="true">
              R
            </span>
            <ToolIconGraphic id={secondaryTool} />
          </button>
        </div>
      </div>

      <div className={styles.slotSummary}>
        <span
          className={`${styles.slotPill} ${
            activeWheelTarget === 'primary' ? styles.slotPillActive : ''
          }`}
        >
          L: {primaryName}
        </span>
        <span
          className={`${styles.slotPill} ${
            activeWheelTarget === 'secondary' ? styles.slotPillActiveSecondary : ''
          }`}
        >
          R: {secondaryName}
        </span>
      </div>
    </div>
  );
}
