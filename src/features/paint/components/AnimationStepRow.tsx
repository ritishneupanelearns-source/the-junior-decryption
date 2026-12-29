import {
  buildPresetMotionPath,
  PRESET_PATH_LABELS,
  type PresetMotionPathName,
} from '../logic/motionPathMath';
import type {
  AnimationEffectType,
  AnimationStartMode,
  MotionPath,
  SceneObject,
} from '../logic/paintTypes';
import {
  EFFECT_LABELS,
  START_MODE_LABELS,
  type ScheduledStepWindow,
} from '../logic/timelineEvaluator';
import type { PathCreationMode } from '../slice/paintSlice';
import { ObjectThumbnail } from './ObjectThumbnail';
import styles from './AnimationPanel.module.css';

interface AnimationStepRowProps {
  windowInfo: ScheduledStepWindow;
  totalSteps: number;
  targetObject: SceneObject | undefined;
  isPlayingNow: boolean;
  isTargetSelected: boolean;
  isPathActive: boolean;
  pathCreationMode: PathCreationMode | null;
  onSelectTarget: (targetId: string) => void;
  onFocusPathStep: (stepId: string) => void;
  onStartPathCreation: (stepId: string, kind: 'pen' | 'freehand') => void;
  onUpdate: (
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
  onMoveIndex: (fromIndex: number, toIndex: number) => void;
  onPreviewStep: (id: string) => void;
  onRemove: (id: string) => void;
  onDragStartRow: (index: number) => void;
  onDropOnRow: (targetIndex: number) => void;
}

const EFFECT_BADGE_CLASS: Record<AnimationEffectType, string> = {
  fadeIn: styles.effectFadeIn ?? '',
  fadeOut: styles.effectFadeOut ?? '',
  grow: styles.effectGrow ?? '',
  shrink: styles.effectShrink ?? '',
  movePath: styles.effectMove ?? '',
  reflect: styles.effectMove ?? '',
  pulse: styles.effectGrow ?? '',
  heartbeat: styles.effectGrow ?? '',
  glow: styles.effectFadeIn ?? '',
  bounce: styles.effectMove ?? '',
  squashStretch: styles.effectGrow ?? '',
};

export function AnimationStepRow({
  windowInfo,
  totalSteps,
  targetObject,
  isPlayingNow,
  isTargetSelected,
  isPathActive,
  pathCreationMode,
  onSelectTarget,
  onFocusPathStep,
  onStartPathCreation,
  onUpdate,
  onMoveIndex,
  onPreviewStep,
  onRemove,
  onDragStartRow,
  onDropOnRow,
}: AnimationStepRowProps) {
  const { step, index, startMs, endMs } = windowInfo;
  const durationSec = Number((step.durationMs / 1000).toFixed(1));
  const delaySec = Number((step.delayMs / 1000).toFixed(1));

  return (
    <li
      draggable
      onDragStart={() => onDragStartRow(index)}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        onDropOnRow(index);
      }}
      className={`${styles.stepCard} ${isPlayingNow ? styles.stepCardPlaying : ''} ${isTargetSelected ? styles.stepCardSelected : ''}`}
      aria-label={`Animation step ${index + 1}: ${targetObject?.name ?? 'Object'} ${EFFECT_LABELS[step.effect]}`}
    >
      <div className={styles.stepTopRow}>
        <span className={styles.stepNumber} title="Drag step to reorder">
          {index + 1}
        </span>

        <button
          type="button"
          className={styles.targetPickBtn}
          onClick={() => onSelectTarget(step.targetId)}
          title="Select this animated object on canvas"
        >
          <ObjectThumbnail object={targetObject} />
          <span className={styles.targetMeta}>
            <strong className={styles.targetName}>
              {targetObject?.name ?? 'Removed object'}
            </strong>
            <span className={styles.timingSpan}>
              {(startMs / 1000).toFixed(1)}s → {(endMs / 1000).toFixed(1)}s
            </span>
          </span>
        </button>

        <button
          type="button"
          className={styles.deleteStepBtn}
          onClick={() => onRemove(step.id)}
          aria-label={`Remove step ${index + 1}`}
          title="Remove animation step"
        >
          ✕
        </button>
      </div>

      {/* Effect + Start mode */}
      <div className={styles.stepControlsGrid}>
        <label className={styles.fieldGroup}>
          <span className={styles.fieldLabel}>Effect</span>
          <select
            value={step.effect}
            aria-label={`Step ${index + 1} effect`}
            className={`${styles.selectInput} ${EFFECT_BADGE_CLASS[step.effect]}`}
            onChange={(e) =>
              onUpdate(step.id, { effect: e.target.value as AnimationEffectType })
            }
          >
            {(Object.keys(EFFECT_LABELS) as AnimationEffectType[]).map((eff) => (
              <option key={eff} value={eff}>
                {EFFECT_LABELS[eff]}
              </option>
            ))}
          </select>
        </label>

        <label className={styles.fieldGroup}>
          <span className={styles.fieldLabel}>Start</span>
          <select
            value={step.startMode}
            aria-label={`Step ${index + 1} start option`}
            className={styles.selectInput}
            onChange={(e) =>
              onUpdate(step.id, { startMode: e.target.value as AnimationStartMode })
            }
          >
            {(Object.keys(START_MODE_LABELS) as AnimationStartMode[]).map((mode) => (
              <option key={mode} value={mode}>
                {START_MODE_LABELS[mode]}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Duration + Delay + Preview & Reorder */}
      <div className={styles.stepBottomRow}>
        <label className={styles.numLabel}>
          <span>Dur(s)</span>
          <input
            type="number"
            min={0.1}
            max={15}
            step={0.1}
            value={durationSec}
            aria-label={`Step ${index + 1} duration seconds`}
            className={styles.numInput}
            onChange={(e) => {
              const val = Number(e.target.value);
              if (Number.isFinite(val)) {
                onUpdate(step.id, { durationMs: Math.round(val * 1000) });
              }
            }}
          />
        </label>

        <label className={styles.numLabel}>
          <span>Delay</span>
          <input
            type="number"
            min={0}
            max={15}
            step={0.1}
            value={delaySec}
            aria-label={`Step ${index + 1} delay seconds`}
            className={styles.numInput}
            onChange={(e) => {
              const val = Number(e.target.value);
              if (Number.isFinite(val)) {
                onUpdate(step.id, { delayMs: Math.round(val * 1000) });
              }
            }}
          />
        </label>

        <button
          type="button"
          role="switch"
          aria-checked={Boolean(step.returnToOrigin)}
          aria-label={`Step ${index + 1} return at end`}
          className={`${styles.returnToggleLabel} ${
            step.returnToOrigin ? styles.returnToggleActive : ''
          }`}
          title="Smoothly undo/return effect at end"
          onClick={() => onUpdate(step.id, { returnToOrigin: !step.returnToOrigin })}
        >
          <span aria-hidden="true">{step.returnToOrigin ? '✓' : '↺'}</span>
          <span>Return</span>
        </button>

        <div className={styles.stepActionGroup}>
          <button
            type="button"
            className={styles.stepMiniBtn}
            onClick={() => onPreviewStep(step.id)}
            aria-label={`Preview step ${index + 1}`}
            title="Preview this step"
          >
            ▶
          </button>
          <button
            type="button"
            className={styles.stepMiniBtn}
            disabled={index === 0}
            onClick={() => onMoveIndex(index, index - 1)}
            aria-label={`Move step ${index + 1} up`}
            title="Move up"
          >
            ↑
          </button>
          <button
            type="button"
            className={styles.stepMiniBtn}
            disabled={index === totalSteps - 1}
            onClick={() => onMoveIndex(index, index + 1)}
            aria-label={`Move step ${index + 1} down`}
            title="Move down"
          >
            ↓
          </button>
        </div>
      </div>

      {step.effect === 'movePath' ? (
        <div className={styles.motionPathBox}>
          <div className={styles.motionPathHead}>
            <span className={styles.fieldLabel}>Motion Path</span>
            <button
              type="button"
              className={`${styles.pathToggleBtn} ${isPathActive ? styles.pathBtnActive : ''}`}
              onClick={() => onFocusPathStep(step.id)}
            >
              {isPathActive ? 'Editing on Canvas' : 'Edit Handles'}
            </button>
          </div>
          <div className={styles.pathBtnRow}>
            {(Object.keys(PRESET_PATH_LABELS) as PresetMotionPathName[]).map((preset) => {
              const active =
                step.motionPath?.kind === 'preset' &&
                step.motionPath.presetName === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  className={`${styles.pathChipBtn} ${active ? styles.pathBtnActive : ''}`}
                  onClick={() => {
                    onFocusPathStep(step.id);
                    onUpdate(step.id, { motionPath: buildPresetMotionPath(preset) });
                  }}
                >
                  {PRESET_PATH_LABELS[preset]}
                </button>
              );
            })}
          </div>
          <div className={styles.pathCreateRow}>
            <button
              type="button"
              className={`${styles.pathDrawBtn} ${
                pathCreationMode?.stepId === step.id && pathCreationMode.kind === 'pen'
                  ? styles.pathBtnActive
                  : ''
              }`}
              onClick={() => onStartPathCreation(step.id, 'pen')}
            >
              ✎ Pen Path
            </button>
            <button
              type="button"
              className={`${styles.pathDrawBtn} ${
                pathCreationMode?.stepId === step.id &&
                pathCreationMode.kind === 'freehand'
                  ? styles.pathBtnActive
                  : ''
              }`}
              onClick={() => onStartPathCreation(step.id, 'freehand')}
            >
              〰 Draw Route
            </button>
          </div>
        </div>
      ) : null}
    </li>
  );
}
