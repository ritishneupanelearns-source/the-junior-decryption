import { useCallback, useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import {
  bitsToBinaryString,
  bitsToDecimal,
  parseBinaryInput,
  parseDecimalInput,
  type BitValue,
} from '../logic/binaryMath';
import type { BinaryMode, ChallengeTier } from '../logic/binaryChallenges';
import {
  nextChallenge,
  requestHint,
  resetBits,
  selectAdditionEquation,
  selectBinaryState,
  selectDisplayedBinaryString,
  selectDisplayedBits,
  selectDisplayedDecimal,
  selectIsMastered,
  selectMonitorFact,
  setBitsDirect,
  setDecimalQuickValue,
  setErrorMessage,
  setIntroVisible,
  setMode,
  setSpeedTimerEnabled,
  setTier,
  submitDecodeGuess,
  toggleBit,
} from '../slice/binarySlice';

const SPEED_ROUND_SECONDS = 60;

export function useBinaryController() {
  const dispatch = useAppDispatch();
  const state = useAppSelector(selectBinaryState);
  const displayedBits = useAppSelector(selectDisplayedBits);
  const displayedDecimal = useAppSelector(selectDisplayedDecimal);
  const displayedBinaryString = useAppSelector(selectDisplayedBinaryString);
  const additionEquation = useAppSelector(selectAdditionEquation);
  const monitorFact = useAppSelector(selectMonitorFact);
  const isMastered = useAppSelector(selectIsMastered);

  const [decimalDraft, setDecimalDraft] = useState<string>('0');
  const [binaryDraft, setBinaryDraft] = useState<string>('00000000');
  const [decodeGuessDraft, setDecodeGuessDraft] = useState<string>('');
  const [secondsLeft, setSecondsLeft] = useState<number>(SPEED_ROUND_SECONDS);
  const [speedRoundFinished, setSpeedRoundFinished] = useState<boolean>(false);

  const syncDraftsToBits = useCallback((bits: readonly BitValue[]) => {
    setDecimalDraft(String(bitsToDecimal(bits)));
    setBinaryDraft(bitsToBinaryString(bits));
  }, []);

  const handleToggleBit = useCallback(
    (index: number) => {
      if (state.mode === 'decode') {
        return;
      }
      if (state.mode === 'build' && state.lastAttemptStatus === 'correct') {
        return;
      }
      dispatch(toggleBit(index));
      const nextBits = state.bits.map((b, i) =>
        i === index ? ((b === 1 ? 0 : 1) as BitValue) : b,
      );
      syncDraftsToBits(nextBits);
    },
    [dispatch, state.bits, state.lastAttemptStatus, state.mode, syncDraftsToBits],
  );

  const handleResetBits = useCallback(() => {
    if (state.mode === 'decode') {
      return;
    }
    if (state.mode === 'build' && state.lastAttemptStatus === 'correct') {
      return;
    }
    dispatch(resetBits());
    setDecimalDraft('0');
    setBinaryDraft('00000000');
  }, [dispatch, state.lastAttemptStatus, state.mode]);

  const handleDecimalChange = useCallback(
    (raw: string) => {
      setDecimalDraft(raw);
      if (raw.trim() === '') {
        dispatch(setErrorMessage(null));
        return;
      }
      const parsed = parseDecimalInput(raw);
      if (!parsed.ok) {
        dispatch(setErrorMessage(parsed.error));
        return;
      }
      dispatch(setDecimalQuickValue(parsed.value));
      setBinaryDraft(parsed.value.toString(2).padStart(8, '0'));
    },
    [dispatch],
  );

  const handleDecimalBlur = useCallback(() => {
    // Re-sync empty or leading-zero input cleanly with live switches
    setDecimalDraft(String(displayedDecimal));
    setBinaryDraft(displayedBinaryString);
    dispatch(setErrorMessage(null));
  }, [dispatch, displayedBinaryString, displayedDecimal]);

  const handleBinaryChange = useCallback(
    (raw: string) => {
      setBinaryDraft(raw);
      if (raw.trim() === '') {
        dispatch(setErrorMessage(null));
        return;
      }
      const parsed = parseBinaryInput(raw);
      if (!parsed.ok) {
        dispatch(setErrorMessage(parsed.error));
        return;
      }
      dispatch(setBitsDirect(parsed.value));
      setDecimalDraft(String(bitsToDecimal(parsed.value)));
    },
    [dispatch],
  );

  const handleBinaryBlur = useCallback(() => {
    setBinaryDraft(displayedBinaryString);
    setDecimalDraft(String(displayedDecimal));
    dispatch(setErrorMessage(null));
  }, [dispatch, displayedBinaryString, displayedDecimal]);

  const handleDecodeGuessChange = useCallback(
    (raw: string) => {
      setDecodeGuessDraft(raw);
      if (state.errorMessage) {
        dispatch(setErrorMessage(null));
      }
    },
    [dispatch, state.errorMessage],
  );

  const handleDecodeSubmit = useCallback(() => {
    switch (state.decodeDirection) {
      case 'decimal-to-binary': {
        const parsed = parseBinaryInput(decodeGuessDraft);
        if (!parsed.ok) {
          dispatch(setErrorMessage(parsed.error));
          return;
        }
        dispatch(submitDecodeGuess(bitsToDecimal(parsed.value)));
        break;
      }
      case 'binary-to-decimal': {
        const parsed = parseDecimalInput(decodeGuessDraft);
        if (!parsed.ok) {
          dispatch(setErrorMessage(parsed.error));
          return;
        }
        dispatch(submitDecodeGuess(parsed.value));
        break;
      }
    }
  }, [decodeGuessDraft, dispatch, state.decodeDirection]);

  const handleSelectMode = useCallback(
    (mode: BinaryMode) => {
      dispatch(setMode(mode));
      setDecimalDraft('0');
      setBinaryDraft('00000000');
      setDecodeGuessDraft('');
      setSpeedRoundFinished(false);
      setSecondsLeft(SPEED_ROUND_SECONDS);
    },
    [dispatch],
  );

  const handleSelectTier = useCallback(
    (tier: ChallengeTier) => {
      dispatch(setTier(tier));
      setDecimalDraft('0');
      setBinaryDraft('00000000');
      setDecodeGuessDraft('');
    },
    [dispatch],
  );

  const handleNextChallenge = useCallback(() => {
    dispatch(nextChallenge());
    setDecimalDraft('0');
    setBinaryDraft('00000000');
    setDecodeGuessDraft('');
  }, [dispatch]);

  const handleToggleSpeedTimer = useCallback(
    (enabled: boolean) => {
      dispatch(setSpeedTimerEnabled(enabled));
      setSecondsLeft(SPEED_ROUND_SECONDS);
      setSpeedRoundFinished(false);
    },
    [dispatch],
  );

  // Keyboard shortcuts: keys 1..8 match place values from right (1 = 1s, 8 = 128s)
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target;
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      if (event.key >= '1' && event.key <= '8') {
        const rightToLeftIndex = 8 - Number(event.key);
        handleToggleBit(rightToLeftIndex);
      } else if (event.key.toLowerCase() === 'r') {
        handleResetBits();
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleResetBits, handleToggleBit]);

  useEffect(() => {
    if (!state.speedTimerEnabled || state.mode === 'explore' || speedRoundFinished) {
      return;
    }

    const timerId = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setSpeedRoundFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [speedRoundFinished, state.mode, state.speedTimerEnabled]);

  return {
    state,
    displayedBits,
    displayedDecimal,
    displayedBinaryString,
    additionEquation,
    monitorFact,
    isMastered,
    decimalDraft,
    binaryDraft,
    decodeGuessDraft,
    secondsLeft,
    speedRoundFinished,
    handleToggleBit,
    handleResetBits,
    handleDecimalChange,
    handleDecimalBlur,
    handleBinaryChange,
    handleBinaryBlur,
    handleDecodeGuessChange,
    handleDecodeSubmit,
    handleSelectMode,
    handleSelectTier,
    handleNextChallenge,
    handleToggleSpeedTimer,
    requestHint: () => dispatch(requestHint()),
    setIntroVisible: (visible: boolean) => dispatch(setIntroVisible(visible)),
    clearError: () => dispatch(setErrorMessage(null)),
  };
}
