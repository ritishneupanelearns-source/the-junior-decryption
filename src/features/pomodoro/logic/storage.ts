const memoryFallback = new Map<string, string>();

/**
 * Reads a key from localStorage with an in-memory fallback for environments
 * where storage is blocked, full, or unavailable (such as strict private modes).
 */
export function safeGetItem(key: string): string | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(key);
    }
  } catch {
    return memoryFallback.get(key) ?? null;
  }
  return memoryFallback.get(key) ?? null;
}

export function safeSetItem(key: string, value: string): boolean {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, value);
      memoryFallback.set(key, value);
      return true;
    }
  } catch {
    memoryFallback.set(key, value);
    return false;
  }
  memoryFallback.set(key, value);
  return false;
}

export function safeRemoveItem(key: string): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage removal errors and still clear fallback.
  }
  memoryFallback.delete(key);
}

export function isLocalStorageAvailable(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return false;
    }
    const probeKey = '__focuspulse_storage_probe__';
    window.localStorage.setItem(probeKey, '1');
    window.localStorage.removeItem(probeKey);
    return true;
  } catch {
    return false;
  }
}

export function clearMemoryFallbackForTests(): void {
  memoryFallback.clear();
}
