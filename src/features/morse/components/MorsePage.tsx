import { Link } from 'react-router-dom';
import {
  APP_COPY,
  ExplainerPanel,
  ModeSelectorBar,
  useRotatingFact,
  type MascotMood,
} from '../../../shared';
import { useMorseController } from '../hooks/useMorseController';
import {
  MORSE_COPY,
  MORSE_FUN_FACTS,
  MORSE_MODE_INSTRUCTIONS,
  MORSE_MODE_OPTIONS,
} from '../logic/morseCopy';
import { MorseChartDiagram } from './MorseChartDiagram';
import { MorseControls } from './MorseControls';
import { MorseMonitor } from './MorseMonitor';
import styles from './MorsePage.module.css';

export function MorsePage() {
  const {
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
    setWpm,
    toggleMuted,
    clearFeed,
    requestHint,
    clearError,
  } = useMorseController();

  const rotatingFact = useRotatingFact(MORSE_FUN_FACTS);
  const modeInstructions = MORSE_MODE_INSTRUCTIONS[state.mode];

  function getMascotMood(): MascotMood {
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

  function getExplainerHeadline(): string {
    if (isMastered) {
      return MORSE_COPY.masteryTitle;
    }
    switch (state.mode) {
      case 'explore':
        return 'Explore Dots, Dashes & Real Beeps!';
      case 'encode':
        return `Transmit "${state.targetWord ?? ''}" in Morse Code`;
      case 'decode':
        return 'Decode the Incoming Telegraph Line!';
    }
  }

  function getExplainerSubtext(): string {
    if (isMastered) {
      return MORSE_COPY.masteryMessage;
    }
    if (state.feedbackMessage) {
      return state.feedbackMessage;
    }
    switch (state.mode) {
      case 'explore':
        return 'Type a message or tap Dot/Dash below, hear real beeps, and watch the live Receive Morse tree trace every letter.';
      case 'encode':
        return 'Walk down the Receive Morse chart from ★ to turn each target letter into dots (•) and dashes (—).';
      case 'decode':
        return 'Listen to the signal or read the dots & dashes on the monitor, then follow the chart from ★ to crack the word!';
    }
  }

  return (
    <main className={styles.page}>
      <header className={styles.topBar}>
        <div className={styles.brandGroup}>
          <Link to="/" className={styles.backLink}>
            ← {APP_COPY.backHomeLabel}
          </Link>
          <div>
            <h1 className={styles.title}>{MORSE_COPY.pageTitle}</h1>
            <p className={styles.subtitle}>{MORSE_COPY.pageSubtitle}</p>
          </div>
        </div>
      </header>

      <ExplainerPanel
        title={getExplainerHeadline()}
        subtitle={getExplainerSubtext()}
        mood={getMascotMood()}
        howTitle={modeInstructions.heading}
        howSteps={modeInstructions.steps}
        funFact={rotatingFact.fact}
        factNumber={rotatingFact.factNumber}
        totalFacts={rotatingFact.totalFacts}
        onNextFact={rotatingFact.nextFact}
      />

      <div className={styles.workspace}>
        <div className={styles.leftColumn}>
          <ModeSelectorBar
            ariaLabel="Morse code learning modes"
            options={MORSE_MODE_OPTIONS}
            activeMode={state.mode}
            onSelect={handleSelectMode}
          />

          <MorseControls
            mode={state.mode}
            tier={state.tier}
            targetWord={state.targetWord}
            solvedCount={state.solvedCount}
            streak={state.streak}
            textDraft={textDraft}
            morseDraft={state.morseInput}
            decodeGuessDraft={decodeGuessDraft}
            skippedNote={skippedNote}
            attemptStatus={state.lastAttemptStatus}
            feedbackMessage={state.feedbackMessage}
            errorMessage={state.errorMessage}
            muted={state.muted}
            onTextChange={handleExploreTextChange}
            onSignalChange={handleSignalInputChange}
            onDecodeGuessChange={handleDecodeGuessChange}
            onTapKeyer={handleTapKeyer}
            onTapSpace={handleTapSpace}
            onTapSlash={handleTapWordSlash}
            onBackspaceMorse={handleBackspaceMorse}
            onSendPreset={handleSendPreset}
            onClearExplore={handleClearExplore}
            onSelectTier={handleSelectTier}
            onSubmitChallenge={handleSubmitChallenge}
            onRequestHint={requestHint}
            onNextChallenge={handleNextChallenge}
            onPlaySignal={() => handlePlaySignal()}
            onClearError={clearError}
          />
        </div>

        <div className={styles.rightColumn}>
          <MorseMonitor
            mode={state.mode}
            tokens={displayTokens}
            isPlaying={state.isPlaying}
            activeCharIndex={state.activeCharIndex}
            activeSignalIndex={state.activeSignalIndex}
            activeFlashOn={state.activeFlashOn}
            wpm={state.wpm}
            muted={state.muted}
            feedLines={state.feedLines}
            attemptStatus={state.lastAttemptStatus}
            isMastered={isMastered}
            onPlay={() => handlePlaySignal()}
            onStop={stopPlayback}
            onToggleMute={toggleMuted}
            onSetWpm={setWpm}
            onClearFeed={clearFeed}
            onSelectTokenChar={handleClickChartLetter}
          />

          <MorseChartDiagram
            mode={state.mode}
            tokens={displayTokens}
            activeChar={activeTraceChar}
            highlightedNodeIds={highlightedNodeIds}
            traceSteps={activeTraceSteps}
            hideSecretPreview={
              state.mode === 'decode' && state.lastAttemptStatus !== 'correct'
            }
            onSelectLetter={handleClickChartLetter}
          />
        </div>
      </div>
    </main>
  );
}
