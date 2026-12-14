import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AppProviders } from '../../../app/providers';
import { createAppStore } from '../../../app/store';
import { MorsePage } from '../components/MorsePage';

function renderMorsePage() {
  const store = createAppStore();
  return {
    store,
    ...render(
      <AppProviders customStore={store}>
        <MorsePage />
      </AppProviders>,
    ),
  };
}

describe('MorsePage', () => {
  it('renders the top explainer panel, cycling fun facts, and 3 mode tabs with hover tooltips', () => {
    renderMorsePage();

    expect(screen.getByText('How Explore Morse Works')).toBeInTheDocument();
    expect(screen.getByText('Fun Fact 1/6')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /next fact/i }));
    expect(screen.getByText('Fun Fact 2/6')).toBeInTheDocument();

    expect(
      screen.getByRole('button', { name: /1\. explore morse/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /2\. make morse code/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /3\. decode signal/i }),
    ).toBeInTheDocument();
  });

  it('syncs text input, Dot/Dash keyer, chart clicks, and Live Code Generator Diagram', () => {
    renderMorsePage();

    const textInput = screen.getByLabelText('Text to Morse input');
    fireEvent.change(textInput, { target: { value: 'hi@' } });

    expect(textInput).toHaveValue('HI');
    expect(screen.getByText(/skipped unsupported symbol/i)).toBeInTheDocument();
    expect(screen.getByLabelText('Morse signal input')).toHaveValue('.... ..');

    // Tap Dot button to append signal and trace on tree
    fireEvent.click(screen.getByRole('button', { name: /^Clear$/i }));
    fireEvent.click(screen.getByRole('button', { name: /dot \(•\)/i }));
    expect(screen.getByLabelText('Morse signal input')).toHaveValue('.');
    expect(screen.getByLabelText('Text to Morse input')).toHaveValue('E');

    // Click letter A on the Receive Morse tree chart
    fireEvent.click(screen.getByRole('button', { name: 'Letter A, Morse .-' }));
    expect(screen.getByText('Dot (E)')).toBeInTheDocument();
    expect(screen.getByText('Dash (A)')).toBeInTheDocument();
  });

  it('completes Make Morse Code and Decode Signal challenges', () => {
    const { store } = renderMorsePage();

    fireEvent.click(screen.getByRole('button', { name: /2\. make morse code/i }));
    expect(screen.getByText('How Make Morse Code Works')).toBeInTheDocument();

    const target = store.getState().morse.targetWord ?? 'E';
    const expectedMorse =
      target === 'E'
        ? '.'
        : target === 'T'
          ? '-'
          : store.getState().morse.morseInput || '.';

    // Submit empty first -> shows helpful error
    fireEvent.click(screen.getByRole('button', { name: /check morse code/i }));
    expect(screen.getByRole('status')).toHaveTextContent(/enter dots/i);

    // Enter target's exact Morse via chart lookup or input
    const targetInput = screen.getByLabelText('Morse signal input');
    // Look up node button aria-label to derive exact Morse for single starter letter
    const nodeBtn = screen.getByRole('button', {
      name: new RegExp(`^Letter ${target}, Morse `),
    });
    const labelText = nodeBtn.getAttribute('aria-label') ?? '';
    const codeMatch = labelText.match(/Morse ([.-]+)$/);
    fireEvent.change(targetInput, {
      target: { value: codeMatch?.[1] ?? expectedMorse },
    });
    fireEvent.click(screen.getByRole('button', { name: /check morse code/i }));
    expect(store.getState().morse.solvedCount).toBe(1);
    expect(screen.getByRole('button', { name: /next mission/i })).toBeInTheDocument();

    // Switch to Decode Signal mode
    fireEvent.click(screen.getByRole('button', { name: /3\. decode signal/i }));
    expect(screen.getByText('How Decode Signal Works')).toBeInTheDocument();
    const decodeTarget = store.getState().morse.targetWord ?? '';

    const guessInput = screen.getByLabelText('Decoded Morse guess');
    fireEvent.change(guessInput, { target: { value: decodeTarget } });
    fireEvent.click(screen.getByRole('button', { name: /check signal/i }));
    expect(store.getState().morse.solvedCount).toBe(2);
  });
});
