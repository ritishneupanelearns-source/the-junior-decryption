export type MorseSignal = '.' | '-';
export type MorseNodeKind = 'start' | 'dot' | 'dash';

export const MAX_MORSE_TEXT_LENGTH = 60;
export const DEFAULT_MORSE_WPM = 12;

export const MORSE_BY_CHAR: Readonly<Record<string, string>> = {
  A: '.-',
  B: '-...',
  C: '-.-.',
  D: '-..',
  E: '.',
  F: '..-.',
  G: '--.',
  H: '....',
  I: '..',
  J: '.---',
  K: '-.-',
  L: '.-..',
  M: '--',
  N: '-.',
  O: '---',
  P: '.--.',
  Q: '--.-',
  R: '.-.',
  S: '...',
  T: '-',
  U: '..-',
  V: '...-',
  W: '.--',
  X: '-..-',
  Y: '-.--',
  Z: '--..',
  '0': '-----',
  '1': '.----',
  '2': '..---',
  '3': '...--',
  '4': '....-',
  '5': '.....',
  '6': '-....',
  '7': '--...',
  '8': '---..',
  '9': '----.',
};

export const CHAR_BY_MORSE: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(MORSE_BY_CHAR).map(([ch, code]) => [code, ch]),
);

export const MORSE_DIGITS: ReadonlyArray<{ char: string; code: string }> = [
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '0',
].map((digit) => ({ char: digit, code: MORSE_BY_CHAR[digit] ?? '' }));

export interface MorseTreeNode {
  id: string;
  label: string;
  code: string;
  kind: MorseNodeKind;
  orientation: 'horizontal' | 'vertical';
  x: number;
  y: number;
  labelX: number;
  labelY: number;
  parentId: string | null;
}

/**
 * Coordinates mirror the Receive Morse branching tree in Decrypter Documentation:
 * Center ★ branches LEFT for DASH (T) and RIGHT for DOT (E).
 * Compact vertical rhythm fits comfortably alongside controls on one screen.
 */
export const MORSE_TREE_NODES: readonly MorseTreeNode[] = [
  {
    id: 'START',
    label: 'START',
    code: '',
    kind: 'start',
    orientation: 'horizontal',
    x: 425,
    y: 44,
    labelX: 425,
    labelY: 16,
    parentId: null,
  },
  // Left Dash main stem: T -> M -> O
  {
    id: 'T',
    label: 'T',
    code: '-',
    kind: 'dash',
    orientation: 'horizontal',
    x: 332,
    y: 44,
    labelX: 332,
    labelY: 20,
    parentId: 'START',
  },
  {
    id: 'M',
    label: 'M',
    code: '--',
    kind: 'dash',
    orientation: 'horizontal',
    x: 222,
    y: 44,
    labelX: 222,
    labelY: 20,
    parentId: 'T',
  },
  {
    id: 'O',
    label: 'O',
    code: '---',
    kind: 'dash',
    orientation: 'horizontal',
    x: 112,
    y: 44,
    labelX: 112,
    labelY: 20,
    parentId: 'M',
  },
  // Under M: G -> (Q left, Z down)
  {
    id: 'G',
    label: 'G',
    code: '--.',
    kind: 'dot',
    orientation: 'horizontal',
    x: 222,
    y: 96,
    labelX: 250,
    labelY: 102,
    parentId: 'M',
  },
  {
    id: 'Q',
    label: 'Q',
    code: '--.-',
    kind: 'dash',
    orientation: 'horizontal',
    x: 112,
    y: 96,
    labelX: 112,
    labelY: 75,
    parentId: 'G',
  },
  {
    id: 'Z',
    label: 'Z',
    code: '--..',
    kind: 'dot',
    orientation: 'horizontal',
    x: 222,
    y: 138,
    labelX: 194,
    labelY: 144,
    parentId: 'G',
  },
  // Under T: N -> (K left -> Y left, C down) -> D down -> (X left, B down)
  {
    id: 'N',
    label: 'N',
    code: '-.',
    kind: 'dot',
    orientation: 'horizontal',
    x: 332,
    y: 194,
    labelX: 360,
    labelY: 200,
    parentId: 'T',
  },
  {
    id: 'K',
    label: 'K',
    code: '-.-',
    kind: 'dash',
    orientation: 'horizontal',
    x: 222,
    y: 194,
    labelX: 222,
    labelY: 173,
    parentId: 'N',
  },
  {
    id: 'Y',
    label: 'Y',
    code: '-.--',
    kind: 'dash',
    orientation: 'horizontal',
    x: 112,
    y: 194,
    labelX: 112,
    labelY: 173,
    parentId: 'K',
  },
  {
    id: 'C',
    label: 'C',
    code: '-.-.',
    kind: 'dot',
    orientation: 'horizontal',
    x: 222,
    y: 236,
    labelX: 194,
    labelY: 242,
    parentId: 'K',
  },
  {
    id: 'D',
    label: 'D',
    code: '-..',
    kind: 'dot',
    orientation: 'horizontal',
    x: 332,
    y: 268,
    labelX: 360,
    labelY: 274,
    parentId: 'N',
  },
  {
    id: 'X',
    label: 'X',
    code: '-..-',
    kind: 'dash',
    orientation: 'horizontal',
    x: 222,
    y: 268,
    labelX: 176,
    labelY: 274,
    parentId: 'D',
  },
  {
    id: 'B',
    label: 'B',
    code: '-...',
    kind: 'dot',
    orientation: 'horizontal',
    x: 332,
    y: 312,
    labelX: 304,
    labelY: 318,
    parentId: 'D',
  },

  // Right Dot main stem: E -> I -> S -> H
  {
    id: 'E',
    label: 'E',
    code: '.',
    kind: 'dot',
    orientation: 'horizontal',
    x: 520,
    y: 44,
    labelX: 520,
    labelY: 20,
    parentId: 'START',
  },
  {
    id: 'I',
    label: 'I',
    code: '..',
    kind: 'dot',
    orientation: 'horizontal',
    x: 632,
    y: 44,
    labelX: 632,
    labelY: 20,
    parentId: 'E',
  },
  {
    id: 'S',
    label: 'S',
    code: '...',
    kind: 'dot',
    orientation: 'horizontal',
    x: 744,
    y: 44,
    labelX: 744,
    labelY: 20,
    parentId: 'I',
  },
  {
    id: 'H',
    label: 'H',
    code: '....',
    kind: 'dot',
    orientation: 'horizontal',
    x: 848,
    y: 44,
    labelX: 848,
    labelY: 20,
    parentId: 'S',
  },
  // Under S: V
  {
    id: 'V',
    label: 'V',
    code: '...-',
    kind: 'dash',
    orientation: 'vertical',
    x: 744,
    y: 98,
    labelX: 774,
    labelY: 104,
    parentId: 'S',
  },
  // Under I: U -> F
  {
    id: 'U',
    label: 'U',
    code: '..-',
    kind: 'dash',
    orientation: 'vertical',
    x: 632,
    y: 98,
    labelX: 662,
    labelY: 104,
    parentId: 'I',
  },
  {
    id: 'F',
    label: 'F',
    code: '..-.',
    kind: 'dot',
    orientation: 'horizontal',
    x: 632,
    y: 142,
    labelX: 662,
    labelY: 148,
    parentId: 'U',
  },
  // Under E: A -> (R right -> L right), W down -> (P right, J down)
  {
    id: 'A',
    label: 'A',
    code: '.-',
    kind: 'dash',
    orientation: 'vertical',
    x: 520,
    y: 98,
    labelX: 550,
    labelY: 104,
    parentId: 'E',
  },
  {
    id: 'R',
    label: 'R',
    code: '.-.',
    kind: 'dot',
    orientation: 'horizontal',
    x: 632,
    y: 196,
    labelX: 632,
    labelY: 175,
    parentId: 'A',
  },
  {
    id: 'L',
    label: 'L',
    code: '.-..',
    kind: 'dot',
    orientation: 'horizontal',
    x: 744,
    y: 196,
    labelX: 774,
    labelY: 202,
    parentId: 'R',
  },
  {
    id: 'W',
    label: 'W',
    code: '.--',
    kind: 'dash',
    orientation: 'vertical',
    x: 520,
    y: 250,
    labelX: 550,
    labelY: 256,
    parentId: 'A',
  },
  {
    id: 'P',
    label: 'P',
    code: '.--.',
    kind: 'dot',
    orientation: 'horizontal',
    x: 632,
    y: 250,
    labelX: 662,
    labelY: 256,
    parentId: 'W',
  },
  {
    id: 'J',
    label: 'J',
    code: '.---',
    kind: 'dash',
    orientation: 'vertical',
    x: 520,
    y: 306,
    labelX: 550,
    labelY: 312,
    parentId: 'W',
  },
];

export const MORSE_TREE_NODE_MAP: Readonly<Record<string, MorseTreeNode>> =
  Object.fromEntries(MORSE_TREE_NODES.map((node) => [node.id, node]));

export interface MorseToken {
  index: number;
  char: string;
  code: string;
  signals: MorseSignal[];
  isWordGap: boolean;
}

export interface SanitizedMorseText {
  cleanText: string;
  ignoredChars: string[];
  wasTruncated: boolean;
}

export interface LetterTraceStep {
  signal: MorseSignal;
  signalLabel: 'Dot' | 'Dash';
  nodeChar: string;
  partialCode: string;
}

export interface PlaybackEvent {
  charIndex: number;
  signalIndex: number;
  char: string;
  symbol: MorseSignal;
  startMs: number;
  durationMs: number;
}

export interface PlaybackSchedule {
  events: PlaybackEvent[];
  totalMs: number;
}

export function formatMorseSymbols(code: string): string {
  return code.replaceAll('.', '•').replaceAll('-', '—');
}

export function sanitizeMorseText(raw: string): SanitizedMorseText {
  const upper = raw.toUpperCase();
  const kept: string[] = [];
  const ignoredSet = new Set<string>();
  let previousWasSpace = false;

  for (const ch of upper) {
    if (ch === ' ' || ch === '\n' || ch === '\t') {
      if (kept.length > 0 && !previousWasSpace) {
        kept.push(' ');
        previousWasSpace = true;
      }
      continue;
    }

    if (MORSE_BY_CHAR[ch]) {
      kept.push(ch);
      previousWasSpace = false;
    } else {
      ignoredSet.add(ch);
    }
  }

  const joined = kept.join('');
  const wasTruncated = joined.length > MAX_MORSE_TEXT_LENGTH;
  const cleanText = joined.slice(0, MAX_MORSE_TEXT_LENGTH);

  return {
    cleanText,
    ignoredChars: Array.from(ignoredSet),
    wasTruncated,
  };
}

export function encodeTextToTokens(text: string): MorseToken[] {
  const normalized = text.trim().toUpperCase();
  if (!normalized) {
    return [];
  }

  const tokens: MorseToken[] = [];
  for (let i = 0; i < normalized.length; i += 1) {
    const ch = normalized[i];
    if (!ch) {
      continue;
    }
    if (ch === ' ') {
      const prev = tokens[tokens.length - 1];
      if (prev && !prev.isWordGap) {
        tokens.push({
          index: tokens.length,
          char: ' ',
          code: '/',
          signals: [],
          isWordGap: true,
        });
      }
      continue;
    }
    const code = MORSE_BY_CHAR[ch];
    if (!code) {
      continue;
    }
    tokens.push({
      index: tokens.length,
      char: ch,
      code,
      signals: Array.from(code, (s): MorseSignal => (s === '-' ? '-' : '.')),
      isWordGap: false,
    });
  }
  return tokens;
}

export function encodeTextToMorseString(text: string): string {
  const tokens = encodeTextToTokens(text);
  return tokens.map((token) => token.code).join(' ');
}

export function normalizeMorseInput(raw: string): string {
  return raw
    .replaceAll('•', '.')
    .replaceAll('·', '.')
    .replaceAll('—', '-')
    .replaceAll('–', '-')
    .replaceAll('|', '/')
    .replace(/\s+/g, ' ')
    .trim();
}

export type MorseParseResult =
  | { ok: true; normalizedMorse: string; decodedText: string; unknownCodes: string[] }
  | { ok: false; error: string };

export function parseMorseSignalInput(raw: string): MorseParseResult {
  const normalized = normalizeMorseInput(raw);
  if (!normalized) {
    return {
      ok: false,
      error:
        'Enter dots (.) and dashes (-) separated by spaces, or tap Dot/Dash buttons.',
    };
  }

  if (!/^[.\-\s/]+$/.test(normalized)) {
    return {
      ok: false,
      error:
        'Use only dots (.), dashes (-), spaces between letters, and / between words.',
    };
  }

  const parts = normalized.split(' ');
  const decodedChars: string[] = [];
  const unknownCodes: string[] = [];

  for (const part of parts) {
    if (!part) {
      continue;
    }
    if (part === '/') {
      if (decodedChars[decodedChars.length - 1] !== ' ') {
        decodedChars.push(' ');
      }
      continue;
    }
    const ch = CHAR_BY_MORSE[part];
    if (ch) {
      decodedChars.push(ch);
    } else {
      decodedChars.push('?');
      unknownCodes.push(part);
    }
  }

  return {
    ok: true,
    normalizedMorse: normalized,
    decodedText: decodedChars.join('').trim(),
    unknownCodes,
  };
}

export function traceLetterSteps(char: string): LetterTraceStep[] {
  const upper = char.toUpperCase();
  const code = MORSE_BY_CHAR[upper];
  if (!code) {
    return [];
  }

  const steps: LetterTraceStep[] = [];
  let runningCode = '';
  for (const ch of code) {
    const signal: MorseSignal = ch === '-' ? '-' : '.';
    runningCode += signal;
    steps.push({
      signal,
      signalLabel: signal === '.' ? 'Dot' : 'Dash',
      nodeChar: CHAR_BY_MORSE[runningCode] ?? '?',
      partialCode: runningCode,
    });
  }
  return steps;
}

export function getActiveNodeIdsForCode(code: string): string[] {
  if (!code) {
    return ['START'];
  }
  const ids = ['START'];
  let prefix = '';
  for (const ch of code) {
    prefix += ch;
    const letter = CHAR_BY_MORSE[prefix];
    if (letter && MORSE_TREE_NODE_MAP[letter]) {
      ids.push(letter);
    }
  }
  return ids;
}

export function buildPlaybackSchedule(
  tokens: readonly MorseToken[],
  wpm: number = DEFAULT_MORSE_WPM,
): PlaybackSchedule {
  const safeWpm = Math.max(5, Math.min(25, wpm));
  const unitMs = Math.round(1200 / safeWpm);
  const events: PlaybackEvent[] = [];
  let cursorMs = 0;

  for (const token of tokens) {
    if (token.isWordGap) {
      cursorMs += unitMs * 4;
      continue;
    }
    token.signals.forEach((symbol, signalIndex) => {
      const durationMs = symbol === '.' ? unitMs : unitMs * 3;
      events.push({
        charIndex: token.index,
        signalIndex,
        char: token.char,
        symbol,
        startMs: cursorMs,
        durationMs,
      });
      cursorMs += durationMs + unitMs;
    });
    cursorMs += unitMs * 2;
  }

  return {
    events,
    totalMs: cursorMs,
  };
}
