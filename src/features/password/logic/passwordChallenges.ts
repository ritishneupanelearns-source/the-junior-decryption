import type { PasswordAnalysis } from './passwordStrength';

export type PasswordMode = 'explore' | 'make' | 'decode';

export type TrapOptionId =
  'common-word' | 'keyboard-run' | 'sequential-run' | 'too-short' | 'actually-strong';

export interface MakeMission {
  id: string;
  prompt: string;
  hint: string;
  requireUpper: boolean;
  requireNumber: boolean;
  requireSymbol: boolean;
  minLength: number;
  minYears: number;
  forbidWarnings: boolean;
}

export interface DecodeTrapQuestion {
  id: string;
  samplePassword: string;
  correctTrap: TrapOptionId;
  explanation: string;
  hint: string;
}

export interface TrapChoiceMeta {
  id: TrapOptionId;
  label: string;
}

export const PASSWORD_MASTERY_GOAL = 6;
const YEAR_SECONDS = 365.25 * 86400;

export const MAKE_MISSIONS: readonly MakeMission[] = [
  {
    id: 'make-century',
    prompt:
      'Build a password with 12+ characters, a number, and a symbol that lasts 100+ years.',
    hint: 'Try pressing "Safe Passphrase" or tap "+ Fun Word" a few times plus "+ Number" and "+ Symbol"!',
    requireUpper: false,
    requireNumber: true,
    requireSymbol: true,
    minLength: 12,
    minYears: 100,
    forbidWarnings: true,
  },
  {
    id: 'make-four-ingredients',
    prompt:
      'Use all 4 character types (a-z, A-Z, 0-9, !@#) and reach Strong or Unbreakable!',
    hint: 'Start with two fun words, press "Aa Upper", add a number, and finish with a symbol!',
    requireUpper: true,
    requireNumber: true,
    requireSymbol: true,
    minLength: 12,
    minYears: 1000,
    forbidWarnings: true,
  },
  {
    id: 'make-unbreakable',
    prompt:
      'Beat the hacker clock! Reach "Unbreakable!" (10,000+ years) with zero pattern warnings.',
    hint: 'Length multiplies security fast — combine 3 random words with Aa, a number, and a symbol.',
    requireUpper: true,
    requireNumber: true,
    requireSymbol: true,
    minLength: 16,
    minYears: 10_000,
    forbidWarnings: true,
  },
];

export const TRAP_CHOICES: readonly TrapChoiceMeta[] = [
  { id: 'common-word', label: 'Common word or letter swap (like @ for a)' },
  { id: 'keyboard-run', label: 'Keyboard row pattern (like qwerty or asdf)' },
  { id: 'sequential-run', label: 'Straight number/letter run (123 or abc)' },
  { id: 'actually-strong', label: 'No trap — it is a strong passphrase!' },
];

export const DECODE_TRAP_QUESTIONS: readonly DecodeTrapQuestion[] = [
  {
    id: 'trap-leet',
    samplePassword: 'P@ssw0rd!',
    correctTrap: 'common-word',
    explanation:
      'Replacing "a" with "@" and "o" with "0" is the first trick hacker dictionaries try!',
    hint: 'Look past the @ and 0 — what everyday word is hiding inside?',
  },
  {
    id: 'trap-qwerty',
    samplePassword: 'qwerty99',
    correctTrap: 'keyboard-run',
    explanation:
      '"qwerty" is just the top row of letters on a keyboard — guessing bots test it immediately.',
    hint: 'Look at the top row of letters on your keyboard from left to right.',
  },
  {
    id: 'trap-seq',
    samplePassword: 'panda789',
    correctTrap: 'sequential-run',
    explanation:
      '"789" is a predictable 3-digit countdown that crackers test right after "123".',
    hint: 'Look closely at the digits at the end.',
  },
  {
    id: 'trap-strong',
    samplePassword: 'purple-Comet-48!',
    correctTrap: 'actually-strong',
    explanation:
      'Three unrelated words + uppercase + digits + symbol gives high length and zero predictable patterns!',
    hint: 'Check the warning box and ingredient pills — is anything actually weak here?',
  },
  {
    id: 'trap-minecraft',
    samplePassword: 'M1necraft!',
    correctTrap: 'common-word',
    explanation:
      'Popular game titles even with a "1" swap for "i" appear in leaked wordlists.',
    hint: 'Replace the "1" with an "i" and read it out loud.',
  },
  {
    id: 'trap-asdf',
    samplePassword: 'asdfgh!',
    correctTrap: 'keyboard-run',
    explanation: '"asdfgh" walks straight across the middle row of your keyboard.',
    hint: 'Check the middle row of letters on your keyboard!',
  },
];

export interface MakeCheckResult {
  passed: boolean;
  reason: string;
}

export function evaluateMakeMission(
  mission: MakeMission,
  analysis: PasswordAnalysis,
): MakeCheckResult {
  if (analysis.length < mission.minLength) {
    return {
      passed: false,
      reason: `Almost there! Add at least ${mission.minLength - analysis.length} more character(s) to reach ${mission.minLength}.`,
    };
  }
  if (mission.requireUpper && !analysis.ingredients.hasUpper) {
    return {
      passed: false,
      reason: 'Add at least one uppercase letter (A-Z) — tap "Aa Upper"!',
    };
  }
  if (mission.requireNumber && !analysis.ingredients.hasNumber) {
    return { passed: false, reason: 'Add at least one number (0-9) — tap "+ Number"!' };
  }
  if (mission.requireSymbol && !analysis.ingredients.hasSymbol) {
    return { passed: false, reason: 'Add at least one symbol (!@#) — tap "+ Symbol"!' };
  }
  const firstWarning = analysis.warnings[0];
  if (mission.forbidWarnings && firstWarning) {
    return {
      passed: false,
      reason: `Fix the warning first: ${firstWarning.message}`,
    };
  }
  if (analysis.crackSeconds < mission.minYears * YEAR_SECONDS) {
    return {
      passed: false,
      reason: `Current crack time is ${analysis.crackTimeLabel}. Add another word to pass ${mission.minYears.toLocaleString('en-US')} years!`,
    };
  }
  return {
    passed: true,
    reason: `Awesome! ${analysis.crackTimeLabel} cleanly beats this hacker challenge!`,
  };
}

const FALLBACK_MISSION: MakeMission = {
  id: 'make-century',
  prompt:
    'Build a password with 12+ characters, a number, and a symbol that lasts 100+ years.',
  hint: 'Try pressing "Safe Passphrase" or tap "+ Fun Word" a few times plus "+ Number" and "+ Symbol"!',
  requireUpper: false,
  requireNumber: true,
  requireSymbol: true,
  minLength: 12,
  minYears: 100,
  forbidWarnings: true,
};

const FALLBACK_DECODE: DecodeTrapQuestion = {
  id: 'trap-leet',
  samplePassword: 'P@ssw0rd!',
  correctTrap: 'common-word',
  explanation:
    'Replacing "a" with "@" and "o" with "0" is the first trick hacker dictionaries try!',
  hint: 'Look past the @ and 0 — what everyday word is hiding inside?',
};

export function pickNextMakeMission(currentId?: string): MakeMission {
  const idx = MAKE_MISSIONS.findIndex((m) => m.id === currentId);
  return MAKE_MISSIONS[(idx + 1) % MAKE_MISSIONS.length] ?? FALLBACK_MISSION;
}

export function pickNextDecodeQuestion(currentId?: string): DecodeTrapQuestion {
  const idx = DECODE_TRAP_QUESTIONS.findIndex((q) => q.id === currentId);
  return (
    DECODE_TRAP_QUESTIONS[(idx + 1) % DECODE_TRAP_QUESTIONS.length] ?? FALLBACK_DECODE
  );
}
