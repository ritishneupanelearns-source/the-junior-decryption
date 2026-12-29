import type { ToolId } from '../logic/paintTypes';
import { STICKER_CATALOG } from '../logic/stickerCatalog';
import styles from './ToolsPanel.module.css';

interface ToolOptionsProps {
  activeTool: ToolId;
  strokeWidth: number;
  polygonSides: number;
  selectedStickerId: string;
  onChangeStrokeWidth: (width: number) => void;
  onChangePolygonSides: (sides: number) => void;
  onSelectStickerId: (id: string) => void;
  onTriggerImageImport: () => void;
}

export function ToolOptions({
  activeTool,
  strokeWidth,
  polygonSides,
  selectedStickerId,
  onChangeStrokeWidth,
  onChangePolygonSides,
  onSelectStickerId,
  onTriggerImageImport,
}: ToolOptionsProps) {
  return (
    <div className={styles.optionsBlock}>
      {/* Contextual: Line / Brush Size */}
      <div className={styles.optionGroup}>
        <label className={styles.sectionLabel} htmlFor="paint-stroke-width">
          Tip Size: {strokeWidth}px
        </label>
        <input
          id="paint-stroke-width"
          type="range"
          min={2}
          max={28}
          value={strokeWidth}
          onChange={(e) => onChangeStrokeWidth(Number(e.target.value))}
          className={styles.slider}
        />
      </div>

      {/* Contextual: Polygon sides */}
      {activeTool === 'polygon' ? (
        <div className={styles.optionGroup}>
          <label className={styles.sectionLabel} htmlFor="paint-polygon-sides">
            Polygon Sides: {polygonSides}
          </label>
          <input
            id="paint-polygon-sides"
            type="range"
            min={3}
            max={10}
            value={polygonSides}
            onChange={(e) => onChangePolygonSides(Number(e.target.value))}
            className={styles.slider}
          />
        </div>
      ) : null}

      {/* Contextual: Sticker chooser */}
      {activeTool === 'sticker' ? (
        <div className={styles.optionGroup}>
          <span className={styles.sectionLabel}>Pick Sticker</span>
          <div className={styles.stickerGrid}>
            {STICKER_CATALOG.map((sticker) => (
              <button
                key={sticker.id}
                type="button"
                className={`${styles.stickerBtn} ${selectedStickerId === sticker.id ? styles.toolBtnActive : ''}`}
                onClick={() => onSelectStickerId(sticker.id)}
                title={sticker.title}
                aria-label={`Sticker ${sticker.title}`}
                aria-pressed={selectedStickerId === sticker.id}
              >
                {sticker.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {/* Contextual: Text or Image hint */}
      {activeTool === 'text' ? (
        <p className={styles.contextHint}>
          Click the canvas to write text, or double-click existing text to edit.
        </p>
      ) : null}

      {activeTool === 'image' ? (
        <button
          type="button"
          className={styles.importActionBtn}
          onClick={onTriggerImageImport}
        >
          Choose Image…
        </button>
      ) : null}
    </div>
  );
}
