import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AppProviders } from '../../../app/providers';
import { HomePage } from '../components/HomePage';

describe('HomePage', () => {
  it('renders compact home with Learn Binary and Learn Morse Code unlocked and planned modules hidden', () => {
    render(
      <AppProviders>
        <HomePage />
      </AppProviders>,
    );

    expect(screen.getByText('The Junior Decrypter')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /learn binary/i })).toHaveAttribute(
      'href',
      '/binary',
    );
    expect(screen.getByRole('link', { name: /learn morse code/i })).toHaveAttribute(
      'href',
      '/morse',
    );
    // Unfinished modules remain hidden behind feature flags per Rules.md
    expect(screen.queryByRole('link', { name: /logic gates/i })).not.toBeInTheDocument();
  });
});
