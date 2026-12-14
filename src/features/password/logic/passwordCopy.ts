import type { ModeOption } from '../../../shared';
import type { PasswordMode } from './passwordChallenges';

export const PASSWORD_COPY = {
  pageTitle: 'Password Labs',
  whyTitle: 'Why do strong passwords matter?',
  whyMessage:
    'A strong password works like a high-tech vault lock — long, creative word combinations make guessing bots give up for centuries.',
  safetyNote: 'Practice with pretend passwords only — never type real passwords!',
  masteryTitle: 'Vault Defender!',
  masteryMessage:
    'Super work! You solved 6 Password Labs challenges and learned how length beats hacker tricks.',
} as const;

export const PASSWORD_MODE_OPTIONS: readonly ModeOption<PasswordMode>[] = [
  {
    id: 'explore',
    label: '1. Explore',
    shortHint: 'Test & build',
    hoverSummary:
      'Type a pretend password or tap booster buttons to see crack time jump!',
  },
  {
    id: 'make',
    label: '2. Make',
    shortHint: 'Beat the clock',
    hoverSummary:
      'Reach a target crack time and ingredient checklist with zero weak traps!',
  },
  {
    id: 'decode',
    label: '3. Decode',
    shortHint: 'Spot the trap',
    hoverSummary:
      'Inspect a sample password and pick the weakness hackers look for first!',
  },
];

export const PASSWORD_MODE_INSTRUCTIONS: Record<
  PasswordMode,
  { oneLiner: string; heading: string; steps: readonly string[] }
> = {
  explore: {
    oneLiner:
      'Type a pretend password or tap buttons below to watch the crack time jump!',
    heading: 'How Explore Mode Works',
    steps: [
      'Everything calculates right inside your browser — nothing is ever sent over the internet.',
      'Watch how short passwords break in seconds, while 3 unrelated words + numbers/symbols reach centuries.',
      'Open "More" below to compare common traps or check character pool combinations.',
    ],
  },
  make: {
    oneLiner:
      'Build a password that passes every checklist item and beats the target years!',
    heading: 'How Make Mode Works',
    steps: [
      'Read the target mission and check which badges are still missing.',
      'Use "+ Word", "Aa Upper", "+ Number", "+ Symbol", or "Safe Passphrase" (or type your own).',
      'Press Check once every rule turns green!',
    ],
  },
  decode: {
    oneLiner:
      'Spot which trick makes the sample password weak (or if it is already strong!).',
    heading: 'How Decode Mode Works',
    steps: [
      'Inspect the sample password on the monitor and look for warnings or patterns.',
      'Think like a detective: keyboard row, 123 sequence, everyday word swap, or strong passphrase?',
      'Tap your answer card to see if you caught the trap!',
    ],
  },
};

export const PASSWORD_FUN_FACTS: readonly string[] = [
  'Adding just 1 extra character multiplies the number of guesses a hacker needs — length beats tricky symbols every time!',
  'Passwords like "123456" and "password" are tried in under 1 millisecond because hackers test famous lists before random guesses.',
  'Swapping "@" for "a" or "0" for "o" (like P@ssw0rd) is called leetspeak — modern cracking software checks those swaps automatically.',
  'A 4-word passphrase like "purple-otter-comet-42!" is easy for humans to picture and insanely hard for computers to guess.',
  'In Binary, every extra bit of password entropy doubles the guesses needed — just like adding a new ON/OFF switch!',
  'Safety rule: Never enter your real school, email, or game password into any website checker — always practice with pretend ones.',
];

export interface PasswordPreset {
  id: string;
  label: string;
  value: string;
}

export const PASSWORD_PRESETS: readonly PasswordPreset[] = [
  { id: 'preset-weak', label: '123456 (Instant Trap)', value: '123456' },
  { id: 'preset-leet', label: 'P@ssw0rd! (Swap Trap)', value: 'P@ssw0rd!' },
  { id: 'preset-kbd', label: 'qwerty99 (Keyboard)', value: 'qwerty99' },
  {
    id: 'preset-phrase',
    label: 'purple-Otter-42! (Strong)',
    value: 'purple-Otter-42!',
  },
];
