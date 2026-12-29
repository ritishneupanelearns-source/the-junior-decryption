import { describe, expect, it } from 'vitest';
import type { SceneSnapshot, ShapeObject, StrokeObject } from '../logic/paintTypes';
import { createDefaultTransform } from '../logic/sceneGeometry';
import { TOOL_REGISTRY } from '../logic/toolRegistry';
import { getToolHandler } from '../logic/tools/toolHandlers';
import { createIdleSession, type ToolContext } from '../logic/tools/toolTypes';

function makeContext(
  scene: SceneSnapshot,
  activeTool: ToolContext['activeTool'],
): ToolContext {
  return {
    scene,
    selectedIds: [],
    enteredGroupId: null,
    activeTool,
    style: {
      strokeColor: '#4f2791',
      fillColor: '#f59e0b',
      strokeWidth: 6,
      brushKind: 'solid',
      strokeStyle: 'solid',
      dashLength: 12,
      dashGap: 8,
      lineCap: 'round',
      brushIntensity: 1,
      featherBlur: 0,
      polygonSides: 6,
      stickerId: 'car-red',
      stickerLabel: '🚗',
      stickerSize: 88,
    },
    viewport: { zoom: 1, panX: 0, panY: 0 },
  };
}

function makeSampleScene(): SceneSnapshot {
  const rect: ShapeObject = {
    id: 'rect1',
    name: 'Rectangle',
    type: 'shape',
    shapeKind: 'rect',
    parentId: null,
    width: 80,
    height: 60,
    transform: createDefaultTransform(200, 200),
    style: { stroke: '#21103d', strokeWidth: 4, fill: null, brushKind: 'solid' },
  };
  const stroke: StrokeObject = {
    id: 'stk1',
    name: 'Stroke',
    type: 'stroke',
    parentId: null,
    points: [
      { x: -30, y: 0 },
      { x: 30, y: 0 },
    ],
    isClosed: false,
    transform: createDefaultTransform(420, 200),
    style: { stroke: '#ef4444', strokeWidth: 6, fill: null, brushKind: 'solid' },
  };
  return {
    objectsById: { rect1: rect, stk1: stroke },
    rootIds: ['rect1', 'stk1'],
    animations: [],
  };
}

describe('Stage 2 pure tool handlers & registry', () => {
  it('registers all Draw, Shapes, Edit, and Extras items with descriptions', () => {
    const ids = new Set(TOOL_REGISTRY.map((t) => t.id));
    for (const required of [
      'brush',
      'pencil',
      'pen',
      'eraser',
      'precision-eraser',
      'fill',
      'eyedropper',
      'line',
      'arrow',
      'rect',
      'circle',
      'star',
      'polygon',
      'speech-bubble',
      'thought-bubble',
      'burst',
      'select',
      'lasso',
      'move',
      'resize',
      'rotate',
      'duplicate',
      'group',
      'ungroup',
      'text',
      'sticker',
      'icon-stamp',
      'image',
      'rainbow-brush',
      'glow-brush',
      'dotted-brush',
    ] as const) {
      expect(ids.has(required)).toBe(true);
    }
  });

  it('fills closed shapes and guides users on open strokes', () => {
    const scene = makeSampleScene();
    const fill = getToolHandler('fill');
    const ctx = makeContext(scene, 'fill');

    const hitClosed = fill.onDown(
      createIdleSession('fill'),
      {
        worldPoint: { x: 200, y: 200 },
        screenPoint: { x: 200, y: 200 },
        shiftKey: false,
        hitHandle: null,
      },
      ctx,
    );
    expect(hitClosed.commit).toEqual({
      kind: 'applyFill',
      targetId: 'rect1',
      fillColor: '#f59e0b',
    });

    const hitOpen = fill.onDown(
      createIdleSession('fill'),
      {
        worldPoint: { x: 420, y: 200 },
        screenPoint: { x: 420, y: 200 },
        shiftKey: false,
        hitHandle: null,
      },
      ctx,
    );
    expect(hitOpen.commit.kind).toBe('floodFillRegion');
  });

  it('supports precision cutout carving and opposite-direction reflection resize', () => {
    const scene = makeSampleScene();

    // Cut eraser over rect1
    const carve = getToolHandler('precision-eraser');
    const carveCtx = makeContext(scene, 'precision-eraser');
    let step = carve.onDown(
      createIdleSession('precision-eraser'),
      {
        worldPoint: { x: 200, y: 200 },
        screenPoint: { x: 200, y: 200 },
        shiftKey: false,
        hitHandle: null,
      },
      carveCtx,
    );
    step = carve.onUp(
      step.session,
      {
        worldPoint: { x: 215, y: 205 },
        screenPoint: { x: 215, y: 205 },
        shiftKey: false,
        hitHandle: null,
      },
      carveCtx,
    );
    expect(step.commit.kind).toBe('applyCutouts');
    if (step.commit.kind === 'applyCutouts') {
      expect(step.commit.targetIds).toContain('rect1');
    }

    // Opposite resize: rect1 center=200 width=80 (left=160, right=240).
    // Pulling east handle past x=160 to x=80 mirrors scaleX to -1.
    const select = getToolHandler('select');
    const selectCtx: ToolContext = {
      ...makeContext(scene, 'select'),
      selectedIds: ['rect1'],
    };
    let res = select.onDown(
      createIdleSession('select'),
      {
        worldPoint: { x: 240, y: 200 },
        screenPoint: { x: 240, y: 200 },
        shiftKey: false,
        hitHandle: 'e',
      },
      selectCtx,
    );
    res = select.onMove(
      res.session,
      {
        worldPoint: { x: 80, y: 200 },
        screenPoint: { x: 80, y: 200 },
        shiftKey: false,
        hitHandle: 'e',
      },
      selectCtx,
    );
    if (res.session.draft.kind === 'transformPreview') {
      expect(res.session.draft.overrides.rect1?.scaleX).toBeLessThan(0);
    } else {
      throw new Error('Expected transformPreview draft while dragging corner/edge');
    }
  });

  it('erases whole touched objects and selects enclosed objects via lasso', () => {
    const scene = makeSampleScene();

    // Eraser drag over stroke
    const eraser = getToolHandler('eraser');
    const eraseCtx = makeContext(scene, 'eraser');
    let eraseStep = eraser.onDown(
      createIdleSession('eraser'),
      {
        worldPoint: { x: 420, y: 200 },
        screenPoint: { x: 420, y: 200 },
        shiftKey: false,
        hitHandle: null,
      },
      eraseCtx,
    );
    eraseStep = eraser.onUp(
      eraseStep.session,
      {
        worldPoint: { x: 420, y: 200 },
        screenPoint: { x: 420, y: 200 },
        shiftKey: false,
        hitHandle: null,
      },
      eraseCtx,
    );
    expect(eraseStep.commit).toEqual({ kind: 'deleteIds', ids: ['stk1'] });

    // Lasso polygon around rect1
    const lasso = getToolHandler('lasso');
    const lassoCtx = makeContext(scene, 'lasso');
    let lassoStep = lasso.onDown(
      createIdleSession('lasso'),
      {
        worldPoint: { x: 140, y: 140 },
        screenPoint: { x: 140, y: 140 },
        shiftKey: false,
        hitHandle: null,
      },
      lassoCtx,
    );
    for (const pt of [
      { x: 260, y: 140 },
      { x: 260, y: 260 },
      { x: 140, y: 260 },
    ]) {
      lassoStep = lasso.onMove(
        lassoStep.session,
        { worldPoint: pt, screenPoint: pt, shiftKey: false, hitHandle: null },
        lassoCtx,
      );
    }
    lassoStep = lasso.onUp(
      lassoStep.session,
      {
        worldPoint: { x: 140, y: 260 },
        screenPoint: { x: 140, y: 260 },
        shiftKey: false,
        hitHandle: null,
      },
      lassoCtx,
    );
    expect(lassoStep.commit).toEqual({ kind: 'select', ids: ['rect1'] });
  });

  it('picks object color with eyedropper and stamps sticker', () => {
    const scene = makeSampleScene();
    const picker = getToolHandler('eyedropper');
    const pickRes = picker.onDown(
      createIdleSession('eyedropper'),
      {
        worldPoint: { x: 420, y: 200 },
        screenPoint: { x: 420, y: 200 },
        shiftKey: false,
        hitHandle: null,
      },
      makeContext(scene, 'eyedropper'),
    );
    expect(pickRes.commit).toEqual({ kind: 'pickColor', color: '#ef4444' });

    const sticker = getToolHandler('sticker');
    const stampRes = sticker.onDown(
      createIdleSession('sticker'),
      {
        worldPoint: { x: 300, y: 300 },
        screenPoint: { x: 300, y: 300 },
        shiftKey: false,
        hitHandle: null,
      },
      makeContext(scene, 'sticker'),
    );
    expect(stampRes.commit.kind).toBe('addObject');
    if (stampRes.commit.kind === 'addObject') {
      expect(stampRes.commit.object.type).toBe('sticker');
    }
  });
});
