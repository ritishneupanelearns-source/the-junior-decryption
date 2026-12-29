let sharedContext: AudioContext | null = null;

function getAudioContextConstructor(): typeof AudioContext | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const win = window as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  return win.AudioContext ?? win.webkitAudioContext ?? null;
}

/**
 * Unlocks or initializes the Web Audio API context inside a user gesture
 * so completion chimes play reliably when a timer finishes later.
 */
export function primeAudioContext(): void {
  const Ctor = getAudioContextConstructor();
  if (!Ctor) {
    return;
  }
  try {
    if (!sharedContext) {
      sharedContext = new Ctor();
    }
    if (sharedContext.state === 'suspended') {
      void sharedContext.resume();
    }
  } catch {
    sharedContext = null;
  }
}

export function playCompletionChime(variant: 'break' | 'focus' = 'break'): void {
  const Ctor = getAudioContextConstructor();
  if (!Ctor) {
    return;
  }
  try {
    if (!sharedContext) {
      sharedContext = new Ctor();
    }
    const ctx = sharedContext;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const now = ctx.currentTime;
    // Soft two-note chime (~0.62 s total): ascending for focus start, gentle fifth for breaks.
    const notes =
      variant === 'focus'
        ? [
            {
              freq: 523.25,
              start: 0,
              duration: 0.28,
              type: 'triangle' as OscillatorType,
            },
            { freq: 659.25, start: 0.16, duration: 0.44, type: 'sine' as OscillatorType },
          ]
        : [
            { freq: 659.25, start: 0, duration: 0.26, type: 'sine' as OscillatorType },
            {
              freq: 493.88,
              start: 0.18,
              duration: 0.42,
              type: 'triangle' as OscillatorType,
            },
          ];

    for (const note of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = note.type;
      osc.frequency.setValueAtTime(note.freq, now + note.start);

      gain.gain.setValueAtTime(0.0001, now + note.start);
      gain.gain.exponentialRampToValueAtTime(0.18, now + note.start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + note.start + note.duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + note.start);
      osc.stop(now + note.start + note.duration + 0.02);
    }
  } catch {
    // Audio playback is best-effort; never interrupt timer progression.
  }
}
