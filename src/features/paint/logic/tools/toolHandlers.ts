import type { ToolId } from '../paintTypes';
import { drawToolHandler } from './drawTool';
import { eraseToolHandler } from './eraseTool';
import { eyedropperToolHandler } from './eyedropperTool';
import { fillToolHandler } from './fillTool';
import { handToolHandler } from './handTool';
import { lassoToolHandler } from './lassoTool';
import { precisionEraseToolHandler } from './precisionEraseTool';
import { selectToolHandler } from './selectTool';
import { shapeToolHandler } from './shapeTool';
import { stickerToolHandler } from './stickerTool';
import { textToolHandler } from './textTool';
import type { ToolHandler } from './toolTypes';

const TOOL_HANDLERS: Partial<Record<ToolId, ToolHandler>> = {
  select: selectToolHandler,
  move: selectToolHandler,
  resize: selectToolHandler,
  rotate: selectToolHandler,
  lasso: lassoToolHandler,
  hand: handToolHandler,
  brush: drawToolHandler,
  pencil: drawToolHandler,
  eraser: eraseToolHandler,
  'precision-eraser': precisionEraseToolHandler,
  fill: fillToolHandler,
  eyedropper: eyedropperToolHandler,
  'rainbow-brush': drawToolHandler,
  'glow-brush': drawToolHandler,
  'dotted-brush': drawToolHandler,
  line: shapeToolHandler,
  arrow: shapeToolHandler,
  rect: shapeToolHandler,
  circle: shapeToolHandler,
  star: shapeToolHandler,
  polygon: shapeToolHandler,
  'speech-bubble': shapeToolHandler,
  'thought-bubble': shapeToolHandler,
  burst: shapeToolHandler,
  text: textToolHandler,
  sticker: stickerToolHandler,
};

export function getToolHandler(toolId: ToolId): ToolHandler {
  return TOOL_HANDLERS[toolId] ?? selectToolHandler;
}
