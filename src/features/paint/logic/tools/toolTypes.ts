import type {
  BoundingBox,
  BrushCapKind,
  BrushKind,
  ObjectTransform,
  Point,
  SceneObject,
  SceneSnapshot,
  StrokeStyleKind,
  ToolId,
  TransformHandleKind,
  ViewportState,
} from '../paintTypes';

export interface ToolStyleOptions {
  strokeColor: string;
  fillColor: string | null;
  strokeWidth: number;
  brushKind: BrushKind;
  strokeStyle: StrokeStyleKind;
  dashLength: number;
  dashGap: number;
  lineCap: BrushCapKind;
  brushIntensity: number;
  featherBlur: number;
  polygonSides: number;
  stickerId: string;
  stickerLabel: string;
  stickerSize: number;
}

export interface ToolContext {
  scene: SceneSnapshot;
  selectedIds: readonly string[];
  enteredGroupId: string | null;
  activeTool: ToolId;
  style: ToolStyleOptions;
  viewport: ViewportState;
}

export interface PointerMeta {
  worldPoint: Point;
  screenPoint: Point;
  shiftKey: boolean;
  hitHandle: TransformHandleKind | null;
  sampledCanvasColor?: string | null;
}

export type ToolDraft =
  | { kind: 'none' }
  | { kind: 'marquee'; rect: BoundingBox }
  | { kind: 'lasso'; points: Point[] }
  | { kind: 'eraseHighlight'; targetIds: string[] }
  | { kind: 'eraserPreview'; points: Point[]; radius: number }
  | { kind: 'previewObject'; object: SceneObject }
  | { kind: 'transformPreview'; overrides: Record<string, ObjectTransform> };

export type ToolCommit =
  | { kind: 'none' }
  | { kind: 'addObject'; object: SceneObject; selectId?: string }
  | { kind: 'select'; ids: string[]; enteredGroupId?: string | null }
  | { kind: 'applyTransforms'; transformsById: Record<string, ObjectTransform> }
  | { kind: 'deleteIds'; ids: string[] }
  | {
      kind: 'applyCutouts';
      targetIds: string[];
      worldPoints: Point[];
      radiusWorld: number;
    }
  | { kind: 'applyFill'; targetId: string; fillColor: string; notice?: string }
  | { kind: 'floodFillRegion'; worldPoint: Point; fillColor: string }
  | { kind: 'pickColor'; color: string }
  | { kind: 'openTextEditor'; worldPoint: Point; objectId?: string }
  | { kind: 'notice'; message: string }
  | { kind: 'pan'; viewport: ViewportState };

export interface ToolSession {
  active: boolean;
  toolId: ToolId;
  mode: string;
  startWorld: Point;
  lastWorld: Point;
  startScreen: Point;
  lastScreen: Point;
  points: Point[];
  handle: TransformHandleKind | null;
  initialBounds: BoundingBox | null;
  initialTransforms: Record<string, ObjectTransform>;
  initialParentTransforms: Record<string, ObjectTransform>;
  previewIds: string[];
  draft: ToolDraft;
}

export interface ToolStepResult {
  session: ToolSession;
  commit: ToolCommit;
}

export interface ToolHandler {
  onDown(session: ToolSession, meta: PointerMeta, ctx: ToolContext): ToolStepResult;
  onMove(session: ToolSession, meta: PointerMeta, ctx: ToolContext): ToolStepResult;
  onUp(session: ToolSession, meta: PointerMeta, ctx: ToolContext): ToolStepResult;
}

export function createIdleSession(toolId: ToolId = 'select'): ToolSession {
  return {
    active: false,
    toolId,
    mode: 'idle',
    startWorld: { x: 0, y: 0 },
    lastWorld: { x: 0, y: 0 },
    startScreen: { x: 0, y: 0 },
    lastScreen: { x: 0, y: 0 },
    points: [],
    handle: null,
    initialBounds: null,
    initialTransforms: {},
    initialParentTransforms: {},
    previewIds: [],
    draft: { kind: 'none' },
  };
}
