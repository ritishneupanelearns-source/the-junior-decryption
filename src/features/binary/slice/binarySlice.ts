import { createSelector, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import {
  bitsToBinaryString,
  bitsToDecimal,
  createEmptyBits,
  decimalToBits,
  formatAdditionEquation,
  getActivePlaceValues,
  getMonitorFunFact,
  toggleBitAt,
  type BitValue,
} from '../logic/binaryMath';
import {
  buildChallengeState,
  buildConversionHint,
  buildDecodeHint,
  MASTERY_GOAL,
  type BinaryMode,
  type ChallengeTier,
  type DecodeDirection,
} from '../logic/binaryChallenges';

export type AttemptStatus = 'idle' | 'correct' | 'hint' | 'wrong-guess';

export interface BinaryState {
  mode: BinaryMode;
  bits: BitValue[];
  showIntro: boolean;
  tier: ChallengeTier;
  decodeDirection: DecodeDirection;
  targetNumber: number | null;
  puzzleBits: BitValue[];
  solvedCount: number;
  streak: number;
  speedTimerEnabled: boolean;
  lastAttemptStatus: AttemptStatus;
  feedbackMessage: string | null;
  errorMessage: string | null;
}

const initialState: BinaryState = {
  mode: 'explore',
  bits: createEmptyBits(),
  showIntro: true,
  tier: 'starter-4bit',
  decodeDirection: 'binary-to-decimal',
  targetNumber: null,
  puzzleBits: createEmptyBits(),
  solvedCount: 0,
  streak: 0,
  speedTimerEnabled: false,
  lastAttemptStatus: 'idle',
  feedbackMessage: null,
  errorMessage: null,
};

function applyMatchSuccess(state: BinaryState, message: string): void {
  state.lastAttemptStatus = 'correct';
  state.feedbackMessage = message;
  state.solvedCount += 1;
  state.streak += 1;
  if (state.tier === 'starter-4bit' && state.solvedCount >= 3) {
    state.tier = 'full-8bit';
  }
}

function startFreshChallenge(state: BinaryState): void {
  const challenge = buildChallengeState(
    state.tier,
    state.targetNumber,
    state.solvedCount,
  );
  state.targetNumber = challenge.targetNumber;
  state.puzzleBits = challenge.puzzleBits;
  state.decodeDirection = challenge.decodeDirection;
  state.bits = createEmptyBits();
  state.lastAttemptStatus = 'idle';
  state.feedbackMessage = null;
  state.errorMessage = null;
}

export const binarySlice = createSlice({
  name: 'binary',
  initialState,
  reducers: {
    setMode(state, action: PayloadAction<BinaryMode>) {
      const nextMode = action.payload;
      state.mode = nextMode;
      state.errorMessage = null;
      state.lastAttemptStatus = 'idle';
      state.feedbackMessage = null;

      switch (nextMode) {
        case 'explore':
          state.targetNumber = null;
          state.puzzleBits = createEmptyBits();
          state.decodeDirection = 'binary-to-decimal';
          break;
        case 'build':
        case 'decode':
          startFreshChallenge(state);
          break;
      }
    },

    toggleBit(state, action: PayloadAction<number>) {
      if (state.mode === 'decode') {
        return;
      }
      if (state.mode === 'build' && state.lastAttemptStatus === 'correct') {
        return;
      }
      state.bits = toggleBitAt(state.bits, action.payload);
      state.errorMessage = null;

      if (state.mode === 'build' && state.targetNumber !== null) {
        const current = bitsToDecimal(state.bits);
        if (current === state.targetNumber) {
          applyMatchSuccess(
            state,
            `Awesome! You built ${state.targetNumber} (${bitsToBinaryString(state.bits)})!`,
          );
        } else {
          state.lastAttemptStatus = 'idle';
          state.feedbackMessage = null;
        }
      }
    },

    setBitsDirect(state, action: PayloadAction<BitValue[]>) {
      if (state.mode === 'decode') {
        return;
      }
      if (state.mode === 'build' && state.lastAttemptStatus === 'correct') {
        return;
      }
      state.bits = action.payload;
      state.errorMessage = null;

      if (state.mode === 'build' && state.targetNumber !== null) {
        const current = bitsToDecimal(state.bits);
        if (current === state.targetNumber) {
          applyMatchSuccess(
            state,
            `Nailed it! ${state.targetNumber} = ${bitsToBinaryString(state.bits)}!`,
          );
        }
      }
    },

    resetBits(state) {
      if (state.mode === 'decode') {
        return;
      }
      if (state.mode === 'build' && state.lastAttemptStatus === 'correct') {
        return;
      }
      state.bits = createEmptyBits();
      state.errorMessage = null;
      state.lastAttemptStatus = 'idle';
      state.feedbackMessage = null;
    },

    setTier(state, action: PayloadAction<ChallengeTier>) {
      state.tier = action.payload;
      if (state.mode !== 'explore') {
        startFreshChallenge(state);
      }
    },

    requestHint(state) {
      switch (state.mode) {
        case 'build': {
          if (state.targetNumber === null || state.lastAttemptStatus === 'correct') {
            return;
          }
          const hint = buildConversionHint(state.bits, state.targetNumber);
          if (hint.status === 'correct') {
            applyMatchSuccess(state, hint.message);
          } else {
            state.lastAttemptStatus = 'hint';
            state.feedbackMessage = hint.message;
          }
          break;
        }
        case 'decode': {
          if (state.lastAttemptStatus === 'correct') {
            return;
          }
          const active = getActivePlaceValues(state.puzzleBits);
          state.lastAttemptStatus = 'hint';
          if (state.decodeDirection === 'decimal-to-binary') {
            state.feedbackMessage = `Break ${state.targetNumber ?? 0} into switch values: ${active.join(' + ')}. Put 1 in those spots and 0 everywhere else!`;
          } else {
            state.feedbackMessage =
              active.length === 0
                ? 'All switches are 0, so the answer is 0.'
                : `Add up the glowing GREEN switches: ${active.join(' + ')} = ?`;
          }
          break;
        }
        case 'explore':
          break;
      }
    },

    submitDecodeGuess(state, action: PayloadAction<number>) {
      if (state.mode !== 'decode' || state.lastAttemptStatus === 'correct') {
        return;
      }
      const guess = action.payload;
      const actual = bitsToDecimal(state.puzzleBits);
      state.errorMessage = null;

      if (guess === actual) {
        const msg =
          state.decodeDirection === 'decimal-to-binary'
            ? `Spot on! ${actual} in binary is ${bitsToBinaryString(state.puzzleBits)}!`
            : `Spot on! ${bitsToBinaryString(state.puzzleBits)} equals ${actual}!`;
        applyMatchSuccess(state, msg);
      } else {
        state.streak = 0;
        state.lastAttemptStatus = 'wrong-guess';
        state.feedbackMessage = buildDecodeHint(
          state.puzzleBits,
          guess,
          state.decodeDirection,
        );
      }
    },

    nextChallenge(state) {
      if (state.mode === 'explore') {
        return;
      }
      startFreshChallenge(state);
    },

    setIntroVisible(state, action: PayloadAction<boolean>) {
      state.showIntro = action.payload;
    },

    setSpeedTimerEnabled(state, action: PayloadAction<boolean>) {
      state.speedTimerEnabled = action.payload;
    },

    setErrorMessage(state, action: PayloadAction<string | null>) {
      state.errorMessage = action.payload;
    },

    setDecimalQuickValue(state, action: PayloadAction<number>) {
      if (state.mode === 'decode') {
        return;
      }
      state.bits = decimalToBits(action.payload);
      state.errorMessage = null;
      if (state.mode === 'build' && state.targetNumber === action.payload) {
        applyMatchSuccess(
          state,
          `Nice! ${action.payload} = ${bitsToBinaryString(state.bits)}!`,
        );
      }
    },
  },
});

export const {
  setMode,
  toggleBit,
  setBitsDirect,
  resetBits,
  setTier,
  requestHint,
  submitDecodeGuess,
  nextChallenge,
  setIntroVisible,
  setSpeedTimerEnabled,
  setErrorMessage,
  setDecimalQuickValue,
} = binarySlice.actions;

export const binaryReducer = binarySlice.reducer;

interface BinarySliceRoot {
  binary: BinaryState;
}

export const selectBinaryState = (state: BinarySliceRoot): BinaryState => state.binary;

export const selectDisplayedBits = createSelector([selectBinaryState], (binary) =>
  binary.mode === 'decode' ? binary.puzzleBits : binary.bits,
);

export const selectDisplayedDecimal = createSelector(
  [selectDisplayedBits],
  bitsToDecimal,
);

export const selectDisplayedBinaryString = createSelector(
  [selectDisplayedBits],
  bitsToBinaryString,
);

export const selectAdditionEquation = createSelector(
  [selectDisplayedBits],
  formatAdditionEquation,
);

export const selectMonitorFact = createSelector(
  [selectDisplayedDecimal],
  getMonitorFunFact,
);

export const selectIsMastered = createSelector(
  [selectBinaryState],
  (binary) => binary.solvedCount >= MASTERY_GOAL,
);
