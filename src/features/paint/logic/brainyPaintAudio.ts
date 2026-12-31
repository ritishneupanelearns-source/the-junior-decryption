/**
 * Pure Web Audio API Foley synthesizer for Brainy Paint.
 * Generates zero-latency tactile sounds (spray "sssssh", pencil scratch on paper,
 * brush swoosh, eraser rub, select click-zip, fill splash, star chimes, giggles)
 * with no external audio files or dependencies.
 */

export type ContinuousStrokeTool = 'pencil' | 'brush' | 'spray' | 'eraser';

export type PaintSoundCue =
  | 'selectTool'
  | 'selectColor'
  | 'lassoLift'
  | 'lassoDrop'
  | 'fill'
  | 'star'
  | 'pick'
  | 'penAnchor'
  | 'penClose'
  | 'shape'
  | 'words'
  | 'undo'
  | 'clear'
  | 'save'
  | 'stepSize'
  | 'giggle';

interface ActiveLoop {
  tool: ContinuousStrokeTool;
  source: AudioBufferSourceNode;
  gain: GainNode;
  filter: BiquadFilterNode;
  lfo?: OscillatorNode;
}

class PaintAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private activeLoop: ActiveLoop | null = null;
  private idleMuteTimer: number | null = null;
  private enabled = true;

  setEnabled(next: boolean): void {
    this.enabled = next;
    if (!next) {
      this.stopStroke();
    }
  }

  isEnabled(): boolean {
    return this.enabled;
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
      if (!Ctx) {
        return null;
      }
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

  private ensureNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    // 2 seconds of lightly smoothed pink-ish noise so loops never sound metallic
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.04 * white) / 1.04;
      data[i] = white * 0.65 + last * 1.15;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  /**
   * Starts a continuous tactile noise texture for pencil, brush, spray, or eraser.
   * Safe to call repeatedly; cleanly stops any prior active loop first.
   */
  startStroke(tool: ContinuousStrokeTool): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.activeLoop?.tool === tool) return;
    this.stopStroke();

    const buffer = this.ensureNoiseBuffer(ctx);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    const now = ctx.currentTime;

    let lfo: OscillatorNode | undefined;

    if (tool === 'spray') {
      // Classic airy aerosol "sssssh" hiss with subtle nozzle flutter
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(3400, now);
      filter.Q.setValueAtTime(1.2, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.04);

      lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(14, now);
      lfoGain.gain.setValueAtTime(420, now);
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start(now);
    } else if (tool === 'pencil') {
      // Crisp graphite-on-paper grain — stays silent until the pencil actually moves
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2800, now);
      filter.Q.setValueAtTime(1.4, now);
      gain.gain.setValueAtTime(0.0001, now);
    } else if (tool === 'brush') {
      // Warm soft bristle swoosh — stays silent until the brush actually moves
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(760, now);
      filter.Q.setValueAtTime(0.9, now);
      gain.gain.setValueAtTime(0.0001, now);
    } else {
      // Soft rubber eraser rub — stays silent until moving
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(520, now);
      filter.Q.setValueAtTime(1.1, now);
      gain.gain.setValueAtTime(0.0001, now);
    }

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(now);

    this.activeLoop = { tool, source, gain, filter, lfo };
  }

  /** Modulates continuous stroke pitch/volume based on pointer speed (px/event). */
  updateStroke(speed: number): void {
    const loop = this.activeLoop;
    const ctx = this.ctx;
    if (!loop || !ctx) return;

    const now = ctx.currentTime;
    const clamped = Math.max(0, Math.min(1, speed / 22));

    if (loop.tool === 'spray') {
      // Spray always hisses steadily even while holding in one spot
      loop.gain.gain.setTargetAtTime(0.095 + clamped * 0.05, now, 0.03);
      loop.filter.frequency.setTargetAtTime(3200 + clamped * 1600, now, 0.035);
      return;
    }

    // Pencil, brush, and eraser only make sound while actually moving
    if (this.idleMuteTimer !== null) {
      window.clearTimeout(this.idleMuteTimer);
      this.idleMuteTimer = null;
    }

    const isMoving = speed >= 1.2;
    if (loop.tool === 'pencil') {
      const targetVol = isMoving ? 0.028 + clamped * 0.088 : 0.0001;
      loop.gain.gain.setTargetAtTime(targetVol, now, isMoving ? 0.018 : 0.025);
      loop.filter.frequency.setTargetAtTime(2200 + clamped * 2100, now, 0.03);
    } else if (loop.tool === 'brush') {
      const targetVol = isMoving ? 0.024 + clamped * 0.09 : 0.0001;
      loop.gain.gain.setTargetAtTime(targetVol, now, isMoving ? 0.022 : 0.028);
      loop.filter.frequency.setTargetAtTime(520 + clamped * 680, now, 0.04);
    } else {
      const targetVol = isMoving ? 0.03 + clamped * 0.09 : 0.0001;
      loop.gain.gain.setTargetAtTime(targetVol, now, isMoving ? 0.02 : 0.028);
      loop.filter.frequency.setTargetAtTime(360 + clamped * 440, now, 0.035);
    }

    if (isMoving) {
      // Fade cleanly to silence as soon as the hand pauses between pointermove events
      this.idleMuteTimer = window.setTimeout(() => {
        this.idleMuteTimer = null;
        if (this.activeLoop === loop && this.ctx) {
          loop.gain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.022);
        }
      }, 65);
    }
  }

  stopStroke(): void {
    if (this.idleMuteTimer !== null) {
      window.clearTimeout(this.idleMuteTimer);
      this.idleMuteTimer = null;
    }
    const loop = this.activeLoop;
    this.activeLoop = null;
    if (!loop) return;
    const ctx = this.ctx;
    if (ctx) {
      const now = ctx.currentTime;
      try {
        loop.gain.gain.cancelScheduledValues(now);
        loop.gain.gain.setTargetAtTime(0.0001, now, 0.025);
        loop.source.stop(now + 0.08);
        loop.lfo?.stop(now + 0.08);
      } catch {
        // Ignore already-stopped nodes during rapid pointer gestures
      }
    }
  }

  playCue(cue: PaintSoundCue, pitchOffset = 0): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const tone = (
      from: number,
      to: number,
      delay: number,
      duration: number,
      type: OscillatorType,
      peak = 0.075,
    ) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(from, now + delay);
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(40, to),
        now + delay + duration,
      );
      g.gain.setValueAtTime(0.0008, now + delay);
      g.gain.linearRampToValueAtTime(peak, now + delay + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0008, now + delay + duration);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + duration + 0.02);
    };

    const noisePuff = (
      freq: number,
      duration: number,
      peak: number,
      type: BiquadFilterType = 'bandpass',
    ) => {
      const src = ctx.createBufferSource();
      src.buffer = this.ensureNoiseBuffer(ctx);
      const filter = ctx.createBiquadFilter();
      filter.type = type;
      filter.frequency.setValueAtTime(freq, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(peak, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + duration);
      src.connect(filter);
      filter.connect(g);
      g.connect(ctx.destination);
      src.start(now);
      src.stop(now + duration + 0.02);
    };

    switch (cue) {
      case 'selectTool':
        // Tactile crisp pop-click when picking a tool
        tone(420, 680, 0, 0.07, 'sine', 0.075);
        noisePuff(1900, 0.035, 0.025, 'highpass');
        break;
      case 'selectColor': {
        const mult = 1 + Math.max(-0.2, Math.min(0.45, pitchOffset * 0.028));
        tone(520 * mult, 620 * mult, 0, 0.08, 'triangle', 0.065);
        break;
      }
      case 'lassoLift':
        tone(340, 740, 0, 0.11, 'sine', 0.07);
        noisePuff(1400, 0.08, 0.03);
        break;
      case 'lassoDrop':
        tone(560, 320, 0, 0.09, 'triangle', 0.07);
        break;
      case 'fill':
        // Bubbly paint splash bloop
        tone(260, 640, 0, 0.11, 'sine', 0.09);
        tone(440, 880, 0.07, 0.13, 'sine', 0.06);
        noisePuff(1200, 0.14, 0.045, 'bandpass');
        break;
      case 'star':
        // Bright twinkling chime arpeggio
        tone(784, 784, 0, 0.16, 'sine', 0.065);
        tone(1046.5, 1046.5, 0.065, 0.18, 'sine', 0.06);
        tone(1318.5, 1318.5, 0.13, 0.28, 'sine', 0.055);
        break;
      case 'pick':
        // Glassy pipette plink
        tone(880, 1180, 0, 0.085, 'sine', 0.065);
        break;
      case 'penAnchor':
        tone(660, 480, 0, 0.05, 'triangle', 0.055);
        break;
      case 'penClose':
        tone(523.25, 523.25, 0, 0.14, 'sine', 0.065);
        tone(659.25, 659.25, 0.06, 0.18, 'sine', 0.06);
        tone(783.99, 783.99, 0.12, 0.26, 'sine', 0.055);
        break;
      case 'shape':
        tone(380, 520, 0, 0.08, 'triangle', 0.06);
        break;
      case 'words':
        tone(587.3, 784, 0, 0.09, 'sine', 0.06);
        break;
      case 'undo':
        tone(460, 260, 0, 0.12, 'sine', 0.06);
        break;
      case 'clear':
        noisePuff(900, 0.24, 0.055, 'bandpass');
        tone(520, 260, 0, 0.18, 'sine', 0.045);
        break;
      case 'save':
        tone(523.25, 523.25, 0, 0.12, 'triangle', 0.07);
        tone(659.25, 659.25, 0.09, 0.14, 'triangle', 0.07);
        tone(783.99, 783.99, 0.18, 0.16, 'triangle', 0.07);
        tone(1046.5, 1046.5, 0.28, 0.34, 'sine', 0.075);
        break;
      case 'stepSize':
        tone(440 + pitchOffset * 8, 490 + pitchOffset * 8, 0, 0.055, 'sine', 0.05);
        break;
      case 'giggle':
        // Playful friendly robot chirp-giggle
        tone(540, 780, 0, 0.08, 'sine', 0.07);
        tone(660, 960, 0.08, 0.09, 'sine', 0.07);
        tone(760, 1140, 0.17, 0.12, 'sine', 0.065);
        break;
    }
  }

  dispose(): void {
    this.stopStroke();
    if (this.ctx) {
      void this.ctx.close().catch(() => undefined);
      this.ctx = null;
    }
    this.noiseBuffer = null;
  }
}

export const paintAudio = new PaintAudioEngine();
