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
  it('renders unified Help (?) drawer, Your message, chart instruction, and collapsed More', () => {
    renderMorsePage();

    expect(screen.getByRole('heading', { name: 'Learn Morse Code' })).toBeInTheDocument();
    expect(screen.getByText('Your message')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Start at the star. Follow the lines. A circle is a dot, a long pill is a dash.',
      ),
    ).toBeInTheDocument();

    // History, speed, numbers, and raw inputs start collapsed under More
    expect(screen.queryByLabelText('History')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /help and fun facts/i }));
    expect(screen.getByText('Fun Fact 1/6')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /next fact/i }));
    expect(screen.getByText('Fun Fact 2/6')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /close help/i }));
  });

  it('supports sending SOS via Dot/Dash/Play and exposes History & text inputs in More', () => {
    renderMorsePage();

    // Clear default SOS, then tap Dot -> E, open More and verify sync + History
    fireEvent.click(screen.getByRole('button', { name: /^clear$/i }));
    fireEvent.click(screen.getByRole('button', { name: /dot \(•\)/i }));

    fireEvent.click(screen.getByRole('button', { name: /more/i }));
    expect(screen.getByLabelText('History')).toBeInTheDocument();
    expect(screen.getByLabelText('Morse signal input')).toHaveValue('.');
    expect(screen.getByLabelText('Text to Morse input')).toHaveValue('E');

    const textInput = screen.getByLabelText('Text to Morse input');
    fireEvent.change(textInput, { target: { value: 'hi@' } });
    expect(textInput).toHaveValue('HI');
    expect(screen.getByText(/skipped unsupported symbol/i)).toBeInTheDocument();
    expect(screen.getByLabelText('Morse signal input')).toHaveValue('.... ..');
  });

  it('completes Make and Decode Morse challenges', () => {
    const { store } = renderMorsePage();

    fireEvent.click(screen.getByRole('button', { name: /2\. make/i }));
    const target = store.getState().morse.targetWord ?? 'E';

    fireEvent.click(screen.getByRole('button', { name: /^check$/i }));
    expect(screen.getByText(/enter dots/i)).toBeInTheDocument();

    // Use More's raw signal box or Dot/Dash to submit the exact code for target
    const nodeBtn = screen.getByRole('button', {
      name: new RegExp(`^Letter ${target}, Morse `),
    });
    const codeMatch = (nodeBtn.getAttribute('aria-label') ?? '').match(/Morse ([.-]+)$/);
    const expectedCode = codeMatch?.[1] ?? '.';

    for (const sym of expectedCode) {
      fireEvent.click(
        screen.getByRole('button', {
          name: sym === '.' ? /dot \(•\)/i : /dash \(—\)/i,
        }),
      );
    }

    fireEvent.click(screen.getByRole('button', { name: /^check$/i }));
    expect(store.getState().morse.solvedCount).toBe(1);
    expect(screen.getByRole('button', { name: /next puzzle/i })).toBeInTheDocument();

    // Switch to Decode mode and solve
    fireEvent.click(screen.getByRole('button', { name: /3\. decode/i }));
    const decodeTarget = store.getState().morse.targetWord ?? '';

    const guessInput = screen.getByLabelText('Decoded Morse guess');
    fireEvent.change(guessInput, { target: { value: decodeTarget } });
    fireEvent.click(screen.getByRole('button', { name: /^check$/i }));
    expect(store.getState().morse.solvedCount).toBe(2);
  });
});
