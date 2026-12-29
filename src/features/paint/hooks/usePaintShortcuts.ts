import { useEffect, useState } from 'react';
import type { ToolId } from '../logic/paintTypes';

interface UsePaintShortcutsParams {
  enabled: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onDuplicate: () => void;
  onGroup: () => void;
  onUngroup: () => void;
  onDelete: () => void;
  onEscape: () => void;
  onSelectTool: (tool: ToolId) => void;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  return (
    tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable
  );
}

export function usePaintShortcuts({
  enabled,
  onUndo,
  onRedo,
  onDuplicate,
  onGroup,
  onUngroup,
  onDelete,
  onEscape,
  onSelectTool,
}: UsePaintShortcutsParams) {
  const [rawSpacePanActive, setRawSpacePanActive] = useState(false);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    function onKeyDown(event: KeyboardEvent) {
      if (isEditableTarget(event.target)) return;

      const mod = event.ctrlKey || event.metaKey;
      const key = event.key.toLowerCase();

      if (event.code === 'Space') {
        event.preventDefault();
        setRawSpacePanActive(true);
        return;
      }

      if (mod && key === 'z') {
        event.preventDefault();
        if (event.shiftKey) onRedo();
        else onUndo();
        return;
      }

      if (mod && key === 'y') {
        event.preventDefault();
        onRedo();
        return;
      }

      if (mod && key === 'd') {
        event.preventDefault();
        onDuplicate();
        return;
      }

      if (mod && key === 'g') {
        event.preventDefault();
        if (event.shiftKey) onUngroup();
        else onGroup();
        return;
      }

      if (event.key === 'Delete' || event.key === 'Backspace') {
        event.preventDefault();
        onDelete();
        return;
      }

      if (event.key === 'Escape') {
        event.preventDefault();
        onEscape();
        return;
      }

      if (!mod && !event.altKey) {
        if (key === 'v') onSelectTool('select');
        else if (key === 'h') onSelectTool('hand');
        else if (key === 'b') onSelectTool('brush');
        else if (key === 'p') onSelectTool('pen');
        else if (key === 'e') onSelectTool('eraser');
        else if (key === 'f') onSelectTool('fill');
        else if (key === 'i') onSelectTool('eyedropper');
        else if (key === 'l') onSelectTool('lasso');
        else if (key === 't') onSelectTool('text');
      }
    }

    function onKeyUp(event: KeyboardEvent) {
      if (event.code === 'Space') {
        setRawSpacePanActive(false);
      }
    }

    function onWindowBlur() {
      setRawSpacePanActive(false);
    }

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
    };
  }, [
    enabled,
    onDelete,
    onDuplicate,
    onEscape,
    onGroup,
    onRedo,
    onSelectTool,
    onUndo,
    onUngroup,
  ]);

  return { spacePanActive: enabled && rawSpacePanActive };
}
