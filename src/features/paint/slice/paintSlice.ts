import { createSelector, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import {
  alignObjectsInScene,
  type AlignMode,
  cloneSceneSnapshot,
  combineObjectsInScene,
  createObjectId,
  deleteObjectsFromScene,
  duplicateObjectsInScene,
  groupObjectsInScene,
  reflectObjectsInScene,
  reorderObjectsZInScene,
  ungroupObjectsInScene,
} from '../logic/groupOperations';
import type {
  AnimationEffectType,
  AnimationStartMode,
  AnimationStep,
  BrushCapKind,
  BrushKind,
  ControlBarPosition,
  MotionPath,
  ObjectTransform,
  Point,
  RightPanelTab,
  SceneObject,
  SceneSnapshot,
  StrokeStyleKind,
  TextObject,
  ToolId,
  ViewportState,
  WheelSlotTarget,
} from '../logic/paintTypes';
import {
  createDefaultTransform,
  getWorldTransform,
  worldPointToLocal,
} from '../logic/sceneGeometry';
import {
  buildDefaultMotionPath,
  computeTimelineSchedule,
  DEFAULT_ANIMATION_DURATION_MS,
} from '../logic/timelineEvaluator';
import { clampZoom } from '../logic/viewport';

export const MAX_UNDO_STEPS = 60;

export interface PaintDocumentState {
  past: SceneSnapshot[];
  present: SceneSnapshot;
  future: SceneSnapshot[];
}

export interface TextEditorTarget {
  worldPoint: Point;
  objectId: string | null;
}

export interface PathCreationMode {
  stepId: string;
  kind: 'pen' | 'freehand';
}

export interface ObjectPropertyPatch {
  name?: string;
  x?: number;
  y?: number;
  scaleX?: number;
  scaleY?: number;
  rotation?: number;
  opacity?: number;
  stroke?: string;
  fill?: string | null;
  strokeWidth?: number;
  strokeStyle?: StrokeStyleKind;
  dashLength?: number;
  dashGap?: number;
  lineCap?: BrushCapKind;
  featherBlur?: number;
  brushKind?: BrushKind;
  isClosed?: boolean;
  polygonSides?: number;
  text?: string;
  fontSize?: number;
  stickerId?: string;
  stickerLabel?: string;
  stickerSize?: number;
  iconSize?: number;
}

export interface PaintState {
  document: PaintDocumentState;
  selectedIds: string[];
  enteredGroupId: string | null;
  activeTool: ToolId;
  secondaryTool: ToolId;
  activeWheelTarget: WheelSlotTarget;
  strokeColor: string;
  fillColor: string | null;
  strokeWidth: number;
  brushKind: BrushKind;
  strokeStyle: StrokeStyleKind;
  dashLength: number;
  dashGap: number;
  brushLineCap: BrushCapKind;
  brushIntensity: number;
  featherBlur: number;
  polygonSides: number;
  selectedStickerId: string;
  editingText: TextEditorTarget | null;
  activePathStepId: string | null;
  pathCreationMode: PathCreationMode | null;
  viewport: ViewportState;
  toolsOpen: boolean;
  animOpen: boolean;
  rightPanelTab: RightPanelTab;
  timelineOpen: boolean;
  timelinePlayheadMs: number;
  onionSkinEnabled: boolean;
  onionFrameCount: number;
  controlBarCollapsed: boolean;
  controlBar: ControlBarPosition;
  statusBanner: string | null;
}

export const INITIAL_SCENE: SceneSnapshot = {
  objectsById: {},
  rootIds: [],
  animations: [],
};

export const INITIAL_CONTROL_BAR: ControlBarPosition = {
  x: 0,
  y: 0,
  orientation: 'horizontal',
  hasCustomPosition: false,
};

export const initialPaintState: PaintState = {
  document: {
    past: [],
    present: INITIAL_SCENE,
    future: [],
  },
  selectedIds: [],
  enteredGroupId: null,
  activeTool: 'brush',
  secondaryTool: 'select',
  activeWheelTarget: 'primary',
  strokeColor: '#4f2791',
  fillColor: '#c4a6fa',
  strokeWidth: 6,
  brushKind: 'solid',
  strokeStyle: 'solid',
  dashLength: 12,
  dashGap: 8,
  brushLineCap: 'round',
  brushIntensity: 1,
  featherBlur: 0,
  polygonSides: 6,
  selectedStickerId: 'car-red',
  editingText: null,
  activePathStepId: null,
  pathCreationMode: null,
  viewport: {
    zoom: 1,
    panX: 0,
    panY: 0,
  },
  toolsOpen: true,
  animOpen: true,
  rightPanelTab: 'animations',
  timelineOpen: false,
  timelinePlayheadMs: 0,
  onionSkinEnabled: false,
  onionFrameCount: 2,
  controlBarCollapsed: false,
  controlBar: INITIAL_CONTROL_BAR,
  statusBanner: null,
};

function applyStylePatchRecursive(
  obj: SceneObject,
  patch: {
    stroke?: string;
    fill?: string | null;
    strokeWidth?: number;
    strokeStyle?: StrokeStyleKind;
    dashLength?: number;
    dashGap?: number;
    lineCap?: BrushCapKind;
    featherBlur?: number;
  },
): void {
  if (obj.type !== 'group') {
    if (patch.stroke !== undefined) obj.style.stroke = patch.stroke;
    if (patch.strokeWidth !== undefined) obj.style.strokeWidth = patch.strokeWidth;
    if (patch.strokeStyle !== undefined) obj.style.strokeStyle = patch.strokeStyle;
    if (patch.dashLength !== undefined) obj.style.dashLength = patch.dashLength;
    if (patch.dashGap !== undefined) obj.style.dashGap = patch.dashGap;
    if (patch.lineCap !== undefined) obj.style.lineCap = patch.lineCap;
    if (patch.featherBlur !== undefined) obj.style.featherBlur = patch.featherBlur;
  }
  if (patch.fill !== undefined) {
    if (
      obj.type === 'shape' ||
      (obj.type === 'stroke' && obj.isClosed) ||
      obj.type === 'combined' ||
      obj.type === 'icon' ||
      obj.type === 'fill-region'
    ) {
      obj.style.fill = patch.fill;
    }
  }
  if (obj.type === 'combined') {
    for (const part of obj.parts) {
      applyStylePatchRecursive(part, patch);
    }
  }
}

function commitScene(state: PaintState, nextScene: SceneSnapshot): void {
  const nextPast = [...state.document.past, state.document.present];
  if (nextPast.length > MAX_UNDO_STEPS) {
    nextPast.shift();
  }
  state.document = {
    past: nextPast,
    present: nextScene,
    future: [],
  };
}

function insertObjectIntoScene(scene: SceneSnapshot, object: SceneObject): SceneSnapshot {
  const next = cloneSceneSnapshot(scene);
  next.objectsById[object.id] = object;
  const parent = object.parentId ? next.objectsById[object.parentId] : undefined;
  if (parent && parent.type === 'group') {
    parent.childIds.push(object.id);
  } else {
    object.parentId = null;
    next.rootIds.push(object.id);
  }
  return next;
}

export const paintSlice = createSlice({
  name: 'paint',
  initialState: initialPaintState,
  reducers: {
    setActiveTool(state, action: PayloadAction<ToolId>) {
      state.activeTool = action.payload;
      state.statusBanner = null;
    },
    setSecondaryTool(state, action: PayloadAction<ToolId>) {
      state.secondaryTool = action.payload;
      state.statusBanner = null;
    },
    setActiveWheelTarget(state, action: PayloadAction<WheelSlotTarget>) {
      state.activeWheelTarget = action.payload;
    },
    setToolForActiveWheel(state, action: PayloadAction<ToolId>) {
      if (state.activeWheelTarget === 'secondary') {
        state.secondaryTool = action.payload;
      } else {
        state.activeTool = action.payload;
      }
      state.statusBanner = null;
    },
    setStrokeColor(state, action: PayloadAction<string>) {
      state.strokeColor = action.payload;
      if (state.selectedIds.length > 0) {
        const next = cloneSceneSnapshot(state.document.present);
        let changed = false;
        for (const id of state.selectedIds) {
          const obj = next.objectsById[id];
          if (obj && obj.type !== 'group') {
            applyStylePatchRecursive(obj, { stroke: action.payload });
            changed = true;
          }
        }
        if (changed) commitScene(state, next);
      }
    },
    setFillColor(state, action: PayloadAction<string | null>) {
      state.fillColor = action.payload;
      if (state.selectedIds.length > 0) {
        const next = cloneSceneSnapshot(state.document.present);
        let changed = false;
        for (const id of state.selectedIds) {
          const obj = next.objectsById[id];
          if (
            obj &&
            ((obj.type === 'shape' &&
              obj.shapeKind !== 'line' &&
              obj.shapeKind !== 'arrow') ||
              (obj.type === 'stroke' && obj.isClosed) ||
              obj.type === 'combined')
          ) {
            applyStylePatchRecursive(obj, { fill: action.payload });
            changed = true;
          }
        }
        if (changed) commitScene(state, next);
      }
    },
    setStrokeWidth(state, action: PayloadAction<number>) {
      const nextWidth = Math.max(1, Math.min(48, action.payload));
      state.strokeWidth = nextWidth;
      if (state.selectedIds.length > 0) {
        const next = cloneSceneSnapshot(state.document.present);
        let changed = false;
        for (const id of state.selectedIds) {
          const obj = next.objectsById[id];
          if (obj && obj.type !== 'group') {
            applyStylePatchRecursive(obj, { strokeWidth: nextWidth });
            changed = true;
          }
        }
        if (changed) commitScene(state, next);
      }
    },
    setStrokeStyle(state, action: PayloadAction<StrokeStyleKind>) {
      state.strokeStyle = action.payload;
      if (state.selectedIds.length > 0) {
        const next = cloneSceneSnapshot(state.document.present);
        let changed = false;
        for (const id of state.selectedIds) {
          const obj = next.objectsById[id];
          if (obj && obj.type !== 'group') {
            applyStylePatchRecursive(obj, { strokeStyle: action.payload });
            changed = true;
          }
        }
        if (changed) commitScene(state, next);
      }
    },
    setDashLength(state, action: PayloadAction<number>) {
      const val = Math.max(2, Math.min(48, Math.round(action.payload)));
      state.dashLength = val;
      if (state.selectedIds.length > 0) {
        const next = cloneSceneSnapshot(state.document.present);
        let changed = false;
        for (const id of state.selectedIds) {
          const obj = next.objectsById[id];
          if (obj && obj.type !== 'group') {
            applyStylePatchRecursive(obj, { dashLength: val });
            changed = true;
          }
        }
        if (changed) commitScene(state, next);
      }
    },
    setDashGap(state, action: PayloadAction<number>) {
      const val = Math.max(2, Math.min(48, Math.round(action.payload)));
      state.dashGap = val;
      if (state.selectedIds.length > 0) {
        const next = cloneSceneSnapshot(state.document.present);
        let changed = false;
        for (const id of state.selectedIds) {
          const obj = next.objectsById[id];
          if (obj && obj.type !== 'group') {
            applyStylePatchRecursive(obj, { dashGap: val });
            changed = true;
          }
        }
        if (changed) commitScene(state, next);
      }
    },
    setBrushLineCap(state, action: PayloadAction<BrushCapKind>) {
      state.brushLineCap = action.payload;
      if (state.selectedIds.length > 0) {
        const next = cloneSceneSnapshot(state.document.present);
        let changed = false;
        for (const id of state.selectedIds) {
          const obj = next.objectsById[id];
          if (obj && obj.type !== 'group') {
            applyStylePatchRecursive(obj, { lineCap: action.payload });
            changed = true;
          }
        }
        if (changed) commitScene(state, next);
      }
    },
    setBrushIntensity(state, action: PayloadAction<number>) {
      const val = Math.max(0.08, Math.min(1, action.payload));
      state.brushIntensity = val;
      if (state.selectedIds.length > 0) {
        const next = cloneSceneSnapshot(state.document.present);
        let changed = false;
        for (const id of state.selectedIds) {
          const obj = next.objectsById[id];
          if (obj && obj.type !== 'group') {
            obj.transform.opacity = val;
            changed = true;
          }
        }
        if (changed) commitScene(state, next);
      }
    },
    setFeatherBlur(state, action: PayloadAction<number>) {
      const val = Math.max(0, Math.min(28, Math.round(action.payload)));
      state.featherBlur = val;
      if (state.selectedIds.length > 0) {
        const next = cloneSceneSnapshot(state.document.present);
        let changed = false;
        for (const id of state.selectedIds) {
          const obj = next.objectsById[id];
          if (obj && obj.type !== 'group') {
            applyStylePatchRecursive(obj, { featherBlur: val });
            changed = true;
          }
        }
        if (changed) commitScene(state, next);
      }
    },
    setPolygonSides(state, action: PayloadAction<number>) {
      state.polygonSides = Math.max(3, Math.min(10, Math.round(action.payload)));
    },
    setSelectedStickerId(state, action: PayloadAction<string>) {
      state.selectedStickerId = action.payload;
    },
    openTextEditor(state, action: PayloadAction<TextEditorTarget>) {
      state.editingText = action.payload;
    },
    closeTextEditor(state) {
      state.editingText = null;
    },
    commitTextObject(
      state,
      action: PayloadAction<{
        id: string;
        text: string;
        worldPoint: Point;
        existingId?: string | null;
      }>,
    ) {
      const trimmed = action.payload.text.trim();
      state.editingText = null;
      if (!trimmed) return;

      const lines = trimmed.split('\n');
      const fontSize = Math.max(20, Math.min(44, 18 + state.strokeWidth * 2));
      const longest = lines.reduce((m, l) => Math.max(m, l.length), 1);
      const width = Math.max(80, Math.round(longest * fontSize * 0.58 + 20));
      const height = Math.max(36, Math.round(lines.length * fontSize * 1.25 + 12));

      if (action.payload.existingId) {
        const next = cloneSceneSnapshot(state.document.present);
        const existing = next.objectsById[action.payload.existingId];
        if (existing && existing.type === 'text') {
          existing.text = trimmed;
          existing.name = trimmed.slice(0, 20);
          existing.width = width;
          existing.height = height;
          commitScene(state, next);
          state.selectedIds = [existing.id];
          return;
        }
      }

      const textObj: TextObject = {
        id: action.payload.id,
        name: trimmed.slice(0, 20),
        type: 'text',
        parentId: state.enteredGroupId,
        text: trimmed,
        fontSize,
        width,
        height,
        transform: createDefaultTransform(
          action.payload.worldPoint.x,
          action.payload.worldPoint.y,
        ),
        style: {
          stroke: state.strokeColor,
          strokeWidth: state.strokeWidth,
          fill: null,
          brushKind: 'solid',
        },
      };
      const nextScene = insertObjectIntoScene(state.document.present, textObj);
      commitScene(state, nextScene);
      state.selectedIds = [textObj.id];
    },
    deleteObjectsByIds(state, action: PayloadAction<string[]>) {
      if (action.payload.length === 0) return;
      const next = deleteObjectsFromScene(state.document.present, action.payload);
      commitScene(state, next);
      state.selectedIds = state.selectedIds.filter((id) => !action.payload.includes(id));
    },
    applyFillToObject(
      state,
      action: PayloadAction<{ targetId: string; fillColor: string }>,
    ) {
      const next = cloneSceneSnapshot(state.document.present);
      const obj = next.objectsById[action.payload.targetId];
      if (!obj) return;
      applyStylePatchRecursive(obj, { fill: action.payload.fillColor });
      commitScene(state, next);
      state.selectedIds = [obj.id];
      state.statusBanner = null;
    },
    setViewport(state, action: PayloadAction<ViewportState>) {
      state.viewport = {
        zoom: clampZoom(action.payload.zoom),
        panX: action.payload.panX,
        panY: action.payload.panY,
      };
    },
    setSelection(state, action: PayloadAction<string[]>) {
      state.selectedIds = action.payload;
    },
    enterGroup(state, action: PayloadAction<string | null>) {
      if (action.payload === null) {
        state.enteredGroupId = null;
        state.selectedIds = [];
        return;
      }
      const target = state.document.present.objectsById[action.payload];
      if (target && target.type === 'group') {
        state.enteredGroupId = target.id;
        state.selectedIds = [];
      }
    },
    exitOneGroupLevel(state) {
      if (!state.enteredGroupId) return;
      const curr = state.document.present.objectsById[state.enteredGroupId];
      const nextParent = curr?.parentId ?? null;
      state.selectedIds = [state.enteredGroupId];
      state.enteredGroupId = nextParent;
    },
    addObject(
      state,
      action: PayloadAction<{ object: SceneObject; selectAfter?: boolean }>,
    ) {
      const nextScene = insertObjectIntoScene(
        state.document.present,
        action.payload.object,
      );
      commitScene(state, nextScene);
      if (action.payload.selectAfter) {
        state.selectedIds = [action.payload.object.id];
      }
      state.statusBanner = null;
    },
    applyObjectTransforms(state, action: PayloadAction<Record<string, ObjectTransform>>) {
      const entries = Object.entries(action.payload);
      if (entries.length === 0) return;
      const next = cloneSceneSnapshot(state.document.present);
      let changed = false;
      for (const [id, transform] of entries) {
        const obj = next.objectsById[id];
        if (!obj) continue;
        obj.transform = { ...transform };
        changed = true;
      }
      if (changed) {
        commitScene(state, next);
      }
    },
    deleteSelectedObjects(state) {
      if (state.selectedIds.length === 0) return;
      const next = deleteObjectsFromScene(state.document.present, state.selectedIds);
      commitScene(state, next);
      state.selectedIds = [];
    },
    duplicateSelectedObjects(state) {
      if (state.selectedIds.length === 0) return;
      const { nextScene, duplicatedIds } = duplicateObjectsInScene(
        state.document.present,
        state.selectedIds,
      );
      if (duplicatedIds.length === 0) return;
      commitScene(state, nextScene);
      state.selectedIds = duplicatedIds;
    },
    groupSelectedObjects(state) {
      if (state.selectedIds.length < 2) return;
      const { nextScene, groupId } = groupObjectsInScene(
        state.document.present,
        state.selectedIds,
        state.enteredGroupId,
      );
      if (!groupId) return;
      commitScene(state, nextScene);
      state.selectedIds = [groupId];
    },
    ungroupSelectedObjects(state) {
      if (state.selectedIds.length === 0) return;
      const { nextScene, releasedChildIds } = ungroupObjectsInScene(
        state.document.present,
        state.selectedIds,
      );
      if (releasedChildIds.length === 0) return;
      commitScene(state, nextScene);
      state.selectedIds = releasedChildIds;
    },
    combineSelectedObjects(state) {
      if (state.selectedIds.length < 2) return;
      const { nextScene, combinedId } = combineObjectsInScene(
        state.document.present,
        state.selectedIds,
        state.enteredGroupId,
      );
      if (!combinedId) return;
      commitScene(state, nextScene);
      state.selectedIds = [combinedId];
      state.statusBanner = 'Combined selected objects into one layer.';
    },
    bringSelectedToFront(state) {
      if (state.selectedIds.length === 0) return;
      const nextScene = reorderObjectsZInScene(
        state.document.present,
        state.selectedIds,
        'front',
        state.enteredGroupId,
      );
      if (nextScene === state.document.present) return;
      commitScene(state, nextScene);
    },
    pushSelectedToBack(state) {
      if (state.selectedIds.length === 0) return;
      const nextScene = reorderObjectsZInScene(
        state.document.present,
        state.selectedIds,
        'back',
        state.enteredGroupId,
      );
      if (nextScene === state.document.present) return;
      commitScene(state, nextScene);
    },
    reflectSelectedObjects(state, action: PayloadAction<'horizontal' | 'vertical'>) {
      if (state.selectedIds.length === 0) return;
      const nextScene = reflectObjectsInScene(
        state.document.present,
        state.selectedIds,
        action.payload,
      );
      if (nextScene === state.document.present) return;
      commitScene(state, nextScene);
    },
    updateObjectProperties(
      state,
      action: PayloadAction<{ id: string; patch: ObjectPropertyPatch }>,
    ) {
      const next = cloneSceneSnapshot(state.document.present);
      const obj = next.objectsById[action.payload.id];
      if (!obj) return;
      const p = action.payload.patch;

      if (p.name !== undefined) {
        const trimmed = p.name.trim();
        if (trimmed.length > 0) obj.name = trimmed;
      }
      if (p.x !== undefined && Number.isFinite(p.x)) obj.transform.x = p.x;
      if (p.y !== undefined && Number.isFinite(p.y)) obj.transform.y = p.y;
      if (p.scaleX !== undefined && Number.isFinite(p.scaleX) && p.scaleX !== 0) {
        obj.transform.scaleX = Math.max(-10, Math.min(10, p.scaleX));
      }
      if (p.scaleY !== undefined && Number.isFinite(p.scaleY) && p.scaleY !== 0) {
        obj.transform.scaleY = Math.max(-10, Math.min(10, p.scaleY));
      }
      if (p.rotation !== undefined && Number.isFinite(p.rotation)) {
        obj.transform.rotation = p.rotation;
      }
      if (p.opacity !== undefined && Number.isFinite(p.opacity)) {
        obj.transform.opacity = Math.max(0.05, Math.min(1, p.opacity));
      }

      if (
        p.stroke !== undefined ||
        p.fill !== undefined ||
        p.strokeWidth !== undefined ||
        p.strokeStyle !== undefined ||
        p.dashLength !== undefined ||
        p.dashGap !== undefined ||
        p.lineCap !== undefined ||
        p.featherBlur !== undefined
      ) {
        applyStylePatchRecursive(obj, {
          stroke: p.stroke,
          fill: p.fill,
          strokeWidth:
            p.strokeWidth !== undefined
              ? Math.max(1, Math.min(48, p.strokeWidth))
              : undefined,
          strokeStyle: p.strokeStyle,
          dashLength: p.dashLength,
          dashGap: p.dashGap,
          lineCap: p.lineCap,
          featherBlur: p.featherBlur,
        });
      }

      if (obj.type === 'stroke') {
        if (p.brushKind !== undefined) obj.style.brushKind = p.brushKind;
        if (p.isClosed !== undefined) obj.isClosed = p.isClosed;
      }
      if (
        obj.type === 'icon' &&
        p.iconSize !== undefined &&
        Number.isFinite(p.iconSize)
      ) {
        obj.size = Math.max(20, Math.min(260, Math.round(p.iconSize)));
      }
      if (
        obj.type === 'shape' &&
        p.polygonSides !== undefined &&
        Number.isFinite(p.polygonSides)
      ) {
        obj.sides = Math.max(3, Math.min(12, Math.round(p.polygonSides)));
      }
      if (obj.type === 'text') {
        if (p.text !== undefined) obj.text = p.text;
        if (p.fontSize !== undefined && Number.isFinite(p.fontSize)) {
          obj.fontSize = Math.max(10, Math.min(140, Math.round(p.fontSize)));
        }
      }
      if (obj.type === 'sticker') {
        if (p.stickerId !== undefined) obj.stickerId = p.stickerId;
        if (p.stickerLabel !== undefined) obj.label = p.stickerLabel;
        if (p.stickerSize !== undefined && Number.isFinite(p.stickerSize)) {
          obj.size = Math.max(20, Math.min(220, Math.round(p.stickerSize)));
        }
      }

      commitScene(state, next);
    },
    undo(state) {
      if (state.document.past.length === 0) return;
      const previous = state.document.past[state.document.past.length - 1];
      if (!previous) return;
      state.document = {
        past: state.document.past.slice(0, -1),
        present: previous,
        future: [state.document.present, ...state.document.future],
      };
      state.selectedIds = state.selectedIds.filter((id) =>
        Boolean(previous.objectsById[id]),
      );
      if (state.enteredGroupId && !previous.objectsById[state.enteredGroupId]) {
        state.enteredGroupId = null;
      }
    },
    redo(state) {
      if (state.document.future.length === 0) return;
      const next = state.document.future[0];
      if (!next) return;
      state.document = {
        past: [...state.document.past, state.document.present],
        present: next,
        future: state.document.future.slice(1),
      };
      state.selectedIds = state.selectedIds.filter((id) => Boolean(next.objectsById[id]));
      if (state.enteredGroupId && !next.objectsById[state.enteredGroupId]) {
        state.enteredGroupId = null;
      }
    },
    toggleToolsPanel(state) {
      state.toolsOpen = !state.toolsOpen;
    },
    toggleAnimPanel(state) {
      state.animOpen = !state.animOpen;
    },
    setPanelsOpen(
      state,
      action: PayloadAction<{ toolsOpen?: boolean; animOpen?: boolean }>,
    ) {
      if (action.payload.toolsOpen !== undefined) {
        state.toolsOpen = action.payload.toolsOpen;
      }
      if (action.payload.animOpen !== undefined) {
        state.animOpen = action.payload.animOpen;
      }
    },
    setRightPanelTab(state, action: PayloadAction<RightPanelTab>) {
      state.rightPanelTab = action.payload;
      state.animOpen = true;
    },
    applyCutoutErase(
      state,
      action: PayloadAction<{
        targetIds: string[];
        worldPoints: Point[];
        radiusWorld: number;
      }>,
    ) {
      if (
        action.payload.targetIds.length === 0 ||
        action.payload.worldPoints.length === 0
      ) {
        return;
      }
      const next = cloneSceneSnapshot(state.document.present);
      let changed = false;
      for (const id of action.payload.targetIds) {
        const obj = next.objectsById[id];
        if (!obj || obj.type === 'group') continue;
        const wt = getWorldTransform(obj, next.objectsById);
        const localPoints = action.payload.worldPoints.map((pt) =>
          worldPointToLocal(pt, wt),
        );
        const avgScale = Math.max(0.15, (Math.abs(wt.scaleX) + Math.abs(wt.scaleY)) / 2);
        const localRadius = Math.max(3, action.payload.radiusWorld / avgScale);
        obj.eraserPaths = [
          ...(obj.eraserPaths ?? []),
          { points: localPoints, radius: localRadius },
        ];
        changed = true;
      }
      if (changed) {
        commitScene(state, next);
      }
    },
    alignSelectedObjects(state, action: PayloadAction<AlignMode>) {
      if (state.selectedIds.length < 2) return;
      const next = alignObjectsInScene(
        state.document.present,
        state.selectedIds,
        action.payload,
      );
      if (next !== state.document.present) {
        commitScene(state, next);
      }
    },
    toggleTimelineDrawer(state) {
      state.timelineOpen = !state.timelineOpen;
    },
    setTimelineOpen(state, action: PayloadAction<boolean>) {
      state.timelineOpen = action.payload;
    },
    setTimelinePlayheadMs(state, action: PayloadAction<number>) {
      state.timelinePlayheadMs = Math.max(0, action.payload);
    },
    toggleOnionSkin(state) {
      state.onionSkinEnabled = !state.onionSkinEnabled;
    },
    setOnionFrameCount(state, action: PayloadAction<number>) {
      state.onionFrameCount = Math.max(1, Math.min(4, Math.round(action.payload)));
    },
    toggleControlBarCollapsed(state) {
      state.controlBarCollapsed = !state.controlBarCollapsed;
    },
    setControlBarPosition(state, action: PayloadAction<ControlBarPosition>) {
      state.controlBar = action.payload;
    },
    resetControlBarPosition(state) {
      state.controlBar = INITIAL_CONTROL_BAR;
    },
    setStatusBanner(state, action: PayloadAction<string | null>) {
      state.statusBanner = action.payload;
    },
    addAnimationStep(
      state,
      action: PayloadAction<{
        targetId: string;
        effect: AnimationEffectType;
        startMode?: AnimationStartMode;
        durationMs?: number;
        delayMs?: number;
        returnToOrigin?: boolean;
        motionPath?: MotionPath;
      }>,
    ) {
      const target = state.document.present.objectsById[action.payload.targetId];
      if (!target) return;
      const next = cloneSceneSnapshot(state.document.present);
      const step: AnimationStep = {
        id: createObjectId('anim'),
        targetId: target.id,
        effect: action.payload.effect,
        startMode:
          action.payload.startMode ??
          (next.animations.length === 0 ? 'onClick' : 'afterPrevious'),
        durationMs: Math.max(
          100,
          action.payload.durationMs ?? DEFAULT_ANIMATION_DURATION_MS,
        ),
        delayMs: Math.max(0, action.payload.delayMs ?? 0),
        returnToOrigin: action.payload.returnToOrigin ?? false,
        motionPath:
          action.payload.effect === 'movePath'
            ? (action.payload.motionPath ?? buildDefaultMotionPath())
            : undefined,
      };
      next.animations.push(step);
      commitScene(state, next);
      if (step.effect === 'movePath') {
        state.activePathStepId = step.id;
      }
      state.statusBanner = null;
    },
    setActivePathStepId(state, action: PayloadAction<string | null>) {
      state.activePathStepId = action.payload;
    },
    startPathCreation(state, action: PayloadAction<PathCreationMode>) {
      state.activePathStepId = action.payload.stepId;
      state.pathCreationMode = action.payload;
      const step = state.document.present.animations.find(
        (s) => s.id === action.payload.stepId,
      );
      if (step) {
        state.selectedIds = [step.targetId];
      }
    },
    stopPathCreation(state) {
      state.pathCreationMode = null;
    },
    updateAnimationStep(
      state,
      action: PayloadAction<{
        id: string;
        patch: Partial<
          Pick<
            AnimationStep,
            | 'effect'
            | 'startMode'
            | 'durationMs'
            | 'delayMs'
            | 'returnToOrigin'
            | 'motionPath'
          >
        >;
      }>,
    ) {
      const next = cloneSceneSnapshot(state.document.present);
      const step = next.animations.find((s) => s.id === action.payload.id);
      if (!step) return;

      if (action.payload.patch.effect !== undefined) {
        step.effect = action.payload.patch.effect;
        if (step.effect === 'movePath') {
          if (!step.motionPath) {
            step.motionPath = buildDefaultMotionPath();
          }
          state.activePathStepId = step.id;
        }
      }
      if (action.payload.patch.startMode !== undefined) {
        step.startMode = action.payload.patch.startMode;
      }
      if (action.payload.patch.durationMs !== undefined) {
        step.durationMs = Math.max(100, Math.min(20000, action.payload.patch.durationMs));
      }
      if (action.payload.patch.delayMs !== undefined) {
        step.delayMs = Math.max(0, Math.min(20000, action.payload.patch.delayMs));
      }
      if (action.payload.patch.returnToOrigin !== undefined) {
        step.returnToOrigin = action.payload.patch.returnToOrigin;
      }
      if (action.payload.patch.motionPath !== undefined) {
        step.motionPath = action.payload.patch.motionPath;
      }
      state.pathCreationMode = null;
      commitScene(state, next);
    },
    reorderAnimationSteps(
      state,
      action: PayloadAction<{ fromIndex: number; toIndex: number }>,
    ) {
      const { fromIndex, toIndex } = action.payload;
      const len = state.document.present.animations.length;
      if (
        fromIndex === toIndex ||
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= len ||
        toIndex >= len
      ) {
        return;
      }
      const next = cloneSceneSnapshot(state.document.present);
      const [moved] = next.animations.splice(fromIndex, 1);
      if (!moved) return;
      next.animations.splice(toIndex, 0, moved);
      commitScene(state, next);
    },
    removeAnimationStep(state, action: PayloadAction<string>) {
      const exists = state.document.present.animations.some(
        (s) => s.id === action.payload,
      );
      if (!exists) return;
      const next = cloneSceneSnapshot(state.document.present);
      next.animations = next.animations.filter((s) => s.id !== action.payload);
      if (state.activePathStepId === action.payload) {
        state.activePathStepId = null;
      }
      if (state.pathCreationMode?.stepId === action.payload) {
        state.pathCreationMode = null;
      }
      commitScene(state, next);
    },
    loadProjectScene(
      state,
      action: PayloadAction<{ scene: SceneSnapshot; resetHistory?: boolean }>,
    ) {
      const cloned = cloneSceneSnapshot(action.payload.scene);
      if (action.payload.resetHistory) {
        state.document = {
          past: [],
          present: cloned,
          future: [],
        };
      } else {
        commitScene(state, cloned);
      }
      state.selectedIds = [];
      state.enteredGroupId = null;
      state.activePathStepId = null;
      state.pathCreationMode = null;
      state.editingText = null;
      state.statusBanner = null;
    },
    clearCanvasProject(state) {
      commitScene(state, INITIAL_SCENE);
      state.selectedIds = [];
      state.enteredGroupId = null;
      state.activePathStepId = null;
      state.pathCreationMode = null;
      state.editingText = null;
      state.statusBanner = null;
    },
    resetPaintWorkspace() {
      return initialPaintState;
    },
  },
});

export const {
  addAnimationStep,
  addObject,
  alignSelectedObjects,
  applyCutoutErase,
  applyFillToObject,
  applyObjectTransforms,
  bringSelectedToFront,
  clearCanvasProject,
  closeTextEditor,
  combineSelectedObjects,
  commitTextObject,
  deleteObjectsByIds,
  deleteSelectedObjects,
  duplicateSelectedObjects,
  enterGroup,
  exitOneGroupLevel,
  groupSelectedObjects,
  loadProjectScene,
  openTextEditor,
  pushSelectedToBack,
  redo,
  reflectSelectedObjects,
  removeAnimationStep,
  reorderAnimationSteps,
  resetControlBarPosition,
  resetPaintWorkspace,
  setActivePathStepId,
  setActiveTool,
  setActiveWheelTarget,
  setBrushIntensity,
  setBrushLineCap,
  setControlBarPosition,
  setDashGap,
  setDashLength,
  setFeatherBlur,
  setFillColor,
  setOnionFrameCount,
  setPanelsOpen,
  setPolygonSides,
  setRightPanelTab,
  setSecondaryTool,
  setSelectedStickerId,
  setSelection,
  setStatusBanner,
  setStrokeColor,
  setStrokeStyle,
  setStrokeWidth,
  setTimelineOpen,
  setTimelinePlayheadMs,
  setToolForActiveWheel,
  setViewport,
  startPathCreation,
  stopPathCreation,
  toggleAnimPanel,
  toggleControlBarCollapsed,
  toggleOnionSkin,
  toggleTimelineDrawer,
  toggleToolsPanel,
  undo,
  ungroupSelectedObjects,
  updateAnimationStep,
  updateObjectProperties,
} = paintSlice.actions;

export const paintReducer = paintSlice.reducer;

export const selectPaintState = (state: { paint: PaintState }) => state.paint;

export const selectPresentScene = createSelector(
  selectPaintState,
  (paint) => paint.document.present,
);

export const selectCanUndo = createSelector(
  selectPaintState,
  (paint) => paint.document.past.length > 0,
);

export const selectCanRedo = createSelector(
  selectPaintState,
  (paint) => paint.document.future.length > 0,
);

export const selectSelectedObjects = createSelector(
  [selectPresentScene, selectPaintState],
  (scene, paint) =>
    paint.selectedIds
      .map((id) => scene.objectsById[id])
      .filter((obj): obj is SceneObject => Boolean(obj)),
);

export const selectHasSelectedGroup = createSelector(selectSelectedObjects, (items) =>
  items.some((obj) => obj.type === 'group'),
);

export const selectAnimations = createSelector(
  selectPresentScene,
  (scene) => scene.animations,
);

export const selectTimelineSchedule = createSelector(selectAnimations, (animations) =>
  computeTimelineSchedule(animations, 0),
);
