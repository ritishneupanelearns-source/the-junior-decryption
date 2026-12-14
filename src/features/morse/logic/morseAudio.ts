import type { MorseSignal, PlaybackSchedule } from './morseCode';

const MORSE_TONE_HZ = 680;
const GAIN_LEVEL = 0.16;

interface AudioContextLike {
  currentTime: number;
  state: string;
  resume?: () => Promise<void>;
  destination: unknown;
  createOscillator: () => {
    type: string;
    frequency: { setValueAtTime: (value: number, time: number) => void };
    connect: (dest: unknown) => void;
    start: (when?: number) => void;
    stop: (when?: number) => void;
  };
  createGain: () => {
    gain: {
      setValueAtTime: (value: number, time: number) => void;
      linearRampToValueAtTime: (value: number, time: number) => void;
    };
    connect: (dest: unknown) => void;
  };
  close?: () => Promise<void>;
}

let sharedAudioCtx: AudioContextLike | null = null;

function getAudioContext(): AudioContextLike | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const win = window as unknown as {
    AudioContext?: new () => AudioContextLike;
    webkitAudioContext?: new () => AudioContextLike;
  };
  const Ctor = win.AudioContext ?? win.webkitAudioContext;
  if (!Ctor) {
    return null;
  }
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new Ctor();
  }
  if (sharedAudioCtx.state === 'suspended' && sharedAudioCtx.resume) {
    void sharedAudioCtx.resume();
  }
  return sharedAudioCtx;
}

function scheduleBeep(
  ctx: AudioContextLike,
  offsetSec: number,
  durationSec: number,
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const start = ctx.currentTime + offsetSec;
  const end = start + durationSec;

  osc.type = 'sine';
  osc.frequency.setValueAtTime(MORSE_TONE_HZ, start);

  // Short ramp avoids speaker clicks on start/release
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(GAIN_LEVEL, start + 0.008);
  gain.gain.setValueAtTime(GAIN_LEVEL, Math.max(start + 0.01, end - 0.01));
  gain.gain.linearRampToValueAtTime(0.0001, end);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(end + 0.01);
}

export function playSingleMorseBeep(symbol: MorseSignal, muted: boolean): void {
  if (muted) {
    return;
  }
  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }
  const durationSec = symbol === '.' ? 0.095 : 0.27;
  scheduleBeep(ctx, 0.005, durationSec);
}

export interface PlaybackCallbacks {
  onStep: (charIndex: number, signalIndex: number, flashOn: boolean) => void;
  onComplete: () => void;
}

export function startScheduledMorsePlayback(
  schedule: PlaybackSchedule,
  muted: boolean,
  callbacks: PlaybackCallbacks,
): () => void {
  const timers: number[] = [];
  const ctx = muted ? null : getAudioContext();

  for (const ev of schedule.events) {
    if (ctx) {
      scheduleBeep(ctx, ev.startMs / 1000 + 0.02, ev.durationMs / 1000);
    }
    const onTimer = window.setTimeout(() => {
      callbacks.onStep(ev.charIndex, ev.signalIndex, true);
    }, ev.startMs);
    const offTimer = window.setTimeout(() => {
      callbacks.onStep(ev.charIndex, ev.signalIndex, false);
    }, ev.startMs + ev.durationMs);
    timers.push(onTimer, offTimer);
  }

  const endTimer = window.setTimeout(() => {
    callbacks.onComplete();
  }, schedule.totalMs + 80);
  timers.push(endTimer);

  return () => {
    for (const id of timers) {
      window.clearTimeout(id);
    }
  };
}
