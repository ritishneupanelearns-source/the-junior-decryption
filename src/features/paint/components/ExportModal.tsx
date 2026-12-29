import { useState } from 'react';
import type { VideoExportState } from '../hooks/useVideoExporter';
import type { VideoFormatOption } from '../render/videoEncoder';
import styles from './Stage5Modals.module.css';

interface ExportModalProps {
  formats: readonly VideoFormatOption[];
  exportState: VideoExportState;
  hasObjects: boolean;
  onStartExport: (format: VideoFormatOption, onClickPauseMs: number) => void;
  onCancelOrClose: () => void;
}

export function ExportModal({
  formats,
  exportState,
  hasObjects,
  onStartExport,
  onCancelOrClose,
}: ExportModalProps) {
  const [selectedFormatId, setSelectedFormatId] = useState<'webm' | 'mp4'>(
    formats[0]?.id ?? 'webm',
  );
  const [onClickPauseMs, setOnClickPauseMs] = useState<number>(1000);

  const selectedFormat = formats.find((f) => f.id === selectedFormatId) ??
    formats[0] ?? {
      id: 'webm',
      label: 'WebM Video (.webm)',
      mimeType: 'video/webm',
      extension: 'webm',
    };

  const isRecording = exportState.status === 'recording';

  return (
    <div
      className={styles.modalBackdrop}
      role="dialog"
      aria-modal="true"
      aria-label="Export Video"
    >
      <div className={`squircle-card ${styles.modalCard}`}>
        <div className={styles.modalHeader}>
          <h2 className={styles.modalTitle}>Download Video</h2>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onCancelOrClose}
            aria-label="Close export modal"
          >
            ✕
          </button>
        </div>

        <label className={styles.fieldRow}>
          <span className={styles.fieldLabel}>Video Format</span>
          <select
            value={selectedFormat.id}
            disabled={isRecording}
            className={styles.selectField}
            onChange={(e) => setSelectedFormatId(e.target.value as 'webm' | 'mp4')}
          >
            {(formats.length > 0 ? formats : [selectedFormat]).map((fmt) => (
              <option key={fmt.id} value={fmt.id}>
                {fmt.label}
              </option>
            ))}
          </select>
        </label>

        <label className={styles.fieldRow}>
          <span className={styles.fieldLabel}>
            Pause before &ldquo;On click&rdquo; steps
          </span>
          <select
            value={onClickPauseMs}
            disabled={isRecording}
            className={styles.selectField}
            onChange={(e) => setOnClickPauseMs(Number(e.target.value))}
          >
            <option value={500}>0.5 seconds</option>
            <option value={1000}>1.0 second (Default)</option>
            <option value={2000}>2.0 seconds</option>
          </select>
        </label>

        {isRecording ? (
          <>
            <div
              className={styles.progressTrack}
              role="progressbar"
              aria-valuenow={exportState.progress}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className={styles.progressFill}
                style={{ width: `${exportState.progress}%` }}
              />
            </div>
            <p className={styles.helperNote}>
              Recording video… {exportState.progress}% (keep this tab open)
            </p>
            <button
              type="button"
              className={styles.dangerOutlineBtn}
              onClick={onCancelOrClose}
            >
              Cancel Recording
            </button>
          </>
        ) : (
          <button
            type="button"
            disabled={!hasObjects}
            className={styles.primaryBtn}
            onClick={() => onStartExport(selectedFormat, onClickPauseMs)}
          >
            🎬 Export &amp; Download {selectedFormat.extension.toUpperCase()}
          </button>
        )}

        {exportState.status === 'done' && exportState.downloadUrl ? (
          <a
            href={exportState.downloadUrl}
            download={exportState.filename ?? 'simple-paint-animation.webm'}
            className={styles.downloadLinkBtn}
          >
            ✓ Download {exportState.filename ?? 'Video'} Again
          </a>
        ) : null}

        {exportState.status === 'error' && exportState.error ? (
          <div className={styles.errorBox} role="alert">
            {exportState.error}
          </div>
        ) : null}

        {!hasObjects ? (
          <p className={styles.helperNote}>
            Draw or place something on the canvas first before exporting!
          </p>
        ) : null}
      </div>
    </div>
  );
}
