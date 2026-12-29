import type {
  BoundingBox,
  ObjectTransform,
  SceneSnapshot,
  TransformHandleKind,
} from '../logic/paintTypes';
import {
  getSelectionWorldBounds,
  getTransformHandlePositions,
  getWorldBounds,
} from '../logic/sceneGeometry';
import { worldToScreen } from '../logic/viewport';
import type { ToolDraft } from '../logic/tools/toolTypes';
import styles from './VectorCanvas.module.css';

interface SelectionOverlayProps {
  scene: SceneSnapshot;
  selectedIds: readonly string[];
  enteredGroupId: string | null;
  viewport: { zoom: number; panX: number; panY: number };
  draft: ToolDraft;
  interactiveHandles: boolean;
  onHandlePointerDown: (
    handle: TransformHandleKind,
    event: React.PointerEvent<Element>,
  ) => void;
}

const HANDLE_LIST: readonly {
  kind: TransformHandleKind;
  cursor: string;
  label: string;
}[] = [
  { kind: 'nw', cursor: 'nwse-resize', label: 'Resize top left' },
  { kind: 'n', cursor: 'ns-resize', label: 'Resize top' },
  { kind: 'ne', cursor: 'nesw-resize', label: 'Resize top right' },
  { kind: 'e', cursor: 'ew-resize', label: 'Resize right' },
  { kind: 'se', cursor: 'nwse-resize', label: 'Resize bottom right' },
  { kind: 's', cursor: 'ns-resize', label: 'Resize bottom' },
  { kind: 'sw', cursor: 'nesw-resize', label: 'Resize bottom left' },
  { kind: 'w', cursor: 'ew-resize', label: 'Resize left' },
];

function sceneWithDraftOverrides(
  scene: SceneSnapshot,
  overrides: Record<string, ObjectTransform>,
): SceneSnapshot {
  const nextObjects = { ...scene.objectsById };
  for (const [id, transform] of Object.entries(overrides)) {
    const existing = nextObjects[id];
    if (existing) {
      nextObjects[id] = { ...existing, transform };
    }
  }
  return { ...scene, objectsById: nextObjects };
}

function toScreenBox(
  box: BoundingBox,
  viewport: { zoom: number; panX: number; panY: number },
): BoundingBox {
  const topLeft = worldToScreen({ x: box.x, y: box.y }, viewport);
  const bottomRight = worldToScreen(
    { x: box.x + box.width, y: box.y + box.height },
    viewport,
  );
  return {
    x: topLeft.x,
    y: topLeft.y,
    width: Math.max(4, bottomRight.x - topLeft.x),
    height: Math.max(4, bottomRight.y - topLeft.y),
  };
}

export function SelectionOverlay({
  scene,
  selectedIds,
  enteredGroupId,
  viewport,
  draft,
  interactiveHandles,
  onHandlePointerDown,
}: SelectionOverlayProps) {
  const effectiveScene =
    draft.kind === 'transformPreview'
      ? sceneWithDraftOverrides(scene, draft.overrides)
      : scene;

  const enteredGroup = enteredGroupId
    ? effectiveScene.objectsById[enteredGroupId]
    : undefined;
  const enteredBounds = enteredGroup
    ? toScreenBox(getWorldBounds(enteredGroup, effectiveScene.objectsById), viewport)
    : null;

  const selectionWorld = getSelectionWorldBounds(selectedIds, effectiveScene.objectsById);
  const selectionScreen = selectionWorld ? toScreenBox(selectionWorld, viewport) : null;
  const handles = selectionScreen
    ? getTransformHandlePositions(selectionScreen, 26)
    : null;

  if (!enteredBounds && !selectionScreen) {
    return null;
  }

  return (
    <svg className={styles.overlaySvg} aria-hidden="false">
      {enteredBounds ? (
        <rect
          x={enteredBounds.x - 6}
          y={enteredBounds.y - 6}
          width={enteredBounds.width + 12}
          height={enteredBounds.height + 12}
          rx={10}
          fill="none"
          stroke="#f59e0b"
          strokeWidth={2}
          strokeDasharray="7 5"
          pointerEvents="none"
        />
      ) : null}

      {selectionScreen && handles ? (
        <g>
          <rect
            x={selectionScreen.x}
            y={selectionScreen.y}
            width={selectionScreen.width}
            height={selectionScreen.height}
            rx={4}
            fill="none"
            stroke="#6b35c4"
            strokeWidth={2}
            pointerEvents="none"
          />

          {interactiveHandles ? (
            <>
              <line
                x1={handles.n.x}
                y1={handles.n.y}
                x2={handles.rotate.x}
                y2={handles.rotate.y}
                stroke="#6b35c4"
                strokeWidth={2}
                pointerEvents="none"
              />

              {/* Dedicated Top Drag Handle Bar (always accessible when selected) */}
              <g
                transform={`translate(${handles.moveBar.x}, ${handles.moveBar.y})`}
                style={{ cursor: 'grab', pointerEvents: 'all' }}
                onPointerDown={(e) => onHandlePointerDown('moveBar', e)}
                role="button"
                aria-label="Drag handle bar to move selection"
              >
                <rect x={-26} y={-11} width={52} height={22} rx={9} fill="transparent" />
                <rect
                  x={-20}
                  y={-6}
                  width={40}
                  height={12}
                  rx={6}
                  fill="#6b35c4"
                  stroke="#ffffff"
                  strokeWidth={2}
                />
                <circle cx={-8} cy={0} r={1.6} fill="#ffffff" />
                <circle cx={0} cy={0} r={1.6} fill="#ffffff" />
                <circle cx={8} cy={0} r={1.6} fill="#ffffff" />
              </g>

              <g
                transform={`translate(${handles.rotate.x}, ${handles.rotate.y})`}
                style={{ cursor: 'grab', pointerEvents: 'all' }}
                onPointerDown={(e) => onHandlePointerDown('rotate', e)}
                role="button"
                aria-label="Rotate selection"
              >
                <circle r={16} fill="transparent" />
                <circle r={7} fill="#ffffff" stroke="#6b35c4" strokeWidth={2.5} />
              </g>

              {HANDLE_LIST.map((item) => {
                const pt = handles[item.kind];
                return (
                  <g
                    key={item.kind}
                    transform={`translate(${pt.x}, ${pt.y})`}
                    style={{ cursor: item.cursor, pointerEvents: 'all' }}
                    onPointerDown={(e) => onHandlePointerDown(item.kind, e)}
                    role="button"
                    aria-label={item.label}
                  >
                    <circle r={14} fill="transparent" />
                    <rect
                      x={-5.5}
                      y={-5.5}
                      width={11}
                      height={11}
                      rx={3}
                      fill="#ffffff"
                      stroke="#6b35c4"
                      strokeWidth={2.2}
                    />
                  </g>
                );
              })}
            </>
          ) : null}
        </g>
      ) : null}
    </svg>
  );
}
