import { createObjectId } from '../groupOperations';
import type { Point, ShapeKind, ShapeObject, ToolId } from '../paintTypes';
import { createDefaultTransform } from '../sceneGeometry';
import {
  createIdleSession,
  type ToolContext,
  type ToolHandler,
  type ToolStepResult,
} from './toolTypes';

const TOOL_TO_SHAPE: Partial<Record<ToolId, ShapeKind>> = {
  line: 'line',
  arrow: 'arrow',
  rect: 'rect',
  circle: 'circle',
  star: 'star',
  polygon: 'polygon',
  'speech-bubble': 'speech-bubble',
  'thought-bubble': 'thought-bubble',
  burst: 'burst',
};

const SHAPE_NAMES: Record<ShapeKind, string> = {
  line: 'Line',
  arrow: 'Arrow',
  rect: 'Rectangle',
  circle: 'Circle',
  star: 'Star',
  polygon: 'Polygon',
  'speech-bubble': 'Speech Bubble',
  'thought-bubble': 'Thought Cloud',
  burst: 'Comic Burst',
};

function constrainEndpoint(
  start: Point,
  end: Point,
  shapeKind: ShapeKind,
  shiftKey: boolean,
): Point {
  if (!shiftKey) return end;
  const dx = end.x - start.x;
  const dy = end.y - start.y;

  if (shapeKind === 'line' || shapeKind === 'arrow') {
    const angle = Math.atan2(dy, dx);
    const snapped = Math.round(angle / (Math.PI / 4)) * (Math.PI / 4);
    const len = Math.hypot(dx, dy);
    return {
      x: start.x + Math.cos(snapped) * len,
      y: start.y + Math.sin(snapped) * len,
    };
  }

  const side = Math.max(Math.abs(dx), Math.abs(dy));
  return {
    x: start.x + (dx >= 0 ? side : -side),
    y: start.y + (dy >= 0 ? side : -side),
  };
}

function buildShapeObject(
  start: Point,
  rawEnd: Point,
  shiftKey: boolean,
  ctx: ToolContext,
  id: string,
): ShapeObject {
  const shapeKind = TOOL_TO_SHAPE[ctx.activeTool] ?? 'rect';
  const end = constrainEndpoint(start, rawEnd, shapeKind, shiftKey);
  const cx = (start.x + end.x) / 2;
  const cy = (start.y + end.y) / 2;
  const width = Math.max(8, Math.abs(end.x - start.x));
  const height = Math.max(8, Math.abs(end.y - start.y));

  if (shapeKind === 'line' || shapeKind === 'arrow') {
    return {
      id,
      name: SHAPE_NAMES[shapeKind],
      type: 'shape',
      shapeKind,
      parentId: ctx.enteredGroupId,
      width,
      height,
      x1: start.x - cx,
      y1: start.y - cy,
      x2: end.x - cx,
      y2: end.y - cy,
      transform: {
        ...createDefaultTransform(cx, cy),
        opacity: ctx.style.brushIntensity,
      },
      style: {
        stroke: ctx.style.strokeColor,
        strokeWidth: ctx.style.strokeWidth,
        fill: ctx.style.fillColor,
        brushKind: 'solid',
        strokeStyle: ctx.style.strokeStyle,
        dashLength: ctx.style.dashLength,
        dashGap: ctx.style.dashGap,
        lineCap: ctx.style.lineCap,
        featherBlur: ctx.style.featherBlur,
      },
    };
  }

  return {
    id,
    name: SHAPE_NAMES[shapeKind],
    type: 'shape',
    shapeKind,
    parentId: ctx.enteredGroupId,
    width,
    height,
    sides: shapeKind === 'polygon' ? ctx.style.polygonSides : undefined,
    transform: {
      ...createDefaultTransform(cx, cy),
      opacity: ctx.style.brushIntensity,
    },
    style: {
      stroke: ctx.style.strokeColor,
      strokeWidth: ctx.style.strokeWidth,
      fill: ctx.style.fillColor,
      brushKind: 'solid',
      strokeStyle: ctx.style.strokeStyle,
      dashLength: ctx.style.dashLength,
      dashGap: ctx.style.dashGap,
      lineCap: ctx.style.lineCap,
      featherBlur: ctx.style.featherBlur,
    },
  };
}

export const shapeToolHandler: ToolHandler = {
  onDown(_session, meta, ctx): ToolStepResult {
    const preview = buildShapeObject(
      meta.worldPoint,
      meta.worldPoint,
      meta.shiftKey,
      ctx,
      'draft_shape',
    );
    return {
      session: {
        ...createIdleSession(ctx.activeTool),
        active: true,
        mode: 'shaping',
        startWorld: meta.worldPoint,
        lastWorld: meta.worldPoint,
        startScreen: meta.screenPoint,
        lastScreen: meta.screenPoint,
        draft: { kind: 'previewObject', object: preview },
      },
      commit: { kind: 'none' },
    };
  },

  onMove(session, meta, ctx): ToolStepResult {
    if (!session.active) return { session, commit: { kind: 'none' } };
    const preview = buildShapeObject(
      session.startWorld,
      meta.worldPoint,
      meta.shiftKey,
      ctx,
      'draft_shape',
    );
    return {
      session: {
        ...session,
        lastWorld: meta.worldPoint,
        lastScreen: meta.screenPoint,
        draft: { kind: 'previewObject', object: preview },
      },
      commit: { kind: 'none' },
    };
  },

  onUp(session, meta, ctx): ToolStepResult {
    if (!session.active) {
      return { session: createIdleSession(ctx.activeTool), commit: { kind: 'none' } };
    }
    const dist = Math.hypot(
      meta.worldPoint.x - session.startWorld.x,
      meta.worldPoint.y - session.startWorld.y,
    );
    // Quick click drops a friendly default 96x96 (or 110px line) shape so tap-to-place works!
    const endPoint =
      dist < 4
        ? { x: session.startWorld.x + 96, y: session.startWorld.y + 96 }
        : meta.worldPoint;

    const committed = buildShapeObject(
      session.startWorld,
      endPoint,
      meta.shiftKey,
      ctx,
      createObjectId('shp'),
    );
    return {
      session: createIdleSession(ctx.activeTool),
      commit: { kind: 'addObject', object: committed, selectId: committed.id },
    };
  },
};
