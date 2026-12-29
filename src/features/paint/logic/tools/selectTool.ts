import type {
  BoundingBox,
  ObjectTransform,
  Point,
  SceneObject,
  SceneSnapshot,
  TransformHandleKind,
} from '../paintTypes';
import {
  boxesIntersect,
  getActiveScopeIds,
  getSelectionWorldBounds,
  getWorldBounds,
  getWorldTransform,
  hitTestScene,
} from '../sceneGeometry';
import {
  createIdleSession,
  type ToolHandler,
  type ToolSession,
  type ToolStepResult,
} from './toolTypes';

const IDENTITY_TRANSFORM: ObjectTransform = {
  x: 0,
  y: 0,
  scaleX: 1,
  scaleY: 1,
  rotation: 0,
  opacity: 1,
};

function getParentWorldTransform(
  obj: SceneObject,
  objectsById: Record<string, SceneObject>,
): ObjectTransform {
  if (!obj.parentId) return IDENTITY_TRANSFORM;
  const parent = objectsById[obj.parentId];
  return parent ? getWorldTransform(parent, objectsById) : IDENTITY_TRANSFORM;
}

function worldDeltaToLocalDelta(
  dxWorld: number,
  dyWorld: number,
  parentTransform: ObjectTransform,
): Point {
  const cos = Math.cos(-parentTransform.rotation);
  const sin = Math.sin(-parentTransform.rotation);
  const rx = dxWorld * cos - dyWorld * sin;
  const ry = dxWorld * sin + dyWorld * cos;
  return {
    x: parentTransform.scaleX === 0 ? 0 : rx / parentTransform.scaleX,
    y: parentTransform.scaleY === 0 ? 0 : ry / parentTransform.scaleY,
  };
}

function snapshotTransforms(
  ids: readonly string[],
  scene: SceneSnapshot,
): {
  initialTransforms: Record<string, ObjectTransform>;
  initialParentTransforms: Record<string, ObjectTransform>;
} {
  const initialTransforms: Record<string, ObjectTransform> = {};
  const initialParentTransforms: Record<string, ObjectTransform> = {};
  for (const id of ids) {
    const obj = scene.objectsById[id];
    if (!obj) continue;
    initialTransforms[id] = { ...obj.transform };
    initialParentTransforms[id] = getParentWorldTransform(obj, scene.objectsById);
  }
  return { initialTransforms, initialParentTransforms };
}

function buildMoveOverrides(
  session: ToolSession,
  dxWorld: number,
  dyWorld: number,
): Record<string, ObjectTransform> {
  const overrides: Record<string, ObjectTransform> = {};
  for (const id of session.previewIds) {
    const base = session.initialTransforms[id];
    const parentT = session.initialParentTransforms[id] ?? IDENTITY_TRANSFORM;
    if (!base) continue;
    const localDelta = worldDeltaToLocalDelta(dxWorld, dyWorld, parentT);
    overrides[id] = {
      ...base,
      x: base.x + localDelta.x,
      y: base.y + localDelta.y,
    };
  }
  return overrides;
}

function buildResizeOverrides(
  session: ToolSession,
  currentWorld: Point,
  shiftKey: boolean,
): Record<string, ObjectTransform> {
  const box = session.initialBounds;
  const handle = session.handle;
  if (!box || !handle || handle === 'rotate' || handle === 'moveBar') {
    return {};
  }

  const dx = currentWorld.x - session.startWorld.x;
  const dy = currentWorld.y - session.startWorld.y;

  const left = box.x;
  const right = box.x + box.width;
  const top = box.y;
  const bottom = box.y + box.height;

  const anchorX = handle.includes('w')
    ? right
    : handle.includes('e')
      ? left
      : box.x + box.width / 2;
  const anchorY = handle.includes('n')
    ? bottom
    : handle.includes('s')
      ? top
      : box.y + box.height / 2;

  // Allow dragging a handle past its opposite anchor so scaling crosses 0 and reflects live.
  const minRatio = 0.08;
  let sx = 1;
  let sy = 1;

  if (handle.includes('w')) {
    const newLeft = left + dx;
    const raw = (right - newLeft) / Math.max(1, box.width);
    sx = Math.abs(raw) < minRatio ? (raw >= 0 ? minRatio : -minRatio) : raw;
  } else if (handle.includes('e')) {
    const newRight = right + dx;
    const raw = (newRight - left) / Math.max(1, box.width);
    sx = Math.abs(raw) < minRatio ? (raw >= 0 ? minRatio : -minRatio) : raw;
  }

  if (handle.includes('n')) {
    const newTop = top + dy;
    const raw = (bottom - newTop) / Math.max(1, box.height);
    sy = Math.abs(raw) < minRatio ? (raw >= 0 ? minRatio : -minRatio) : raw;
  } else if (handle.includes('s')) {
    const newBottom = bottom + dy;
    const raw = (newBottom - top) / Math.max(1, box.height);
    sy = Math.abs(raw) < minRatio ? (raw >= 0 ? minRatio : -minRatio) : raw;
  }

  if (shiftKey && handle.length === 2) {
    const mag = Math.max(Math.abs(sx), Math.abs(sy));
    sx = (sx < 0 ? -1 : 1) * mag;
    sy = (sy < 0 ? -1 : 1) * mag;
  }

  const overrides: Record<string, ObjectTransform> = {};
  for (const id of session.previewIds) {
    const base = session.initialTransforms[id];
    const parentT = session.initialParentTransforms[id] ?? IDENTITY_TRANSFORM;
    if (!base) continue;

    // Map object origin through parent space into world, scale around anchor, map back.
    const cosP = Math.cos(parentT.rotation);
    const sinP = Math.sin(parentT.rotation);
    const worldX =
      parentT.x + (base.x * parentT.scaleX * cosP - base.y * parentT.scaleY * sinP);
    const worldY =
      parentT.y + (base.x * parentT.scaleX * sinP + base.y * parentT.scaleY * cosP);

    const scaledWorldX = anchorX + (worldX - anchorX) * sx;
    const scaledWorldY = anchorY + (worldY - anchorY) * sy;

    const localPos = worldDeltaToLocalDelta(
      scaledWorldX - parentT.x,
      scaledWorldY - parentT.y,
      parentT,
    );

    overrides[id] = {
      ...base,
      x: localPos.x,
      y: localPos.y,
      scaleX: base.scaleX * sx,
      scaleY: base.scaleY * sy,
    };
  }
  return overrides;
}

function buildCenterScaleOverrides(
  session: ToolSession,
  currentWorld: Point,
): Record<string, ObjectTransform> {
  const box = session.initialBounds;
  if (!box) return {};
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  const startDist = Math.max(
    12,
    Math.hypot(session.startWorld.x - cx, session.startWorld.y - cy),
  );
  const currDist = Math.max(6, Math.hypot(currentWorld.x - cx, currentWorld.y - cy));
  const factor = Math.max(0.2, Math.min(5, currDist / startDist));

  const overrides: Record<string, ObjectTransform> = {};
  for (const id of session.previewIds) {
    const base = session.initialTransforms[id];
    const parentT = session.initialParentTransforms[id] ?? IDENTITY_TRANSFORM;
    if (!base) continue;

    const cosP = Math.cos(parentT.rotation);
    const sinP = Math.sin(parentT.rotation);
    const worldX =
      parentT.x + (base.x * parentT.scaleX * cosP - base.y * parentT.scaleY * sinP);
    const worldY =
      parentT.y + (base.x * parentT.scaleX * sinP + base.y * parentT.scaleY * cosP);

    const scaledWorldX = cx + (worldX - cx) * factor;
    const scaledWorldY = cy + (worldY - cy) * factor;
    const localPos = worldDeltaToLocalDelta(
      scaledWorldX - parentT.x,
      scaledWorldY - parentT.y,
      parentT,
    );

    overrides[id] = {
      ...base,
      x: localPos.x,
      y: localPos.y,
      scaleX: base.scaleX * factor,
      scaleY: base.scaleY * factor,
    };
  }
  return overrides;
}

function buildRotateOverrides(
  session: ToolSession,
  currentWorld: Point,
  shiftKey: boolean,
): Record<string, ObjectTransform> {
  const box = session.initialBounds;
  if (!box) return {};

  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;

  const startAngle = Math.atan2(session.startWorld.y - cy, session.startWorld.x - cx);
  const currAngle = Math.atan2(currentWorld.y - cy, currentWorld.x - cx);
  let deltaAngle = currAngle - startAngle;

  if (shiftKey) {
    const step = Math.PI / 12; // 15 deg snap
    deltaAngle = Math.round(deltaAngle / step) * step;
  }

  const cosD = Math.cos(deltaAngle);
  const sinD = Math.sin(deltaAngle);

  const overrides: Record<string, ObjectTransform> = {};
  for (const id of session.previewIds) {
    const base = session.initialTransforms[id];
    const parentT = session.initialParentTransforms[id] ?? IDENTITY_TRANSFORM;
    if (!base) continue;

    const cosP = Math.cos(parentT.rotation);
    const sinP = Math.sin(parentT.rotation);
    const worldX =
      parentT.x + (base.x * parentT.scaleX * cosP - base.y * parentT.scaleY * sinP);
    const worldY =
      parentT.y + (base.x * parentT.scaleX * sinP + base.y * parentT.scaleY * cosP);

    const rx = worldX - cx;
    const ry = worldY - cy;
    const rotatedWorldX = cx + rx * cosD - ry * sinD;
    const rotatedWorldY = cy + rx * sinD + ry * cosD;

    const localPos = worldDeltaToLocalDelta(
      rotatedWorldX - parentT.x,
      rotatedWorldY - parentT.y,
      parentT,
    );

    overrides[id] = {
      ...base,
      x: localPos.x,
      y: localPos.y,
      rotation: base.rotation + deltaAngle,
    };
  }
  return overrides;
}

function makeMarqueeRect(a: Point, b: Point): BoundingBox {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    width: Math.abs(b.x - a.x),
    height: Math.abs(b.y - a.y),
  };
}

export const selectToolHandler: ToolHandler = {
  onDown(_session, meta, ctx): ToolStepResult {
    // 1. Check transform handle on existing selection first.
    if (meta.hitHandle && ctx.selectedIds.length > 0) {
      const initialBounds = getSelectionWorldBounds(
        ctx.selectedIds,
        ctx.scene.objectsById,
      );
      const { initialTransforms, initialParentTransforms } = snapshotTransforms(
        ctx.selectedIds,
        ctx.scene,
      );
      const mode =
        meta.hitHandle === 'rotate'
          ? 'rotate'
          : meta.hitHandle === 'moveBar'
            ? 'move'
            : 'resize';
      return {
        session: {
          ...createIdleSession('select'),
          active: true,
          mode,
          startWorld: meta.worldPoint,
          lastWorld: meta.worldPoint,
          startScreen: meta.screenPoint,
          lastScreen: meta.screenPoint,
          handle: meta.hitHandle,
          initialBounds,
          initialTransforms,
          initialParentTransforms,
          previewIds: [...ctx.selectedIds],
          draft: { kind: 'transformPreview', overrides: initialTransforms },
        },
        commit: { kind: 'none' },
      };
    }

    // 2. Hit-test object inside current scope (root or entered group).
    const hitId = hitTestScene(
      ctx.scene,
      meta.worldPoint,
      ctx.enteredGroupId,
      8 / Math.max(0.25, ctx.viewport.zoom),
    );

    if (hitId) {
      let nextSelected: string[];
      if (meta.shiftKey) {
        nextSelected = ctx.selectedIds.includes(hitId)
          ? ctx.selectedIds.filter((id) => id !== hitId)
          : [...ctx.selectedIds, hitId];
      } else if (ctx.selectedIds.includes(hitId)) {
        nextSelected = [...ctx.selectedIds];
      } else {
        nextSelected = [hitId];
      }

      const initialBounds = getSelectionWorldBounds(nextSelected, ctx.scene.objectsById);
      const { initialTransforms, initialParentTransforms } = snapshotTransforms(
        nextSelected,
        ctx.scene,
      );

      const mode =
        ctx.activeTool === 'rotate'
          ? 'rotate'
          : ctx.activeTool === 'resize'
            ? 'centerResize'
            : 'move';

      return {
        session: {
          ...createIdleSession(ctx.activeTool),
          active: true,
          mode,
          startWorld: meta.worldPoint,
          lastWorld: meta.worldPoint,
          startScreen: meta.screenPoint,
          lastScreen: meta.screenPoint,
          initialBounds,
          initialTransforms,
          initialParentTransforms,
          previewIds: nextSelected,
          draft: { kind: 'none' },
        },
        commit: { kind: 'select', ids: nextSelected },
      };
    }

    // 3. Empty space: start marquee selection (and clear selection if not Shift).
    return {
      session: {
        ...createIdleSession(ctx.activeTool),
        active: true,
        mode: 'marquee',
        startWorld: meta.worldPoint,
        lastWorld: meta.worldPoint,
        startScreen: meta.screenPoint,
        lastScreen: meta.screenPoint,
        draft: {
          kind: 'marquee',
          rect: makeMarqueeRect(meta.worldPoint, meta.worldPoint),
        },
      },
      commit: meta.shiftKey ? { kind: 'none' } : { kind: 'select', ids: [] },
    };
  },

  onMove(session, meta): ToolStepResult {
    if (!session.active) return { session, commit: { kind: 'none' } };

    if (session.mode === 'move') {
      const dx = meta.worldPoint.x - session.startWorld.x;
      const dy = meta.worldPoint.y - session.startWorld.y;
      if (Math.hypot(dx, dy) < 1.5 && session.draft.kind === 'none') {
        return {
          session: { ...session, lastWorld: meta.worldPoint },
          commit: { kind: 'none' },
        };
      }
      const overrides = buildMoveOverrides(session, dx, dy);
      return {
        session: {
          ...session,
          lastWorld: meta.worldPoint,
          lastScreen: meta.screenPoint,
          draft: { kind: 'transformPreview', overrides },
        },
        commit: { kind: 'none' },
      };
    }

    if (session.mode === 'resize') {
      const overrides = buildResizeOverrides(session, meta.worldPoint, meta.shiftKey);
      return {
        session: {
          ...session,
          lastWorld: meta.worldPoint,
          lastScreen: meta.screenPoint,
          draft: { kind: 'transformPreview', overrides },
        },
        commit: { kind: 'none' },
      };
    }

    if (session.mode === 'centerResize') {
      const overrides = buildCenterScaleOverrides(session, meta.worldPoint);
      return {
        session: {
          ...session,
          lastWorld: meta.worldPoint,
          lastScreen: meta.screenPoint,
          draft: { kind: 'transformPreview', overrides },
        },
        commit: { kind: 'none' },
      };
    }

    if (session.mode === 'rotate') {
      const overrides = buildRotateOverrides(session, meta.worldPoint, meta.shiftKey);
      return {
        session: {
          ...session,
          lastWorld: meta.worldPoint,
          lastScreen: meta.screenPoint,
          draft: { kind: 'transformPreview', overrides },
        },
        commit: { kind: 'none' },
      };
    }

    if (session.mode === 'marquee') {
      return {
        session: {
          ...session,
          lastWorld: meta.worldPoint,
          lastScreen: meta.screenPoint,
          draft: {
            kind: 'marquee',
            rect: makeMarqueeRect(session.startWorld, meta.worldPoint),
          },
        },
        commit: { kind: 'none' },
      };
    }

    return { session, commit: { kind: 'none' } };
  },

  onUp(session, meta, ctx): ToolStepResult {
    if (!session.active) {
      return { session: createIdleSession('select'), commit: { kind: 'none' } };
    }

    if (
      (session.mode === 'move' ||
        session.mode === 'resize' ||
        session.mode === 'centerResize' ||
        session.mode === 'rotate') &&
      session.draft.kind === 'transformPreview'
    ) {
      const transforms = session.draft.overrides;
      return {
        session: createIdleSession(ctx.activeTool),
        commit: { kind: 'applyTransforms', transformsById: transforms },
      };
    }

    if (session.mode === 'marquee') {
      const rect = makeMarqueeRect(session.startWorld, meta.worldPoint);
      if (rect.width >= 6 || rect.height >= 6) {
        const scopeIds = getActiveScopeIds(ctx.scene, ctx.enteredGroupId);
        const hits: string[] = [];
        for (const id of scopeIds) {
          const obj = ctx.scene.objectsById[id];
          if (!obj) continue;
          const worldBounds = getWorldBounds(obj, ctx.scene.objectsById);
          if (boxesIntersect(rect, worldBounds)) {
            hits.push(id);
          }
        }
        const merged = meta.shiftKey
          ? Array.from(new Set([...ctx.selectedIds, ...hits]))
          : hits;
        return {
          session: createIdleSession('select'),
          commit: { kind: 'select', ids: merged },
        };
      }
    }

    return {
      session: createIdleSession('select'),
      commit: { kind: 'none' },
    };
  },
};

export function findDoubleClickedGroup(
  scene: SceneSnapshot,
  worldPoint: Point,
  enteredGroupId: string | null,
  zoom: number,
): string | null {
  const hitId = hitTestScene(scene, worldPoint, enteredGroupId, 8 / Math.max(0.25, zoom));
  if (!hitId) return null;
  const obj = scene.objectsById[hitId];
  return obj && obj.type === 'group' ? obj.id : null;
}

export function findDoubleClickedText(
  scene: SceneSnapshot,
  worldPoint: Point,
  enteredGroupId: string | null,
  zoom: number,
): string | null {
  const hitId = hitTestScene(scene, worldPoint, enteredGroupId, 8 / Math.max(0.25, zoom));
  if (!hitId) return null;
  const obj = scene.objectsById[hitId];
  return obj && obj.type === 'text' ? obj.id : null;
}

export function isSelectHandle(handle: TransformHandleKind | null): boolean {
  return handle !== null;
}
