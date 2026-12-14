import { Link } from 'react-router-dom';
import {
  APP_COPY,
  ExplainerPanel,
  ModeSelectorBar,
  SuperellipseButton,
  useRotatingFact,
  type MascotMood,
} from '../../../shared';
import { useBinaryController } from '../hooks/useBinaryController';
import {
  BINARY_COPY,
  BINARY_FUN_FACTS,
  BINARY_MODE_INSTRUCTIONS,
  BINARY_MODE_OPTIONS,
} from '../logic/binaryCopy';
import { ChallengeControls } from './ChallengeControls';
import { ComputerMonitor } from './ComputerMonitor';
import { SwitchBoard } from './SwitchBoard';
import styles from './BinaryPage.module.css';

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
    requestHint,
    setIntroVisible,
    clearError,
  } = useBinaryController();

  const rotatingFact = useRotatingFact(BINARY_FUN_FACTS);
  const modeInstructions = BINARY_MODE_INSTRUCTIONS[state.mode];

  function getMascotMood(): MascotMood {
    switch (state.lastAttemptStatus) {
      case 'correct':
        return 'celebrate';
      case 'hint':
      case 'wrong-guess':
        return 'hint';
      case 'idle':
        return state.showIntro ? 'curious' : 'happy';
    }
  }

  function getHeadline(): string {
    if (state.showIntro) {
      return BINARY_COPY.whyTitle;
    }
    if (isMastered) {
      return BINARY_COPY.masteryTitle;
    }
    switch (state.mode) {
      case 'explore':
        return 'Experiment with the 8 switches!';
      case 'build':
        return `Can you build ${state.targetNumber ?? 0}?`;
      case 'decode':
        return state.decodeDirection === 'decimal-to-binary'
          ? `Turn decimal ${state.targetNumber ?? 0} into 0s & 1s!`
          : 'What number are the switches showing?';
    }
  }

  function getSubtext(): string {
    if (state.showIntro) {
      return BINARY_COPY.whyMessage;
    }
    if (isMastered) {
      return BINARY_COPY.masteryMessage;
    }
    return (
      state.feedbackMessage ??
      'Flip the switches and watch how the numbers add up on the monitor!'
    );
  }

  const hideMonitorInDecode =
    state.mode === 'decode' &&
    state.decodeDirection === 'decimal-to-binary' &&
    state.lastAttemptStatus !== 'correct';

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
      </header>

      <ExplainerPanel
        title={getHeadline()}
        subtitle={getSubtext()}
        mood={getMascotMood()}
        howTitle={modeInstructions.heading}
        howSteps={modeInstructions.steps}
        funFact={rotatingFact.fact}
        factNumber={rotatingFact.factNumber}
        totalFacts={rotatingFact.totalFacts}
        onNextFact={rotatingFact.nextFact}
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
            bits={hideMonitorInDecode ? [0, 0, 0, 0, 0, 0, 0, 0] : displayedBits}
            mode={state.mode}
            tier={state.tier}
            locked={speedRoundFinished || state.lastAttemptStatus === 'correct'}
            onToggleBit={handleToggleBit}
          />

          <ModeSelectorBar
            ariaLabel="Binary learning modes"
            options={BINARY_MODE_OPTIONS}
            activeMode={state.mode}
            onSelect={handleSelectMode}
          />

          <ChallengeControls
            mode={state.mode}
            tier={state.tier}
            decodeDirection={state.decodeDirection}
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
            onDecimalBlur={handleDecimalBlur}
            onBinaryChange={handleBinaryChange}
            onBinaryBlur={handleBinaryBlur}
            onDecodeGuessChange={handleDecodeGuessChange}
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
            bits={hideMonitorInDecode ? [0, 0, 0, 0, 0, 0, 0, 0] : displayedBits}
            binaryString={hideMonitorInDecode ? '????????' : displayedBinaryString}
            decimalValue={displayedDecimal}
            decodeDirection={state.decodeDirection}
            equationText={additionEquation}
            funFact={monitorFact}
            mode={state.mode}
            attemptStatus={state.lastAttemptStatus}
            isMastered={isMastered}
          />
        </div>
      </div>
    </main>
  );
}
