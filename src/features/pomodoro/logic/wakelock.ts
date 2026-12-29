interface WakeLockSentinelLike {
  released: boolean;
  release: () => Promise<void>;
  addEventListener: (type: 'release', listener: () => void) => void;
}

interface NavigatorWithWakeLock {
  wakeLock?: {
    request: (type: 'screen') => Promise<WakeLockSentinelLike>;
  };
}

export function isWakeLockSupported(): boolean {
  if (typeof navigator === 'undefined') {
    return false;
  }
  const nav = navigator as unknown as NavigatorWithWakeLock;
  return typeof nav.wakeLock?.request === 'function';
}

export function createWakeLockController() {
  let sentinel: WakeLockSentinelLike | null = null;
  let activeRequest = false;

  async function acquire(): Promise<boolean> {
    if (!isWakeLockSupported()) {
      return false;
    }
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
      return false;
    }
    if (sentinel && !sentinel.released) {
      return true;
    }
    if (activeRequest) {
      return false;
    }

    activeRequest = true;
    try {
      const nav = navigator as unknown as NavigatorWithWakeLock;
      if (!nav.wakeLock) {
        return false;
      }
      const next = await nav.wakeLock.request('screen');
      sentinel = next;
      next.addEventListener('release', () => {
        if (sentinel === next) {
          sentinel = null;
        }
      });
      return true;
    } catch {
      return false;
    } finally {
      activeRequest = false;
    }
  }

  async function release(): Promise<void> {
    const current = sentinel;
    sentinel = null;
    if (!current || current.released) {
      return;
    }
    try {
      await current.release();
    } catch {
      // Ignore release errors when the browser has already revoked the lock.
    }
  }

  return { acquire, release };
}
