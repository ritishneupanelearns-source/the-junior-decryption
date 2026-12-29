import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import {
  type AlignMode,
  createObjectId,
  getGroupBreadcrumbs,
} from '../logic/groupOperations';
import type {
  AnimationEffectType,
  AnimationStartMode,
  BrushCapKind,
  ControlBarPosition,
  IconObject,
  ImageObject,
  MotionPath,
  Point,
  RightPanelTab,
  SceneSnapshot,
  StrokeStyleKind,
  ToolId,
  ViewportState,
  WheelSlotTarget,
} from '../logic/paintTypes';
import { createDefaultTransform } from '../logic/sceneGeometry';
import { buildOnionGhostFrames, evaluateSceneAt } from '../logic/timelineEvaluator';
import type { ToolCommit } from '../logic/tools/toolTypes';
import { DEFAULT_ARTBOARD, fitArtboardToContainer, zoomAtPoint } from '../logic/viewport';
import { loadImageFileAsset } from '../render/assetStore';
import { runBoundaryFloodFill } from '../render/floodFill';
import {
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
  type ObjectPropertyPatch,
  openTextEditor,
  pushSelectedToBack,
  redo,
  reflectSelectedObjects,
  removeAnimationStep,
  reorderAnimationSteps,
  resetControlBarPosition,
  selectAnimations,
  selectCanRedo,
  selectCanUndo,
  selectHasSelectedGroup,
  selectPaintState,
  selectPresentScene,
  selectSelectedObjects,
  selectTimelineSchedule,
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
} from '../slice/paintSlice';
import { useAnimationPlayback } from './useAnimationPlayback';
import { useCanvasPointerController } from './useCanvasPointerController';
import { useMotionPathController } from './useMotionPathController';
import { usePaintShortcuts } from './usePaintShortcuts';
import { useProjectPersistence } from './useProjectPersistence';
import { useVideoExporter } from './useVideoExporter';

const FREEHAND_TOOLS = new Set<ToolId>([
  'brush',
  'pencil',
  'rainbow-brush',
  'glow-brush',
  'dotted-brush',
]);
void FREEHAND_TOOLS;

interface UsePaintStudioControllerParams {
  stageRef: React.RefObject<HTMLDivElement | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
}

export function usePaintStudioController({
  stageRef,
  canvasRef,
}: UsePaintStudioControllerParams) {
  const dispatch = useAppDispatch();
  const paint = useAppSelector(selectPaintState);
  const scene = useAppSelector(selectPresentScene);
  const selectedObjects = useAppSelector(selectSelectedObjects);
  const animations = useAppSelector(selectAnimations);
  const timelineSchedule = useAppSelector(selectTimelineSchedule);
  const canUndo = useAppSelector(selectCanUndo);
  const canRedo = useAppSelector(selectCanRedo);
  const hasSelectedGroup = useAppSelector(selectHasSelectedGroup);

  const hasFittedInitialViewRef = useRef(false);
  const animPlayback = useAnimationPlayback(scene);
  const { stopPlayback } = animPlayback;

  const handleRestoreScene = useCallback(
    (restored: SceneSnapshot) => {
      stopPlayback();
      dispatch(loadProjectScene({ scene: restored }));
    },
    [dispatch, paint.enteredGroupId, scene, stopPlayback],
  );

  const handlePersistenceError = useCallback(
    (message: string) => {
      dispatch(setStatusBanner(message));
    },
    [dispatch],
  );

  const persistence = useProjectPersistence({
    scene,
    canRestoreOnMount: scene.rootIds.length === 0 && paint.document.past.length === 0,
    onRestoreScene: handleRestoreScene,
    onError: handlePersistenceError,
  });

  const videoExporter = useVideoExporter(scene);

  const handleSelectTool = useCallback(
    (tool: ToolId) => {
      dispatch(setActiveTool(tool));
    },
    [dispatch],
  );

  const handleCommit = useCallback(
    (commit: ToolCommit) => {
      if (commit.kind !== 'none' && commit.kind !== 'pan') {
        stopPlayback();
      }
      switch (commit.kind) {
        case 'none':
          return;
        case 'addObject':
          dispatch(
            addObject({
              object: commit.object,
              selectAfter: Boolean(commit.selectId) && commit.object.type !== 'stroke',
            }),
          );
          return;
        case 'select':
          dispatch(setSelection(commit.ids));
          return;
        case 'applyTransforms':
          dispatch(applyObjectTransforms(commit.transformsById));
          return;
        case 'deleteIds':
          dispatch(deleteObjectsByIds(commit.ids));
          return;
        case 'applyCutouts':
          dispatch(
            applyCutoutErase({
              targetIds: commit.targetIds,
              worldPoints: commit.worldPoints,
              radiusWorld: commit.radiusWorld,
            }),
          );
          return;
        case 'applyFill':
          dispatch(
            applyFillToObject({ targetId: commit.targetId, fillColor: commit.fillColor }),
          );
          return;
        case 'floodFillRegion': {
          const filled = runBoundaryFloodFill(
            scene,
            commit.worldPoint,
            commit.fillColor,
            paint.enteredGroupId,
          );
          if (filled.ok) {
            dispatch(addObject({ object: filled.object, selectAfter: true }));
            dispatch(setStatusBanner(null));
          } else {
            dispatch(setStatusBanner(filled.message));
          }
          return;
        }
        case 'pickColor':
          dispatch(setStrokeColor(commit.color));
          dispatch(setStatusBanner(`Picked color ${commit.color}`));
          return;
        case 'openTextEditor':
          dispatch(
            openTextEditor({
              worldPoint: commit.worldPoint,
              objectId: commit.objectId ?? null,
            }),
          );
          return;
        case 'notice':
          dispatch(setStatusBanner(commit.message));
          return;
        case 'pan':
          dispatch(setViewport(commit.viewport));
          return;
      }
    },
    [dispatch, paint.enteredGroupId, scene, stopPlayback],
  );

  const handleEnterGroup = useCallback(
    (groupId: string | null) => {
      dispatch(enterGroup(groupId));
    },
    [dispatch],
  );

  const handleExitGroup = useCallback(() => {
    dispatch(exitOneGroupLevel());
  }, [dispatch]);

  const handleEscape = useCallback(() => {
    if (paint.editingText) {
      dispatch(closeTextEditor());
    } else if (paint.enteredGroupId) {
      dispatch(exitOneGroupLevel());
    } else if (paint.selectedIds.length > 0) {
      dispatch(setSelection([]));
    }
  }, [dispatch, paint.editingText, paint.enteredGroupId, paint.selectedIds.length]);

  const { spacePanActive } = usePaintShortcuts({
    enabled: !paint.editingText && !paint.pathCreationMode,
    onUndo: () => dispatch(undo()),
    onRedo: () => dispatch(redo()),
    onDuplicate: () => dispatch(duplicateSelectedObjects()),
    onGroup: () => dispatch(groupSelectedObjects()),
    onUngroup: () => dispatch(ungroupSelectedObjects()),
    onDelete: () => dispatch(deleteSelectedObjects()),
    onEscape: handleEscape,
    onSelectTool: handleSelectTool,
  });

  const handleViewportChange = useCallback(
    (nextViewport: ViewportState) => {
      dispatch(setViewport(nextViewport));
    },
    [dispatch],
  );

  const pointer = useCanvasPointerController({
    canvasRef,
    paint,
    spacePanActive,
    onCommit: handleCommit,
    onEnterGroup: handleEnterGroup,
    onExitGroup: handleExitGroup,
    onViewportChange: handleViewportChange,
  });

  const handleUpdateMotionPath = useCallback(
    (stepId: string, motionPath: MotionPath) => {
      dispatch(updateAnimationStep({ id: stepId, patch: { motionPath } }));
    },
    [dispatch],
  );

  const handleStopPathCreation = useCallback(() => {
    dispatch(stopPathCreation());
  }, [dispatch]);

  const motionPath = useMotionPathController({
    canvasRef,
    scene,
    viewport: paint.viewport,
    activePathStepId: paint.activePathStepId,
    pathCreationMode: paint.pathCreationMode,
    onUpdateMotionPath: handleUpdateMotionPath,
    onStopPathCreation: handleStopPathCreation,
  });

  const handleCanvasPointerDown = useCallback(
    (event: React.PointerEvent<HTMLCanvasElement>) => {
      if (motionPath.handleCreationPointerDown(event)) return;
      pointer.handlePointerDown(event);
    },
    [motionPath, pointer],
  );

  const handleCanvasPointerMove = useCallback(
    (event: React.PointerEvent<HTMLCanvasElement>) => {
      if (motionPath.handleCreationPointerMove(event)) return;
      pointer.handlePointerMove(event);
    },
    [motionPath, pointer],
  );

  const handleCanvasPointerUp = useCallback(
    (event: React.PointerEvent<HTMLCanvasElement>) => {
      if (motionPath.handleCreationPointerUp()) return;
      pointer.handlePointerUp(event);
    },
    [motionPath, pointer],
  );

  const handleCanvasDoubleClick = useCallback(
    (event: React.MouseEvent<HTMLCanvasElement>) => {
      if (paint.pathCreationMode?.kind === 'pen') {
        motionPath.finishPenPath();
        return;
      }
      pointer.handleDoubleClick(event);
    },
    [motionPath, paint.pathCreationMode, pointer],
  );

  const handleCanvasContextMenu = useCallback(
    (event: React.MouseEvent<HTMLElement>) => {
      if (paint.pathCreationMode?.kind === 'pen') {
        event.preventDefault();
        motionPath.finishPenPath();
        return;
      }
      pointer.handleContextMenu(event);
    },
    [motionPath, paint.pathCreationMode, pointer],
  );

  const fitView = useCallback(() => {
    const el = canvasRef.current ?? stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    dispatch(setViewport(fitArtboardToContainer(rect.width, rect.height)));
  }, [canvasRef, dispatch, stageRef]);

  // Fit artboard once on initial mount, and collapse drawers only when crossing from desktop to narrow view.
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    let prevNarrow: boolean | null = null;

    const syncStage = (width: number, height: number) => {
      if (width <= 0 || height <= 0) return;
      const isNarrow = width <= 900;
      if (!hasFittedInitialViewRef.current) {
        hasFittedInitialViewRef.current = true;
        if (isNarrow) {
          dispatch(setPanelsOpen({ toolsOpen: false, animOpen: false }));
          dispatch(setViewport(fitArtboardToContainer(width, height)));
        } else {
          const canvasRect = canvasRef.current?.getBoundingClientRect();
          const cw = canvasRect && canvasRect.width > 0 ? canvasRect.width : width;
          const ch = canvasRect && canvasRect.height > 0 ? canvasRect.height : height;
          dispatch(setViewport(fitArtboardToContainer(cw, ch)));
        }
      } else if (prevNarrow === false && isNarrow) {
        dispatch(setPanelsOpen({ toolsOpen: false, animOpen: false }));
      }
      prevNarrow = isNarrow;
    };

    const rect = el.getBoundingClientRect();
    syncStage(rect.width, rect.height);

    const observer = new ResizeObserver((entries) => {
      const cr = entries[0]?.contentRect;
      if (cr) {
        syncStage(cr.width, cr.height);
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [canvasRef, dispatch, stageRef]);

  const zoomStep = useCallback(
    (factor: number) => {
      const el = canvasRef.current ?? stageRef.current;
      const rect = el?.getBoundingClientRect();
      const anchor = rect
        ? { x: rect.width / 2, y: rect.height / 2 }
        : { x: 480, y: 300 };
      dispatch(
        setViewport(zoomAtPoint(paint.viewport, paint.viewport.zoom * factor, anchor)),
      );
    },
    [canvasRef, dispatch, paint.viewport, stageRef],
  );

  const importImageFile = useCallback(
    async (file: File) => {
      try {
        const asset = await loadImageFileAsset(file);
        const imageObj: ImageObject = {
          id: createObjectId('img'),
          name: asset.name,
          type: 'image',
          parentId: paint.enteredGroupId,
          assetId: createObjectId('asset'),
          dataUrl: asset.dataUrl,
          width: asset.width,
          height: asset.height,
          transform: createDefaultTransform(
            DEFAULT_ARTBOARD.width / 2,
            DEFAULT_ARTBOARD.height / 2,
          ),
          style: {
            stroke: paint.strokeColor,
            strokeWidth: paint.strokeWidth,
            fill: null,
            brushKind: 'solid',
          },
        };
        dispatch(addObject({ object: imageObj, selectAfter: true }));
        dispatch(setActiveTool('select'));
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Unable to import that image file.';
        dispatch(setStatusBanner(message));
      }
    },
    [dispatch, paint.enteredGroupId, paint.strokeColor, paint.strokeWidth],
  );

  const commitText = useCallback(
    (text: string, worldPoint: Point, existingId?: string | null) => {
      dispatch(
        commitTextObject({
          id: createObjectId('txt'),
          text,
          worldPoint,
          existingId,
        }),
      );
      dispatch(setActiveTool('select'));
    },
    [dispatch],
  );

  const stampLucideIcon = useCallback(
    (iconName: string, svgMarkup: string) => {
      const iconObj: IconObject = {
        id: createObjectId('ico'),
        name: iconName,
        type: 'icon',
        parentId: paint.enteredGroupId,
        iconName,
        svgMarkup,
        size: Math.max(54, Math.min(120, paint.strokeWidth * 10)),
        transform: {
          ...createDefaultTransform(
            DEFAULT_ARTBOARD.width / 2,
            DEFAULT_ARTBOARD.height / 2,
          ),
          opacity: paint.brushIntensity,
        },
        style: {
          stroke: paint.strokeColor,
          strokeWidth: paint.strokeWidth,
          fill: paint.fillColor,
          brushKind: 'solid',
        },
      };
      dispatch(addObject({ object: iconObj, selectAfter: true }));
      dispatch(setActiveTool('select'));
    },
    [
      dispatch,
      paint.brushIntensity,
      paint.enteredGroupId,
      paint.fillColor,
      paint.strokeColor,
      paint.strokeWidth,
    ],
  );

  const scrubEvaluation = useMemo(() => {
    if (
      animPlayback.isPlaying ||
      !paint.timelineOpen ||
      paint.timelinePlayheadMs <= 0 ||
      animations.length === 0
    ) {
      return null;
    }
    return evaluateSceneAt(scene, paint.timelinePlayheadMs, 350);
  }, [
    animPlayback.isPlaying,
    animations.length,
    paint.timelineOpen,
    paint.timelinePlayheadMs,
    scene,
  ]);

  const onionFrames = useMemo(() => {
    if (
      animPlayback.isPlaying ||
      !paint.timelineOpen ||
      !paint.onionSkinEnabled ||
      animations.length === 0
    ) {
      return undefined;
    }
    return buildOnionGhostFrames(
      scene,
      paint.timelinePlayheadMs,
      paint.onionFrameCount,
      220,
      350,
    );
  }, [
    animPlayback.isPlaying,
    animations.length,
    paint.onionFrameCount,
    paint.onionSkinEnabled,
    paint.timelineOpen,
    paint.timelinePlayheadMs,
    scene,
  ]);

  const effectivePlaybackOverrides = animPlayback.isPlaying
    ? animPlayback.playback.overrides
    : scrubEvaluation?.overrides;

  const effectiveGlowById = animPlayback.isPlaying
    ? animPlayback.playback.glowById
    : scrubEvaluation?.glowById;

  const groupBreadcrumbs = getGroupBreadcrumbs(scene, paint.enteredGroupId);

  return {
    paint,
    scene,
    selectedObjects,
    animations,
    timelineSchedule,
    animPlayback,
    effectivePlaybackOverrides,
    effectiveGlowById,
    onionFrames,
    canUndo,
    canRedo,
    hasSelectedGroup,
    groupBreadcrumbs,
    pointer,
    motionPath,
    handleCanvasPointerDown,
    handleCanvasPointerMove,
    handleCanvasPointerUp,
    handleCanvasDoubleClick,
    handleCanvasContextMenu,
    spacePanActive,
    fitView,
    zoomIn: () => zoomStep(1.2),
    zoomOut: () => zoomStep(1 / 1.2),
    selectTool: handleSelectTool,
    selectSecondaryTool: (tool: ToolId) => dispatch(setSecondaryTool(tool)),
    setActiveWheelTarget: (target: WheelSlotTarget) =>
      dispatch(setActiveWheelTarget(target)),
    selectToolForActiveWheel: (tool: ToolId) => dispatch(setToolForActiveWheel(tool)),
    setStrokeColor: (color: string) => dispatch(setStrokeColor(color)),
    setFillColor: (color: string | null) => dispatch(setFillColor(color)),
    setStrokeWidth: (width: number) => dispatch(setStrokeWidth(width)),
    setStrokeStyle: (style: StrokeStyleKind) => dispatch(setStrokeStyle(style)),
    setDashLength: (len: number) => dispatch(setDashLength(len)),
    setDashGap: (gap: number) => dispatch(setDashGap(gap)),
    setBrushLineCap: (cap: BrushCapKind) => dispatch(setBrushLineCap(cap)),
    setBrushIntensity: (val: number) => dispatch(setBrushIntensity(val)),
    setFeatherBlur: (blur: number) => dispatch(setFeatherBlur(blur)),
    setPolygonSides: (sides: number) => dispatch(setPolygonSides(sides)),
    setSelectedStickerId: (id: string) => dispatch(setSelectedStickerId(id)),
    importImageFile,
    stampLucideIcon,
    commitText,
    closeTextEditor: () => dispatch(closeTextEditor()),
    toggleToolsPanel: () => {
      const nextOpen = !paint.toolsOpen;
      const isNarrow = (stageRef.current?.getBoundingClientRect().width ?? 1200) <= 900;
      if (nextOpen && isNarrow) {
        dispatch(setPanelsOpen({ toolsOpen: true, animOpen: false }));
      } else {
        dispatch(toggleToolsPanel());
      }
    },
    toggleAnimPanel: () => {
      const nextOpen = !paint.animOpen;
      const isNarrow = (stageRef.current?.getBoundingClientRect().width ?? 1200) <= 900;
      if (nextOpen && isNarrow) {
        dispatch(setPanelsOpen({ toolsOpen: false, animOpen: true }));
      } else {
        dispatch(toggleAnimPanel());
      }
    },
    setRightPanelTab: (tab: RightPanelTab) => dispatch(setRightPanelTab(tab)),
    openControlsForSelection: () => dispatch(setRightPanelTab('controls')),
    toggleTimelineDrawer: () => dispatch(toggleTimelineDrawer()),
    setTimelineOpen: (open: boolean) => dispatch(setTimelineOpen(open)),
    setTimelinePlayheadMs: (ms: number) => dispatch(setTimelinePlayheadMs(ms)),
    toggleOnionSkin: () => dispatch(toggleOnionSkin()),
    setOnionFrameCount: (count: number) => dispatch(setOnionFrameCount(count)),
    toggleControlBarCollapsed: () => dispatch(toggleControlBarCollapsed()),
    setControlBarPosition: (pos: ControlBarPosition) =>
      dispatch(setControlBarPosition(pos)),
    resetControlBarPosition: () => dispatch(resetControlBarPosition()),
    undo: () => dispatch(undo()),
    redo: () => dispatch(redo()),
    duplicateSelected: () => dispatch(duplicateSelectedObjects()),
    deleteSelected: () => dispatch(deleteSelectedObjects()),
    groupSelected: () => dispatch(groupSelectedObjects()),
    ungroupSelected: () => dispatch(ungroupSelectedObjects()),
    combineSelected: () => dispatch(combineSelectedObjects()),
    alignSelected: (mode: AlignMode) => dispatch(alignSelectedObjects(mode)),
    bringSelectedToFront: () => dispatch(bringSelectedToFront()),
    pushSelectedToBack: () => dispatch(pushSelectedToBack()),
    reflectSelected: (axis: 'horizontal' | 'vertical') =>
      dispatch(reflectSelectedObjects(axis)),
    updateObjectProperties: (id: string, patch: ObjectPropertyPatch) =>
      dispatch(updateObjectProperties({ id, patch })),
    enterGroup: handleEnterGroup,
    exitOneGroupLevel: handleExitGroup,
    clearSelection: () => dispatch(setSelection([])),
    selectSingleObject: (id: string) => dispatch(setSelection([id])),
    toggleLayerSelection: (id: string, additive: boolean) => {
      if (!additive) {
        dispatch(setSelection([id]));
        return;
      }
      const next = paint.selectedIds.includes(id)
        ? paint.selectedIds.filter((item) => item !== id)
        : [...paint.selectedIds, id];
      dispatch(setSelection(next));
    },
    addAnimation: (targetId: string, effect: AnimationEffectType) =>
      dispatch(addAnimationStep({ targetId, effect })),
    updateAnimation: (
      id: string,
      patch: {
        effect?: AnimationEffectType;
        startMode?: AnimationStartMode;
        durationMs?: number;
        delayMs?: number;
        returnToOrigin?: boolean;
        motionPath?: MotionPath;
      },
    ) => dispatch(updateAnimationStep({ id, patch })),
    setActivePathStep: (stepId: string | null) => dispatch(setActivePathStepId(stepId)),
    startPathCreationMode: (stepId: string, kind: 'pen' | 'freehand') =>
      dispatch(startPathCreation({ stepId, kind })),
    reorderAnimations: (fromIndex: number, toIndex: number) =>
      dispatch(reorderAnimationSteps({ fromIndex, toIndex })),
    removeAnimation: (id: string) => dispatch(removeAnimationStep(id)),
    persistence,
    videoExporter,
    clearCanvas: () => {
      stopPlayback();
      dispatch(clearCanvasProject());
      void persistence.clearAutosavedProject();
    },
    notifyStageStub: (msg: string) => dispatch(setStatusBanner(msg)),
  };
}
