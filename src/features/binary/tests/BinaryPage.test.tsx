import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AppProviders } from '../../../app/providers';
import { BinaryPage } from '../components/BinaryPage';

function renderBinaryPage() {
  return render(
    <AppProviders>
      <BinaryPage />
    </AppProviders>,
  );
}

describe("Brainy's Switch Lab (BinaryPage)", () => {
  it('guides a kid through Story Steps starting with Make 1 and a Tap me pointer', () => {
    renderBinaryPage();

    expect(
      screen.getByRole('heading', { name: /Brainy’s Switch Lab/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Make 1' })).toBeInTheDocument();
    expect(screen.getByText('▲ Tap me')).toBeInTheDocument();

    // Flip switch 1 ON -> solves Step 1 (progressive reveal starts with 1 light!)
    expect(screen.getAllByRole('switch')).toHaveLength(1);
    fireEvent.click(screen.getByRole('switch', { name: /key 1, value 1,/i }));
    expect(screen.getAllByText(/1 dot/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('button', { name: /next one/i })).toBeInTheDocument();

    // Advance to Make 2 -> now reveals 2 lights (2 and 1)
    fireEvent.click(screen.getByRole('button', { name: /next one/i }));
    expect(screen.getByRole('heading', { name: 'Make 2' })).toBeInTheDocument();
    expect(screen.getAllByRole('switch')).toHaveLength(2);
  });

  it('switches to 8-Bit Lab, shows all 8 switches (128..1), supports typing 42 & ASCII 65', () => {
    renderBinaryPage();

    fireEvent.click(screen.getByRole('button', { name: /2\. 8-bit lab/i }));
    expect(screen.getAllByRole('switch')).toHaveLength(8);
    expect(
      screen.getByRole('switch', { name: /key 8, value 128,/i }),
    ).toBeInTheDocument();

    // Make 5 using switches 4 and 1
    fireEvent.click(screen.getByRole('switch', { name: /key 3, value 4,/i }));
    fireEvent.click(screen.getByRole('switch', { name: /key 1, value 1,/i }));
    expect(screen.getByText('4 + 1 = 5')).toBeInTheDocument();

    // Preset Letter A (65) shows ASCII badge and Brainy message
    fireEvent.click(screen.getByRole('button', { name: 'Letter A (65)' }));
    expect(
      screen.getAllByText(/Secret computer letter: "A"!/i).length,
    ).toBeGreaterThanOrEqual(1);

    // Open Type a number drawer and enter 42
    fireEvent.click(screen.getByRole('button', { name: /type a number/i }));
    const decInput = screen.getByLabelText('Decimal number input');
    fireEvent.change(decInput, { target: { value: '42' } });
    expect(screen.getByText('32 + 8 + 2 = 42')).toBeInTheDocument();

    // Out-of-range error
    fireEvent.change(decInput, { target: { value: '300' } });
    expect(screen.getByRole('alert')).toHaveTextContent('255');
  });

  it('supports keyboard keys 1–8 from the right and Help me / Quiz modes', () => {
    renderBinaryPage();

    fireEvent.click(screen.getByRole('button', { name: /2\. 8-bit lab/i }));
    fireEvent.keyDown(window, { key: '3' }); // value 4
    fireEvent.keyDown(window, { key: '1' }); // value 1
    expect(screen.getByText('4 + 1 = 5')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'r' });
    expect(screen.getByText('All lights are OFF = 0')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /3\. quiz/i }));
    expect(screen.getByRole('button', { name: 'Help me' })).toBeInTheDocument();
  });
});
