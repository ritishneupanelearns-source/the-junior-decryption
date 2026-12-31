import type { BitValue } from './binaryMath';

export type BinaryLabMode = 'story' | 'lab' | 'quiz';
export type BitWidth = 4 | 8;

export interface StoryStep {
  readonly id: string;
  readonly visibleCount: 1 | 2 | 3 | 4 | 8;
  readonly target: number | null;
  readonly goal: string;
  readonly say: string;
  readonly hint: string;
  readonly win: string;
  readonly quiz?: boolean;
  readonly presetQuizBits?: readonly number[];
  readonly quizChoices?: readonly number[];
}

export const ALL_PLACE_VALUES = [128, 64, 32, 16, 8, 4, 2, 1] as const;

export const SWITCH_COLORS: Record<number, string> = {
  1: '#F5A623', // Warm Amber
  2: '#EF6062', // Coral Red
  4: '#8E6BAB', // Soft Purple
  8: '#2F80DE', // Bright Blue
  16: '#1BA2A8', // Teal
  32: '#4CAF50', // Leaf Green
  64: '#F58A1F', // Tangerine
  128: '#D6336C', // Vivid Magenta (distinct from 8's blue)
};

export function getSwitchColor(value: number): string {
  return SWITCH_COLORS[value] ?? '#1BA2A8';
}

export const STORY_STEPS: readonly StoryStep[] = [
  {
    id: 'make-1',
    visibleCount: 1,
    target: 1,
    goal: 'Make 1',
    say: 'Hi, I’m Brainy! Fill the empty circle. Tap the 1 light!',
    hint: 'Tap the light with 1 dot once.',
    win: 'Yay! ON means 1, and this light drops 1 dot!',
  },
  {
    id: 'make-2',
    visibleCount: 2,
    target: 2,
    goal: 'Make 2',
    say: 'A new light! Double 1 is 2. Fill both circles!',
    hint: 'Turn only the 2 light ON.',
    win: 'Awesome! In binary we write 2 as 10!',
  },
  {
    id: 'make-3',
    visibleCount: 2,
    target: 3,
    goal: 'Make 3',
    say: 'No single light gives 3! Can two lights team up?',
    hint: 'Try turning ON both 2 and 1!',
    win: 'Great teamwork! 2 + 1 = 3. Every ON light adds its dots!',
  },
  {
    id: 'make-5',
    visibleCount: 3,
    target: 5,
    goal: 'Make 5',
    say: 'Meet 4 — double 2! Fill all 5 circles.',
    hint: 'Start with 4. How many more dots do you need?',
    win: '4 + 1 = 5! The 2 stays OFF, so the code is 101!',
  },
  {
    id: 'make-10',
    visibleCount: 4,
    target: 10,
    goal: 'Make 10',
    say: 'Meet 8 — double 4! Try the biggest light first.',
    hint: '8 fits inside 10. Turn on 2 more!',
    win: '8 + 2 = 10! You just built 1010!',
  },
  {
    id: 'make-13',
    visibleCount: 4,
    target: 13,
    goal: 'Make 13',
    say: 'Big puzzle! Can you fill all 13 circles?',
    hint: '8 plus 4 is 12… then just 1 more!',
    win: '8 + 4 + 1 = 13! You are a binary wizard!',
  },
  {
    id: 'quiz-6',
    visibleCount: 4,
    target: 6,
    goal: 'What number is this?',
    quiz: true,
    presetQuizBits: [4, 2],
    quizChoices: [4, 6, 12],
    say: 'I flipped some lights ON. What number did I make?',
    hint: 'Add only the glowing yellow lights that say ON!',
    win: 'Yes! 4 + 2 = 6! You can read real binary!',
  },
  {
    id: 'free-8bit',
    visibleCount: 8,
    target: null,
    goal: 'All 8 lights unlocked!',
    say: 'Whoa! Now you have ALL 8 lights (up to 255). Make your age or try 65 for letter A!',
    hint: 'Turn ALL 8 lights ON to see the biggest number: 255!',
    win: 'You mastered Brainy’s Binary Machine!',
  },
];

export const BINARY_PRESETS: readonly { label: string; value: number }[] = [
  { label: '5', value: 5 },
  { label: 'Age 7', value: 7 },
  { label: '10', value: 10 },
  { label: '42', value: 42 },
  { label: 'Letter A (65)', value: 65 },
  { label: 'MAX 255', value: 255 },
];

export function getVisibleValues(count: number): readonly number[] {
  const clamped = Math.max(1, Math.min(8, Math.round(count)));
  return ALL_PLACE_VALUES.slice(8 - clamped);
}

export function getKeyLabelFromRight(value: number): number {
  const idx = ALL_PLACE_VALUES.indexOf(value as (typeof ALL_PLACE_VALUES)[number]);
  return idx >= 0 ? 8 - idx : 0;
}

export function getDotSize(totalDots: number): number {
  if (totalDots <= 12) return 38;
  if (totalDots <= 24) return 26;
  if (totalDots <= 48) return 18;
  if (totalDots <= 96) return 13;
  return 9;
}

/**
 * Finds the leftmost switch that disagrees with the greedy binary representation
 * of `target`, so Brainy's bouncing "Tap me" arrow always gives the clearest next move.
 */
export function getNextGuideSwitch(
  visibleValues: readonly number[],
  bits: readonly BitValue[],
  target: number | null,
): number | null {
  if (target === null || target <= 0) return null;
  let remaining = target;
  const needed = new Set<number>();
  for (const v of visibleValues) {
    if (v <= remaining) {
      needed.add(v);
      remaining -= v;
    }
  }
  for (const v of visibleValues) {
    const idx = ALL_PLACE_VALUES.indexOf(v as (typeof ALL_PLACE_VALUES)[number]);
    const isOn = bits[idx] === 1;
    if (needed.has(v) !== isOn) {
      return v;
    }
  }
  return null;
}

export function getSecretLetterHint(value: number): string | null {
  if (value >= 65 && value <= 90) {
    return `Secret computer letter: "${String.fromCharCode(value)}"!`;
  }
  if (value >= 97 && value <= 122) {
    return `Secret lowercase letter: "${String.fromCharCode(value)}"!`;
  }
  return null;
}

export function getQuizChoices(answer: number, maxVal: number): number[] {
  const candidates = new Set<number>([answer]);
  const offsets = [2, -2, 4, -4, 1, 8, -1, 3];
  for (const off of offsets) {
    if (candidates.size >= 3) break;
    const next = answer + off;
    if (next > 0 && next <= maxVal && next !== answer) {
      candidates.add(next);
    }
  }
  return Array.from(candidates).sort((a, b) => a - b);
}

export function pickRandomQuizTarget(
  bitWidth: BitWidth,
  previous: number | null,
  seed = Math.random(),
): number {
  const max = bitWidth === 4 ? 14 : 63;
  const min = bitWidth === 4 ? 2 : 5;
  let candidate = min + Math.floor(seed * (max - min + 1));
  if (candidate === previous) {
    candidate = candidate >= max ? min : candidate + 1;
  }
  return candidate;
}

export function getFreePlayMessage(total: number, bitWidth: BitWidth): string {
  if (total === 0) {
    return bitWidth === 8
      ? 'Flip any of the 8 lights! Every switch doubles the one on its right.'
      : 'Flip any light ON to drop colored dots into the tray!';
  }
  if (total === 255) {
    return 'MAX BYTE! All 8 lights ON = 255! Biggest number for 8 switches!';
  }
  const letter = getSecretLetterHint(total);
  if (letter) {
    return `That’s ${total}! ${letter}`;
  }
  if ((total & (total - 1)) === 0) {
    return `${total} is a power of 2 — only ONE switch needed!`;
  }
  return `You built ${total}! Hover a switch to glow its matching dots.`;
}
