import { useState } from 'react';
import type { Point, ViewportState } from '../logic/paintTypes';
import { worldToScreen } from '../logic/viewport';
import styles from './VectorCanvas.module.css';

interface TextEditOverlayProps {
  worldPoint: Point;
  initialText: string;
  existingId: string | null;
  viewport: ViewportState;
  strokeColor: string;
  onCommit: (text: string, worldPoint: Point, existingId: string | null) => void;
  onCancel: () => void;
}

export function TextEditOverlay({
  worldPoint,
  initialText,
  existingId,
  viewport,
  strokeColor,
  onCommit,
  onCancel,
}: TextEditOverlayProps) {
  const [draftText, setDraftText] = useState(initialText);
  const screenPt = worldToScreen(worldPoint, viewport);

  return (
    <div
      className={styles.textEditorBox}
      style={{
        left: `${Math.max(12, screenPt.x - 110)}px`,
        top: `${Math.max(12, screenPt.y - 36)}px`,
      }}
      role="dialog"
      aria-label="Edit canvas text"
    >
      <textarea
        autoFocus
        rows={2}
        value={draftText}
        placeholder="Type your text…"
        style={{ color: strokeColor }}
        className={styles.textInput}
        onChange={(e) => setDraftText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            onCommit(draftText, worldPoint, existingId);
          } else if (e.key === 'Escape') {
            e.preventDefault();
            onCancel();
          }
        }}
      />
      <div className={styles.textEditorActions}>
        <button
          type="button"
          className={styles.textSaveBtn}
          onClick={() => onCommit(draftText, worldPoint, existingId)}
        >
          Place Text
        </button>
        <button type="button" className={styles.textCancelBtn} onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}
