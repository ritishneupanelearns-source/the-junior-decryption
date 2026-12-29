import { distanceBetween, getCarvableTargetIdsForStroke } from '../sceneGeometry';
import {
  createIdleSession,
  type ToolContext,
  type ToolHandler,
  type ToolStepResult,
} from './toolTypes';

function getCutoutRadius(ctx: ToolContext): number {
  return Math.max(8, Math.round(ctx.style.strokeWidth * 1.4));
}

export const precisionEraseToolHandler: ToolHandler = {
  onDown(_session, meta, ctx): ToolStepResult {
    const radius = getCutoutRadius(ctx);
    const pts = [meta.worldPoint];
    const targetIds = getCarvableTargetIdsForStroke(
      ctx.scene,
      pts,
      radius,
      ctx.enteredGroupId,
    );
    return {
      session: {
        ...createIdleSession('precision-eraser'),
        active: true,
        mode: 'carving',
        startWorld: meta.worldPoint,
        lastWorld: meta.worldPoint,
        startScreen: meta.screenPoint,
        lastScreen: meta.screenPoint,
        points: pts,
        previewIds: targetIds,
        draft: { kind: 'eraserPreview', points: pts, radius },
      },
      commit: { kind: 'none' },
    };
  },

  onMove(session, meta, ctx): ToolStepResult {
    if (!session.active) return { session, commit: { kind: 'none' } };
    const prev = session.points[session.points.length - 1];
    if (prev && distanceBetween(prev, meta.worldPoint) < 2) {
      return { session, commit: { kind: 'none' } };
    }
    const radius = getCutoutRadius(ctx);
    const nextPts = [...session.points, meta.worldPoint];
    const targetIds = getCarvableTargetIdsForStroke(
      ctx.scene,
      nextPts,
      radius,
      ctx.enteredGroupId,
    );
    return {
      session: {
        ...session,
        lastWorld: meta.worldPoint,
        lastScreen: meta.screenPoint,
        points: nextPts,
        previewIds: targetIds,
        draft: { kind: 'eraserPreview', points: nextPts, radius },
      },
      commit: { kind: 'none' },
    };
  },

  onUp(session, meta, ctx): ToolStepResult {
    if (!session.active) {
      return {
        session: createIdleSession('precision-eraser'),
        commit: { kind: 'none' },
      };
    }
    const radius = getCutoutRadius(ctx);
    const finalPts =
      session.points.length === 1 &&
      distanceBetween(session.startWorld, meta.worldPoint) > 0.5
        ? [...session.points, meta.worldPoint]
        : session.points;
    const targetIds = getCarvableTargetIdsForStroke(
      ctx.scene,
      finalPts,
      radius,
      ctx.enteredGroupId,
    );
    if (targetIds.length === 0) {
      return {
        session: createIdleSession('precision-eraser'),
        commit: { kind: 'none' },
      };
    }
    return {
      session: createIdleSession('precision-eraser'),
      commit: {
        kind: 'applyCutouts',
        targetIds,
        worldPoints: finalPts,
        radiusWorld: radius,
      },
    };
  },
};
