import { getLocalBounds } from '../logic/sceneGeometry';
import type { OnionGhostFrame } from '../logic/timelineEvaluator';
import type {
  ArtboardSpec,
  BoundingBox,
  ObjectStyle,
  ObjectTransform,
  PathNode,
  Point,
  SceneObject,
  SceneSnapshot,
  ShapeObject,
  StrokeObject,
  ViewportState,
} from '../logic/paintTypes';
import { DEFAULT_ARTBOARD } from '../logic/viewport';
import { drawStickerVector } from './assetStore';

export interface RenderSceneOptions {
  viewport: ViewportState;
  artboard?: ArtboardSpec;
  clipToArtboard?: boolean;
  transformOverrides?: Record<string, ObjectTransform>;
  glowById?: Record<string, number>;
  onionFrames?: readonly OnionGhostFrame[];
  previewObject?: SceneObject | null;
  marqueeRect?: BoundingBox | null;
  lassoPoints?: readonly Point[] | null;
  eraseHighlightIds?: readonly string[] | null;
  eraserBrushPreview?: { points: readonly Point[]; radius: number } | null;
  enteredGroupId?: string | null;
  imageLookup?: (dataUrl: string) => HTMLImageElement | null;
}

const RAINBOW_COLORS = ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#8b5cf6', '#ec4899'];

let sharedCutoutCanvas: HTMLCanvasElement | null = null;
let sharedGhostCanvas: HTMLCanvasElement | null = null;

function getScratchCanvas(
  kind: 'cutout' | 'ghost',
  width: number,
  height: number,
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  let el = kind === 'cutout' ? sharedCutoutCanvas : sharedGhostCanvas;
  if (!el) {
    el = document.createElement('canvas');
    if (kind === 'cutout') sharedCutoutCanvas = el;
    else sharedGhostCanvas = el;
  }
  const w = Math.max(4, Math.min(2400, Math.ceil(width)));
  const h = Math.max(4, Math.min(2400, Math.ceil(height)));
  if (el.width !== w) el.width = w;
  if (el.height !== h) el.height = h;
  return el;
}

function applyObjectTransform(
  ctx: CanvasRenderingContext2D,
  transform: ObjectTransform,
): void {
  ctx.translate(transform.x, transform.y);
  ctx.rotate(transform.rotation);
  ctx.scale(transform.scaleX, transform.scaleY);
  ctx.globalAlpha *= Math.max(0, Math.min(1, transform.opacity));
}

function applyStrokeStyle(ctx: CanvasRenderingContext2D, style: ObjectStyle): void {
  if (style.lineCap === 'butt') {
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'miter';
    ctx.miterLimit = 6;
  } else {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }

  const strokeKind =
    style.brushKind === 'dotted' && !style.strokeStyle
      ? 'dotted'
      : (style.strokeStyle ?? 'solid');

  if (strokeKind === 'dashed') {
    ctx.setLineDash([
      Math.max(2, style.dashLength ?? 12),
      Math.max(2, style.dashGap ?? 8),
    ]);
  } else if (strokeKind === 'dotted') {
    ctx.setLineDash([
      Math.max(1.5, style.strokeWidth * 0.15),
      Math.max(4, style.dashGap ?? Math.max(8, style.strokeWidth * 1.6)),
    ]);
  } else {
    ctx.setLineDash([]);
  }

  if (style.featherBlur && style.featherBlur > 0) {
    ctx.shadowColor = style.stroke;
    ctx.shadowBlur = style.featherBlur;
  } else if (style.brushKind === 'glow') {
    ctx.shadowColor = style.stroke;
    ctx.shadowBlur = Math.max(10, style.strokeWidth * 2);
  }
}

function traceSmoothPoints(
  ctx: CanvasRenderingContext2D,
  points: readonly Point[],
): void {
  const first = points[0];
  if (!first) return;
  ctx.moveTo(first.x, first.y);
  if (points.length === 1) {
    ctx.lineTo(first.x + 0.1, first.y + 0.1);
    return;
  }
  for (let i = 1; i < points.length - 1; i += 1) {
    const curr = points[i];
    const next = points[i + 1];
    if (!curr || !next) continue;
    const midX = (curr.x + next.x) / 2;
    const midY = (curr.y + next.y) / 2;
    ctx.quadraticCurveTo(curr.x, curr.y, midX, midY);
  }
  const last = points[points.length - 1];
  if (last) {
    ctx.lineTo(last.x, last.y);
  }
}

function traceBezierPath(
  ctx: CanvasRenderingContext2D,
  nodes: readonly PathNode[],
  closed: boolean,
): void {
  const first = nodes[0];
  if (!first) return;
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

function drawOvalNibStroke(ctx: CanvasRenderingContext2D, obj: StrokeObject): void {
  const { points, style } = obj;
  if (points.length === 0) return;
  const rx = Math.max(2, style.strokeWidth * 0.65);
  const ry = Math.max(1.2, style.strokeWidth * 0.34);
  ctx.fillStyle = style.stroke;
  if (style.featherBlur && style.featherBlur > 0) {
    ctx.shadowColor = style.stroke;
    ctx.shadowBlur = style.featherBlur;
  }

  for (let i = 0; i < points.length; i += 1) {
    const a = points[i];
    if (!a) continue;
    const b = points[Math.min(points.length - 1, i + 1)] ?? a;
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    const dist = i < points.length - 1 ? Math.hypot(b.x - a.x, b.y - a.y) : 0;
    const steps = Math.max(1, Math.ceil(dist / 2.2));
    for (let s = 0; s < steps; s += 1) {
      const t = s / steps;
      const x = a.x + (b.x - a.x) * t;
      const y = a.y + (b.y - a.y) * t;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, angle + Math.PI / 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawStrokeObject(ctx: CanvasRenderingContext2D, obj: StrokeObject): void {
  const { points, style, pathNodes } = obj;
  if (points.length === 0 && (!pathNodes || pathNodes.length === 0)) return;

  ctx.save();
  if (style.lineCap === 'oval' && !pathNodes?.length && style.brushKind === 'solid') {
    if (obj.isClosed && style.fill && points.length > 2) {
      ctx.beginPath();
      traceSmoothPoints(ctx, points);
      ctx.closePath();
      ctx.fillStyle = style.fill;
      ctx.fill();
    }
    drawOvalNibStroke(ctx, obj);
    ctx.restore();
    return;
  }

  applyStrokeStyle(ctx, style);

  if (style.brushKind === 'rainbow' && points.length > 1 && !pathNodes?.length) {
    ctx.lineWidth = style.strokeWidth;
    for (let i = 1; i < points.length; i += 1) {
      const a = points[i - 1];
      const b = points[i];
      if (!a || !b) continue;
      ctx.beginPath();
      ctx.strokeStyle = RAINBOW_COLORS[i % RAINBOW_COLORS.length] ?? style.stroke;
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  ctx.beginPath();
  if (pathNodes && pathNodes.length >= 2) {
    traceBezierPath(ctx, pathNodes, obj.isClosed);
  } else {
    traceSmoothPoints(ctx, points);
    if (obj.isClosed) {
      ctx.closePath();
    }
  }

  if (obj.isClosed && style.fill) {
    ctx.fillStyle = style.fill;
    ctx.fill();
  }

  ctx.strokeStyle = style.stroke;
  ctx.lineWidth = style.strokeWidth;
  if (style.brushKind === 'pencil') {
    ctx.globalAlpha *= 0.86;
  }
  if (style.strokeWidth > 0) {
    ctx.stroke();
  }
  ctx.restore();
}

function tracePolygonPath(
  ctx: CanvasRenderingContext2D,
  rx: number,
  ry: number,
  sides: number,
): void {
  for (let i = 0; i < sides; i += 1) {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / sides;
    const x = Math.cos(angle) * rx;
    const y = Math.sin(angle) * ry;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function traceStarPath(
  ctx: CanvasRenderingContext2D,
  outerRx: number,
  outerRy: number,
  pointsCount = 5,
): void {
  const total = pointsCount * 2;
  for (let i = 0; i < total; i += 1) {
    const angle = -Math.PI / 2 + (i * Math.PI) / pointsCount;
    const factor = i % 2 === 0 ? 1 : 0.46;
    const x = Math.cos(angle) * outerRx * factor;
    const y = Math.sin(angle) * outerRy * factor;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function traceSpeechBubblePath(
  ctx: CanvasRenderingContext2D,
  hw: number,
  hh: number,
): void {
  const bodyBottom = hh * 0.56;
  const r = Math.max(4, Math.min(18, hw * 0.3, (hh + bodyBottom) * 0.25));
  const left = -hw;
  const right = hw;
  const top = -hh;
  ctx.moveTo(left + r, top);
  ctx.lineTo(right - r, top);
  ctx.quadraticCurveTo(right, top, right, top + r);
  ctx.lineTo(right, bodyBottom - r);
  ctx.quadraticCurveTo(right, bodyBottom, right - r, bodyBottom);
  // Speech tail
  ctx.lineTo(-hw * 0.15, bodyBottom);
  ctx.lineTo(-hw * 0.52, hh);
  ctx.lineTo(-hw * 0.46, bodyBottom);
  ctx.lineTo(left + r, bodyBottom);
  ctx.quadraticCurveTo(left, bodyBottom, left, bodyBottom - r);
  ctx.lineTo(left, top + r);
  ctx.quadraticCurveTo(left, top, left + r, top);
  ctx.closePath();
}

function traceThoughtBubblePath(
  ctx: CanvasRenderingContext2D,
  hw: number,
  hh: number,
): void {
  const cy = -hh * 0.14;
  const rx = hw * 0.92;
  const ry = hh * 0.68;
  const puffs = 10;
  for (let i = 0; i < puffs; i += 1) {
    const a1 = (i * Math.PI * 2) / puffs;
    const a2 = ((i + 1) * Math.PI * 2) / puffs;
    const amid = (a1 + a2) / 2;
    const x1 = Math.cos(a1) * rx * 0.88;
    const y1 = cy + Math.sin(a1) * ry * 0.86;
    const cx = Math.cos(amid) * rx * 1.15;
    const cyCtrl = cy + Math.sin(amid) * ry * 1.18;
    const x2 = Math.cos(a2) * rx * 0.88;
    const y2 = cy + Math.sin(a2) * ry * 0.86;
    if (i === 0) ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(cx, cyCtrl, x2, y2);
  }
  ctx.closePath();
}

function traceBurstPath(ctx: CanvasRenderingContext2D, hw: number, hh: number): void {
  const spikes = 12;
  const total = spikes * 2;
  for (let i = 0; i < total; i += 1) {
    const angle = -Math.PI / 2 + (i * Math.PI) / spikes;
    const factor = i % 2 === 0 ? 1 : 0.68;
    const x = Math.cos(angle) * hw * factor;
    const y = Math.sin(angle) * hh * factor;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawShapeObject(ctx: CanvasRenderingContext2D, obj: ShapeObject): void {
  ctx.save();
  applyStrokeStyle(ctx, obj.style);
  ctx.strokeStyle = obj.style.stroke;
  ctx.lineWidth = obj.style.strokeWidth;

  if (obj.shapeKind === 'line' || obj.shapeKind === 'arrow') {
    const x1 = obj.x1 ?? -obj.width / 2;
    const y1 = obj.y1 ?? 0;
    const x2 = obj.x2 ?? obj.width / 2;
    const y2 = obj.y2 ?? 0;

    if (obj.style.fill && obj.shapeKind === 'line') {
      // Filled ribbon pill around the line when line Fill is enabled
      ctx.save();
      ctx.strokeStyle = obj.style.fill;
      ctx.lineWidth = obj.style.strokeWidth + 8;
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    if (obj.shapeKind === 'arrow') {
      const angle = Math.atan2(y2 - y1, x2 - x1);
      const headLen = Math.max(12, obj.style.strokeWidth * 3);
      const pLeft = {
        x: x2 - headLen * Math.cos(angle - Math.PI / 6),
        y: y2 - headLen * Math.sin(angle - Math.PI / 6),
      };
      const pRight = {
        x: x2 - headLen * Math.cos(angle + Math.PI / 6),
        y: y2 - headLen * Math.sin(angle + Math.PI / 6),
      };
      ctx.beginPath();
      ctx.setLineDash([]);
      ctx.moveTo(x2, y2);
      ctx.lineTo(pLeft.x, pLeft.y);
      if (obj.style.fill) {
        ctx.lineTo(pRight.x, pRight.y);
        ctx.closePath();
        ctx.fillStyle = obj.style.fill;
        ctx.fill();
      } else {
        ctx.moveTo(x2, y2);
        ctx.lineTo(pRight.x, pRight.y);
      }
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  const hw = obj.width / 2;
  const hh = obj.height / 2;

  ctx.beginPath();
  switch (obj.shapeKind) {
    case 'rect':
      ctx.roundRect(-hw, -hh, obj.width, obj.height, Math.min(12, hw / 3, hh / 3));
      break;
    case 'circle':
      ctx.ellipse(0, 0, Math.max(1, hw), Math.max(1, hh), 0, 0, Math.PI * 2);
      break;
    case 'star':
      traceStarPath(ctx, hw, hh);
      break;
    case 'polygon':
      tracePolygonPath(ctx, hw, hh, obj.sides ?? 6);
      break;
    case 'speech-bubble':
      traceSpeechBubblePath(ctx, hw, hh);
      break;
    case 'thought-bubble':
      traceThoughtBubblePath(ctx, hw, hh);
      break;
    case 'burst':
      traceBurstPath(ctx, hw, hh);
      break;
  }

  if (obj.style.fill) {
    ctx.fillStyle = obj.style.fill;
    ctx.fill();
  }
  if (obj.style.strokeWidth > 0) {
    ctx.stroke();
  }

  if (obj.shapeKind === 'thought-bubble') {
    const bubbles = [
      { x: -hw * 0.42, y: hh * 0.68, r: Math.max(4, Math.min(hw, hh) * 0.11) },
      { x: -hw * 0.6, y: hh * 0.88, r: Math.max(2.5, Math.min(hw, hh) * 0.065) },
    ];
    for (const b of bubbles) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      if (obj.style.fill) {
        ctx.fillStyle = obj.style.fill;
        ctx.fill();
      }
      if (obj.style.strokeWidth > 0) ctx.stroke();
    }
  }
  ctx.restore();
}

type RendererFn = (
  ctx: CanvasRenderingContext2D,
  obj: SceneObject,
  scene: SceneSnapshot,
  opts: RenderSceneOptions,
) => void;

const OBJECT_RENDERERS: Record<SceneObject['type'], RendererFn> = {
  stroke: (ctx, obj) => {
    if (obj.type === 'stroke') drawStrokeObject(ctx, obj);
  },
  shape: (ctx, obj) => {
    if (obj.type === 'shape') drawShapeObject(ctx, obj);
  },
  text: (ctx, obj) => {
    if (obj.type !== 'text') return;
    ctx.save();
    ctx.fillStyle = obj.style.stroke;
    ctx.font = `700 ${obj.fontSize}px 'SF Pro Rounded', 'Nunito', system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const lines = obj.text.split('\n');
    const lineHeight = obj.fontSize * 1.25;
    const startY = -((lines.length - 1) * lineHeight) / 2;
    lines.forEach((line, idx) => {
      ctx.fillText(line, 0, startY + idx * lineHeight);
    });
    ctx.restore();
  },
  sticker: (ctx, obj) => {
    if (obj.type !== 'sticker') return;
    drawStickerVector(ctx, obj.stickerId, obj.size, obj.label);
  },
  image: (ctx, obj, _scene, opts) => {
    if (obj.type !== 'image') return;
    const img = opts.imageLookup?.(obj.dataUrl);
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, -obj.width / 2, -obj.height / 2, obj.width, obj.height);
    } else {
      ctx.save();
      ctx.fillStyle = '#ede4ff';
      ctx.strokeStyle = '#7c3aed';
      ctx.lineWidth = 2;
      ctx.fillRect(-obj.width / 2, -obj.height / 2, obj.width, obj.height);
      ctx.strokeRect(-obj.width / 2, -obj.height / 2, obj.width, obj.height);
      ctx.restore();
    }
  },
  'fill-region': (ctx, obj, _scene, opts) => {
    if (obj.type !== 'fill-region') return;
    const img = opts.imageLookup?.(obj.dataUrl);
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, -obj.width / 2, -obj.height / 2, obj.width, obj.height);
    } else {
      ctx.save();
      ctx.fillStyle = obj.style.fill ?? obj.color;
      ctx.fillRect(-obj.width / 2, -obj.height / 2, obj.width, obj.height);
      ctx.restore();
    }
  },
  icon: (ctx, obj, _scene, opts) => {
    if (obj.type !== 'icon') return;
    const fillAttr = obj.style.fill ?? 'none';
    const tinted = obj.svgMarkup
      .replace(/stroke="currentColor"/g, `stroke="${obj.style.stroke}"`)
      .replace(/fill="none"/g, `fill="${fillAttr}"`);
    const url = `data:image/svg+xml;utf8,${encodeURIComponent(tinted)}`;
    const img = opts.imageLookup?.(url);
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, -obj.size / 2, -obj.size / 2, obj.size, obj.size);
    } else {
      ctx.save();
      ctx.strokeStyle = obj.style.stroke;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(
        -obj.size / 3,
        -obj.size / 3,
        (obj.size * 2) / 3,
        (obj.size * 2) / 3,
      );
      ctx.restore();
    }
  },
  group: (ctx, obj, scene, opts) => {
    if (obj.type !== 'group') return;
    for (const childId of obj.childIds) {
      const child = scene.objectsById[childId];
      if (!child) continue;
      drawObjectNode(ctx, child, scene, opts);
    }
  },
  combined: (ctx, obj, scene, opts) => {
    if (obj.type !== 'combined') return;
    for (const part of obj.parts) {
      drawObjectNode(ctx, part, scene, opts);
    }
  },
};

function drawObjectContentsWithCutouts(
  ctx: CanvasRenderingContext2D,
  obj: SceneObject,
  scene: SceneSnapshot,
  opts: RenderSceneOptions,
): void {
  const cutouts = obj.eraserPaths;
  if (!cutouts || cutouts.length === 0) {
    OBJECT_RENDERERS[obj.type](ctx, obj, scene, opts);
    return;
  }

  const localBounds = getLocalBounds(obj, scene.objectsById);
  let pad = Math.max(24, obj.style.strokeWidth + 16);
  for (const ep of cutouts) {
    pad = Math.max(pad, ep.radius + 8);
  }
  const canvasW = localBounds.width + pad * 2;
  const canvasH = localBounds.height + pad * 2;
  const scratch = getScratchCanvas('cutout', canvasW, canvasH);
  const scratchCtx = scratch?.getContext('2d');

  if (!scratch || !scratchCtx) {
    OBJECT_RENDERERS[obj.type](ctx, obj, scene, opts);
    return;
  }

  scratchCtx.clearRect(0, 0, scratch.width, scratch.height);
  scratchCtx.save();
  scratchCtx.translate(-localBounds.x + pad, -localBounds.y + pad);
  OBJECT_RENDERERS[obj.type](scratchCtx, obj, scene, opts);

  scratchCtx.globalCompositeOperation = 'destination-out';
  scratchCtx.lineCap = 'round';
  scratchCtx.lineJoin = 'round';
  scratchCtx.strokeStyle = '#000000';
  for (const ep of cutouts) {
    if (ep.points.length === 0) continue;
    scratchCtx.lineWidth = Math.max(4, ep.radius * 2);
    scratchCtx.beginPath();
    if (ep.points.length === 1 && ep.points[0]) {
      scratchCtx.arc(ep.points[0].x, ep.points[0].y, ep.radius, 0, Math.PI * 2);
      scratchCtx.fill();
    } else {
      traceSmoothPoints(scratchCtx, ep.points);
      scratchCtx.stroke();
    }
  }
  scratchCtx.restore();

  ctx.drawImage(
    scratch,
    localBounds.x - pad,
    localBounds.y - pad,
    scratch.width,
    scratch.height,
  );
}

function drawObjectNode(
  ctx: CanvasRenderingContext2D,
  obj: SceneObject,
  scene: SceneSnapshot,
  opts: RenderSceneOptions,
): void {
  const effectiveTransform = opts.transformOverrides?.[obj.id] ?? obj.transform;
  const isOutsideEnteredGroup =
    Boolean(opts.enteredGroupId) &&
    obj.id !== opts.enteredGroupId &&
    obj.parentId !== opts.enteredGroupId;
  const isMarkedErase = Boolean(opts.eraseHighlightIds?.includes(obj.id));
  const glowStrength = opts.glowById?.[obj.id] ?? 0;

  ctx.save();
  if (isOutsideEnteredGroup && obj.parentId === null) {
    ctx.globalAlpha *= 0.28;
  }
  if (isMarkedErase) {
    ctx.globalAlpha *= 0.45;
    ctx.shadowColor = '#ef4444';
    ctx.shadowBlur = 14;
  } else if (glowStrength > 0.02) {
    ctx.shadowColor = '#f59e0b';
    ctx.shadowBlur = 28 * glowStrength;
  }
  applyObjectTransform(ctx, effectiveTransform);
  drawObjectContentsWithCutouts(ctx, obj, scene, opts);
  ctx.restore();
}

function drawOnionGhostFrame(
  ctx: CanvasRenderingContext2D,
  cssWidth: number,
  cssHeight: number,
  scene: SceneSnapshot,
  opts: RenderSceneOptions,
  ghost: OnionGhostFrame,
): void {
  const scratch = getScratchCanvas('ghost', cssWidth, cssHeight);
  const scratchCtx = scratch?.getContext('2d');
  if (!scratch || !scratchCtx) {
    ctx.save();
    ctx.globalAlpha *= ghost.alpha;
    for (const rootId of scene.rootIds) {
      const obj = scene.objectsById[rootId];
      if (!obj) continue;
      drawObjectNode(ctx, obj, scene, {
        ...opts,
        transformOverrides: ghost.overrides,
      });
    }
    ctx.restore();
    return;
  }

  scratchCtx.clearRect(0, 0, scratch.width, scratch.height);
  scratchCtx.save();
  scratchCtx.translate(opts.viewport.panX, opts.viewport.panY);
  scratchCtx.scale(opts.viewport.zoom, opts.viewport.zoom);
  for (const rootId of scene.rootIds) {
    const obj = scene.objectsById[rootId];
    if (!obj) continue;
    drawObjectNode(scratchCtx, obj, scene, {
      ...opts,
      enteredGroupId: null,
      transformOverrides: ghost.overrides,
    });
  }
  scratchCtx.globalCompositeOperation = 'source-atop';
  scratchCtx.setTransform(1, 0, 0, 1, 0, 0);
  scratchCtx.fillStyle = ghost.tint;
  scratchCtx.fillRect(0, 0, scratch.width, scratch.height);
  scratchCtx.restore();

  ctx.save();
  const invZoom = 1 / Math.max(0.05, opts.viewport.zoom);
  ctx.scale(invZoom, invZoom);
  ctx.translate(-opts.viewport.panX, -opts.viewport.panY);
  ctx.globalAlpha *= ghost.alpha;
  ctx.drawImage(scratch, 0, 0, cssWidth, cssHeight);
  ctx.restore();
}

function drawArtboardSurface(
  ctx: CanvasRenderingContext2D,
  artboard: ArtboardSpec,
): void {
  ctx.save();
  ctx.shadowColor = 'rgba(35, 17, 66, 0.16)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = artboard.background;
  ctx.beginPath();
  ctx.roundRect(0, 0, artboard.width, artboard.height, 18);
  ctx.fill();
  ctx.restore();

  // Subtle dot grid inside artboard for kid-friendly spatial orientation
  ctx.save();
  ctx.fillStyle = 'rgba(107, 53, 196, 0.11)';
  const step = 32;
  for (let x = step; x < artboard.width; x += step) {
    for (let y = step; y < artboard.height; y += step) {
      ctx.fillRect(x - 1, y - 1, 2, 2);
    }
  }
  ctx.restore();
}

/** Renders active scene objects cleanly onto a transparent background (for barrier flood fill). */
export function renderSceneObjectsOnly(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  scene: SceneSnapshot,
  opts: RenderSceneOptions,
): void {
  ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.translate(opts.viewport.panX, opts.viewport.panY);
  ctx.scale(opts.viewport.zoom, opts.viewport.zoom);
  for (const rootId of scene.rootIds) {
    const obj = scene.objectsById[rootId];
    if (!obj) continue;
    drawObjectNode(ctx, obj, scene, opts);
  }
  ctx.restore();
}

export function renderPaintScene(
  ctx: CanvasRenderingContext2D,
  cssWidth: number,
  cssHeight: number,
  scene: SceneSnapshot,
  opts: RenderSceneOptions,
): void {
  const artboard = opts.artboard ?? DEFAULT_ARTBOARD;
  ctx.clearRect(0, 0, cssWidth, cssHeight);

  ctx.save();
  ctx.translate(opts.viewport.panX, opts.viewport.panY);
  ctx.scale(opts.viewport.zoom, opts.viewport.zoom);

  drawArtboardSurface(ctx, artboard);

  ctx.save();
  if (opts.clipToArtboard) {
    ctx.beginPath();
    ctx.roundRect(0, 0, artboard.width, artboard.height, 18);
    ctx.clip();
  }

  // Isolated non-glitching onion skin ghost frames before live scene layer
  if (opts.onionFrames && opts.onionFrames.length > 0) {
    for (const ghost of opts.onionFrames) {
      drawOnionGhostFrame(ctx, cssWidth, cssHeight, scene, opts, ghost);
    }
  }

  for (const rootId of scene.rootIds) {
    const obj = scene.objectsById[rootId];
    if (!obj) continue;
    drawObjectNode(ctx, obj, scene, opts);
  }

  if (opts.previewObject) {
    drawObjectNode(ctx, opts.previewObject, scene, opts);
  }
  ctx.restore();

  if (opts.eraserBrushPreview && opts.eraserBrushPreview.points.length > 0) {
    const { points, radius } = opts.eraserBrushPreview;
    ctx.save();
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.72)';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = radius * 2;
    ctx.beginPath();
    traceSmoothPoints(ctx, points);
    ctx.stroke();

    const tip = points[points.length - 1];
    if (tip) {
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, radius, 0, Math.PI * 2);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2 / Math.max(0.25, opts.viewport.zoom);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  if (opts.marqueeRect) {
    const r = opts.marqueeRect;
    ctx.save();
    ctx.fillStyle = 'rgba(124, 58, 237, 0.12)';
    ctx.strokeStyle = '#6b35c4';
    ctx.lineWidth = 1.5 / Math.max(0.25, opts.viewport.zoom);
    ctx.setLineDash([6 / opts.viewport.zoom, 4 / opts.viewport.zoom]);
    ctx.fillRect(r.x, r.y, r.width, r.height);
    ctx.strokeRect(r.x, r.y, r.width, r.height);
    ctx.restore();
  }

  if (opts.lassoPoints && opts.lassoPoints.length > 1) {
    ctx.save();
    ctx.beginPath();
    opts.lassoPoints.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.closePath();
    ctx.fillStyle = 'rgba(124, 58, 237, 0.14)';
    ctx.strokeStyle = '#7c3aed';
    ctx.lineWidth = 2 / Math.max(0.25, opts.viewport.zoom);
    ctx.setLineDash([7 / opts.viewport.zoom, 4 / opts.viewport.zoom]);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}
