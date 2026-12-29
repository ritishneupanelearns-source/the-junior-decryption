import { useCallback, useContext, useEffect, useId, useRef } from 'react';
import {
  BackdropContext,
  type BackdropStore,
  type BackdropTargetOptions,
} from './backdropStore';

export function useBackdropStore(): BackdropStore | null {
  return useContext(BackdropContext);
}

/**
 * Reusable property-like hook: attach the returned ref to any DOM element to gently
 * guide background particulates toward it whenever `active` is true.
 */
export function useBackdropFocus<T extends HTMLElement>(
  active: boolean,
  options?: BackdropTargetOptions,
) {
  const store = useBackdropStore();
  const id = useId();
  const elementRef = useRef<T | null>(null);

  const strength = options?.strength;
  const radius = options?.radius;
  const priority = options?.priority;
  const color = options?.color;

  const setRef = useCallback(
    (node: T | null) => {
      elementRef.current = node;
      if (!store) {
        return;
      }
      if (active && node) {
        store.registerTarget(id, node, { strength, radius, priority, color });
      } else {
        store.unregisterTarget(id);
      }
    },
    [store, id, active, strength, radius, priority, color],
  );

  useEffect(() => {
    if (!store) {
      return;
    }
    if (active && elementRef.current) {
      store.registerTarget(id, elementRef.current, {
        strength,
        radius,
        priority,
        color,
      });
    } else {
      store.unregisterTarget(id);
    }
  }, [store, id, active, strength, radius, priority, color]);

  useEffect(() => {
    return () => {
      store?.unregisterTarget(id);
    };
  }, [store, id]);

  return setRef;
}

/**
 * Sets the ambient particulate palette for the current page or mode.
 */
export function useBackdropTone(hexColor: string | null) {
  const store = useBackdropStore();
  const id = useId();

  useEffect(() => {
    if (!store) {
      return;
    }
    store.setTone(id, hexColor);
    return () => {
      store.setTone(id, null);
    };
  }, [store, id, hexColor]);
}

/**
 * Disables the ambient backdrop cleanly on distraction-free views like Paint Studio.
 */
export function useBackdropDisabled(disabled: boolean) {
  const store = useBackdropStore();
  const id = useId();

  useEffect(() => {
    if (!store) {
      return;
    }
    store.setDisabled(id, disabled);
    return () => {
      store.setDisabled(id, false);
    };
  }, [store, id, disabled]);
}

/**
 * Imperative handle for dynamic interactions (e.g., tile hover/focus on HomePage).
 */
export function useBackdropAttractor() {
  const store = useBackdropStore();
  const namespace = useId();

  const pointAt = useCallback(
    (key: string, element: HTMLElement | null, options?: BackdropTargetOptions) => {
      if (!store) {
        return;
      }
      store.registerTarget(`${namespace}:${key}`, element, options);
    },
    [store, namespace],
  );

  const release = useCallback(
    (key: string) => {
      store?.unregisterTarget(`${namespace}:${key}`);
    },
    [store, namespace],
  );

  return { pointAt, release };
}
