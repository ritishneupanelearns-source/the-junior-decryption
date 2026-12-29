import { LessonLayout, useRotatingFact, type MascotMood } from '../../../shared';
import { useBinaryController } from '../hooks/useBinaryController';
import {
  BINARY_COPY,
  BINARY_FUN_FACTS,
  BINARY_MODE_INSTRUCTIONS,
  BINARY_MODE_OPTIONS,
} from '../logic/binaryCopy';
import { BinaryMoreTools, ChallengeControls } from './ChallengeControls';
import { SwitchBoard } from './SwitchBoard';

export function BinaryPage() {
  const {
    state,
    displayedBits,
    displayedDecimal,
    displayedBinaryString,
    additionEquation,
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
    clearError,
  } = useBinaryController();

  const rotatingFact = useRotatingFact(BINARY_FUN_FACTS);
  const modeInfo = BINARY_MODE_INSTRUCTIONS[state.mode];

  function getHelpMood(): MascotMood {
    switch (state.lastAttemptStatus) {
      case 'correct':
        return 'celebrate';
      case 'hint':
      case 'wrong-guess':
        return 'hint';
      case 'idle':
        return 'happy';
    }
  }

  const instructionArt =
    state.lastAttemptStatus === 'correct'
      ? 'brainyThumbsUp'
      : state.lastAttemptStatus === 'hint' || state.lastAttemptStatus === 'wrong-guess'
        ? 'studentThink'
        : 'brainyPoint';

  return (
    <LessonLayout
      title={BINARY_COPY.pageTitle}
      eyebrow="Number & Switch Lab"
      themeBackdrop="bgCreamCoral"
      instructionAsset={instructionArt}
      modeAriaLabel="Binary learning modes"
      modeOptions={BINARY_MODE_OPTIONS}
      activeMode={state.mode}
      onSelectMode={handleSelectMode}
      instructionLine={modeInfo.oneLiner}
      mainActivity={
        <SwitchBoard
          bits={displayedBits}
          binaryString={displayedBinaryString}
          decimalValue={displayedDecimal}
          equationText={additionEquation}
          mode={state.mode}
          tier={state.tier}
          decodeDirection={state.decodeDirection}
          attemptStatus={state.lastAttemptStatus}
          locked={speedRoundFinished || state.lastAttemptStatus === 'correct'}
          onToggleBit={handleToggleBit}
        />
      }
      controls={
        <ChallengeControls
          mode={state.mode}
          tier={state.tier}
          decodeDirection={state.decodeDirection}
          targetNumber={state.targetNumber}
          solvedCount={state.solvedCount}
          streak={state.streak}
          attemptStatus={state.lastAttemptStatus}
          feedbackMessage={state.feedbackMessage}
          errorMessage={state.errorMessage}
          decodeGuessDraft={decodeGuessDraft}
          speedRoundFinished={speedRoundFinished}
          onDecodeGuessChange={handleDecodeGuessChange}
          onDecodeSubmit={handleDecodeSubmit}
          onResetBits={handleResetBits}
          onRequestHint={requestHint}
          onNextChallenge={handleNextChallenge}
          onToggleSpeedTimer={handleToggleSpeedTimer}
          onClearError={clearError}
        />
      }
      moreLabel="Type numbers, difficulty & timer"
      moreContent={
        <BinaryMoreTools
          mode={state.mode}
          tier={state.tier}
          solvedCount={state.solvedCount}
          streak={state.streak}
          decimalDraft={decimalDraft}
          binaryDraft={binaryDraft}
          speedTimerEnabled={state.speedTimerEnabled}
          secondsLeft={secondsLeft}
          onDecimalChange={handleDecimalChange}
          onDecimalBlur={handleDecimalBlur}
          onBinaryChange={handleBinaryChange}
          onBinaryBlur={handleBinaryBlur}
          onSelectTier={handleSelectTier}
          onToggleSpeedTimer={handleToggleSpeedTimer}
        />
      }
      helpTitle={isMastered ? BINARY_COPY.masteryTitle : BINARY_COPY.whyTitle}
      helpMessage={isMastered ? BINARY_COPY.masteryMessage : BINARY_COPY.whyMessage}
      helpMood={getHelpMood()}
      howTitle={modeInfo.heading}
      howSteps={modeInfo.steps}
      funFact={rotatingFact.fact}
      factNumber={rotatingFact.factNumber}
      totalFacts={rotatingFact.totalFacts}
      onNextFact={rotatingFact.nextFact}
    />
  );
}
