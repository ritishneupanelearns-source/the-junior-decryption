import { featureFlags, type FeatureFlagKey } from './featureFlags';

export type ModuleIconId =
  | 'binary'
  | 'morse'
  | 'password-labs'
  | 'clock-compass'
  | 'logic-gates'
  | 'typing'
  | 'paint-studio'
  | 'pomodoro-timer';

export interface LearningModuleMeta {
  id: FeatureFlagKey;
  title: string;
  tagline: string;
  whyItMatters: string;
  route: string;
  icon: ModuleIconId;
  badgeText: string;
  enabled: boolean;
}

export const MODULE_REGISTRY: readonly LearningModuleMeta[] = [
  {
    id: 'binary',
    title: 'Learn Binary',
    tagline: 'Flip 0s and 1s into real numbers!',
    whyItMatters: 'Computers think using ON and OFF switches.',
    route: '/binary',
    icon: 'binary',
    badgeText: 'Start Here • 8 Switches',
    enabled: featureFlags.binary,
  },
  {
    id: 'morse',
    title: 'Learn Morse Code',
    tagline: 'Send dots, dashes, flashing light & real beeps!',
    whyItMatters: 'Send messages with light flashes and sound beeps.',
    route: '/morse',
    icon: 'morse',
    badgeText: 'Audio & Tree',
    enabled: featureFlags.morse,
  },
  {
    id: 'passwordLabs',
    title: 'Password Labs',
    tagline: 'Build unbreakable passwords and beat the hacker clock!',
    whyItMatters: 'Strong passwords keep hackers out using smart length and variety.',
    route: '/password-labs',
    icon: 'password-labs',
    badgeText: 'Crack Clock',
    enabled: featureFlags.passwordLabs,
  },
  // TODO(MOD-002): Enable once Clock & Compass module is implemented end-to-end.
  {
    id: 'clockCompass',
    title: 'Clock & Compass',
    tagline: 'Master analog clocks and compass directions.',
    whyItMatters: 'Read real-world time and navigate anywhere.',
    route: '/clock-compass',
    icon: 'clock-compass',
    badgeText: 'Planned',
    enabled: featureFlags.clockCompass,
  },
  // TODO(MOD-003): Enable once Logic Gates module is implemented end-to-end.
  {
    id: 'logicGates',
    title: 'Logic Gates',
    tagline: 'Combine AND, OR, NOT, NAND, NOR & XOR gates!',
    whyItMatters: 'How binary 0s and 1s make smart computer decisions.',
    route: '/logic-gates',
    icon: 'logic-gates',
    badgeText: 'After Binary',
    enabled: featureFlags.logicGates,
  },
  // TODO(MOD-004): Enable once Typing Lesson module is implemented end-to-end.
  {
    id: 'typing',
    title: 'Typing Lesson',
    tagline: 'Build speedy, accurate keyboard superpowers.',
    whyItMatters: 'Type faster without looking down at the keys.',
    route: '/typing',
    icon: 'typing',
    badgeText: 'Planned',
    enabled: featureFlags.typing,
  },
  {
    id: 'paintStudio',
    title: 'Simple Paint Panel',
    tagline: 'Draw vector shapes, group them, and animate anything!',
    whyItMatters: 'Tell stories with motion paths, layering, and timelines.',
    route: '/paint-studio',
    icon: 'paint-studio',
    badgeText: 'Draw & Animate',
    enabled: featureFlags.paintStudio,
  },
  {
    id: 'pomodoroTimer',
    title: 'Pomodoro Timer',
    tagline: 'Focus sprints, automatic breaks & gentle chimes!',
    whyItMatters: 'Build steady study habits with timed sprints and planned rest.',
    route: '/pomodoro-timer',
    icon: 'pomodoro-timer',
    badgeText: 'Focus & Breaks',
    enabled: featureFlags.pomodoroTimer,
  },
];

export function getEnabledModules(): LearningModuleMeta[] {
  return MODULE_REGISTRY.filter((mod) => mod.enabled);
}
