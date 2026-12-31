import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Volume2, VolumeX } from 'lucide-react';
import { BrainyArt, useBackdropDisabled } from '../../../shared';
import { binaryAudio } from '../logic/binaryAudio';
import {
  ALL_PLACE_VALUES,
  BINARY_PRESETS,
  STORY_STEPS,
  getFreePlayMessage,
  getNextGuideSwitch,
  getQuizChoices,
  getVisibleValues,
  pickRandomQuizTarget,
  type BinaryLabMode,
  type BitWidth,
} from '../logic/binaryDotMachine';
import {
  bitsToBinaryString,
  bitsToDecimal,
  createEmptyBits,
  decimalToBits,
  parseBinaryInput,
  parseDecimalInput,
  toggleBitAt,
  type BitValue,
} from '../logic/binaryMath';
import { DotTray } from './DotTray';
import { LightSwitchCard } from './LightSwitchCard';
import styles from './BinaryDotLab.module.css';

function bitsFromValues(active: readonly number[]): BitValue[] {
  const next = createEmptyBits();
  for (const v of active) {
    const idx = ALL_PLACE_VALUES.indexOf(v as (typeof ALL_PLACE_VALUES)[number]);
    if (idx >= 0) next[idx] = 1;
  }
  return next;
}

/**
 * Grade 2 "Brainy's Switch Lab" — visual dot-filling Binary Machine supporting
 * both easy 4-bit guided steps and the full 8-bit (0–255) interactive calculator.
 */
export function BinaryPage() {
  useBackdropDisabled(true);

  const [mode, setMode] = useState<BinaryLabMode>('story');
  const [stepIdx, setStepIdx] = useState<number>(0);
  const [labWidth, setLabWidth] = useState<BitWidth>(8);
  const [bits, setBits] = useState<BitValue[]>(() => createEmptyBits());
  const [note, setNote] = useState<string>('');
  const [hintUsed, setHintUsed] = useState<boolean>(false);
  const [hoveredValue, setHoveredValue] = useState<number | null>(null);
  const [soundOn, setSoundOn] = useState<boolean>(true);
  const [showTypeBox, setShowTypeBox] = useState<boolean>(false);
  const [decDraft, setDecDraft] = useState<string>('0');
  const [binDraft, setBinDraft] = useState<string>('00000000');
  const [inputError, setInputError] = useState<string | null>(null);

  // Story quiz & random Quiz mode state
  const [storyQuizSolved, setStoryQuizSolved] = useState<boolean>(false);
  const [quizTarget, setQuizTarget] = useState<number>(6);
  const [quizKind, setQuizKind] = useState<'build' | 'guess'>('guess');
  const [quizSolved, setQuizSolved] = useState<boolean>(false);
  const [quizScore, setQuizScore] = useState<number>(0);

  useEffect(() => {
    binaryAudio.setEnabled(soundOn);
  }, [soundOn]);

  const currentStep = STORY_STEPS[stepIdx] ?? STORY_STEPS[0]!;
  const activeCount = mode === 'story' ? currentStep.visibleCount : labWidth;
  const visibleValues = useMemo(() => getVisibleValues(activeCount), [activeCount]);

  const displayedBits = useMemo(() => {
    if (mode === 'story' && currentStep.quiz && currentStep.presetQuizBits) {
      return bitsFromValues(currentStep.presetQuizBits);
    }
    if (mode === 'quiz' && quizKind === 'guess') {
      return decimalToBits(quizTarget);
    }
    return bits;
  }, [bits, currentStep, mode, quizKind, quizTarget]);

  const activeTarget: number | null = useMemo(() => {
    if (mode === 'story') return currentStep.target;
    if (mode === 'quiz') return quizTarget;
    return null;
  }, [currentStep.target, mode, quizTarget]);

  const isGuessQuiz =
    (mode === 'story' && Boolean(currentStep.quiz)) ||
    (mode === 'quiz' && quizKind === 'guess');

  const total = useMemo(() => {
    let sum = 0;
    for (const v of visibleValues) {
      const idx = ALL_PLACE_VALUES.indexOf(v as (typeof ALL_PLACE_VALUES)[number]);
      if (displayedBits[idx] === 1) sum += v;
    }
    return sum;
  }, [displayedBits, visibleValues]);

  const isSolved = useMemo(() => {
    if (mode === 'story') {
      if (currentStep.quiz) return storyQuizSolved;
      return currentStep.target !== null && total === currentStep.target;
    }
    if (mode === 'quiz') {
      return quizKind === 'guess' ? quizSolved : total === quizTarget;
    }
    return false;
  }, [currentStep, mode, quizKind, quizSolved, quizTarget, storyQuizSolved, total]);

  const brainySays = useMemo(() => {
    if (note) return note;
    if (mode === 'story') {
      if (isSolved) return currentStep.win;
      if (!currentStep.quiz && currentStep.target !== null) {
        if (total > currentStep.target) {
          return `That is ${total}, a bit too big! Turn one switch OFF.`;
        }
        if (total > 0) {
          return `You have ${total}. Need ${currentStep.target - total} more!`;
        }
      }
      return currentStep.say;
    }
    if (mode === 'quiz') {
      if (isSolved) {
        return quizKind === 'guess'
          ? `Yes! The lights add up to ${quizTarget}!`
          : `Awesome! You built ${quizTarget}!`;
      }
      if (quizKind === 'guess') {
        return 'Count only the glowing yellow lights that say ON!';
      }
      if (total > quizTarget) {
        return `${total} is too big! Turn a light OFF.`;
      }
      if (total > 0) {
        return `You have ${total}. Need ${quizTarget - total} more!`;
      }
      return `Can you flip lights ON to make ${quizTarget}?`;
    }
    return getFreePlayMessage(total, labWidth);
  }, [currentStep, isSolved, labWidth, mode, note, quizKind, quizTarget, total]);

  const goalHeading = useMemo(() => {
    if (mode === 'story') return currentStep.goal;
    if (mode === 'quiz') {
      return quizKind === 'guess' ? 'What number is this?' : `Make ${quizTarget}`;
    }
    return labWidth === 8 ? '8-Bit Lab (0–255)' : '4-Bit Lab (0–15)';
  }, [currentStep.goal, labWidth, mode, quizKind, quizTarget]);

  const guideValue = useMemo(() => {
    if (isSolved || isGuessQuiz || activeTarget === null) return null;
    const showGuide = (mode === 'story' && stepIdx < 2) || hintUsed;
    if (!showGuide) return null;
    return getNextGuideSwitch(visibleValues, displayedBits, activeTarget);
  }, [
    activeTarget,
    displayedBits,
    hintUsed,
    isGuessQuiz,
    isSolved,
    mode,
    stepIdx,
    visibleValues,
  ]);

  const quizChoices = useMemo(() => {
    if (mode === 'story' && currentStep.quiz && currentStep.quizChoices) {
      return currentStep.quizChoices;
    }
    const maxVal = labWidth === 4 ? 15 : 255;
    return getQuizChoices(quizTarget, maxVal);
  }, [currentStep, labWidth, mode, quizTarget]);

  const syncDrafts = useCallback((nextBits: readonly BitValue[]) => {
    setDecDraft(String(bitsToDecimal(nextBits)));
    setBinDraft(bitsToBinaryString(nextBits));
    setInputError(null);
  }, []);

  const handleToggleValue = useCallback(
    (value: number) => {
      if (isGuessQuiz || (activeTarget !== null && isSolved)) return;
      const idx = ALL_PLACE_VALUES.indexOf(value as (typeof ALL_PLACE_VALUES)[number]);
      if (idx < 0) return;

      const wasOn = bits[idx] === 1;
      const next = toggleBitAt(bits, idx);
      setBits(next);
      setNote('');
      syncDrafts(next);

      let nextTotal = 0;
      for (const v of visibleValues) {
        const vi = ALL_PLACE_VALUES.indexOf(v as (typeof ALL_PLACE_VALUES)[number]);
        if (next[vi] === 1) nextTotal += v;
      }

      if (activeTarget !== null && nextTotal === activeTarget) {
        binaryAudio.playWin();
        if (mode === 'quiz') setQuizScore((s) => s + 1);
      } else if (activeTarget !== null && nextTotal > activeTarget) {
        binaryAudio.playOops();
      } else {
        binaryAudio.playSwitch(value, !wasOn);
      }
    },
    [activeTarget, bits, isGuessQuiz, isSolved, mode, syncDrafts, visibleValues],
  );

  // Keyboard shortcuts: keys 1–8 from right (1 = 1, 8 = 128), R = reset
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target;
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key >= '1' && e.key <= '8') {
        const idx = 8 - Number(e.key);
        const val = ALL_PLACE_VALUES[idx];
        if (val !== undefined && visibleValues.includes(val)) {
          handleToggleValue(val);
        }
      } else if (e.key.toLowerCase() === 'r' && !isGuessQuiz && !isSolved) {
        const empty = createEmptyBits();
        setBits(empty);
        setNote('');
        syncDrafts(empty);
        binaryAudio.playSwitch(128, false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleToggleValue, isGuessQuiz, isSolved, syncDrafts, visibleValues]);

  const handleSelectMode = (nextMode: BinaryLabMode) => {
    setMode(nextMode);
    setBits(createEmptyBits());
    setNote('');
    setHintUsed(false);
    setInputError(null);
    setDecDraft('0');
    setBinDraft('00000000');
    setStoryQuizSolved(false);
    setQuizSolved(false);
    if (nextMode === 'quiz') {
      const nextTarget = pickRandomQuizTarget(labWidth, quizTarget);
      setQuizTarget(nextTarget);
      setQuizKind('build');
    }
  };

  const handleSelectWidth = (width: BitWidth) => {
    setLabWidth(width);
    const nextBits =
      width === 4 ? (bits.map((b, i) => (i < 4 ? 0 : b)) as BitValue[]) : bits;
    setBits(nextBits);
    syncDrafts(nextBits);
    setNote('');
    setHintUsed(false);
    if (mode === 'quiz') {
      setQuizTarget(pickRandomQuizTarget(width, quizTarget));
      setQuizSolved(false);
    }
  };

  const handleHint = () => {
    binaryAudio.playHint();
    setHintUsed(true);
    if (mode === 'story') {
      setNote(currentStep.hint);
    } else if (mode === 'quiz') {
      setNote(
        quizKind === 'guess'
          ? 'Add only the glowing yellow lights that say ON!'
          : `Try the biggest light that fits inside ${quizTarget}.`,
      );
    } else {
      setNote('Each switch is double the one to its right: 1, 2, 4, 8, 16, 32, 64, 128!');
    }
  };

  const handleReadAloud = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(brainySays));
    }
  };

  const handlePickQuizAnswer = (choice: number) => {
    const answer = mode === 'story' ? (currentStep.target ?? 6) : quizTarget;
    if (choice === answer) {
      binaryAudio.playWin();
      setNote('');
      if (mode === 'story') {
        setStoryQuizSolved(true);
      } else {
        setQuizSolved(true);
        setQuizScore((s) => s + 1);
      }
    } else {
      binaryAudio.playOops();
      setNote('Nice try! Add only the lights that say ON.');
    }
  };

  const handleNext = () => {
    setBits(createEmptyBits());
    setNote('');
    setHintUsed(false);
    syncDrafts(createEmptyBits());
    if (mode === 'story') {
      setStoryQuizSolved(false);
      setStepIdx((prev) => Math.min(STORY_STEPS.length - 1, prev + 1));
    } else if (mode === 'quiz') {
      const nextKind = quizKind === 'build' ? 'guess' : 'build';
      setQuizKind(nextKind);
      setQuizTarget(pickRandomQuizTarget(labWidth, quizTarget));
      setQuizSolved(false);
    }
  };

  const handleRestart = () => {
    setStepIdx(0);
    setBits(createEmptyBits());
    setNote('');
    setHintUsed(false);
    setStoryQuizSolved(false);
    setQuizSolved(false);
    setQuizScore(0);
    syncDrafts(createEmptyBits());
    if (mode === 'quiz') {
      setQuizTarget(pickRandomQuizTarget(labWidth, null));
    }
  };

  const handleApplyPreset = (val: number) => {
    if (val > 15 && labWidth === 4) {
      setLabWidth(8);
    }
    const next = decimalToBits(val);
    setBits(next);
    setNote('');
    syncDrafts(next);
    binaryAudio.playSwitch(Math.max(1, val & -val), true);
  };

  const handleDecChange = (raw: string) => {
    setDecDraft(raw);
    if (raw.trim() === '') {
      setInputError(null);
      return;
    }
    const parsed = parseDecimalInput(raw);
    if (!parsed.ok) {
      setInputError(parsed.error);
      return;
    }
    if (parsed.value > 15 && labWidth === 4) setLabWidth(8);
    const next = decimalToBits(parsed.value);
    setBits(next);
    setBinDraft(bitsToBinaryString(next));
    setInputError(null);
    setNote('');
  };

  const handleBinChange = (raw: string) => {
    setBinDraft(raw);
    if (raw.trim() === '') {
      setInputError(null);
      return;
    }
    const parsed = parseBinaryInput(raw);
    if (!parsed.ok) {
      setInputError(parsed.error);
      return;
    }
    if (raw.replace(/\s+/g, '').length > 4 && labWidth === 4) setLabWidth(8);
    setBits(parsed.value);
    setDecDraft(String(bitsToDecimal(parsed.value)));
    setInputError(null);
    setNote('');
  };

  const filledStars =
    mode === 'story' ? Math.min(stepIdx + (isSolved ? 1 : 0), 7) : Math.min(quizScore, 7);

  return (
    <div className={styles.page}>
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 200"
        preserveAspectRatio="none"
        className={styles.hills}
      >
        <path d="M0 90C200 20 380 150 620 100S1000 40 1200 90V200H0Z" fill="#B4E8D1" />
        <path d="M0 150C260 90 500 200 780 140S1100 130 1200 150V200H0Z" fill="#8FDBBC" />
      </svg>

      <div className={styles.inner}>
        <header className={styles.header}>
          <Link to="/" className={styles.pillBtn}>
            ← All topics
          </Link>
          <h1 className={styles.title}>Brainy’s Switch Lab</h1>

          <div
            role="img"
            aria-label={`${filledStars} of 7 stars`}
            className={styles.starRow}
          >
            {Array.from({ length: 7 }, (_, i) => (
              <svg key={i} aria-hidden="true" width="26" height="26" viewBox="0 0 24 24">
                <path
                  d="M12 2.5l2.9 6 6.6.8-4.9 4.6 1.3 6.6-5.9-3.3-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"
                  fill={i < filledStars ? '#FFC21C' : '#FFFFFF'}
                  stroke="#8A6200"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
              </svg>
            ))}
          </div>

          <button
            type="button"
            aria-pressed={soundOn}
            onClick={() => setSoundOn((prev) => !prev)}
            className={`${styles.pillBtn} ${soundOn ? styles.soundOn : ''}`}
          >
            {soundOn ? (
              <Volume2 size={18} strokeWidth={2.5} aria-hidden="true" />
            ) : (
              <VolumeX size={18} strokeWidth={2.5} aria-hidden="true" />
            )}
            <span>{soundOn ? 'Sound on' : 'Sound off'}</span>
          </button>

          <button type="button" onClick={handleRestart} className={styles.pillBtn}>
            Start again
          </button>
        </header>

        <nav className={styles.modeBar} aria-label="Binary modes">
          <div className={styles.modeGroup}>
            <button
              type="button"
              aria-pressed={mode === 'story'}
              onClick={() => handleSelectMode('story')}
              className={`${styles.modeTab} ${mode === 'story' ? styles.modeTabActive : ''}`}
            >
              1. Story Steps
            </button>
            <button
              type="button"
              aria-pressed={mode === 'lab'}
              onClick={() => handleSelectMode('lab')}
              className={`${styles.modeTab} ${mode === 'lab' ? styles.modeTabActive : ''}`}
            >
              2. 8-Bit Lab
            </button>
            <button
              type="button"
              aria-pressed={mode === 'quiz'}
              onClick={() => handleSelectMode('quiz')}
              className={`${styles.modeTab} ${mode === 'quiz' ? styles.modeTabActive : ''}`}
            >
              3. Quiz
            </button>
          </div>

          {mode !== 'story' ? (
            <div
              className={styles.widthGroup}
              role="group"
              aria-label="Number of switches"
            >
              <button
                type="button"
                aria-pressed={labWidth === 4}
                onClick={() => handleSelectWidth(4)}
                className={`${styles.widthBtn} ${labWidth === 4 ? styles.widthBtnActive : ''}`}
              >
                4 bits (0–15)
              </button>
              <button
                type="button"
                aria-pressed={labWidth === 8}
                onClick={() => handleSelectWidth(8)}
                className={`${styles.widthBtn} ${labWidth === 8 ? styles.widthBtnActive : ''}`}
              >
                8 bits (0–255)
              </button>
            </div>
          ) : null}
        </nav>

        <div className={styles.layout}>
          <aside className={styles.brainyAside}>
            <div role="status" aria-live="polite" className={styles.speechBubble}>
              <span>{brainySays}</span>
              <span aria-hidden="true" className={styles.speechTail} />
            </div>

            <div className={styles.mascotFrame}>
              <BrainyArt
                asset={isSolved ? 'brainyPinkIdea' : 'brainyWave'}
                alt={isSolved ? 'Brainy cheering you on' : 'Brainy waving hello'}
                priority
                className={`${styles.mascotImg} ${isSolved ? styles.mascotHappy : styles.mascotCalm}`}
              />
            </div>

            <div className={styles.asideActions}>
              <button type="button" onClick={handleReadAloud} className={styles.pillBtn}>
                Read to me
              </button>
              <button
                type="button"
                onClick={handleHint}
                className={`${styles.pillBtn} ${styles.helpBtn}`}
              >
                Help me
              </button>
            </div>
          </aside>

          <main className={styles.main}>
            <DotTray
              visibleValues={visibleValues}
              bits={displayedBits}
              target={activeTarget}
              goalText={goalHeading}
              hideAnswer={isGuessQuiz && !isSolved}
              hoveredValue={hoveredValue}
            />

            <div className={styles.doubleBar} aria-hidden="true">
              <span>
                ← Each light doubles (×2) going left! Keys 1–8 work from the right →
              </span>
            </div>

            <div className={styles.switchGrid}>
              {visibleValues.map((v) => {
                const idx = ALL_PLACE_VALUES.indexOf(
                  v as (typeof ALL_PLACE_VALUES)[number],
                );
                return (
                  <LightSwitchCard
                    key={v}
                    value={v}
                    on={displayedBits[idx] === 1}
                    compact={activeCount > 4}
                    guideTap={guideValue === v}
                    disabled={isGuessQuiz || (activeTarget !== null && isSolved)}
                    onToggle={() => handleToggleValue(v)}
                    onHoverChange={setHoveredValue}
                  />
                );
              })}
            </div>

            {isGuessQuiz && !isSolved ? (
              <div className={styles.quizRow}>
                {quizChoices.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => handlePickQuizAnswer(n)}
                    className={styles.quizBtn}
                  >
                    {n}
                  </button>
                ))}
              </div>
            ) : null}

            {isSolved && (mode === 'quiz' || stepIdx < STORY_STEPS.length - 1) ? (
              <button type="button" onClick={handleNext} className={styles.nextBtn}>
                ★ Next one →
              </button>
            ) : null}

            {mode === 'lab' ? (
              <section
                className={styles.labTools}
                aria-label="Try presets or type a number"
              >
                <div className={styles.presetRow}>
                  <span className={styles.presetLabel}>Try one:</span>
                  {BINARY_PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => handleApplyPreset(p.value)}
                      className={styles.presetBtn}
                    >
                      {p.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      const empty = createEmptyBits();
                      setBits(empty);
                      setNote('');
                      syncDrafts(empty);
                      binaryAudio.playSwitch(128, false);
                    }}
                    className={styles.presetBtn}
                  >
                    Clear all
                  </button>
                </div>

                <button
                  type="button"
                  aria-expanded={showTypeBox}
                  onClick={() => setShowTypeBox((prev) => !prev)}
                  className={styles.inputToggle}
                >
                  {showTypeBox ? 'Hide number box' : 'Type a number (0–255) or binary'}
                </button>

                {showTypeBox ? (
                  <div className={styles.inputRow}>
                    <div className={styles.inputGroup}>
                      <label htmlFor="bin-dec-input" className={styles.inputLabel}>
                        Number (0–255)
                      </label>
                      <input
                        id="bin-dec-input"
                        type="text"
                        inputMode="numeric"
                        aria-label="Decimal number input"
                        value={decDraft}
                        onChange={(e) => handleDecChange(e.target.value)}
                        onBlur={() => {
                          setDecDraft(String(bitsToDecimal(bits)));
                          setBinDraft(bitsToBinaryString(bits));
                          setInputError(null);
                        }}
                        className={styles.numInput}
                      />
                    </div>

                    <div className={styles.inputGroup}>
                      <label htmlFor="bin-bits-input" className={styles.inputLabel}>
                        Binary (0s and 1s)
                      </label>
                      <input
                        id="bin-bits-input"
                        type="text"
                        aria-label="Binary number input"
                        value={binDraft}
                        onChange={(e) => handleBinChange(e.target.value)}
                        onBlur={() => {
                          setBinDraft(bitsToBinaryString(bits));
                          setDecDraft(String(bitsToDecimal(bits)));
                          setInputError(null);
                        }}
                        className={styles.numInput}
                      />
                    </div>
                    {inputError ? (
                      <p role="alert" className={styles.errorNote}>
                        {inputError}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </section>
            ) : null}
          </main>
        </div>
      </div>
    </div>
  );
}
