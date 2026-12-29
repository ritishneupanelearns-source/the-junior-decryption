import { describe, expect, it } from 'vitest';
import type { AnimationStep, SceneSnapshot, ShapeObject } from '../logic/paintTypes';
import { createDefaultTransform } from '../logic/sceneGeometry';
import {
  buildDefaultMotionPath,
  buildOnionGhostFrames,
  computeTimelineSchedule,
  evaluateSceneAt,
  evaluateSingleStepAt,
} from '../logic/timelineEvaluator';

function makeBox(id: string, x: number, y: number): ShapeObject {
  return {
    id,
    name: id,
    type: 'shape',
    shapeKind: 'rect',
    parentId: null,
    width: 60,
    height: 40,
    transform: createDefaultTransform(x, y),
    style: { stroke: '#21103d', strokeWidth: 2, fill: '#c4a6fa', brushKind: 'solid' },
  };
}

describe('timelineEvaluator', () => {
  it('computes PowerPoint-style windows for On click, With previous, and After previous', () => {
    const steps: AnimationStep[] = [
      {
        id: 's1',
        targetId: 'car1',
        effect: 'movePath',
        startMode: 'onClick',
        durationMs: 1000,
        delayMs: 0,
        motionPath: buildDefaultMotionPath(),
      },
      {
        id: 's2',
        targetId: 'car1',
        effect: 'shrink',
        startMode: 'withPrevious',
        durationMs: 1000,
        delayMs: 200,
      },
      {
        id: 's3',
        targetId: 'light',
        effect: 'fadeIn',
        startMode: 'afterPrevious',
        durationMs: 500,
        delayMs: 100,
      },
      {
        id: 's4',
        targetId: 'car2',
        effect: 'grow',
        startMode: 'onClick',
        durationMs: 800,
        delayMs: 0,
      },
    ];

    const schedule = computeTimelineSchedule(steps, 1000);
    expect(schedule.windows[0]).toMatchObject({ cueIndex: 0, startMs: 0, endMs: 1000 });
    expect(schedule.windows[1]).toMatchObject({ cueIndex: 0, startMs: 200, endMs: 1200 });
    expect(schedule.windows[2]).toMatchObject({
      cueIndex: 0,
      startMs: 1300,
      endMs: 1800,
    });
    // Second On click cue waits 1000ms after cue 0 finishes (1800 + 1000 = 2800)
    expect(schedule.windows[3]).toMatchObject({
      cueIndex: 1,
      startMs: 2800,
      endMs: 3600,
    });
    expect(schedule.totalDurationMs).toBe(3600);
  });

  it('hides fadeIn targets before cue starts and composes combined move + shrink effects', () => {
    const scene: SceneSnapshot = {
      objectsById: {
        car1: makeBox('car1', 100, 200),
        light: makeBox('light', 400, 120),
      },
      rootIds: ['car1', 'light'],
      animations: [
        {
          id: 's1',
          targetId: 'car1',
          effect: 'movePath',
          startMode: 'onClick',
          durationMs: 1000,
          delayMs: 0,
          motionPath: buildDefaultMotionPath(),
        },
        {
          id: 's2',
          targetId: 'car1',
          effect: 'shrink',
          startMode: 'withPrevious',
          durationMs: 1000,
          delayMs: 0,
        },
        {
          id: 's3',
          targetId: 'light',
          effect: 'fadeIn',
          startMode: 'afterPrevious',
          durationMs: 500,
          delayMs: 0,
        },
      ],
    };

    // At t=0: light must start hidden (opacity 0), car1 at origin
    const atStart = evaluateSceneAt(scene, 0);
    expect(atStart.overrides.light?.opacity).toBe(0);
    expect(atStart.overrides.car1?.x).toBe(100);

    // At t=500ms: car1 moved halfway (+100px along default 200px line) and shrunk partway
    const atMid = evaluateSceneAt(scene, 500);
    expect(atMid.overrides.car1?.x).toBeCloseTo(200, 4);
    expect(atMid.overrides.car1?.scaleX).toBeCloseTo(0.725, 4);
    expect(atMid.overrides.light?.opacity).toBe(0);

    // At t=1500ms: car1 finished (300px, 0.45 scale) and light fully visible (opacity 1)
    const atEnd = evaluateSceneAt(scene, 1500);
    expect(atEnd.overrides.car1?.x).toBeCloseTo(300, 4);
    expect(atEnd.overrides.car1?.scaleX).toBeCloseTo(0.45, 4);
    expect(atEnd.overrides.light?.opacity).toBeCloseTo(1, 4);
  });

  it('evaluates single isolated step preview smoothly', () => {
    const scene: SceneSnapshot = {
      objectsById: { b1: makeBox('b1', 50, 50) },
      rootIds: ['b1'],
      animations: [],
    };
    const step: AnimationStep = {
      id: 'preview1',
      targetId: 'b1',
      effect: 'grow',
      startMode: 'onClick',
      durationMs: 1000,
      delayMs: 0,
    };
    const mid = evaluateSingleStepAt(scene, step, 500);
    expect(mid.b1?.scaleX).toBeCloseTo(1.225, 4);
  });

  it('evaluates reflect, glow, bounce, returnToOrigin round-trips, and onion frames', () => {
    const scene: SceneSnapshot = {
      objectsById: { b1: makeBox('b1', 100, 100) },
      rootIds: ['b1'],
      animations: [
        {
          id: 'r1',
          targetId: 'b1',
          effect: 'reflect',
          startMode: 'onClick',
          durationMs: 1000,
          delayMs: 0,
          returnToOrigin: true,
        },
        {
          id: 'g1',
          targetId: 'b1',
          effect: 'glow',
          startMode: 'afterPrevious',
          durationMs: 600,
          delayMs: 0,
        },
      ],
    };

    // Reflect with returnToOrigin hits -1 at mid (500ms) and returns cleanly to +1 at end (1000ms)
    expect(evaluateSceneAt(scene, 500).overrides.b1?.scaleX).toBeCloseTo(-1, 4);
    expect(evaluateSceneAt(scene, 1000).overrides.b1?.scaleX).toBeCloseTo(1, 4);

    // Glow activates glowById during g1 window
    expect(evaluateSceneAt(scene, 1300).glowById.b1).toBeGreaterThan(0.4);

    // Onion ghost frames capture past (purple) and future (emerald) poses cleanly
    const ghosts = buildOnionGhostFrames(scene, 500, 2, 200, 0);
    expect(ghosts.length).toBeGreaterThanOrEqual(3);
    expect(ghosts[0]?.tint).toBe('#7c3aed');
    expect(ghosts[ghosts.length - 1]?.tint).toBe('#059669');
  });
});
