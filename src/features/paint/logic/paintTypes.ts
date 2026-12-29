export type ToolId =
  | 'select'
  | 'lasso'
  | 'move'
  | 'resize'
  | 'rotate'
  | 'hand'
  | 'brush'
  | 'pencil'
  | 'pen'
  | 'eraser'
  | 'precision-eraser'
  | 'fill'
  | 'eyedropper'
  | 'line'
  | 'arrow'
  | 'rect'
  | 'circle'
  | 'star'
  | 'polygon'
  | 'speech-bubble'
  | 'thought-bubble'
  | 'burst'
  | 'text'
  | 'sticker'
  | 'icon-stamp'
  | 'image'
  | 'rainbow-brush'
  | 'glow-brush'
  | 'dotted-brush';

export type ToolCategory = 'draw' | 'shapes' | 'edit' | 'extras';

export type BrushKind = 'solid' | 'pencil' | 'rainbow' | 'glow' | 'dotted';

export type StrokeStyleKind = 'solid' | 'dashed' | 'dotted';

export type BrushCapKind = 'round' | 'butt' | 'oval';

export type ShapeKind =
  | 'line'
  | 'arrow'
  | 'rect'
  | 'circle'
  | 'star'
  | 'polygon'
  | 'speech-bubble'
  | 'thought-bubble'
  | 'burst';

export interface EraserCutoutPath {
  points: Point[];
  radius: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ObjectTransform {
  x: number;
  y: number;
  scaleX: number;
  scaleY: number;
  rotation: number; // radians around local origin (center of local bounds)
  opacity: number; // 0..1
}

export interface ObjectStyle {
  stroke: string;
  strokeWidth: number;
  fill: string | null;
  brushKind: BrushKind;
  strokeStyle?: StrokeStyleKind;
  dashLength?: number;
  dashGap?: number;
  lineCap?: BrushCapKind;
  featherBlur?: number;
}

interface BaseSceneObject {
  id: string;
  name: string;
  parentId: string | null;
  transform: ObjectTransform;
  style: ObjectStyle;
  /** Local-space precision eraser cutouts subtracted cleanly during vector rendering. */
  eraserPaths?: EraserCutoutPath[];
}

export interface StrokeObject extends BaseSceneObject {
  type: 'stroke';
  /** Points in local object coordinates centered around (0, 0). */
  points: Point[];
  isClosed: boolean;
  /** Optional Bezier curve anchors created with the Pen Curve tool. */
  pathNodes?: PathNode[];
}

export interface ShapeObject extends BaseSceneObject {
  type: 'shape';
  shapeKind: ShapeKind;
  /** Local unscaled width and height centered around (0, 0). */
  width: number;
  height: number;
  /** Used for line/arrow endpoints in local coordinates centered around (0, 0). */
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
  sides?: number;
}

export interface TextObject extends BaseSceneObject {
  type: 'text';
  text: string;
  fontSize: number;
  width: number;
  height: number;
}

export interface StickerObject extends BaseSceneObject {
  type: 'sticker';
  stickerId: string;
  label: string;
  size: number;
}

export interface ImageObject extends BaseSceneObject {
  type: 'image';
  assetId: string;
  dataUrl: string;
  width: number;
  height: number;
}

/** Vector icon stamped from the searchable Lucide icon gallery. */
export interface IconObject extends BaseSceneObject {
  type: 'icon';
  iconName: string;
  svgMarkup: string;
  size: number;
}

/** Enclosed flood-fill region converted to a standalone movable/animatable layer. */
export interface FillRegionObject extends BaseSceneObject {
  type: 'fill-region';
  dataUrl: string;
  width: number;
  height: number;
  color: string;
}

export interface GroupObject extends BaseSceneObject {
  type: 'group';
  childIds: string[];
}

/** Merged multi-part shape/stroke stored as a single vector layer. */
export interface CombinedObject extends BaseSceneObject {
  type: 'combined';
  parts: SceneObject[];
}

export type SceneObject =
  | StrokeObject
  | ShapeObject
  | TextObject
  | StickerObject
  | ImageObject
  | IconObject
  | FillRegionObject
  | GroupObject
  | CombinedObject;

export type AnimationEffectType =
  | 'fadeIn'
  | 'fadeOut'
  | 'grow'
  | 'shrink'
  | 'movePath'
  | 'reflect'
  | 'pulse'
  | 'heartbeat'
  | 'glow'
  | 'bounce'
  | 'squashStretch';

export type AnimationStartMode = 'onClick' | 'withPrevious' | 'afterPrevious';

export interface PathNode {
  anchor: Point;
  inHandle: Point | null;
  outHandle: Point | null;
}

export interface MotionPath {
  kind: 'preset' | 'bezier' | 'freehand';
  presetName?: 'line' | 'arc' | 'loop' | 'zigzag';
  nodes: PathNode[];
  closed: boolean;
}

export interface AnimationStep {
  id: string;
  targetId: string;
  effect: AnimationEffectType;
  startMode: AnimationStartMode;
  durationMs: number;
  delayMs: number;
  /** When true, animation smoothly returns back to its starting state by the end. */
  returnToOrigin?: boolean;
  motionPath?: MotionPath;
}

export interface SceneSnapshot {
  objectsById: Record<string, SceneObject>;
  rootIds: string[];
  animations: AnimationStep[];
}

export interface ViewportState {
  zoom: number;
  panX: number;
  panY: number;
}

export interface ArtboardSpec {
  width: number;
  height: number;
  background: string;
}

export type ControlBarOrientation = 'horizontal' | 'vertical';

export interface ControlBarPosition {
  x: number;
  y: number;
  orientation: ControlBarOrientation;
  hasCustomPosition: boolean;
}

export type TransformHandleKind =
  'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'rotate' | 'moveBar';

export interface ObjectRenderOverride {
  transform: ObjectTransform;
  glowStrength?: number;
}

export type RightPanelTab = 'controls' | 'layers' | 'animations';

export type WheelSlotTarget = 'primary' | 'secondary';
