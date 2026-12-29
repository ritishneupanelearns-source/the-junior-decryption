import { describe, expect, it } from 'vitest';
import { buildPresetMotionPath } from '../logic/motionPathMath';
import type { ImageObject, SceneSnapshot, ShapeObject } from '../logic/paintTypes';
import { parsePaintProject, serializePaintProject } from '../logic/projectSerializer';
import { createDefaultTransform } from '../logic/sceneGeometry';

describe('projectSerializer', () => {
  it('round-trips vector objects, embedded images, and animations cleanly', () => {
    const rect: ShapeObject = {
      id: 'road1',
      name: 'Road',
      type: 'shape',
      shapeKind: 'rect',
      parentId: null,
      width: 400,
      height: 80,
      transform: createDefaultTransform(480, 420),
      style: { stroke: '#21103d', strokeWidth: 4, fill: '#4f2791', brushKind: 'solid' },
    };
    const img: ImageObject = {
      id: 'photo1',
      name: 'Badge',
      type: 'image',
      parentId: null,
      assetId: 'asset_1',
      dataUrl:
        'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      width: 100,
      height: 100,
      transform: createDefaultTransform(200, 200),
      style: { stroke: '#21103d', strokeWidth: 2, fill: null, brushKind: 'solid' },
    };

    const scene: SceneSnapshot = {
      objectsById: { road1: rect, photo1: img },
      rootIds: ['road1', 'photo1'],
      animations: [
        {
          id: 'anim1',
          targetId: 'photo1',
          effect: 'movePath',
          startMode: 'onClick',
          durationMs: 1200,
          delayMs: 100,
          motionPath: buildPresetMotionPath('arc'),
        },
      ],
    };

    const json = serializePaintProject(scene);
    const parsed = parsePaintProject(json);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.project.scene.rootIds).toEqual(['road1', 'photo1']);
      expect(parsed.project.scene.objectsById.photo1?.type).toBe('image');
      if (parsed.project.scene.objectsById.photo1?.type === 'image') {
        expect(parsed.project.scene.objectsById.photo1.dataUrl).toBe(img.dataUrl);
      }
      expect(parsed.project.scene.animations[0]?.motionPath?.presetName).toBe('arc');
    }
  });

  it('rejects malformed JSON, foreign files, wrong schema versions, and missing refs', () => {
    expect(parsePaintProject('{broken json').ok).toBe(false);
    expect(
      parsePaintProject(JSON.stringify({ app: 'other-app', schemaVersion: 1 })).ok,
    ).toBe(false);
    expect(
      parsePaintProject(
        JSON.stringify({
          app: 'the-junior-decrypter-paint',
          schemaVersion: 99,
          scene: { objectsById: {}, rootIds: [], animations: [] },
        }),
      ).ok,
    ).toBe(false);
    expect(
      parsePaintProject(
        JSON.stringify({
          app: 'the-junior-decrypter-paint',
          schemaVersion: 1,
          scene: { objectsById: {}, rootIds: ['missing_id'], animations: [] },
        }),
      ).ok,
    ).toBe(false);
  });
});
