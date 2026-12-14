import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AppProviders } from '../../../app/providers';
import { createAppStore } from '../../../app/store';
import { PasswordPage } from '../components/PasswordPage';

function renderPasswordPage() {
  const store = createAppStore();
  return {
    store,
    ...render(
      <AppProviders customStore={store}>
        <PasswordPage />
      </AppProviders>,
    ),
  };
}

describe('PasswordPage', () => {
  it('renders Hacker Crack Clock, booster buttons, Help modal, and collapsed More drawer', () => {
    renderPasswordPage();

    expect(screen.getByRole('heading', { name: 'Password Labs' })).toBeInTheDocument();
    expect(screen.getByText('Hacker Crack Clock')).toBeInTheDocument();
    expect(screen.queryByLabelText('Password math breakdown')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /help and fun facts/i }));
    expect(screen.getByText('Fun Fact 1/6')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /next fact/i }));
    expect(screen.getByText('Fun Fact 2/6')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /close help/i }));

    fireEvent.click(screen.getByRole('button', { name: /safe passphrase/i }));
    const input = screen.getByLabelText('Pretend password input') as HTMLInputElement;
    expect(input.value.length).toBeGreaterThanOrEqual(16);

    fireEvent.click(screen.getByRole('button', { name: /^hide$/i }));
    expect(input.type).toBe('password');

    fireEvent.click(screen.getByRole('button', { name: /more/i }));
    expect(screen.getByLabelText('Password math breakdown')).toBeInTheDocument();
    expect(screen.getByText('Recent Tests')).toBeInTheDocument();
  });

  it('solves Make and Decode challenges cleanly', () => {
    renderPasswordPage();

    fireEvent.click(screen.getByRole('button', { name: /2\. make/i }));
    fireEvent.click(screen.getByRole('button', { name: /safe passphrase/i }));
    fireEvent.click(screen.getByRole('button', { name: /^check$/i }));
    expect(screen.getByText(/cleanly beats this hacker challenge/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /3\. decode/i }));
    expect(screen.getByText('P@ssw0rd!')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /common word or letter swap/i }));
    expect(screen.getByText(/spot on!/i)).toBeInTheDocument();
  });
});
