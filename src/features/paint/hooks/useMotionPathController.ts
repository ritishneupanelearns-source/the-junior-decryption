import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  buildFreehandMotionPath,
  movePathHandleInPath,
  movePathNodeInPath,
  removePathNodeInPath,
} from '../logic/motionPathMath';
import type {
  MotionPath,
  PathNode,
  Point,
  SceneSnapshot,
  ViewportState,
} from '../logic/paintTypes';
import { distanceBetween, getWorldTransform } from '../logic/sceneGeometry';
import { screenToWorld } from '../logic/viewport';
import type { PathCreationMode } from '../slice/paintSlice';

export type PathHandleDragTarget =
  | { kind: 'anchor'; index: number }
  | { kind: 'inHandle'; index: number }
  | { kind: 'outHandle'; index: number };

export interface DraftPathState {
  stepId: string;
  path: MotionPath;
}

interface UseMotionPathControllerParams {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  scene: SceneSnapshot;
  viewport: ViewportState;
  activePathStepId: string | null;
  pathCreationMode: PathCreationMode | null;
  onUpdateMotionPath: (stepId: string, motionPath: MotionPath) => void;
  onStopPathCreation: () => void;
}

function getTargetWorldOrigin(scene: SceneSnapshot, targetId: string): Point {
  const obj = scene.objectsById[targetId];
  if (!obj) return { x: 0, y: 0 };
  const wt = getWorldTransform(obj, scene.objectsById);
  return { x: wt.x, y: wt.y };
}

export function useMotionPathController({
  canvasRef,
  scene,
  viewport,
  activePathStepId,
  pathCreationMode,
  onUpdateMotionPath,
  onStopPathCreation,
}: UseMotionPathControllerParams) {
  const [draftPath, setDraftPath] = useState<DraftPathState | null>(null);
  const [penSession, setPenSession] = useState<{ stepId: string; nodes: PathNode[] }>({
    stepId: '',
    nodes: [],
  });
  const [penCursorRel, setPenCursorRel] = useState<Point | null>(null);
  const [freehandWorldPoints, setFreehandWorldPoints] = useState<Point[]>([]);

  const handleDragRef = useRef<{
    pointerId: number;
    stepId: string;
    origin: Point;
    target: PathHandleDragTarget;
    currentPath: MotionPath;
  } | null>(null);

  const penDraggingNodeIdxRef = useRef<number | null>(null);
  const freehandActiveRef = useRef(false);

  const penNodes = useMemo<PathNode[]>(() => {
    if (pathCreationMode?.kind !== 'pen') return [];
    if (penSession.stepId === pathCreationMode.stepId && penSession.nodes.length > 0) {
      return penSession.nodes;
    }
    return [{ anchor: { x: 0, y: 0 }, inHandle: null, outHandle: null }];
  }, [pathCreationMode, penSession]);

  const toWorldPoint = useCallback(
    (clientX: number, clientY: number): Point => {
      const el = canvasRef.current;
      if (!el) return { x: clientX, y: clientY };
      const rect = el.getBoundingClientRect();
      return screenToWorld({ x: clientX - rect.left, y: clientY - rect.top }, viewport);
    },
    [canvasRef, viewport],
  );

  const finishPenPath = useCallback(() => {
    if (!pathCreationMode || pathCreationMode.kind !== 'pen') return;
    if (penNodes.length >= 2) {
      onUpdateMotionPath(pathCreationMode.stepId, {
        kind: 'bezier',
        nodes: penNodes,
        closed: false,
      });
    } else {
      onStopPathCreation();
    }
    setPenSession({ stepId: '', nodes: [] });
    setPenCursorRel(null);
    penDraggingNodeIdxRef.current = null;
  }, [onStopPathCreation, onUpdateMotionPath, pathCreationMode, penNodes]);

  const cancelPathCreation = useCallback(() => {
    setPenSession({ stepId: '', nodes: [] });
    setPenCursorRel(null);
    setFreehandWorldPoints([]);
    penDraggingNodeIdxRef.current = null;
    freehandActiveRef.current = false;
    onStopPathCreation();
  }, [onStopPathCreation]);

  // Enter commits Pen path; Escape cancels active path drawing
  useEffect(() => {
    if (!pathCreationMode) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Enter') {
        e.preventDefault();
        finishPenPath();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        cancelPathCreation();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cancelPathCreation, finishPenPath, pathCreationMode]);

  const handleCreationPointerDown = useCallback(
    (event: React.PointerEvent<HTMLCanvasElement>): boolean => {
      if (!pathCreationMode) return false;
      if (event.button !== 0 && event.pointerType === 'mouse') return true;
      event.currentTarget.setPointerCapture(event.pointerId);

      const step = scene.animations.find((s) => s.id === pathCreationMode.stepId);
      if (!step) return false;
      const origin = getTargetWorldOrigin(scene, step.targetId);
      const worldPt = toWorldPoint(event.clientX, event.clientY);

      if (pathCreationMode.kind === 'freehand') {
        freehandActiveRef.current = true;
        setFreehandWorldPoints([worldPt]);
        return true;
      }

      // Pen tool: add new point relative to target's origin and allow immediate curve handle drag
      const relPt = { x: worldPt.x - origin.x, y: worldPt.y - origin.y };
      const existing =
        penNodes.length > 0
          ? penNodes
          : [{ anchor: { x: 0, y: 0 }, inHandle: null, outHandle: null }];

      // If first click is right near start (0,0), allow adjusting start node's outgoing handle
      if (existing.length === 1 && distanceBetween(relPt, { x: 0, y: 0 }) < 18) {
        setPenSession({ stepId: pathCreationMode.stepId, nodes: existing });
        penDraggingNodeIdxRef.current = 0;
        return true;
      }

      const nextNodes: PathNode[] = [
        ...existing,
        { anchor: relPt, inHandle: null, outHandle: null },
      ];
      setPenSession({ stepId: pathCreationMode.stepId, nodes: nextNodes });
      penDraggingNodeIdxRef.current = nextNodes.length - 1;
      return true;
    },
    [pathCreationMode, penNodes, scene, toWorldPoint],
  );

  const handleCreationPointerMove = useCallback(
    (event: React.PointerEvent<HTMLCanvasElement>): boolean => {
      if (!pathCreationMode) return false;
      const step = scene.animations.find((s) => s.id === pathCreationMode.stepId);
      if (!step) return false;
      const origin = getTargetWorldOrigin(scene, step.targetId);
      const worldPt = toWorldPoint(event.clientX, event.clientY);

      if (pathCreationMode.kind === 'freehand') {
        if (!freehandActiveRef.current) return true;
        setFreehandWorldPoints((prev) => {
          const last = prev[prev.length - 1];
          if (last && distanceBetween(last, worldPt) < 5) return prev;
          return [...prev, worldPt];
        });
        return true;
      }

      const relPt = { x: worldPt.x - origin.x, y: worldPt.y - origin.y };
      setPenCursorRel(relPt);

      const dragIdx = penDraggingNodeIdxRef.current;
      if (dragIdx !== null) {
        setPenSession((prev) => {
          const baseNodes =
            prev.stepId === pathCreationMode.stepId && prev.nodes.length > 0
              ? prev.nodes
              : [{ anchor: { x: 0, y: 0 }, inHandle: null, outHandle: null }];
          return {
            stepId: pathCreationMode.stepId,
            nodes: baseNodes.map((node, idx) => {
              if (idx !== dragIdx) return node;
              if (distanceBetween(node.anchor, relPt) < 6) return node;
              return {
                ...node,
                outHandle: relPt,
                inHandle: {
                  x: node.anchor.x * 2 - relPt.x,
                  y: node.anchor.y * 2 - relPt.y,
                },
              };
            }),
          };
        });
      }
      return true;
    },
    [pathCreationMode, scene, toWorldPoint],
  );

  const handleCreationPointerUp = useCallback((): boolean => {
    if (!pathCreationMode) return false;

    if (pathCreationMode.kind === 'freehand') {
      if (!freehandActiveRef.current) return true;
      freehandActiveRef.current = false;
      const first = freehandWorldPoints[0];
      if (first && freehandWorldPoints.length >= 2) {
        const relPoints = freehandWorldPoints.map((p) => ({
          x: p.x - first.x,
          y: p.y - first.y,
        }));
        const built = buildFreehandMotionPath(relPoints);
        onUpdateMotionPath(pathCreationMode.stepId, built);
      } else {
        onStopPathCreation();
      }
      setFreehandWorldPoints([]);
      return true;
    }

    penDraggingNodeIdxRef.current = null;
    return true;
  }, [freehandWorldPoints, onStopPathCreation, onUpdateMotionPath, pathCreationMode]);

  // Direct editing of existing anchor/curve handles on MotionPathOverlay
  const startHandleDrag = useCallback(
    (
      stepId: string,
      target: PathHandleDragTarget,
      event: React.PointerEvent<Element>,
    ) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      event.stopPropagation();
      event.preventDefault();
      const step = scene.animations.find((s) => s.id === stepId);
      if (!step?.motionPath) return;
      const origin = getTargetWorldOrigin(scene, step.targetId);

      handleDragRef.current = {
        pointerId: event.pointerId,
        stepId,
        origin,
        target,
        currentPath: step.motionPath,
      };
      setDraftPath({ stepId, path: step.motionPath });
    },
    [scene],
  );

  useEffect(() => {
    function onWindowMove(e: PointerEvent) {
      const drag = handleDragRef.current;
      if (!drag || drag.pointerId !== e.pointerId) return;
      const worldPt = toWorldPoint(e.clientX, e.clientY);
      const relPt = { x: worldPt.x - drag.origin.x, y: worldPt.y - drag.origin.y };

      let updated: MotionPath;
      if (drag.target.kind === 'anchor') {
        // Keep Start node (0) anchored to object center if desired? No—allow moving nodes freely,
        // except keep node 0 locked at (0,0) if Shift isn't held? Actually allowing nodes >= 1
        // to move anywhere and Start node drag to translate smoothly is awesome!
        updated = movePathNodeInPath(drag.currentPath, drag.target.index, relPt);
      } else {
        updated = movePathHandleInPath(
          drag.currentPath,
          drag.target.index,
          drag.target.kind === 'inHandle' ? 'in' : 'out',
          relPt,
          !e.altKey,
        );
      }

      drag.currentPath = updated;
      setDraftPath({ stepId: drag.stepId, path: updated });
    }

    function onWindowUp(e: PointerEvent) {
      const drag = handleDragRef.current;
      if (!drag || drag.pointerId !== e.pointerId) return;
      handleDragRef.current = null;
      onUpdateMotionPath(drag.stepId, drag.currentPath);
      setDraftPath(null);
    }

    window.addEventListener('pointermove', onWindowMove);
    window.addEventListener('pointerup', onWindowUp);
    window.addEventListener('pointercancel', onWindowUp);
    return () => {
      window.removeEventListener('pointermove', onWindowMove);
      window.removeEventListener('pointerup', onWindowUp);
      window.removeEventListener('pointercancel', onWindowUp);
    };
  }, [onUpdateMotionPath, toWorldPoint]);

  const removePathNode = useCallback(
    (stepId: string, nodeIndex: number) => {
      const step = scene.animations.find((s) => s.id === stepId);
      if (!step?.motionPath) return;
      const next = removePathNodeInPath(step.motionPath, nodeIndex);
      if (next !== step.motionPath) {
        onUpdateMotionPath(stepId, next);
      }
    },
    [onUpdateMotionPath, scene.animations],
  );

  return {
    activePathStepId,
    pathCreationMode,
    draftPath,
    penNodes,
    penCursorRel,
    freehandWorldPoints,
    finishPenPath,
    cancelPathCreation,
    handleCreationPointerDown,
    handleCreationPointerMove,
    handleCreationPointerUp,
    startHandleDrag,
    removePathNode,
  };
}
