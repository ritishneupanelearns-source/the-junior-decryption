import { describe, expect, it } from 'vitest';
import {
  buildPlaybackSchedule,
  encodeTextToMorseString,
  encodeTextToTokens,
  MORSE_BY_CHAR,
  parseMorseSignalInput,
  sanitizeMorseText,
  traceLetterSteps,
} from '../logic/morseCode';
import { checkDecodeAnswer, checkEncodeAnswer } from '../logic/morseChallenges';

describe('morseCode domain logic', () => {
  it('encodes SOS and full English alphabet accurately', () => {
    expect(encodeTextToMorseString('SOS')).toBe('... --- ...');
    expect(encodeTextToMorseString('HI MOM')).toBe('.... .. / -- --- --');

    for (const [ch, code] of Object.entries(MORSE_BY_CHAR)) {
      const parsed = parseMorseSignalInput(code);
      expect(parsed.ok).toBe(true);
      if (parsed.ok) {
        expect(parsed.decodedText).toBe(ch);
      }
    }
  });

  it('sanitizes unsupported symbols and truncates past 60 chars cleanly', () => {
    const res = sanitizeMorseText('  hello @world!!  ');
    expect(res.cleanText).toBe('HELLO WORLD ');
    expect(res.ignoredChars).toEqual(['@', '!']);
    expect(res.wasTruncated).toBe(false);

    const long = sanitizeMorseText('A'.repeat(75));
    expect(long.cleanText).toHaveLength(60);
    expect(long.wasTruncated).toBe(true);
  });

  it('validates Morse signal input edge cases cleanly', () => {
    expect(parseMorseSignalInput('   ').ok).toBe(false);
    expect(parseMorseSignalInput('abc').ok).toBe(false);

    const unicode = parseMorseSignalInput('••• ——— •••');
    expect(unicode.ok).toBe(true);
    if (unicode.ok) {
      expect(unicode.decodedText).toBe('SOS');
    }

    const unknown = parseMorseSignalInput('........');
    expect(unknown.ok).toBe(true);
    if (unknown.ok) {
      expect(unknown.decodedText).toBe('?');
      expect(unknown.unknownCodes).toEqual(['........']);
    }
  });

  it('traces Receive Morse tree steps and builds audio schedules', () => {
    const stepsA = traceLetterSteps('A');
    expect(stepsA).toEqual([
      { signal: '.', signalLabel: 'Dot', nodeChar: 'E', partialCode: '.' },
      { signal: '-', signalLabel: 'Dash', nodeChar: 'A', partialCode: '.-' },
    ]);

    const tokens = encodeTextToTokens('ET');
    const schedule = buildPlaybackSchedule(tokens, 12);
    expect(schedule.events).toHaveLength(2);
    expect(schedule.events[0]?.durationMs).toBe(100);
    expect(schedule.events[1]?.durationMs).toBe(300);
    expect(schedule.totalMs).toBeGreaterThan(schedule.events[1]?.startMs ?? 0);
  });

  it('evaluates Encode and Decode Morse challenge answers', () => {
    expect(checkEncodeAnswer('SOS', '... --- ...').ok).toBe(true);
    expect(checkEncodeAnswer('SOS', '.........').ok).toBe(false);
    expect(checkDecodeAnswer('CAT', ' cat ').ok).toBe(true);
    expect(checkDecodeAnswer('CAT', '').ok).toBe(false);
  });
});
