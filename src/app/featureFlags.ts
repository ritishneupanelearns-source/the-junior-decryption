/**
 * Central feature flags. Unfinished modules stay hidden until completed
 * and verified end-to-end (tracked in KNOWN_GAPS.md).
 */
export const featureFlags = {
  binary: true,
  morse: true,
  passwordLabs: true,
  clockCompass: false, // TODO(MOD-002): Build interactive analog clock and compass trainer.
  logicGates: false, // TODO(MOD-003): Build AND/OR/NOT/NAND/NOR/XOR gate sandbox & puzzles.
  typing: false, // TODO(MOD-004): Build guided 5th-grader typing lessons.
  paintStudio: true,
  pomodoroTimer: true,
} as const;

export type FeatureFlagKey = keyof typeof featureFlags;
