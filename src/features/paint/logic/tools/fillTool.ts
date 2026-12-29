import type { SceneObject } from '../paintTypes';
import { hitTestScene } from '../sceneGeometry';
import { createIdleSession, type ToolHandler, type ToolStepResult } from './toolTypes';

function isDirectlyFillableObject(obj: SceneObject): boolean {
  if (obj.type === 'shape') {
    return (
      obj.shapeKind === 'rect' ||
      obj.shapeKind === 'circle' ||
      obj.shapeKind === 'star' ||
      obj.shapeKind === 'polygon' ||
      obj.shapeKind === 'speech-bubble' ||
      obj.shapeKind === 'thought-bubble' ||
      obj.shapeKind === 'burst'
    );
  }
  if (obj.type === 'stroke') {
    return obj.isClosed;
  }
  if (obj.type === 'combined' || obj.type === 'icon' || obj.type === 'fill-region') {
    return true;
  }
  return false;
}

export const fillToolHandler: ToolHandler = {
  onDown(_session, meta, ctx): ToolStepResult {
    const fillColor = ctx.style.fillColor ?? ctx.style.strokeColor;
    const hitId = hitTestScene(
      ctx.scene,
      meta.worldPoint,
      ctx.enteredGroupId,
      6 / Math.max(0.25, ctx.viewport.zoom),
    );

    if (hitId) {
      const obj = ctx.scene.objectsById[hitId];
      if (obj && obj.type === 'group') {
        return {
          session: createIdleSession('fill'),
          commit: {
            kind: 'notice',
            message: 'Double-click a group first to fill an object inside it!',
          },
        };
      }
      if (obj && isDirectlyFillableObject(obj)) {
        return {
          session: createIdleSession('fill'),
          commit: {
            kind: 'applyFill',
            targetId: obj.id,
            fillColor,
          },
        };
      }
    }

    // Reliable fallback: flood-fill any enclosed pocket bounded by drawn lines or shapes.
    return {
      session: createIdleSession('fill'),
      commit: {
        kind: 'floodFillRegion',
        worldPoint: meta.worldPoint,
        fillColor,
      },
    };
  },

  onMove(session): ToolStepResult {
    return { session, commit: { kind: 'none' } };
  },

  onUp(): ToolStepResult {
    return { session: createIdleSession('fill'), commit: { kind: 'none' } };
  },
};
