import { useCallback, useEffect, useRef, useState } from 'react';
import type { ControlBarOrientation, ControlBarPosition } from '../logic/paintTypes';

const EDGE_MARGIN = 12;
const VERTICAL_SNAP_THRESHOLD = 52;

interface DragOrigin {
  pointerId: number;
  startClientX: number;
  startClientY: number;
  startX: number;
  startY: number;
}

export function clampControlBarCoords(
  rawX: number,
  rawY: number,
  barWidth: number,
  barHeight: number,
  containerWidth: number,
  containerHeight: number,
): { x: number; y: number; orientation: ControlBarOrientation } {
  const maxX = Math.max(EDGE_MARGIN, containerWidth - barWidth - EDGE_MARGIN);
  const maxY = Math.max(EDGE_MARGIN, containerHeight - barHeight - EDGE_MARGIN);
  const x = Math.min(maxX, Math.max(EDGE_MARGIN, rawX));
  const y = Math.min(maxY, Math.max(EDGE_MARGIN, rawY));

  const nearLeft = x <= VERTICAL_SNAP_THRESHOLD;
  const nearRight = containerWidth - (x + barWidth) <= VERTICAL_SNAP_THRESHOLD;
  const orientation: ControlBarOrientation =
    nearLeft || nearRight ? 'vertical' : 'horizontal';

  return { x, y, orientation };
}

interface UseControlBarDragParams {
  containerRef: React.RefObject<HTMLElement | null>;
  position: ControlBarPosition;
  onChangePosition: (pos: ControlBarPosition) => void;
  onResetPosition: () => void;
}

export function useControlBarDrag({
  containerRef,
  position,
  onChangePosition,
  onResetPosition,
}: UseControlBarDragParams) {
  const barRef = useRef<HTMLDivElement | null>(null);
  const dragOriginRef = useRef<DragOrigin | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const computeCenteredBottom = useCallback((): ControlBarPosition => {
    const container = containerRef.current;
    const bar = barRef.current;
    if (!container || !bar) {
      return position;
    }
    const cRect = container.getBoundingClientRect();
    const bRect = bar.getBoundingClientRect();
    const leftPanel = container.querySelector('[aria-label="Tools panel"]');
    const rightPanel = container.querySelector('[aria-label="Right studio panel"]');
    const leftW =
      leftPanel && window.getComputedStyle(leftPanel).position !== 'fixed'
        ? leftPanel.getBoundingClientRect().width
        : 0;
    const rightW =
      rightPanel && window.getComputedStyle(rightPanel).position !== 'fixed'
        ? rightPanel.getBoundingClientRect().width
        : 0;
    const freeSpan = cRect.width - leftW - rightW;
    const idealX =
      freeSpan >= bRect.width
        ? leftW + (freeSpan - bRect.width) / 2
        : (cRect.width - bRect.width) / 2;
    const maxX = Math.max(EDGE_MARGIN, cRect.width - bRect.width - EDGE_MARGIN);
    const x = Math.min(maxX, Math.max(EDGE_MARGIN, idealX));
    const y = Math.max(EDGE_MARGIN, cRect.height - bRect.height - 16);
    return {
      x,
      y,
      orientation: 'horizontal',
      hasCustomPosition: false,
    };
  }, [containerRef, position]);

  // Clamp or re-center cleanly whenever container/bar dimensions change.
  useEffect(() => {
    const container = containerRef.current;
    const bar = barRef.current;
    if (!container || !bar) return;

    const syncBounds = () => {
      const cRect = container.getBoundingClientRect();
      const bRect = bar.getBoundingClientRect();
      if (cRect.width === 0 || cRect.height === 0) return;

      if (!position.hasCustomPosition) {
        const next = computeCenteredBottom();
        if (
          Math.abs(next.x - position.x) > 1 ||
          Math.abs(next.y - position.y) > 1 ||
          next.orientation !== position.orientation
        ) {
          onChangePosition(next);
        }
        return;
      }

      const clamped = clampControlBarCoords(
        position.x,
        position.y,
        bRect.width,
        bRect.height,
        cRect.width,
        cRect.height,
      );
      if (
        Math.abs(clamped.x - position.x) > 1 ||
        Math.abs(clamped.y - position.y) > 1 ||
        clamped.orientation !== position.orientation
      ) {
        onChangePosition({
          ...clamped,
          hasCustomPosition: true,
        });
      }
    };

    syncBounds();
    const observer = new ResizeObserver(syncBounds);
    observer.observe(container);
    observer.observe(bar);
    const leftPanel = container.querySelector('[aria-label="Tools panel"]');
    const rightPanel = container.querySelector('[aria-label="Right studio panel"]');
    if (leftPanel) observer.observe(leftPanel);
    if (rightPanel) observer.observe(rightPanel);
    window.addEventListener('resize', syncBounds);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', syncBounds);
    };
  }, [computeCenteredBottom, containerRef, onChangePosition, position]);

  const handleGripPointerDown = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      if (event.button !== 0 && event.pointerType === 'mouse') return;
      event.stopPropagation();
      event.currentTarget.setPointerCapture(event.pointerId);
      dragOriginRef.current = {
        pointerId: event.pointerId,
        startClientX: event.clientX,
        startClientY: event.clientY,
        startX: position.x,
        startY: position.y,
      };
      setIsDragging(true);
    },
    [position.x, position.y],
  );

  const handleGripPointerMove = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      const drag = dragOriginRef.current;
      const container = containerRef.current;
      const bar = barRef.current;
      if (!drag || drag.pointerId !== event.pointerId || !container || !bar) return;

      const cRect = container.getBoundingClientRect();
      const bRect = bar.getBoundingClientRect();
      const dx = event.clientX - drag.startClientX;
      const dy = event.clientY - drag.startClientY;

      const clamped = clampControlBarCoords(
        drag.startX + dx,
        drag.startY + dy,
        bRect.width,
        bRect.height,
        cRect.width,
        cRect.height,
      );

      onChangePosition({
        ...clamped,
        hasCustomPosition: true,
      });
    },
    [containerRef, onChangePosition],
  );

  const handleGripPointerUp = useCallback((event: React.PointerEvent<HTMLElement>) => {
    if (dragOriginRef.current?.pointerId !== event.pointerId) return;
    dragOriginRef.current = null;
    setIsDragging(false);
  }, []);

  const handleResetPosition = useCallback(() => {
    onResetPosition();
    const centered = computeCenteredBottom();
    onChangePosition({ ...centered, hasCustomPosition: false });
  }, [computeCenteredBottom, onChangePosition, onResetPosition]);

  return {
    barRef,
    isDragging,
    handleGripPointerDown,
    handleGripPointerMove,
    handleGripPointerUp,
    handleResetPosition,
  };
}
