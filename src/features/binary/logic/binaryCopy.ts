import type { BinaryMode } from './binaryChallenges';

export const BINARY_COPY = {
  pageTitle: 'Learn Binary',
  pageSubtitle: 'Flip the 8 switches to speak the secret language of computers!',
  whyTitle: 'Why does Binary matter?',
  whyMessage:
    'Inside every computer, phone, and game console are millions of tiny switches. A switch can only be OFF (0) or ON (1). Lining up 8 switches lets computers count, store letters, and draw pictures!',
  masteryTitle: 'Binary Master Unlocked!',
  masteryMessage:
    'Awesome job! You cracked 6 binary puzzles. Next up in your journey: Logic Gates — where you’ll use 0s and 1s to build smart computer brains!',
} as const;

export const BINARY_MODE_INSTRUCTIONS: Record<
  BinaryMode,
  { heading: string; steps: readonly string[] }
> = {
  explore: {
    heading: 'How Explore Mode Works',
    steps: [
      'Each switch doubles as you follow the arrow (1, 2, 4, 8, 16, 32, 64, 128).',
      'Click switches (green = 1, red = 0) or press keys 1–8 on your keyboard (R resets all).',
      'Or type any decimal number (0–255) or 0s and 1s below and watch the Monitor animate!',
    ],
  },
  build: {
    heading: 'How Build Number Works',
    steps: [
      'Check the target number in the Mission box below the switches.',
      'Flip switches until their numbers add up to the target.',
      'Stuck? Click "Need a Hint?" for a clue, or try 60s Speed Mode once you feel confident!',
    ],
  },
  decode: {
    heading: 'How Decode Binary Works',
    steps: [
      'Look only at the glowing GREEN (1) switches — skip the red (0) ones.',
      'Add the values under each GREEN switch.',
      'Type the total decimal number in the box below and click "Check Answer"!',
    ],
  },
};
