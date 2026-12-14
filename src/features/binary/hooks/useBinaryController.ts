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

  // Local text drafts stay in component/hook state per Rules.md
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
      dispatch(toggleBit(index));
      const nextBits = state.bits.map((b, i) =>
        i === index ? ((b === 1 ? 0 : 1) as BitValue) : b,
      );
      syncDraftsToBits(nextBits);
    },
    [dispatch, state.mode, state.bits, syncDraftsToBits],
  );

  const handleResetBits = useCallback(() => {
    dispatch(resetBits());
    setDecimalDraft('0');
    setBinaryDraft('00000000');
  }, [dispatch]);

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
      const nextBin = parsed.value.toString(2).padStart(8, '0');
      setBinaryDraft(nextBin);
    },
    [dispatch],
  );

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

  const handleDecodeSubmit = useCallback(() => {
    const parsed = parseDecimalInput(decodeGuessDraft);
    if (!parsed.ok) {
      dispatch(setErrorMessage(parsed.error));
      return;
    }
    dispatch(submitDecodeGuess(parsed.value));
  }, [decodeGuessDraft, dispatch]);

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

  // Keyboard shortcuts: keys 1..8 toggle switches left-to-right when not typing in an input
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
        const index = Number(event.key) - 1;
        handleToggleBit(index);
      } else if (event.key.toLowerCase() === 'r') {
        handleResetBits();
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleResetBits, handleToggleBit]);

  // Optional speed timer countdown in challenge modes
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
    setDecodeGuessDraft,
    secondsLeft,
    speedRoundFinished,
    handleToggleBit,
    handleResetBits,
    handleDecimalChange,
    handleBinaryChange,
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
