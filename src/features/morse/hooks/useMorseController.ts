import { useCallback, useEffect, useRef, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { playSingleMorseBeep, startScheduledMorsePlayback } from '../logic/morseAudio';
import {
  buildPlaybackSchedule,
  encodeTextToMorseString,
  encodeTextToTokens,
  formatMorseSymbols,
  parseMorseSignalInput,
  sanitizeMorseText,
  type MorseSignal,
} from '../logic/morseCode';
import type { MorseMode, MorseTier } from '../logic/morseChallenges';
import {
  clearFeedLines,
  nextMorseChallenge,
  pushFeedLine,
  requestMorseHint,
  selectActiveTraceChar,
  selectActiveTraceSteps,
  selectDisplayTokens,
  selectHighlightedTreeNodes,
  selectIsMorseMastered,
  selectMorseState,
  setExploreText,
  setFocusedChar,
  setMorseError,
  setMorseMode,
  setMorseSignalDraft,
  setMorseTier,
  setMorseWpm,
  setPlaybackState,
  submitMorseChallenge,
  toggleMorseMuted,
} from '../slice/morseSlice';

export function useMorseController() {
  const dispatch = useAppDispatch();
  const state = useAppSelector(selectMorseState);
  const displayTokens = useAppSelector(selectDisplayTokens);
  const activeTraceChar = useAppSelector(selectActiveTraceChar);
  const activeTraceSteps = useAppSelector(selectActiveTraceSteps);
  const highlightedNodeIds = useAppSelector(selectHighlightedTreeNodes);
  const isMastered = useAppSelector(selectIsMorseMastered);

  const [textDraft, setTextDraft] = useState<string>(state.textInput);
  const [decodeGuessDraft, setDecodeGuessDraft] = useState<string>('');
  const [skippedNote, setSkippedNote] = useState<string | null>(null);
  const stopPlaybackRef = useRef<(() => void) | null>(null);

  const stopPlayback = useCallback(() => {
    if (stopPlaybackRef.current) {
      stopPlaybackRef.current();
      stopPlaybackRef.current = null;
    }
    dispatch(
      setPlaybackState({
        isPlaying: false,
        charIndex: null,
        signalIndex: null,
        flashOn: false,
      }),
    );
  }, [dispatch]);

  useEffect(() => {
    return () => {
      if (stopPlaybackRef.current) {
        stopPlaybackRef.current();
        stopPlaybackRef.current = null;
      }
    };
  }, []);

  const handlePlaySignal = useCallback(
    (overrideText?: string) => {
      stopPlayback();
      const targetString = overrideText ?? (state.targetWord || state.textInput);
      const tokens = encodeTextToTokens(targetString);
      if (tokens.length === 0) {
        dispatch(
          setMorseError('Type a word or click a quick preset like SOS first to play!'),
        );
        return;
      }

      const schedule = buildPlaybackSchedule(tokens, state.wpm);
      dispatch(setMorseError(null));

      if (!overrideText && state.mode === 'explore') {
        const clean = targetString.trim().toUpperCase();
        dispatch(
          pushFeedLine({
            label: 'PLAY',
            morse: formatMorseSymbols(encodeTextToMorseString(clean)),
            decoded: clean,
            kind: 'tx',
          }),
        );
      }

      stopPlaybackRef.current = startScheduledMorsePlayback(schedule, state.muted, {
        onStep: (charIndex, signalIndex, flashOn) => {
          dispatch(
            setPlaybackState({
              isPlaying: true,
              charIndex,
              signalIndex,
              flashOn,
            }),
          );
        },
        onComplete: () => {
          stopPlaybackRef.current = null;
          dispatch(
            setPlaybackState({
              isPlaying: false,
              charIndex: null,
              signalIndex: null,
              flashOn: false,
            }),
          );
        },
      });
    },
    [
      dispatch,
      state.mode,
      state.muted,
      state.targetWord,
      state.textInput,
      state.wpm,
      stopPlayback,
    ],
  );

  const handleExploreTextChange = useCallback(
    (raw: string) => {
      stopPlayback();
      const sanitized = sanitizeMorseText(raw);
      setTextDraft(sanitized.cleanText);

      if (sanitized.ignoredChars.length > 0) {
        setSkippedNote(
          `Skipped unsupported symbol(s): ${sanitized.ignoredChars.join(' ')}. Use A–Z and 0–9.`,
        );
      } else if (sanitized.wasTruncated) {
        setSkippedNote('Kept the first 60 characters so playback stays crisp.');
      } else {
        setSkippedNote(null);
      }

      dispatch(setExploreText(sanitized.cleanText));
    },
    [dispatch, stopPlayback],
  );

  const handleSendPreset = useCallback(
    (word: string) => {
      stopPlayback();
      setSkippedNote(null);
      setTextDraft(word);
      dispatch(setExploreText(word));
      dispatch(
        pushFeedLine({
          label: 'PRESET',
          morse: formatMorseSymbols(encodeTextToMorseString(word)),
          decoded: word,
          kind: 'rx',
        }),
      );
      handlePlaySignal(word);
    },
    [dispatch, handlePlaySignal, stopPlayback],
  );

  const handleSignalInputChange = useCallback(
    (raw: string) => {
      stopPlayback();
      setSkippedNote(null);
      dispatch(setMorseSignalDraft(raw));
      if (state.mode === 'explore') {
        const parsed = parseMorseSignalInput(raw);
        if (parsed.ok) {
          setTextDraft(parsed.decodedText);
        } else if (!raw.trim()) {
          setTextDraft('');
        }
      }
    },
    [dispatch, state.mode, stopPlayback],
  );

  const handleTapKeyer = useCallback(
    (symbol: MorseSignal) => {
      stopPlayback();
      playSingleMorseBeep(symbol, state.muted);
      const next = `${state.morseInput}${symbol}`;
      handleSignalInputChange(next);
    },
    [handleSignalInputChange, state.morseInput, state.muted, stopPlayback],
  );

  const handleTapSpace = useCallback(() => {
    stopPlayback();
    const trimmedRight = state.morseInput.replace(/ +$/, '');
    if (!trimmedRight) {
      return;
    }
    handleSignalInputChange(`${trimmedRight} `);
  }, [handleSignalInputChange, state.morseInput, stopPlayback]);

  const handleTapWordSlash = useCallback(() => {
    stopPlayback();
    const trimmed = state.morseInput.trim();
    if (!trimmed || trimmed.endsWith('/')) {
      return;
    }
    handleSignalInputChange(`${trimmed} / `);
  }, [handleSignalInputChange, state.morseInput, stopPlayback]);

  const handleBackspaceMorse = useCallback(() => {
    stopPlayback();
    if (!state.morseInput) {
      return;
    }
    handleSignalInputChange(state.morseInput.slice(0, -1));
  }, [handleSignalInputChange, state.morseInput, stopPlayback]);

  const handleClickChartLetter = useCallback(
    (letter: string) => {
      stopPlayback();
      dispatch(setFocusedChar(letter));
      if (state.mode === 'explore') {
        const nextText = textDraft ? `${textDraft}${letter}` : letter;
        const sanitized = sanitizeMorseText(nextText);
        setTextDraft(sanitized.cleanText);
        dispatch(setExploreText(sanitized.cleanText));
        dispatch(
          pushFeedLine({
            label: 'CHART',
            morse: formatMorseSymbols(encodeTextToMorseString(letter)),
            decoded: letter,
            kind: 'rx',
          }),
        );
      }
      handlePlaySignal(letter);
    },
    [dispatch, handlePlaySignal, state.mode, stopPlayback, textDraft],
  );

  const handleSelectMode = useCallback(
    (mode: MorseMode) => {
      stopPlayback();
      setSkippedNote(null);
      setDecodeGuessDraft('');
      dispatch(setMorseMode(mode));
      if (mode === 'explore') {
        setTextDraft(state.textInput || 'SOS');
      } else {
        setTextDraft('');
      }
    },
    [dispatch, state.textInput, stopPlayback],
  );

  const handleSelectTier = useCallback(
    (tier: MorseTier) => {
      stopPlayback();
      setDecodeGuessDraft('');
      dispatch(setMorseTier(tier));
    },
    [dispatch, stopPlayback],
  );

  const handleNextChallenge = useCallback(() => {
    stopPlayback();
    setDecodeGuessDraft('');
    dispatch(nextMorseChallenge());
  }, [dispatch, stopPlayback]);

  const handleSubmitChallenge = useCallback(() => {
    stopPlayback();
    dispatch(submitMorseChallenge(decodeGuessDraft));
  }, [decodeGuessDraft, dispatch, stopPlayback]);

  const handleDecodeGuessChange = useCallback(
    (raw: string) => {
      const cleaned = raw.toUpperCase().replace(/[^A-Z0-9 ]/g, '');
      setDecodeGuessDraft(cleaned);
      if (state.errorMessage) {
        dispatch(setMorseError(null));
      }
    },
    [dispatch, state.errorMessage],
  );

  const handleClearExplore = useCallback(() => {
    stopPlayback();
    setSkippedNote(null);
    setTextDraft('');
    dispatch(setExploreText(''));
  }, [dispatch, stopPlayback]);

  return {
    state,
    displayTokens,
    activeTraceChar,
    activeTraceSteps,
    highlightedNodeIds,
    isMastered,
    textDraft,
    decodeGuessDraft,
    skippedNote,
    handleExploreTextChange,
    handleSendPreset,
    handleSignalInputChange,
    handleTapKeyer,
    handleTapSpace,
    handleTapWordSlash,
    handleBackspaceMorse,
    handleClickChartLetter,
    handlePlaySignal,
    stopPlayback,
    handleSelectMode,
    handleSelectTier,
    handleNextChallenge,
    handleSubmitChallenge,
    handleDecodeGuessChange,
    handleClearExplore,
    setWpm: (wpm: number) => dispatch(setMorseWpm(wpm)),
    toggleMuted: () => dispatch(toggleMorseMuted()),
    clearFeed: () => dispatch(clearFeedLines()),
    requestHint: () => dispatch(requestMorseHint()),
    clearError: () => dispatch(setMorseError(null)),
  };
}
