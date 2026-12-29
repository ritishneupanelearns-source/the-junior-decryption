import { createObjectId } from '../groupOperations';
import type { StickerObject } from '../paintTypes';
import { createDefaultTransform } from '../sceneGeometry';
import { createIdleSession, type ToolHandler, type ToolStepResult } from './toolTypes';

export const stickerToolHandler: ToolHandler = {
  onDown(_session, meta, ctx): ToolStepResult {
    const sticker: StickerObject = {
      id: createObjectId('stk'),
      name: `Sticker ${ctx.style.stickerLabel}`,
      type: 'sticker',
      parentId: ctx.enteredGroupId,
      stickerId: ctx.style.stickerId,
      label: ctx.style.stickerLabel,
      size: ctx.style.stickerSize,
      transform: createDefaultTransform(meta.worldPoint.x, meta.worldPoint.y),
      style: {
        stroke: ctx.style.strokeColor,
        strokeWidth: ctx.style.strokeWidth,
        fill: null,
        brushKind: 'solid',
      },
    };
    return {
      session: createIdleSession('sticker'),
      commit: { kind: 'addObject', object: sticker, selectId: sticker.id },
    };
  },

  onMove(session): ToolStepResult {
    return { session, commit: { kind: 'none' } };
  },

  onUp(): ToolStepResult {
    return { session: createIdleSession('sticker'), commit: { kind: 'none' } };
  },
};
