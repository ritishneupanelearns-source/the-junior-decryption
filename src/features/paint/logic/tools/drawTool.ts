import { createObjectId } from '../groupOperations';
import type { BrushKind, Point, StrokeObject, ToolId } from '../paintTypes';
import {
  centerWorldPoints,
  createDefaultTransform,
  distanceBetween,
} from '../sceneGeometry';
import {
  createIdleSession,
  type ToolContext,
  type ToolHandler,
  type ToolStepResult,
} from './toolTypes';

const TOOL_TO_BRUSH_KIND: Partial<Record<ToolId, BrushKind>> = {
  brush: 'solid',
  pencil: 'pencil',
  'rainbow-brush': 'rainbow',
  'glow-brush': 'glow',
  'dotted-brush': 'dotted',
};

function buildStrokeObject(
  worldPoints: readonly Point[],
  ctx: ToolContext,
  id: string,
): StrokeObject {
  const { center, localPoints } = centerWorldPoints(worldPoints);
  const brushKind = TOOL_TO_BRUSH_KIND[ctx.activeTool] ?? ctx.style.brushKind;
  const strokeWidth =
    ctx.activeTool === 'pencil'
      ? Math.max(2, Math.min(4, ctx.style.strokeWidth))
      : ctx.style.strokeWidth;

  return {
    id,
    name: ctx.activeTool === 'pencil' ? 'Pencil Line' : 'Brush Stroke',
    type: 'stroke',
    parentId: ctx.enteredGroupId,
    points: localPoints.length > 0 ? localPoints : [{ x: 0, y: 0 }],
    isClosed: false,
    transform: {
      ...createDefaultTransform(center.x, center.y),
      opacity: ctx.style.brushIntensity,
    },
    style: {
      stroke: ctx.style.strokeColor,
      strokeWidth,
      fill: null,
      brushKind,
      strokeStyle: ctx.activeTool === 'dotted-brush' ? 'dotted' : ctx.style.strokeStyle,
      dashLength: ctx.style.dashLength,
      dashGap: ctx.style.dashGap,
      lineCap: ctx.style.lineCap,
      featherBlur: ctx.style.featherBlur,
    },
  };
}

export const drawToolHandler: ToolHandler = {
  onDown(_session, meta, ctx): ToolStepResult {
    const points = [meta.worldPoint];
    const preview = buildStrokeObject(points, ctx, 'draft_stroke');
    return {
      session: {
        ...createIdleSession(ctx.activeTool),
        active: true,
        mode: 'drawing',
        startWorld: meta.worldPoint,
        lastWorld: meta.worldPoint,
        startScreen: meta.screenPoint,
        lastScreen: meta.screenPoint,
        points,
        draft: { kind: 'previewObject', object: preview },
      },
      commit: { kind: 'none' },
    };
  },

  onMove(session, meta, ctx): ToolStepResult {
    if (!session.active) return { session, commit: { kind: 'none' } };
    const prev = session.points[session.points.length - 1];
    if (prev && distanceBetween(prev, meta.worldPoint) < 2.2) {
      return { session, commit: { kind: 'none' } };
    }
    const nextPoints = [...session.points, meta.worldPoint];
    const preview = buildStrokeObject(nextPoints, ctx, 'draft_stroke');
    return {
      session: {
        ...session,
        lastWorld: meta.worldPoint,
        lastScreen: meta.screenPoint,
        points: nextPoints,
        draft: { kind: 'previewObject', object: preview },
      },
      commit: { kind: 'none' },
    };
  },

  onUp(session, meta, ctx): ToolStepResult {
    if (!session.active) {
      return { session: createIdleSession(ctx.activeTool), commit: { kind: 'none' } };
    }
    const finalPoints =
      session.points.length === 1 &&
      distanceBetween(session.startWorld, meta.worldPoint) > 0.5
        ? [...session.points, meta.worldPoint]
        : session.points;

    const committed = buildStrokeObject(finalPoints, ctx, createObjectId('stk'));
    return {
      session: createIdleSession(ctx.activeTool),
      commit: { kind: 'addObject', object: committed, selectId: committed.id },
    };
  },
};
