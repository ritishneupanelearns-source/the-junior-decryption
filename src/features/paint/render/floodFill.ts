import { createObjectId } from '../logic/groupOperations';
import type { FillRegionObject, Point, SceneSnapshot } from '../logic/paintTypes';
import { createDefaultTransform } from '../logic/sceneGeometry';
import { DEFAULT_ARTBOARD } from '../logic/viewport';
import { getCachedImage } from './assetStore';
import { renderSceneObjectsOnly } from './canvasRenderer';

export type FloodFillResult =
  { ok: true; object: FillRegionObject } | { ok: false; message: string };

function hexToRgba(hex: string): [number, number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = Number.parseInt(full, 16);
  if (!Number.isFinite(num)) return [124, 58, 237, 255];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255, 255];
}

/**
 * Renders active objects into an artboard-sized barrier bitmap and runs a fast
 * scanline flood fill from `worldPoint`. Produces a cropped PNG `FillRegionObject`
 * so any closed pocket formed by overlapping lines/strokes becomes a movable,
 * selectable, animatable vector layer.
 */
export function runBoundaryFloodFill(
  scene: SceneSnapshot,
  worldPoint: Point,
  fillColor: string,
  enteredGroupId: string | null,
): FloodFillResult {
  const width = DEFAULT_ARTBOARD.width;
  const height = DEFAULT_ARTBOARD.height;
  const sx = Math.floor(worldPoint.x);
  const sy = Math.floor(worldPoint.y);

  if (sx < 0 || sy < 0 || sx >= width || sy >= height) {
    return {
      ok: false,
      message: 'Click inside the white artboard to fill a shape or enclosed pocket.',
    };
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return { ok: false, message: 'Canvas 2D fill is unavailable in this browser.' };
  }

  renderSceneObjectsOnly(ctx, width, height, scene, {
    viewport: { zoom: 1, panX: 0, panY: 0 },
    enteredGroupId,
    imageLookup: (url) => getCachedImage(url),
  });

  const srcImg = ctx.getImageData(0, 0, width, height);
  const data = srcImg.data;
  const startOffset = (sy * width + sx) * 4;
  const targetR = data[startOffset] ?? 0;
  const targetG = data[startOffset + 1] ?? 0;
  const targetB = data[startOffset + 2] ?? 0;
  const targetA = data[startOffset + 3] ?? 0;
  const [fillR, fillG, fillB, fillA] = hexToRgba(fillColor);

  const visited = new Uint8Array(width * height);
  const outPixels = new Uint8ClampedArray(width * height * 4);
  const queue = new Int32Array(width * height);
  let qHead = 0;
  let qTail = 0;

  const tol = 38;
  const matchesTarget = (idx: number): boolean => {
    const off = idx * 4;
    const r = data[off] ?? 0;
    const g = data[off + 1] ?? 0;
    const b = data[off + 2] ?? 0;
    const a = data[off + 3] ?? 0;
    return (
      Math.abs(a - targetA) <= tol &&
      (targetA < 20 ||
        (Math.abs(r - targetR) <= tol &&
          Math.abs(g - targetG) <= tol &&
          Math.abs(b - targetB) <= tol))
    );
  };

  let minX = sx;
  let maxX = sx;
  let minY = sy;
  let maxY = sy;
  let filledCount = 0;
  let touchedBorder = false;

  const startIdx = sy * width + sx;
  visited[startIdx] = 1;
  queue[qTail++] = startIdx;

  while (qHead < qTail) {
    const idx = queue[qHead++] ?? 0;
    const px = idx % width;
    const py = (idx - px) / width;

    if (px === 0 || py === 0 || px === width - 1 || py === height - 1) {
      touchedBorder = true;
    }

    const outOff = idx * 4;
    outPixels[outOff] = fillR;
    outPixels[outOff + 1] = fillG;
    outPixels[outOff + 2] = fillB;
    outPixels[outOff + 3] = fillA;
    filledCount += 1;

    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    if (py < minY) minY = py;
    if (py > maxY) maxY = py;

    const neighbors = [
      px > 0 ? idx - 1 : -1,
      px < width - 1 ? idx + 1 : -1,
      py > 0 ? idx - width : -1,
      py < height - 1 ? idx + width : -1,
    ];
    for (const n of neighbors) {
      if (n >= 0 && visited[n] === 0 && matchesTarget(n)) {
        visited[n] = 1;
        queue[qTail++] = n;
      }
    }
  }

  if (touchedBorder && scene.rootIds.length > 0 && targetA < 20) {
    return {
      ok: false,
      message: 'Gap found! Close the outlines completely before filling inside.',
    };
  }

  if (filledCount === 0) {
    return { ok: false, message: 'Nothing fillable found at that spot.' };
  }

  // Slight 1px anti-aliased edge tuck so fill hugs hand-drawn lines cleanly without halo
  const pad = 1;
  const cropX = Math.max(0, minX - pad);
  const cropY = Math.max(0, minY - pad);
  const cropW = Math.max(2, Math.min(width - cropX, maxX - minX + 1 + pad * 2));
  const cropH = Math.max(2, Math.min(height - cropY, maxY - minY + 1 + pad * 2));

  const fullOut = ctx.createImageData(width, height);
  fullOut.data.set(outPixels);
  ctx.putImageData(fullOut, 0, 0);

  const cropCanvas = document.createElement('canvas');
  cropCanvas.width = cropW;
  cropCanvas.height = cropH;
  const cropCtx = cropCanvas.getContext('2d');
  if (!cropCtx) {
    return { ok: false, message: 'Could not crop fill region.' };
  }
  cropCtx.drawImage(canvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);

  const dataUrl = cropCanvas.toDataURL('image/png');
  return {
    ok: true,
    object: {
      id: createObjectId('fill'),
      name: 'Color Fill',
      type: 'fill-region',
      parentId: enteredGroupId,
      dataUrl,
      width: cropW,
      height: cropH,
      color: fillColor,
      transform: createDefaultTransform(cropX + cropW / 2, cropY + cropH / 2),
      style: {
        stroke: fillColor,
        strokeWidth: 0,
        fill: fillColor,
        brushKind: 'solid',
      },
    },
  };
}
