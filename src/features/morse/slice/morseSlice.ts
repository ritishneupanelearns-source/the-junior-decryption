import { createSelector, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import {
  DEFAULT_MORSE_WPM,
  encodeTextToMorseString,
  encodeTextToTokens,
  formatMorseSymbols,
  getActiveNodeIdsForCode,
  parseMorseSignalInput,
  traceLetterSteps,
} from '../logic/morseCode';
import {
  checkDecodeAnswer,
  checkEncodeAnswer,
  MORSE_MASTERY_GOAL,
  pickMorseTarget,
  type MorseMode,
  type MorseTier,
} from '../logic/morseChallenges';

export type MorseAttemptStatus = 'idle' | 'correct' | 'wrong' | 'hint';

export interface MorseFeedLine {
  id: number;
  label: string;
  morse: string;
  decoded: string;
  kind: 'tx' | 'rx' | 'mission';
}

export interface MorseState {
  mode: MorseMode;
  tier: MorseTier;
  textInput: string;
  morseInput: string;
  focusedChar: string | null;
  targetWord: string | null;
  solvedCount: number;
  streak: number;
  wpm: number;
  muted: boolean;
  isPlaying: boolean;
  activeCharIndex: number | null;
  activeSignalIndex: number | null;
  activeFlashOn: boolean;
  feedLines: MorseFeedLine[];
  nextFeedId: number;
  lastAttemptStatus: MorseAttemptStatus;
  feedbackMessage: string | null;
  errorMessage: string | null;
}

const INITIAL_WORD = 'SOS';

function appendFeed(state: MorseState, entry: Omit<MorseFeedLine, 'id'>): void {
  const next: MorseFeedLine = { id: state.nextFeedId, ...entry };
  state.nextFeedId += 1;
  state.feedLines = [...state.feedLines.slice(-7), next];
}

function startChallenge(state: MorseState, mode: 'encode' | 'decode'): void {
  const target = pickMorseTarget(state.tier, state.targetWord);
  const morse = encodeTextToMorseString(target);
  state.targetWord = target;
  state.lastAttemptStatus = 'idle';
  state.feedbackMessage = null;
  state.errorMessage = null;
  state.isPlaying = false;
  state.activeCharIndex = null;
  state.activeSignalIndex = null;
  state.activeFlashOn = false;

  switch (mode) {
    case 'encode':
      state.textInput = target;
      state.morseInput = '';
      state.focusedChar = target.charAt(0) || null;
      break;
    case 'decode':
      state.textInput = '';
      state.morseInput = morse;
      state.focusedChar = null;
      appendFeed(state, {
        label: 'INCOMING',
        morse: formatMorseSymbols(morse),
        decoded: '???',
        kind: 'mission',
      });
      break;
  }
}

const initialState: MorseState = {
  mode: 'explore',
  tier: 'letters',
  textInput: INITIAL_WORD,
  morseInput: encodeTextToMorseString(INITIAL_WORD),
  focusedChar: 'S',
  targetWord: null,
  solvedCount: 0,
  streak: 0,
  wpm: DEFAULT_MORSE_WPM,
  muted: false,
  isPlaying: false,
  activeCharIndex: null,
  activeSignalIndex: null,
  activeFlashOn: false,
  feedLines: [
    {
      id: 1,
      label: 'SIGNAL',
      morse: formatMorseSymbols(encodeTextToMorseString(INITIAL_WORD)),
      decoded: INITIAL_WORD,
      kind: 'rx',
    },
  ],
  nextFeedId: 2,
  lastAttemptStatus: 'idle',
  feedbackMessage: null,
  errorMessage: null,
};

export const morseSlice = createSlice({
  name: 'morse',
  initialState,
  reducers: {
    setMorseMode(state, action: PayloadAction<MorseMode>) {
      const nextMode = action.payload;
      state.mode = nextMode;
      state.errorMessage = null;
      state.lastAttemptStatus = 'idle';
      state.feedbackMessage = null;
      state.isPlaying = false;
      state.activeCharIndex = null;
      state.activeSignalIndex = null;
      state.activeFlashOn = false;

      switch (nextMode) {
        case 'explore':
          state.targetWord = null;
          if (!state.textInput) {
            state.textInput = INITIAL_WORD;
            state.morseInput = encodeTextToMorseString(INITIAL_WORD);
          }
          state.focusedChar = state.textInput.trim().slice(-1) || 'S';
          break;
        case 'encode':
        case 'decode':
          startChallenge(state, nextMode);
          break;
      }
    },

    setMorseTier(state, action: PayloadAction<MorseTier>) {
      state.tier = action.payload;
      if (state.mode === 'encode' || state.mode === 'decode') {
        startChallenge(state, state.mode);
      }
    },

    setExploreText(state, action: PayloadAction<string>) {
      if (state.mode !== 'explore') {
        return;
      }
      const nextText = action.payload;
      state.textInput = nextText;
      state.morseInput = encodeTextToMorseString(nextText);
      state.errorMessage = null;
      const lastChar = nextText.replace(/\s+/g, '').slice(-1);
      state.focusedChar = lastChar || null;
    },

    setMorseSignalDraft(state, action: PayloadAction<string>) {
      state.morseInput = action.payload;
      state.errorMessage = null;

      if (state.mode === 'explore') {
        const parsed = parseMorseSignalInput(action.payload);
        if (parsed.ok) {
          state.textInput = parsed.decodedText;
          const lastValid = parsed.decodedText.replace(/[^A-Z0-9]/g, '').slice(-1);
          state.focusedChar = lastValid || null;
        }
      }
    },

    setFocusedChar(state, action: PayloadAction<string | null>) {
      state.focusedChar = action.payload;
    },

    pushFeedLine(state, action: PayloadAction<Omit<MorseFeedLine, 'id'>>) {
      appendFeed(state, action.payload);
    },

    clearFeedLines(state) {
      state.feedLines = [];
    },

    setPlaybackState(
      state,
      action: PayloadAction<{
        isPlaying: boolean;
        charIndex: number | null;
        signalIndex: number | null;
        flashOn: boolean;
      }>,
    ) {
      state.isPlaying = action.payload.isPlaying;
      state.activeCharIndex = action.payload.charIndex;
      state.activeSignalIndex = action.payload.signalIndex;
      state.activeFlashOn = action.payload.flashOn;
    },

    setMorseWpm(state, action: PayloadAction<number>) {
      state.wpm = Math.max(6, Math.min(20, action.payload));
    },

    toggleMorseMuted(state) {
      state.muted = !state.muted;
    },

    submitMorseChallenge(state, action: PayloadAction<string>) {
      if (!state.targetWord || state.lastAttemptStatus === 'correct') {
        return;
      }
      state.errorMessage = null;

      switch (state.mode) {
        case 'encode': {
          const result = checkEncodeAnswer(state.targetWord, state.morseInput);
          if (result.ok) {
            state.lastAttemptStatus = 'correct';
            state.feedbackMessage = result.message;
            state.solvedCount += 1;
            state.streak += 1;
            if (state.tier === 'letters' && state.solvedCount >= 3) {
              state.tier = 'words';
            }
            appendFeed(state, {
              label: 'SENT',
              morse: formatMorseSymbols(encodeTextToMorseString(state.targetWord)),
              decoded: state.targetWord,
              kind: 'tx',
            });
          } else {
            state.lastAttemptStatus = 'wrong';
            state.streak = 0;
            state.feedbackMessage = result.message;
          }
          break;
        }
        case 'decode': {
          const result = checkDecodeAnswer(state.targetWord, action.payload);
          if (result.ok) {
            state.lastAttemptStatus = 'correct';
            state.feedbackMessage = result.message;
            state.textInput = state.targetWord;
            state.solvedCount += 1;
            state.streak += 1;
            if (state.tier === 'letters' && state.solvedCount >= 3) {
              state.tier = 'words';
            }
            appendFeed(state, {
              label: 'DECODED',
              morse: formatMorseSymbols(state.morseInput),
              decoded: state.targetWord,
              kind: 'rx',
            });
          } else {
            state.lastAttemptStatus = 'wrong';
            state.streak = 0;
            state.feedbackMessage = result.message;
          }
          break;
        }
        case 'explore':
          break;
      }
    },

    requestMorseHint(state) {
      if (!state.targetWord) {
        return;
      }
      state.lastAttemptStatus = 'hint';
      switch (state.mode) {
        case 'encode': {
          const first = state.targetWord.charAt(0);
          const code = encodeTextToMorseString(first);
          state.focusedChar = first;
          state.feedbackMessage = `Hint: Start with "${first}" = ${formatMorseSymbols(code)}. Follow ★ on the tree!`;
          break;
        }
        case 'decode': {
          const first = state.targetWord.charAt(0);
          state.feedbackMessage = `Hint: The first letter is "${first}". Trace the rest on the Receive Morse chart!`;
          break;
        }
        case 'explore':
          break;
      }
    },

    nextMorseChallenge(state) {
      if (state.mode === 'encode' || state.mode === 'decode') {
        startChallenge(state, state.mode);
      }
    },

    setMorseError(state, action: PayloadAction<string | null>) {
      state.errorMessage = action.payload;
    },
  },
});

export const {
  setMorseMode,
  setMorseTier,
  setExploreText,
  setMorseSignalDraft,
  setFocusedChar,
  pushFeedLine,
  clearFeedLines,
  setPlaybackState,
  setMorseWpm,
  toggleMorseMuted,
  submitMorseChallenge,
  requestMorseHint,
  nextMorseChallenge,
  setMorseError,
} = morseSlice.actions;

export const morseReducer = morseSlice.reducer;

interface MorseSliceRoot {
  morse: MorseState;
}

export const selectMorseState = (state: MorseSliceRoot): MorseState => state.morse;

export const selectSourceTextForMonitor = createSelector([selectMorseState], (morse) => {
  switch (morse.mode) {
    case 'explore':
      return morse.textInput;
    case 'encode':
      return morse.targetWord ?? '';
    case 'decode':
      return morse.targetWord ?? '';
  }
});

export const selectMorseTokens = createSelector(
  [selectSourceTextForMonitor],
  encodeTextToTokens,
);

export const selectDisplayTokens = createSelector(
  [selectMorseState, selectMorseTokens],
  (morse, tokens) => {
    if (morse.mode === 'encode') {
      return encodeTextToTokens(morse.targetWord ?? '');
    }
    return tokens;
  },
);

export const selectActiveTraceChar = createSelector(
  [selectMorseState, selectDisplayTokens],
  (morse, tokens) => {
    if (
      morse.isPlaying &&
      morse.activeCharIndex !== null &&
      tokens[morse.activeCharIndex] &&
      !tokens[morse.activeCharIndex]?.isWordGap
    ) {
      return tokens[morse.activeCharIndex]?.char ?? null;
    }
    if (morse.mode === 'decode' && morse.lastAttemptStatus !== 'correct') {
      return null;
    }
    return morse.focusedChar;
  },
);

export const selectActiveTraceSteps = createSelector([selectActiveTraceChar], (ch) =>
  ch ? traceLetterSteps(ch) : [],
);

export const selectHighlightedTreeNodes = createSelector(
  [selectMorseState, selectActiveTraceChar],
  (morse, ch) => {
    if (!ch) {
      return morse.isPlaying ? ['START'] : [];
    }
    return getActiveNodeIdsForCode(encodeTextToMorseString(ch));
  },
);

export const selectIsMorseMastered = createSelector(
  [selectMorseState],
  (morse) => morse.solvedCount >= MORSE_MASTERY_GOAL,
);
