import type { ToolCategory, ToolId } from './paintTypes';

export type EditActionId = 'duplicate' | 'group' | 'ungroup';

export type ToolPanelItemId = ToolId | EditActionId;

export interface ToolMetadata {
  id: ToolPanelItemId;
  category: ToolCategory;
  name: string;
  shortLabel: string;
  description: string;
  shortcut?: string;
  kind: 'tool' | 'action';
}

export const TOOL_CATEGORIES: readonly { id: ToolCategory; label: string }[] = [
  { id: 'draw', label: 'Draw' },
  { id: 'shapes', label: 'Shapes' },
  { id: 'edit', label: 'Edit' },
  { id: 'extras', label: 'Extras' },
];

export const LEFT_PANEL_CATEGORIES: readonly { id: ToolCategory; label: string }[] = [
  { id: 'draw', label: 'Draw' },
  { id: 'shapes', label: 'Shapes' },
  { id: 'extras', label: 'Extras' },
];

export const TOOL_REGISTRY: readonly ToolMetadata[] = [
  // Draw
  {
    id: 'brush',
    category: 'draw',
    name: 'Brush',
    shortLabel: 'Brush',
    description: 'Paint smooth, bold freehand strokes.',
    shortcut: 'B',
    kind: 'tool',
  },
  {
    id: 'pencil',
    category: 'draw',
    name: 'Pencil',
    shortLabel: 'Pencil',
    description: 'Sketch crisp thin lines for fine details.',
    kind: 'tool',
  },
  {
    id: 'pen',
    category: 'draw',
    name: 'Pen Curve',
    shortLabel: 'Pen',
    description: 'Place points and pull handles to draw smooth Bezier curves.',
    shortcut: 'P',
    kind: 'tool',
  },
  {
    id: 'precision-eraser',
    category: 'draw',
    name: 'Cut Eraser',
    shortLabel: 'Carve',
    description: 'Erase only what lies right under the brush to sculpt custom shapes.',
    kind: 'tool',
  },
  {
    id: 'eraser',
    category: 'draw',
    name: 'Delete Eraser',
    shortLabel: 'DelErase',
    description: 'Tap or drag across any whole layer to delete it cleanly.',
    shortcut: 'E',
    kind: 'tool',
  },
  {
    id: 'fill',
    category: 'draw',
    name: 'Fill Bucket',
    shortLabel: 'Fill',
    description: 'Click inside a closed shape to fill it with color.',
    shortcut: 'F',
    kind: 'tool',
  },
  {
    id: 'eyedropper',
    category: 'draw',
    name: 'Color Picker',
    shortLabel: 'Picker',
    description: 'Sample any color right off your canvas.',
    shortcut: 'I',
    kind: 'tool',
  },

  // Shapes
  {
    id: 'line',
    category: 'shapes',
    name: 'Line',
    shortLabel: 'Line',
    description: 'Drag to draw a straight line (hold Shift for neat angles).',
    kind: 'tool',
  },
  {
    id: 'arrow',
    category: 'shapes',
    name: 'Arrow',
    shortLabel: 'Arrow',
    description: 'Drag to draw a crisp pointing arrow.',
    kind: 'tool',
  },
  {
    id: 'rect',
    category: 'shapes',
    name: 'Rectangle',
    shortLabel: 'Box',
    description: 'Draw boxes and rounded blocks (Shift makes a square).',
    kind: 'tool',
  },
  {
    id: 'circle',
    category: 'shapes',
    name: 'Circle',
    shortLabel: 'Circle',
    description: 'Draw ovals and circles (Shift makes a perfect circle).',
    kind: 'tool',
  },
  {
    id: 'star',
    category: 'shapes',
    name: 'Star',
    shortLabel: 'Star',
    description: 'Draw a bright 5-point star shape.',
    kind: 'tool',
  },
  {
    id: 'polygon',
    category: 'shapes',
    name: 'Polygon',
    shortLabel: 'Poly',
    description: 'Draw a multi-sided shape (pick 3 to 10 sides below).',
    kind: 'tool',
  },
  {
    id: 'speech-bubble',
    category: 'shapes',
    name: 'Speech Bubble',
    shortLabel: 'Speech',
    description: 'Draw a comic-style speech callout bubble for stories.',
    kind: 'tool',
  },
  {
    id: 'thought-bubble',
    category: 'shapes',
    name: 'Thought Cloud',
    shortLabel: 'Thought',
    description: 'Draw a fluffy cloud callout shape.',
    kind: 'tool',
  },
  {
    id: 'burst',
    category: 'shapes',
    name: 'Comic Burst',
    shortLabel: 'Burst',
    description: 'Draw an energetic starburst callout badge.',
    kind: 'tool',
  },

  // Edit
  {
    id: 'select',
    category: 'edit',
    name: 'Select & Transform',
    shortLabel: 'Select',
    description: 'Pick, move, resize, or rotate any object; double-click groups.',
    shortcut: 'V',
    kind: 'tool',
  },
  {
    id: 'lasso',
    category: 'edit',
    name: 'Lasso Select',
    shortLabel: 'Lasso',
    description: 'Draw a loop around objects to select them together.',
    shortcut: 'L',
    kind: 'tool',
  },
  {
    id: 'move',
    category: 'edit',
    name: 'Move',
    shortLabel: 'Move',
    description: 'Drag selected objects anywhere on the canvas.',
    kind: 'tool',
  },
  {
    id: 'resize',
    category: 'edit',
    name: 'Resize',
    shortLabel: 'Resize',
    description: 'Drag on any object or corner handle to grow or shrink it.',
    kind: 'tool',
  },
  {
    id: 'rotate',
    category: 'edit',
    name: 'Rotate',
    shortLabel: 'Rotate',
    description: 'Drag around an object to spin it smoothly.',
    kind: 'tool',
  },
  {
    id: 'duplicate',
    category: 'edit',
    name: 'Duplicate',
    shortLabel: 'Dup',
    description: 'Make an instant copy of the selected object or group.',
    shortcut: 'Ctrl+D',
    kind: 'action',
  },
  {
    id: 'group',
    category: 'edit',
    name: 'Group',
    shortLabel: 'Group',
    description: 'Lock 2 or more selected items together into one group.',
    shortcut: 'Ctrl+G',
    kind: 'action',
  },
  {
    id: 'ungroup',
    category: 'edit',
    name: 'Ungroup',
    shortLabel: 'Ungroup',
    description: 'Break a group back into separate pieces.',
    shortcut: 'Ctrl+Shift+G',
    kind: 'action',
  },

  // Extras
  {
    id: 'text',
    category: 'extras',
    name: 'Text',
    shortLabel: 'Text',
    description: 'Click anywhere to type a clean editable title or label.',
    shortcut: 'T',
    kind: 'tool',
  },
  {
    id: 'sticker',
    category: 'extras',
    name: 'Stickers',
    shortLabel: 'Stickers',
    description: 'Stamp fun cars, traffic lights, trees, and badges.',
    kind: 'tool',
  },
  {
    id: 'icon-stamp',
    category: 'extras',
    name: 'Icon Gallery',
    shortLabel: 'Icons',
    description: 'Search 2,000+ crisp vector icons and stamp them on canvas.',
    kind: 'tool',
  },
  {
    id: 'image',
    category: 'extras',
    name: 'Import Image',
    shortLabel: 'Image',
    description: 'Bring in a PNG, JPG, or SVG picture from your device.',
    kind: 'tool',
  },
  {
    id: 'rainbow-brush',
    category: 'extras',
    name: 'Rainbow Brush',
    shortLabel: 'Rainbow',
    description: 'Special brush that paints colorful rainbow strokes.',
    kind: 'tool',
  },
  {
    id: 'glow-brush',
    category: 'extras',
    name: 'Glow Brush',
    shortLabel: 'Glow',
    description: 'Special brush with a soft neon halo around strokes.',
    kind: 'tool',
  },
  {
    id: 'dotted-brush',
    category: 'extras',
    name: 'Dotted Brush',
    shortLabel: 'Dotted',
    description: 'Special brush that draws playful dashed dot trails.',
    kind: 'tool',
  },
];

const TOOL_MAP: Record<ToolPanelItemId, ToolMetadata> = Object.fromEntries(
  TOOL_REGISTRY.map((item) => [item.id, item]),
) as Record<ToolPanelItemId, ToolMetadata>;

export function getToolMetadata(id: ToolPanelItemId): ToolMetadata {
  return TOOL_MAP[id];
}

export function getToolsByCategory(category: ToolCategory): ToolMetadata[] {
  return TOOL_REGISTRY.filter((item) => item.category === category);
}
