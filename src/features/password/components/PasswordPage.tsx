import { LessonLayout, useRotatingFact, type MascotMood } from '../../../shared';
import { usePasswordController } from '../hooks/usePasswordController';
import {
  PASSWORD_COPY,
  PASSWORD_FUN_FACTS,
  PASSWORD_MODE_INSTRUCTIONS,
  PASSWORD_MODE_OPTIONS,
} from '../logic/passwordCopy';
import { PasswordControls, PasswordMoreTools } from './PasswordControls';
import { PasswordMonitor } from './PasswordMonitor';

export function PasswordPage() {
  const {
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
  } = usePasswordController();

  const rotatingFact = useRotatingFact(PASSWORD_FUN_FACTS);
  const modeInfo = PASSWORD_MODE_INSTRUCTIONS[state.mode];

  function getHelpMood(): MascotMood {
    switch (state.lastAttemptStatus) {
      case 'correct':
        return 'celebrate';
      case 'hint':
      case 'wrong':
        return 'hint';
      case 'idle':
        return analysis.level === 'unbreakable' ? 'curious' : 'happy';
    }
  }

  const instructionArt =
    state.lastAttemptStatus === 'correct'
      ? 'brainyThumbsUp'
      : state.lastAttemptStatus === 'hint' || state.lastAttemptStatus === 'wrong'
        ? 'studentThink'
        : 'brainySafety';

  return (
    <LessonLayout
      title={PASSWORD_COPY.pageTitle}
      eyebrow="Online Safety Lab"
      themeBackdrop="bgStoneMint"
      instructionAsset={instructionArt}
      modeAriaLabel="Password Labs learning modes"
      modeOptions={PASSWORD_MODE_OPTIONS}
      activeMode={state.mode}
      onSelectMode={handleSelectMode}
      instructionLine={modeInfo.oneLiner}
      mainActivity={
        <PasswordMonitor
          mode={state.mode}
          analysis={analysis}
          samplePassword={activeDecodeQuestion.samplePassword}
          isMastered={isMastered}
        />
      }
      controls={
        <PasswordControls
          mode={state.mode}
          draft={state.draft}
          showCharacters={state.showCharacters}
          activeMakeMission={activeMakeMission}
          selectedTrapId={state.selectedTrapId}
          attemptStatus={state.lastAttemptStatus}
          feedbackMessage={state.feedbackMessage}
          onDraftChange={handleDraftChange}
          onToggleVisibility={handleToggleVisibility}
          onBoost={handleBoost}
          onClearDraft={handleClearDraft}
          onSubmitMake={handleSubmitMake}
          onSelectTrap={handleSelectTrap}
          onRequestHint={handleRequestHint}
          onNextChallenge={handleNextChallenge}
        />
      }
      moreLabel="Compare traps, math bits & recent tests"
      moreContent={
        <PasswordMoreTools
          analysis={analysis}
          history={state.history}
          copiedNote={copiedNote}
          onApplyPreset={handleApplyPreset}
          onCopyPassword={() => void handleCopyPassword()}
          onClearHistory={handleClearHistory}
        />
      }
      helpTitle={isMastered ? PASSWORD_COPY.masteryTitle : PASSWORD_COPY.whyTitle}
      helpMessage={isMastered ? PASSWORD_COPY.masteryMessage : PASSWORD_COPY.whyMessage}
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
