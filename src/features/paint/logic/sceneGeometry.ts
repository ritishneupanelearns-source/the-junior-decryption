import type {
  BoundingBox,
  ObjectTransform,
  Point,
  SceneObject,
  SceneSnapshot,
  TransformHandleKind,
} from './paintTypes';

export function createDefaultTransform(x = 0, y = 0): ObjectTransform {
  return {
    x,
    y,
    scaleX: 1,
    scaleY: 1,
    rotation: 0,
    opacity: 1,
  };
}

export function getLocalBounds(
  obj: SceneObject,
  objectsById: Record<string, SceneObject>,
): BoundingBox {
  switch (obj.type) {
    case 'stroke': {
      if (obj.points.length === 0) {
        return { x: -4, y: -4, width: 8, height: 8 };
      }
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (const pt of obj.points) {
        if (pt.x < minX) minX = pt.x;
        if (pt.y < minY) minY = pt.y;
        if (pt.x > maxX) maxX = pt.x;
        if (pt.y > maxY) maxY = pt.y;
      }
      const pad = Math.max(4, obj.style.strokeWidth / 2);
      return {
        x: minX - pad,
        y: minY - pad,
        width: Math.max(8, maxX - minX + pad * 2),
        height: Math.max(8, maxY - minY + pad * 2),
      };
    }
    case 'shape': {
      const halfW = Math.max(4, obj.width / 2);
      const halfH = Math.max(4, obj.height / 2);
      return {
        x: -halfW,
        y: -halfH,
        width: halfW * 2,
        height: halfH * 2,
      };
    }
    case 'text':
    case 'image':
    case 'fill-region': {
      const halfW = Math.max(8, obj.width / 2);
      const halfH = Math.max(8, obj.height / 2);
      return { x: -halfW, y: -halfH, width: halfW * 2, height: halfH * 2 };
    }
    case 'sticker':
    case 'icon': {
      const half = Math.max(12, obj.size / 2);
      return { x: -half, y: -half, width: half * 2, height: half * 2 };
    }
    case 'group': {
      const childBoxes: BoundingBox[] = [];
      for (const childId of obj.childIds) {
        const child = objectsById[childId];
        if (!child) continue;
        childBoxes.push(getDirectBoundsInParentSpace(child, objectsById));
      }
      const merged = mergeBoundingBoxes(childBoxes);
      return merged ?? { x: -16, y: -16, width: 32, height: 32 };
    }
    case 'combined': {
      const partBoxes = obj.parts.map((part) =>
        getDirectBoundsInParentSpace(part, objectsById),
      );
      const merged = mergeBoundingBoxes(partBoxes);
      return merged ?? { x: -16, y: -16, width: 32, height: 32 };
    }
  }
}

export function getWorldTransform(
  obj: SceneObject,
  objectsById: Record<string, SceneObject>,
): ObjectTransform {
  const chain: ObjectTransform[] = [];
  let current: SceneObject | undefined = obj;
  const visited = new Set<string>();
  while (current && !visited.has(current.id)) {
    visited.add(current.id);
    chain.push(current.transform);
    current = current.parentId ? objectsById[current.parentId] : undefined;
  }
  let acc: ObjectTransform = {
    x: 0,
    y: 0,
    scaleX: 1,
    scaleY: 1,
    rotation: 0,
    opacity: 1,
  };
  for (let i = chain.length - 1; i >= 0; i -= 1) {
    const t = chain[i];
    if (!t) continue;
    acc = composeTransforms(acc, t);
  }
  return acc;
}

export function composeTransforms(
  parent: ObjectTransform,
  child: ObjectTransform,
): ObjectTransform {
  const cos = Math.cos(parent.rotation);
  const sin = Math.sin(parent.rotation);
  const sx = child.x * parent.scaleX;
  const sy = child.y * parent.scaleY;
  return {
    x: parent.x + sx * cos - sy * sin,
    y: parent.y + sx * sin + sy * cos,
    scaleX: parent.scaleX * child.scaleX,
    scaleY: parent.scaleY * child.scaleY,
    rotation: parent.rotation + child.rotation,
    opacity: parent.opacity * child.opacity,
  };
}

export function localPointToWorld(pt: Point, transform: ObjectTransform): Point {
  const cos = Math.cos(transform.rotation);
  const sin = Math.sin(transform.rotation);
  const sx = pt.x * transform.scaleX;
  const sy = pt.y * transform.scaleY;
  return {
    x: transform.x + sx * cos - sy * sin,
    y: transform.y + sx * sin + sy * cos,
  };
}

export function worldPointToLocal(pt: Point, transform: ObjectTransform): Point {
  const dx = pt.x - transform.x;
  const dy = pt.y - transform.y;
  const cos = Math.cos(-transform.rotation);
  const sin = Math.sin(-transform.rotation);
  const rx = dx * cos - dy * sin;
  const ry = dx * sin + dy * cos;
  return {
    x: transform.scaleX === 0 ? 0 : rx / transform.scaleX,
    y: transform.scaleY === 0 ? 0 : ry / transform.scaleY,
  };
}

export function getDirectBoundsInParentSpace(
  obj: SceneObject,
  objectsById: Record<string, SceneObject>,
): BoundingBox {
  const local = getLocalBounds(obj, objectsById);
  const corners = getBoxCorners(local).map((c) => localPointToWorld(c, obj.transform));
  return boundingBoxFromPoints(corners);
}

export function getWorldBounds(
  obj: SceneObject,
  objectsById: Record<string, SceneObject>,
): BoundingBox {
  const local = getLocalBounds(obj, objectsById);
  const worldTransform = getWorldTransform(obj, objectsById);
  const corners = getBoxCorners(local).map((c) => localPointToWorld(c, worldTransform));
  return boundingBoxFromPoints(corners);
}

export function getSelectionWorldBounds(
  ids: readonly string[],
  objectsById: Record<string, SceneObject>,
): BoundingBox | null {
  const boxes: BoundingBox[] = [];
  for (const id of ids) {
    const obj = objectsById[id];
    if (!obj) continue;
    boxes.push(getWorldBounds(obj, objectsById));
  }
  return mergeBoundingBoxes(boxes);
}

export function getBoxCorners(box: BoundingBox): [Point, Point, Point, Point] {
  return [
    { x: box.x, y: box.y },
    { x: box.x + box.width, y: box.y },
    { x: box.x + box.width, y: box.y + box.height },
    { x: box.x, y: box.y + box.height },
  ];
}

export function boundingBoxFromPoints(points: readonly Point[]): BoundingBox {
  if (points.length === 0) {
    return { x: 0, y: 0, width: 0, height: 0 };
  }
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return {
    x: minX,
    y: minY,
    width: maxX - minX,
    height: maxY - minY,
  };
}

export function mergeBoundingBoxes(boxes: readonly BoundingBox[]): BoundingBox | null {
  if (boxes.length === 0) {
    return null;
  }
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const box of boxes) {
    if (box.x < minX) minX = box.x;
    if (box.y < minY) minY = box.y;
    if (box.x + box.width > maxX) maxX = box.x + box.width;
    if (box.y + box.height > maxY) maxY = box.y + box.height;
  }
  return {
    x: minX,
    y: minY,
    width: maxX - minX,
    height: maxY - minY,
  };
}

export function boxesIntersect(a: BoundingBox, b: BoundingBox): boolean {
  return (
    a.x <= b.x + b.width &&
    a.x + a.width >= b.x &&
    a.y <= b.y + b.height &&
    a.y + a.height >= b.y
  );
}

export function distanceBetween(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function distancePointToSegment(pt: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) {
    return distanceBetween(pt, a);
  }
  const t = Math.max(0, Math.min(1, ((pt.x - a.x) * dx + (pt.y - a.y) * dy) / lenSq));
  return distanceBetween(pt, { x: a.x + t * dx, y: a.y + t * dy });
}

/**
 * Hit-tests a single object in world space, including stroke segment proximity
 * and rotated shape bounds.
 */
export function hitTestObject(
  obj: SceneObject,
  worldPoint: Point,
  objectsById: Record<string, SceneObject>,
  toleranceWorld = 8,
): boolean {
  if (obj.type === 'group') {
    for (let i = obj.childIds.length - 1; i >= 0; i -= 1) {
      const childId = obj.childIds[i];
      if (!childId) continue;
      const child = objectsById[childId];
      if (child && hitTestObject(child, worldPoint, objectsById, toleranceWorld)) {
        return true;
      }
    }
    return false;
  }

  if (obj.type === 'combined') {
    const worldTransform = getWorldTransform(obj, objectsById);
    const localPt = worldPointToLocal(worldPoint, worldTransform);
    for (let i = obj.parts.length - 1; i >= 0; i -= 1) {
      const part = obj.parts[i];
      if (part && hitTestObject(part, localPt, {}, toleranceWorld)) {
        return true;
      }
    }
    return false;
  }

  const worldTransform = getWorldTransform(obj, objectsById);
  const localPt = worldPointToLocal(worldPoint, worldTransform);
  const scaleAvg = Math.max(
    0.15,
    (Math.abs(worldTransform.scaleX) + Math.abs(worldTransform.scaleY)) / 2,
  );
  const localTol = toleranceWorld / scaleAvg;

  if (obj.type === 'stroke') {
    const threshold = Math.max(6, obj.style.strokeWidth / 2) + localTol;
    const pts = obj.points;
    if (pts.length === 1 && pts[0]) {
      return distanceBetween(localPt, pts[0]) <= threshold;
    }
    for (let i = 1; i < pts.length; i += 1) {
      const prev = pts[i - 1];
      const curr = pts[i];
      if (prev && curr && distancePointToSegment(localPt, prev, curr) <= threshold) {
        return true;
      }
    }
    return false;
  }

  if (obj.type === 'shape' && (obj.shapeKind === 'line' || obj.shapeKind === 'arrow')) {
    const x1 = obj.x1 ?? -obj.width / 2;
    const y1 = obj.y1 ?? 0;
    const x2 = obj.x2 ?? obj.width / 2;
    const y2 = obj.y2 ?? 0;
    const threshold = Math.max(6, obj.style.strokeWidth / 2) + localTol;
    return (
      distancePointToSegment(localPt, { x: x1, y: y1 }, { x: x2, y: y2 }) <= threshold
    );
  }

  if (obj.type === 'shape' && obj.shapeKind === 'circle') {
    const rx = Math.max(4, obj.width / 2) + localTol;
    const ry = Math.max(4, obj.height / 2) + localTol;
    const nx = localPt.x / rx;
    const ny = localPt.y / ry;
    return nx * nx + ny * ny <= 1;
  }

  const box = getLocalBounds(obj, objectsById);
  return (
    localPt.x >= box.x - localTol &&
    localPt.x <= box.x + box.width + localTol &&
    localPt.y >= box.y - localTol &&
    localPt.y <= box.y + box.height + localTol
  );
}

/**
 * Returns the topmost hit object ID inside the currently active scope:
 * - When `enteredGroupId` is null, searches `rootIds` from top to bottom.
 * - When `enteredGroupId` is set, searches only that group's direct `childIds`.
 */
export function hitTestScene(
  scene: SceneSnapshot,
  worldPoint: Point,
  enteredGroupId: string | null,
  toleranceWorld = 8,
): string | null {
  const scopeIds = getActiveScopeIds(scene, enteredGroupId);
  for (let i = scopeIds.length - 1; i >= 0; i -= 1) {
    const id = scopeIds[i];
    if (!id) continue;
    const obj = scene.objectsById[id];
    if (obj && hitTestObject(obj, worldPoint, scene.objectsById, toleranceWorld)) {
      return obj.id;
    }
  }
  return null;
}

export function getActiveScopeIds(
  scene: SceneSnapshot,
  enteredGroupId: string | null,
): readonly string[] {
  if (enteredGroupId) {
    const group = scene.objectsById[enteredGroupId];
    if (group && group.type === 'group') {
      return group.childIds;
    }
  }
  return scene.rootIds;
}

export function getTransformHandlePositions(
  bounds: BoundingBox,
  rotateOffsetWorld = 28,
): Record<TransformHandleKind, Point> {
  const left = bounds.x;
  const cx = bounds.x + bounds.width / 2;
  const right = bounds.x + bounds.width;
  const top = bounds.y;
  const cy = bounds.y + bounds.height / 2;
  const bottom = bounds.y + bounds.height;
  return {
    nw: { x: left, y: top },
    n: { x: cx, y: top },
    ne: { x: right, y: top },
    e: { x: right, y: cy },
    se: { x: right, y: bottom },
    s: { x: cx, y: bottom },
    sw: { x: left, y: bottom },
    w: { x: left, y: cy },
    moveBar: { x: cx, y: top - 16 },
    rotate: { x: cx, y: top - rotateOffsetWorld - 14 },
  };
}

function segmentIntersectsBox(
  a: Point,
  b: Point,
  box: BoundingBox,
  pad: number,
): boolean {
  const minX = box.x - pad;
  const minY = box.y - pad;
  const maxX = box.x + box.width + pad;
  const maxY = box.y + box.height + pad;
  if (Math.max(a.x, b.x) < minX || Math.min(a.x, b.x) > maxX) return false;
  if (Math.max(a.y, b.y) < minY || Math.min(a.y, b.y) > maxY) return false;
  return true;
}

/** Returns leaf drawable IDs inside the active scope whose bounds touch the eraser brush path. */
export function getCarvableTargetIdsForStroke(
  scene: SceneSnapshot,
  worldPoints: readonly Point[],
  radiusWorld: number,
  enteredGroupId: string | null,
): string[] {
  if (worldPoints.length === 0) return [];
  const scopeIds = getActiveScopeIds(scene, enteredGroupId);
  const hitLeafIds = new Set<string>();

  function collectLeaf(obj: SceneObject): void {
    if (obj.type === 'group') {
      for (const cid of obj.childIds) {
        const child = scene.objectsById[cid];
        if (child) collectLeaf(child);
      }
      return;
    }
    const box = getWorldBounds(obj, scene.objectsById);
    const pad = Math.max(4, radiusWorld);
    if (worldPoints.length === 1 && worldPoints[0]) {
      const p = worldPoints[0];
      if (segmentIntersectsBox(p, p, box, pad)) {
        hitLeafIds.add(obj.id);
      }
      return;
    }
    for (let i = 1; i < worldPoints.length; i += 1) {
      const prev = worldPoints[i - 1];
      const curr = worldPoints[i];
      if (prev && curr && segmentIntersectsBox(prev, curr, box, pad)) {
        hitLeafIds.add(obj.id);
        break;
      }
    }
  }

  for (const id of scopeIds) {
    const obj = scene.objectsById[id];
    if (obj) collectLeaf(obj);
  }
  return Array.from(hitLeafIds);
}

/**
 * Centers raw world points around their midpoint so every stroke stores
 * clean local coordinates around (0, 0) plus a world transform position.
 */
export function centerWorldPoints(worldPoints: readonly Point[]): {
  center: Point;
  localPoints: Point[];
} {
  if (worldPoints.length === 0) {
    return { center: { x: 0, y: 0 }, localPoints: [] };
  }
  const box = boundingBoxFromPoints(worldPoints);
  const center = {
    x: box.x + box.width / 2,
    y: box.y + box.height / 2,
  };
  return {
    center,
    localPoints: worldPoints.map((p) => ({
      x: p.x - center.x,
      y: p.y - center.y,
    })),
  };
}
