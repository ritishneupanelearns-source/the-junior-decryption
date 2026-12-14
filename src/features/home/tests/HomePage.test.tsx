import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AppProviders } from '../../../app/providers';
import { HomePage } from '../components/HomePage';

describe('HomePage', () => {
  it('renders Byte mascot, instructions, and enabled Learn Binary tile only', () => {
    render(
      <AppProviders>
        <HomePage />
      </AppProviders>,
    );

    expect(screen.getByText('The Junior Decrypter')).toBeInTheDocument();
    expect(screen.getByText('How to get started')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /learn binary/i })).toHaveAttribute(
      'href',
      '/binary',
    );
    // Unfinished modules remain hidden behind feature flags per Rules.md
    expect(screen.queryByRole('link', { name: /morse/i })).not.toBeInTheDocument();
  });
});
