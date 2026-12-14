import { Link } from 'react-router-dom';
import {
  APP_COPY,
  InstructionBanner,
  MascotGuide,
  SuperellipseButton,
} from '../../../shared';
import { useBinaryController } from '../hooks/useBinaryController';
import { BINARY_COPY, BINARY_MODE_INSTRUCTIONS } from '../logic/binaryCopy';
import type { BinaryMode } from '../logic/binaryChallenges';
import { ChallengeControls } from './ChallengeControls';
import { ComputerMonitor } from './ComputerMonitor';
import { SwitchBoard } from './SwitchBoard';
import styles from './BinaryPage.module.css';

const MODE_OPTIONS: ReadonlyArray<{ id: BinaryMode; label: string; hint: string }> = [
  { id: 'explore', label: '1. Explore Switches', hint: 'Free play' },
  { id: 'build', label: '2. Build Number', hint: 'Flip switches' },
  { id: 'decode', label: '3. Decode Binary', hint: 'Read & solve' },
];

export function BinaryPage() {
  const {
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
    requestHint,
    setIntroVisible,
    clearError,
  } = useBinaryController();

  const mascotMood =
    state.lastAttemptStatus === 'correct'
      ? 'celebrate'
      : state.lastAttemptStatus === 'hint' || state.lastAttemptStatus === 'wrong-guess'
        ? 'hint'
        : state.showIntro
          ? 'curious'
          : 'happy';

  const mascotTitle = state.showIntro
    ? BINARY_COPY.whyTitle
    : isMastered
      ? BINARY_COPY.masteryTitle
      : state.mode === 'explore'
        ? 'Experiment with the 8 switches!'
        : state.mode === 'build'
          ? `Can you build ${state.targetNumber ?? 0}?`
          : 'What number are the switches showing?';

  const mascotMessage = state.showIntro
    ? BINARY_COPY.whyMessage
    : isMastered
      ? BINARY_COPY.masteryMessage
      : (state.feedbackMessage ??
        'Flip the switches and watch how the numbers add up on the monitor!');

  const modeInstructions = BINARY_MODE_INSTRUCTIONS[state.mode];

  return (
    <main className={styles.page}>
      <header className={styles.topBar}>
        <div className={styles.brandGroup}>
          <Link to="/" className={styles.backLink}>
            ← {APP_COPY.backHomeLabel}
          </Link>
          <div>
            <h1 className={styles.title}>{BINARY_COPY.pageTitle}</h1>
            <p className={styles.subtitle}>{BINARY_COPY.pageSubtitle}</p>
          </div>
        </div>

        <nav className={styles.modeTabs} aria-label="Binary learning modes">
          {MODE_OPTIONS.map((option) => {
            const active = state.mode === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleSelectMode(option.id)}
                className={`squircle-btn ${styles.modeTab} ${
                  active ? styles.modeTabActive : ''
                }`}
              >
                <span>{option.label}</span>
                <span className={styles.modeHint}>{option.hint}</span>
              </button>
            );
          })}
        </nav>
      </header>

      <MascotGuide
        title={mascotTitle}
        message={mascotMessage}
        mood={mascotMood}
        actions={
          state.showIntro ? (
            <SuperellipseButton variant="primary" onClick={() => setIntroVisible(false)}>
              Got it! Let’s flip switches
            </SuperellipseButton>
          ) : (
            <SuperellipseButton variant="ghost" onClick={() => setIntroVisible(true)}>
              Why does Binary matter?
            </SuperellipseButton>
          )
        }
      />

      <div className={styles.workspace}>
        <div className={styles.leftColumn}>
          <SwitchBoard
            bits={displayedBits}
            mode={state.mode}
            tier={state.tier}
            locked={speedRoundFinished || state.lastAttemptStatus === 'correct'}
            onToggleBit={handleToggleBit}
          />

          <ChallengeControls
            mode={state.mode}
            tier={state.tier}
            targetNumber={state.targetNumber}
            currentDecimal={displayedDecimal}
            solvedCount={state.solvedCount}
            streak={state.streak}
            attemptStatus={state.lastAttemptStatus}
            feedbackMessage={state.feedbackMessage}
            errorMessage={state.errorMessage}
            decimalDraft={decimalDraft}
            binaryDraft={binaryDraft}
            decodeGuessDraft={decodeGuessDraft}
            speedTimerEnabled={state.speedTimerEnabled}
            secondsLeft={secondsLeft}
            speedRoundFinished={speedRoundFinished}
            onDecimalChange={handleDecimalChange}
            onBinaryChange={handleBinaryChange}
            onDecodeGuessChange={setDecodeGuessDraft}
            onDecodeSubmit={handleDecodeSubmit}
            onResetBits={handleResetBits}
            onRequestHint={requestHint}
            onNextChallenge={handleNextChallenge}
            onSelectTier={handleSelectTier}
            onToggleSpeedTimer={handleToggleSpeedTimer}
            onClearError={clearError}
          />
        </div>

        <div className={styles.rightColumn}>
          <ComputerMonitor
            bits={displayedBits}
            binaryString={displayedBinaryString}
            decimalValue={displayedDecimal}
            equationText={additionEquation}
            funFact={monitorFact}
            mode={state.mode}
            attemptStatus={state.lastAttemptStatus}
            isMastered={isMastered}
          />

          <InstructionBanner
            heading={modeInstructions.heading}
            steps={modeInstructions.steps}
          />
        </div>
      </div>
    </main>
  );
}
