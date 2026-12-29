import type { Point } from '../paintTypes';
import { distanceBetween, getActiveScopeIds, getWorldBounds } from '../sceneGeometry';
import { createIdleSession, type ToolHandler, type ToolStepResult } from './toolTypes';

/** Ray-casting point-in-polygon check for lasso selection. */
export function isPointInPolygon(pt: Point, polygon: readonly Point[]): boolean {
  if (polygon.length < 3) return false;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const pi = polygon[i];
    const pj = polygon[j];
    if (!pi || !pj) continue;
    const intersects =
      pi.y > pt.y !== pj.y > pt.y &&
      pt.x < ((pj.x - pi.x) * (pt.y - pi.y)) / (pj.y - pi.y || 1e-6) + pi.x;
    if (intersects) inside = !inside;
  }
  return inside;
}

export const lassoToolHandler: ToolHandler = {
  onDown(_session, meta): ToolStepResult {
    const points = [meta.worldPoint];
    return {
      session: {
        ...createIdleSession('lasso'),
        active: true,
        mode: 'lasso',
        startWorld: meta.worldPoint,
        lastWorld: meta.worldPoint,
        startScreen: meta.screenPoint,
        lastScreen: meta.screenPoint,
        points,
        draft: { kind: 'lasso', points },
      },
      commit: { kind: 'none' },
    };
  },

  onMove(session, meta): ToolStepResult {
    if (!session.active) return { session, commit: { kind: 'none' } };
    const prev = session.points[session.points.length - 1];
    if (prev && distanceBetween(prev, meta.worldPoint) < 4) {
      return { session, commit: { kind: 'none' } };
    }
    const nextPoints = [...session.points, meta.worldPoint];
    return {
      session: {
        ...session,
        lastWorld: meta.worldPoint,
        lastScreen: meta.screenPoint,
        points: nextPoints,
        draft: { kind: 'lasso', points: nextPoints },
      },
      commit: { kind: 'none' },
    };
  },

  onUp(session, meta, ctx): ToolStepResult {
    if (!session.active) {
      return { session: createIdleSession('lasso'), commit: { kind: 'none' } };
    }
    const polygon = session.points;
    if (polygon.length < 3) {
      return { session: createIdleSession('lasso'), commit: { kind: 'none' } };
    }

    const scopeIds = getActiveScopeIds(ctx.scene, ctx.enteredGroupId);
    const hits: string[] = [];
    for (const id of scopeIds) {
      const obj = ctx.scene.objectsById[id];
      if (!obj) continue;
      const bounds = getWorldBounds(obj, ctx.scene.objectsById);
      const center = {
        x: bounds.x + bounds.width / 2,
        y: bounds.y + bounds.height / 2,
      };
      if (isPointInPolygon(center, polygon)) {
        hits.push(id);
      }
    }

    const nextIds = meta.shiftKey
      ? Array.from(new Set([...ctx.selectedIds, ...hits]))
      : hits;

    return {
      session: createIdleSession('lasso'),
      commit: { kind: 'select', ids: nextIds },
    };
  },
};
