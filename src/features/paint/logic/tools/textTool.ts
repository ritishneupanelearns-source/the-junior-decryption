import { hitTestScene } from '../sceneGeometry';
import { createIdleSession, type ToolHandler, type ToolStepResult } from './toolTypes';

export const textToolHandler: ToolHandler = {
  onDown(_session, meta, ctx): ToolStepResult {
    const hitId = hitTestScene(
      ctx.scene,
      meta.worldPoint,
      ctx.enteredGroupId,
      8 / Math.max(0.25, ctx.viewport.zoom),
    );
    const hitObj = hitId ? ctx.scene.objectsById[hitId] : undefined;
    if (hitObj && hitObj.type === 'text') {
      return {
        session: createIdleSession('text'),
        commit: {
          kind: 'openTextEditor',
          worldPoint: { x: hitObj.transform.x, y: hitObj.transform.y },
          objectId: hitObj.id,
        },
      };
    }

    return {
      session: createIdleSession('text'),
      commit: {
        kind: 'openTextEditor',
        worldPoint: meta.worldPoint,
      },
    };
  },

  onMove(session): ToolStepResult {
    return { session, commit: { kind: 'none' } };
  },

  onUp(): ToolStepResult {
    return { session: createIdleSession('text'), commit: { kind: 'none' } };
  },
};
