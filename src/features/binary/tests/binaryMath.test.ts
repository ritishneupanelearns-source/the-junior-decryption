import { describe, expect, it } from 'vitest';
import {
  bitsToBinaryString,
  bitsToDecimal,
  createEmptyBits,
  decimalToBits,
  formatAdditionEquation,
  getMonitorFunFact,
  parseBinaryInput,
  parseDecimalInput,
  toggleBitAt,
} from '../logic/binaryMath';
import {
  buildConversionHint,
  buildDecodeHint,
  pickNextTarget,
} from '../logic/binaryChallenges';

describe('binaryMath pure logic', () => {
  it('converts 8-bit arrays to decimal using right-to-left place values', () => {
    expect(bitsToDecimal(createEmptyBits())).toBe(0);
    expect(bitsToDecimal([0, 0, 0, 0, 0, 0, 0, 1])).toBe(1);
    expect(bitsToDecimal([0, 0, 1, 0, 1, 0, 1, 0])).toBe(42);
    expect(bitsToDecimal([1, 1, 1, 1, 1, 1, 1, 1])).toBe(255);
  });

  it('converts decimals 0..255 to 8-bit arrays and rejects out-of-range values', () => {
    expect(decimalToBits(0)).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
    expect(decimalToBits(73)).toEqual([0, 1, 0, 0, 1, 0, 0, 1]);
    expect(decimalToBits(255)).toEqual([1, 1, 1, 1, 1, 1, 1, 1]);
    expect(() => decimalToBits(-1)).toThrow(RangeError);
    expect(() => decimalToBits(256)).toThrow(RangeError);
    expect(() => decimalToBits(4.5)).toThrow(RangeError);
  });

  it('toggles individual bits without mutating original array', () => {
    const start = createEmptyBits();
    const next = toggleBitAt(start, 7);
    expect(start[7]).toBe(0);
    expect(next[7]).toBe(1);
    expect(bitsToBinaryString(next)).toBe('00000001');
  });

  it('parses valid and invalid decimal strings safely', () => {
    expect(parseDecimalInput('0')).toEqual({ ok: true, value: 0 });
    expect(parseDecimalInput(' 255 ')).toEqual({ ok: true, value: 255 });
    expect(parseDecimalInput('256').ok).toBe(false);
    expect(parseDecimalInput('-5').ok).toBe(false);
    expect(parseDecimalInput('abc').ok).toBe(false);
  });

  it('parses binary strings and left-pads shorter inputs', () => {
    expect(parseBinaryInput('101')).toEqual({
      ok: true,
      value: [0, 0, 0, 0, 0, 1, 0, 1],
    });
    expect(parseBinaryInput('102').ok).toBe(false);
    expect(parseBinaryInput('111111111').ok).toBe(false);
  });

  it('formats addition equations and monitor fun facts', () => {
    expect(formatAdditionEquation(createEmptyBits())).toContain('0 = 0');
    expect(formatAdditionEquation(decimalToBits(73))).toBe('64 + 8 + 1 = 73');
    expect(getMonitorFunFact(65)).toContain('"A"');
    expect(getMonitorFunFact(16)).toContain('power of 2');
  });
});

describe('binaryChallenges pure logic', () => {
  it('picks a new target different from the previous target', () => {
    const first = pickNextTarget('starter-4bit', null, () => 0);
    const second = pickNextTarget('starter-4bit', first, () => 0);
    expect(second).not.toBe(first);
  });

  it('gives too-high, too-low, and exact hints in build mode', () => {
    expect(buildConversionHint(decimalToBits(10), 10).status).toBe('correct');
    expect(buildConversionHint(decimalToBits(12), 10).status).toBe('too-high');
    expect(buildConversionHint(decimalToBits(4), 10).status).toBe('too-low');
  });

  it('formats decode hints showing active green switch values', () => {
    const hint = buildDecodeHint(decimalToBits(13), 7);
    expect(hint).toContain('8 + 4 + 1');
  });
});
