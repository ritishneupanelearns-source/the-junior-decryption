import type {
  CombinedObject,
  GroupObject,
  ObjectTransform,
  SceneObject,
  SceneSnapshot,
} from './paintTypes';
import {
  composeTransforms,
  createDefaultTransform,
  getDirectBoundsInParentSpace,
  getSelectionWorldBounds,
  getWorldTransform,
  mergeBoundingBoxes,
} from './sceneGeometry';

let idCounter = 1;

export function createObjectId(prefix = 'obj'): string {
  const suffix = Math.random().toString(36).slice(2, 7);
  const id = `${prefix}_${idCounter}_${suffix}`;
  idCounter += 1;
  return id;
}

function cloneSceneObject(obj: SceneObject): SceneObject {
  const base = {
    ...obj,
    transform: { ...obj.transform },
    style: { ...obj.style },
    eraserPaths: obj.eraserPaths
      ? obj.eraserPaths.map((ep) => ({
          radius: ep.radius,
          points: ep.points.map((p) => ({ x: p.x, y: p.y })),
        }))
      : undefined,
  };
  switch (base.type) {
    case 'stroke':
      return {
        ...base,
        points: base.points.map((p) => ({ x: p.x, y: p.y })),
        pathNodes: base.pathNodes
          ? base.pathNodes.map((n) => ({
              anchor: { ...n.anchor },
              inHandle: n.inHandle ? { ...n.inHandle } : null,
              outHandle: n.outHandle ? { ...n.outHandle } : null,
            }))
          : undefined,
      };
    case 'group':
      return {
        ...base,
        childIds: [...base.childIds],
      };
    case 'combined':
      return {
        ...base,
        parts: base.parts.map((part) => cloneSceneObject(part)),
      };
    default:
      return base;
  }
}

export function cloneSceneSnapshot(scene: SceneSnapshot): SceneSnapshot {
  const objectsById: Record<string, SceneObject> = {};
  for (const [id, obj] of Object.entries(scene.objectsById)) {
    if (obj) {
      objectsById[id] = cloneSceneObject(obj);
    }
  }
  return {
    objectsById,
    rootIds: [...scene.rootIds],
    animations: scene.animations.map((step) => ({
      ...step,
      motionPath: step.motionPath
        ? {
            ...step.motionPath,
            nodes: step.motionPath.nodes.map((n) => ({
              anchor: { ...n.anchor },
              inHandle: n.inHandle ? { ...n.inHandle } : null,
              outHandle: n.outHandle ? { ...n.outHandle } : null,
            })),
          }
        : undefined,
    })),
  };
}

/**
 * Converts a transform expressed in `parentTransform` space back into `parentTransform`
 * local coordinates when re-parenting an object.
 */
function inverseComposeTransform(
  worldTransform: ObjectTransform,
  parentTransform: ObjectTransform,
): ObjectTransform {
  const dx = worldTransform.x - parentTransform.x;
  const dy = worldTransform.y - parentTransform.y;
  const cos = Math.cos(-parentTransform.rotation);
  const sin = Math.sin(-parentTransform.rotation);
  const rx = dx * cos - dy * sin;
  const ry = dx * sin + dy * cos;
  return {
    x: parentTransform.scaleX === 0 ? 0 : rx / parentTransform.scaleX,
    y: parentTransform.scaleY === 0 ? 0 : ry / parentTransform.scaleY,
    scaleX:
      parentTransform.scaleX === 0 ? 1 : worldTransform.scaleX / parentTransform.scaleX,
    scaleY:
      parentTransform.scaleY === 0 ? 1 : worldTransform.scaleY / parentTransform.scaleY,
    rotation: worldTransform.rotation - parentTransform.rotation,
    opacity:
      parentTransform.opacity === 0
        ? 1
        : worldTransform.opacity / parentTransform.opacity,
  };
}

/**
 * Groups 2+ sibling objects inside `parentId` (either root when `null`,
 * or an entered group). Preserves visual world position and z-order.
 */
export function groupObjectsInScene(
  scene: SceneSnapshot,
  targetIds: readonly string[],
  parentId: string | null = null,
): { nextScene: SceneSnapshot; groupId: string | null } {
  const uniqueIds = Array.from(new Set(targetIds));
  if (uniqueIds.length < 2) {
    return { nextScene: scene, groupId: null };
  }

  const parentGroup = parentId ? scene.objectsById[parentId] : null;
  const siblingOrder =
    parentGroup && parentGroup.type === 'group' ? parentGroup.childIds : scene.rootIds;

  const orderedTargets = siblingOrder.filter((id) => uniqueIds.includes(id));
  if (orderedTargets.length < 2) {
    return { nextScene: scene, groupId: null };
  }

  const next = cloneSceneSnapshot(scene);
  const childBoxes = orderedTargets
    .map((id) => next.objectsById[id])
    .filter((o): o is SceneObject => Boolean(o))
    .map((o) => getDirectBoundsInParentSpace(o, next.objectsById));

  const merged = mergeBoundingBoxes(childBoxes);
  const centerX = merged ? merged.x + merged.width / 2 : 0;
  const centerY = merged ? merged.y + merged.height / 2 : 0;

  const groupTransform = createDefaultTransform(centerX, centerY);
  const groupId = createObjectId('grp');
  const groupObj: GroupObject = {
    id: groupId,
    name: 'Group',
    type: 'group',
    parentId,
    childIds: [...orderedTargets],
    transform: groupTransform,
    style: {
      stroke: '#6b35c4',
      strokeWidth: 2,
      fill: null,
      brushKind: 'solid',
    },
  };

  for (const childId of orderedTargets) {
    const child = next.objectsById[childId];
    if (!child) continue;
    child.parentId = groupId;
    child.transform = inverseComposeTransform(child.transform, groupTransform);
  }

  next.objectsById[groupId] = groupObj;

  const firstIndex = siblingOrder.findIndex((id) => orderedTargets.includes(id));
  const remaining = siblingOrder.filter((id) => !orderedTargets.includes(id));
  remaining.splice(Math.max(0, firstIndex), 0, groupId);

  if (parentId && next.objectsById[parentId]?.type === 'group') {
    next.objectsById[parentId].childIds = remaining;
  } else {
    next.rootIds = remaining;
  }

  return { nextScene: next, groupId };
}

/**
 * Ungroups any selected `GroupObject`s back into their parent scope while
 * keeping every child's visual transform identical.
 */
export function ungroupObjectsInScene(
  scene: SceneSnapshot,
  targetIds: readonly string[],
): { nextScene: SceneSnapshot; releasedChildIds: string[] } {
  const next = cloneSceneSnapshot(scene);
  const releasedChildIds: string[] = [];

  for (const targetId of targetIds) {
    const group = next.objectsById[targetId];
    if (!group || group.type !== 'group') continue;

    const parentId = group.parentId;
    const parentGroup = parentId ? next.objectsById[parentId] : null;
    const siblingList =
      parentGroup && parentGroup.type === 'group' ? parentGroup.childIds : next.rootIds;

    const groupIdx = siblingList.indexOf(group.id);
    if (groupIdx === -1) continue;

    const movedIds: string[] = [];
    for (const childId of group.childIds) {
      const child = next.objectsById[childId];
      if (!child) continue;
      child.parentId = parentId;
      child.transform = composeTransforms(group.transform, child.transform);
      movedIds.push(childId);
      releasedChildIds.push(childId);
    }

    const updatedSiblings = [...siblingList];
    updatedSiblings.splice(groupIdx, 1, ...movedIds);
    if (parentGroup && parentGroup.type === 'group') {
      parentGroup.childIds = updatedSiblings;
    } else {
      next.rootIds = updatedSiblings;
    }

    delete next.objectsById[group.id];
    next.animations = next.animations.filter((step) => step.targetId !== group.id);
  }

  return { nextScene: next, releasedChildIds };
}

function collectSubtreeIds(
  id: string,
  objectsById: Record<string, SceneObject>,
  acc: string[],
): void {
  const obj = objectsById[id];
  if (!obj) return;
  acc.push(id);
  if (obj.type === 'group') {
    for (const childId of obj.childIds) {
      collectSubtreeIds(childId, objectsById, acc);
    }
  }
}

export function deleteObjectsFromScene(
  scene: SceneSnapshot,
  targetIds: readonly string[],
): SceneSnapshot {
  if (targetIds.length === 0) return scene;
  const next = cloneSceneSnapshot(scene);
  const toDelete = new Set<string>();

  for (const id of targetIds) {
    const list: string[] = [];
    collectSubtreeIds(id, next.objectsById, list);
    for (const itemId of list) {
      toDelete.add(itemId);
    }
  }

  for (const id of targetIds) {
    const obj = next.objectsById[id];
    if (!obj) continue;
    if (obj.parentId) {
      const parent = next.objectsById[obj.parentId];
      if (parent && parent.type === 'group') {
        parent.childIds = parent.childIds.filter((cid) => !toDelete.has(cid));
      }
    }
  }

  next.rootIds = next.rootIds.filter((id) => !toDelete.has(id));
  for (const id of toDelete) {
    delete next.objectsById[id];
  }
  next.animations = next.animations.filter((step) => !toDelete.has(step.targetId));
  return next;
}

function duplicateSubtree(
  sourceId: string,
  parentId: string | null,
  offsetX: number,
  offsetY: number,
  sourceObjects: Record<string, SceneObject>,
  destObjects: Record<string, SceneObject>,
): string | null {
  const original = sourceObjects[sourceId];
  if (!original) return null;

  const newId = createObjectId(original.type === 'group' ? 'grp' : 'obj');
  const cloned = cloneSceneObject(original);
  cloned.id = newId;
  cloned.parentId = parentId;
  if (offsetX !== 0 || offsetY !== 0) {
    cloned.transform.x += offsetX;
    cloned.transform.y += offsetY;
  }

  if (cloned.type === 'group') {
    const newChildren: string[] = [];
    for (const childId of cloned.childIds) {
      const clonedChildId = duplicateSubtree(
        childId,
        newId,
        0,
        0,
        sourceObjects,
        destObjects,
      );
      if (clonedChildId) {
        newChildren.push(clonedChildId);
      }
    }
    cloned.childIds = newChildren;
  }

  destObjects[newId] = cloned;
  return newId;
}

export function duplicateObjectsInScene(
  scene: SceneSnapshot,
  targetIds: readonly string[],
  offsetX = 24,
  offsetY = 24,
): { nextScene: SceneSnapshot; duplicatedIds: string[] } {
  if (targetIds.length === 0) {
    return { nextScene: scene, duplicatedIds: [] };
  }
  const next = cloneSceneSnapshot(scene);
  const duplicatedIds: string[] = [];

  for (const targetId of targetIds) {
    const original = scene.objectsById[targetId];
    if (!original) continue;
    const newId = duplicateSubtree(
      targetId,
      original.parentId,
      offsetX,
      offsetY,
      scene.objectsById,
      next.objectsById,
    );
    if (!newId) continue;

    duplicatedIds.push(newId);
    if (original.parentId) {
      const parent = next.objectsById[original.parentId];
      if (parent && parent.type === 'group') {
        parent.childIds.push(newId);
      } else {
        next.rootIds.push(newId);
      }
    } else {
      next.rootIds.push(newId);
    }
  }

  return { nextScene: next, duplicatedIds };
}

/**
 * Returns the breadcrumb chain of entered groups from outermost to innermost.
 */
export function getGroupBreadcrumbs(
  scene: SceneSnapshot,
  enteredGroupId: string | null,
): GroupObject[] {
  const chain: GroupObject[] = [];
  let currId = enteredGroupId;
  const visited = new Set<string>();
  while (currId && !visited.has(currId)) {
    visited.add(currId);
    const obj = scene.objectsById[currId];
    if (!obj || obj.type !== 'group') break;
    chain.unshift(obj);
    currId = obj.parentId;
  }
  return chain;
}

function flattenPartsForCombine(
  obj: SceneObject,
  parentTransform: ObjectTransform,
  objectsById: Record<string, SceneObject>,
  acc: SceneObject[],
): void {
  const composed = composeTransforms(parentTransform, obj.transform);
  if (obj.type === 'group') {
    for (const childId of obj.childIds) {
      const child = objectsById[childId];
      if (child) {
        flattenPartsForCombine(child, composed, objectsById, acc);
      }
    }
    return;
  }
  if (obj.type === 'combined') {
    for (const part of obj.parts) {
      flattenPartsForCombine(part, composed, objectsById, acc);
    }
    return;
  }
  const cloned = cloneSceneObject(obj);
  cloned.parentId = null;
  cloned.transform = composed;
  acc.push(cloned);
}

/**
 * Combines 2+ sibling layers into a single unified CombinedObject layer.
 * Unlike grouping, combined layers act as one merged layer (cannot enter/ungroup).
 */
export function combineObjectsInScene(
  scene: SceneSnapshot,
  targetIds: readonly string[],
  parentId: string | null = null,
): { nextScene: SceneSnapshot; combinedId: string | null } {
  const uniqueIds = Array.from(new Set(targetIds));
  if (uniqueIds.length < 2) {
    return { nextScene: scene, combinedId: null };
  }

  const parentGroup = parentId ? scene.objectsById[parentId] : null;
  const siblingOrder =
    parentGroup && parentGroup.type === 'group' ? parentGroup.childIds : scene.rootIds;

  const orderedTargets = siblingOrder.filter((id) => uniqueIds.includes(id));
  if (orderedTargets.length < 2) {
    return { nextScene: scene, combinedId: null };
  }

  const next = cloneSceneSnapshot(scene);
  const childBoxes = orderedTargets
    .map((id) => next.objectsById[id])
    .filter((o): o is SceneObject => Boolean(o))
    .map((o) => getDirectBoundsInParentSpace(o, next.objectsById));

  const merged = mergeBoundingBoxes(childBoxes);
  const centerX = merged ? merged.x + merged.width / 2 : 0;
  const centerY = merged ? merged.y + merged.height / 2 : 0;
  const combinedTransform = createDefaultTransform(centerX, centerY);

  const identity: ObjectTransform = createDefaultTransform(0, 0);
  const bakedParts: SceneObject[] = [];
  for (const id of orderedTargets) {
    const obj = next.objectsById[id];
    if (obj) {
      flattenPartsForCombine(obj, identity, next.objectsById, bakedParts);
    }
  }
  for (const part of bakedParts) {
    part.transform = inverseComposeTransform(part.transform, combinedTransform);
  }

  const combinedId = createObjectId('cmb');
  const combinedObj: CombinedObject = {
    id: combinedId,
    name: 'Combined Layer',
    type: 'combined',
    parentId,
    parts: bakedParts,
    transform: combinedTransform,
    style: {
      stroke: bakedParts[0]?.style.stroke ?? '#4f2791',
      strokeWidth: bakedParts[0]?.style.strokeWidth ?? 4,
      fill: bakedParts[0]?.style.fill ?? null,
      brushKind: 'solid',
    },
  };

  // Delete original subtrees from objectsById & animations
  const cleaned = deleteObjectsFromScene(next, orderedTargets);
  cleaned.objectsById[combinedId] = combinedObj;

  const firstIndex = siblingOrder.findIndex((id) => orderedTargets.includes(id));
  const parentObj = parentId ? cleaned.objectsById[parentId] : undefined;
  if (parentObj && parentObj.type === 'group') {
    const list = parentObj.childIds;
    list.splice(Math.min(list.length, Math.max(0, firstIndex)), 0, combinedId);
  } else {
    cleaned.rootIds.splice(
      Math.min(cleaned.rootIds.length, Math.max(0, firstIndex)),
      0,
      combinedId,
    );
  }

  return { nextScene: cleaned, combinedId };
}

export function reorderObjectsZInScene(
  scene: SceneSnapshot,
  targetIds: readonly string[],
  direction: 'front' | 'back',
  parentId: string | null = null,
): SceneSnapshot {
  if (targetIds.length === 0) return scene;
  const next = cloneSceneSnapshot(scene);
  const targetSet = new Set(targetIds);

  const parentGroup = parentId ? next.objectsById[parentId] : null;
  const list =
    parentGroup && parentGroup.type === 'group' ? parentGroup.childIds : next.rootIds;

  const moving = list.filter((id) => targetSet.has(id));
  if (moving.length === 0) return scene;
  const staying = list.filter((id) => !targetSet.has(id));

  const reordered =
    direction === 'front' ? [...staying, ...moving] : [...moving, ...staying];

  if (parentGroup && parentGroup.type === 'group') {
    parentGroup.childIds = reordered;
  } else {
    next.rootIds = reordered;
  }
  return next;
}

export function reflectObjectsInScene(
  scene: SceneSnapshot,
  targetIds: readonly string[],
  axis: 'horizontal' | 'vertical',
): SceneSnapshot {
  if (targetIds.length === 0) return scene;
  const selectionBounds = getSelectionWorldBounds(targetIds, scene.objectsById);
  if (!selectionBounds) return scene;

  const cx = selectionBounds.x + selectionBounds.width / 2;
  const cy = selectionBounds.y + selectionBounds.height / 2;
  const next = cloneSceneSnapshot(scene);

  for (const id of targetIds) {
    const obj = next.objectsById[id];
    if (!obj) continue;

    if (axis === 'horizontal') {
      obj.transform.scaleX *= -1;
      obj.transform.rotation *= -1;
    } else {
      obj.transform.scaleY *= -1;
      obj.transform.rotation *= -1;
    }

    // Mirror object position around group/multi-selection center when multiple items selected
    if (targetIds.length > 1) {
      const wt = getWorldTransform(obj, scene.objectsById);
      if (axis === 'horizontal') {
        const dx = cx - wt.x;
        obj.transform.x += dx * 2;
      } else {
        const dy = cy - wt.y;
        obj.transform.y += dy * 2;
      }
    }
  }
  return next;
}

export type AlignMode = 'left' | 'centerX' | 'right' | 'top' | 'centerY' | 'bottom';

export function alignObjectsInScene(
  scene: SceneSnapshot,
  targetIds: readonly string[],
  mode: AlignMode,
): SceneSnapshot {
  if (targetIds.length < 2) return scene;
  const groupBox = getSelectionWorldBounds(targetIds, scene.objectsById);
  if (!groupBox) return scene;

  const next = cloneSceneSnapshot(scene);
  for (const id of targetIds) {
    const obj = next.objectsById[id];
    if (!obj) continue;
    const itemBox = getSelectionWorldBounds([id], next.objectsById);
    if (!itemBox) continue;

    let dx = 0;
    let dy = 0;
    switch (mode) {
      case 'left':
        dx = groupBox.x - itemBox.x;
        break;
      case 'centerX':
        dx = groupBox.x + groupBox.width / 2 - (itemBox.x + itemBox.width / 2);
        break;
      case 'right':
        dx = groupBox.x + groupBox.width - (itemBox.x + itemBox.width);
        break;
      case 'top':
        dy = groupBox.y - itemBox.y;
        break;
      case 'centerY':
        dy = groupBox.y + groupBox.height / 2 - (itemBox.y + itemBox.height / 2);
        break;
      case 'bottom':
        dy = groupBox.y + groupBox.height - (itemBox.y + itemBox.height);
        break;
    }
    obj.transform.x += dx;
    obj.transform.y += dy;
  }
  return next;
}
