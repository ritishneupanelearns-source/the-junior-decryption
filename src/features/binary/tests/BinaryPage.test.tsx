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
  it('renders unified header with Help (?) panel and collapsed More section', () => {
    renderBinaryPage();

    expect(screen.getByRole('heading', { name: 'Learn Binary' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Guide, how-to steps, and fun facts live inside Help (?)
    fireEvent.click(screen.getByRole('button', { name: /help and fun facts/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Why does Binary matter?')).toBeInTheDocument();
    expect(screen.getByText('How Explore Mode Works')).toBeInTheDocument();
    expect(screen.getByText('Fun Fact 1/5')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /close help/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('numbers switches from the right (Key 1 on 1) and lets a kid make 5 right away', () => {
    renderBinaryPage();

    // Key 1 maps to value 1 (rightmost); Key 3 maps to value 4
    const onesSwitch = screen.getByRole('switch', { name: /key 1, value 1,/i });
    const foursSwitch = screen.getByRole('switch', { name: /key 3, value 4,/i });
    const topLeftSwitch = screen.getByRole('switch', { name: /key 8, value 128,/i });

    expect(topLeftSwitch).toBeInTheDocument();
    fireEvent.click(foursSwitch);
    fireEvent.click(onesSwitch);

    expect(screen.getByText('4 + 1 = 5')).toBeInTheDocument();
    expect(screen.getByText('00000101')).toBeInTheDocument();

    // Keyboard shortcut '1' toggles value 1 from the right; 'r' resets
    fireEvent.keyDown(window, { key: '1' });
    expect(screen.getByText('00000100')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'r' });
    expect(screen.getByText('00000000')).toBeInTheDocument();
  });

  it('keeps typing inputs inside More and normalizes leading zeros on blur', () => {
    renderBinaryPage();

    expect(screen.queryByLabelText('Decimal number input')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /more/i }));
    const decimalInput = screen.getByLabelText('Decimal number input');
    fireEvent.change(decimalInput, { target: { value: '0042' } });

    expect(screen.getByText('00101010')).toBeInTheDocument();
    expect(screen.getByText('32 + 8 + 2 = 42')).toBeInTheDocument();

    fireEvent.blur(decimalInput);
    expect(decimalInput).toHaveValue('42');

    fireEvent.change(decimalInput, { target: { value: '300' } });
    expect(screen.getByRole('alert')).toHaveTextContent('255');
  });

  it('completes Make and Decode modes in both directions', () => {
    const { store } = renderBinaryPage();

    fireEvent.click(screen.getByRole('button', { name: /2\. make/i }));
    const target = store.getState().binary.targetNumber ?? 0;
    expect(target).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: /^hint$/i }));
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

    // Switch to Decode: puzzle #2 alternates to decimal-to-binary
    fireEvent.click(screen.getByRole('button', { name: /3\. decode/i }));
    const decodeTarget = store.getState().binary.targetNumber ?? 0;
    const direction = store.getState().binary.decodeDirection;

    const answerInput = screen.getByLabelText('Decoded answer');
    const expectedAnswer =
      direction === 'decimal-to-binary'
        ? decodeTarget.toString(2).padStart(8, '0')
        : String(decodeTarget);

    fireEvent.change(answerInput, { target: { value: expectedAnswer } });
    fireEvent.click(screen.getByRole('button', { name: /check answer/i }));
    expect(store.getState().binary.solvedCount).toBe(2);
  });
});
