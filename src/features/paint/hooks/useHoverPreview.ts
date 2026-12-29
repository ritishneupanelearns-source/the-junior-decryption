import { useCallback, useEffect, useRef, useState } from 'react';
import type { ToolPanelItemId } from '../logic/toolRegistry';

export interface HoveredToolState {
  id: ToolPanelItemId;
  anchorTop: number;
  anchorLeft: number;
}

const TOUCH_LONG_PRESS_MS = 480;
const HOVER_CLOSE_DELAY_MS = 180;

/**
 * Unifies desktop mouse hover/focus and touch long-press (480 ms), with a brief
 * close grace delay so interactive tool option popovers remain clickable.
 */
export function useHoverPreview() {
  const [hoveredTool, setHoveredTool] = useState<HoveredToolState | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const cancelHide = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const showForElement = useCallback(
    (id: ToolPanelItemId, el: HTMLElement) => {
      cancelHide();
      const rect = el.getBoundingClientRect();
      setHoveredTool({
        id,
        anchorTop: rect.top,
        anchorLeft: rect.right + 8,
      });
    },
    [cancelHide],
  );

  const scheduleHide = useCallback(() => {
    cancelHide();
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      setHoveredTool(null);
    }, HOVER_CLOSE_DELAY_MS);
  }, [cancelHide]);

  const hidePreview = useCallback(() => {
    clearTimers();
    setHoveredTool(null);
  }, [clearTimers]);

  const getItemProps = useCallback(
    (id: ToolPanelItemId) => ({
      onMouseEnter: (e: React.MouseEvent<HTMLElement>) => {
        showForElement(id, e.currentTarget);
      },
      onMouseLeave: () => {
        scheduleHide();
      },
      onFocus: (e: React.FocusEvent<HTMLElement>) => {
        showForElement(id, e.currentTarget);
      },
      onBlur: () => {
        scheduleHide();
      },
      onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
        if (e.pointerType !== 'touch') return;
        clearTimers();
        const target = e.currentTarget;
        longPressTimerRef.current = window.setTimeout(() => {
          showForElement(id, target);
        }, TOUCH_LONG_PRESS_MS);
      },
      onPointerUp: () => {
        if (longPressTimerRef.current !== null) {
          window.clearTimeout(longPressTimerRef.current);
          longPressTimerRef.current = null;
        }
      },
      onPointerCancel: () => {
        if (longPressTimerRef.current !== null) {
          window.clearTimeout(longPressTimerRef.current);
          longPressTimerRef.current = null;
        }
      },
    }),
    [clearTimers, scheduleHide, showForElement],
  );

  return {
    hoveredTool,
    cancelHide,
    scheduleHide,
    hidePreview,
    getItemProps,
  };
}
