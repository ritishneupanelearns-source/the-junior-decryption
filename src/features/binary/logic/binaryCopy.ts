import type { ModeOption } from '../../../shared';
import type { BinaryMode } from '../logic/binaryChallenges';

export const BINARY_COPY = {
  pageTitle: 'Learn Binary',
  pageSubtitle: 'Flip the 8 switches to speak the secret language of computers!',
  whyTitle: 'Why does Binary matter?',
  whyMessage:
    'Inside every computer, phone, and game console are millions of tiny switches. A switch can only be OFF (0) or ON (1). Lining up 8 switches lets computers count, store letters, and draw pictures!',
  masteryTitle: 'Binary Master Unlocked!',
  masteryMessage:
    'Awesome job! You cracked 6 binary puzzles. Ready to test Morse Code or upcoming Logic Gates next!',
} as const;

export const BINARY_MODE_OPTIONS: readonly ModeOption<BinaryMode>[] = [
  {
    id: 'explore',
    label: '1. Explore Mode',
    shortHint: 'Free play',
    hoverSummary: 'Explore binary and try things out!',
  },
  {
    id: 'build',
    label: '2. Make Binary Number',
    shortHint: 'Decimal ↔ switches',
    hoverSummary: 'Convert a decimal to binary or vice versa using the switches!',
  },
  {
    id: 'decode',
    label: '3. Decode Binary',
    shortHint: 'Quiz & solve',
    hoverSummary:
      'Get questions and try to solve them converting binary to decimal and vice versa!',
  },
];

export const BINARY_MODE_INSTRUCTIONS: Record<
  BinaryMode,
  { heading: string; steps: readonly string[] }
> = {
  explore: {
    heading: 'How Explore Mode Works',
    steps: [
      'Each switch doubles right-to-left (1, 2, 4, 8, 16, 32, 64, 128).',
      'Click switches (green = 1, red = 0) or press keys 1–8 (R resets all).',
      'Type any decimal (0–255) or 0s/1s below and watch the Monitor react live!',
    ],
  },
  build: {
    heading: 'How Make Binary Number Works',
    steps: [
      'Check the target decimal number in Mission Control below.',
      'Flip switches ON until their place values add up to the target.',
      'Need a clue? Click "Need a Hint?" or try the 60s Speed Mode!',
    ],
  },
  decode: {
    heading: 'How Decode Binary Works',
    steps: [
      'Watch the mission prompt: it asks Binary → Decimal OR Decimal → Binary!',
      'Add only the glowing GREEN (1) switches, or type 8-bit 0s and 1s for a decimal.',
      'Type your answer in the box below and press Check Answer!',
    ],
  },
};

export const BINARY_FUN_FACTS: readonly string[] = [
  'Modern binary was formalized by Gottfried Wilhelm Leibniz in 1679 — centuries before electronic computers existed!',
  'Computers store every photo, song, and emoji as long streams of 0s and 1s (8 bits = 1 byte = numbers 0 to 255).',
  'ASCII uses binary bytes for letters: 65 (01000001) is capital "A", and 97 (01100001) is lowercase "a"!',
  'Why powers of 2? Starting at 1 and doubling (1, 2, 4, 8, 16, 32, 64, 128) guarantees EVERY number 0–255 has one unique switch combo!',
  'In computers, ON means a tiny burst of electricity and OFF means zero voltage — making switches fast and reliable!',
];
