import { ChevronDown, ChevronUp } from 'lucide-react';
import { useControlBarDrag } from '../hooks/useControlBarDrag';
import type { ControlBarPosition, ToolId } from '../logic/paintTypes';
import { getToolMetadata } from '../logic/toolRegistry';
import { ToolIconGraphic } from './ToolIconGraphic';
import styles from './ControlBar.module.css';

interface ControlBarProps {
  containerRef: React.RefObject<HTMLElement | null>;
  position: ControlBarPosition;
  collapsed: boolean;
  activeTool: ToolId;
  secondaryTool: ToolId;
  strokeColor: string;
  fillColor: string | null;
  toolsOpen: boolean;
  animOpen: boolean;
  zoom: number;
  isPlaying: boolean;
  hasAnimations: boolean;
  onChangePosition: (pos: ControlBarPosition) => void;
  onResetPosition: () => void;
  onToggleCollapsed: () => void;
  onToggleTools: () => void;
  onToggleAnim: () => void;
  onSelectTool: (tool: ToolId) => void;
  onChangeStrokeColor: (hex: string) => void;
  onChangeFillColor: (hex: string | null) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFitView: () => void;
  onTogglePlay: () => void;
}

interface QuickToolDef {
  id: ToolId;
  label: string;
  title: string;
}

const QUICK_TOOLS: readonly QuickToolDef[] = [
  { id: 'select', label: 'Pick', title: 'Select & Move (V)' },
  { id: 'brush', label: 'Brush', title: 'Brush (B)' },
  { id: 'pen', label: 'Pen', title: 'Pen Curve (P)' },
  { id: 'rect', label: 'Box', title: 'Rectangle shape' },
  { id: 'hand', label: 'Hand', title: 'Hand pan tool (H or hold Space)' },
];

export function ControlBar({
  containerRef,
  position,
  collapsed,
  activeTool,
  secondaryTool,
  strokeColor,
  fillColor,
  toolsOpen,
  animOpen,
  zoom,
  isPlaying,
  hasAnimations,
  onChangePosition,
  onResetPosition,
  onToggleCollapsed,
  onToggleTools,
  onToggleAnim,
  onSelectTool,
  onChangeStrokeColor,
  onChangeFillColor,
  onZoomIn,
  onZoomOut,
  onFitView,
  onTogglePlay,
}: ControlBarProps) {
  const {
    barRef,
    isDragging,
    handleGripPointerDown,
    handleGripPointerMove,
    handleGripPointerUp,
    handleResetPosition,
  } = useControlBarDrag({
    containerRef,
    position,
    onChangePosition,
    onResetPosition,
  });

  const isVertical = position.orientation === 'vertical';
  const activeMeta = getToolMetadata(activeTool);

  return (
    <div
      ref={barRef}
      role="toolbar"
      aria-label="Master Studio Control Bar"
      data-orientation={position.orientation}
      data-collapsed={collapsed ? 'true' : 'false'}
      className={`${styles.rod} ${isVertical ? styles.vertical : styles.horizontal} ${
        collapsed ? styles.rodCollapsed : ''
      } ${isDragging ? styles.dragging : ''}`}
      style={{
        left: `${Math.round(position.x)}px`,
        top: `${Math.round(position.y)}px`,
      }}
    >
      {/* Drag grip */}
      <button
        type="button"
        className={styles.gripBtn}
        title="Drag Control Bar anywhere (turns vertical near side edges)"
        aria-label="Drag Control Bar"
        onPointerDown={handleGripPointerDown}
        onPointerMove={handleGripPointerMove}
        onPointerUp={handleGripPointerUp}
      >
        <span className={styles.gripDots} aria-hidden="true">
          ⋮⋮
        </span>
      </button>

      {/* Active Tool Preview Pill inside Control Bar */}
      <div
        className={styles.activeToolPreview}
        aria-label={`Active tool preview: ${activeMeta?.name ?? activeTool}`}
        title={`L: ${activeMeta?.name ?? activeTool} | R: ${
          getToolMetadata(secondaryTool)?.name ?? secondaryTool
        }`}
      >
        <ToolIconGraphic id={activeTool} />
        <span className={styles.previewLabel}>
          {activeMeta?.shortLabel ?? activeTool}
        </span>
      </div>

      {!collapsed ? (
        <>
          <span className={styles.divider} aria-hidden="true" />

          {/* Panels */}
          <div className={styles.group}>
            <button
              type="button"
              className={`${styles.ctrlBtn} ${toolsOpen ? styles.activeBtn : ''}`}
              onClick={onToggleTools}
              aria-pressed={toolsOpen}
              title="Open or close Tools panel"
            >
              Tools
            </button>
            <button
              type="button"
              className={`${styles.ctrlBtn} ${animOpen ? styles.activeBtn : ''}`}
              onClick={onToggleAnim}
              aria-pressed={animOpen}
              title="Open or close Studio panel (Controls, Layers & Animations)"
            >
              Studio
            </button>
          </div>

          <span className={styles.divider} aria-hidden="true" />

          {/* Quick basic tools + Hand */}
          <div className={styles.group}>
            {QUICK_TOOLS.map((tool) => (
              <button
                key={tool.id}
                type="button"
                className={`${styles.iconBtn} ${
                  activeTool === tool.id ? styles.activeBtn : ''
                }`}
                onClick={() => onSelectTool(tool.id)}
                aria-pressed={activeTool === tool.id}
                title={tool.title}
                aria-label={tool.title}
              >
                <ToolIconGraphic id={tool.id} />
                <span className={styles.btnCaption}>{tool.label}</span>
              </button>
            ))}
          </div>

          <span className={styles.divider} aria-hidden="true" />

          {/* Permanent Color Controls */}
          <div className={styles.group} aria-label="Permanent color controls">
            <label
              className={styles.colorWellBtn}
              title={`Ink / Outline Color (${strokeColor})`}
            >
              <input
                type="color"
                value={strokeColor}
                onChange={(e) => onChangeStrokeColor(e.target.value)}
                aria-label="Bar outline color"
                className={styles.colorWellInput}
              />
              <span className={styles.colorWellCaption} aria-hidden="true">
                Ink
              </span>
            </label>

            <label
              className={styles.colorWellBtn}
              title={fillColor ? `Fill Color (${fillColor})` : 'No fill color'}
            >
              <input
                type="color"
                value={fillColor ?? '#ffffff'}
                onChange={(e) => onChangeFillColor(e.target.value)}
                aria-label="Bar fill color"
                className={styles.colorWellInput}
              />
              {fillColor === null ? (
                <span className={styles.noFillLine} aria-hidden="true" />
              ) : null}
              <span className={styles.colorWellCaption} aria-hidden="true">
                Fill
              </span>
            </label>

            <button
              type="button"
              className={`${styles.ctrlBtn} ${fillColor === null ? styles.activeBtn : ''}`}
              onClick={() => onChangeFillColor(fillColor === null ? '#c4a6fa' : null)}
              aria-pressed={fillColor === null}
              aria-label="Toggle no fill"
              title={fillColor === null ? 'Restore fill color' : 'Transparent (No fill)'}
            >
              ∅
            </button>
          </div>

          <span className={styles.divider} aria-hidden="true" />

          {/* Play + Zoom */}
          <div className={styles.group}>
            <button
              type="button"
              className={styles.playBtn}
              disabled={!isPlaying && !hasAnimations}
              onClick={onTogglePlay}
              title={
                isPlaying
                  ? 'Stop animation preview'
                  : 'Play animations full screen (click to advance On click steps)'
              }
            >
              {isPlaying ? '■ Stop' : '▶ Play'}
            </button>
            <button
              type="button"
              className={styles.ctrlBtn}
              onClick={onZoomOut}
              title="Zoom out"
              aria-label="Zoom out"
            >
              −
            </button>
            <button
              type="button"
              className={styles.zoomReadout}
              onClick={onFitView}
              title="Reset zoom to fit canvas"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              className={styles.ctrlBtn}
              onClick={onZoomIn}
              title="Zoom in"
              aria-label="Zoom in"
            >
              +
            </button>
            <button
              type="button"
              className={styles.ctrlBtn}
              onClick={handleResetPosition}
              aria-label="Reset Bar position"
              title="Reset Control Bar position to bottom center"
            >
              Reset
            </button>
          </div>
        </>
      ) : null}

      <button
        type="button"
        className={styles.ctrlBtn}
        onClick={onToggleCollapsed}
        aria-label={collapsed ? 'Expand control bar' : 'Collapse control bar'}
        aria-expanded={!collapsed}
        title={collapsed ? 'Expand control bar' : 'Collapse control bar'}
      >
        {collapsed ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </button>
    </div>
  );
}
