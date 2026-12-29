import type { ArtboardSpec, Point, ViewportState } from './paintTypes';

export const MIN_ZOOM = 0.25;
export const MAX_ZOOM = 4;
export const DEFAULT_ARTBOARD: ArtboardSpec = {
  width: 960,
  height: 600,
  background: '#ffffff',
};

export function clampZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) {
    return 1;
  }
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
}

/**
 * Converts a point in canvas element CSS coordinates (0..canvasWidth, 0..canvasHeight)
 * to world/artboard coordinates.
 */
export function screenToWorld(screenPoint: Point, viewport: ViewportState): Point {
  return {
    x: (screenPoint.x - viewport.panX) / viewport.zoom,
    y: (screenPoint.y - viewport.panY) / viewport.zoom,
  };
}

/**
 * Converts a point in world/artboard coordinates to canvas element CSS coordinates.
 */
export function worldToScreen(worldPoint: Point, viewport: ViewportState): Point {
  return {
    x: worldPoint.x * viewport.zoom + viewport.panX,
    y: worldPoint.y * viewport.zoom + viewport.panY,
  };
}

/**
 * Zooms around a screen anchor point so the world point under the cursor/finger
 * remains visually stationary.
 */
export function zoomAtPoint(
  viewport: ViewportState,
  nextZoomRaw: number,
  screenAnchor: Point,
): ViewportState {
  const nextZoom = clampZoom(nextZoomRaw);
  const worldAnchor = screenToWorld(screenAnchor, viewport);
  return {
    zoom: nextZoom,
    panX: screenAnchor.x - worldAnchor.x * nextZoom,
    panY: screenAnchor.y - worldAnchor.y * nextZoom,
  };
}

export function panBy(
  viewport: ViewportState,
  deltaX: number,
  deltaY: number,
): ViewportState {
  return {
    ...viewport,
    panX: viewport.panX + deltaX,
    panY: viewport.panY + deltaY,
  };
}

/**
 * Centers and scales the artboard comfortably inside the available canvas container.
 */
export function fitArtboardToContainer(
  containerWidth: number,
  containerHeight: number,
  artboard: ArtboardSpec = DEFAULT_ARTBOARD,
  paddingPx = 48,
): ViewportState {
  if (containerWidth <= 0 || containerHeight <= 0) {
    return { zoom: 1, panX: 0, panY: 0 };
  }
  const usableW = Math.max(120, containerWidth - paddingPx * 2);
  const usableH = Math.max(120, containerHeight - paddingPx * 2);
  const fitZoom = clampZoom(
    Math.min(usableW / artboard.width, usableH / artboard.height, 1),
  );
  const panX = (containerWidth - artboard.width * fitZoom) / 2;
  const panY = (containerHeight - artboard.height * fitZoom) / 2;
  return {
    zoom: Number(fitZoom.toFixed(3)),
    panX,
    panY,
  };
}
