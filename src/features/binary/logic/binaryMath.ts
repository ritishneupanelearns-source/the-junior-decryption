export type BitValue = 0 | 1;

export const BIT_COUNT = 8;
export const MAX_BYTE_VALUE = 255;
export const MIN_BYTE_VALUE = 0;

/** Place values ordered left-to-right (MSB 128 down to LSB 1 on the right). */
export const PLACE_VALUES = [128, 64, 32, 16, 8, 4, 2, 1] as const;

export interface BitSlotInfo {
  index: number;
  positionFromRight: number;
  placeValue: number;
  bit: BitValue;
  isRightmost: boolean;
}

export type ParseResult<T> = { ok: true; value: T } | { ok: false; error: string };

export function createEmptyBits(): BitValue[] {
  return [0, 0, 0, 0, 0, 0, 0, 0];
}

export function bitsToDecimal(bits: readonly BitValue[]): number {
  let total = 0;
  for (let i = 0; i < PLACE_VALUES.length; i += 1) {
    if (bits[i] === 1) {
      total += PLACE_VALUES[i] ?? 0;
    }
  }
  return total;
}

export function decimalToBits(value: number): BitValue[] {
  if (!Number.isInteger(value) || value < MIN_BYTE_VALUE || value > MAX_BYTE_VALUE) {
    throw new RangeError(
      `Decimal value must be a whole number between ${MIN_BYTE_VALUE} and ${MAX_BYTE_VALUE}.`,
    );
  }

  let remainder = value;
  return PLACE_VALUES.map((placeValue) => {
    if (remainder >= placeValue) {
      remainder -= placeValue;
      return 1;
    }
    return 0;
  });
}

export function toggleBitAt(bits: readonly BitValue[], index: number): BitValue[] {
  if (index < 0 || index >= BIT_COUNT) {
    return [...bits];
  }
  return bits.map((bit, i) => (i === index ? (bit === 1 ? 0 : 1) : bit));
}

export function bitsToBinaryString(bits: readonly BitValue[]): string {
  return bits.join('');
}

export function getActivePlaceValues(bits: readonly BitValue[]): number[] {
  const active: number[] = [];
  for (let i = 0; i < PLACE_VALUES.length; i += 1) {
    if (bits[i] === 1) {
      const placeValue = PLACE_VALUES[i];
      if (placeValue !== undefined) {
        active.push(placeValue);
      }
    }
  }
  return active;
}

export function formatAdditionEquation(bits: readonly BitValue[]): string {
  const active = getActivePlaceValues(bits);
  if (active.length === 0) {
    return '0 = 0 (all switches OFF)';
  }
  const sum = bitsToDecimal(bits);
  return `${active.join(' + ')} = ${sum}`;
}

export function getBitSlots(bits: readonly BitValue[]): BitSlotInfo[] {
  return PLACE_VALUES.map((placeValue, index) => ({
    index,
    positionFromRight: BIT_COUNT - index,
    placeValue,
    bit: bits[index] ?? 0,
    isRightmost: index === BIT_COUNT - 1,
  }));
}

export function parseDecimalInput(raw: string): ParseResult<number> {
  const trimmed = raw.trim();
  if (trimmed === '') {
    return { ok: false, error: 'Type a number from 0 to 255.' };
  }
  if (!/^\d+$/.test(trimmed)) {
    return {
      ok: false,
      error: 'Use digits 0–9 only (no letters or minus signs).',
    };
  }
  const parsed = Number(trimmed);
  if (
    !Number.isSafeInteger(parsed) ||
    parsed < MIN_BYTE_VALUE ||
    parsed > MAX_BYTE_VALUE
  ) {
    return {
      ok: false,
      error: 'With 8 switches, the biggest number is 255! Pick between 0 and 255.',
    };
  }
  return { ok: true, value: parsed };
}

export function parseBinaryInput(raw: string): ParseResult<BitValue[]> {
  const compact = raw.replace(/\s+/g, '');
  if (compact === '') {
    return { ok: false, error: 'Type 0s and 1s (up to 8 switches).' };
  }
  if (!/^[01]+$/.test(compact)) {
    return {
      ok: false,
      error: 'Binary only uses 0 and 1! Remove any other letters or numbers.',
    };
  }
  if (compact.length > BIT_COUNT) {
    return {
      ok: false,
      error: 'We have 8 switches max, so use 8 or fewer 0s and 1s.',
    };
  }
  // Left-pad shorter binary strings so rightmost bit stays in the 1s place
  const padded = compact.padStart(BIT_COUNT, '0');
  const bits = Array.from(padded, (ch): BitValue => (ch === '1' ? 1 : 0));
  return { ok: true, value: bits };
}

export function getMonitorFunFact(decimalValue: number): string {
  if (decimalValue === 0) {
    return 'All 8 switches are OFF (0). Zero electricity flowing!';
  }
  if (decimalValue === 255) {
    return 'MAX BYTE! All 8 switches ON = 255, the biggest 8-bit number!';
  }
  if (decimalValue >= 65 && decimalValue <= 90) {
    return `In ASCII text code, ${decimalValue} is the capital letter "${String.fromCharCode(decimalValue)}"!`;
  }
  if (decimalValue >= 97 && decimalValue <= 122) {
    return `In ASCII text code, ${decimalValue} is the lowercase letter "${String.fromCharCode(decimalValue)}"!`;
  }
  if ((decimalValue & (decimalValue - 1)) === 0) {
    return `${decimalValue} is a clean power of 2 — just ONE single switch is ON!`;
  }
  return `${decimalValue} uses ${getActivePlaceValues(decimalToBits(decimalValue)).length} switches turned ON together.`;
}
