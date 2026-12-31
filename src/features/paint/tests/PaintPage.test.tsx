import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AppProviders } from '../../../app/providers';
import {
  BRAINY_CANVAS_HEIGHT,
  BRAINY_CANVAS_WIDTH,
  BRAINY_PAINT_COLORS,
  BRAINY_TOOLS,
  clampBrushSize,
  clampToBrainyPaper,
} from '../logic/brainyPaintLogic';
import { PaintPage } from '../components/PaintPage';

function renderPaintPage() {
  return render(
    <AppProviders>
      <PaintPage />
    </AppProviders>,
  );
}

describe('Brainy Paint creative studio', () => {
  it('clamps drawing points inside paper bounds and clamps variable brush sizes', () => {
    expect(clampToBrainyPaper(-50, 900)).toEqual({ x: 0, y: BRAINY_CANVAS_HEIGHT });
    expect(clampToBrainyPaper(1400, -10)).toEqual({ x: BRAINY_CANVAS_WIDTH, y: 0 });
    expect(clampBrushSize(0)).toBe(2);
    expect(clampBrushSize(200)).toBe(64);
  });

  it('renders all 19 tools including Pen and Soft Box, 16 colors, +/- brush controls, and no footer Your word box', () => {
    renderPaintPage();

    expect(screen.getByRole('heading', { name: 'Brainy Paint' })).toBeInTheDocument();

    for (const t of BRAINY_TOOLS) {
      expect(screen.getByRole('button', { name: t.label })).toBeInTheDocument();
    }
    expect(BRAINY_TOOLS).toHaveLength(19);
    expect(screen.getByRole('button', { name: 'Pen' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Soft Box' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Round' })).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Your word')).not.toBeInTheDocument();

    const colorBtns = screen
      .getByRole('group', { name: 'Colors' })
      .querySelectorAll('button');
    expect(colorBtns).toHaveLength(BRAINY_PAINT_COLORS.length);
    expect(BRAINY_PAINT_COLORS).toHaveLength(16);

    // Variable brush size +/- controls
    expect(screen.getByLabelText('Brush size 16')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Bigger brush' }));
    expect(screen.getByLabelText('Brush size 20')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Smaller brush' }));
    expect(screen.getByLabelText('Brush size 16')).toBeInTheDocument();
  });

  it('opens menus, toggles filled shapes, updates tool help text, and confirms Start over', () => {
    renderPaintPage();

    fireEvent.click(screen.getByRole('button', { name: 'Pen' }));
    expect(screen.getByText(/smooth curves/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Shapes: outline' }));
    expect(screen.getByRole('button', { name: 'Shapes: filled' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    expect(screen.getByRole('alertdialog', { name: 'Start over?' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Keep it' }));
    expect(
      screen.queryByRole('alertdialog', { name: 'Start over?' }),
    ).not.toBeInTheDocument();
  });

  it('toggles sound effects and animates Brainy reactions on tool picks and taps', () => {
    renderPaintPage();

    // Sound toggle starts on and flips cleanly to quiet mode
    const soundBtn = screen.getByRole('button', { name: 'Sound on' });
    expect(soundBtn).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(soundBtn);
    expect(screen.getByRole('button', { name: 'Sound off' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(screen.getByText('Quiet cozy mode!')).toBeInTheDocument();

    // Picking Spray gives a warm Grade-2 reaction
    fireEvent.click(screen.getByRole('button', { name: 'Spray' }));
    expect(screen.getByText('Pssssh! Spray away!')).toBeInTheDocument();

    // Tapping Brainy triggers an encouraging giggle mood and fresh message
    fireEvent.click(screen.getByRole('button', { name: /Brainy/i }));
    expect(
      screen.getByRole('button', { name: /Brainy giggling happily/i }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Pssssh! Spray away!')).not.toBeInTheDocument();
  });
});
