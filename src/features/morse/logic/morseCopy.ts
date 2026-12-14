import type { ModeOption } from '../../../shared';
import type { MorseMode } from './morseChallenges';

export const MORSE_COPY = {
  pageTitle: 'Learn Morse Code',
  whyTitle: 'Why does Morse Code matter?',
  whyMessage:
    'Morse code turns letters into short dots and long dashes so messages can travel using sound beeps, flashing lights, or even a single tap switch!',
  chartInstruction:
    'Start at the star. Follow the lines. A circle is a dot, a long pill is a dash.',
  masteryTitle: 'Morse Code Master!',
  masteryMessage:
    'Awesome work! You solved 6 Morse missions cleanly. Try Short Words or faster speeds in More!',
} as const;

export const MORSE_MODE_OPTIONS: readonly ModeOption<MorseMode>[] = [
  {
    id: 'explore',
    label: '1. Explore',
    shortHint: 'Tap & listen',
    hoverSummary: 'Tap Dot, Dash, or letters on the chart to hear beeps!',
  },
  {
    id: 'encode',
    label: '2. Make',
    shortHint: 'Words to Morse',
    hoverSummary: 'Turn a letter or word into dots and dashes using the chart!',
  },
  {
    id: 'decode',
    label: '3. Decode',
    shortHint: 'Read & solve',
    hoverSummary: 'Read or listen to the Morse signal and figure out the word!',
  },
];

export const MORSE_MODE_INSTRUCTIONS: Record<
  MorseMode,
  { oneLiner: string; heading: string; steps: readonly string[] }
> = {
  explore: {
    oneLiner: 'Tap Dot, Dash, or any letter on the chart, then press Play!',
    heading: 'How Explore Mode Works',
    steps: [
      'A circle (Dot •) is a quick 1-beat beep. A long pill (Dash —) is a 3-beat beep.',
      'Tap Dot or Dash to build signals, or click any letter on the chart to trace its path.',
      'Open "More" below to type full words, check numbers 0–9, change speed, or view History.',
    ],
  },
  encode: {
    oneLiner: 'Look at the target word and tap Dot and Dash to build it!',
    heading: 'How Make Mode Works',
    steps: [
      'Start at the star on the chart and follow the lines to each target letter.',
      'Tap Dot or Dash (press Space between letters), then click Check!',
      'Need a clue? Click Hint, or open "More" to switch between Letters and Words.',
    ],
  },
  decode: {
    oneLiner: 'Follow the dots and dashes from the star on the chart to read the word!',
    heading: 'How Decode Mode Works',
    steps: [
      'Look at "Your message" above or press Play to hear the incoming signal.',
      'Start at the star and follow each dot (circle) and dash (long pill) to find the letter.',
      'Type the letter or word and press Check!',
    ],
  },
};

export const MORSE_FUN_FACTS: readonly string[] = [
  'Established in the 1830s–1844 by Samuel Morse and Alfred Vail — the first US telegraph message said: "What hath God wrought."',
  'SOS (... --- ...) became the international distress cry in 1906 because 3 dots, 3 dashes, 3 dots stands out clearly even over static!',
  'Aviation pilots still hear Morse today: radio navigation beacons (VOR/ILS) broadcast 3-letter station IDs in Morse code.',
  'Ships, amateur radio operators, and rescue teams still use Morse because simple tone pulses punch through weak signals.',
  'Learning Morse trains rhythm, pattern memory, and powers single-switch accessibility tools for people who cannot use full keyboards.',
  'Notice the chart! E is a single dot (.) and T is a single dash (—) because E and T are the most common letters in English.',
];
