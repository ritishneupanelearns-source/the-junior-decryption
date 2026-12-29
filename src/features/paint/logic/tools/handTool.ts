import { panBy } from '../viewport';
import { createIdleSession, type ToolHandler, type ToolStepResult } from './toolTypes';

export const handToolHandler: ToolHandler = {
  onDown(_session, meta): ToolStepResult {
    return {
      session: {
        ...createIdleSession('hand'),
        active: true,
        mode: 'panning',
        startWorld: meta.worldPoint,
        lastWorld: meta.worldPoint,
        startScreen: meta.screenPoint,
        lastScreen: meta.screenPoint,
      },
      commit: { kind: 'none' },
    };
  },

  onMove(session, meta, ctx): ToolStepResult {
    if (!session.active) return { session, commit: { kind: 'none' } };
    const dx = meta.screenPoint.x - session.lastScreen.x;
    const dy = meta.screenPoint.y - session.lastScreen.y;
    return {
      session: {
        ...session,
        lastScreen: meta.screenPoint,
      },
      commit: {
        kind: 'pan',
        viewport: panBy(ctx.viewport, dx, dy),
      },
    };
  },

  onUp(): ToolStepResult {
    return {
      session: createIdleSession('hand'),
      commit: { kind: 'none' },
    };
  },
};
