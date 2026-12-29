import type { JSX } from 'react';
import type { HoveredToolState } from '../hooks/useHoverPreview';
import type { BrushCapKind, StrokeStyleKind } from '../logic/paintTypes';
import { getToolMetadata, type ToolPanelItemId } from '../logic/toolRegistry';
import styles from './ToolsPanel.module.css';

interface ToolHoverCardProps {
  hovered: HoveredToolState | null;
  brushLineCap: BrushCapKind;
  brushIntensity: number;
  featherBlur: number;
  strokeStyle: StrokeStyleKind;
  dashLength: number;
  dashGap: number;
  fillColor: string | null;
  onChangeBrushLineCap: (cap: BrushCapKind) => void;
  onChangeBrushIntensity: (val: number) => void;
  onChangeFeatherBlur: (val: number) => void;
  onChangeStrokeStyle: (style: StrokeStyleKind) => void;
  onChangeDashLength: (len: number) => void;
  onChangeDashGap: (gap: number) => void;
  onChangeFillColor: (hex: string | null) => void;
  onSwitchToPenMode: () => void;
  onKeepOpen: () => void;
  onScheduleClose: () => void;
}

const BRUSH_CAPS: readonly { id: BrushCapKind; label: string }[] = [
  { id: 'round', label: 'Round' },
  { id: 'butt', label: 'Pointy' },
  { id: 'oval', label: 'Oval' },
];

const LINE_STYLES: readonly { id: StrokeStyleKind; label: string }[] = [
  { id: 'solid', label: 'Solid' },
  { id: 'dashed', label: 'Dashed' },
  { id: 'dotted', label: 'Dotted' },
];

function ToolMiniPreview({ id }: { id: ToolPanelItemId }): JSX.Element {
  switch (id) {
    case 'brush':
    case 'pencil':
      return (
        <svg viewBox="0 0 140 36" width="140" height="36" aria-hidden="true">
          <path
            d="M10 26 Q42 6 72 22 T130 10"
            fill="none"
            stroke="#6b35c4"
            strokeWidth={id === 'pencil' ? 2 : 6}
            strokeLinecap="round"
          />
        </svg>
      );
    case 'pen':
      return (
        <svg viewBox="0 0 140 36" width="140" height="36" aria-hidden="true">
          <path
            d="M16 26 C42 4 98 32 124 10"
            fill="none"
            stroke="#6b35c4"
            strokeWidth="3"
          />
          <line x1="16" y1="26" x2="42" y2="8" stroke="#0ea5e9" strokeWidth="1.5" />
          <circle cx="16" cy="26" r="4" fill="#16a34a" />
          <circle cx="124" cy="10" r="4" fill="#f59e0b" />
        </svg>
      );
    case 'precision-eraser':
      return (
        <svg viewBox="0 0 140 36" width="140" height="36" aria-hidden="true">
          <rect x="24" y="6" width="92" height="24" rx="8" fill="#c4a6fa" />
          <path
            d="M52 10 Q70 24 92 14"
            fill="none"
            stroke="#ffffff"
            strokeWidth="10"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'eraser':
      return (
        <svg viewBox="0 0 140 36" width="140" height="36" aria-hidden="true">
          <path
            d="M12 24 Q46 8 80 22"
            fill="none"
            stroke="#94a3b8"
            strokeWidth="5"
            strokeDasharray="5 4"
            strokeLinecap="round"
          />
          <rect
            x="86"
            y="10"
            width="24"
            height="16"
            rx="4"
            fill="#fca5a5"
            stroke="#ef4444"
            strokeWidth="2"
          />
        </svg>
      );
    case 'fill':
      return (
        <svg viewBox="0 0 140 36" width="140" height="36" aria-hidden="true">
          <rect
            x="18"
            y="6"
            width="40"
            height="24"
            rx="6"
            fill="#c4a6fa"
            stroke="#4f2791"
            strokeWidth="2"
          />
          <path
            d="M72 18 H94 M89 13 L95 18 L89 23"
            fill="none"
            stroke="#4f2791"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle
            cx="114"
            cy="18"
            r="11"
            fill="#f59e0b"
            stroke="#4f2791"
            strokeWidth="2"
          />
        </svg>
      );
    case 'rainbow-brush':
      return (
        <svg viewBox="0 0 140 36" width="140" height="36" aria-hidden="true">
          <path d="M12 22 H36" stroke="#ef4444" strokeWidth="6" strokeLinecap="round" />
          <path
            d="M36 22 Q58 8 80 20"
            stroke="#f59e0b"
            strokeWidth="6"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M80 20 Q104 28 128 12"
            stroke="#22c55e"
            strokeWidth="6"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      );
    case 'dotted-brush':
      return (
        <svg viewBox="0 0 140 36" width="140" height="36" aria-hidden="true">
          <circle cx="18" cy="20" r="4" fill="#6b35c4" />
          <circle cx="42" cy="13" r="4" fill="#6b35c4" />
          <circle cx="68" cy="18" r="4" fill="#6b35c4" />
          <circle cx="94" cy="12" r="4" fill="#6b35c4" />
          <circle cx="120" cy="20" r="4" fill="#6b35c4" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 140 36" width="140" height="36" aria-hidden="true">
          <rect
            x="20"
            y="7"
            width="34"
            height="22"
            rx="6"
            fill="#dfd0fe"
            stroke="#6b35c4"
            strokeWidth="2"
          />
          <circle
            cx="80"
            cy="18"
            r="11"
            fill="#fde047"
            stroke="#f59e0b"
            strokeWidth="2"
          />
          <polygon
            points="116,7 125,27 107,27"
            fill="#a7f3d0"
            stroke="#16a34a"
            strokeWidth="2"
          />
        </svg>
      );
  }
}

export function ToolHoverCard({
  hovered,
  brushLineCap,
  brushIntensity,
  featherBlur,
  strokeStyle,
  dashLength,
  dashGap,
  fillColor,
  onChangeBrushLineCap,
  onChangeBrushIntensity,
  onChangeFeatherBlur,
  onChangeStrokeStyle,
  onChangeDashLength,
  onChangeDashGap,
  onChangeFillColor,
  onSwitchToPenMode,
  onKeepOpen,
  onScheduleClose,
}: ToolHoverCardProps) {
  if (!hovered) return null;
  const meta = getToolMetadata(hovered.id);
  const isBrushPopover =
    hovered.id === 'brush' ||
    hovered.id === 'pencil' ||
    hovered.id === 'rainbow-brush' ||
    hovered.id === 'glow-brush' ||
    hovered.id === 'dotted-brush';
  const isLinePopover = hovered.id === 'line' || hovered.id === 'arrow';
  const isInteractive = isBrushPopover || isLinePopover;

  const clampedTop = Math.max(
    64,
    Math.min(window.innerHeight - (isInteractive ? 310 : 170), hovered.anchorTop - 6),
  );

  return (
    <div
      className={`${styles.hoverCard} ${isInteractive ? styles.hoverCardInteractive : ''}`}
      role="tooltip"
      onMouseEnter={onKeepOpen}
      onMouseLeave={onScheduleClose}
      style={{
        top: `${clampedTop}px`,
        left: `${Math.min(window.innerWidth - 252, hovered.anchorLeft)}px`,
      }}
    >
      <div className={styles.hoverHead}>
        <strong className={styles.hoverTitle}>{meta.name}</strong>
        {meta.shortcut ? (
          <span className={styles.shortcutTag}>{meta.shortcut}</span>
        ) : null}
      </div>
      <p className={styles.hoverDesc}>{meta.description}</p>
      <div className={styles.hoverPreview}>
        <ToolMiniPreview id={meta.id} />
      </div>

      {isBrushPopover ? (
        <div className={styles.popoverControls}>
          <span className={styles.popoverLabel}>Corner Rounding</span>
          <div className={styles.popoverRow3}>
            {BRUSH_CAPS.map((cap) => (
              <button
                key={cap.id}
                type="button"
                className={`${styles.popoverChip} ${
                  brushLineCap === cap.id ? styles.popoverChipActive : ''
                }`}
                onClick={() => onChangeBrushLineCap(cap.id)}
              >
                {cap.label}
              </button>
            ))}
          </div>

          <label className={styles.popoverSliderRow}>
            <span className={styles.popoverLabel}>
              Intensity: {Math.round(brushIntensity * 100)}%
            </span>
            <input
              type="range"
              min={10}
              max={100}
              value={Math.round(brushIntensity * 100)}
              aria-label="Brush intensity percentage"
              onChange={(e) => onChangeBrushIntensity(Number(e.target.value) / 100)}
              className={styles.popoverSlider}
            />
          </label>

          <label className={styles.popoverSliderRow}>
            <span className={styles.popoverLabel}>Edge Fade: {featherBlur}px</span>
            <input
              type="range"
              min={0}
              max={24}
              value={featherBlur}
              aria-label="Brush fade blur"
              onChange={(e) => onChangeFeatherBlur(Number(e.target.value))}
              className={styles.popoverSlider}
            />
          </label>

          <button
            type="button"
            className={styles.popoverActionBtn}
            onClick={onSwitchToPenMode}
          >
            Switch to Pen Curve Mode (P)
          </button>
        </div>
      ) : null}

      {isLinePopover ? (
        <div className={styles.popoverControls}>
          <span className={styles.popoverLabel}>Line Pattern</span>
          <div className={styles.popoverRow3}>
            {LINE_STYLES.map((st) => (
              <button
                key={st.id}
                type="button"
                className={`${styles.popoverChip} ${
                  strokeStyle === st.id ? styles.popoverChipActive : ''
                }`}
                onClick={() => onChangeStrokeStyle(st.id)}
              >
                {st.label}
              </button>
            ))}
          </div>

          {strokeStyle !== 'solid' ? (
            <>
              <label className={styles.popoverSliderRow}>
                <span className={styles.popoverLabel}>Dot/Dash Size: {dashLength}px</span>
                <input
                  type="range"
                  min={2}
                  max={36}
                  value={dashLength}
                  aria-label="Line dash size"
                  onChange={(e) => onChangeDashLength(Number(e.target.value))}
                  className={styles.popoverSlider}
                />
              </label>
              <label className={styles.popoverSliderRow}>
                <span className={styles.popoverLabel}>Dot Spacing: {dashGap}px</span>
                <input
                  type="range"
                  min={2}
                  max={36}
                  value={dashGap}
                  aria-label="Line dot gap"
                  onChange={(e) => onChangeDashGap(Number(e.target.value))}
                  className={styles.popoverSlider}
                />
              </label>
            </>
          ) : null}

          <div className={styles.popoverRow2}>
            <label className={styles.popoverColorPair}>
              <span className={styles.popoverLabel}>Fill</span>
              <input
                type="color"
                value={fillColor ?? '#c4a6fa'}
                onChange={(e) => onChangeFillColor(e.target.value)}
                aria-label="Line fill color"
                className={styles.popoverColorInput}
              />
            </label>
            <button
              type="button"
              className={styles.popoverChip}
              onClick={() => onChangeFillColor(null)}
            >
              No Fill
            </button>
          </div>

          <label className={styles.popoverSliderRow}>
            <span className={styles.popoverLabel}>
              Transparency: {Math.round(brushIntensity * 100)}%
            </span>
            <input
              type="range"
              min={10}
              max={100}
              value={Math.round(brushIntensity * 100)}
              aria-label="Line transparency"
              onChange={(e) => onChangeBrushIntensity(Number(e.target.value) / 100)}
              className={styles.popoverSlider}
            />
          </label>
        </div>
      ) : null}
    </div>
  );
}
