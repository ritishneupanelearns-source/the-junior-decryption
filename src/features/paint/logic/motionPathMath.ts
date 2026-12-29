import type { MotionPath, PathNode, Point } from './paintTypes';
import { distanceBetween } from './sceneGeometry';

export type PresetMotionPathName = 'line' | 'arc' | 'loop' | 'zigzag';

export const PRESET_PATH_LABELS: Record<PresetMotionPathName, string> = {
  line: 'Line',
  arc: 'Arc',
  loop: 'Loop',
  zigzag: 'Zigzag',
};

function cloneNode(node: PathNode): PathNode {
  return {
    anchor: { ...node.anchor },
    inHandle: node.inHandle ? { ...node.inHandle } : null,
    outHandle: node.outHandle ? { ...node.outHandle } : null,
  };
}

export function cloneMotionPath(path: MotionPath): MotionPath {
  return {
    ...path,
    nodes: path.nodes.map(cloneNode),
  };
}

export function buildPresetMotionPath(
  preset: PresetMotionPathName,
  span = 200,
): MotionPath {
  switch (preset) {
    case 'line':
      return {
        kind: 'preset',
        presetName: 'line',
        closed: false,
        nodes: [
          { anchor: { x: 0, y: 0 }, inHandle: null, outHandle: null },
          { anchor: { x: span, y: 0 }, inHandle: null, outHandle: null },
        ],
      };
    case 'arc':
      return {
        kind: 'preset',
        presetName: 'arc',
        closed: false,
        nodes: [
          {
            anchor: { x: 0, y: 0 },
            inHandle: null,
            outHandle: { x: span * 0.28, y: -span * 0.55 },
          },
          {
            anchor: { x: span, y: 0 },
            inHandle: { x: span * 0.72, y: -span * 0.55 },
            outHandle: null,
          },
        ],
      };
    case 'loop': {
      const r = span * 0.36;
      const k = r * 0.552;
      return {
        kind: 'preset',
        presetName: 'loop',
        closed: true,
        nodes: [
          {
            anchor: { x: 0, y: 0 },
            inHandle: { x: -k, y: 0 },
            outHandle: { x: k, y: 0 },
          },
          {
            anchor: { x: r, y: -r },
            inHandle: { x: r, y: -r + k },
            outHandle: { x: r, y: -r - k },
          },
          {
            anchor: { x: 0, y: -2 * r },
            inHandle: { x: k, y: -2 * r },
            outHandle: { x: -k, y: -2 * r },
          },
          {
            anchor: { x: -r, y: -r },
            inHandle: { x: -r, y: -r - k },
            outHandle: { x: -r, y: -r + k },
          },
        ],
      };
    }
    case 'zigzag': {
      const stepX = span / 4;
      const ampY = span * 0.24;
      return {
        kind: 'preset',
        presetName: 'zigzag',
        closed: false,
        nodes: [
          { anchor: { x: 0, y: 0 }, inHandle: null, outHandle: null },
          { anchor: { x: stepX, y: -ampY }, inHandle: null, outHandle: null },
          { anchor: { x: stepX * 2, y: ampY }, inHandle: null, outHandle: null },
          { anchor: { x: stepX * 3, y: -ampY }, inHandle: null, outHandle: null },
          { anchor: { x: span, y: 0 }, inHandle: null, outHandle: null },
        ],
      };
    }
  }
}

function evalCubicPoint(a: PathNode, b: PathNode, t: number): Point {
  const c1 = a.outHandle ?? a.anchor;
  const c2 = b.inHandle ?? b.anchor;
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;
  return {
    x: uuu * a.anchor.x + 3 * uu * t * c1.x + 3 * u * tt * c2.x + ttt * b.anchor.x,
    y: uuu * a.anchor.y + 3 * uu * t * c1.y + 3 * u * tt * c2.y + ttt * b.anchor.y,
  };
}

interface ArcTableSample {
  dist: number;
  pt: Point;
}

const STEPS_PER_SEGMENT = 20;

function buildArcLengthSamples(path: MotionPath): ArcTableSample[] {
  if (path.nodes.length === 0) return [{ dist: 0, pt: { x: 0, y: 0 } }];
  if (path.nodes.length === 1) {
    return [{ dist: 0, pt: { ...(path.nodes[0]?.anchor ?? { x: 0, y: 0 }) } }];
  }

  const segCount = path.closed ? path.nodes.length : path.nodes.length - 1;
  const samples: ArcTableSample[] = [];
  let totalDist = 0;
  let prevPt: Point | null = null;

  for (let seg = 0; seg < segCount; seg += 1) {
    const a = path.nodes[seg];
    const b = path.nodes[(seg + 1) % path.nodes.length];
    if (!a || !b) continue;

    const startStep = seg === 0 ? 0 : 1;
    for (let s = startStep; s <= STEPS_PER_SEGMENT; s += 1) {
      const t = s / STEPS_PER_SEGMENT;
      const pt = evalCubicPoint(a, b, t);
      if (prevPt) {
        totalDist += distanceBetween(prevPt, pt);
      }
      samples.push({ dist: totalDist, pt });
      prevPt = pt;
    }
  }

  return samples.length > 0 ? samples : [{ dist: 0, pt: { x: 0, y: 0 } }];
}

/** Evaluates open or closed cubic Bezier anchor chains into sampled poly-points. */
export function sampleBezierNodes(nodes: readonly PathNode[], closed: boolean): Point[] {
  return buildArcLengthSamples({ kind: 'bezier', nodes: [...nodes], closed }).map(
    (s) => s.pt,
  );
}

/**
 * Samples a MotionPath at constant arc-length speed (`progress` in 0..1) so
 * objects travel evenly across curves, loops, zigzags, and freehand paths.
 */
export function sampleMotionPathAt(
  path: MotionPath | undefined,
  progress: number,
): Point {
  if (!path || path.nodes.length === 0) {
    return { x: 180 * Math.max(0, Math.min(1, progress)), y: 0 };
  }
  const samples = buildArcLengthSamples(path);
  const first = samples[0];
  const last = samples[samples.length - 1];
  if (!first || !last) return { x: 0, y: 0 };
  if (samples.length === 1 || last.dist <= 0.001) {
    return first.pt;
  }

  const clamped = Math.max(0, Math.min(1, progress));
  const targetDist = clamped * last.dist;

  // Binary search in cumulative arc-length table
  let lo = 0;
  let hi = samples.length - 1;
  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1;
    const midSample = samples[mid];
    if (midSample && midSample.dist < targetDist) {
      lo = mid;
    } else {
      hi = mid;
    }
  }

  const s0 = samples[lo];
  const s1 = samples[hi];
  if (!s0 || !s1) return first.pt;
  const span = s1.dist - s0.dist;
  const alpha = span <= 0.0001 ? 0 : (targetDist - s0.dist) / span;
  return {
    x: s0.pt.x + (s1.pt.x - s0.pt.x) * alpha,
    y: s0.pt.y + (s1.pt.y - s0.pt.y) * alpha,
  };
}

/**
 * Generates an SVG `d` string in world coordinates (`offsetX`, `offsetY`) for
 * crisp Bezier path rendering on the canvas overlay.
 */
export function buildMotionPathSvgD(
  path: MotionPath,
  offsetX: number,
  offsetY: number,
): string {
  if (path.nodes.length === 0) return '';
  const first = path.nodes[0];
  if (!first) return '';

  const fmt = (p: Point) => `${(p.x + offsetX).toFixed(1)} ${(p.y + offsetY).toFixed(1)}`;
  const parts: string[] = [`M ${fmt(first.anchor)}`];

  const segCount = path.closed ? path.nodes.length : path.nodes.length - 1;
  for (let i = 0; i < segCount; i += 1) {
    const a = path.nodes[i];
    const b = path.nodes[(i + 1) % path.nodes.length];
    if (!a || !b) continue;
    if (!a.outHandle && !b.inHandle) {
      parts.push(`L ${fmt(b.anchor)}`);
    } else {
      const c1 = a.outHandle ?? a.anchor;
      const c2 = b.inHandle ?? b.anchor;
      parts.push(`C ${fmt(c1)}, ${fmt(c2)}, ${fmt(b.anchor)}`);
    }
  }

  if (path.closed) {
    parts.push('Z');
  }
  return parts.join(' ');
}

/**
 * Simplifies raw freehand points (relative to object center) into smooth
 * editable cubic Bezier nodes.
 */
export function buildFreehandMotionPath(rawRelativePoints: readonly Point[]): MotionPath {
  if (rawRelativePoints.length < 2) {
    return buildPresetMotionPath('line');
  }

  // Distance-based decimation (~22px spacing while preserving start and end)
  const simplified: Point[] = [rawRelativePoints[0]!];
  for (let i = 1; i < rawRelativePoints.length - 1; i += 1) {
    const candidate = rawRelativePoints[i];
    const lastKept = simplified[simplified.length - 1];
    if (candidate && lastKept && distanceBetween(lastKept, candidate) >= 24) {
      simplified.push(candidate);
    }
  }
  const finalPt = rawRelativePoints[rawRelativePoints.length - 1];
  const lastKept = simplified[simplified.length - 1];
  if (finalPt && lastKept) {
    if (distanceBetween(lastKept, finalPt) < 10 && simplified.length > 1) {
      simplified[simplified.length - 1] = finalPt;
    } else {
      simplified.push(finalPt);
    }
  }

  // Catmull-Rom tangent handles for silky-smooth editable curves
  const tension = 0.22;
  const nodes: PathNode[] = simplified.map((pt, idx) => {
    const prev = simplified[idx - 1] ?? pt;
    const next = simplified[idx + 1] ?? pt;
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    return {
      anchor: { x: pt.x, y: pt.y },
      inHandle: idx === 0 ? null : { x: pt.x - dx * tension, y: pt.y - dy * tension },
      outHandle:
        idx === simplified.length - 1
          ? null
          : { x: pt.x + dx * tension, y: pt.y + dy * tension },
    };
  });

  return {
    kind: 'freehand',
    nodes,
    closed: false,
  };
}

export function movePathNodeInPath(
  path: MotionPath,
  nodeIndex: number,
  nextAnchor: Point,
): MotionPath {
  const next = cloneMotionPath(path);
  const node = next.nodes[nodeIndex];
  if (!node) return path;

  const dx = nextAnchor.x - node.anchor.x;
  const dy = nextAnchor.y - node.anchor.y;
  node.anchor = { ...nextAnchor };
  if (node.inHandle) {
    node.inHandle = { x: node.inHandle.x + dx, y: node.inHandle.y + dy };
  }
  if (node.outHandle) {
    node.outHandle = { x: node.outHandle.x + dx, y: node.outHandle.y + dy };
  }
  return next;
}

export function movePathHandleInPath(
  path: MotionPath,
  nodeIndex: number,
  handleSide: 'in' | 'out',
  nextHandlePoint: Point,
  mirrorOpposite = false,
): MotionPath {
  const next = cloneMotionPath(path);
  const node = next.nodes[nodeIndex];
  if (!node) return path;

  if (handleSide === 'in') {
    node.inHandle = { ...nextHandlePoint };
    if (mirrorOpposite) {
      node.outHandle = {
        x: node.anchor.x * 2 - nextHandlePoint.x,
        y: node.anchor.y * 2 - nextHandlePoint.y,
      };
    }
  } else {
    node.outHandle = { ...nextHandlePoint };
    if (mirrorOpposite) {
      node.inHandle = {
        x: node.anchor.x * 2 - nextHandlePoint.x,
        y: node.anchor.y * 2 - nextHandlePoint.y,
      };
    }
  }
  return next;
}

export function removePathNodeInPath(path: MotionPath, nodeIndex: number): MotionPath {
  if (path.nodes.length <= 2) return path;
  const next = cloneMotionPath(path);
  next.nodes.splice(nodeIndex, 1);
  return next;
}

export function getPathEndPoint(path: MotionPath): Point {
  if (path.closed) {
    return path.nodes[0]?.anchor ?? { x: 0, y: 0 };
  }
  return path.nodes[path.nodes.length - 1]?.anchor ?? { x: 0, y: 0 };
}
