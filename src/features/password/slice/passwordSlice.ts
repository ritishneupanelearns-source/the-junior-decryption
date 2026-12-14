import { createSelector, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import {
  DECODE_TRAP_QUESTIONS,
  evaluateMakeMission,
  MAKE_MISSIONS,
  PASSWORD_MASTERY_GOAL,
  pickNextDecodeQuestion,
  pickNextMakeMission,
  type DecodeTrapQuestion,
  type MakeMission,
  type PasswordMode,
  type TrapOptionId,
} from '../logic/passwordChallenges';
import {
  buildKidSafePassphrase,
  evaluatePasswordStrength,
  pickKidSafeWord,
  pickRandomSymbol,
  pickRandomTwoDigitNumber,
} from '../logic/passwordStrength';

export type PasswordAttemptStatus = 'idle' | 'correct' | 'wrong' | 'hint';
export type PasswordBoostKind = 'word' | 'upper' | 'number' | 'symbol' | 'passphrase';

export interface PasswordHistoryEntry {
  id: number;
  preview: string;
  length: number;
  crackTimeLabel: string;
  levelLabel: string;
}

export interface PasswordState {
  mode: PasswordMode;
  draft: string;
  showCharacters: boolean;
  activeMakeId: string;
  activeDecodeId: string;
  selectedTrapId: TrapOptionId | null;
  solvedCount: number;
  streak: number;
  lastAttemptStatus: PasswordAttemptStatus;
  feedbackMessage: string | null;
  history: PasswordHistoryEntry[];
  nextHistoryId: number;
}

const INITIAL_DRAFT = 'cats123';

function pushHistoryEntry(state: PasswordState, text: string): void {
  const clean = text.trim();
  if (!clean) {
    return;
  }
  const analysis = evaluatePasswordStrength(clean);
  const masked = clean.length <= 4 ? clean : `${clean.slice(0, 3)}···${clean.slice(-2)}`;
  const entry: PasswordHistoryEntry = {
    id: state.nextHistoryId,
    preview: masked,
    length: analysis.length,
    crackTimeLabel: analysis.crackTimeLabel,
    levelLabel: analysis.levelLabel,
  };
  state.nextHistoryId += 1;
  state.history = [entry, ...state.history.filter((h) => h.preview !== masked)].slice(
    0,
    6,
  );
}

function getMakeMissionById(id: string): MakeMission {
  return MAKE_MISSIONS.find((m) => m.id === id) ?? pickNextMakeMission();
}

function getDecodeQuestionById(id: string): DecodeTrapQuestion {
  return DECODE_TRAP_QUESTIONS.find((q) => q.id === id) ?? pickNextDecodeQuestion();
}

const initialState: PasswordState = {
  mode: 'explore',
  draft: INITIAL_DRAFT,
  showCharacters: true,
  activeMakeId: 'make-century',
  activeDecodeId: 'trap-leet',
  selectedTrapId: null,
  solvedCount: 0,
  streak: 0,
  lastAttemptStatus: 'idle',
  feedbackMessage: null,
  history: [],
  nextHistoryId: 1,
};

const passwordSlice = createSlice({
  name: 'password',
  initialState,
  reducers: {
    setPasswordMode(state, action: PayloadAction<PasswordMode>) {
      state.mode = action.payload;
      state.lastAttemptStatus = 'idle';
      state.feedbackMessage = null;
      state.selectedTrapId = null;
      switch (action.payload) {
        case 'explore':
          if (!state.draft) {
            state.draft = INITIAL_DRAFT;
          }
          break;
        case 'make':
          state.draft = '';
          break;
        case 'decode':
          break;
      }
    },
    setPasswordDraft(state, action: PayloadAction<string>) {
      state.draft = action.payload.slice(0, 64);
      state.lastAttemptStatus = 'idle';
      state.feedbackMessage = null;
    },
    toggleShowCharacters(state) {
      state.showCharacters = !state.showCharacters;
    },
    applyPasswordBoost(state, action: PayloadAction<PasswordBoostKind>) {
      const current = state.draft;
      let next = current;
      switch (action.payload) {
        case 'word': {
          const word = pickKidSafeWord(current);
          next = current ? `${current}-${word}` : word;
          break;
        }
        case 'upper': {
          const idx = current.search(/[a-z]/);
          const targetChar = idx >= 0 ? current[idx] : undefined;
          if (idx >= 0 && targetChar) {
            next = `${current.slice(0, idx)}${targetChar.toUpperCase()}${current.slice(idx + 1)}`;
          } else {
            const word = pickKidSafeWord(current);
            const cap = word.charAt(0).toUpperCase() + word.slice(1);
            next = current ? `${current}-${cap}` : cap;
          }
          break;
        }
        case 'number':
          next = `${current}${pickRandomTwoDigitNumber()}`;
          break;
        case 'symbol':
          next = `${current}${pickRandomSymbol()}`;
          break;
        case 'passphrase':
          next = buildKidSafePassphrase(3);
          break;
      }
      state.draft = next.slice(0, 64);
      state.lastAttemptStatus = 'idle';
      state.feedbackMessage = null;
      pushHistoryEntry(state, state.draft);
    },
    clearPasswordDraft(state) {
      state.draft = '';
      state.lastAttemptStatus = 'idle';
      state.feedbackMessage = null;
    },
    recordPresetTest(state, action: PayloadAction<string>) {
      state.draft = action.payload.slice(0, 64);
      state.lastAttemptStatus = 'idle';
      state.feedbackMessage = null;
      pushHistoryEntry(state, state.draft);
    },
    submitMakeAttempt(state) {
      const mission = getMakeMissionById(state.activeMakeId);
      const analysis = evaluatePasswordStrength(state.draft);
      const result = evaluateMakeMission(mission, analysis);
      pushHistoryEntry(state, state.draft);

      if (result.passed) {
        state.solvedCount += 1;
        state.streak += 1;
        state.lastAttemptStatus = 'correct';
        state.feedbackMessage = result.reason;
      } else {
        state.streak = 0;
        state.lastAttemptStatus = 'wrong';
        state.feedbackMessage = result.reason;
      }
    },
    submitDecodeChoice(state, action: PayloadAction<TrapOptionId>) {
      const question = getDecodeQuestionById(state.activeDecodeId);
      state.selectedTrapId = action.payload;
      if (action.payload === question.correctTrap) {
        state.solvedCount += 1;
        state.streak += 1;
        state.lastAttemptStatus = 'correct';
        state.feedbackMessage = `Spot on! ${question.explanation}`;
      } else {
        state.streak = 0;
        state.lastAttemptStatus = 'wrong';
        state.feedbackMessage = `Not quite — ${question.hint}`;
      }
    },
    requestPasswordHint(state) {
      state.lastAttemptStatus = 'hint';
      switch (state.mode) {
        case 'make':
          state.feedbackMessage = getMakeMissionById(state.activeMakeId).hint;
          break;
        case 'decode':
          state.feedbackMessage = getDecodeQuestionById(state.activeDecodeId).hint;
          break;
        case 'explore':
          state.feedbackMessage =
            'Tap "Safe Passphrase" or combine "+ Word", "Aa Upper", "+ Number", and "+ Symbol"!';
          break;
      }
    },
    nextPasswordChallenge(state) {
      state.lastAttemptStatus = 'idle';
      state.feedbackMessage = null;
      state.selectedTrapId = null;
      switch (state.mode) {
        case 'make':
          state.activeMakeId = pickNextMakeMission(state.activeMakeId).id;
          state.draft = '';
          break;
        case 'decode':
          state.activeDecodeId = pickNextDecodeQuestion(state.activeDecodeId).id;
          break;
        case 'explore':
          break;
      }
    },
    clearPasswordHistory(state) {
      state.history = [];
    },
  },
});

export const {
  applyPasswordBoost,
  clearPasswordDraft,
  clearPasswordHistory,
  nextPasswordChallenge,
  recordPresetTest,
  requestPasswordHint,
  setPasswordDraft,
  setPasswordMode,
  submitDecodeChoice,
  submitMakeAttempt,
  toggleShowCharacters,
} = passwordSlice.actions;

export const passwordReducer = passwordSlice.reducer;

export const selectPasswordState = (state: { password: PasswordState }): PasswordState =>
  state.password;

export const selectActiveMakeMission = createSelector(
  [selectPasswordState],
  (ps): MakeMission => getMakeMissionById(ps.activeMakeId),
);

export const selectActiveDecodeQuestion = createSelector(
  [selectPasswordState],
  (ps): DecodeTrapQuestion => getDecodeQuestionById(ps.activeDecodeId),
);

export const selectPasswordAnalysis = createSelector(
  [selectPasswordState, selectActiveDecodeQuestion],
  (ps, decodeQuestion) => {
    const targetText = ps.mode === 'decode' ? decodeQuestion.samplePassword : ps.draft;
    return evaluatePasswordStrength(targetText);
  },
);

export const selectIsPasswordMastered = createSelector(
  [selectPasswordState],
  (ps) => ps.solvedCount >= PASSWORD_MASTERY_GOAL,
);
