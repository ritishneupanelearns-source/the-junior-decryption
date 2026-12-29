import { Layers } from 'lucide-react';
import type { SceneSnapshot } from '../logic/paintTypes';
import { EFFECT_LABELS, type TimelineSchedule } from '../logic/timelineEvaluator';
import { ObjectThumbnail } from './ObjectThumbnail';
import styles from './AnimationTimelineDrawer.module.css';

interface AnimationTimelineDrawerProps {
  scene: SceneSnapshot;
  schedule: TimelineSchedule;
  playheadMs: number;
  onionSkinEnabled: boolean;
  onionFrameCount: number;
  activePlayingStepIds: readonly string[];
  onChangePlayhead: (ms: number) => void;
  onToggleOnionSkin: () => void;
  onChangeOnionCount: (count: number) => void;
  onPreviewStep: (stepId: string) => void;
  onPlayAll: () => void;
  onClose: () => void;
}

const START_MODE_CLASS = {
  onClick: 'barOnClick',
  withPrevious: 'barWithPrev',
  afterPrevious: 'barAfterPrev',
} as const;

export function AnimationTimelineDrawer({
  scene,
  schedule,
  playheadMs,
  onionSkinEnabled,
  onionFrameCount,
  activePlayingStepIds,
  onChangePlayhead,
  onToggleOnionSkin,
  onChangeOnionCount,
  onPreviewStep,
  onPlayAll,
  onClose,
}: AnimationTimelineDrawerProps) {
  const totalMs = Math.max(2000, schedule.totalDurationMs);
  const tickCount = Math.max(2, Math.ceil(totalMs / 1000));
  const ticks = Array.from({ length: tickCount + 1 }, (_, i) => i);
  const clampedPlayhead = Math.max(0, Math.min(totalMs, playheadMs));
  const playheadPct = (clampedPlayhead / totalMs) * 100;

  return (
    <section className={styles.drawer} aria-label="Animation timeline drawer">
      <div className={styles.drawerHeader}>
        <div className={styles.headerLeft}>
          <strong className={styles.drawerTitle}>Animation Timeline</strong>
          <span className={styles.durationPill}>
            {(clampedPlayhead / 1000).toFixed(1)}s /{' '}
            {(schedule.totalDurationMs / 1000).toFixed(1)}s
          </span>
        </div>

        <div className={styles.headerActions}>
          <button
            type="button"
            className={`${styles.onionBtn} ${onionSkinEnabled ? styles.onionBtnActive : ''}`}
            onClick={onToggleOnionSkin}
            aria-pressed={onionSkinEnabled}
            title="Show before/after ghost poses for smooth spacing"
          >
            <Layers size={15} aria-hidden="true" />
            <span>Onion</span>
          </button>

          {onionSkinEnabled ? (
            <select
              aria-label="Onion skin frames"
              value={onionFrameCount}
              onChange={(e) => onChangeOnionCount(Number(e.target.value))}
              className={styles.onionSelect}
            >
              <option value={1}>±1 ghost</option>
              <option value={2}>±2 ghosts</option>
              <option value={3}>±3 ghosts</option>
            </select>
          ) : null}

          <button
            type="button"
            className={styles.playMiniBtn}
            disabled={schedule.windows.length === 0}
            onClick={onPlayAll}
          >
            ▶ Play Timeline
          </button>
          <button
            type="button"
            className={styles.closeMiniBtn}
            onClick={onClose}
            aria-label="Close timeline"
          >
            ✕
          </button>
        </div>
      </div>

      {schedule.windows.length === 0 ? (
        <p className={styles.emptyTimelineNote}>
          No animation tracks yet. Pick a layer or group and add an effect to see blocks
          and scrub onion frames on the timeline!
        </p>
      ) : (
        <div className={styles.trackBoard}>
          {/* Playhead scrubber row */}
          <div className={styles.scrubberRow}>
            <span className={styles.labelCol}>Playhead Scrub</span>
            <input
              type="range"
              min={0}
              max={totalMs}
              step={20}
              value={clampedPlayhead}
              aria-label="Timeline playhead scrubber"
              onChange={(e) => onChangePlayhead(Number(e.target.value))}
              className={styles.scrubberRange}
            />
          </div>

          {/* Ruler row */}
          <div className={styles.rulerRow} aria-hidden="true">
            <div className={styles.labelCol}>Layer &amp; Effect</div>
            <div className={styles.rulerLane}>
              {ticks.map((sec, idx) => (
                <span
                  key={sec}
                  className={`${styles.tickMark} ${
                    idx === 0 ? styles.tickMarkFirst : ''
                  } ${idx === ticks.length - 1 ? styles.tickMarkLast : ''}`}
                  style={{ left: `${(sec * 1000 * 100) / totalMs}%` }}
                >
                  {sec}s
                </span>
              ))}
            </div>
          </div>

          {/* Tracks */}
          <div className={styles.trackList}>
            {schedule.windows.map((win) => {
              const target = scene.objectsById[win.step.targetId];
              const leftPct = (win.startMs / totalMs) * 100;
              const widthPct = Math.max(4, ((win.endMs - win.startMs) / totalMs) * 100);
              const barStyle = styles[START_MODE_CLASS[win.step.startMode]];
              const isNow = activePlayingStepIds.includes(win.step.id);

              return (
                <div key={win.step.id} className={styles.trackRow}>
                  <button
                    type="button"
                    className={styles.trackLabelBtn}
                    onClick={() => onPreviewStep(win.step.id)}
                    title="Click to preview this step"
                  >
                    <span className={styles.stepNum}>#{win.index + 1}</span>
                    {target ? <ObjectThumbnail object={target} /> : null}
                    <span className={styles.trackName}>
                      {target?.name ?? 'Layer'} · {EFFECT_LABELS[win.step.effect]}
                    </span>
                  </button>

                  <div className={styles.trackLane}>
                    <div
                      className={styles.playheadNeedle}
                      style={{ left: `${playheadPct}%` }}
                      aria-hidden="true"
                    />
                    <button
                      type="button"
                      className={`${styles.timelineBar} ${barStyle} ${
                        isNow ? styles.timelineBarPlaying : ''
                      }`}
                      style={{
                        left: `${leftPct}%`,
                        width: `${widthPct}%`,
                      }}
                      onClick={() => onPreviewStep(win.step.id)}
                      aria-label={`Timeline step ${win.index + 1}: ${
                        target?.name ?? 'Layer'
                      } ${EFFECT_LABELS[win.step.effect]} (${(
                        win.step.durationMs / 1000
                      ).toFixed(1)}s)`}
                    >
                      <span className={styles.barLabel}>
                        {(win.step.durationMs / 1000).toFixed(1)}s
                        {win.step.returnToOrigin ? ' ↺' : ''}
                        {win.step.startMode === 'onClick'
                          ? ` · Cue ${win.cueIndex + 1}`
                          : ''}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
