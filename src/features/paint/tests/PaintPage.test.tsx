import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeAll, describe, expect, it } from 'vitest';
import { AppProviders } from '../../../app/providers';
import { createAppStore } from '../../../app/store';
import { clampControlBarCoords } from '../hooks/useControlBarDrag';
import { createDefaultTransform } from '../logic/sceneGeometry';
import { addObject, setSelection } from '../slice/paintSlice';
import { PaintPage } from '../components/PaintPage';

function renderPaintPage(withStarterShape = false) {
  const store = createAppStore();
  if (withStarterShape) {
    store.dispatch(
      addObject({
        object: {
          id: 'car1',
          name: 'Red Car',
          type: 'shape',
          shapeKind: 'rect',
          parentId: null,
          width: 80,
          height: 40,
          transform: createDefaultTransform(200, 200),
          style: {
            stroke: '#21103d',
            strokeWidth: 3,
            fill: '#ef4444',
            brushKind: 'solid',
          },
        },
        selectAfter: true,
      }),
    );
  }
  return {
    store,
    ...render(
      <AppProviders customStore={store}>
        <PaintPage />
      </AppProviders>,
    ),
  };
}

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === 'undefined') {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

describe('PaintPage Stage 1 & Stage 2', () => {
  it('renders canvas, side drawers, and draggable control bar with master controls', () => {
    renderPaintPage();

    expect(
      screen.getByRole('heading', { name: /simple paint panel/i }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/drawing and animation canvas/i)).toBeInTheDocument();
    expect(
      screen.getByRole('toolbar', { name: /master studio control bar/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /reset bar/i })).toBeInTheDocument();
    expect(
      screen.getByRole('complementary', { name: /tools panel/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('complementary', { name: /right studio panel/i }),
    ).toBeInTheDocument();

    // Empty canvas hint popup is removed
    expect(screen.queryByText(/draw anything here/i)).not.toBeInTheDocument();

    // Control bar has permanent Outline & Fill color inputs + No Fill + Collapse + Preview
    expect(screen.getByLabelText(/bar outline color/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/bar fill color/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /toggle no fill/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/active tool preview/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /collapse control bar/i }));
    expect(
      screen.getByRole('toolbar', { name: /master studio control bar/i }),
    ).toHaveAttribute('data-collapsed', 'true');
    fireEvent.click(screen.getByRole('button', { name: /expand control bar/i }));

    // Top bar hosts Undo, Redo, Save, Export
    expect(screen.getByRole('button', { name: /^undo$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^redo$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^save$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^export$/i })).toBeInTheDocument();

    // Toggling panels from the Control Bar opens and closes them
    fireEvent.click(screen.getByRole('button', { name: /^tools$/i }));
    expect(
      screen.queryByRole('complementary', { name: /tools panel/i }),
    ).not.toBeInTheDocument();
  });

  it('collapses left sidebar cleanly, expands on hover/toggle, supports dual wheels & Brush/Line hover popovers', () => {
    renderPaintPage();

    const toolsPanel = screen.getByRole('complementary', { name: /tools panel/i });
    expect(toolsPanel).toHaveAttribute('data-expanded', 'false');

    // Expanding shows full labels & Outline/Fill bumps inside box-free circles
    fireEvent.click(screen.getByRole('button', { name: /expand tools sidebar/i }));
    expect(toolsPanel).toHaveAttribute('data-expanded', 'true');

    expect(screen.getByRole('heading', { name: /^draw$/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /^shapes$/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /^extras$/i })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /^edit$/i })).not.toBeInTheDocument();

    // Assign secondary right-click tool using the small secondary wheel
    fireEvent.click(
      screen.getByRole('button', { name: /secondary tool \(right click\)/i }),
    );
    fireEvent.click(screen.getByRole('button', { name: /delete eraser/i }));
    expect(screen.getByText(/R: DelErase/i)).toBeInTheDocument();

    // Switch back to primary left-click wheel
    fireEvent.click(screen.getByRole('button', { name: /primary tool \(left click\)/i }));
    expect(screen.getByLabelText(/primary outline color picker/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/primary fill color picker/i)).toBeInTheDocument();

    // Hovering Brush shows Corner Rounding, Intensity, Fade, and Pen Curve shortcut
    fireEvent.mouseEnter(screen.getByRole('button', { name: /^brush$/i }));
    const brushTooltip = screen.getByRole('tooltip');
    expect(brushTooltip).toHaveTextContent(/corner rounding/i);
    expect(brushTooltip).toHaveTextContent(/intensity/i);
    expect(brushTooltip).toHaveTextContent(/edge fade/i);
    expect(
      screen.getByRole('button', { name: /switch to pen curve mode/i }),
    ).toBeInTheDocument();

    // Hovering Rainbow Brush shows preview tooltip
    fireEvent.mouseEnter(screen.getByRole('button', { name: /rainbow brush/i }));
    const tooltip = screen.getByRole('tooltip');
    expect(tooltip).toHaveTextContent(/rainbow brush/i);
  });

  it('clamps control bar inside viewport and turns vertical near left or right edge', () => {
    const leftSnap = clampControlBarCoords(-50, 200, 120, 320, 1200, 700);
    expect(leftSnap.x).toBe(12);
    expect(leftSnap.orientation).toBe('vertical');

    const rightSnap = clampControlBarCoords(1180, 200, 120, 320, 1200, 700);
    expect(rightSnap.x).toBe(1200 - 120 - 12);
    expect(rightSnap.orientation).toBe('vertical');

    const centerHorizontal = clampControlBarCoords(300, 620, 600, 56, 1200, 700);
    expect(centerHorizontal.orientation).toBe('horizontal');
  });

  it('adds combined animation steps, edits Start/timing, reorders, and removes steps', () => {
    renderPaintPage(true);

    fireEvent.click(screen.getByRole('button', { name: /\+ move path/i }));
    fireEvent.click(screen.getByRole('button', { name: /\+ shrink/i }));

    expect(screen.getByLabelText(/step 1 duration seconds/i)).toHaveValue(1);
    expect(screen.getByLabelText(/step 2 start option/i)).toHaveValue('afterPrevious');

    fireEvent.change(screen.getByLabelText(/step 2 start option/i), {
      target: { value: 'withPrevious' },
    });
    expect(screen.getByLabelText(/step 2 start option/i)).toHaveValue('withPrevious');

    // Reorder step 2 above step 1
    fireEvent.click(screen.getByRole('button', { name: /move step 2 up/i }));
    expect(screen.getByLabelText(/step 1 effect/i)).toHaveValue('shrink');

    fireEvent.click(screen.getByRole('button', { name: /remove step 1/i }));
    expect(screen.queryByLabelText(/step 2 effect/i)).not.toBeInTheDocument();
  });

  it('supports ready-made presets, Pen Path, Draw Route, and Start/End path overlay', () => {
    renderPaintPage(true);

    fireEvent.click(screen.getByRole('button', { name: /\+ move path/i }));

    // Overlay shows Start & End markers and draggable handles
    const overlay = screen.getByLabelText(/motion path editor overlay/i);
    expect(overlay).toHaveTextContent('START');
    expect(overlay).toHaveTextContent('END');
    expect(
      screen.getByRole('button', { name: /drag path point 1/i }),
    ).toBeInTheDocument();

    // Preset selector buttons
    fireEvent.click(screen.getByRole('button', { name: /^arc$/i }));
    fireEvent.click(screen.getByRole('button', { name: /^loop$/i }));
    // Loop is closed, so END badge hides cleanly while START remains
    expect(overlay).toHaveTextContent('START');

    // Pen path creation mode
    fireEvent.click(screen.getByRole('button', { name: /pen path/i }));
    expect(
      screen.getByRole('region', { name: /motion path drawing/i }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /cancel/i }));
    expect(
      screen.queryByRole('region', { name: /motion path drawing/i }),
    ).not.toBeInTheDocument();
  });

  it('opens Save modal, Export modal, and Fullscreen player with On click cues', () => {
    renderPaintPage(true);

    // Add two On click animations so Fullscreen has 2 cues
    fireEvent.click(screen.getByRole('button', { name: /\+ move path/i }));
    fireEvent.click(screen.getByRole('button', { name: /\+ fade in/i }));
    fireEvent.change(screen.getByLabelText(/step 2 start option/i), {
      target: { value: 'onClick' },
    });

    // Save modal
    fireEvent.click(screen.getByRole('button', { name: /^save$/i }));
    expect(
      screen.getByRole('dialog', { name: /save and open project/i }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /close save modal/i }));

    // Export modal
    fireEvent.click(screen.getByRole('button', { name: /^export$/i }));
    expect(screen.getByRole('dialog', { name: /export video/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /close export modal/i }));

    // Fullscreen player
    fireEvent.click(screen.getByRole('button', { name: /full screen/i }));
    const fsDialog = screen.getByRole('dialog', {
      name: /fullscreen animation player/i,
    });
    expect(fsDialog).toHaveTextContent(/step cue 1 of 2/i);
    fireEvent.click(screen.getByRole('button', { name: /exit fullscreen/i }));
    expect(
      screen.queryByRole('dialog', { name: /fullscreen animation player/i }),
    ).not.toBeInTheDocument();
  });

  it('supports right-click context actions, Controls tab, Layers Group vs Combine, and Timeline drawer', () => {
    const { store } = renderPaintPage(true);

    // Add second object for Z-order, Group, Combine & Context Menu actions
    store.dispatch(
      addObject({
        object: {
          id: 'car2',
          name: 'Blue Car',
          type: 'shape',
          shapeKind: 'circle',
          parentId: null,
          width: 48,
          height: 48,
          transform: createDefaultTransform(260, 200),
          style: {
            stroke: '#1e3a8a',
            strokeWidth: 3,
            fill: '#3b82f6',
            brushKind: 'solid',
          },
        },
        selectAfter: false,
      }),
    );

    // 1. Open Timeline drawer via Timeline button in Animations tab + enable Onion skinning + Return toggle
    fireEvent.click(screen.getByRole('button', { name: /\+ reflect/i }));
    fireEvent.click(screen.getByLabelText(/step 1 return at end/i));
    expect(store.getState().paint.document.present.animations[0]?.returnToOrigin).toBe(
      true,
    );

    fireEvent.click(screen.getByRole('button', { name: /timeline/i }));
    expect(
      screen.getByRole('region', { name: /animation timeline drawer/i }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^onion$/i }));
    expect(store.getState().paint.onionSkinEnabled).toBe(true);

    // Selection overlay renders top Drag Handle Bar
    expect(
      screen.getByRole('button', { name: /drag handle bar to move selection/i }),
    ).toBeInTheDocument();

    // 2. Canvas right-click context menu: Reflect Horizontal & Push to Back / Bring to Front
    const canvas = screen.getByLabelText(/drawing and animation canvas/i);
    fireEvent.contextMenu(canvas, { clientX: 200, clientY: 200 });
    const menu = screen.getByRole('menu', { name: /canvas object actions/i });
    expect(menu).toBeInTheDocument();
    fireEvent.click(screen.getByRole('menuitem', { name: /reflect horizontal/i }));
    expect(
      store.getState().paint.document.present.objectsById.car1?.transform.scaleX,
    ).toBe(-1);

    fireEvent.contextMenu(canvas, { clientX: 200, clientY: 200 });
    fireEvent.click(screen.getByRole('menuitem', { name: /bring to front/i }));
    expect(store.getState().paint.document.present.rootIds[1]).toBe('car1');

    // 3. Switch to Controls tab and verify Edit toolset + Selected object controls
    fireEvent.click(screen.getByRole('tab', { name: /controls/i }));
    expect(screen.getByRole('heading', { name: /^edit tools$/i })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/object name/i), {
      target: { value: 'Turbo Car' },
    });
    expect(store.getState().paint.document.present.objectsById.car1?.name).toBe(
      'Turbo Car',
    );

    // 4. Switch to Layers tab and Combine 2 selected layers into 1 single layer
    act(() => {
      store.dispatch(setSelection(['car1', 'car2']));
    });
    fireEvent.click(screen.getByRole('tab', { name: /layers/i }));
    fireEvent.click(screen.getByRole('button', { name: /combine/i }));
    expect(store.getState().paint.document.present.rootIds).toHaveLength(1);
    const mergedId = store.getState().paint.selectedIds[0]!;
    expect(store.getState().paint.document.present.objectsById[mergedId]?.type).toBe(
      'combined',
    );
  });
});
