import { LessonLayout, useRotatingFact, type MascotMood } from '../../../shared';
import { useMorseController } from '../hooks/useMorseController';
import {
  MORSE_COPY,
  MORSE_FUN_FACTS,
  MORSE_MODE_INSTRUCTIONS,
  MORSE_MODE_OPTIONS,
} from '../logic/morseCopy';
import { MorseChartDiagram } from './MorseChartDiagram';
import { MorseControls, MorseMoreTools } from './MorseControls';
import { MorseMonitor } from './MorseMonitor';

export function MorsePage() {
  const {
    state,
    displayTokens,
    activeTraceChar,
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
    setWpm,
    toggleMuted,
    clearFeed,
    requestHint,
    clearError,
  } = useMorseController();

  const rotatingFact = useRotatingFact(MORSE_FUN_FACTS);
  const modeInfo = MORSE_MODE_INSTRUCTIONS[state.mode];

  function getHelpMood(): MascotMood {
    switch (state.lastAttemptStatus) {
      case 'correct':
        return 'celebrate';
      case 'hint':
      case 'wrong':
        return 'hint';
      case 'idle':
        return state.isPlaying ? 'curious' : 'happy';
    }
  }

  const instructionArt =
    state.lastAttemptStatus === 'correct'
      ? 'brainyThumbsUp'
      : state.lastAttemptStatus === 'hint' || state.lastAttemptStatus === 'wrong'
        ? 'studentThink'
        : 'brainyPinkMic';

  return (
    <LessonLayout
      title={MORSE_COPY.pageTitle}
      eyebrow="Sound & Light Lab"
      themeBackdrop="bgSandWave"
      instructionAsset={instructionArt}
      modeAriaLabel="Morse code learning modes"
      modeOptions={MORSE_MODE_OPTIONS}
      activeMode={state.mode}
      onSelectMode={handleSelectMode}
      instructionLine={modeInfo.oneLiner}
      mainActivity={
        <>
          <MorseMonitor
            mode={state.mode}
            tokens={displayTokens}
            isPlaying={state.isPlaying}
            activeCharIndex={state.activeCharIndex}
            activeSignalIndex={state.activeSignalIndex}
            activeFlashOn={state.activeFlashOn}
            attemptStatus={state.lastAttemptStatus}
            isMastered={isMastered}
            onSelectTokenChar={handleClickChartLetter}
          />

          <MorseControls
            mode={state.mode}
            targetWord={state.targetWord}
            morseDraft={state.morseInput}
            decodeGuessDraft={decodeGuessDraft}
            isPlaying={state.isPlaying}
            muted={state.muted}
            attemptStatus={state.lastAttemptStatus}
            feedbackMessage={state.feedbackMessage}
            errorMessage={state.errorMessage}
            onDecodeGuessChange={handleDecodeGuessChange}
            onTapKeyer={handleTapKeyer}
            onTapSpace={handleTapSpace}
            onBackspaceMorse={handleBackspaceMorse}
            onClearExplore={handleClearExplore}
            onPlaySignal={() => handlePlaySignal()}
            onStopSignal={stopPlayback}
            onSubmitChallenge={handleSubmitChallenge}
            onRequestHint={requestHint}
            onNextChallenge={handleNextChallenge}
            onClearError={clearError}
          />
        </>
      }
      controls={
        <div style={{ marginTop: '0.35rem' }}>
          <MorseChartDiagram
            activeChar={activeTraceChar}
            highlightedNodeIds={highlightedNodeIds}
            onSelectLetter={handleClickChartLetter}
          />
        </div>
      }
      moreLabel="History, numbers, type words & speed"
      moreContent={
        <MorseMoreTools
          mode={state.mode}
          tier={state.tier}
          solvedCount={state.solvedCount}
          streak={state.streak}
          wpm={state.wpm}
          muted={state.muted}
          textDraft={textDraft}
          morseDraft={state.morseInput}
          skippedNote={skippedNote}
          feedLines={state.feedLines}
          activeChar={activeTraceChar}
          onTextChange={handleExploreTextChange}
          onSignalChange={handleSignalInputChange}
          onSendPreset={handleSendPreset}
          onSelectNumber={handleClickChartLetter}
          onSetWpm={setWpm}
          onToggleMute={toggleMuted}
          onSelectTier={handleSelectTier}
          onClearFeed={clearFeed}
        />
      }
      helpTitle={isMastered ? MORSE_COPY.masteryTitle : MORSE_COPY.whyTitle}
      helpMessage={isMastered ? MORSE_COPY.masteryMessage : MORSE_COPY.whyMessage}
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
