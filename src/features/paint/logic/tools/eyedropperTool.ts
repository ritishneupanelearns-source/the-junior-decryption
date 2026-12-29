import { hitTestScene } from '../sceneGeometry';
import { createIdleSession, type ToolHandler, type ToolStepResult } from './toolTypes';

export const eyedropperToolHandler: ToolHandler = {
  onDown(_session, meta, ctx): ToolStepResult {
    if (meta.sampledCanvasColor) {
      return {
        session: createIdleSession('eyedropper'),
        commit: { kind: 'pickColor', color: meta.sampledCanvasColor },
      };
    }

    const hitId = hitTestScene(
      ctx.scene,
      meta.worldPoint,
      ctx.enteredGroupId,
      8 / Math.max(0.25, ctx.viewport.zoom),
    );
    const obj = hitId ? ctx.scene.objectsById[hitId] : undefined;
    if (obj) {
      const color = obj.style.fill ?? obj.style.stroke;
      return {
        session: createIdleSession('eyedropper'),
        commit: { kind: 'pickColor', color },
      };
    }

    return {
      session: createIdleSession('eyedropper'),
      commit: { kind: 'pickColor', color: '#ffffff' },
    };
  },

  onMove(session): ToolStepResult {
    return { session, commit: { kind: 'none' } };
  },

  onUp(): ToolStepResult {
    return { session: createIdleSession('eyedropper'), commit: { kind: 'none' } };
  },
};
