import { useEffect, useRef, useState } from 'react';
import { ChevronRight, ChevronLeft } from 'lucide-react';
import { useHoverPreview } from '../hooks/useHoverPreview';
import type {
  BrushCapKind,
  StrokeStyleKind,
  ToolId,
  WheelSlotTarget,
} from '../logic/paintTypes';
import {
  getToolsByCategory,
  LEFT_PANEL_CATEGORIES,
  type ToolMetadata,
} from '../logic/toolRegistry';
import { DualToolWheel } from './DualToolWheel';
import { ToolHoverCard } from './ToolHoverCard';
import { ToolIconGraphic } from './ToolIconGraphic';
import { ToolOptions } from './ToolOptions';
import styles from './ToolsPanel.module.css';

interface ToolsPanelProps {
  activeTool: ToolId;
  secondaryTool: ToolId;
  activeWheelTarget: WheelSlotTarget;
  strokeColor: string;
  fillColor: string | null;
  strokeWidth: number;
  strokeStyle: StrokeStyleKind;
  dashLength: number;
  dashGap: number;
  brushLineCap: BrushCapKind;
  brushIntensity: number;
  featherBlur: number;
  polygonSides: number;
  selectedStickerId: string;
  onClose: () => void;
  onSelectWheelTarget: (target: WheelSlotTarget) => void;
  onSelectToolForWheel: (tool: ToolId) => void;
  onChangeStrokeColor: (hex: string) => void;
  onChangeFillColor: (hex: string | null) => void;
  onChangeStrokeWidth: (width: number) => void;
  onChangeStrokeStyle: (style: StrokeStyleKind) => void;
  onChangeDashLength: (len: number) => void;
  onChangeDashGap: (gap: number) => void;
  onChangeBrushLineCap: (cap: BrushCapKind) => void;
  onChangeBrushIntensity: (val: number) => void;
  onChangeFeatherBlur: (val: number) => void;
  onChangePolygonSides: (sides: number) => void;
  onSelectStickerId: (id: string) => void;
  onImportImageFile: (file: File) => Promise<void>;
  onOpenIconGallery: () => void;
}

const HOVER_EXPAND_DELAY_MS = 3000;

export function ToolsPanel({
  activeTool,
  secondaryTool,
  activeWheelTarget,
  strokeColor,
  fillColor,
  strokeWidth,
  strokeStyle,
  dashLength,
  dashGap,
  brushLineCap,
  brushIntensity,
  featherBlur,
  polygonSides,
  selectedStickerId,
  onClose,
  onSelectWheelTarget,
  onSelectToolForWheel,
  onChangeStrokeColor,
  onChangeFillColor,
  onChangeStrokeWidth,
  onChangeStrokeStyle,
  onChangeDashLength,
  onChangeDashGap,
  onChangeBrushLineCap,
  onChangeBrushIntensity,
  onChangeFeatherBlur,
  onChangePolygonSides,
  onSelectStickerId,
  onImportImageFile,
  onOpenIconGallery,
}: ToolsPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const hoverTimerRef = useRef<number | null>(null);
  const [pinnedOpen, setPinnedOpen] = useState(false);
  const [hoverExpanded, setHoverExpanded] = useState(false);

  const { hoveredTool, cancelHide, scheduleHide, hidePreview, getItemProps } =
    useHoverPreview();

  const expanded = pinnedOpen || hoverExpanded;
  const wheelPreviewTool = activeWheelTarget === 'secondary' ? secondaryTool : activeTool;

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current !== null) {
        window.clearTimeout(hoverTimerRef.current);
      }
    };
  }, []);

  function handleRailMouseEnter() {
    if (pinnedOpen || hoverExpanded) return;
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
    }
    hoverTimerRef.current = window.setTimeout(() => {
      hoverTimerRef.current = null;
      setHoverExpanded(true);
    }, HOVER_EXPAND_DELAY_MS);
  }

  function handleRailMouseLeave() {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    setHoverExpanded(false);
    scheduleHide();
  }

  function handleItemClick(item: ToolMetadata) {
    hidePreview();
    if (item.kind !== 'tool') return;

    if (item.id === 'image') {
      onSelectToolForWheel('image');
      fileInputRef.current?.click();
      return;
    }

    if (item.id === 'icon-stamp') {
      onSelectToolForWheel('icon-stamp');
      onOpenIconGallery();
      return;
    }

    if (item.id === 'sticker' || item.id === 'polygon') {
      setPinnedOpen(true);
    }

    onSelectToolForWheel(item.id as ToolId);
  }

  return (
    <aside
      className={`${styles.panel} ${expanded ? styles.panelExpanded : styles.panelCollapsed}`}
      aria-label="Tools panel"
      data-expanded={expanded ? 'true' : 'false'}
      onMouseEnter={handleRailMouseEnter}
      onMouseLeave={handleRailMouseLeave}
    >
      <div className={styles.panelHeader}>
        {expanded ? <h2 className={styles.panelTitle}>Tools</h2> : null}
        <button
          type="button"
          className={styles.expandPinBtn}
          onClick={() => setPinnedOpen((v) => !v)}
          aria-label={expanded ? 'Collapse tools sidebar' : 'Expand tools sidebar'}
          title={
            expanded
              ? 'Collapse tools to slim icon rail'
              : 'Expand tools sidebar (or hover 3s)'
          }
        >
          {expanded ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
        </button>
        {expanded ? (
          <button
            type="button"
            className={styles.collapseBtn}
            onClick={onClose}
            aria-label="Close tools panel"
          >
            ✕
          </button>
        ) : null}
      </div>

      <DualToolWheel
        primaryTool={activeTool}
        secondaryTool={secondaryTool}
        activeWheelTarget={activeWheelTarget}
        strokeColor={strokeColor}
        fillColor={fillColor}
        compact={!expanded}
        onSelectWheelTarget={onSelectWheelTarget}
        onChangeStrokeColor={onChangeStrokeColor}
        onChangeFillColor={onChangeFillColor}
      />

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className={styles.hiddenFile}
        aria-label="Import image file"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            void onImportImageFile(file);
          }
          e.target.value = '';
        }}
      />

      <div className={styles.toolsScrollBody}>
        {LEFT_PANEL_CATEGORIES.map((category) => {
          const items = getToolsByCategory(category.id);
          return (
            <section key={category.id} className={styles.categoryGroup}>
              <h3 className={expanded ? styles.categoryHeading : styles.srOnly}>
                {category.label}
              </h3>
              <div className={expanded ? styles.iconGrid : styles.railColumn}>
                {items.map((item) => {
                  const isPrimary = activeTool === item.id;
                  const isSecondary = secondaryTool === item.id;
                  const hoverProps = getItemProps(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-label={item.name}
                      aria-pressed={isPrimary || isSecondary}
                      className={`${styles.toolBtn} ${
                        expanded ? styles.toolBtnExpanded : styles.toolBtnCompact
                      } ${isPrimary ? styles.toolBtnActive : ''} ${
                        isSecondary && !isPrimary ? styles.toolBtnSecondary : ''
                      }`}
                      onClick={() => handleItemClick(item)}
                      {...hoverProps}
                    >
                      <ToolIconGraphic id={item.id} />
                      {expanded ? (
                        <span className={styles.toolShort}>{item.shortLabel}</span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}

        {expanded ? (
          <>
            <ToolOptions
              activeTool={wheelPreviewTool}
              strokeWidth={strokeWidth}
              polygonSides={polygonSides}
              selectedStickerId={selectedStickerId}
              onChangeStrokeWidth={onChangeStrokeWidth}
              onChangePolygonSides={onChangePolygonSides}
              onSelectStickerId={onSelectStickerId}
              onTriggerImageImport={() => fileInputRef.current?.click()}
            />
            {wheelPreviewTool === 'icon-stamp' ? (
              <button
                type="button"
                className={styles.importActionBtn}
                onClick={onOpenIconGallery}
              >
                Browse 2,000+ Icons…
              </button>
            ) : null}
          </>
        ) : null}
      </div>

      <ToolHoverCard
        hovered={hoveredTool}
        brushLineCap={brushLineCap}
        brushIntensity={brushIntensity}
        featherBlur={featherBlur}
        strokeStyle={strokeStyle}
        dashLength={dashLength}
        dashGap={dashGap}
        fillColor={fillColor}
        onChangeBrushLineCap={onChangeBrushLineCap}
        onChangeBrushIntensity={onChangeBrushIntensity}
        onChangeFeatherBlur={onChangeFeatherBlur}
        onChangeStrokeStyle={onChangeStrokeStyle}
        onChangeDashLength={onChangeDashLength}
        onChangeDashGap={onChangeDashGap}
        onChangeFillColor={onChangeFillColor}
        onSwitchToPenMode={() => {
          hidePreview();
          onSelectToolForWheel('pen');
        }}
        onKeepOpen={cancelHide}
        onScheduleClose={scheduleHide}
      />
    </aside>
  );
}
