import {
  bitsToDecimal,
  decimalToBits,
  getActivePlaceValues,
  type BitValue,
} from './binaryMath';

export type BinaryMode = 'explore' | 'build' | 'decode';
export type ChallengeTier = 'starter-4bit' | 'full-8bit';

export const MASTERY_GOAL = 6;
export const STARTER_4BIT_MAX = 15;
export const FULL_8BIT_MIN = 16;
export const FULL_8BIT_MAX = 255;

/** Curated starter targets ensure kids meet powers of 2 and combinations early. */
const STARTER_TARGETS = [1, 2, 3, 5, 6, 9, 10, 12, 13, 15] as const;
const FULL_TARGETS = [17, 21, 34, 42, 65, 73, 99, 128, 135, 170, 200, 255] as const;

export function pickNextTarget(
  tier: ChallengeTier,
  previousTarget: number | null,
  randomFn: () => number = Math.random,
): number {
  const pool = tier === 'starter-4bit' ? STARTER_TARGETS : FULL_TARGETS;
  const candidates = pool.filter((n) => n !== previousTarget);
  const index = Math.floor(randomFn() * candidates.length);
  return candidates[index] ?? pool[0];
}

export function getTierLabel(tier: ChallengeTier): string {
  return tier === 'starter-4bit'
    ? 'Starter (4 Switches • 1 to 15)'
    : 'Explorer (All 8 Switches • 16 to 255)';
}

export function buildConversionHint(
  currentBits: readonly BitValue[],
  target: number,
): { status: 'correct' | 'too-high' | 'too-low'; message: string } {
  const current = bitsToDecimal(currentBits);
  if (current === target) {
    return {
      status: 'correct',
      message: `Boom! ${target} matched! Every switch adds up just right.`,
    };
  }
  if (current > target) {
    return {
      status: 'too-high',
      message: `You have ${current}, which is ${current - target} too high. Try flipping a bigger green switch OFF!`,
    };
  }
  const needed = target - current;
  return {
    status: 'too-low',
    message: `You have ${current}. You still need ${needed} more — try flipping a switch smaller than or equal to ${needed}.`,
  };
}

export function buildDecodeHint(puzzleBits: readonly BitValue[], guess: number): string {
  const actual = bitsToDecimal(puzzleBits);
  const activeTerms = getActivePlaceValues(puzzleBits);
  if (guess === actual) {
    return `Spot on! ${activeTerms.join(' + ')} = ${actual}.`;
  }
  if (activeTerms.length === 0) {
    return 'Look closely: all switches are red (0), so the total is 0.';
  }
  return `Not quite ${guess}. Add only the GREEN switches: ${activeTerms.join(' + ')} = ?`;
}

export function buildChallengeState(
  tier: ChallengeTier,
  previousTarget: number | null,
  randomFn: () => number = Math.random,
): { targetNumber: number; puzzleBits: BitValue[] } {
  const targetNumber = pickNextTarget(tier, previousTarget, randomFn);
  return {
    targetNumber,
    puzzleBits: decimalToBits(targetNumber),
  };
}
