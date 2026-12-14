export type StrengthLevel = 'too-easy' | 'weak' | 'okay' | 'strong' | 'unbreakable';

export type PatternWarningKind =
  'common-word' | 'keyboard-run' | 'sequential-run' | 'repeated-chars' | 'too-short';

export interface PasswordWarning {
  kind: PatternWarningKind;
  message: string;
}

export interface PasswordIngredients {
  hasMinLength: boolean;
  hasLower: boolean;
  hasUpper: boolean;
  hasNumber: boolean;
  hasSymbol: boolean;
}

export interface PasswordAnalysis {
  password: string;
  length: number;
  poolSize: number;
  entropyBits: number;
  crackSeconds: number;
  crackTimeLabel: string;
  level: StrengthLevel;
  levelLabel: string;
  meterPercent: number;
  ingredients: PasswordIngredients;
  warnings: PasswordWarning[];
  combinationSummary: string;
}

export const RECOMMENDED_LENGTH = 12;
export const FAST_ATTACK_GUESSES_PER_SECOND = 100_000_000_000;

const COMMON_WEAK_TOKENS: readonly string[] = [
  'password',
  'qwerty',
  'letmein',
  'admin',
  'welcome',
  'football',
  'dragon',
  'monkey',
  'baseball',
  'iloveyou',
  'sunshine',
  'princess',
  'roblox',
  'minecraft',
  'soccer',
  'secret',
  'passcode',
  'ninja',
  'unicorn',
];

const KEYBOARD_ROWS: readonly string[] = [
  'qwertyuiop',
  'asdfghjkl',
  'zxcvbnm',
  '1234567890',
];

export const KID_SAFE_WORDS: readonly string[] = [
  'purple',
  'rocket',
  'cactus',
  'planet',
  'otter',
  'mango',
  'comet',
  'panda',
  'thunder',
  'pencil',
  'castle',
  'robot',
  'dolphin',
  'gadget',
  'cloud',
  'puzzle',
  'turtle',
  'lantern',
  'meteor',
  'spark',
];

export const SAFE_SYMBOLS = '!@#$%&*?+';

const LEVEL_META: Record<StrengthLevel, { label: string; meterPercent: number }> = {
  'too-easy': { label: 'Too Easy', meterPercent: 14 },
  weak: { label: 'Getting Better', meterPercent: 34 },
  okay: { label: 'Pretty Good', meterPercent: 58 },
  strong: { label: 'Strong', meterPercent: 82 },
  unbreakable: { label: 'Unbreakable!', meterPercent: 100 },
};

function normalizeLeet(input: string): string {
  return input
    .toLowerCase()
    .replace(/0/g, 'o')
    .replace(/[1!|]/g, 'i')
    .replace(/3/g, 'e')
    .replace(/[4@]/g, 'a')
    .replace(/[5$]/g, 's')
    .replace(/7/g, 't');
}

function hasKeyboardRun(password: string): boolean {
  const lower = password.toLowerCase();
  for (const row of KEYBOARD_ROWS) {
    const reversed = row.split('').reverse().join('');
    for (let i = 0; i <= row.length - 4; i += 1) {
      const forwardSlice = row.slice(i, i + 4);
      const reverseSlice = reversed.slice(i, i + 4);
      if (lower.includes(forwardSlice) || lower.includes(reverseSlice)) {
        return true;
      }
    }
  }
  return false;
}

function hasSequentialRun(password: string): boolean {
  const lower = password.toLowerCase();
  for (let i = 0; i <= lower.length - 3; i += 1) {
    const a = lower.charCodeAt(i);
    const b = lower.charCodeAt(i + 1);
    const c = lower.charCodeAt(i + 2);
    const isAlphaOrDigit =
      (a >= 48 && a <= 57 && b >= 48 && b <= 57 && c >= 48 && c <= 57) ||
      (a >= 97 && a <= 122 && b >= 97 && b <= 122 && c >= 97 && c <= 122);
    if (
      isAlphaOrDigit &&
      ((b - a === 1 && c - b === 1) || (a - b === 1 && b - c === 1))
    ) {
      return true;
    }
  }
  return false;
}

function countRepeatExcess(password: string): number {
  let excess = 0;
  let runLength = 1;
  for (let i = 1; i < password.length; i += 1) {
    if (password[i] === password[i - 1]) {
      runLength += 1;
      if (runLength >= 3) {
        excess += 1;
      }
    } else {
      runLength = 1;
    }
  }
  return excess;
}

function findCommonWordMatch(password: string): string | null {
  const plainLower = password.toLowerCase();
  const deLeeted = normalizeLeet(password);
  for (const token of COMMON_WEAK_TOKENS) {
    if (plainLower.includes(token) || deLeeted.includes(token)) {
      return token;
    }
  }
  return null;
}

export function formatCrackDuration(seconds: number): string {
  if (!Number.isFinite(seconds)) {
    return 'Trillions of years!';
  }
  if (seconds < 0.5) {
    return 'Instant!';
  }
  if (seconds < 60) {
    const count = Math.max(1, Math.round(seconds));
    return count === 1 ? '1 second' : `${count} seconds`;
  }
  const minutes = seconds / 60;
  if (minutes < 60) {
    const count = Math.round(minutes);
    return count === 1 ? '1 minute' : `${count} minutes`;
  }
  const hours = minutes / 60;
  if (hours < 24) {
    const count = Math.round(hours);
    return count === 1 ? '1 hour' : `${count} hours`;
  }
  const days = hours / 24;
  if (days < 365.25) {
    const count = Math.round(days);
    return count === 1 ? '1 day' : `${count} days`;
  }
  const years = days / 365.25;
  if (years < 1000) {
    const count = Math.round(years);
    return count === 1 ? '1 year' : `${count} years`;
  }
  if (years < 1_000_000) {
    return `${Math.round(years / 1000)} thousand years`;
  }
  if (years < 1_000_000_000) {
    return `${Math.round(years / 1_000_000)} million years`;
  }
  if (years < 1_000_000_000_000) {
    return `${Math.round(years / 1_000_000_000)} billion years`;
  }
  return 'Trillions of years!';
}

function formatCombinations(entropyBits: number): string {
  if (entropyBits <= 0) {
    return '0';
  }
  if (entropyBits < 45) {
    return Math.round(2 ** entropyBits).toLocaleString('en-US');
  }
  const log10 = entropyBits * Math.LOG10E * Math.LN2;
  const exponent = Math.floor(log10);
  const mantissa = (10 ** (log10 - exponent)).toFixed(1);
  return `${mantissa} × 10^${exponent}`;
}

function classifyStrengthLevel(crackSeconds: number, length: number): StrengthLevel {
  if (length === 0) {
    return 'too-easy';
  }
  const hour = 3600;
  const week = 7 * 86400;
  const fiveYears = 5 * 365.25 * 86400;
  const tenThousandYears = 10_000 * 365.25 * 86400;

  if (crackSeconds < hour) {
    return 'too-easy';
  }
  if (crackSeconds < week) {
    return 'weak';
  }
  if (crackSeconds < fiveYears) {
    return 'okay';
  }
  if (crackSeconds < tenThousandYears) {
    return 'strong';
  }
  return 'unbreakable';
}

/**
 * Evaluates a pretend password locally using character-pool entropy
 * plus penalties for common words, keyboard runs, sequences, and repeats.
 */
export function evaluatePasswordStrength(password: string): PasswordAnalysis {
  const length = password.length;
  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSymbol = /[^a-zA-Z0-9\s]/.test(password);
  const hasWhitespace = /\s/.test(password);

  let poolSize = 0;
  if (hasLower) poolSize += 26;
  if (hasUpper) poolSize += 26;
  if (hasNumber) poolSize += 10;
  if (hasSymbol) poolSize += 32;
  if (hasWhitespace) poolSize += 1;

  const warnings: PasswordWarning[] = [];
  const commonToken = findCommonWordMatch(password);
  const keyboardTrap = hasKeyboardRun(password);
  const sequenceTrap = hasSequentialRun(password);
  const repeatExcess = countRepeatExcess(password);

  if (length > 0 && length < 8) {
    warnings.push({
      kind: 'too-short',
      message: 'Too short! Aim for at least 12 characters.',
    });
  }
  if (commonToken) {
    warnings.push({
      kind: 'common-word',
      message: `Common word or swap ("${commonToken}") is easy for hackers to guess.`,
    });
  }
  if (keyboardTrap) {
    warnings.push({
      kind: 'keyboard-run',
      message: 'Keyboard pattern (like qwerty or asdf) gets cracked right away.',
    });
  }
  if (sequenceTrap) {
    warnings.push({
      kind: 'sequential-run',
      message: 'Number or letter run (like 123 or abc) is too predictable.',
    });
  }
  if (repeatExcess > 0) {
    warnings.push({
      kind: 'repeated-chars',
      message: 'Repeated characters in a row do not add much strength.',
    });
  }

  const effectiveLength = Math.max(0, length - repeatExcess);
  if (length > 0 && poolSize === 0) {
    poolSize = 26;
  }

  let entropyBits =
    effectiveLength > 0 && poolSize > 1 ? effectiveLength * Math.log2(poolSize) : 0;

  if (commonToken) {
    // Strip predictability gained by well-known dictionary words or leet swaps.
    entropyBits = Math.max(8, entropyBits - commonToken.length * 4.2);
  }
  if (keyboardTrap) {
    entropyBits = Math.max(6, entropyBits - 14);
  }
  if (sequenceTrap) {
    entropyBits = Math.max(6, entropyBits - 10);
  }
  if (commonToken && length <= commonToken.length + 4) {
    entropyBits = Math.min(entropyBits, 28);
  }

  const medianLog2Guesses = Math.max(0, entropyBits - 1);
  const crackSeconds =
    length === 0
      ? 0
      : medianLog2Guesses > 90
        ? Number.POSITIVE_INFINITY
        : 2 ** medianLog2Guesses / FAST_ATTACK_GUESSES_PER_SECOND;

  const level = classifyStrengthLevel(crackSeconds, length);
  const levelMeta = LEVEL_META[level];

  return {
    password,
    length,
    poolSize,
    entropyBits: Math.round(entropyBits),
    crackSeconds,
    crackTimeLabel: formatCrackDuration(crackSeconds),
    level,
    levelLabel: levelMeta.label,
    meterPercent: length === 0 ? 6 : levelMeta.meterPercent,
    ingredients: {
      hasMinLength: length >= RECOMMENDED_LENGTH,
      hasLower,
      hasUpper,
      hasNumber,
      hasSymbol,
    },
    warnings,
    combinationSummary: formatCombinations(entropyBits),
  };
}

function pickRandomIndex(maxExclusive: number): number {
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    const arr = new Uint32Array(1);
    globalThis.crypto.getRandomValues(arr);
    return (arr[0] ?? 0) % maxExclusive;
  }
  return Math.floor(Math.random() * maxExclusive);
}

export function pickKidSafeWord(exclude?: string): string {
  const pool = exclude
    ? KID_SAFE_WORDS.filter((word) => !exclude.toLowerCase().includes(word))
    : KID_SAFE_WORDS;
  const list = pool.length > 0 ? pool : KID_SAFE_WORDS;
  return list[pickRandomIndex(list.length)] ?? 'purple';
}

export function pickRandomSymbol(): string {
  return SAFE_SYMBOLS[pickRandomIndex(SAFE_SYMBOLS.length)] ?? '!';
}

export function pickRandomTwoDigitNumber(): string {
  const num = 12 + pickRandomIndex(87);
  return String(num);
}

export function buildKidSafePassphrase(wordCount = 3): string {
  const words: string[] = [];
  for (let i = 0; i < wordCount; i += 1) {
    const picked = pickKidSafeWord(words.join('-'));
    words.push(i === 1 ? picked.charAt(0).toUpperCase() + picked.slice(1) : picked);
  }
  return `${words.join('-')}-${pickRandomTwoDigitNumber()}${pickRandomSymbol()}`;
}
