import type {
  DraftPathState,
  PathHandleDragTarget,
} from '../hooks/useMotionPathController';
import { buildMotionPathSvgD, getPathEndPoint } from '../logic/motionPathMath';
import type { PathNode, Point, SceneSnapshot, ViewportState } from '../logic/paintTypes';
import { getWorldTransform } from '../logic/sceneGeometry';
import { worldToScreen } from '../logic/viewport';
import type { PathCreationMode } from '../slice/paintSlice';
import styles from './VectorCanvas.module.css';

interface MotionPathOverlayProps {
  scene: SceneSnapshot;
  selectedIds: readonly string[];
  activePathStepId: string | null;
  pathCreationMode: PathCreationMode | null;
  draftPath: DraftPathState | null;
  penNodes: readonly PathNode[];
  penCursorRel: Point | null;
  freehandWorldPoints: readonly Point[];
  viewport: ViewportState;
  onStartHandleDrag: (
    stepId: string,
    target: PathHandleDragTarget,
    event: React.PointerEvent<Element>,
  ) => void;
  onRemoveNode: (stepId: string, nodeIndex: number) => void;
  onFinishPenPath: () => void;
  onCancelPathCreation: () => void;
}

export function MotionPathOverlay({
  scene,
  selectedIds,
  activePathStepId,
  pathCreationMode,
  draftPath,
  penNodes,
  penCursorRel,
  freehandWorldPoints,
  viewport,
  onStartHandleDrag,
  onRemoveNode,
  onFinishPenPath,
  onCancelPathCreation,
}: MotionPathOverlayProps) {
  const moveSteps = scene.animations.filter((step) => {
    if (step.effect !== 'movePath' || !step.motionPath) return false;
    if (pathCreationMode) return step.id === pathCreationMode.stepId;
    return step.id === activePathStepId || selectedIds.includes(step.targetId);
  });

  if (moveSteps.length === 0 && !pathCreationMode) {
    return null;
  }

  return (
    <>
      {pathCreationMode ? (
        <div
          className={styles.pathModeBanner}
          role="region"
          aria-label="Motion path drawing"
        >
          <span>
            {pathCreationMode.kind === 'pen'
              ? 'Pen Tool: Click points to place path (drag for curves)'
              : 'Freehand Route: Draw the route across the canvas'}
          </span>
          {pathCreationMode.kind === 'pen' ? (
            <button
              type="button"
              className={styles.pathDoneBtn}
              disabled={penNodes.length < 2}
              onClick={onFinishPenPath}
            >
              Done Path ({penNodes.length} pts)
            </button>
          ) : null}
          <button
            type="button"
            className={styles.pathCancelBtn}
            onClick={onCancelPathCreation}
          >
            Cancel
          </button>
        </div>
      ) : null}

      <svg className={styles.overlaySvg} aria-label="Motion path editor overlay">
        {/* Render existing editable movePath overlays */}
        {!pathCreationMode
          ? moveSteps.map((step) => {
              const targetObj = scene.objectsById[step.targetId];
              if (!targetObj) return null;
              const wt = getWorldTransform(targetObj, scene.objectsById);
              const path =
                draftPath && draftPath.stepId === step.id
                  ? draftPath.path
                  : step.motionPath;
              if (!path || path.nodes.length === 0) return null;

              const isEditable =
                step.id === activePathStepId ||
                moveSteps.length === 1 ||
                selectedIds.includes(step.targetId);

              const pathD = buildMotionPathSvgD(path, wt.x, wt.y);
              const startWorld = worldToScreen(
                {
                  x: wt.x + (path.nodes[0]?.anchor.x ?? 0),
                  y: wt.y + (path.nodes[0]?.anchor.y ?? 0),
                },
                viewport,
              );
              const endRel = getPathEndPoint(path);
              const endWorld = worldToScreen(
                { x: wt.x + endRel.x, y: wt.y + endRel.y },
                viewport,
              );

              return (
                <g key={step.id}>
                  <g
                    transform={`translate(${viewport.panX}, ${viewport.panY}) scale(${viewport.zoom})`}
                  >
                    <path
                      d={pathD}
                      fill="none"
                      stroke="#7c3aed"
                      strokeWidth={3 / viewport.zoom}
                      strokeDasharray={`${8 / viewport.zoom} ${5 / viewport.zoom}`}
                      strokeLinecap="round"
                      pointerEvents="none"
                    />
                  </g>

                  {/* Start (green) & End (amber arrow) badges in crisp screen coordinates */}
                  <g
                    transform={`translate(${startWorld.x}, ${startWorld.y})`}
                    pointerEvents="none"
                  >
                    <circle r={6} fill="#16a34a" stroke="#ffffff" strokeWidth={2} />
                    <rect x={-20} y={-24} width={40} height={16} rx={8} fill="#15803d" />
                    <text
                      x={0}
                      y={-13}
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize="9"
                      fontWeight="800"
                    >
                      START
                    </text>
                  </g>

                  {!path.closed ? (
                    <g
                      transform={`translate(${endWorld.x}, ${endWorld.y})`}
                      pointerEvents="none"
                    >
                      <polygon
                        points="-6,-6 8,0 -6,6"
                        fill="#f59e0b"
                        stroke="#21103d"
                        strokeWidth={1.8}
                      />
                      <rect x={-16} y={10} width={32} height={16} rx={8} fill="#b45309" />
                      <text
                        x={0}
                        y={21}
                        textAnchor="middle"
                        fill="#ffffff"
                        fontSize="9"
                        fontWeight="800"
                      >
                        END
                      </text>
                    </g>
                  ) : null}

                  {/* Draggable Bezier handles and anchor points */}
                  {isEditable
                    ? path.nodes.map((node, idx) => {
                        const anchorScreen = worldToScreen(
                          { x: wt.x + node.anchor.x, y: wt.y + node.anchor.y },
                          viewport,
                        );
                        const inScreen = node.inHandle
                          ? worldToScreen(
                              { x: wt.x + node.inHandle.x, y: wt.y + node.inHandle.y },
                              viewport,
                            )
                          : null;
                        const outScreen = node.outHandle
                          ? worldToScreen(
                              { x: wt.x + node.outHandle.x, y: wt.y + node.outHandle.y },
                              viewport,
                            )
                          : null;

                        return (
                          <g key={`${step.id}_node_${idx}`}>
                            {inScreen ? (
                              <>
                                <line
                                  x1={anchorScreen.x}
                                  y1={anchorScreen.y}
                                  x2={inScreen.x}
                                  y2={inScreen.y}
                                  stroke="#0ea5e9"
                                  strokeWidth={1.6}
                                  pointerEvents="none"
                                />
                                <g
                                  transform={`translate(${inScreen.x}, ${inScreen.y})`}
                                  style={{ cursor: 'pointer', pointerEvents: 'all' }}
                                  onPointerDown={(e) =>
                                    onStartHandleDrag(
                                      step.id,
                                      { kind: 'inHandle', index: idx },
                                      e,
                                    )
                                  }
                                  role="button"
                                  aria-label={`Path point ${idx + 1} in curve handle`}
                                >
                                  <circle r={12} fill="transparent" />
                                  <rect
                                    x={-4.5}
                                    y={-4.5}
                                    width={9}
                                    height={9}
                                    transform="rotate(45)"
                                    fill="#22d3ee"
                                    stroke="#0f172a"
                                    strokeWidth={1.6}
                                  />
                                </g>
                              </>
                            ) : null}

                            {outScreen ? (
                              <>
                                <line
                                  x1={anchorScreen.x}
                                  y1={anchorScreen.y}
                                  x2={outScreen.x}
                                  y2={outScreen.y}
                                  stroke="#0ea5e9"
                                  strokeWidth={1.6}
                                  pointerEvents="none"
                                />
                                <g
                                  transform={`translate(${outScreen.x}, ${outScreen.y})`}
                                  style={{ cursor: 'pointer', pointerEvents: 'all' }}
                                  onPointerDown={(e) =>
                                    onStartHandleDrag(
                                      step.id,
                                      { kind: 'outHandle', index: idx },
                                      e,
                                    )
                                  }
                                  role="button"
                                  aria-label={`Path point ${idx + 1} out curve handle`}
                                >
                                  <circle r={12} fill="transparent" />
                                  <rect
                                    x={-4.5}
                                    y={-4.5}
                                    width={9}
                                    height={9}
                                    transform="rotate(45)"
                                    fill="#22d3ee"
                                    stroke="#0f172a"
                                    strokeWidth={1.6}
                                  />
                                </g>
                              </>
                            ) : null}

                            <g
                              transform={`translate(${anchorScreen.x}, ${anchorScreen.y})`}
                              style={{ cursor: 'grab', pointerEvents: 'all' }}
                              onPointerDown={(e) =>
                                onStartHandleDrag(
                                  step.id,
                                  { kind: 'anchor', index: idx },
                                  e,
                                )
                              }
                              onDoubleClick={(e) => {
                                e.stopPropagation();
                                if (idx > 0) onRemoveNode(step.id, idx);
                              }}
                              role="button"
                              aria-label={`Drag path point ${idx + 1}`}
                            >
                              <circle r={14} fill="transparent" />
                              <circle
                                r={6}
                                fill={idx === 0 ? '#16a34a' : '#ffffff'}
                                stroke={idx === 0 ? '#ffffff' : '#6b35c4'}
                                strokeWidth={2.4}
                              />
                            </g>
                          </g>
                        );
                      })
                    : null}
                </g>
              );
            })
          : null}

        {/* Live Pen creation preview */}
        {pathCreationMode?.kind === 'pen'
          ? (() => {
              const step = scene.animations.find((s) => s.id === pathCreationMode.stepId);
              const obj = step ? scene.objectsById[step.targetId] : undefined;
              if (!obj || penNodes.length === 0) return null;
              const wt = getWorldTransform(obj, scene.objectsById);
              const d = buildMotionPathSvgD(
                { kind: 'bezier', nodes: [...penNodes], closed: false },
                wt.x,
                wt.y,
              );
              const lastNode = penNodes[penNodes.length - 1];
              const lastScreen = lastNode
                ? worldToScreen(
                    { x: wt.x + lastNode.anchor.x, y: wt.y + lastNode.anchor.y },
                    viewport,
                  )
                : null;
              const cursorScreen = penCursorRel
                ? worldToScreen(
                    { x: wt.x + penCursorRel.x, y: wt.y + penCursorRel.y },
                    viewport,
                  )
                : null;

              return (
                <g pointerEvents="none">
                  <g
                    transform={`translate(${viewport.panX}, ${viewport.panY}) scale(${viewport.zoom})`}
                  >
                    <path
                      d={d}
                      fill="none"
                      stroke="#7c3aed"
                      strokeWidth={3 / viewport.zoom}
                      strokeLinecap="round"
                    />
                  </g>
                  {lastScreen && cursorScreen ? (
                    <line
                      x1={lastScreen.x}
                      y1={lastScreen.y}
                      x2={cursorScreen.x}
                      y2={cursorScreen.y}
                      stroke="#a855f7"
                      strokeWidth={2}
                      strokeDasharray="5 4"
                    />
                  ) : null}
                  {penNodes.map((n, idx) => {
                    const pt = worldToScreen(
                      { x: wt.x + n.anchor.x, y: wt.y + n.anchor.y },
                      viewport,
                    );
                    return (
                      <circle
                        key={`pen_${idx}`}
                        cx={pt.x}
                        cy={pt.y}
                        r={6}
                        fill={idx === 0 ? '#16a34a' : '#ffffff'}
                        stroke="#6b35c4"
                        strokeWidth={2.5}
                      />
                    );
                  })}
                </g>
              );
            })()
          : null}

        {/* Live Freehand route creation preview */}
        {pathCreationMode?.kind === 'freehand' && freehandWorldPoints.length > 1 ? (
          <polyline
            points={freehandWorldPoints
              .map((wp) => {
                const sp = worldToScreen(wp, viewport);
                return `${sp.x.toFixed(1)},${sp.y.toFixed(1)}`;
              })
              .join(' ')}
            fill="none"
            stroke="#7c3aed"
            strokeWidth={3}
            strokeDasharray="7 5"
            strokeLinecap="round"
            pointerEvents="none"
          />
        ) : null}
      </svg>
    </>
  );
}
