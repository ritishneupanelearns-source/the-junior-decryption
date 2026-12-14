import { useCallback, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import type { PasswordMode, TrapOptionId } from '../logic/passwordChallenges';
import {
  applyPasswordBoost,
  clearPasswordDraft,
  clearPasswordHistory,
  nextPasswordChallenge,
  type PasswordBoostKind,
  recordPresetTest,
  requestPasswordHint,
  selectActiveDecodeQuestion,
  selectActiveMakeMission,
  selectIsPasswordMastered,
  selectPasswordAnalysis,
  selectPasswordState,
  setPasswordDraft,
  setPasswordMode,
  submitDecodeChoice,
  submitMakeAttempt,
  toggleShowCharacters,
} from '../slice/passwordSlice';

export function usePasswordController() {
  const dispatch = useAppDispatch();
  const state = useAppSelector(selectPasswordState);
  const analysis = useAppSelector(selectPasswordAnalysis);
  const activeMakeMission = useAppSelector(selectActiveMakeMission);
  const activeDecodeQuestion = useAppSelector(selectActiveDecodeQuestion);
  const isMastered = useAppSelector(selectIsPasswordMastered);
  const [copiedNote, setCopiedNote] = useState<string | null>(null);

  const handleSelectMode = useCallback(
    (mode: PasswordMode) => {
      setCopiedNote(null);
      dispatch(setPasswordMode(mode));
    },
    [dispatch],
  );

  const handleDraftChange = useCallback(
    (value: string) => {
      setCopiedNote(null);
      dispatch(setPasswordDraft(value));
    },
    [dispatch],
  );

  const handleToggleVisibility = useCallback(() => {
    dispatch(toggleShowCharacters());
  }, [dispatch]);

  const handleBoost = useCallback(
    (kind: PasswordBoostKind) => {
      setCopiedNote(null);
      dispatch(applyPasswordBoost(kind));
    },
    [dispatch],
  );

  const handleClearDraft = useCallback(() => {
    setCopiedNote(null);
    dispatch(clearPasswordDraft());
  }, [dispatch]);

  const handleApplyPreset = useCallback(
    (presetValue: string) => {
      setCopiedNote(null);
      dispatch(recordPresetTest(presetValue));
    },
    [dispatch],
  );

  const handleSubmitMake = useCallback(() => {
    dispatch(submitMakeAttempt());
  }, [dispatch]);

  const handleSelectTrap = useCallback(
    (choice: TrapOptionId) => {
      dispatch(submitDecodeChoice(choice));
    },
    [dispatch],
  );

  const handleRequestHint = useCallback(() => {
    dispatch(requestPasswordHint());
  }, [dispatch]);

  const handleNextChallenge = useCallback(() => {
    setCopiedNote(null);
    dispatch(nextPasswordChallenge());
  }, [dispatch]);

  const handleClearHistory = useCallback(() => {
    dispatch(clearPasswordHistory());
  }, [dispatch]);

  const handleCopyPassword = useCallback(async () => {
    if (!state.draft) {
      setCopiedNote('Nothing to copy yet — build or type a pretend password first!');
      return;
    }
    try {
      await globalThis.navigator?.clipboard?.writeText(state.draft);
      setCopiedNote('Copied pretend password to clipboard!');
    } catch {
      setCopiedNote(
        'Clipboard permission was blocked — you can select and copy directly.',
      );
    }
  }, [state.draft]);

  return {
    state,
    analysis,
    activeMakeMission,
    activeDecodeQuestion,
    isMastered,
    copiedNote,
    handleSelectMode,
    handleDraftChange,
    handleToggleVisibility,
    handleBoost,
    handleClearDraft,
    handleApplyPreset,
    handleSubmitMake,
    handleSelectTrap,
    handleRequestHint,
    handleNextChallenge,
    handleClearHistory,
    handleCopyPassword,
  };
}
