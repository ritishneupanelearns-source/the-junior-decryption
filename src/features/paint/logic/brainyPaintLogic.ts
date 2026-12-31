export type BrainyPaintTool =
  | 'lasso'
  | 'select'
  | 'eraser'
  | 'fill'
  | 'picker'
  | 'zoom'
  | 'pencil'
  | 'brush'
  | 'spray'
  | 'pen'
  | 'words'
  | 'line'
  | 'curve'
  | 'square'
  | 'corners'
  | 'circle'
  | 'round'
  | 'star'
  | 'triangle';

export interface BrainyToolDef {
  readonly id: BrainyPaintTool;
  readonly label: string;
  readonly help: string;
}

export interface BrainyPaintColor {
  readonly name: string;
  readonly hex: string;
}

export interface Point {
  x: number;
  y: number;
}

export interface BezierAnchor {
  anchor: Point;
  inHandle: Point | null;
  outHandle: Point | null;
}

export const BRAINY_CANVAS_WIDTH = 1000;
export const BRAINY_CANVAS_HEIGHT = 560;
export const BRAINY_MAX_UNDO = 25;
export const BRAINY_MIN_BRUSH_SIZE = 2;
export const BRAINY_MAX_BRUSH_SIZE = 64;
export const BRAINY_BRUSH_STEP = 4;

export const BRAINY_TOOLS: readonly BrainyToolDef[] = [
  { id: 'lasso', label: 'Lasso', help: 'Draw around something, then drag it' },
  { id: 'select', label: 'Select', help: 'Drag a box, then drag inside to move it' },
  { id: 'eraser', label: 'Eraser', help: 'Rub out cleanly' },
  { id: 'fill', label: 'Fill', help: 'Tap a space to splash it with color' },
  {
    id: 'picker',
    label: 'Pick',
    help: 'Move over the paper to zoom in, then tap to pick a color',
  },
  { id: 'zoom', label: 'Zoom', help: 'Tap to zoom in, tap again to zoom out' },
  { id: 'pencil', label: 'Pencil', help: 'Sketch crisp thin lines' },
  { id: 'brush', label: 'Brush', help: 'Paint smooth colorful strokes' },
  { id: 'spray', label: 'Spray', help: 'Mist dots of color' },
  {
    id: 'pen',
    label: 'Pen',
    help: 'Tap for sharp corners, drag for smooth curves — tap start to close or press Enter!',
  },
  { id: 'words', label: 'Words', help: 'Tap anywhere on the paper to type words' },
  { id: 'line', label: 'Line', help: 'Drag to draw a straight line' },
  { id: 'curve', label: 'Curve', help: 'Drag a line, then tap to bend it' },
  { id: 'square', label: 'Box', help: 'Drag to draw a box' },
  { id: 'round', label: 'Soft Box', help: 'Drag to draw a box with soft corners' },
  { id: 'circle', label: 'Circle', help: 'Drag to draw a circle' },
  { id: 'triangle', label: 'Triangle', help: 'Drag to draw a triangle' },
  { id: 'corners', label: 'Corners', help: 'Tap each corner, then tap the first dot' },
  { id: 'star', label: 'Star', help: 'Tap to stamp a bright star' },
];

export const BRAINY_PAINT_COLORS: readonly BrainyPaintColor[] = [
  { name: 'Black', hex: '#192B3A' },
  { name: 'Red', hex: '#E5383B' },
  { name: 'Orange', hex: '#F58A1F' },
  { name: 'Yellow', hex: '#FFD23F' },
  { name: 'Green', hex: '#4CAF50' },
  { name: 'Blue', hex: '#2F80DE' },
  { name: 'Purple', hex: '#8E6BAB' },
  { name: 'Brown', hex: '#8B5A3C' },
  { name: 'White', hex: '#FFFFFF' },
  { name: 'Pink', hex: '#F78FC3' },
  { name: 'Peach', hex: '#FFD3B0' },
  { name: 'Light yellow', hex: '#FDEBBD' },
  { name: 'Light green', hex: '#A8E063' },
  { name: 'Sky', hex: '#7CCCE5' },
  { name: 'Teal', hex: '#1BA2A8' },
  { name: 'Grey', hex: '#9AA5AD' },
];

export const BRAINY_QUICK_SIZES: readonly { label: string; px: number }[] = [
  { label: 'Small', px: 6 },
  { label: 'Medium', px: 16 },
  { label: 'Big', px: 34 },
];

export function getToolDef(id: BrainyPaintTool): BrainyToolDef {
  return BRAINY_TOOLS.find((t) => t.id === id) ?? BRAINY_TOOLS[0]!;
}

export function clampBrushSize(size: number): number {
  return Math.max(
    BRAINY_MIN_BRUSH_SIZE,
    Math.min(BRAINY_MAX_BRUSH_SIZE, Math.round(size)),
  );
}

export function clampToBrainyPaper(x: number, y: number): Point {
  return {
    x: Math.max(0, Math.min(BRAINY_CANVAS_WIDTH, x)),
    y: Math.max(0, Math.min(BRAINY_CANVAS_HEIGHT, y)),
  };
}

/**
 * Iterative stack flood fill on a 1000x560 canvas ImageData buffer.
 * Uses a tolerant RGB distance so anti-aliased brush edges fill cleanly.
 */
export function floodFillImageData(
  img: ImageData,
  startX: number,
  startY: number,
  hexColor: string,
  tolerance = 90,
): ImageData {
  const width = img.width;
  const height = img.height;
  const px = Math.max(0, Math.min(width - 1, Math.floor(startX)));
  const py = Math.max(0, Math.min(height - 1, Math.floor(startY)));
  const d = img.data;
  const startIdx = (py * width + px) * 4;
  const oldR = d[startIdx] ?? 255;
  const oldG = d[startIdx + 1] ?? 255;
  const oldB = d[startIdx + 2] ?? 255;

  const num = Number.parseInt(hexColor.slice(1), 16);
  const newR = (num >> 16) & 255;
  const newG = (num >> 8) & 255;
  const newB = num & 255;

  if (Math.abs(oldR - newR) + Math.abs(oldG - newG) + Math.abs(oldB - newB) <= 6) {
    return img;
  }

  const total = width * height;
  const seen = new Uint8Array(total);
  const stack: number[] = [py * width + px];

  while (stack.length > 0) {
    const idx = stack.pop()!;
    if (seen[idx]) continue;
    seen[idx] = 1;
    const k = idx * 4;
    const r = d[k] ?? 0;
    const g = d[k + 1] ?? 0;
    const b = d[k + 2] ?? 0;
    if (Math.abs(r - oldR) + Math.abs(g - oldG) + Math.abs(b - oldB) > tolerance) {
      continue;
    }
    d[k] = newR;
    d[k + 1] = newG;
    d[k + 2] = newB;
    d[k + 3] = 255;

    const col = idx % width;
    if (col > 0) stack.push(idx - 1);
    if (col < width - 1) stack.push(idx + 1);
    if (idx >= width) stack.push(idx - width);
    if (idx < total - width) stack.push(idx + width);
  }

  return img;
}

export function traceBezierAnchors(
  ctx: CanvasRenderingContext2D,
  nodes: readonly BezierAnchor[],
  closed: boolean,
): void {
  const first = nodes[0];
  if (!first) return;
  ctx.beginPath();
  ctx.moveTo(first.anchor.x, first.anchor.y);
  const segCount = closed ? nodes.length : nodes.length - 1;
  for (let i = 0; i < segCount; i += 1) {
    const a = nodes[i];
    const b = nodes[(i + 1) % nodes.length];
    if (!a || !b) continue;
    const c1 = a.outHandle ?? a.anchor;
    const c2 = b.inHandle ?? b.anchor;
    ctx.bezierCurveTo(c1.x, c1.y, c2.x, c2.y, b.anchor.x, b.anchor.y);
  }
  if (closed) {
    ctx.closePath();
  }
}
