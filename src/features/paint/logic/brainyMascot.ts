import type { BrainyAssetKey } from '../../../shared/assets/brainyAssets';
import type { BrainyPaintTool } from './brainyPaintLogic';

export type BrainyMood =
  'wave' | 'idle' | 'draw' | 'cheer' | 'curious' | 'oops' | 'giggle';

export interface BrainyMoodMeta {
  readonly asset: BrainyAssetKey;
  readonly ariaLabel: string;
}

export const BRAINY_MOOD_META: Record<BrainyMood, BrainyMoodMeta> = {
  wave: {
    asset: 'brainyWave',
    ariaLabel: 'Brainy waving hello to you',
  },
  idle: {
    asset: 'brainyThumbsUp',
    ariaLabel: 'Brainy cheering you on',
  },
  draw: {
    asset: 'brainyThumbsUp',
    ariaLabel: 'Brainy dancing while you draw',
  },
  cheer: {
    asset: 'brainyPinkIdea',
    ariaLabel: 'Brainy celebrating your artwork',
  },
  curious: {
    asset: 'brainyPoint',
    ariaLabel: 'Brainy looking curiously at your tool',
  },
  oops: {
    asset: 'brainyPoint',
    ariaLabel: 'Brainy helping you try again',
  },
  giggle: {
    asset: 'brainyWave',
    ariaLabel: 'Brainy giggling happily',
  },
};

export const TOOL_REACTIONS: Partial<Record<BrainyPaintTool, string>> = {
  spray: 'Pssssh! Spray away!',
  pencil: 'Let’s sketch something neat!',
  brush: 'Ooh, smooth paint!',
  pen: 'Bendy magic curves!',
  fill: 'Splash time!',
  picker: 'Oooh, spy a color!',
  lasso: 'Lasso it and move it!',
  select: 'Box it up to slide!',
  star: 'Tap to pop a star!',
  words: 'Tap to write your story!',
  eraser: 'Tidy up gently!',
  zoom: 'Look super close!',
};

export const CHEER_MESSAGES: readonly string[] = [
  'Whoa, that looks awesome!',
  'Ooh, so creative!',
  'Gold star art right there!',
  'Yay! Keep going, artist!',
  'I love what you made!',
];

export const TAP_BRAINY_MESSAGES: readonly string[] = [
  'Hehe! You’re doing great!',
  'Hi friend! I love your art!',
  'High five, little artist!',
  'Ooh, what color is next?',
  'This desk feels so cozy!',
];

export function pickFromList(list: readonly string[], index: number): string {
  return list[Math.abs(index) % list.length] ?? list[0] ?? 'Have fun drawing!';
}
