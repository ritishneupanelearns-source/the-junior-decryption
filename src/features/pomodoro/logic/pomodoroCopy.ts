import { BRAND_NAME } from './settings';

export interface FeatureItem {
  id: string;
  title: string;
  description: string;
}

export interface UseCaseItem {
  id: string;
  title: string;
  body: string;
}

export interface ToolCardItem {
  id: string;
  title: string;
  description: string;
  href: string;
  status: 'Available' | 'Coming soon';
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const POMODORO_SEO = {
  title: `Free Pomodoro Timer – ${BRAND_NAME}`,
  description:
    'Run distraction-free focus sprints with automatic short and long breaks. Customize durations, chimes, alerts, and fullscreen mode right in your browser—no sign-up needed.',
  themeColor: '#d94f30',
  canonicalPath: '/pomodoro-timer',
  socialImage: '/pomodoro-og.svg',
} as const;

export const HERO_COPY = {
  eyebrow: `${BRAND_NAME} · Browser Study Timer`,
  h1: 'Free Pomodoro Timer',
  subtitle:
    'Calm focus sprints, automatic breaks, and clean chimes — no downloads, no accounts, and nothing to install.',
} as const;

export const INTRO_COPY = {
  heading: 'A steady rhythm for getting things done',
  paragraphs: [
    'The Pomodoro Technique turns overwhelming stretches of work into approachable sprints separated by intentional rest. Instead of staring down an entire afternoon, you commit to one short block of single-minded attention, pause when the chime sounds, and start fresh for the next round.',
    `${BRAND_NAME} runs completely in your browser with zero ads, zero logins, and zero clutter. Adjust sprint lengths, switch between light and dark themes, turn on gentle audio or desktop alerts, and close the tab knowing your settings and daily session count stay right where you left them.`,
  ],
} as const;

export const HOW_TO_STEPS: readonly string[] = [
  'Press Start to begin your first focus sprint and give one task your full attention until the ring empties.',
  'When the chime sounds, step away from your desk for a short break—stretch, sip water, or rest your eyes.',
  'Keep cycling through sprints and short breaks; after four focus rounds, enjoy a longer recharge break.',
  'Open Settings below the controls to tweak sprint durations, cycle length, alerts, and auto-start to match your pace.',
];

export const KEYBOARD_SHORTCUTS_LINE =
  'Keyboard shortcuts: Space (Start / Pause) · S (Skip) · R (Reset) · F (Fullscreen) · M (Mute / Unmute)';

export const KEYBOARD_SHORTCUTS: readonly { key: string; action: string }[] = [
  { key: 'Space', action: 'Start / Pause' },
  { key: 'S', action: 'Skip phase' },
  { key: 'R', action: 'Reset timer' },
  { key: 'F', action: 'Fullscreen' },
  { key: 'M', action: 'Mute / Unmute' },
];

export const FEATURES_LIST: readonly FeatureItem[] = [
  {
    id: 'custom-intervals',
    title: 'Custom intervals',
    description:
      'Dial in focus blocks up to 180 minutes, flexible short and long breaks, and anywhere from 2 to 12 rounds per cycle.',
  },
  {
    id: 'automatic-cycles',
    title: 'Automatic cycles',
    description:
      'Moves cleanly from focus to short break, upgrades to a long break after your final round, and resets back to round one.',
  },
  {
    id: 'auto-start',
    title: 'Auto-start next session',
    description:
      'Toggle auto-start when you want uninterrupted momentum, or keep it off to launch each round manually when ready.',
  },
  {
    id: 'sound-alerts',
    title: 'Sound and desktop alerts',
    description:
      'A gentle two-note chime synthesized in your browser pairs with optional desktop notifications so you never miss a break.',
  },
  {
    id: 'session-tracking',
    title: 'Session tracking',
    description:
      'Round dots and a live daily counter show how many sprints you have finished today, resetting automatically each morning.',
  },
  {
    id: 'fullscreen-clock',
    title: 'Fullscreen clock',
    description:
      'Expand the timer to a crisp, minimal display with huge numerals so your desk stays readable from across the room.',
  },
  {
    id: 'browser-saved',
    title: 'Progress saved in browser',
    description:
      'Your durations, toggles, and active countdown are saved locally so accidental reloads pick right back up on time.',
  },
  {
    id: 'keep-awake',
    title: 'Keep-screen-awake',
    description:
      'Uses the Screen Wake Lock API while running so phones and laptops do not dim mid-sprint (when supported by your browser).',
  },
  {
    id: 'no-install',
    title: 'No install, no sign-up',
    description:
      'Everything works straight from this page with client-side code—no extensions, no accounts, and no tracking cookies.',
  },
];

export const ABOUT_TECHNIQUE_COPY = {
  heading: 'About the Pomodoro Technique',
  intro: [
    'University student Francesco Cirillo developed the Pomodoro Technique in the late 1980s while looking for a simple way to finish readings without losing steam. He grabbed a tomato-shaped kitchen timer (pomodoro is Italian for tomato) and discovered that racing a short, visible countdown made starting far easier than facing an open-ended study marathon.',
    'The classic pattern alternates 25 minutes of focused effort with 5 minutes of rest, followed by a longer 15- to 30-minute break after four completed sprints. Short deadlines create healthy urgency, while guaranteed breaks prevent mental drift and help you keep a consistent pace from morning through evening.',
  ],
  focusSprintHeading: 'The focus sprint',
  focusSprintBody:
    'Pick a single goal before pressing Start—finishing a worksheet, outlining a section, or debugging one function. While the focus ring shrinks, mute pings and park unrelated thoughts on a scratchpad so they wait until the chime. Protecting one modest window of uninterrupted attention beats juggling three tasks at once.',
  breakHeading: 'The break',
  breakBody:
    'Treat every break as part of the method rather than an optional reward. Look away from screens, move your shoulders, grab a drink, or walk down the hall for a few minutes. Long breaks after four sprints give your mind deeper recovery time so the next cycle starts with steady energy instead of fatigue.',
} as const;

export const USE_CASES_LIST: readonly UseCaseItem[] = [
  {
    id: 'studying',
    title: 'Studying and exam prep',
    body: 'Chunk textbook chapters, flashcards, and practice problems into back-to-back sprints so material stays digestible. Alternating active recall with brief pauses makes long review sessions feel manageable and keeps late-night cramming more structured.',
  },
  {
    id: 'deep-work',
    title: 'Deep work and writing',
    body: 'Drafting essays, code, or design docs goes faster when you separate creation from editing. Dedicate one sprint to putting words on the page without perfectionism, take a short breather, and use the following block to polish.',
  },
  {
    id: 'procrastination',
    title: 'Beating procrastination',
    body: 'Getting started is often the steepest hill. Committing to just one short sprint—or even lowering the focus timer to 10 minutes—reduces friction enough to begin, and finishing a single round builds momentum for the next.',
  },
  {
    id: 'adhd-focus',
    title: 'Structured pacing with ADHD',
    body: 'While a timer is not a medical treatment, many people who find time slippery appreciate having an external countdown with clear start and stop cues. Customizable intervals let you experiment with shorter bursts or longer wind-downs until a rhythm feels comfortable.',
  },
  {
    id: 'time-tracking',
    title: 'Work and time tracking',
    body: 'Use the daily completed-sprint counter as a lightweight gauge of how much focused effort a project actually takes. Reviewing how many rounds a task needs over a week helps you plan future schedules with more realistic estimates.',
  },
];

export const MORE_TOOLS_LIST: readonly ToolCardItem[] = [
  {
    id: 'stopwatch',
    title: 'Stopwatch',
    description:
      'Measure open-ended practice sessions, coding drills, or presentation rehearsals with crisp lap timing.',
    href: '#more-tools',
    status: 'Coming soon',
  },
  {
    id: 'countdown',
    title: 'Countdown Timer',
    description:
      'Set a single flexible countdown for classroom activities, baking, quick stretches, or timed quizzes.',
    href: '#more-tools',
    status: 'Coming soon',
  },
  {
    id: 'duration-calc',
    title: 'Time-Duration Calculator',
    description:
      'Quickly add up hours and minutes between two timestamps when planning study blocks or shift schedules.',
    href: '#more-tools',
    status: 'Coming soon',
  },
];

export const FAQ_LIST: readonly FaqItem[] = [
  {
    id: 'what-is-pomodoro',
    question: 'What is the Pomodoro Technique?',
    answer:
      'It is a time-management method created by Francesco Cirillo in the late 1980s. You work on a single task for a timed interval—traditionally 25 minutes—take a 5-minute break, and enjoy a longer break after completing four rounds.',
  },
  {
    id: 'customize-timer',
    question: 'Can I customize the timer?',
    answer:
      'Yes. Open the Settings disclosure beneath the main buttons to adjust focus length (1–180 minutes), short break length (1–60 minutes), long break length (1–120 minutes), and the number of sessions before a long break (2–12).',
  },
  {
    id: 'background-reload',
    question: 'Does it keep running in a background tab or after a reload?',
    answer:
      'Yes. Instead of decrementing a counter every tick, the timer saves a target end timestamp. Even when browsers throttle inactive tabs or you refresh mid-sprint, the clock recalculates the true wall-clock time remaining. If the end time passes while closed, the next reload advances cleanly to idle.',
  },
  {
    id: 'is-it-free',
    question: 'Is it free?',
    answer:
      'Completely free. There are no paywalls, accounts, subscriptions, or ad banners. Everything runs locally inside your web browser.',
  },
  {
    id: 'sound-notifications',
    question: 'How do sound and notifications work?',
    answer:
      'Sound uses the built-in Web Audio API to play a soft two-note chime when a phase ends—no MP3 download required. Turning on Notify asks your browser for notification permission so alerts can appear even when you are working in another window.',
  },
  {
    id: 'auto-start-meaning',
    question: 'What does auto-start do?',
    answer:
      'When Auto-start is switched on, the timer automatically launches the next break or focus sprint the moment the current phase hits 00:00. Leave it off if you prefer to press Start manually after stepping back to your desk.',
  },
  {
    id: 'why-25-minutes',
    question: 'Why 25 minutes?',
    answer:
      'Twenty-five minutes is short enough to feel approachable while long enough to make tangible progress on real work. It is a starting baseline rather than a strict rule—feel free to try 15/3 for quick chores or 50/10 for deep reading.',
  },
  {
    id: 'stopwatch-vs-pomodoro',
    question: 'Stopwatch vs Pomodoro timer?',
    answer:
      'A stopwatch counts upward to measure how long something took without interrupting you. A Pomodoro timer counts downward with built-in break intervals, nudging you to stop, recover, and protect steady attention across multiple rounds.',
  },
  {
    id: 'track-work-hours',
    question: 'Can it track work hours?',
    answer:
      'It gives you a simple daily count of completed focus sprints stored in your browser. Multiply that count by your sprint length for a quick estimate of focused time—great for lightweight reflection without heavy timesheets.',
  },
  {
    id: 'work-on-mobile',
    question: 'Does it work on mobile?',
    answer:
      'Yes. The layout adapts down to 320px phone screens with large tap targets, tabular numerals that stay steady, and optional Keep-awake support on browsers that allow the Screen Wake Lock API.',
  },
];

export function buildWebApplicationJsonLd(origin: string) {
  const url = `${origin}${POMODORO_SEO.canonicalPath}`;
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: `${BRAND_NAME} – Free Pomodoro Timer`,
    url,
    description: POMODORO_SEO.description,
    applicationCategory: 'ProductivityApplication',
    operatingSystem: 'Any',
    browserRequirements: 'Requires JavaScript',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
  };
}

export function buildFaqPageJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ_LIST.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}
