import { lazy, Suspense, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { APP_COPY, useBackdropDisabled } from '../../../shared';
import { usePaintStudioController } from '../hooks/usePaintStudioController';
import { AnimationTimelineDrawer } from './AnimationTimelineDrawer';
import { ControlBar } from './ControlBar';
import { ExportModal } from './ExportModal';
import { FullscreenPlayer } from './FullscreenPlayer';
import { RightStudioPanel } from './RightStudioPanel';
import { SaveProjectModal } from './SaveProjectModal';
import { ToolsPanel } from './ToolsPanel';
import { VectorCanvas } from './VectorCanvas';
import styles from './PaintPage.module.css';

const LazyIconGalleryModal = lazy(() =>
  import('./IconGalleryModal').then((m) => ({ default: m.IconGalleryModal })),
);

export function PaintPage() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  useBackdropDisabled(true);
  const studio = usePaintStudioController({ stageRef, canvasRef });
  const [helpOpen, setHelpOpen] = useState(false);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [iconGalleryOpen, setIconGalleryOpen] = useState(false);

  const {
    paint,
    scene,
    selectedObjects,
    animPlayback,
    motionPath,
    persistence,
    videoExporter,
  } = studio;

  return (
    <div className={styles.shell}>
      <header className={styles.topBar}>
        <div className={styles.topLeft}>
          <Link to="/" className={`squircle-btn ${styles.backLink}`}>
            ← {APP_COPY.backHomeLabel}
          </Link>
          <h1 className={styles.title}>Simple Paint Panel</h1>
        </div>

        <div className={styles.topRight}>
          <span className={styles.objectCount}>
            {Object.keys(scene.objectsById).length} object
            {Object.keys(scene.objectsById).length === 1 ? '' : 's'}
          </span>
          <button
            type="button"
            className={`squircle-btn ${styles.iconBtn}`}
            onClick={studio.undo}
            disabled={!studio.canUndo}
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
          >
            ↺
          </button>
          <button
            type="button"
            className={`squircle-btn ${styles.iconBtn}`}
            onClick={studio.redo}
            disabled={!studio.canRedo}
            title="Redo (Ctrl+Y)"
            aria-label="Redo"
          >
            ↻
          </button>
          <button
            type="button"
            className={`squircle-btn ${styles.topActionBtn}`}
            onClick={() => setSaveOpen(true)}
            title="Save or open project file"
          >
            Save
          </button>
          <button
            type="button"
            className={`squircle-btn ${styles.exportBtn}`}
            onClick={() => setExportOpen(true)}
            title="Export animation video"
          >
            Export
          </button>
          <button
            type="button"
            className={`squircle-btn ${styles.helpBtn}`}
            onClick={() => setHelpOpen(true)}
            aria-label="Open Help and Shortcuts"
          >
            ?
          </button>
        </div>
      </header>

      {paint.statusBanner ? (
        <div className={styles.noticeBanner} role="status">
          <span>{paint.statusBanner}</span>
          <button
            type="button"
            className={styles.dismissBtn}
            onClick={() => studio.notifyStageStub('')}
            aria-label="Dismiss notice"
          >
            ✕
          </button>
        </div>
      ) : null}

      <div ref={stageRef} className={styles.workspace}>
        {/* Left Tools Drawer (collapses to 64px vertical icon rail, expands on >3s hover) */}
        {paint.toolsOpen ? (
          <ToolsPanel
            activeTool={paint.activeTool}
            secondaryTool={paint.secondaryTool}
            activeWheelTarget={paint.activeWheelTarget}
            strokeColor={paint.strokeColor}
            fillColor={paint.fillColor}
            strokeWidth={paint.strokeWidth}
            strokeStyle={paint.strokeStyle}
            dashLength={paint.dashLength}
            dashGap={paint.dashGap}
            brushLineCap={paint.brushLineCap}
            brushIntensity={paint.brushIntensity}
            featherBlur={paint.featherBlur}
            polygonSides={paint.polygonSides}
            selectedStickerId={paint.selectedStickerId}
            onClose={studio.toggleToolsPanel}
            onSelectWheelTarget={studio.setActiveWheelTarget}
            onSelectToolForWheel={studio.selectToolForActiveWheel}
            onChangeStrokeColor={studio.setStrokeColor}
            onChangeFillColor={studio.setFillColor}
            onChangeStrokeWidth={studio.setStrokeWidth}
            onChangeStrokeStyle={studio.setStrokeStyle}
            onChangeDashLength={studio.setDashLength}
            onChangeDashGap={studio.setDashGap}
            onChangeBrushLineCap={studio.setBrushLineCap}
            onChangeBrushIntensity={studio.setBrushIntensity}
            onChangeFeatherBlur={studio.setFeatherBlur}
            onChangePolygonSides={studio.setPolygonSides}
            onSelectStickerId={studio.setSelectedStickerId}
            onImportImageFile={studio.importImageFile}
            onOpenIconGallery={() => setIconGalleryOpen(true)}
          />
        ) : null}

        {/* Center Canvas + Optional Animation Timeline Drawer */}
        <div className={styles.centerStage}>
          <VectorCanvas
            canvasRef={canvasRef}
            scene={scene}
            selectedIds={paint.selectedIds}
            hasSelectedGroup={studio.hasSelectedGroup}
            enteredGroupId={paint.enteredGroupId}
            groupBreadcrumbs={studio.groupBreadcrumbs}
            viewport={paint.viewport}
            activeTool={studio.pointer.effectiveTool}
            strokeColor={paint.strokeColor}
            editingText={paint.editingText}
            draft={studio.pointer.draft}
            penPreview={studio.pointer.penPreview}
            contextMenu={studio.pointer.contextMenu}
            playbackOverrides={studio.effectivePlaybackOverrides}
            glowById={studio.effectiveGlowById}
            onionFrames={studio.onionFrames}
            isPlaying={animPlayback.isPlaying}
            onFinishPenCurve={studio.pointer.finishPenDrawing}
            onCancelPenCurve={studio.pointer.cancelPenDrawing}
            activePathStepId={motionPath.activePathStepId}
            pathCreationMode={motionPath.pathCreationMode}
            draftPath={motionPath.draftPath}
            penNodes={motionPath.penNodes}
            penCursorRel={motionPath.penCursorRel}
            freehandWorldPoints={motionPath.freehandWorldPoints}
            onStartPathHandleDrag={motionPath.startHandleDrag}
            onRemovePathNode={motionPath.removePathNode}
            onFinishPenPath={motionPath.finishPenPath}
            onCancelPathCreation={motionPath.cancelPathCreation}
            onPointerDown={studio.handleCanvasPointerDown}
            onPointerMove={studio.handleCanvasPointerMove}
            onPointerUp={studio.handleCanvasPointerUp}
            onContextMenu={studio.handleCanvasContextMenu}
            onHandlePointerDown={studio.pointer.handleHandlePointerDown}
            onDoubleClick={studio.handleCanvasDoubleClick}
            onWheel={studio.pointer.handleWheel}
            onEnterGroup={studio.enterGroup}
            onExitGroup={studio.exitOneGroupLevel}
            onCommitText={studio.commitText}
            onCancelText={studio.closeTextEditor}
            onCloseContextMenu={studio.pointer.closeContextMenu}
            onBringToFront={studio.bringSelectedToFront}
            onPushToBack={studio.pushSelectedToBack}
            onReflectHorizontal={() => studio.reflectSelected('horizontal')}
            onReflectVertical={() => studio.reflectSelected('vertical')}
            onOpenControls={studio.openControlsForSelection}
            onDuplicate={studio.duplicateSelected}
            onGroup={studio.groupSelected}
            onCombine={studio.combineSelected}
            onUngroup={studio.ungroupSelected}
            onDelete={studio.deleteSelected}
          />

          {paint.timelineOpen ? (
            <AnimationTimelineDrawer
              scene={scene}
              schedule={studio.timelineSchedule}
              playheadMs={paint.timelinePlayheadMs}
              onionSkinEnabled={paint.onionSkinEnabled}
              onionFrameCount={paint.onionFrameCount}
              activePlayingStepIds={animPlayback.playback.activeStepIds}
              onChangePlayhead={studio.setTimelinePlayheadMs}
              onToggleOnionSkin={studio.toggleOnionSkin}
              onChangeOnionCount={studio.setOnionFrameCount}
              onPreviewStep={animPlayback.previewStep}
              onPlayAll={animPlayback.playAll}
              onClose={() => studio.setTimelineOpen(false)}
            />
          ) : null}
        </div>

        {/* Right Studio Panel (Controls | Layers | Animations) */}
        {paint.animOpen ? (
          <RightStudioPanel
            activeTab={paint.rightPanelTab}
            scene={scene}
            selectedIds={paint.selectedIds}
            selectedObjects={selectedObjects}
            hasSelectedGroup={studio.hasSelectedGroup}
            activeTool={paint.activeTool}
            secondaryTool={paint.secondaryTool}
            activeWheelTarget={paint.activeWheelTarget}
            strokeWidth={paint.strokeWidth}
            schedule={studio.timelineSchedule}
            isPlaying={animPlayback.isPlaying}
            timelineOpen={paint.timelineOpen}
            activePlayingStepIds={animPlayback.playback.activeStepIds}
            activePathStepId={motionPath.activePathStepId}
            pathCreationMode={motionPath.pathCreationMode}
            onSelectTab={studio.setRightPanelTab}
            onClose={studio.toggleAnimPanel}
            onSelectToolForWheel={studio.selectToolForActiveWheel}
            onToggleLayerSelection={studio.toggleLayerSelection}
            onSelectSingleObject={studio.selectSingleObject}
            onEnterGroup={studio.enterGroup}
            onDuplicate={studio.duplicateSelected}
            onGroup={studio.groupSelected}
            onCombine={studio.combineSelected}
            onUngroup={studio.ungroupSelected}
            onBringToFront={studio.bringSelectedToFront}
            onPushToBack={studio.pushSelectedToBack}
            onReflect={studio.reflectSelected}
            onAlign={studio.alignSelected}
            onDelete={studio.deleteSelected}
            onUpdateObject={studio.updateObjectProperties}
            onChangeDefaultStrokeWidth={studio.setStrokeWidth}
            onToggleTimeline={studio.toggleTimelineDrawer}
            onFocusPathStep={studio.setActivePathStep}
            onStartPathCreation={studio.startPathCreationMode}
            onAddAnimation={studio.addAnimation}
            onUpdateAnimation={studio.updateAnimation}
            onReorderAnimations={studio.reorderAnimations}
            onRemoveAnimation={studio.removeAnimation}
            onPreviewStep={animPlayback.previewStep}
            onPlayAll={animPlayback.playAll}
            onPlayFullscreen={() => {
              animPlayback.stopPlayback();
              setFullscreenOpen(true);
            }}
            onStopPlayback={animPlayback.stopPlayback}
          />
        ) : null}

        {/* Floating Morphing Control Bar */}
        <ControlBar
          containerRef={stageRef}
          position={paint.controlBar}
          collapsed={paint.controlBarCollapsed}
          activeTool={studio.pointer.effectiveTool}
          secondaryTool={paint.secondaryTool}
          strokeColor={paint.strokeColor}
          fillColor={paint.fillColor}
          toolsOpen={paint.toolsOpen}
          animOpen={paint.animOpen}
          zoom={paint.viewport.zoom}
          isPlaying={animPlayback.isPlaying}
          hasAnimations={studio.animations.length > 0}
          onChangePosition={studio.setControlBarPosition}
          onResetPosition={studio.resetControlBarPosition}
          onToggleCollapsed={studio.toggleControlBarCollapsed}
          onToggleTools={studio.toggleToolsPanel}
          onToggleAnim={studio.toggleAnimPanel}
          onSelectTool={studio.selectTool}
          onChangeStrokeColor={studio.setStrokeColor}
          onChangeFillColor={studio.setFillColor}
          onZoomIn={studio.zoomIn}
          onZoomOut={studio.zoomOut}
          onFitView={studio.fitView}
          onTogglePlay={() => {
            if (animPlayback.isPlaying) {
              animPlayback.stopPlayback();
            } else {
              setFullscreenOpen(true);
            }
          }}
        />
      </div>

      {iconGalleryOpen ? (
        <Suspense fallback={null}>
          <LazyIconGalleryModal
            strokeColor={paint.strokeColor}
            onSelectIcon={studio.stampLucideIcon}
            onClose={() => setIconGalleryOpen(false)}
          />
        </Suspense>
      ) : null}

      {fullscreenOpen ? (
        <FullscreenPlayer scene={scene} onExit={() => setFullscreenOpen(false)} />
      ) : null}

      {saveOpen ? (
        <SaveProjectModal
          autosaveStatus={persistence.autosaveStatus}
          onDownloadProject={persistence.downloadProjectFile}
          onOpenProjectFile={persistence.importProjectFile}
          onClearCanvas={studio.clearCanvas}
          onClose={() => setSaveOpen(false)}
        />
      ) : null}

      {exportOpen ? (
        <ExportModal
          formats={videoExporter.formats}
          exportState={videoExporter.exportState}
          hasObjects={scene.rootIds.length > 0}
          onStartExport={videoExporter.startExport}
          onCancelOrClose={() => {
            videoExporter.cancelOrReset();
            setExportOpen(false);
          }}
        />
      ) : null}

      {helpOpen ? (
        <div
          className={styles.modalBackdrop}
          role="dialog"
          aria-modal="true"
          aria-label="Paint Studio Help and Shortcuts"
        >
          <div className={`squircle-card ${styles.modalCard}`}>
            <div className={styles.modalHeader}>
              <h2>Quick Guide &amp; Shortcuts</h2>
              <button
                type="button"
                className={styles.modalClose}
                onClick={() => setHelpOpen(false)}
              >
                Done
              </button>
            </div>
            <ul className={styles.shortcutList}>
              <li>
                <strong>V / L / B / P / E / F / I / T / H</strong> — Select, Lasso, Brush,
                Pen Curve, Delete Eraser, Fill, Color Picker, Text, Hand (hold{' '}
                <strong>Space</strong> to pan)
              </li>
              <li>
                <strong>Shift + Scroll / Alt + Scroll</strong> — Horizontal pan / Zoom
                toward cursor (disabled while editing text)
              </li>
              <li>
                <strong>Hover Left Rail (&gt;3s) or Brush / Line</strong> — Expand slim
                sidebar labels, or adjust Brush corners (Oval/Pointy/Round), Intensity,
                Fade &amp; Line Dash/Dot patterns
              </li>
              <li>
                <strong>Cut Eraser vs Delete Eraser</strong> — Cut Eraser carves holes
                right underneath the brush; Delete Eraser removes whole layers
              </li>
              <li>
                <strong>Flip-Resize Corners</strong> — Drag any corner/side dot past its
                opposite edge to mirror/reflect live
              </li>
              <li>
                <strong>Dual Tool Wheels (L &amp; R)</strong> — Big circle sets your{' '}
                <strong>Left-Click</strong> tool (with Outline &amp; Fill color bumps);
                small circle sets your <strong>Right-Click</strong> tool!
              </li>
              <li>
                <strong>Right-Click Menu</strong> — Right-click (or Shift+Right-click) on
                canvas for <strong>Bring to Front</strong>, <strong>Push to Back</strong>,
                and <strong>Reflect Horizontal / Vertical</strong>
              </li>
              <li>
                <strong>Controls &amp; Layers Tabs</strong> — Edit selected object sizes,
                text, and styles, or <strong>Group</strong> vs <strong>Combine</strong>{' '}
                layers into one shape
              </li>
              <li>
                <strong>Shift + Click or Drag</strong> — Select multiple objects, then{' '}
                <strong>Ctrl+G</strong> to Group
              </li>
              <li>
                <strong>Double-click a Group</strong> — Pick and move objects inside it
                without ungrouping
              </li>
              <li>
                <strong>Ctrl+D / Delete</strong> — Duplicate or remove selected objects
              </li>
              <li>
                <strong>Ctrl+Z / Ctrl+Y</strong> — Undo / Redo
              </li>
              <li>
                <strong>Drag the Control Bar grip (⋮⋮)</strong> — Move anywhere; drag near
                a side edge to turn it vertical!
              </li>
            </ul>
          </div>
        </div>
      ) : null}
    </div>
  );
}
