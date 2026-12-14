import { featureFlags, type FeatureFlagKey } from './featureFlags';

export type ModuleIconId =
  'binary' | 'morse' | 'clock-compass' | 'logic-gates' | 'typing';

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
  // TODO(MOD-001): Enable once Learn Morse Code is implemented end-to-end.
  {
    id: 'morse',
    title: 'Learn Morse Code',
    tagline: 'Decode dots and dashes like a secret agent.',
    whyItMatters: 'Send messages with light flashes and sound beeps.',
    route: '/morse',
    icon: 'morse',
    badgeText: 'Coming Next',
    enabled: featureFlags.morse,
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
];

export function getEnabledModules(): LearningModuleMeta[] {
  return MODULE_REGISTRY.filter((mod) => mod.enabled);
}
