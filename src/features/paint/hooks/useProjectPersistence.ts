import { useCallback, useEffect, useRef, useState } from 'react';
import type { SceneSnapshot } from '../logic/paintTypes';
import { parsePaintProject, serializePaintProject } from '../logic/projectSerializer';

const DB_NAME = 'junior_decrypter_paint_db';
const STORE_NAME = 'autosave';
const AUTOSAVE_KEY = 'current_project';

function openPaintDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open autosave DB'));
  });
}

async function writeAutosaveJson(json: string): Promise<void> {
  const db = await openPaintDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(json, AUTOSAVE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Autosave write failed'));
    });
  } finally {
    db.close();
  }
}

async function readAutosaveJson(): Promise<string | null> {
  const db = await openPaintDb();
  try {
    return await new Promise<string | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(AUTOSAVE_KEY);
      req.onsuccess = () => resolve(typeof req.result === 'string' ? req.result : null);
      req.onerror = () => reject(req.error ?? new Error('Autosave read failed'));
    });
  } finally {
    db.close();
  }
}

export type AutosaveStatus = 'idle' | 'saving' | 'saved' | 'unavailable';

interface UseProjectPersistenceParams {
  scene: SceneSnapshot;
  canRestoreOnMount: boolean;
  onRestoreScene: (scene: SceneSnapshot) => void;
  onError: (message: string) => void;
}

export function useProjectPersistence({
  scene,
  canRestoreOnMount,
  onRestoreScene,
  onError,
}: UseProjectPersistenceParams) {
  const [autosaveStatus, setAutosaveStatus] = useState<AutosaveStatus>('idle');
  const hasAttemptedRestoreRef = useRef(false);
  const saveTimerRef = useRef<number | null>(null);

  // Restore last autosaved project once when workspace opens empty
  useEffect(() => {
    if (hasAttemptedRestoreRef.current || !canRestoreOnMount) return;
    hasAttemptedRestoreRef.current = true;
    let cancelled = false;

    readAutosaveJson()
      .then((raw) => {
        if (cancelled || !raw) return;
        const parsed = parsePaintProject(raw);
        if (parsed.ok && parsed.project.scene.rootIds.length > 0) {
          onRestoreScene(parsed.project.scene);
          setAutosaveStatus('saved');
        }
      })
      .catch(() => {
        if (!cancelled) setAutosaveStatus('unavailable');
      });

    return () => {
      cancelled = true;
    };
  }, [canRestoreOnMount, onRestoreScene]);

  // Debounced autosave to IndexedDB
  useEffect(() => {
    if (typeof indexedDB === 'undefined') return;
    if (scene.rootIds.length === 0 && scene.animations.length === 0) return;

    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }

    saveTimerRef.current = window.setTimeout(() => {
      setAutosaveStatus('saving');
      const json = serializePaintProject(scene);
      writeAutosaveJson(json)
        .then(() => setAutosaveStatus('saved'))
        .catch(() => setAutosaveStatus('unavailable'));
    }, 650);

    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, [scene]);

  const downloadProjectFile = useCallback(() => {
    const json = serializePaintProject(scene);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'paint-animation-project.paintanim.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [scene]);

  const importProjectFile = useCallback(
    async (file: File): Promise<boolean> => {
      try {
        const text = await file.text();
        const parsed = parsePaintProject(text);
        if (!parsed.ok) {
          onError(parsed.error);
          return false;
        }
        onRestoreScene(parsed.project.scene);
        return true;
      } catch {
        onError('Could not read the selected project file.');
        return false;
      }
    },
    [onError, onRestoreScene],
  );

  const clearAutosavedProject = useCallback(async () => {
    try {
      const empty = serializePaintProject({
        objectsById: {},
        rootIds: [],
        animations: [],
      });
      await writeAutosaveJson(empty);
      setAutosaveStatus('saved');
    } catch {
      // Ignore if IndexedDB unavailable
    }
  }, []);

  return {
    autosaveStatus,
    downloadProjectFile,
    importProjectFile,
    clearAutosavedProject,
  };
}
