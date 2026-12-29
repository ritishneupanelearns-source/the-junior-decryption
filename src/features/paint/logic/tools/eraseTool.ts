import { hitTestScene } from '../sceneGeometry';
import {
  createIdleSession,
  type ToolContext,
  type ToolHandler,
  type ToolStepResult,
} from './toolTypes';

function collectHit(
  existing: readonly string[],
  ctx: ToolContext,
  worldPoint: { x: number; y: number },
): string[] {
  const hitId = hitTestScene(
    ctx.scene,
    worldPoint,
    ctx.enteredGroupId,
    10 / Math.max(0.25, ctx.viewport.zoom),
  );
  if (!hitId || existing.includes(hitId)) {
    return [...existing];
  }
  return [...existing, hitId];
}

export const eraseToolHandler: ToolHandler = {
  onDown(_session, meta, ctx): ToolStepResult {
    const targets = collectHit([], ctx, meta.worldPoint);
    return {
      session: {
        ...createIdleSession('eraser'),
        active: true,
        mode: 'erasing',
        startWorld: meta.worldPoint,
        lastWorld: meta.worldPoint,
        startScreen: meta.screenPoint,
        lastScreen: meta.screenPoint,
        previewIds: targets,
        draft:
          targets.length > 0
            ? { kind: 'eraseHighlight', targetIds: targets }
            : { kind: 'none' },
      },
      commit: { kind: 'none' },
    };
  },

  onMove(session, meta, ctx): ToolStepResult {
    if (!session.active) return { session, commit: { kind: 'none' } };
    const targets = collectHit(session.previewIds, ctx, meta.worldPoint);
    return {
      session: {
        ...session,
        lastWorld: meta.worldPoint,
        lastScreen: meta.screenPoint,
        previewIds: targets,
        draft:
          targets.length > 0
            ? { kind: 'eraseHighlight', targetIds: targets }
            : { kind: 'none' },
      },
      commit: { kind: 'none' },
    };
  },

  onUp(session, meta, ctx): ToolStepResult {
    if (!session.active) {
      return { session: createIdleSession('eraser'), commit: { kind: 'none' } };
    }
    const targets = collectHit(session.previewIds, ctx, meta.worldPoint);
    return {
      session: createIdleSession('eraser'),
      commit: targets.length > 0 ? { kind: 'deleteIds', ids: targets } : { kind: 'none' },
    };
  },
};
