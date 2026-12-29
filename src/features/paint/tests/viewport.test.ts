import { describe, expect, it } from 'vitest';
import {
  clampZoom,
  fitArtboardToContainer,
  panBy,
  screenToWorld,
  worldToScreen,
  zoomAtPoint,
} from '../logic/viewport';

describe('viewport math', () => {
  it('converts between screen and world coordinates symmetrically', () => {
    const viewport = { zoom: 1.5, panX: 120, panY: 80 };
    const world = { x: 200, y: 140 };
    const screen = worldToScreen(world, viewport);
    expect(screen).toEqual({ x: 420, y: 290 });
    expect(screenToWorld(screen, viewport)).toEqual(world);
  });

  it('keeps anchor point stationary when zooming', () => {
    const initial = { zoom: 1, panX: 50, panY: 40 };
    const anchorScreen = { x: 300, y: 240 };
    const worldBefore = screenToWorld(anchorScreen, initial);

    const zoomed = zoomAtPoint(initial, 2, anchorScreen);
    const worldAfter = screenToWorld(anchorScreen, zoomed);

    expect(zoomed.zoom).toBe(2);
    expect(worldAfter.x).toBeCloseTo(worldBefore.x, 6);
    expect(worldAfter.y).toBeCloseTo(worldBefore.y, 6);
  });

  it('clamps zoom and pans cleanly', () => {
    expect(clampZoom(0.01)).toBe(0.25);
    expect(clampZoom(20)).toBe(4);
    expect(panBy({ zoom: 1, panX: 10, panY: 20 }, 15, -5)).toEqual({
      zoom: 1,
      panX: 25,
      panY: 15,
    });
  });

  it('centers artboard comfortably inside container', () => {
    const fitted = fitArtboardToContainer(1200, 800);
    expect(fitted.zoom).toBe(1);
    expect(fitted.panX).toBe(120);
    expect(fitted.panY).toBe(100);
  });
});
