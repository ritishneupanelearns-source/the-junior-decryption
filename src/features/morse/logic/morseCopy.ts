import type { ModeOption } from '../../../shared';
import type { MorseMode } from './morseChallenges';

export const MORSE_COPY = {
  pageTitle: 'Learn Morse Code',
  pageSubtitle:
    'Turn letters into rhythmic dots, dashes, flashing light, and real beeps!',
  masteryTitle: 'Morse Telegraph Pro!',
  masteryMessage:
    'You decoded and sent 6 Morse missions cleanly! Try faster speeds or test tricky words.',
} as const;

export const MORSE_MODE_OPTIONS: readonly ModeOption<MorseMode>[] = [
  {
    id: 'explore',
    label: '1. Explore Morse',
    shortHint: 'Type, tap & listen',
    hoverSummary: 'Type letters or tap dots & dashes to see live trees and hear beeps!',
  },
  {
    id: 'encode',
    label: '2. Make Morse Code',
    shortHint: 'Words to dots/dashes',
    hoverSummary: 'Convert a letter or word into dots and dashes using the chart!',
  },
  {
    id: 'decode',
    label: '3. Decode Signal',
    shortHint: 'Solve incoming lines',
    hoverSummary:
      'Read or listen to incoming Morse signals and decode the secret message!',
  },
];

export const MORSE_MODE_INSTRUCTIONS: Record<
  MorseMode,
  { heading: string; steps: readonly string[] }
> = {
  explore: {
    heading: 'How Explore Morse Works',
    steps: [
      'A Dot (•) is a quick 1-beat beep; a Dash (—) is a longer 3-beat beep.',
      'Type words or tap Dot / Dash below — watch the monitor and bottom tree light up!',
      'Click any letter in the Receive Morse chart to trace its path from START ★.',
    ],
  },
  encode: {
    heading: 'How Make Morse Code Works',
    steps: [
      'Read the target word or letter in Mission Control below.',
      'Follow the Receive Morse tree from ★ (left = Dash —, right = Dot •) to build each letter.',
      'Tap Dot / Dash buttons or type dots (.) and dashes (-) with spaces between letters!',
    ],
  },
  decode: {
    heading: 'How Decode Signal Works',
    steps: [
      'Look at the incoming Morse signal on the monitor (click Play Signal to hear it!).',
      'Start at ★ on the chart: go LEFT for each Dash (—) and RIGHT for each Dot (•).',
      'Type the decoded letter or word below and press Check Signal!',
    ],
  },
};

export const MORSE_FUN_FACTS: readonly string[] = [
  'Established in the 1830s–1844 by Samuel Morse and Alfred Vail — the first public US telegraph message said: "What hath God wrought."',
  'SOS (... --- ...) was picked as the international distress cry in 1906 because 3 dots, 3 dashes, 3 dots is unmistakable even through static!',
  'Aviation pilots still hear Morse code today: radio navigation beacons (VOR/ILS) broadcast 3-letter station IDs in Morse so pilots know which beacon they tuned.',
  'Maritime ships, amateur (ham) radio operators, and emergency teams still rely on Morse because simple tone pulses punch through weak or noisy signals.',
  'Why learning Morse helps you: it trains rhythm, working memory, pattern recognition, and even powers single-switch assistive communication tools!',
  'Notice the chart! E is just one tiny dot (.) and T is one dash (—) because E and T are the two most common letters in English — smart compression!',
];
