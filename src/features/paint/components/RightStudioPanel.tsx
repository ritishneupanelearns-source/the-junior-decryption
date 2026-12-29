import type { AlignMode } from '../logic/groupOperations';
import type {
  AnimationEffectType,
  AnimationStartMode,
  MotionPath,
  RightPanelTab,
  SceneObject,
  SceneSnapshot,
  ToolId,
  WheelSlotTarget,
} from '../logic/paintTypes';
import type { TimelineSchedule } from '../logic/timelineEvaluator';
import type { ObjectPropertyPatch, PathCreationMode } from '../slice/paintSlice';
import { AnimationPanel } from './AnimationPanel';
import { LayersTab } from './LayersTab';
import { ObjectControlsTab } from './ObjectControlsTab';
import styles from './RightStudioPanel.module.css';

interface RightStudioPanelProps {
  activeTab: RightPanelTab;
  scene: SceneSnapshot;
  selectedIds: readonly string[];
  selectedObjects: readonly SceneObject[];
  hasSelectedGroup: boolean;
  activeTool: ToolId;
  secondaryTool: ToolId;
  activeWheelTarget: WheelSlotTarget;
  strokeWidth: number;
  schedule: TimelineSchedule;
  isPlaying: boolean;
  timelineOpen: boolean;
  activePlayingStepIds: readonly string[];
  activePathStepId: string | null;
  pathCreationMode: PathCreationMode | null;
  onSelectTab: (tab: RightPanelTab) => void;
  onClose: () => void;
  onSelectToolForWheel: (tool: ToolId) => void;
  onToggleLayerSelection: (id: string, additive: boolean) => void;
  onSelectSingleObject: (id: string) => void;
  onEnterGroup: (groupId: string) => void;
  onDuplicate: () => void;
  onGroup: () => void;
  onCombine: () => void;
  onUngroup: () => void;
  onBringToFront: () => void;
  onPushToBack: () => void;
  onReflect: (axis: 'horizontal' | 'vertical') => void;
  onAlign: (mode: AlignMode) => void;
  onDelete: () => void;
  onUpdateObject: (id: string, patch: ObjectPropertyPatch) => void;
  onChangeDefaultStrokeWidth: (width: number) => void;
  onToggleTimeline: () => void;
  onFocusPathStep: (stepId: string) => void;
  onStartPathCreation: (stepId: string, kind: 'pen' | 'freehand') => void;
  onAddAnimation: (targetId: string, effect: AnimationEffectType) => void;
  onUpdateAnimation: (
    id: string,
    patch: {
      effect?: AnimationEffectType;
      startMode?: AnimationStartMode;
      durationMs?: number;
      delayMs?: number;
      returnToOrigin?: boolean;
      motionPath?: MotionPath;
    },
  ) => void;
  onReorderAnimations: (fromIndex: number, toIndex: number) => void;
  onRemoveAnimation: (id: string) => void;
  onPreviewStep: (id: string) => void;
  onPlayAll: () => void;
  onPlayFullscreen: () => void;
  onStopPlayback: () => void;
}

export function RightStudioPanel({
  activeTab,
  scene,
  selectedIds,
  selectedObjects,
  hasSelectedGroup,
  activeTool,
  secondaryTool,
  activeWheelTarget,
  strokeWidth,
  schedule,
  isPlaying,
  timelineOpen,
  activePlayingStepIds,
  activePathStepId,
  pathCreationMode,
  onSelectTab,
  onClose,
  onSelectToolForWheel,
  onToggleLayerSelection,
  onSelectSingleObject,
  onEnterGroup,
  onDuplicate,
  onGroup,
  onCombine,
  onUngroup,
  onBringToFront,
  onPushToBack,
  onReflect,
  onAlign,
  onDelete,
  onUpdateObject,
  onChangeDefaultStrokeWidth,
  onToggleTimeline,
  onFocusPathStep,
  onStartPathCreation,
  onAddAnimation,
  onUpdateAnimation,
  onReorderAnimations,
  onRemoveAnimation,
  onPreviewStep,
  onPlayAll,
  onPlayFullscreen,
  onStopPlayback,
}: RightStudioPanelProps) {
  const layerCount = scene.rootIds.length;
  const animCount = schedule.windows.length;

  return (
    <aside className={styles.panel} aria-label="Right studio panel">
      <div className={styles.tabBar}>
        <div className={styles.tabList} role="tablist" aria-label="Studio panel tabs">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'controls'}
            className={`${styles.tabBtn} ${
              activeTab === 'controls' ? styles.tabBtnActive : ''
            }`}
            onClick={() => onSelectTab('controls')}
          >
            Controls
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'layers'}
            className={`${styles.tabBtn} ${
              activeTab === 'layers' ? styles.tabBtnActive : ''
            }`}
            onClick={() => onSelectTab('layers')}
          >
            <span>Layers</span>
            <span className={styles.tabBadge}>{layerCount}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'animations'}
            className={`${styles.tabBtn} ${
              activeTab === 'animations' ? styles.tabBtnActive : ''
            }`}
            onClick={() => onSelectTab('animations')}
          >
            <span>Animate</span>
            <span className={styles.tabBadge}>{animCount}</span>
          </button>
        </div>

        <button
          type="button"
          className={styles.collapseBtn}
          onClick={onClose}
          aria-label="Close right studio panel"
        >
          ✕
        </button>
      </div>

      <div className={styles.tabScrollArea}>
        {activeTab === 'controls' ? (
          <ObjectControlsTab
            activeTool={activeTool}
            secondaryTool={secondaryTool}
            activeWheelTarget={activeWheelTarget}
            selectedObjects={selectedObjects}
            hasSelectedGroup={hasSelectedGroup}
            strokeWidth={strokeWidth}
            onSelectToolForWheel={onSelectToolForWheel}
            onDuplicate={onDuplicate}
            onGroup={onGroup}
            onCombine={onCombine}
            onUngroup={onUngroup}
            onBringToFront={onBringToFront}
            onPushToBack={onPushToBack}
            onReflect={onReflect}
            onAlign={onAlign}
            onDelete={onDelete}
            onUpdateObject={onUpdateObject}
            onEnterGroup={onEnterGroup}
            onOpenAnimationsTab={() => onSelectTab('animations')}
            onChangeDefaultStrokeWidth={onChangeDefaultStrokeWidth}
          />
        ) : null}

        {activeTab === 'layers' ? (
          <LayersTab
            scene={scene}
            selectedIds={selectedIds}
            hasSelectedGroup={hasSelectedGroup}
            onToggleSelect={onToggleLayerSelection}
            onGroup={onGroup}
            onCombine={onCombine}
            onUngroup={onUngroup}
            onBringToFront={onBringToFront}
            onPushToBack={onPushToBack}
            onEnterGroup={onEnterGroup}
            onAnimateLayer={(id) => {
              onSelectSingleObject(id);
              onSelectTab('animations');
            }}
          />
        ) : null}

        {activeTab === 'animations' ? (
          <AnimationPanel
            scene={scene}
            selectedObjects={selectedObjects}
            schedule={schedule}
            isPlaying={isPlaying}
            timelineOpen={timelineOpen}
            activePlayingStepIds={activePlayingStepIds}
            activePathStepId={activePathStepId}
            pathCreationMode={pathCreationMode}
            onSelectObject={onSelectSingleObject}
            onEnterGroup={onEnterGroup}
            onToggleTimeline={onToggleTimeline}
            onFocusPathStep={onFocusPathStep}
            onStartPathCreation={onStartPathCreation}
            onAddAnimation={onAddAnimation}
            onUpdateAnimation={onUpdateAnimation}
            onReorderAnimations={onReorderAnimations}
            onRemoveAnimation={onRemoveAnimation}
            onPreviewStep={onPreviewStep}
            onPlayAll={onPlayAll}
            onPlayFullscreen={onPlayFullscreen}
            onStopPlayback={onStopPlayback}
          />
        ) : null}
      </div>
    </aside>
  );
}
