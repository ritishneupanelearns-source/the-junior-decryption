import type {
  AnimationEffectType,
  AnimationStartMode,
  AnimationStep,
  MotionPath,
  PathNode,
  Point,
  SceneObject,
  SceneSnapshot,
} from './paintTypes';

export const PAINT_PROJECT_SCHEMA_VERSION = 1;
export const PAINT_PROJECT_APP_ID = 'the-junior-decrypter-paint';

export interface SerializedPaintProject {
  app: typeof PAINT_PROJECT_APP_ID;
  schemaVersion: number;
  savedAt: string;
  scene: SceneSnapshot;
}

export type ProjectParseResult =
  { ok: true; project: SerializedPaintProject } | { ok: false; error: string };

const VALID_EFFECTS = new Set<AnimationEffectType>([
  'fadeIn',
  'fadeOut',
  'grow',
  'shrink',
  'movePath',
  'reflect',
  'pulse',
  'heartbeat',
  'glow',
  'bounce',
  'squashStretch',
]);
const VALID_STARTS = new Set<AnimationStartMode>([
  'onClick',
  'withPrevious',
  'afterPrevious',
]);
const VALID_OBJECT_TYPES = new Set<SceneObject['type']>([
  'stroke',
  'shape',
  'text',
  'sticker',
  'image',
  'icon',
  'fill-region',
  'group',
  'combined',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidPoint(value: unknown): value is Point {
  return (
    isRecord(value) &&
    typeof value.x === 'number' &&
    Number.isFinite(value.x) &&
    typeof value.y === 'number' &&
    Number.isFinite(value.y)
  );
}

function isValidPathNode(value: unknown): value is PathNode {
  if (!isRecord(value) || !isValidPoint(value.anchor)) return false;
  if (
    value.inHandle !== null &&
    value.inHandle !== undefined &&
    !isValidPoint(value.inHandle)
  ) {
    return false;
  }
  if (
    value.outHandle !== null &&
    value.outHandle !== undefined &&
    !isValidPoint(value.outHandle)
  ) {
    return false;
  }
  return true;
}

function isValidMotionPath(value: unknown): value is MotionPath {
  if (!isRecord(value)) return false;
  if (value.kind !== 'preset' && value.kind !== 'bezier' && value.kind !== 'freehand') {
    return false;
  }
  if (typeof value.closed !== 'boolean') return false;
  if (!Array.isArray(value.nodes) || !value.nodes.every(isValidPathNode)) return false;
  return true;
}

function isValidSceneObject(value: unknown): value is SceneObject {
  if (!isRecord(value)) return false;
  if (typeof value.id !== 'string' || value.id.length === 0) return false;
  if (typeof value.name !== 'string') return false;
  if (
    typeof value.type !== 'string' ||
    !VALID_OBJECT_TYPES.has(value.type as SceneObject['type'])
  ) {
    return false;
  }
  if (!isRecord(value.transform) || !isRecord(value.style)) return false;
  const t = value.transform;
  if (
    typeof t.x !== 'number' ||
    typeof t.y !== 'number' ||
    typeof t.scaleX !== 'number' ||
    typeof t.scaleY !== 'number' ||
    typeof t.rotation !== 'number' ||
    typeof t.opacity !== 'number'
  ) {
    return false;
  }
  if (value.type === 'stroke') {
    if (!Array.isArray(value.points) || !value.points.every(isValidPoint)) return false;
  }
  if (value.type === 'image' || value.type === 'fill-region') {
    if (typeof value.dataUrl !== 'string' || value.dataUrl.length === 0) return false;
  }
  if (value.type === 'icon') {
    if (typeof value.iconName !== 'string' || typeof value.svgMarkup !== 'string') {
      return false;
    }
  }
  if (value.type === 'group') {
    if (
      !Array.isArray(value.childIds) ||
      !value.childIds.every((id) => typeof id === 'string')
    ) {
      return false;
    }
  }
  if (value.type === 'combined') {
    if (!Array.isArray(value.parts) || !value.parts.every(isValidSceneObject)) {
      return false;
    }
  }
  return true;
}

function isValidAnimationStep(value: unknown): value is AnimationStep {
  if (!isRecord(value)) return false;
  if (typeof value.id !== 'string' || typeof value.targetId !== 'string') return false;
  if (
    typeof value.effect !== 'string' ||
    !VALID_EFFECTS.has(value.effect as AnimationEffectType)
  ) {
    return false;
  }
  if (
    typeof value.startMode !== 'string' ||
    !VALID_STARTS.has(value.startMode as AnimationStartMode)
  ) {
    return false;
  }
  if (
    typeof value.durationMs !== 'number' ||
    !Number.isFinite(value.durationMs) ||
    typeof value.delayMs !== 'number' ||
    !Number.isFinite(value.delayMs)
  ) {
    return false;
  }
  if (value.motionPath !== undefined && !isValidMotionPath(value.motionPath)) {
    return false;
  }
  return true;
}

export function serializePaintProject(scene: SceneSnapshot): string {
  const payload: SerializedPaintProject = {
    app: PAINT_PROJECT_APP_ID,
    schemaVersion: PAINT_PROJECT_SCHEMA_VERSION,
    savedAt: new Date().toISOString(),
    scene,
  };
  return JSON.stringify(payload, null, 2);
}

export function parsePaintProject(rawText: string): ProjectParseResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'This file is not valid JSON.' };
  }

  if (!isRecord(parsed)) {
    return { ok: false, error: 'Project file format is invalid.' };
  }
  if (parsed.app !== PAINT_PROJECT_APP_ID) {
    return {
      ok: false,
      error: 'This file was not created by Simple Paint Panel (.paintanim.json).',
    };
  }
  if (parsed.schemaVersion !== PAINT_PROJECT_SCHEMA_VERSION) {
    return {
      ok: false,
      error: `Unsupported project file version: ${String(parsed.schemaVersion)}.`,
    };
  }
  if (!isRecord(parsed.scene)) {
    return { ok: false, error: 'Project file is missing the drawing scene.' };
  }

  const rawScene = parsed.scene;
  if (
    !isRecord(rawScene.objectsById) ||
    !Array.isArray(rawScene.rootIds) ||
    !Array.isArray(rawScene.animations)
  ) {
    return { ok: false, error: 'Project scene structure is corrupted or incomplete.' };
  }

  const objectsById: Record<string, SceneObject> = {};
  for (const [id, rawObj] of Object.entries(rawScene.objectsById)) {
    if (!isValidSceneObject(rawObj) || rawObj.id !== id) {
      return { ok: false, error: `Corrupted object entry "${id}" in project file.` };
    }
    objectsById[id] = rawObj;
  }

  for (const rootId of rawScene.rootIds) {
    if (typeof rootId !== 'string' || !objectsById[rootId]) {
      return { ok: false, error: 'Project file references missing canvas objects.' };
    }
  }

  const animations: AnimationStep[] = [];
  for (const rawStep of rawScene.animations) {
    if (!isValidAnimationStep(rawStep)) {
      return { ok: false, error: 'Project file contains an invalid animation step.' };
    }
    animations.push(rawStep);
  }

  return {
    ok: true,
    project: {
      app: PAINT_PROJECT_APP_ID,
      schemaVersion: PAINT_PROJECT_SCHEMA_VERSION,
      savedAt:
        typeof parsed.savedAt === 'string' ? parsed.savedAt : new Date().toISOString(),
      scene: {
        objectsById,
        rootIds: [...rawScene.rootIds],
        animations,
      },
    },
  };
}
