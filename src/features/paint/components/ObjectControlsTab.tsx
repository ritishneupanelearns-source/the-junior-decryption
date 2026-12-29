import type { AlignMode } from '../logic/groupOperations';
import type {
  BrushCapKind,
  BrushKind,
  SceneObject,
  StrokeStyleKind,
  ToolId,
  WheelSlotTarget,
} from '../logic/paintTypes';
import { STICKER_CATALOG } from '../logic/stickerCatalog';
import { getToolsByCategory } from '../logic/toolRegistry';
import type { ObjectPropertyPatch } from '../slice/paintSlice';
import { ObjectThumbnail } from './ObjectThumbnail';
import { ToolIconGraphic } from './ToolIconGraphic';
import styles from './RightStudioPanel.module.css';

interface ObjectControlsTabProps {
  activeTool: ToolId;
  secondaryTool: ToolId;
  activeWheelTarget: WheelSlotTarget;
  selectedObjects: readonly SceneObject[];
  hasSelectedGroup: boolean;
  strokeWidth: number;
  onSelectToolForWheel: (tool: ToolId) => void;
  onDuplicate: () => void;
  onGroup: () => void;
  onCombine: () => void;
  onUngroup: () => void;
  onBringToFront: () => void;
  onPushToBack: () => void;
  onReflect: (axis: 'horizontal' | 'vertical') => void;
  onAlign: (mode: AlignMode) => void;
  onDelete: () => void;
  onUpdateObject: (id: string, patch: ObjectPropertyPatch) => void;
  onEnterGroup: (groupId: string) => void;
  onOpenAnimationsTab: () => void;
  onChangeDefaultStrokeWidth: (width: number) => void;
}

const BRUSH_KIND_OPTIONS: readonly { id: BrushKind; label: string }[] = [
  { id: 'solid', label: 'Solid' },
  { id: 'rainbow', label: 'Rainbow' },
  { id: 'glow', label: 'Glow' },
  { id: 'dotted', label: 'Dotted' },
];

const LINE_STYLE_OPTIONS: readonly { id: StrokeStyleKind; label: string }[] = [
  { id: 'solid', label: 'Solid' },
  { id: 'dashed', label: 'Dashed' },
  { id: 'dotted', label: 'Dotted' },
];

const CAP_OPTIONS: readonly { id: BrushCapKind; label: string }[] = [
  { id: 'round', label: 'Rounded' },
  { id: 'butt', label: 'Pointy' },
  { id: 'oval', label: 'Oval' },
];

const OBJECT_TYPE_LABELS: Record<SceneObject['type'], string> = {
  stroke: 'Freehand / Pen Stroke',
  shape: 'Vector Shape',
  text: 'Text Box',
  sticker: 'Sticker',
  image: 'Imported Image',
  icon: 'Vector Icon',
  'fill-region': 'Color Fill Layer',
  group: 'Group',
  combined: 'Combined Layer',
};

export function ObjectControlsTab({
  activeTool,
  secondaryTool,
  activeWheelTarget,
  selectedObjects,
  hasSelectedGroup,
  strokeWidth,
  onSelectToolForWheel,
  onDuplicate,
  onGroup,
  onCombine,
  onUngroup,
  onBringToFront,
  onPushToBack,
  onReflect,
  onAlign,
  onDelete,
  onUpdateObject,
  onEnterGroup,
  onOpenAnimationsTab,
  onChangeDefaultStrokeWidth,
}: ObjectControlsTabProps) {
  const editItems = getToolsByCategory('edit');
  const editPointerTools = editItems.filter((item) => item.kind === 'tool');
  const selectedCount = selectedObjects.length;
  const primary = selectedObjects[0];

  return (
    <div className={styles.tabBody}>
      {/* Upgraded Edit Toolset (moved from left panel) */}
      <section className={styles.cardSection} aria-label="Edit tools">
        <div className={styles.sectionHeaderRow}>
          <h3 className={styles.sectionHeading}>Edit Tools</h3>
          <span className={styles.miniHint}>
            Sets {activeWheelTarget === 'secondary' ? 'Right-Click' : 'Left-Click'}
          </span>
        </div>
        <div className={styles.editToolGrid}>
          {editPointerTools.map((tool) => {
            const isPrimary = activeTool === tool.id;
            const isSecondary = secondaryTool === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                className={`${styles.editToolBtn} ${
                  isPrimary ? styles.editToolBtnActive : ''
                } ${isSecondary && !isPrimary ? styles.editToolBtnSecondary : ''}`}
                onClick={() => onSelectToolForWheel(tool.id as ToolId)}
                aria-label={tool.name}
                aria-pressed={isPrimary || isSecondary}
                title={tool.description}
              >
                <ToolIconGraphic id={tool.id} />
                <span>{tool.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Arrange, Flip & Layer Actions */}
      <section className={styles.cardSection} aria-label="Edit actions">
        <h3 className={styles.sectionHeading}>Edit &amp; Arrange</h3>
        <div className={styles.actionGrid}>
          <button
            type="button"
            className={styles.actionBtn}
            disabled={selectedCount === 0}
            onClick={onDuplicate}
            title="Duplicate selected (Ctrl+D)"
          >
            ⧉ Duplicate
          </button>
          <button
            type="button"
            className={styles.actionBtn}
            disabled={selectedCount < 2}
            onClick={onGroup}
            title="Group selected layers (Ctrl+G)"
          >
            ⊞ Group
          </button>
          <button
            type="button"
            className={styles.actionBtn}
            disabled={selectedCount < 2}
            onClick={onCombine}
            title="Combine 2+ layers into 1 single layer"
          >
            ◈ Combine
          </button>
          <button
            type="button"
            className={styles.actionBtn}
            disabled={!hasSelectedGroup}
            onClick={onUngroup}
            title="Ungroup selected group"
          >
            ⊟ Ungroup
          </button>
          <button
            type="button"
            className={styles.actionBtn}
            disabled={selectedCount === 0}
            onClick={onBringToFront}
            title="Bring selected layers to front"
          >
            ⬆ To Front
          </button>
          <button
            type="button"
            className={styles.actionBtn}
            disabled={selectedCount === 0}
            onClick={onPushToBack}
            title="Push selected layers to back"
          >
            ⬇ To Back
          </button>
          <button
            type="button"
            className={styles.actionBtn}
            disabled={selectedCount === 0}
            onClick={() => onReflect('horizontal')}
            title="Mirror left-right"
          >
            ↔ Reflect H
          </button>
          <button
            type="button"
            className={styles.actionBtn}
            disabled={selectedCount === 0}
            onClick={() => onReflect('vertical')}
            title="Mirror top-bottom"
          >
            ↕ Reflect V
          </button>
          <button
            type="button"
            className={`${styles.actionBtn} ${styles.dangerBtn}`}
            disabled={selectedCount === 0}
            onClick={onDelete}
            title="Delete selected objects (Delete)"
          >
            🗑 Delete
          </button>
        </div>

        {selectedCount >= 2 ? (
          <div className={styles.actionGrid}>
            <button
              type="button"
              className={styles.actionBtn}
              onClick={() => onAlign('left')}
            >
              ⫷ Align L
            </button>
            <button
              type="button"
              className={styles.actionBtn}
              onClick={() => onAlign('centerX')}
            >
              ↔ Center X
            </button>
            <button
              type="button"
              className={styles.actionBtn}
              onClick={() => onAlign('right')}
            >
              ⫸ Align R
            </button>
            <button
              type="button"
              className={styles.actionBtn}
              onClick={() => onAlign('top')}
            >
              ⫯ Align T
            </button>
            <button
              type="button"
              className={styles.actionBtn}
              onClick={() => onAlign('centerY')}
            >
              ↕ Middle Y
            </button>
            <button
              type="button"
              className={styles.actionBtn}
              onClick={() => onAlign('bottom')}
            >
              ⫰ Align B
            </button>
          </div>
        ) : null}
      </section>

      {/* Dynamic Selected Object Properties */}
      <section className={styles.cardSection} aria-label="Object properties">
        <div className={styles.sectionHeaderRow}>
          <h3 className={styles.sectionHeading}>Object Controls</h3>
          {primary ? (
            <button
              type="button"
              className={styles.quickLinkBtn}
              onClick={onOpenAnimationsTab}
            >
              Animate ✦
            </button>
          ) : null}
        </div>

        {!primary ? (
          <div className={styles.emptyCard}>
            <p className={styles.emptyNote}>
              Select any object on the canvas or in <strong>Layers</strong> to inspect and
              edit all of its controls here.
            </p>
            <label className={styles.fieldRow}>
              <span className={styles.fieldLabel}>
                Default Line Size: {strokeWidth}px
              </span>
              <input
                type="range"
                min={2}
                max={28}
                value={strokeWidth}
                onChange={(e) => onChangeDefaultStrokeWidth(Number(e.target.value))}
                className={styles.slider}
              />
            </label>
          </div>
        ) : (
          <div className={styles.propStack}>
            {/* Header + Editable Name */}
            <div className={styles.objIdentityRow}>
              <ObjectThumbnail object={primary} />
              <div className={styles.objIdentityFields}>
                <span className={styles.typeChip}>
                  {OBJECT_TYPE_LABELS[primary.type]}
                  {selectedCount > 1 ? ` (+${selectedCount - 1} more)` : ''}
                </span>
                <input
                  type="text"
                  aria-label="Object name"
                  value={primary.name}
                  onChange={(e) => onUpdateObject(primary.id, { name: e.target.value })}
                  className={styles.textInput}
                />
              </div>
            </div>

            {/* Position & Transform */}
            <div className={styles.twoColGrid}>
              <label className={styles.numField}>
                <span className={styles.fieldLabel}>X</span>
                <input
                  type="number"
                  aria-label="Object X position"
                  value={Math.round(primary.transform.x)}
                  onChange={(e) =>
                    onUpdateObject(primary.id, { x: Number(e.target.value) })
                  }
                  className={styles.numInput}
                />
              </label>
              <label className={styles.numField}>
                <span className={styles.fieldLabel}>Y</span>
                <input
                  type="number"
                  aria-label="Object Y position"
                  value={Math.round(primary.transform.y)}
                  onChange={(e) =>
                    onUpdateObject(primary.id, { y: Number(e.target.value) })
                  }
                  className={styles.numInput}
                />
              </label>
              <label className={styles.numField}>
                <span className={styles.fieldLabel}>Scale X (%)</span>
                <input
                  type="number"
                  step={10}
                  aria-label="Object horizontal scale percent"
                  value={Math.round(primary.transform.scaleX * 100)}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    if (v !== 0) onUpdateObject(primary.id, { scaleX: v / 100 });
                  }}
                  className={styles.numInput}
                />
              </label>
              <label className={styles.numField}>
                <span className={styles.fieldLabel}>Scale Y (%)</span>
                <input
                  type="number"
                  step={10}
                  aria-label="Object vertical scale percent"
                  value={Math.round(primary.transform.scaleY * 100)}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    if (v !== 0) onUpdateObject(primary.id, { scaleY: v / 100 });
                  }}
                  className={styles.numInput}
                />
              </label>
            </div>

            <div className={styles.twoColGrid}>
              <label className={styles.fieldRow}>
                <span className={styles.fieldLabel}>
                  Rotation: {Math.round(primary.transform.rotation)}°
                </span>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  value={Math.round(primary.transform.rotation)}
                  aria-label="Object rotation degrees"
                  onChange={(e) =>
                    onUpdateObject(primary.id, { rotation: Number(e.target.value) })
                  }
                  className={styles.slider}
                />
              </label>
              <label className={styles.fieldRow}>
                <span className={styles.fieldLabel}>
                  Opacity: {Math.round(primary.transform.opacity * 100)}%
                </span>
                <input
                  type="range"
                  min={10}
                  max={100}
                  value={Math.round(primary.transform.opacity * 100)}
                  aria-label="Object opacity percent"
                  onChange={(e) =>
                    onUpdateObject(primary.id, { opacity: Number(e.target.value) / 100 })
                  }
                  className={styles.slider}
                />
              </label>
            </div>

            {/* Style Controls for Non-Group Objects */}
            {primary.type !== 'group' ? (
              <div className={styles.styleControlsBox}>
                <div className={styles.inlineColors}>
                  <label className={styles.colorField}>
                    <span className={styles.fieldLabel}>Outline</span>
                    <input
                      type="color"
                      aria-label="Selected object outline color"
                      value={primary.style.stroke}
                      onChange={(e) =>
                        onUpdateObject(primary.id, { stroke: e.target.value })
                      }
                      className={styles.panelColorInput}
                    />
                  </label>
                  {primary.type === 'shape' ||
                  (primary.type === 'stroke' && primary.isClosed) ||
                  primary.type === 'combined' ||
                  primary.type === 'icon' ||
                  primary.type === 'fill-region' ? (
                    <div className={styles.fillInlinePair}>
                      <label className={styles.colorField}>
                        <span className={styles.fieldLabel}>Fill</span>
                        <input
                          type="color"
                          aria-label="Selected object fill color"
                          value={primary.style.fill ?? '#c4a6fa'}
                          onChange={(e) =>
                            onUpdateObject(primary.id, { fill: e.target.value })
                          }
                          className={styles.panelColorInput}
                        />
                      </label>
                      <button
                        type="button"
                        className={styles.clearFillBtn}
                        onClick={() => onUpdateObject(primary.id, { fill: null })}
                      >
                        No Fill
                      </button>
                    </div>
                  ) : null}
                </div>

                <label className={styles.fieldRow}>
                  <span className={styles.fieldLabel}>
                    Line Thickness: {primary.style.strokeWidth}px
                  </span>
                  <input
                    type="range"
                    min={1}
                    max={36}
                    value={primary.style.strokeWidth}
                    aria-label="Selected object line thickness"
                    onChange={(e) =>
                      onUpdateObject(primary.id, { strokeWidth: Number(e.target.value) })
                    }
                    className={styles.slider}
                  />
                </label>

                {primary.type === 'stroke' ||
                primary.type === 'shape' ||
                primary.type === 'combined' ? (
                  <>
                    <span className={styles.fieldLabel}>Line Style</span>
                    <div className={styles.chipBtnRow}>
                      {LINE_STYLE_OPTIONS.map((ls) => (
                        <button
                          key={ls.id}
                          type="button"
                          className={`${styles.choiceChip} ${
                            (primary.style.strokeStyle ?? 'solid') === ls.id
                              ? styles.choiceChipActive
                              : ''
                          }`}
                          onClick={() =>
                            onUpdateObject(primary.id, { strokeStyle: ls.id })
                          }
                        >
                          {ls.label}
                        </button>
                      ))}
                    </div>

                    {(primary.style.strokeStyle ?? 'solid') !== 'solid' ? (
                      <div className={styles.twoColGrid}>
                        <label className={styles.fieldRow}>
                          <span className={styles.fieldLabel}>
                            Dash Size: {primary.style.dashLength ?? 12}px
                          </span>
                          <input
                            type="range"
                            min={2}
                            max={36}
                            value={primary.style.dashLength ?? 12}
                            onChange={(e) =>
                              onUpdateObject(primary.id, {
                                dashLength: Number(e.target.value),
                              })
                            }
                            className={styles.slider}
                          />
                        </label>
                        <label className={styles.fieldRow}>
                          <span className={styles.fieldLabel}>
                            Dot Gap: {primary.style.dashGap ?? 8}px
                          </span>
                          <input
                            type="range"
                            min={2}
                            max={36}
                            value={primary.style.dashGap ?? 8}
                            onChange={(e) =>
                              onUpdateObject(primary.id, {
                                dashGap: Number(e.target.value),
                              })
                            }
                            className={styles.slider}
                          />
                        </label>
                      </div>
                    ) : null}

                    <span className={styles.fieldLabel}>Corner Rounding / Nib</span>
                    <div className={styles.chipBtnRow}>
                      {CAP_OPTIONS.map((cap) => (
                        <button
                          key={cap.id}
                          type="button"
                          className={`${styles.choiceChip} ${
                            (primary.style.lineCap ?? 'round') === cap.id
                              ? styles.choiceChipActive
                              : ''
                          }`}
                          onClick={() => onUpdateObject(primary.id, { lineCap: cap.id })}
                        >
                          {cap.label}
                        </button>
                      ))}
                    </div>

                    <label className={styles.fieldRow}>
                      <span className={styles.fieldLabel}>
                        Edge Fade: {primary.style.featherBlur ?? 0}px
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={24}
                        value={primary.style.featherBlur ?? 0}
                        onChange={(e) =>
                          onUpdateObject(primary.id, {
                            featherBlur: Number(e.target.value),
                          })
                        }
                        className={styles.slider}
                      />
                    </label>
                  </>
                ) : null}
              </div>
            ) : null}

            {/* Type-Specific Controls */}
            {primary.type === 'stroke' ? (
              <div className={styles.typeSpecificBox}>
                <span className={styles.fieldLabel}>Brush Effect</span>
                <div className={styles.chipBtnRow}>
                  {BRUSH_KIND_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`${styles.choiceChip} ${
                        primary.style.brushKind === opt.id ? styles.choiceChipActive : ''
                      }`}
                      onClick={() => onUpdateObject(primary.id, { brushKind: opt.id })}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <label className={styles.checkboxRow}>
                  <input
                    type="checkbox"
                    checked={primary.isClosed}
                    onChange={(e) =>
                      onUpdateObject(primary.id, { isClosed: e.target.checked })
                    }
                    className={styles.checkboxInput}
                  />
                  <span>Closed Loop (enables Fill)</span>
                </label>
              </div>
            ) : null}

            {primary.type === 'shape' && primary.shapeKind === 'polygon' ? (
              <div className={styles.typeSpecificBox}>
                <label className={styles.fieldRow}>
                  <span className={styles.fieldLabel}>
                    Polygon Corners: {primary.sides ?? 6}
                  </span>
                  <input
                    type="range"
                    min={3}
                    max={12}
                    value={primary.sides ?? 6}
                    onChange={(e) =>
                      onUpdateObject(primary.id, {
                        polygonSides: Number(e.target.value),
                      })
                    }
                    className={styles.slider}
                  />
                </label>
              </div>
            ) : null}

            {primary.type === 'text' ? (
              <div className={styles.typeSpecificBox}>
                <label className={styles.fieldRow}>
                  <span className={styles.fieldLabel}>Text Content</span>
                  <textarea
                    rows={2}
                    value={primary.text}
                    aria-label="Edit text content"
                    onChange={(e) => onUpdateObject(primary.id, { text: e.target.value })}
                    className={styles.textArea}
                  />
                </label>
                <label className={styles.fieldRow}>
                  <span className={styles.fieldLabel}>
                    Font Size: {primary.fontSize}px
                  </span>
                  <input
                    type="range"
                    min={12}
                    max={96}
                    value={primary.fontSize}
                    onChange={(e) =>
                      onUpdateObject(primary.id, { fontSize: Number(e.target.value) })
                    }
                    className={styles.slider}
                  />
                </label>
              </div>
            ) : null}

            {primary.type === 'sticker' ? (
              <div className={styles.typeSpecificBox}>
                <span className={styles.fieldLabel}>Swap Sticker</span>
                <div className={styles.stickerMiniGrid}>
                  {STICKER_CATALOG.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      className={`${styles.stickerMiniBtn} ${
                        primary.stickerId === st.id ? styles.choiceChipActive : ''
                      }`}
                      onClick={() =>
                        onUpdateObject(primary.id, {
                          stickerId: st.id,
                          stickerLabel: st.label,
                          name: st.title,
                        })
                      }
                      aria-label={`Change sticker to ${st.title}`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
                <label className={styles.fieldRow}>
                  <span className={styles.fieldLabel}>
                    Sticker Size: {primary.size}px
                  </span>
                  <input
                    type="range"
                    min={24}
                    max={180}
                    value={primary.size}
                    onChange={(e) =>
                      onUpdateObject(primary.id, { stickerSize: Number(e.target.value) })
                    }
                    className={styles.slider}
                  />
                </label>
              </div>
            ) : null}

            {primary.type === 'image' ? (
              <div className={styles.typeSpecificBox}>
                <span className={styles.miniHint}>
                  Dimensions: {Math.round(primary.width)} × {Math.round(primary.height)}{' '}
                  px
                </span>
              </div>
            ) : null}

            {primary.type === 'icon' ? (
              <div className={styles.typeSpecificBox}>
                <label className={styles.fieldRow}>
                  <span className={styles.fieldLabel}>Icon Size: {primary.size}px</span>
                  <input
                    type="range"
                    min={24}
                    max={220}
                    value={primary.size}
                    onChange={(e) =>
                      onUpdateObject(primary.id, { iconSize: Number(e.target.value) })
                    }
                    className={styles.slider}
                  />
                </label>
              </div>
            ) : null}

            {primary.type === 'fill-region' ? (
              <div className={styles.typeSpecificBox}>
                <span className={styles.miniHint}>
                  Enclosed Paint Fill ({Math.round(primary.width)} ×{' '}
                  {Math.round(primary.height)} px)
                </span>
              </div>
            ) : null}

            {primary.type === 'group' ? (
              <div className={styles.typeSpecificBox}>
                <span className={styles.miniHint}>
                  Contains {primary.childIds.length} separate child object
                  {primary.childIds.length === 1 ? '' : 's'}.
                </span>
                <button
                  type="button"
                  className={styles.primaryWideBtn}
                  onClick={() => onEnterGroup(primary.id)}
                >
                  Open Group to Edit Children
                </button>
              </div>
            ) : null}

            {primary.type === 'combined' ? (
              <div className={styles.typeSpecificBox}>
                <span className={styles.miniHint}>
                  Combined layer ({primary.parts.length} merged shape
                  {primary.parts.length === 1 ? '' : 's'}). Moves &amp; animates as 1
                  layer!
                </span>
              </div>
            ) : null}
          </div>
        )}
      </section>
    </div>
  );
}
