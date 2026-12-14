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
  it('shows the Why Binary explainer intro, mode guide in top panel, and rotating fun facts', () => {
    renderBinaryPage();

    expect(screen.getByText('Why does Binary matter?')).toBeInTheDocument();
    expect(screen.getByText('How Explore Mode Works')).toBeInTheDocument();
    expect(screen.getByText('Fun Fact 1/5')).toBeInTheDocument();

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

    fireEvent.keyDown(window, { key: 'r' });
    expect(screen.getByText('00000000')).toBeInTheDocument();
  });

  it('handles decimal/binary input edge cases cleanly and normalizes on blur', () => {
    renderBinaryPage();

    const decimalInput = screen.getByLabelText('Decimal number input');
    fireEvent.change(decimalInput, { target: { value: '0042' } });

    expect(screen.getByText('00101010')).toBeInTheDocument();
    expect(screen.getByText('32 + 8 + 2 = 42')).toBeInTheDocument();

    fireEvent.blur(decimalInput);
    expect(decimalInput).toHaveValue('42');

    fireEvent.change(decimalInput, { target: { value: '300' } });
    expect(screen.getByRole('alert')).toHaveTextContent('255');
  });

  it('completes a Make Binary Number challenge and supports Decode Binary in both directions', () => {
    const { store } = renderBinaryPage();

    fireEvent.click(screen.getByRole('button', { name: /2\. make binary number/i }));
    expect(screen.getByText('How Make Binary Number Works')).toBeInTheDocument();
    const target = store.getState().binary.targetNumber ?? 0;
    expect(target).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: /need a hint/i }));
    expect(screen.getByText(/you have 0/i)).toBeInTheDocument();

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

    // Switch to Decode Binary: puzzle #2 alternates to decimal-to-binary since solvedCount === 1
    fireEvent.click(screen.getByRole('button', { name: /3\. decode binary/i }));
    expect(screen.getByText('How Decode Binary Works')).toBeInTheDocument();
    const decodeTarget = store.getState().binary.targetNumber ?? 0;
    const direction = store.getState().binary.decodeDirection;

    const answerInput = screen.getByLabelText('Decoded decimal answer');
    const expectedAnswer =
      direction === 'decimal-to-binary'
        ? decodeTarget.toString(2).padStart(8, '0')
        : String(decodeTarget);

    fireEvent.change(answerInput, { target: { value: expectedAnswer } });
    fireEvent.click(screen.getByRole('button', { name: /check answer/i }));
    expect(store.getState().binary.solvedCount).toBe(2);
  });
});
