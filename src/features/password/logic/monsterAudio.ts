/**
 * Optional, tiny Web Audio sound cues for Password Monster.
 * Sound stays OFF by default and only fires when the learner turns it on.
 */
function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const Ctx =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) {
    return null;
  }
  try {
    return new Ctx();
  } catch {
    return null;
  }
}

export function playMonsterSound(kind: 'tap' | 'munch' | 'star'): void {
  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }
  const now = ctx.currentTime;

  const playTone = (
    freqStart: number,
    freqEnd: number,
    delay: number,
    duration: number,
    type: OscillatorType,
  ) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now + delay);
    osc.frequency.exponentialRampToValueAtTime(freqEnd, now + delay + duration);
    gain.gain.setValueAtTime(0.08, now + delay);
    gain.gain.exponentialRampToValueAtTime(0.001, now + delay + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + delay);
    osc.stop(now + delay + duration + 0.02);
  };

  if (kind === 'tap') {
    playTone(520, 620, 0, 0.08, 'sine');
  } else if (kind === 'munch') {
    playTone(220, 110, 0, 0.14, 'triangle');
    playTone(190, 95, 0.16, 0.16, 'triangle');
  } else {
    playTone(523, 523, 0, 0.14, 'sine');
    playTone(659, 659, 0.12, 0.16, 'sine');
    playTone(784, 784, 0.24, 0.28, 'sine');
  }

  window.setTimeout(() => {
    void ctx.close().catch(() => undefined);
  }, 900);
}
