# Known Gaps

This file tracks planned or unfinished modules that remain behind feature flags in `src/app/moduleRegistry.ts` per `Rules.md`.

| ID      | Feature         | What is missing                                                                  | Flag / Gate                           |
| ------- | --------------- | -------------------------------------------------------------------------------- | ------------------------------------- |
| MOD-002 | Clock & Compass | Interactive analog clock trainer and compass direction challenges.               | `featureFlags.clockCompass` (`false`) |
| MOD-003 | Logic Gates     | AND, OR, NOT, NAND, NOR, XOR interactive gate builder and truth-table puzzles.   | `featureFlags.logicGates` (`false`)   |
| MOD-004 | Typing Lesson   | Kid-friendly guided typing drills, accuracy/WPM feedback, and keyboard explorer. | `featureFlags.typing` (`false`)       |
