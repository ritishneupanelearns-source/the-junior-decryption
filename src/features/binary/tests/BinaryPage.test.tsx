import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AppProviders } from '../../../app/providers';
import { createAppStore } from '../../../app/store';
import { BinaryPage } from '../components/BinaryPage';

function renderBinaryPage() {
  const store = createAppStore();
  return {
    store,
    ...render(
      <AppProviders customStore={store}>
        <BinaryPage />
      </AppProviders>,
    ),
  };
}

describe('BinaryPage', () => {
  it('shows the Why Binary mascot intro and lets the learner dismiss it', () => {
    renderBinaryPage();

    expect(screen.getByText('Why does Binary matter?')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /got it/i }));
    expect(screen.getByText('Experiment with the 8 switches!')).toBeInTheDocument();
  });

  it('updates monitor output when flipping switches and supports keyboard shortcuts', () => {
    renderBinaryPage();

    const onesSwitch = screen.getByRole('switch', { name: /value 1,/i });
    const eightsSwitch = screen.getByRole('switch', { name: /value 8,/i });

    fireEvent.click(onesSwitch);
    fireEvent.click(eightsSwitch);

    expect(screen.getByText('8 + 1 = 9')).toBeInTheDocument();
    expect(screen.getByText('00001001')).toBeInTheDocument();

    // Keyboard shortcut 'r' resets all switches
    fireEvent.keyDown(window, { key: 'r' });
    expect(screen.getByText('00000000')).toBeInTheDocument();
  });

  it('syncs decimal input with switches and displays clear errors on invalid input', () => {
    renderBinaryPage();

    const decimalInput = screen.getByLabelText('Decimal number input');
    fireEvent.change(decimalInput, { target: { value: '42' } });

    expect(screen.getByText('00101010')).toBeInTheDocument();
    expect(screen.getByText('32 + 8 + 2 = 42')).toBeInTheDocument();

    fireEvent.change(decimalInput, { target: { value: '300' } });
    expect(screen.getByRole('alert')).toHaveTextContent('255');
  });

  it('completes a Build Number challenge and supports Decode Binary hints', () => {
    const { store } = renderBinaryPage();

    expect(screen.getByText('How Explore Mode Works')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /2\. build number/i }));
    expect(screen.getByText('How Build Number Works')).toBeInTheDocument();
    const target = store.getState().binary.targetNumber ?? 0;
    expect(target).toBeGreaterThan(0);

    // Ask for a hint while at 0
    fireEvent.click(screen.getByRole('button', { name: /need a hint/i }));
    expect(screen.getByText(/you have 0/i)).toBeInTheDocument();

    // Flip switches matching target bits
    const targetBits = target.toString(2).padStart(8, '0');
    const switches = screen.getAllByRole('switch');
    for (let i = 0; i < 8; i += 1) {
      if (targetBits[i] === '1') {
        const sw = switches[i];
        if (sw) {
          fireEvent.click(sw);
        }
      }
    }

    expect(store.getState().binary.solvedCount).toBe(1);
    expect(screen.getByRole('button', { name: /next puzzle/i })).toBeInTheDocument();

    // Switch to Decode mode and test wrong guess hint + right answer
    fireEvent.click(screen.getByRole('button', { name: /3\. decode binary/i }));
    expect(screen.getByText('How Decode Binary Works')).toBeInTheDocument();
    const decodeTarget = store.getState().binary.targetNumber ?? 0;
    const wrongGuess = decodeTarget === 1 ? '2' : '1';

    const answerInput = screen.getByLabelText('Decoded decimal answer');
    fireEvent.change(answerInput, { target: { value: wrongGuess } });
    fireEvent.click(screen.getByRole('button', { name: /check answer/i }));
    expect(screen.getByText(/add only the green switches/i)).toBeInTheDocument();

    fireEvent.change(answerInput, { target: { value: String(decodeTarget) } });
    fireEvent.click(screen.getByRole('button', { name: /check answer/i }));
    expect(store.getState().binary.solvedCount).toBe(2);
  });
});
