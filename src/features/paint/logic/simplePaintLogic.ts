import type { ObjectTransform, Point } from './paintTypes';
import { DEFAULT_ARTBOARD } from './viewport';

export type SimpleToolId = 'brush' | 'eraser' | 'fill' | 'shapes' | 'stickers';
export type SimpleShapeKind = 'circle' | 'rect' | 'star' | 'polygon';
export type SimpleMoveKind = 'jump' | 'spin' | 'grow' | 'hide';
export type DemoActionId = SimpleToolId | 'animate';

export interface SimpleColorOption {
  readonly id: string;
  readonly name: string;
  readonly hex: string;
}

export interface SimpleBrushSize {
  readonly id: 'small' | 'medium' | 'big';
  readonly label: string;
  readonly px: number;
  readonly dotPx: number;
}

export interface SimpleShapeOption {
  readonly id: SimpleShapeKind;
  readonly label: string;
}

export interface SimpleMoveOption {
  readonly id: SimpleMoveKind;
  readonly label: string;
  readonly pastTense: string;
}

export const SIMPLE_ARTBOARD = DEFAULT_ARTBOARD;

export const SIMPLE_COLORS: readonly SimpleColorOption[] = [
  { id: 'ink', name: 'Black', hex: '#192b3a' },
  { id: 'teal', name: 'Teal', hex: '#0e7378' },
  { id: 'sky', name: 'Blue', hex: '#2f9fd6' },
  { id: 'grass', name: 'Green', hex: '#22a34a' },
  { id: 'sun', name: 'Yellow', hex: '#f4b73f' },
  { id: 'coral', name: 'Red', hex: '#ef6062' },
  { id: 'purple', name: 'Purple', hex: '#8e6bab' },
  { id: 'orange', name: 'Orange', hex: '#f97316' },
];

export const SIMPLE_BRUSH_SIZES: readonly SimpleBrushSize[] = [
  { id: 'small', label: 'Small', px: 8, dotPx: 14 },
  { id: 'medium', label: 'Medium', px: 16, dotPx: 24 },
  { id: 'big', label: 'Big', px: 28, dotPx: 36 },
];

export const SIMPLE_SHAPES: readonly SimpleShapeOption[] = [
  { id: 'circle', label: 'Circle' },
  { id: 'rect', label: 'Box' },
  { id: 'star', label: 'Star' },
  { id: 'polygon', label: 'Shape' },
];

export const SIMPLE_STICKER_IDS: readonly string[] = [
  'sun',
  'cloud',
  'tree',
  'rocket',
  'car-red',
  'star-badge',
  'heart',
  'house',
];

export const SIMPLE_MOVES: readonly SimpleMoveOption[] = [
  { id: 'jump', label: 'Jump', pastTense: 'jumped' },
  { id: 'spin', label: 'Spin', pastTense: 'spun' },
  { id: 'grow', label: 'Grow', pastTense: 'grew' },
  { id: 'hide', label: 'Hide', pastTense: 'played peek-a-boo' },
];

export const SIMPLE_DEMO_TEXT: Record<DemoActionId, string> = {
  brush: 'Drag on the paper to draw, or tap to make a dot!',
  eraser: 'Tap a drawing to erase it.',
  fill: 'Tap a shape or the paper to fill it with color.',
  shapes: 'Pick a shape, then tap the paper to place it!',
  stickers: 'Pick a sticker, then tap the paper to stamp it!',
  animate: 'Tap a drawing, pick Jump, Spin, Grow, or Hide, then press Play!',
};

export const SIMPLE_MOVE_DURATION_MS = 900;

/** Keeps every brush point, shape, and sticker strictly inside the paper edges. */
export function clampPointToArtboard(
  point: Point,
  pad = 12,
  width = SIMPLE_ARTBOARD.width,
  height = SIMPLE_ARTBOARD.height,
): Point {
  const safePad = Math.max(4, Math.min(pad, Math.min(width, height) / 3));
  return {
    x: Math.max(safePad, Math.min(width - safePad, point.x)),
    y: Math.max(safePad, Math.min(height - safePad, point.y)),
  };
}

/**
 * Computes the animated transform for one Grade 2 move at normalized progress `t` (0..1).
 * Every move returns smoothly to the drawing's home position when `t` reaches 1.
 */
export function evaluateSimpleMove(
  base: ObjectTransform,
  move: SimpleMoveKind,
  progress: number,
): ObjectTransform {
  const t = Math.max(0, Math.min(1, progress));
  const wave = Math.sin(t * Math.PI);

  switch (move) {
    case 'jump':
      return {
        ...base,
        y: base.y - wave * 64,
      };
    case 'spin':
      return {
        ...base,
        rotation: base.rotation + t * Math.PI * 2,
      };
    case 'grow': {
      const scale = 1 + wave * 0.42;
      return {
        ...base,
        scaleX: base.scaleX * scale,
        scaleY: base.scaleY * scale,
      };
    }
    case 'hide':
      return {
        ...base,
        opacity: Math.max(0.06, base.opacity * (1 - wave)),
      };
  }
}
