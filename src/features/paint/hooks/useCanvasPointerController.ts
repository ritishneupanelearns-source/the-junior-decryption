import { useCallback, useEffect, useRef, useState } from 'react';
import { createObjectId } from '../logic/groupOperations';
import { sampleBezierNodes } from '../logic/motionPathMath';
import type {
  PathNode,
  Point,
  StrokeObject,
  ToolId,
  TransformHandleKind,
} from '../logic/paintTypes';
import {
  centerWorldPoints,
  createDefaultTransform,
  distanceBetween,
  hitTestScene,
} from '../logic/sceneGeometry';
import { getStickerById } from '../logic/stickerCatalog';
import { findDoubleClickedGroup, findDoubleClickedText } from '../logic/tools/selectTool';
import { getToolHandler } from '../logic/tools/toolHandlers';
import {
  createIdleSession,
  type ToolCommit,
  type ToolContext,
  type ToolDraft,
  type ToolSession,
} from '../logic/tools/toolTypes';
import { screenToWorld, zoomAtPoint } from '../logic/viewport';
import type { PaintState } from '../slice/paintSlice';

function sampleCanvasHexColor(
  canvas: HTMLCanvasElement | null,
  screenPoint: Point,
): string | null {
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const px = Math.max(0, Math.min(canvas.width - 1, Math.round(screenPoint.x * dpr)));
  const py = Math.max(0, Math.min(canvas.height - 1, Math.round(screenPoint.y * dpr)));
  try {
    const data = ctx.getImageData(px, py, 1, 1).data;
    const r = data[0] ?? 0;
    const g = data[1] ?? 0;
    const b = data[2] ?? 0;
    const a = data[3] ?? 0;
    if (a < 10) return null;
    return `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
  } catch {
    return null;
  }
}

export interface PenDrawPreview {
  nodes: PathNode[];
  cursorWorld: Point | null;
}

export interface CanvasContextMenuState {
  screenX: number;
  screenY: number;
  worldPoint: Point;
  targetId: string | null;
}

interface RightPressTracking {
  pointerId: number;
  startClientX: number;
  startClientY: number;
  toolId: ToolId;
  skipToolAction: boolean;
}

interface UseCanvasPointerParams {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  paint: PaintState;
  spacePanActive: boolean;
  onCommit: (commit: ToolCommit) => void;
  onEnterGroup: (groupId: string | null) => void;
  onExitGroup: () => void;
  onViewportChange: (viewport: PaintState['viewport']) => void;
}

export function useCanvasPointerController({
  canvasRef,
  paint,
  spacePanActive,
  onCommit,
  onEnterGroup,
  onExitGroup,
  onViewportChange,
}: UseCanvasPointerParams) {
  const sessionRef = useRef<ToolSession>(createIdleSession(paint.activeTool));
  const activePointerIdRef = useRef<number | null>(null);
  const rightPressRef = useRef<RightPressTracking | null>(null);
  const penDrawRef = useRef<{
    nodes: PathNode[];
    draggingNodeIdx: number | null;
  } | null>(null);
  const lastContextOpenAtRef = useRef<number>(0);
  const [draft, setDraft] = useState<ToolDraft>({ kind: 'none' });
  const [rawPenPreview, setRawPenPreview] = useState<PenDrawPreview | null>(null);
  const [contextMenu, setContextMenu] = useState<CanvasContextMenuState | null>(null);

  const effectiveTool = spacePanActive ? 'hand' : paint.activeTool;
  const penPreview = effectiveTool === 'pen' ? rawPenPreview : null;

  const closeContextMenu = useCallback(() => {
    lastContextOpenAtRef.current = 0;
    setContextMenu(null);
  }, []);

  const cancelPenDrawing = useCallback(() => {
    penDrawRef.current = null;
    activePointerIdRef.current = null;
    setRawPenPreview(null);
  }, []);

  const finishPenDrawing = useCallback(
    (closed = false) => {
      const current = penDrawRef.current;
      penDrawRef.current = null;
      activePointerIdRef.current = null;
      setRawPenPreview(null);
      if (!current || current.nodes.length < 2) return;

      const sampled = sampleBezierNodes(current.nodes, closed);
      const { center, localPoints } = centerWorldPoints(sampled);
      const centeredNodes: PathNode[] = current.nodes.map((node) => ({
        anchor: { x: node.anchor.x - center.x, y: node.anchor.y - center.y },
        inHandle: node.inHandle
          ? { x: node.inHandle.x - center.x, y: node.inHandle.y - center.y }
          : null,
        outHandle: node.outHandle
          ? { x: node.outHandle.x - center.x, y: node.outHandle.y - center.y }
          : null,
      }));

      const strokeObj: StrokeObject = {
        id: createObjectId('pen'),
        name: closed ? 'Pen Shape' : 'Pen Curve',
        type: 'stroke',
        parentId: paint.enteredGroupId,
        points: localPoints,
        pathNodes: centeredNodes,
        isClosed: closed,
        transform: {
          ...createDefaultTransform(center.x, center.y),
          opacity: paint.brushIntensity,
        },
        style: {
          stroke: paint.strokeColor,
          strokeWidth: paint.strokeWidth,
          fill: closed ? paint.fillColor : null,
          brushKind: paint.brushKind,
          strokeStyle: paint.strokeStyle,
          dashLength: paint.dashLength,
          dashGap: paint.dashGap,
          lineCap: paint.brushLineCap,
          featherBlur: paint.featherBlur,
        },
      };
      onCommit({ kind: 'addObject', object: strokeObj, selectId: strokeObj.id });
    },
    [onCommit, paint],
  );

  const getContext = useCallback(
    (overrideTool?: ToolId): ToolContext => {
      const sticker = getStickerById(paint.selectedStickerId);
      return {
        scene: paint.document.present,
        selectedIds: paint.selectedIds,
        enteredGroupId: paint.enteredGroupId,
        activeTool: overrideTool ?? effectiveTool,
        style: {
          strokeColor: paint.strokeColor,
          fillColor: paint.fillColor,
          strokeWidth: paint.strokeWidth,
          brushKind: paint.brushKind,
          strokeStyle: paint.strokeStyle,
          dashLength: paint.dashLength,
          dashGap: paint.dashGap,
          lineCap: paint.brushLineCap,
          brushIntensity: paint.brushIntensity,
          featherBlur: paint.featherBlur,
          polygonSides: paint.polygonSides,
          stickerId: sticker.id,
          stickerLabel: sticker.label,
          stickerSize: sticker.defaultSize,
        },
        viewport: paint.viewport,
      };
    },
    [effectiveTool, paint],
  );

  const toScreenPoint = useCallback(
    (clientX: number, clientY: number): Point => {
      const el = canvasRef.current;
      if (!el) return { x: clientX, y: clientY };
      const rect = el.getBoundingClientRect();
      return {
        x: clientX - rect.left,
        y: clientY - rect.top,
      };
    },
    [canvasRef],
  );

  const beginPointerInteraction = useCallback(
    (
      pointerId: number,
      clientX: number,
      clientY: number,
      shiftKey: boolean,
      hitHandle: TransformHandleKind | null,
      overrideTool?: ToolId,
    ) => {
      const ctx = getContext(overrideTool);
      const screenPoint = toScreenPoint(clientX, clientY);
      const worldPoint = screenToWorld(screenPoint, ctx.viewport);
      const toolId = hitHandle ? 'select' : ctx.activeTool;
      const handler = getToolHandler(toolId);
      const sampledCanvasColor =
        toolId === 'eyedropper'
          ? sampleCanvasHexColor(canvasRef.current, screenPoint)
          : undefined;

      const res = handler.onDown(
        createIdleSession(toolId),
        { worldPoint, screenPoint, shiftKey, hitHandle, sampledCanvasColor },
        ctx,
      );
      sessionRef.current = res.session;
      activePointerIdRef.current = pointerId;
      setDraft(res.session.draft);
      if (res.commit.kind !== 'none') {
        onCommit(res.commit);
      }
    },
    [canvasRef, getContext, onCommit, toScreenPoint],
  );

  const openContextMenuAt = useCallback(
    (clientX: number, clientY: number) => {
      const screenPoint = toScreenPoint(clientX, clientY);
      const worldPoint = screenToWorld(screenPoint, paint.viewport);
      const hitId = hitTestScene(
        paint.document.present,
        worldPoint,
        paint.enteredGroupId,
        10 / Math.max(0.25, paint.viewport.zoom),
      );
      if (hitId && !paint.selectedIds.includes(hitId)) {
        onCommit({ kind: 'select', ids: [hitId] });
      }
      lastContextOpenAtRef.current = performance.now();
      setContextMenu({
        screenX: screenPoint.x,
        screenY: screenPoint.y,
        worldPoint,
        targetId: hitId ?? paint.selectedIds[0] ?? null,
      });
    },
    [
      onCommit,
      paint.document.present,
      paint.enteredGroupId,
      paint.selectedIds,
      paint.viewport,
      toScreenPoint,
    ],
  );

  const handlePointerDown = useCallback(
    (event: React.PointerEvent<HTMLCanvasElement>) => {
      setContextMenu(null);
      if (event.pointerType === 'mouse' && event.button === 2) {
        const secondary = spacePanActive ? 'hand' : paint.secondaryTool;
        const skipToolAction = event.shiftKey && secondary !== 'select';
        rightPressRef.current = {
          pointerId: event.pointerId,
          startClientX: event.clientX,
          startClientY: event.clientY,
          toolId: secondary,
          skipToolAction,
        };
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          // Synthetic test events may skip pointer capture
        }
        if (!skipToolAction) {
          beginPointerInteraction(
            event.pointerId,
            event.clientX,
            event.clientY,
            event.shiftKey,
            null,
            secondary,
          );
        }
        return;
      }

      if (event.button !== 0 && event.pointerType === 'mouse') return;
      rightPressRef.current = null;
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Synthetic test events may skip pointer capture
      }

      if (effectiveTool === 'pen') {
        const screenPoint = toScreenPoint(event.clientX, event.clientY);
        const worldPt = screenToWorld(screenPoint, paint.viewport);
        const existing = penDrawRef.current?.nodes ?? [];
        const firstNode = existing[0];
        if (
          existing.length >= 3 &&
          firstNode &&
          distanceBetween(worldPt, firstNode.anchor) <=
            14 / Math.max(0.25, paint.viewport.zoom)
        ) {
          finishPenDrawing(true);
          return;
        }
        const nextNodes: PathNode[] = [
          ...existing,
          { anchor: worldPt, inHandle: null, outHandle: null },
        ];
        const nextState = {
          nodes: nextNodes,
          draggingNodeIdx: nextNodes.length - 1,
        };
        penDrawRef.current = nextState;
        activePointerIdRef.current = event.pointerId;
        setRawPenPreview({ nodes: nextNodes, cursorWorld: worldPt });
        return;
      }

      beginPointerInteraction(
        event.pointerId,
        event.clientX,
        event.clientY,
        event.shiftKey,
        null,
      );
    },
    [
      beginPointerInteraction,
      effectiveTool,
      finishPenDrawing,
      paint.secondaryTool,
      paint.viewport,
      spacePanActive,
      toScreenPoint,
    ],
  );

  const handleHandlePointerDown = useCallback(
    (handle: TransformHandleKind, event: React.PointerEvent<Element>) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      event.stopPropagation();
      event.preventDefault();
      if (canvasRef.current) {
        try {
          canvasRef.current.setPointerCapture(event.pointerId);
        } catch {
          // Pointer capture may not apply to synthetic test events; window fallback still handles move/up.
        }
      }
      beginPointerInteraction(
        event.pointerId,
        event.clientX,
        event.clientY,
        event.shiftKey,
        handle,
      );
    },
    [beginPointerInteraction, canvasRef],
  );

  const processMove = useCallback(
    (clientX: number, clientY: number, shiftKey: boolean) => {
      const session = sessionRef.current;
      if (!session.active) return;
      const ctx = getContext();
      const screenPoint = toScreenPoint(clientX, clientY);
      const worldPoint = screenToWorld(screenPoint, ctx.viewport);
      const handler = getToolHandler(session.toolId);
      const res = handler.onMove(
        session,
        { worldPoint, screenPoint, shiftKey, hitHandle: session.handle },
        ctx,
      );
      sessionRef.current = res.session;
      setDraft(res.session.draft);
      if (res.commit.kind !== 'none') {
        onCommit(res.commit);
      }
    },
    [getContext, onCommit, toScreenPoint],
  );

  const processUp = useCallback(
    (clientX: number, clientY: number, shiftKey: boolean, pointerId?: number) => {
      const rightPress = rightPressRef.current;
      const session = sessionRef.current;

      if (session.active) {
        const ctx = getContext(session.toolId);
        const screenPoint = toScreenPoint(clientX, clientY);
        const worldPoint = screenToWorld(screenPoint, ctx.viewport);
        const handler = getToolHandler(session.toolId);
        const res = handler.onUp(
          session,
          { worldPoint, screenPoint, shiftKey, hitHandle: session.handle },
          ctx,
        );
        sessionRef.current = createIdleSession(paint.activeTool);
        activePointerIdRef.current = null;
        setDraft({ kind: 'none' });
        if (res.commit.kind !== 'none') {
          onCommit(res.commit);
        }
      }

      if (rightPress && (pointerId === undefined || rightPress.pointerId === pointerId)) {
        const dist = Math.hypot(
          clientX - rightPress.startClientX,
          clientY - rightPress.startClientY,
        );
        rightPressRef.current = null;
        activePointerIdRef.current = null;
        if (dist < 6 && (rightPress.skipToolAction || rightPress.toolId === 'select')) {
          openContextMenuAt(clientX, clientY);
        }
      }
    },
    [getContext, onCommit, openContextMenuAt, paint.activeTool, toScreenPoint],
  );

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLCanvasElement>) => {
      if (effectiveTool === 'pen' && penDrawRef.current) {
        const screenPoint = toScreenPoint(event.clientX, event.clientY);
        const worldPt = screenToWorld(screenPoint, paint.viewport);
        const current = penDrawRef.current;
        if (
          current.draggingNodeIdx !== null &&
          activePointerIdRef.current === event.pointerId
        ) {
          const idx = current.draggingNodeIdx;
          const nextNodes = current.nodes.map((node, nIdx) => {
            if (nIdx !== idx) return node;
            return {
              anchor: node.anchor,
              outHandle: worldPt,
              inHandle: {
                x: 2 * node.anchor.x - worldPt.x,
                y: 2 * node.anchor.y - worldPt.y,
              },
            };
          });
          penDrawRef.current = { nodes: nextNodes, draggingNodeIdx: idx };
          setRawPenPreview({ nodes: nextNodes, cursorWorld: worldPt });
        } else {
          setRawPenPreview({ nodes: current.nodes, cursorWorld: worldPt });
        }
        return;
      }
      if (activePointerIdRef.current !== event.pointerId) return;
      processMove(event.clientX, event.clientY, event.shiftKey);
    },
    [effectiveTool, paint.viewport, processMove, toScreenPoint],
  );

  const handlePointerUp = useCallback(
    (event: React.PointerEvent<HTMLCanvasElement>) => {
      if (effectiveTool === 'pen' && penDrawRef.current) {
        penDrawRef.current = { ...penDrawRef.current, draggingNodeIdx: null };
        activePointerIdRef.current = null;
        return;
      }
      const isTrackedRight = rightPressRef.current?.pointerId === event.pointerId;
      if (activePointerIdRef.current !== event.pointerId && !isTrackedRight) return;
      processUp(event.clientX, event.clientY, event.shiftKey, event.pointerId);
    },
    [effectiveTool, processUp],
  );

  const handleContextMenu = useCallback(
    (event: React.MouseEvent<HTMLElement>) => {
      event.preventDefault();
      // If pointerUp just opened the context menu for this right-click, keep it steady.
      if (performance.now() - lastContextOpenAtRef.current < 80) return;
      if (paint.secondaryTool === 'select' || event.shiftKey || event.ctrlKey) {
        openContextMenuAt(event.clientX, event.clientY);
      }
    },
    [openContextMenuAt, paint.secondaryTool],
  );

  const handleDoubleClick = useCallback(
    (event: React.MouseEvent<HTMLCanvasElement>) => {
      if (effectiveTool === 'pen' && penDrawRef.current) {
        finishPenDrawing(false);
        return;
      }
      if (effectiveTool !== 'select' && effectiveTool !== 'move') return;
      const screenPoint = toScreenPoint(event.clientX, event.clientY);
      const worldPoint = screenToWorld(screenPoint, paint.viewport);
      const textId = findDoubleClickedText(
        paint.document.present,
        worldPoint,
        paint.enteredGroupId,
        paint.viewport.zoom,
      );
      if (textId) {
        const textObj = paint.document.present.objectsById[textId];
        if (textObj) {
          onCommit({
            kind: 'openTextEditor',
            worldPoint: { x: textObj.transform.x, y: textObj.transform.y },
            objectId: textObj.id,
          });
          return;
        }
      }

      const groupId = findDoubleClickedGroup(
        paint.document.present,
        worldPoint,
        paint.enteredGroupId,
        paint.viewport.zoom,
      );
      if (groupId) {
        onEnterGroup(groupId);
      } else if (paint.enteredGroupId) {
        onExitGroup();
      }
    },
    [
      effectiveTool,
      finishPenDrawing,
      onCommit,
      onEnterGroup,
      onExitGroup,
      paint,
      toScreenPoint,
    ],
  );

  const handleWheel = useCallback(
    (event: React.WheelEvent<HTMLCanvasElement>) => {
      if (paint.editingText) return;
      event.preventDefault();
      const screenPoint = toScreenPoint(event.clientX, event.clientY);
      if (event.altKey || event.ctrlKey || event.metaKey) {
        const delta =
          Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
        const factor = delta < 0 ? 1.12 : 0.89;
        onViewportChange(
          zoomAtPoint(paint.viewport, paint.viewport.zoom * factor, screenPoint),
        );
      } else if (event.shiftKey) {
        const horizDelta =
          Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
        onViewportChange({
          ...paint.viewport,
          panX: paint.viewport.panX - horizDelta,
        });
      } else {
        onViewportChange({
          ...paint.viewport,
          panX: paint.viewport.panX - event.deltaX,
          panY: paint.viewport.panY - event.deltaY,
        });
      }
    },
    [onViewportChange, paint.editingText, paint.viewport, toScreenPoint],
  );

  // Safety net: finish an active drag even if pointerup happens outside canvas capture.
  useEffect(() => {
    function onWindowPointerUp(e: PointerEvent) {
      const isTrackedRight = rightPressRef.current?.pointerId === e.pointerId;
      if (
        (activePointerIdRef.current !== e.pointerId || !sessionRef.current.active) &&
        !isTrackedRight
      ) {
        return;
      }
      processUp(e.clientX, e.clientY, e.shiftKey, e.pointerId);
    }
    function onWindowPointerMove(e: PointerEvent) {
      if (activePointerIdRef.current !== e.pointerId || !sessionRef.current.active)
        return;
      processMove(e.clientX, e.clientY, e.shiftKey);
    }
    window.addEventListener('pointerup', onWindowPointerUp);
    window.addEventListener('pointercancel', onWindowPointerUp);
    window.addEventListener('pointermove', onWindowPointerMove);
    return () => {
      window.removeEventListener('pointerup', onWindowPointerUp);
      window.removeEventListener('pointercancel', onWindowPointerUp);
      window.removeEventListener('pointermove', onWindowPointerMove);
    };
  }, [processMove, processUp]);

  return {
    draft,
    effectiveTool,
    penPreview,
    finishPenDrawing,
    cancelPenDrawing,
    contextMenu,
    closeContextMenu,
    handlePointerDown,
    handleHandlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handleContextMenu,
    handleDoubleClick,
    handleWheel,
  };
}
