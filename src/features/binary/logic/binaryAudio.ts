/**
 * Pure Web Audio API tactile sound cues for Brainy's Binary Machine.
 * Plays crisp light-switch clicks, rising musical notes per switch value,
 * gentle boops for "too big", and sunny chimes on completing a puzzle.
 */
const SWITCH_NOTES: Record<number, number> = {
  128: 261.63, // C4
  64: 293.66, // D4
  32: 329.63, // E4
  16: 392.0, // G4
  8: 440.0, // A4
  4: 523.25, // C5
  2: 587.33, // D5
  1: 659.25, // E5
};

class BinaryAudioEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  setEnabled(next: boolean): void {
    this.enabled = next;
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') {
      return null;
    }
    if (!this.ctx) {
      const Ctx =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctx) return null;
      try {
        this.ctx = new Ctx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    endFreq: number,
    delay: number,
    duration: number,
    type: OscillatorType,
    peak = 0.08,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now + delay);
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(50, endFreq),
      now + delay + duration,
    );
    gain.gain.setValueAtTime(0.0008, now + delay);
    gain.gain.linearRampToValueAtTime(peak, now + delay + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + delay + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + delay);
    osc.stop(now + delay + duration + 0.02);
  }

  playSwitch(value: number, turnedOn: boolean): void {
    const note = SWITCH_NOTES[value] ?? 440;
    if (turnedOn) {
      this.playTone(note * 0.92, note, 0, 0.14, 'triangle', 0.085);
      this.playTone(note * 2, note * 2, 0.01, 0.08, 'sine', 0.03);
    } else {
      this.playTone(note * 0.72, note * 0.5, 0, 0.09, 'sine', 0.06);
    }
  }

  playWin(): void {
    this.playTone(523.25, 523.25, 0, 0.13, 'triangle', 0.08);
    this.playTone(659.25, 659.25, 0.09, 0.14, 'triangle', 0.08);
    this.playTone(783.99, 783.99, 0.18, 0.16, 'triangle', 0.08);
    this.playTone(1046.5, 1046.5, 0.27, 0.34, 'sine', 0.09);
  }

  playOops(): void {
    this.playTone(280, 200, 0, 0.14, 'sine', 0.07);
  }

  playHint(): void {
    this.playTone(660, 880, 0, 0.12, 'sine', 0.065);
  }
}

export const binaryAudio = new BinaryAudioEngine();
