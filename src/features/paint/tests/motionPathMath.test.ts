import { describe, expect, it } from 'vitest';
import {
  buildFreehandMotionPath,
  buildMotionPathSvgD,
  buildPresetMotionPath,
  movePathHandleInPath,
  movePathNodeInPath,
  removePathNodeInPath,
  sampleMotionPathAt,
} from '../logic/motionPathMath';

describe('motionPathMath', () => {
  it('builds line, arc, loop, and zigzag preset paths cleanly', () => {
    const line = buildPresetMotionPath('line', 200);
    expect(line.nodes).toHaveLength(2);
    expect(sampleMotionPathAt(line, 0.5).x).toBeCloseTo(100, 1);

    const arc = buildPresetMotionPath('arc', 200);
    expect(sampleMotionPathAt(arc, 0)).toEqual({ x: 0, y: 0 });
    expect(sampleMotionPathAt(arc, 0.5).y).toBeLessThan(-30);
    expect(sampleMotionPathAt(arc, 1).x).toBeCloseTo(200, 1);

    const loop = buildPresetMotionPath('loop', 200);
    expect(loop.closed).toBe(true);
    expect(loop.nodes).toHaveLength(4);
    expect(sampleMotionPathAt(loop, 0.5).y).toBeLessThan(-100);

    const zigzag = buildPresetMotionPath('zigzag', 200);
    expect(zigzag.nodes).toHaveLength(5);
    expect(buildMotionPathSvgD(zigzag, 100, 100)).toContain('M 100.0 100.0');
  });

  it('simplifies dense freehand routes while preserving start and end', () => {
    const raw = Array.from({ length: 40 }, (_, i) => ({
      x: i * 6,
      y: Math.sin(i * 0.3) * 35,
    }));
    const freehand = buildFreehandMotionPath(raw);
    expect(freehand.kind).toBe('freehand');
    expect(freehand.nodes.length).toBeLessThan(raw.length);
    expect(freehand.nodes[0]?.anchor).toEqual({ x: 0, y: 0 });
    const end = freehand.nodes[freehand.nodes.length - 1]?.anchor;
    expect(end?.x).toBe(39 * 6);
  });

  it('edits nodes and symmetric Bezier curve handles immutably', () => {
    const arc = buildPresetMotionPath('arc', 200);
    const moved = movePathNodeInPath(arc, 1, { x: 260, y: 40 });
    expect(moved.nodes[1]?.anchor).toEqual({ x: 260, y: 40 });
    // Original unchanged
    expect(arc.nodes[1]?.anchor).toEqual({ x: 200, y: 0 });

    const curved = movePathHandleInPath(moved, 1, 'in', { x: 210, y: -40 }, true);
    expect(curved.nodes[1]?.inHandle).toEqual({ x: 210, y: -40 });
    expect(curved.nodes[1]?.outHandle).toEqual({ x: 310, y: 120 });

    const zigzag = buildPresetMotionPath('zigzag', 200);
    const trimmed = removePathNodeInPath(zigzag, 2);
    expect(trimmed.nodes).toHaveLength(4);
  });
});
