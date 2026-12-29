import { useRef } from 'react';
import {
  Activity,
  ArrowDownUp,
  Eye,
  EyeOff,
  FlipHorizontal2,
  HeartPulse,
  Maximize2,
  Minimize2,
  MoveDiagonal2,
  Plus,
  Route,
  Sun,
} from 'lucide-react';
import type {
  AnimationEffectType,
  AnimationStartMode,
  MotionPath,
  SceneObject,
  SceneSnapshot,
} from '../logic/paintTypes';
import { EFFECT_LABELS, type TimelineSchedule } from '../logic/timelineEvaluator';
import type { PathCreationMode } from '../slice/paintSlice';
import { AnimationStepRow } from './AnimationStepRow';
import { ObjectThumbnail } from './ObjectThumbnail';
import styles from './AnimationPanel.module.css';

interface AnimationPanelProps {
  scene: SceneSnapshot;
  selectedObjects: readonly SceneObject[];
  schedule: TimelineSchedule;
  isPlaying: boolean;
  timelineOpen: boolean;
  activePlayingStepIds: readonly string[];
  activePathStepId: string | null;
  pathCreationMode: PathCreationMode | null;
  onSelectObject: (id: string) => void;
  onEnterGroup: (groupId: string) => void;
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

const EFFECT_BUTTONS: readonly {
  id: AnimationEffectType;
  Icon: typeof Eye;
}[] = [
  { id: 'fadeIn', Icon: Eye },
  { id: 'fadeOut', Icon: EyeOff },
  { id: 'grow', Icon: Maximize2 },
  { id: 'shrink', Icon: Minimize2 },
  { id: 'movePath', Icon: Route },
  { id: 'reflect', Icon: FlipHorizontal2 },
  { id: 'pulse', Icon: Activity },
  { id: 'heartbeat', Icon: HeartPulse },
  { id: 'glow', Icon: Sun },
  { id: 'bounce', Icon: ArrowDownUp },
  { id: 'squashStretch', Icon: MoveDiagonal2 },
];

export function AnimationPanel({
  scene,
  selectedObjects,
  schedule,
  isPlaying,
  timelineOpen,
  activePlayingStepIds,
  activePathStepId,
  pathCreationMode,
  onSelectObject,
  onEnterGroup,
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
}: AnimationPanelProps) {
  const dragSourceIndexRef = useRef<number | null>(null);
  const primaryTarget = selectedObjects[0];
  const groupChildren =
    primaryTarget?.type === 'group'
      ? primaryTarget.childIds
          .map((cid) => scene.objectsById[cid])
          .filter((c): c is SceneObject => Boolean(c))
      : [];

  return (
    <div className={styles.animTabInner}>
      <div className={styles.panelHeader}>
        <div className={styles.titleRow}>
          <h3 className={styles.panelTitle}>Animations</h3>
          <span className={styles.countBadge}>{schedule.windows.length}</span>
        </div>
        <button
          type="button"
          className={`${styles.timelineToggleBtn} ${
            timelineOpen ? styles.timelineToggleActive : ''
          }`}
          onClick={onToggleTimeline}
          aria-pressed={timelineOpen}
          title="Open or close visual animation timeline"
        >
          ⏱ Timeline
        </button>
      </div>

      {/* Add Effect Box */}
      <section className={styles.addCard} aria-label="Add animation to selected object">
        {primaryTarget ? (
          <>
            <div className={styles.targetHeader}>
              <ObjectThumbnail object={primaryTarget} />
              <div className={styles.targetInfo}>
                <span className={styles.targetCaption}>
                  Animate{' '}
                  {primaryTarget.type === 'group'
                    ? 'Whole Group'
                    : primaryTarget.type === 'combined'
                      ? 'Combined Layer'
                      : 'Layer'}
                  :
                </span>
                <strong className={styles.targetTitle}>{primaryTarget.name}</strong>
              </div>
            </div>

            {groupChildren.length > 0 ? (
              <details className={styles.groupChildDropdown}>
                <summary className={styles.dropdownSummary}>
                  Pick piece inside group ({groupChildren.length})
                </summary>
                <div className={styles.childChipRow}>
                  {groupChildren.map((child) => (
                    <button
                      key={child.id}
                      type="button"
                      className={styles.childChipBtn}
                      onClick={() => {
                        onEnterGroup(primaryTarget.id);
                        onSelectObject(child.id);
                      }}
                    >
                      {child.name}
                    </button>
                  ))}
                </div>
              </details>
            ) : null}

            <div className={styles.effectGrid}>
              {EFFECT_BUTTONS.map(({ id, Icon }) => (
                <button
                  key={id}
                  type="button"
                  aria-label={`+ ${EFFECT_LABELS[id]}`}
                  className={styles.addEffectBtn}
                  onClick={() => onAddAnimation(primaryTarget.id, id)}
                >
                  <Plus size={14} strokeWidth={2.8} aria-hidden="true" />
                  <Icon size={15} strokeWidth={2.2} aria-hidden="true" />
                  <span>{EFFECT_LABELS[id]}</span>
                </button>
              ))}
            </div>
          </>
        ) : (
          <p className={styles.emptySelectionNote}>
            Click any drawing, shape, sticker, or group on the canvas to add animations!
          </p>
        )}
      </section>

      {/* Numbered PowerPoint-style List */}
      <div className={styles.listHeader}>
        <span className={styles.sectionLabel}>Timeline Order</span>
        <span className={styles.totalTime}>
          {(schedule.totalDurationMs / 1000).toFixed(1)}s total
        </span>
      </div>

      {schedule.windows.length === 0 ? (
        <div className={styles.emptyListBox}>
          No animation steps yet. Pick an object and tap an effect above!
        </div>
      ) : (
        <ol className={styles.stepList}>
          {schedule.windows.map((win) => (
            <AnimationStepRow
              key={win.step.id}
              windowInfo={win}
              totalSteps={schedule.windows.length}
              targetObject={scene.objectsById[win.step.targetId]}
              isPlayingNow={activePlayingStepIds.includes(win.step.id)}
              isTargetSelected={selectedObjects.some((o) => o.id === win.step.targetId)}
              isPathActive={activePathStepId === win.step.id}
              pathCreationMode={pathCreationMode}
              onSelectTarget={onSelectObject}
              onFocusPathStep={onFocusPathStep}
              onStartPathCreation={onStartPathCreation}
              onUpdate={onUpdateAnimation}
              onMoveIndex={onReorderAnimations}
              onPreviewStep={onPreviewStep}
              onRemove={onRemoveAnimation}
              onDragStartRow={(idx) => {
                dragSourceIndexRef.current = idx;
              }}
              onDropOnRow={(targetIdx) => {
                if (
                  dragSourceIndexRef.current !== null &&
                  dragSourceIndexRef.current !== targetIdx
                ) {
                  onReorderAnimations(dragSourceIndexRef.current, targetIdx);
                }
                dragSourceIndexRef.current = null;
              }}
            />
          ))}
        </ol>
      )}

      {/* Playback Footer */}
      <div className={styles.footerBar}>
        {isPlaying ? (
          <button type="button" className={styles.stopAllBtn} onClick={onStopPlayback}>
            ■ Stop Preview
          </button>
        ) : (
          <div className={styles.footerPlayGrid}>
            <button
              type="button"
              className={styles.playAllBtn}
              disabled={schedule.windows.length === 0}
              onClick={onPlayAll}
            >
              ▶ Play All ({schedule.windows.length})
            </button>
            <button
              type="button"
              className={styles.fullscreenBtn}
              disabled={Object.keys(scene.objectsById).length === 0}
              onClick={onPlayFullscreen}
              title="Play Full Screen (click to advance On click steps)"
            >
              ⛶ Full Screen
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
