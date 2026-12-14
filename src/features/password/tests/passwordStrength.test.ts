import { describe, expect, it } from 'vitest';
import {
  buildKidSafePassphrase,
  evaluatePasswordStrength,
  formatCrackDuration,
} from '../logic/passwordStrength';
import { evaluateMakeMission, pickNextMakeMission } from '../logic/passwordChallenges';

describe('passwordStrength', () => {
  it('flags short common passwords and leet swaps as weak/too-easy', () => {
    const simple = evaluatePasswordStrength('123456');
    expect(simple.level).toBe('too-easy');
    expect(simple.warnings.some((w) => w.kind === 'sequential-run')).toBe(true);

    const leet = evaluatePasswordStrength('P@ssw0rd!');
    expect(leet.level).toBe('too-easy');
    expect(leet.warnings.some((w) => w.kind === 'common-word')).toBe(true);

    const kbd = evaluatePasswordStrength('qwerty99');
    expect(kbd.warnings.some((w) => w.kind === 'keyboard-run')).toBe(true);
  });

  it('rewards multi-word passphrases with high crack times and no warnings', () => {
    const strong = evaluatePasswordStrength('purple-Otter-comet-42!');
    expect(strong.ingredients).toEqual({
      hasMinLength: true,
      hasLower: true,
      hasUpper: true,
      hasNumber: true,
      hasSymbol: true,
    });
    expect(strong.warnings).toHaveLength(0);
    expect(strong.level).toBe('unbreakable');
  });

  it('generates multi-word kid-safe passphrases meeting the Make missions', () => {
    const generated = buildKidSafePassphrase(3);
    const analysis = evaluatePasswordStrength(generated);
    expect(analysis.length).toBeGreaterThanOrEqual(16);
    expect(analysis.ingredients.hasUpper).toBe(true);
    expect(analysis.ingredients.hasNumber).toBe(true);
    expect(analysis.ingredients.hasSymbol).toBe(true);

    const result = evaluateMakeMission(pickNextMakeMission('unknown'), analysis);
    expect(result.passed).toBe(true);
  });

  it('formats durations cleanly across seconds to trillions of years', () => {
    expect(formatCrackDuration(0.05)).toBe('Instant!');
    expect(formatCrackDuration(12)).toBe('12 seconds');
    expect(formatCrackDuration(180)).toBe('3 minutes');
    expect(formatCrackDuration(Number.POSITIVE_INFINITY)).toBe('Trillions of years!');
  });
});
