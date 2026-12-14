import {
  bitsToDecimal,
  decimalToBits,
  getActivePlaceValues,
  type BitValue,
} from './binaryMath';

export type BinaryMode = 'explore' | 'build' | 'decode';
export type ChallengeTier = 'starter-4bit' | 'full-8bit';
export type DecodeDirection = 'binary-to-decimal' | 'decimal-to-binary';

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
  let pool: readonly number[];
  switch (tier) {
    case 'starter-4bit':
      pool = STARTER_TARGETS;
      break;
    case 'full-8bit':
      pool = FULL_TARGETS;
      break;
  }
  const candidates = pool.filter((n) => n !== previousTarget);
  const index = Math.floor(randomFn() * candidates.length);
  return candidates[index] ?? pool[0] ?? 1;
}

export function getTierLabel(tier: ChallengeTier): string {
  switch (tier) {
    case 'starter-4bit':
      return 'Starter (4 Switches • 1 to 15)';
    case 'full-8bit':
      return 'Explorer (All 8 Switches • 16 to 255)';
  }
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

export function buildDecodeHint(
  puzzleBits: readonly BitValue[],
  guess: number,
  direction: DecodeDirection = 'binary-to-decimal',
): string {
  const actual = bitsToDecimal(puzzleBits);
  const activeTerms = getActivePlaceValues(puzzleBits);

  switch (direction) {
    case 'decimal-to-binary': {
      const bitStr = puzzleBits.join('');
      if (guess === actual) {
        return `Spot on! ${actual} = ${bitStr}.`;
      }
      return `Not quite! Split ${actual} into switch powers of 2: ${activeTerms.join(' + ')}. Flip those places to 1!`;
    }
    case 'binary-to-decimal': {
      if (guess === actual) {
        return `Spot on! ${activeTerms.join(' + ')} = ${actual}.`;
      }
      if (activeTerms.length === 0) {
        return 'Look closely: all switches are red (0), so the total is 0.';
      }
      return `Not quite ${guess}. Add only the GREEN switches: ${activeTerms.join(' + ')} = ?`;
    }
  }
}

export function buildChallengeState(
  tier: ChallengeTier,
  previousTarget: number | null,
  solvedCount: number = 0,
  randomFn: () => number = Math.random,
): { targetNumber: number; puzzleBits: BitValue[]; decodeDirection: DecodeDirection } {
  const targetNumber = pickNextTarget(tier, previousTarget, randomFn);
  // Alternate between Binary->Decimal and Decimal->Binary after puzzle #1
  const decodeDirection: DecodeDirection =
    solvedCount % 2 === 1 ? 'decimal-to-binary' : 'binary-to-decimal';
  return {
    targetNumber,
    puzzleBits: decimalToBits(targetNumber),
    decodeDirection,
  };
}
