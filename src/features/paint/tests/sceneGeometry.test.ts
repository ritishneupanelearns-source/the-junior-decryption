import { describe, expect, it } from 'vitest';
import type {
  GroupObject,
  SceneSnapshot,
  ShapeObject,
  StrokeObject,
} from '../logic/paintTypes';
import {
  centerWorldPoints,
  createDefaultTransform,
  getWorldBounds,
  hitTestScene,
} from '../logic/sceneGeometry';

function makeRect(
  id: string,
  x: number,
  y: number,
  parentId: string | null = null,
): ShapeObject {
  return {
    id,
    name: id,
    type: 'shape',
    shapeKind: 'rect',
    parentId,
    width: 80,
    height: 60,
    transform: createDefaultTransform(x, y),
    style: {
      stroke: '#4f2791',
      strokeWidth: 4,
      fill: '#c4a6fa',
      brushKind: 'solid',
    },
  };
}

describe('sceneGeometry', () => {
  it('centers stroke points around (0,0) local origin', () => {
    const { center, localPoints } = centerWorldPoints([
      { x: 100, y: 200 },
      { x: 200, y: 260 },
    ]);
    expect(center).toEqual({ x: 150, y: 230 });
    expect(localPoints).toEqual([
      { x: -50, y: -30 },
      { x: 50, y: 30 },
    ]);
  });

  it('hit-tests topmost object and resolves inside an entered group', () => {
    const wheel: ShapeObject = makeRect('wheel', 20, 10, 'car');
    const body: ShapeObject = makeRect('body', -10, 0, 'car');
    const car: GroupObject = {
      id: 'car',
      name: 'Car',
      type: 'group',
      parentId: null,
      childIds: ['body', 'wheel'],
      transform: createDefaultTransform(200, 200),
      style: { stroke: '#4f2791', strokeWidth: 2, fill: null, brushKind: 'solid' },
    };

    const scene: SceneSnapshot = {
      objectsById: { car, body, wheel },
      rootIds: ['car'],
      animations: [],
    };

    // Outside group: clicking wheel hits parent group 'car'
    expect(hitTestScene(scene, { x: 220, y: 210 }, null)).toBe('car');
    // Inside entered group: clicking wheel hits child 'wheel' directly
    expect(hitTestScene(scene, { x: 220, y: 210 }, 'car')).toBe('wheel');
    // World bounds of child include parent group offset
    const wheelBounds = getWorldBounds(wheel, scene.objectsById);
    expect(wheelBounds.x).toBe(180);
    expect(wheelBounds.y).toBe(180);
  });

  it('hit-tests freehand strokes by segment distance', () => {
    const stroke: StrokeObject = {
      id: 'stk_1',
      name: 'Stroke',
      type: 'stroke',
      parentId: null,
      points: [
        { x: -40, y: 0 },
        { x: 40, y: 0 },
      ],
      isClosed: false,
      transform: createDefaultTransform(150, 150),
      style: { stroke: '#21103d', strokeWidth: 6, fill: null, brushKind: 'solid' },
    };
    const scene: SceneSnapshot = {
      objectsById: { stk_1: stroke },
      rootIds: ['stk_1'],
      animations: [],
    };

    expect(hitTestScene(scene, { x: 150, y: 155 }, null)).toBe('stk_1');
    expect(hitTestScene(scene, { x: 150, y: 200 }, null)).toBeNull();
  });
});
