import { useEffect, useRef, useState } from 'react';
import type {
  CanvasContextMenuState,
  PenDrawPreview,
} from '../hooks/useCanvasPointerController';
import type {
  DraftPathState,
  PathHandleDragTarget,
} from '../hooks/useMotionPathController';
import type {
  GroupObject,
  PathNode,
  Point,
  SceneSnapshot,
  ToolId,
  TransformHandleKind,
  ViewportState,
} from '../logic/paintTypes';
import type { OnionGhostFrame } from '../logic/timelineEvaluator';
import type { ToolDraft } from '../logic/tools/toolTypes';
import { worldToScreen } from '../logic/viewport';
import { getCachedImage } from '../render/assetStore';
import { renderPaintScene } from '../render/canvasRenderer';
import type { PathCreationMode, TextEditorTarget } from '../slice/paintSlice';
import { CanvasContextMenu } from './CanvasContextMenu';
import { MotionPathOverlay } from './MotionPathOverlay';
import { SelectionOverlay } from './SelectionOverlay';
import { TextEditOverlay } from './TextEditOverlay';
import styles from './VectorCanvas.module.css';

interface VectorCanvasProps {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  scene: SceneSnapshot;
  selectedIds: readonly string[];
  hasSelectedGroup: boolean;
  enteredGroupId: string | null;
  groupBreadcrumbs: readonly GroupObject[];
  viewport: ViewportState;
  activeTool: ToolId;
  strokeColor: string;
  editingText: TextEditorTarget | null;
  draft: ToolDraft;
  penPreview: PenDrawPreview | null;
  contextMenu: CanvasContextMenuState | null;
  playbackOverrides?: Record<string, import('../logic/paintTypes').ObjectTransform>;
  glowById?: Record<string, number>;
  onionFrames?: readonly OnionGhostFrame[];
  isPlaying?: boolean;
  onFinishPenCurve: (closed?: boolean) => void;
  onCancelPenCurve: () => void;
  activePathStepId: string | null;
  pathCreationMode: PathCreationMode | null;
  draftPath: DraftPathState | null;
  penNodes: readonly PathNode[];
  penCursorRel: Point | null;
  freehandWorldPoints: readonly Point[];
  onStartPathHandleDrag: (
    stepId: string,
    target: PathHandleDragTarget,
    event: React.PointerEvent<Element>,
  ) => void;
  onRemovePathNode: (stepId: string, nodeIndex: number) => void;
  onFinishPenPath: () => void;
  onCancelPathCreation: () => void;
  onPointerDown: (event: React.PointerEvent<HTMLCanvasElement>) => void;
  onPointerMove: (event: React.PointerEvent<HTMLCanvasElement>) => void;
  onPointerUp: (event: React.PointerEvent<HTMLCanvasElement>) => void;
  onContextMenu: (event: React.MouseEvent<HTMLElement>) => void;
  onHandlePointerDown: (
    handle: TransformHandleKind,
    event: React.PointerEvent<Element>,
  ) => void;
  onDoubleClick: (event: React.MouseEvent<HTMLCanvasElement>) => void;
  onWheel: (event: React.WheelEvent<HTMLCanvasElement>) => void;
  onEnterGroup: (groupId: string | null) => void;
  onExitGroup: () => void;
  onCommitText: (text: string, worldPoint: Point, existingId: string | null) => void;
  onCancelText: () => void;
  onCloseContextMenu: () => void;
  onBringToFront: () => void;
  onPushToBack: () => void;
  onReflectHorizontal: () => void;
  onReflectVertical: () => void;
  onOpenControls: () => void;
  onDuplicate: () => void;
  onGroup: () => void;
  onCombine: () => void;
  onUngroup: () => void;
  onDelete: () => void;
}

const TOOL_CURSORS: Partial<Record<ToolId, string>> = {
  select: 'default',
  move: 'move',
  resize: 'nwse-resize',
  rotate: 'grab',
  lasso: 'crosshair',
  hand: 'grab',
  eraser: 'cell',
  fill: 'pointer',
  eyedropper: 'crosshair',
  text: 'text',
  sticker: 'copy',
  brush: 'crosshair',
  pencil: 'crosshair',
  line: 'crosshair',
  arrow: 'crosshair',
  rect: 'crosshair',
  circle: 'crosshair',
  star: 'crosshair',
  polygon: 'crosshair',
};

export function VectorCanvas({
  canvasRef,
  scene,
  selectedIds,
  hasSelectedGroup,
  enteredGroupId,
  groupBreadcrumbs,
  viewport,
  activeTool,
  strokeColor,
  editingText,
  draft,
  penPreview,
  contextMenu,
  playbackOverrides,
  glowById,
  onionFrames,
  isPlaying = false,
  onFinishPenCurve,
  onCancelPenCurve,
  activePathStepId,
  pathCreationMode,
  draftPath,
  penNodes,
  penCursorRel,
  freehandWorldPoints,
  onStartPathHandleDrag,
  onRemovePathNode,
  onFinishPenPath,
  onCancelPathCreation,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onContextMenu,
  onHandlePointerDown,
  onDoubleClick,
  onWheel,
  onEnterGroup,
  onExitGroup,
  onCommitText,
  onCancelText,
  onCloseContextMenu,
  onBringToFront,
  onPushToBack,
  onReflectHorizontal,
  onReflectVertical,
  onOpenControls,
  onDuplicate,
  onGroup,
  onCombine,
  onUngroup,
  onDelete,
}: VectorCanvasProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [canvasSize, setCanvasSize] = useState({ width: 800, height: 520 });
  const [imageLoadVersion, setImageLoadVersion] = useState(0);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    const updateSize = () => {
      const rect = wrapper.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setCanvasSize({
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        });
      }
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(wrapper);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(canvasSize.width * dpr));
    canvas.height = Math.max(1, Math.round(canvasSize.height * dpr));

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderPaintScene(ctx, canvasSize.width, canvasSize.height, scene, {
      viewport,
      transformOverrides:
        playbackOverrides ??
        (draft.kind === 'transformPreview' ? draft.overrides : undefined),
      glowById,
      onionFrames: isPlaying ? undefined : onionFrames,
      previewObject: draft.kind === 'previewObject' ? draft.object : null,
      marqueeRect: draft.kind === 'marquee' ? draft.rect : null,
      lassoPoints: draft.kind === 'lasso' ? draft.points : null,
      eraseHighlightIds: draft.kind === 'eraseHighlight' ? draft.targetIds : null,
      eraserBrushPreview:
        draft.kind === 'eraserPreview'
          ? { points: draft.points, radius: draft.radius }
          : null,
      enteredGroupId: isPlaying ? null : enteredGroupId,
      imageLookup: (dataUrl) =>
        getCachedImage(dataUrl, () => setImageLoadVersion((v) => v + 1)),
    });
    ctx.restore();
  }, [
    canvasRef,
    canvasSize,
    draft,
    enteredGroupId,
    glowById,
    imageLoadVersion,
    isPlaying,
    onionFrames,
    playbackOverrides,
    scene,
    viewport,
  ]);

  const cursor = pathCreationMode
    ? 'crosshair'
    : (TOOL_CURSORS[activeTool] ?? 'crosshair');
  const editingObj = editingText?.objectId
    ? scene.objectsById[editingText.objectId]
    : undefined;
  const initialEditText = editingObj && editingObj.type === 'text' ? editingObj.text : '';

  return (
    <div ref={wrapperRef} className={styles.canvasWrapper} onContextMenu={onContextMenu}>
      {groupBreadcrumbs.length > 0 ? (
        <div className={styles.groupBar} role="region" aria-label="Group navigation">
          <button
            type="button"
            className={styles.crumbBtn}
            onClick={() => onEnterGroup(null)}
          >
            Canvas
          </button>
          {groupBreadcrumbs.map((grp, idx) => (
            <span key={grp.id} className={styles.crumbItem}>
              <span aria-hidden="true">/</span>
              <button
                type="button"
                className={styles.crumbBtn}
                disabled={idx === groupBreadcrumbs.length - 1}
                onClick={() => onEnterGroup(grp.id)}
              >
                {grp.name}
              </button>
            </span>
          ))}
          <button type="button" className={styles.exitGroupBtn} onClick={onExitGroup}>
            Done Editing Group (Esc)
          </button>
        </div>
      ) : null}

      <canvas
        ref={canvasRef}
        className={styles.canvas}
        style={{ cursor }}
        aria-label="Drawing and animation canvas"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onDoubleClick={onDoubleClick}
        onWheel={onWheel}
      />

      {!isPlaying && !pathCreationMode ? (
        <SelectionOverlay
          scene={scene}
          selectedIds={selectedIds}
          enteredGroupId={enteredGroupId}
          viewport={viewport}
          draft={draft}
          interactiveHandles={selectedIds.length > 0}
          onHandlePointerDown={onHandlePointerDown}
        />
      ) : null}

      {penPreview && penPreview.nodes.length > 0 ? (
        <>
          <div
            className={styles.pathModeBanner}
            role="region"
            aria-label="Pen curve drawing"
          >
            <span>
              Pen Curve: Click points &amp; drag handles ({penPreview.nodes.length} pt
              {penPreview.nodes.length === 1 ? '' : 's'})
            </span>
            <button
              type="button"
              className={styles.pathDoneBtn}
              disabled={penPreview.nodes.length < 2}
              onClick={() => onFinishPenCurve(false)}
            >
              Finish Line
            </button>
            <button
              type="button"
              className={styles.pathDoneBtn}
              disabled={penPreview.nodes.length < 3}
              onClick={() => onFinishPenCurve(true)}
            >
              Close Shape
            </button>
            <button
              type="button"
              className={styles.pathCancelBtn}
              onClick={onCancelPenCurve}
            >
              Cancel
            </button>
          </div>
          <svg className={styles.overlaySvg} aria-hidden="true">
            {penPreview.nodes.map((node, idx) => {
              const sPt = worldToScreen(node.anchor, viewport);
              const prev = idx > 0 ? penPreview.nodes[idx - 1] : null;
              const prevScreen = prev ? worldToScreen(prev.anchor, viewport) : null;
              const c1 = prev?.outHandle
                ? worldToScreen(prev.outHandle, viewport)
                : prevScreen;
              const c2 = node.inHandle ? worldToScreen(node.inHandle, viewport) : sPt;
              const outS = node.outHandle
                ? worldToScreen(node.outHandle, viewport)
                : null;
              const inS = node.inHandle ? worldToScreen(node.inHandle, viewport) : null;
              return (
                <g key={`pen_prev_${idx}`}>
                  {prevScreen && c1 ? (
                    <path
                      d={`M ${prevScreen.x} ${prevScreen.y} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${sPt.x} ${sPt.y}`}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={2.5}
                    />
                  ) : null}
                  {outS ? (
                    <line
                      x1={sPt.x}
                      y1={sPt.y}
                      x2={outS.x}
                      y2={outS.y}
                      stroke="#0ea5e9"
                      strokeWidth={1.4}
                    />
                  ) : null}
                  {inS ? (
                    <line
                      x1={sPt.x}
                      y1={sPt.y}
                      x2={inS.x}
                      y2={inS.y}
                      stroke="#0ea5e9"
                      strokeWidth={1.4}
                    />
                  ) : null}
                  <circle
                    cx={sPt.x}
                    cy={sPt.y}
                    r={idx === 0 ? 6 : 4.5}
                    fill={idx === 0 ? '#16a34a' : '#ffffff'}
                    stroke="#6b35c4"
                    strokeWidth={2}
                  />
                </g>
              );
            })}
            {penPreview.cursorWorld && penPreview.nodes[penPreview.nodes.length - 1]
              ? (() => {
                  const lastPt = worldToScreen(
                    penPreview.nodes[penPreview.nodes.length - 1]!.anchor,
                    viewport,
                  );
                  const curPt = worldToScreen(penPreview.cursorWorld, viewport);
                  return (
                    <line
                      x1={lastPt.x}
                      y1={lastPt.y}
                      x2={curPt.x}
                      y2={curPt.y}
                      stroke="#7c3aed"
                      strokeWidth={1.8}
                      strokeDasharray="5 4"
                    />
                  );
                })()
              : null}
          </svg>
        </>
      ) : null}

      {!isPlaying ? (
        <MotionPathOverlay
          scene={scene}
          selectedIds={selectedIds}
          activePathStepId={activePathStepId}
          pathCreationMode={pathCreationMode}
          draftPath={draftPath}
          penNodes={penNodes}
          penCursorRel={penCursorRel}
          freehandWorldPoints={freehandWorldPoints}
          viewport={viewport}
          onStartHandleDrag={onStartPathHandleDrag}
          onRemoveNode={onRemovePathNode}
          onFinishPenPath={onFinishPenPath}
          onCancelPathCreation={onCancelPathCreation}
        />
      ) : null}

      {editingText ? (
        <TextEditOverlay
          key={`${editingText.objectId ?? 'new'}_${editingText.worldPoint.x}_${editingText.worldPoint.y}`}
          worldPoint={editingText.worldPoint}
          initialText={initialEditText}
          existingId={editingText.objectId}
          viewport={viewport}
          strokeColor={strokeColor}
          onCommit={onCommitText}
          onCancel={onCancelText}
        />
      ) : null}

      {contextMenu && !isPlaying ? (
        <CanvasContextMenu
          screenX={contextMenu.screenX}
          screenY={contextMenu.screenY}
          containerWidth={canvasSize.width}
          containerHeight={canvasSize.height}
          selectedCount={selectedIds.length}
          hasSelectedGroup={hasSelectedGroup}
          targetName={
            contextMenu.targetId
              ? (scene.objectsById[contextMenu.targetId]?.name ?? null)
              : selectedIds[0]
                ? (scene.objectsById[selectedIds[0]]?.name ?? null)
                : null
          }
          onBringToFront={onBringToFront}
          onPushToBack={onPushToBack}
          onReflectHorizontal={onReflectHorizontal}
          onReflectVertical={onReflectVertical}
          onOpenControls={onOpenControls}
          onDuplicate={onDuplicate}
          onGroup={onGroup}
          onCombine={onCombine}
          onUngroup={onUngroup}
          onDelete={onDelete}
          onClose={onCloseContextMenu}
        />
      ) : null}
    </div>
  );
}
