import { describe, expect, it } from 'vitest';
import {
  combineObjectsInScene,
  deleteObjectsFromScene,
  duplicateObjectsInScene,
  getGroupBreadcrumbs,
  groupObjectsInScene,
  reflectObjectsInScene,
  reorderObjectsZInScene,
  ungroupObjectsInScene,
} from '../logic/groupOperations';
import type { SceneSnapshot, ShapeObject } from '../logic/paintTypes';
import { createDefaultTransform, getWorldBounds } from '../logic/sceneGeometry';

function makeBox(id: string, x: number, y: number): ShapeObject {
  return {
    id,
    name: id,
    type: 'shape',
    shapeKind: 'rect',
    parentId: null,
    width: 60,
    height: 40,
    transform: createDefaultTransform(x, y),
    style: { stroke: '#21103d', strokeWidth: 2, fill: '#dfd0fe', brushKind: 'solid' },
  };
}

describe('groupOperations', () => {
  it('groups and ungroups objects while preserving visual world coordinates', () => {
    const scene: SceneSnapshot = {
      objectsById: {
        a: makeBox('a', 100, 100),
        b: makeBox('b', 200, 140),
      },
      rootIds: ['a', 'b'],
      animations: [],
    };

    const boundsBeforeA = getWorldBounds(scene.objectsById.a!, scene.objectsById);
    const { nextScene: grouped, groupId } = groupObjectsInScene(scene, ['a', 'b']);
    expect(groupId).not.toBeNull();
    expect(grouped.rootIds).toEqual([groupId]);

    const boundsInsideA = getWorldBounds(grouped.objectsById.a!, grouped.objectsById);
    expect(boundsInsideA.x).toBeCloseTo(boundsBeforeA.x, 5);
    expect(boundsInsideA.y).toBeCloseTo(boundsBeforeA.y, 5);
    expect(getGroupBreadcrumbs(grouped, groupId).map((g) => g.id)).toEqual([groupId]);

    const { nextScene: ungrouped, releasedChildIds } = ungroupObjectsInScene(grouped, [
      groupId!,
    ]);
    expect(releasedChildIds).toEqual(['a', 'b']);
    expect(ungrouped.rootIds).toEqual(['a', 'b']);
    expect(ungrouped.objectsById[groupId!]).toBeUndefined();
  });

  it('duplicates a group including new child IDs and deletes cleanly', () => {
    const scene: SceneSnapshot = {
      objectsById: {
        a: makeBox('a', 100, 100),
        b: makeBox('b', 180, 100),
      },
      rootIds: ['a', 'b'],
      animations: [],
    };
    const { nextScene: grouped, groupId } = groupObjectsInScene(scene, ['a', 'b']);
    const { nextScene: duped, duplicatedIds } = duplicateObjectsInScene(grouped, [
      groupId!,
    ]);
    expect(duplicatedIds).toHaveLength(1);
    expect(duped.rootIds).toHaveLength(2);

    const dupGroup = duped.objectsById[duplicatedIds[0]!];
    expect(dupGroup?.type).toBe('group');
    if (dupGroup?.type === 'group') {
      expect(dupGroup.childIds).toHaveLength(2);
      expect(dupGroup.childIds[0]).not.toBe('a');
    }

    const cleaned = deleteObjectsFromScene(duped, [duplicatedIds[0]!]);
    expect(cleaned.rootIds).toEqual([groupId]);
    expect(Object.keys(cleaned.objectsById)).toHaveLength(3);
  });

  it('combines multiple objects into one single layer and supports Z-order & reflection', () => {
    const scene: SceneSnapshot = {
      objectsById: {
        a: makeBox('a', 100, 100),
        b: makeBox('b', 200, 140),
        c: makeBox('c', 300, 100),
      },
      rootIds: ['a', 'b', 'c'],
      animations: [],
    };

    // Bring 'a' to front -> ['b', 'c', 'a'], then push 'a' to back -> ['a', 'b', 'c']
    const fronted = reorderObjectsZInScene(scene, ['a'], 'front');
    expect(fronted.rootIds).toEqual(['b', 'c', 'a']);
    const backed = reorderObjectsZInScene(fronted, ['a'], 'back');
    expect(backed.rootIds).toEqual(['a', 'b', 'c']);

    // Reflect horizontally & vertically
    const reflected = reflectObjectsInScene(backed, ['a'], 'horizontal');
    expect(reflected.objectsById.a?.transform.scaleX).toBe(-1);
    const reflectedV = reflectObjectsInScene(reflected, ['a'], 'vertical');
    expect(reflectedV.objectsById.a?.transform.scaleY).toBe(-1);

    // Combine 'a' + 'b' permanently into one single CombinedObject layer
    const { nextScene: combinedScene, combinedId } = combineObjectsInScene(backed, [
      'a',
      'b',
    ]);
    expect(combinedId).not.toBeNull();
    expect(combinedScene.rootIds).toHaveLength(2);
    const merged = combinedScene.objectsById[combinedId!];
    expect(merged?.type).toBe('combined');
    if (merged?.type === 'combined') {
      expect(merged.parts).toHaveLength(2);
    }
    expect(combinedScene.objectsById.a).toBeUndefined();
    expect(combinedScene.objectsById.b).toBeUndefined();
  });
});
