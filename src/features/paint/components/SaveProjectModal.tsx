import { useRef } from 'react';
import type { AutosaveStatus } from '../hooks/useProjectPersistence';
import styles from './Stage5Modals.module.css';

interface SaveProjectModalProps {
  autosaveStatus: AutosaveStatus;
  onDownloadProject: () => void;
  onOpenProjectFile: (file: File) => Promise<boolean>;
  onClearCanvas: () => void;
  onClose: () => void;
}

export function SaveProjectModal({
  autosaveStatus,
  onDownloadProject,
  onOpenProjectFile,
  onClearCanvas,
  onClose,
}: SaveProjectModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const autosaveLabel =
    autosaveStatus === 'saving'
      ? 'Saving automatically…'
      : autosaveStatus === 'saved'
        ? '✓ Autosaved on this device'
        : autosaveStatus === 'unavailable'
          ? 'Autosave unavailable in private mode — save a file below!'
          : 'Autosave ready';

  return (
    <div
      className={styles.modalBackdrop}
      role="dialog"
      aria-modal="true"
      aria-label="Save and Open Project"
    >
      <div className={`squircle-card ${styles.modalCard}`}>
        <div className={styles.modalHeader}>
          <h2 className={styles.modalTitle}>Save &amp; Open Project</h2>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Close save modal"
          >
            ✕
          </button>
        </div>

        <div className={styles.statusChip}>{autosaveLabel}</div>

        <button
          type="button"
          className={styles.primaryBtn}
          onClick={() => {
            onDownloadProject();
          }}
        >
          💾 Download Project File (.paintanim.json)
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".paintanim.json,.json,application/json"
          style={{ display: 'none' }}
          aria-label="Choose saved project file"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              void onOpenProjectFile(file).then((ok) => {
                if (ok) onClose();
              });
            }
            e.target.value = '';
          }}
        />

        <button
          type="button"
          className={styles.secondaryBtn}
          onClick={() => fileInputRef.current?.click()}
        >
          📂 Open Saved Project (.paintanim.json)
        </button>

        <button
          type="button"
          className={styles.dangerOutlineBtn}
          onClick={() => {
            onClearCanvas();
            onClose();
          }}
        >
          🗑 Start Blank Canvas
        </button>

        <p className={styles.helperNote}>
          Project files keep all strokes, shapes, groups, imported pictures, and
          animations ready to reopen anytime!
        </p>
      </div>
    </div>
  );
}
