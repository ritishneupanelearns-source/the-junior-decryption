export type MonsterTileKind = 'word' | 'number' | 'sign';

export interface MonsterTile {
  readonly id: string;
  readonly kind: MonsterTileKind;
  readonly value: string;
  readonly picture: string;
  readonly label: string;
}

export const MONSTER_REQUIRED_WORDS = 3;
export const MONSTER_REQUIRED_NUMBERS = 1;
export const MONSTER_REQUIRED_SIGNS = 1;
export const MONSTER_MAX_TILES = 7;

export const MONSTER_SAFETY_MESSAGE =
  "Don't use this one for real. Keep real passwords secret. Ask your grown-up for help.";

export const MONSTER_WORD_TILES: readonly MonsterTile[] = [
  { id: 'word-cat', kind: 'word', value: 'cat', picture: '🐱', label: 'cat' },
  { id: 'word-moon', kind: 'word', value: 'moon', picture: '🌙', label: 'moon' },
  { id: 'word-kite', kind: 'word', value: 'kite', picture: '🪁', label: 'kite' },
  { id: 'word-frog', kind: 'word', value: 'frog', picture: '🐸', label: 'frog' },
  { id: 'word-star', kind: 'word', value: 'star', picture: '⭐', label: 'star' },
  { id: 'word-tree', kind: 'word', value: 'tree', picture: '🌳', label: 'tree' },
  { id: 'word-cake', kind: 'word', value: 'cake', picture: '🍰', label: 'cake' },
  { id: 'word-duck', kind: 'word', value: 'duck', picture: '🦆', label: 'duck' },
  { id: 'word-sun', kind: 'word', value: 'sun', picture: '☀️', label: 'sun' },
];

export const MONSTER_NUMBER_TILES: readonly MonsterTile[] = [
  { id: 'num-2', kind: 'number', value: '2', picture: '2', label: '2' },
  { id: 'num-4', kind: 'number', value: '4', picture: '4', label: '4' },
  { id: 'num-5', kind: 'number', value: '5', picture: '5', label: '5' },
  { id: 'num-7', kind: 'number', value: '7', picture: '7', label: '7' },
  { id: 'num-8', kind: 'number', value: '8', picture: '8', label: '8' },
  { id: 'num-9', kind: 'number', value: '9', picture: '9', label: '9' },
];

export const MONSTER_SIGN_TILES: readonly MonsterTile[] = [
  { id: 'sign-bang', kind: 'sign', value: '!', picture: '!', label: '!' },
  { id: 'sign-quest', kind: 'sign', value: '?', picture: '?', label: '?' },
  { id: 'sign-star', kind: 'sign', value: '*', picture: '*', label: '*' },
  { id: 'sign-hash', kind: 'sign', value: '#', picture: '#', label: '#' },
  { id: 'sign-at', kind: 'sign', value: '@', picture: '@', label: '@' },
  { id: 'sign-plus', kind: 'sign', value: '+', picture: '+', label: '+' },
];

export type MonsterState = 'waiting' | 'munching' | 'blocked';

export interface MonsterEvaluation {
  readonly wordCount: number;
  readonly numberCount: number;
  readonly signCount: number;
  readonly isStrong: boolean;
  readonly brainyMessage: string;
  readonly monsterBubble: string;
  readonly previewText: string;
}

export function evaluateMonsterPassword(
  tiles: readonly MonsterTile[],
): MonsterEvaluation {
  const wordCount = tiles.filter((t) => t.kind === 'word').length;
  const numberCount = tiles.filter((t) => t.kind === 'number').length;
  const signCount = tiles.filter((t) => t.kind === 'sign').length;

  const isStrong =
    wordCount >= MONSTER_REQUIRED_WORDS &&
    numberCount >= MONSTER_REQUIRED_NUMBERS &&
    signCount >= MONSTER_REQUIRED_SIGNS;

  let brainyMessage: string;
  let monsterBubble: string;

  if (tiles.length === 0) {
    brainyMessage = 'Tap pictures to make a pretend password!';
    monsterBubble = 'I am hungry for weak passwords!';
  } else if (wordCount < MONSTER_REQUIRED_WORDS) {
    brainyMessage = 'Add one more word!';
    monsterBubble = 'Yum! That looks easy to eat!';
  } else if (numberCount < MONSTER_REQUIRED_NUMBERS) {
    brainyMessage = 'Add one number!';
    monsterBubble = 'Almost strong! Add a number.';
  } else if (signCount < MONSTER_REQUIRED_SIGNS) {
    brainyMessage = 'Add one sign!';
    monsterBubble = 'So close! Add a sign.';
  } else {
    brainyMessage = 'Too strong! The monster cannot bite it.';
    monsterBubble = 'Whoa! Too crunchy! You win a star!';
  }

  return {
    wordCount,
    numberCount,
    signCount,
    isStrong,
    brainyMessage,
    monsterBubble,
    previewText: tiles.map((t) => t.value).join(' '),
  };
}
