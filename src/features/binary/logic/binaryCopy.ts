import type { ModeOption } from '../../../shared';
import type { BinaryMode } from '../logic/binaryChallenges';

export const BINARY_COPY = {
  pageTitle: 'Learn Binary',
  whyTitle: 'Why does Binary matter?',
  whyMessage:
    'Inside every computer, phone, and game console are millions of tiny switches. A switch can only be OFF (0) or ON (1). Lining up 8 switches lets computers count, store letters, and draw pictures!',
  masteryTitle: 'Binary Master Unlocked!',
  masteryMessage: 'Awesome job! You cracked 6 binary puzzles. Try Morse Code next!',
} as const;

export const BINARY_MODE_OPTIONS: readonly ModeOption<BinaryMode>[] = [
  {
    id: 'explore',
    label: '1. Explore',
    shortHint: 'Try things out',
    hoverSummary: 'Explore binary and try things out!',
  },
  {
    id: 'build',
    label: '2. Make',
    shortHint: 'Flip switches',
    hoverSummary: 'Convert a decimal to binary or vice versa using the switches!',
  },
  {
    id: 'decode',
    label: '3. Decode',
    shortHint: 'Solve puzzles',
    hoverSummary:
      'Get questions and try to solve them converting binary to decimal and vice versa!',
  },
];

export const BINARY_MODE_INSTRUCTIONS: Record<
  BinaryMode,
  { oneLiner: string; heading: string; steps: readonly string[] }
> = {
  explore: {
    oneLiner: 'Flip switches ON (1) from the right side to add numbers together.',
    heading: 'How Explore Mode Works',
    steps: [
      'Each switch doubles from right to left (1, 2, 4, 8, 16, 32, 64, 128).',
      'Click or tap switches (green = 1 ON, grey = 0 OFF), or press keys 1–8 from the right.',
      'Open "More" below if you want to type a decimal or binary number directly.',
    ],
  },
  build: {
    oneLiner: 'Flip the switches ON so their green numbers add up to the target!',
    heading: 'How Make Mode Works',
    steps: [
      'Check the target number shown in Mission Control.',
      'Flip switches ON until the sum above the switches matches the target.',
      'Stuck? Click "Hint", or open "More" for 8-bit difficulty and a 60s timer.',
    ],
  },
  decode: {
    oneLiner: 'Add the green ON switches (or convert the decimal) and type your answer!',
    heading: 'How Decode Mode Works',
    steps: [
      'When switches are shown, add the values under each green ON (1) switch.',
      'When a decimal target is shown, type its 0s and 1s binary code.',
      'Type your answer and press Check!',
    ],
  },
};

export const BINARY_FUN_FACTS: readonly string[] = [
  'Modern binary was formalized by Gottfried Wilhelm Leibniz in 1679 — centuries before electronic computers existed!',
  'Computers store every photo, song, and emoji as streams of 0s and 1s (8 bits = 1 byte = numbers 0 to 255).',
  'ASCII uses binary bytes for letters: 65 (01000001) is capital "A", and 97 (01100001) is lowercase "a"!',
  'Doubling from 1 (1, 2, 4, 8, 16, 32, 64, 128) guarantees EVERY number 0–255 has one unique switch combo!',
  'Inside chips, ON (1) means a tiny burst of electricity and OFF (0) means zero voltage.',
];
