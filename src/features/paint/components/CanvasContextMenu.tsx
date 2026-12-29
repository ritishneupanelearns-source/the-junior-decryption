import { useEffect, useRef } from 'react';
import styles from './CanvasContextMenu.module.css';

interface CanvasContextMenuProps {
  screenX: number;
  screenY: number;
  containerWidth: number;
  containerHeight: number;
  selectedCount: number;
  hasSelectedGroup: boolean;
  targetName: string | null;
  onBringToFront: () => void;
  onPushToBack: () => void;
  onReflectHorizontal: () => void;
  onReflectVertical: () => void;
  onOpenControls: () => void;
  onDuplicate: () => void;
  onGroup: () => void;
  onCombine: () => void;
  onUngroup: () => void;
  onDelete: () => void;
  onClose: () => void;
}

export function CanvasContextMenu({
  screenX,
  screenY,
  containerWidth,
  containerHeight,
  selectedCount,
  hasSelectedGroup,
  targetName,
  onBringToFront,
  onPushToBack,
  onReflectHorizontal,
  onReflectVertical,
  onOpenControls,
  onDuplicate,
  onGroup,
  onCombine,
  onUngroup,
  onDelete,
  onClose,
}: CanvasContextMenuProps) {
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }
    function handleWindowPointerDown(event: PointerEvent) {
      const target = event.target as Node | null;
      if (menuRef.current && target && !menuRef.current.contains(target)) {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('pointerdown', handleWindowPointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('pointerdown', handleWindowPointerDown);
    };
  }, [onClose]);

  const menuWidth = 224;
  const approxHeight = selectedCount >= 2 ? 450 : hasSelectedGroup ? 405 : 365;
  const bottomClearance = Math.min(76, Math.max(8, Math.round(containerHeight * 0.14)));
  const clampedX = Math.max(
    8,
    Math.min(Math.max(8, containerWidth - menuWidth - 8), screenX),
  );
  const clampedY = Math.max(
    8,
    Math.min(Math.max(8, containerHeight - approxHeight - bottomClearance), screenY),
  );

  const hasSelection = selectedCount > 0;

  return (
    <div
      ref={menuRef}
      className={styles.menu}
      style={{ left: `${clampedX}px`, top: `${clampedY}px` }}
      role="menu"
      aria-label="Canvas object actions"
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className={styles.menuHeader}>
        <span className={styles.menuTitle}>
          {hasSelection
            ? selectedCount > 1
              ? `${selectedCount} objects selected`
              : (targetName ?? 'Selected object')
            : 'Canvas Actions'}
        </span>
        <button
          type="button"
          className={styles.closeBtn}
          onClick={onClose}
          aria-label="Close context menu"
        >
          ✕
        </button>
      </div>

      <button
        type="button"
        role="menuitem"
        className={styles.menuItem}
        disabled={!hasSelection}
        onClick={() => {
          onBringToFront();
          onClose();
        }}
      >
        <span aria-hidden="true">⬆</span>
        <span>Bring to Front</span>
      </button>

      <button
        type="button"
        role="menuitem"
        className={styles.menuItem}
        disabled={!hasSelection}
        onClick={() => {
          onPushToBack();
          onClose();
        }}
      >
        <span aria-hidden="true">⬇</span>
        <span>Push to Back</span>
      </button>

      <button
        type="button"
        role="menuitem"
        className={styles.menuItem}
        disabled={!hasSelection}
        onClick={() => {
          onReflectHorizontal();
          onClose();
        }}
      >
        <span aria-hidden="true">↔</span>
        <span>Reflect Horizontal</span>
      </button>

      <button
        type="button"
        role="menuitem"
        className={styles.menuItem}
        disabled={!hasSelection}
        onClick={() => {
          onReflectVertical();
          onClose();
        }}
      >
        <span aria-hidden="true">↕</span>
        <span>Reflect Vertical</span>
      </button>

      <div className={styles.divider} role="separator" />

      <button
        type="button"
        role="menuitem"
        className={styles.menuItem}
        disabled={!hasSelection}
        onClick={() => {
          onOpenControls();
          onClose();
        }}
      >
        <span aria-hidden="true">⚙</span>
        <span>Open Controls</span>
      </button>

      <button
        type="button"
        role="menuitem"
        className={styles.menuItem}
        disabled={!hasSelection}
        onClick={() => {
          onDuplicate();
          onClose();
        }}
      >
        <span aria-hidden="true">⧉</span>
        <span>Duplicate</span>
      </button>

      {selectedCount >= 2 ? (
        <>
          <button
            type="button"
            role="menuitem"
            className={styles.menuItem}
            onClick={() => {
              onGroup();
              onClose();
            }}
          >
            <span aria-hidden="true">⊞</span>
            <span>Group Layers</span>
          </button>
          <button
            type="button"
            role="menuitem"
            className={styles.menuItem}
            onClick={() => {
              onCombine();
              onClose();
            }}
          >
            <span aria-hidden="true">◈</span>
            <span>Combine Into One Layer</span>
          </button>
        </>
      ) : null}

      {hasSelectedGroup ? (
        <button
          type="button"
          role="menuitem"
          className={styles.menuItem}
          onClick={() => {
            onUngroup();
            onClose();
          }}
        >
          <span aria-hidden="true">⊟</span>
          <span>Ungroup</span>
        </button>
      ) : null}

      <button
        type="button"
        role="menuitem"
        className={`${styles.menuItem} ${styles.dangerItem}`}
        disabled={!hasSelection}
        onClick={() => {
          onDelete();
          onClose();
        }}
      >
        <span aria-hidden="true">🗑</span>
        <span>Delete</span>
      </button>
    </div>
  );
}
