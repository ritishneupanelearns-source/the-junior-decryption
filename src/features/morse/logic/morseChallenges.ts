import {
  encodeTextToMorseString,
  normalizeMorseInput,
  parseMorseSignalInput,
} from './morseCode';

export type MorseMode = 'explore' | 'encode' | 'decode';
export type MorseTier = 'letters' | 'words';

export const MORSE_MASTERY_GOAL = 6;

const STARTER_LETTERS = ['E', 'T', 'A', 'N', 'S', 'O', 'I', 'M', 'R', 'K'] as const;
const CHALLENGE_WORDS = ['SOS', 'HI', 'CAT', 'STAR', 'BEAM', 'CODE', 'PLAY'] as const;

export function getMorseTierLabel(tier: MorseTier): string {
  switch (tier) {
    case 'letters':
      return 'Starter (Single Letters)';
    case 'words':
      return 'Explorer (Short Words & SOS)';
  }
}

export function pickMorseTarget(
  tier: MorseTier,
  previousTarget: string | null,
  randomFn: () => number = Math.random,
): string {
  const pool = tier === 'letters' ? STARTER_LETTERS : CHALLENGE_WORDS;
  const candidates = pool.filter((item) => item !== previousTarget);
  const index = Math.floor(randomFn() * candidates.length);
  return candidates[index] ?? pool[0];
}

export function checkEncodeAnswer(
  targetWord: string,
  submittedRaw: string,
): { ok: true; message: string } | { ok: false; message: string } {
  const parsed = parseMorseSignalInput(submittedRaw);
  if (!parsed.ok) {
    return { ok: false, message: parsed.error };
  }

  const expected = normalizeMorseInput(encodeTextToMorseString(targetWord));
  const actual = parsed.normalizedMorse;

  if (actual === expected) {
    return {
      ok: true,
      message: `Transmission sent! "${targetWord}" = ${expected.replaceAll('.', '•').replaceAll('-', '—')}`,
    };
  }

  if (targetWord.length > 1 && !actual.includes(' ')) {
    return {
      ok: false,
      message: `Remember to put a space between each letter of "${targetWord}"!`,
    };
  }

  const firstExpected = encodeTextToMorseString(targetWord.charAt(0));
  return {
    ok: false,
    message: `Almost! Hint: the first letter "${targetWord.charAt(0)}" starts with ${firstExpected.replaceAll('.', '•').replaceAll('-', '—')}.`,
  };
}

export function checkDecodeAnswer(
  targetWord: string,
  guessRaw: string,
): { ok: true; message: string } | { ok: false; message: string } {
  const cleanGuess = guessRaw.trim().toUpperCase().replace(/\s+/g, ' ');
  if (!cleanGuess) {
    return { ok: false, message: 'Type the decoded letter or word first!' };
  }

  const expected = targetWord.trim().toUpperCase();
  if (cleanGuess === expected) {
    return {
      ok: true,
      message: `Message decoded! Signal translates cleanly to "${expected}"!`,
    };
  }

  const firstCode = encodeTextToMorseString(expected.charAt(0));
  return {
    ok: false,
    message: `Not quite "${cleanGuess}". Trace ${firstCode.replaceAll('.', '•').replaceAll('-', '—')} on the tree to find letter #1!`,
  };
}
