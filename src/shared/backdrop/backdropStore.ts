import { createContext } from 'react';
import {
  DEFAULT_PARTICLE_COLOR,
  parseHexColor,
  resolveHighestPriorityTarget,
  type RgbColor,
} from './backdropEngine';

export interface BackdropTargetOptions {
  /** Relative pull strength (0–1). Defaults to 0.65. */
  strength?: number;
  /** Desired halo radius in px around the element center. Defaults to 130. */
  radius?: number;
  /** Higher priority wins when multiple UI points request attention. Defaults to 1. */
  priority?: number;
  /** Optional accent color hex (e.g. "#0d9488") while this target leads. */
  color?: string;
}

export interface RegisteredBackdropTarget {
  id: string;
  element: HTMLElement | null;
  strength: number;
  radius: number;
  priority: number;
  color: RgbColor | null;
  seq: number;
}

interface BackdropToneEntry {
  id: string;
  color: RgbColor;
  seq: number;
}

export interface BackdropStore {
  registerTarget: (
    id: string,
    element: HTMLElement | null,
    options?: BackdropTargetOptions,
  ) => void;
  unregisterTarget: (id: string) => void;
  setTone: (id: string, hexColor: string | null) => void;
  setDisabled: (id: string, disabled: boolean) => void;
  getSnapshot: () => {
    activeTarget: RegisteredBackdropTarget | null;
    color: RgbColor;
    disabled: boolean;
  };
  subscribe: (listener: () => void) => () => void;
}

export function createBackdropStore(): BackdropStore {
  const targets = new Map<string, RegisteredBackdropTarget>();
  const tones = new Map<string, BackdropToneEntry>();
  const disabledIds = new Set<string>();
  const listeners = new Set<() => void>();
  let seqCounter = 0;

  const emit = () => {
    for (const listener of listeners) {
      listener();
    }
  };

  const getLatestTone = (): RgbColor | null => {
    let latest: BackdropToneEntry | null = null;
    for (const entry of tones.values()) {
      if (latest === null || entry.seq > latest.seq) {
        latest = entry;
      }
    }
    return latest?.color ?? null;
  };

  return {
    registerTarget(id, element, options = {}) {
      if (!element) {
        if (targets.delete(id)) {
          emit();
        }
        return;
      }
      seqCounter += 1;
      targets.set(id, {
        id,
        element,
        strength: Math.max(0, Math.min(1, options.strength ?? 0.65)),
        radius: Math.max(48, options.radius ?? 130),
        priority: options.priority ?? 1,
        color: options.color ? parseHexColor(options.color) : null,
        seq: seqCounter,
      });
      emit();
    },

    unregisterTarget(id) {
      if (targets.delete(id)) {
        emit();
      }
    },

    setTone(id, hexColor) {
      if (!hexColor) {
        if (tones.delete(id)) {
          emit();
        }
        return;
      }
      const parsed = parseHexColor(hexColor);
      if (!parsed) {
        return;
      }
      seqCounter += 1;
      tones.set(id, { id, color: parsed, seq: seqCounter });
      emit();
    },

    setDisabled(id, disabled) {
      const changed = disabled ? disabledIds.add(id) : disabledIds.delete(id);
      if (changed) {
        emit();
      }
    },

    getSnapshot() {
      const activeTarget = resolveHighestPriorityTarget(targets.values());
      const color = activeTarget?.color ?? getLatestTone() ?? DEFAULT_PARTICLE_COLOR;
      return {
        activeTarget,
        color,
        disabled: disabledIds.size > 0,
      };
    },

    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export const BackdropContext = createContext<BackdropStore | null>(null);
