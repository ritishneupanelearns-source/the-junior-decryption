import { describe, expect, it } from 'vitest';
import type { ShapeObject } from '../logic/paintTypes';
import { createDefaultTransform } from '../logic/sceneGeometry';
import {
  addAnimationStep,
  addObject,
  alignSelectedObjects,
  applyCutoutErase,
  applyObjectTransforms,
  bringSelectedToFront,
  combineSelectedObjects,
  enterGroup,
  exitOneGroupLevel,
  groupSelectedObjects,
  initialPaintState,
  MAX_UNDO_STEPS,
  paintReducer,
  pushSelectedToBack,
  redo,
  reflectSelectedObjects,
  setActiveWheelTarget,
  setBrushIntensity,
  setBrushLineCap,
  setFeatherBlur,
  setRightPanelTab,
  setSelection,
  setStrokeStyle,
  setTimelinePlayheadMs,
  setToolForActiveWheel,
  toggleControlBarCollapsed,
  toggleOnionSkin,
  toggleTimelineDrawer,
  undo,
  updateObjectProperties,
} from '../slice/paintSlice';

function makeCircle(id: string, x: number, y: number): ShapeObject {
  return {
    id,
    name: id,
    type: 'shape',
    shapeKind: 'circle',
    parentId: null,
    width: 50,
    height: 50,
    transform: createDefaultTransform(x, y),
    style: { stroke: '#4f2791', strokeWidth: 4, fill: '#c4a6fa', brushKind: 'solid' },
  };
}

describe('paintSlice undo, redo & group entry', () => {
  it('supports undo and redo across object edits and groups', () => {
    let state = paintReducer(
      initialPaintState,
      addObject({ object: makeCircle('c1', 80, 80) }),
    );
    state = paintReducer(state, addObject({ object: makeCircle('c2', 160, 80) }));
    state = paintReducer(state, setSelection(['c1', 'c2']));
    state = paintReducer(state, groupSelectedObjects());

    expect(state.document.present.rootIds).toHaveLength(1);
    const groupId = state.document.present.rootIds[0]!;

    // Enter group, move child inside group, then exit
    state = paintReducer(state, enterGroup(groupId));
    expect(state.enteredGroupId).toBe(groupId);
    const c1 = state.document.present.objectsById.c1!;
    state = paintReducer(
      state,
      applyObjectTransforms({
        c1: { ...c1.transform, x: c1.transform.x + 30 },
      }),
    );
    state = paintReducer(state, exitOneGroupLevel());
    expect(state.enteredGroupId).toBeNull();
    expect(state.selectedIds).toEqual([groupId]);

    // Undo move, then undo group
    state = paintReducer(state, undo());
    expect(state.document.present.objectsById.c1!.transform.x).toBe(c1.transform.x);
    state = paintReducer(state, undo());
    expect(state.document.present.rootIds).toEqual(['c1', 'c2']);

    // Redo group
    state = paintReducer(state, redo());
    expect(state.document.present.rootIds).toHaveLength(1);
  });

  it('bounds undo history to MAX_UNDO_STEPS', () => {
    let state = initialPaintState;
    for (let i = 0; i < MAX_UNDO_STEPS + 15; i += 1) {
      state = paintReducer(
        state,
        addObject({ object: makeCircle(`obj_${i}`, i * 5, 40) }),
      );
    }
    expect(state.document.past).toHaveLength(MAX_UNDO_STEPS);
  });

  it('supports dual wheel slots, right-panel tabs, combine, z-order, reflect, and property controls', () => {
    let state = paintReducer(initialPaintState, setActiveWheelTarget('secondary'));
    state = paintReducer(state, setToolForActiveWheel('eraser'));
    expect(state.secondaryTool).toBe('eraser');
    expect(state.activeTool).toBe('brush');

    state = paintReducer(state, setRightPanelTab('layers'));
    expect(state.rightPanelTab).toBe('layers');
    state = paintReducer(state, toggleTimelineDrawer());
    expect(state.timelineOpen).toBe(true);

    state = paintReducer(state, addObject({ object: makeCircle('c1', 80, 80) }));
    state = paintReducer(state, addObject({ object: makeCircle('c2', 160, 80) }));
    state = paintReducer(state, addObject({ object: makeCircle('c3', 220, 80) }));

    // Z-order and reflect
    state = paintReducer(state, setSelection(['c1']));
    state = paintReducer(state, bringSelectedToFront());
    expect(state.document.present.rootIds).toEqual(['c2', 'c3', 'c1']);
    state = paintReducer(state, pushSelectedToBack());
    expect(state.document.present.rootIds).toEqual(['c1', 'c2', 'c3']);
    state = paintReducer(state, reflectSelectedObjects('horizontal'));
    expect(state.document.present.objectsById.c1?.transform.scaleX).toBe(-1);

    // Update object property controls
    state = paintReducer(
      state,
      updateObjectProperties({
        id: 'c1',
        patch: { name: 'Hero Dot', strokeWidth: 9, opacity: 0.5 },
      }),
    );
    expect(state.document.present.objectsById.c1?.name).toBe('Hero Dot');
    expect(state.document.present.objectsById.c1?.style.strokeWidth).toBe(9);
    expect(state.document.present.objectsById.c1?.transform.opacity).toBe(0.5);

    // Combine c1 + c2 into 1 layer
    state = paintReducer(state, setSelection(['c1', 'c2']));
    state = paintReducer(state, combineSelectedObjects());
    expect(state.document.present.rootIds).toHaveLength(2);
    const combinedId = state.selectedIds[0]!;
    expect(state.document.present.objectsById[combinedId]?.type).toBe('combined');
  });

  it('supports cutout erasing, align, brush/line styles, returnToOrigin, onion skin, and bar collapse', () => {
    let state = paintReducer(
      initialPaintState,
      addObject({ object: makeCircle('a', 100, 100) }),
    );
    state = paintReducer(state, addObject({ object: makeCircle('b', 220, 180) }));
    state = paintReducer(state, setSelection(['a', 'b']));
    state = paintReducer(state, alignSelectedObjects('top'));
    expect(state.document.present.objectsById.b?.transform.y).toBe(100);

    // Brush/line style controls sync cleanly to state + selection
    state = paintReducer(state, setBrushLineCap('oval'));
    state = paintReducer(state, setStrokeStyle('dotted'));
    state = paintReducer(state, setBrushIntensity(0.75));
    state = paintReducer(state, setFeatherBlur(6));
    expect(state.document.present.objectsById.a?.style.lineCap).toBe('oval');
    expect(state.document.present.objectsById.a?.style.strokeStyle).toBe('dotted');
    expect(state.document.present.objectsById.a?.transform.opacity).toBe(0.75);
    expect(state.document.present.objectsById.a?.style.featherBlur).toBe(6);

    // Realistic cutout eraser stores local-space cutouts cleanly
    state = paintReducer(
      state,
      applyCutoutErase({
        targetIds: ['a'],
        worldPoints: [
          { x: 95, y: 100 },
          { x: 105, y: 100 },
        ],
        radiusWorld: 10,
      }),
    );
    expect(state.document.present.objectsById.a?.eraserPaths).toHaveLength(1);

    // Onion skinning & control bar collapse & returnToOrigin animation
    state = paintReducer(
      state,
      addAnimationStep({ targetId: 'a', effect: 'reflect', returnToOrigin: true }),
    );
    expect(state.document.present.animations[0]?.returnToOrigin).toBe(true);
    state = paintReducer(state, toggleOnionSkin());
    state = paintReducer(state, setTimelinePlayheadMs(400));
    state = paintReducer(state, toggleControlBarCollapsed());
    expect(state.onionSkinEnabled).toBe(true);
    expect(state.timelinePlayheadMs).toBe(400);
    expect(state.controlBarCollapsed).toBe(true);
  });
});
