import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AppProviders } from '../../../app/providers';
import { createAppStore } from '../../../app/store';
import {
  evaluateMonsterPassword,
  MONSTER_NUMBER_TILES,
  MONSTER_SAFETY_MESSAGE,
  MONSTER_SIGN_TILES,
  MONSTER_WORD_TILES,
} from '../logic/monsterPassword';
import { PasswordPage } from '../components/PasswordPage';

function renderMonsterPage() {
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

describe('Password Monster logic & page', () => {
  it('evaluates weak vs strong pretend passwords with exact Grade 2 rules', () => {
    const empty = evaluateMonsterPassword([]);
    expect(empty.isStrong).toBe(false);

    const oneWord = evaluateMonsterPassword([MONSTER_WORD_TILES[0]!]);
    expect(oneWord.isStrong).toBe(false);
    expect(oneWord.brainyMessage).toBe('Add one more word!');

    const threeWords = evaluateMonsterPassword([
      MONSTER_WORD_TILES[0]!,
      MONSTER_WORD_TILES[1]!,
      MONSTER_WORD_TILES[2]!,
    ]);
    expect(threeWords.isStrong).toBe(false);
    expect(threeWords.brainyMessage).toBe('Add one number!');

    const missingSign = evaluateMonsterPassword([
      MONSTER_WORD_TILES[0]!,
      MONSTER_WORD_TILES[1]!,
      MONSTER_WORD_TILES[2]!,
      MONSTER_NUMBER_TILES[0]!,
    ]);
    expect(missingSign.isStrong).toBe(false);
    expect(missingSign.brainyMessage).toBe('Add one sign!');

    const strong = evaluateMonsterPassword([
      MONSTER_WORD_TILES[0]!,
      MONSTER_WORD_TILES[1]!,
      MONSTER_WORD_TILES[2]!,
      MONSTER_NUMBER_TILES[0]!,
      MONSTER_SIGN_TILES[0]!,
    ]);
    expect(strong.isStrong).toBe(true);
    expect(strong.brainyMessage).toMatch(/too strong/i);
  });

  it('lets a child build a strong pretend password by tapping big tiles with no typing, bits, crack times, or timer', () => {
    renderMonsterPage();

    expect(screen.getByRole('heading', { name: 'Password Monster' })).toBeInTheDocument();
    expect(screen.queryByText(/crack/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/bits/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();

    // Sound is OFF by default
    expect(screen.getByRole('button', { name: /sound off/i })).toHaveAttribute(
      'aria-pressed',
      'false',
    );

    // Weak attempt: tap 1 word -> feed -> monster munches & Brainy says "Add one more word!"
    fireEvent.click(screen.getByRole('button', { name: /cat/i }));
    expect(screen.getByText('Add one more word!')).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole('button', { name: /feed the monster a strong password/i }),
    );
    expect(screen.getByText(/munch! weak!/i)).toBeInTheDocument();

    // Complete strong password: 3 words + number + sign
    fireEvent.click(screen.getByRole('button', { name: /moon/i }));
    fireEvent.click(screen.getByRole('button', { name: /kite/i }));
    fireEvent.click(screen.getByRole('button', { name: /^7$/i }));
    fireEvent.click(screen.getByRole('button', { name: /^!$/i }));

    fireEvent.click(
      screen.getByRole('button', { name: /feed the monster a strong password/i }),
    );
    expect(screen.getByText(/strong! star won!/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/you earned a gold star/i)).toBeInTheDocument();

    // Closing safety line is always visible
    expect(screen.getByText(MONSTER_SAFETY_MESSAGE)).toBeInTheDocument();
  });
});
