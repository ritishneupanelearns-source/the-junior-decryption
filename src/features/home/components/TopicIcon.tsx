import type { JSX } from 'react';
import type { ModuleIconId } from '../../../app/moduleRegistry';

const ICON_RENDERERS: Record<ModuleIconId, () => JSX.Element> = {
  binary: () => (
    <svg viewBox="0 0 96 64" width="96" height="64" aria-hidden="true">
      <rect x="4" y="8" width="42" height="48" rx="14" fill="#21103d" />
      <text
        x="25"
        y="30"
        textAnchor="middle"
        fill="#22c55e"
        fontSize="16"
        fontWeight="800"
        fontFamily="monospace"
      >
        01
      </text>
      <text
        x="25"
        y="47"
        textAnchor="middle"
        fill="#dfd0fe"
        fontSize="13"
        fontWeight="800"
        fontFamily="monospace"
      >
        10
      </text>
      <path
        d="M50 32 H61 M57 26 L63 32 L57 38"
        stroke="#8347e5"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <rect x="65" y="12" width="27" height="40" rx="12" fill="#8347e5" />
      <text
        x="78.5"
        y="38"
        textAnchor="middle"
        fill="#ffffff"
        fontSize="20"
        fontWeight="900"
        fontFamily="monospace"
      >
        6
      </text>
    </svg>
  ),
  morse: () => (
    <svg viewBox="0 0 96 64" width="96" height="64" aria-hidden="true">
      <circle cx="20" cy="32" r="9" fill="#8347e5" />
      <rect x="36" y="24" width="28" height="16" rx="8" fill="#4f2791" />
      <circle cx="77" cy="32" r="9" fill="#8347e5" />
    </svg>
  ),
  'password-labs': () => (
    <svg viewBox="0 0 96 64" width="96" height="64" aria-hidden="true">
      <path
        d="M48 8 L72 16 V32 C72 46 61 54 48 58 C35 54 24 46 24 32 V16 Z"
        fill="#21103d"
        stroke="#8347e5"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <rect x="37" y="29" width="22" height="16" rx="5" fill="#8347e5" />
      <path
        d="M42 29 V24 A6 6 0 0 1 54 24 V29"
        fill="none"
        stroke="#dfd0fe"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <circle cx="48" cy="37" r="2.5" fill="#22c55e" />
    </svg>
  ),
  'clock-compass': () => (
    <svg viewBox="0 0 96 64" width="96" height="64" aria-hidden="true">
      <circle cx="48" cy="32" r="24" fill="#dfd0fe" stroke="#6b35c4" strokeWidth="4" />
      <line
        x1="48"
        y1="32"
        x2="48"
        y2="18"
        stroke="#21103d"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <line
        x1="48"
        y1="32"
        x2="60"
        y2="36"
        stroke="#8347e5"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </svg>
  ),
  'logic-gates': () => (
    <svg viewBox="0 0 96 64" width="96" height="64" aria-hidden="true">
      <path d="M24 14 H50 A18 18 0 0 1 50 50 H24 Z" fill="#8347e5" />
    </svg>
  ),
  typing: () => (
    <svg viewBox="0 0 96 64" width="96" height="64" aria-hidden="true">
      <rect
        x="14"
        y="16"
        width="68"
        height="32"
        rx="10"
        fill="#dfd0fe"
        stroke="#6b35c4"
        strokeWidth="3"
      />
    </svg>
  ),
  'paint-studio': () => (
    <svg viewBox="0 0 96 64" width="96" height="64" aria-hidden="true">
      <rect
        x="14"
        y="10"
        width="68"
        height="44"
        rx="12"
        fill="#21103d"
        stroke="#8347e5"
        strokeWidth="3"
      />
      <path
        d="M24 42 Q40 16 58 34 T74 22"
        fill="none"
        stroke="#f59e0b"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <circle cx="74" cy="22" r="5" fill="#22c55e" />
    </svg>
  ),
  'pomodoro-timer': () => (
    <svg viewBox="0 0 96 64" width="96" height="64" aria-hidden="true">
      <rect
        x="20"
        y="6"
        width="56"
        height="52"
        rx="18"
        fill="#fff5f2"
        stroke="#c84327"
        strokeWidth="3"
      />
      <circle cx="48" cy="34" r="16" fill="none" stroke="#f3c8be" strokeWidth="4" />
      <path
        d="M48 18 A16 16 0 1 1 33.5 40.5"
        fill="none"
        stroke="#c84327"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M48 27 V34 L53 37"
        fill="none"
        stroke="#21103d"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line
        x1="42"
        y1="12"
        x2="54"
        y2="12"
        stroke="#c84327"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </svg>
  ),
};

export function TopicIcon({ icon }: { icon: ModuleIconId }) {
  return ICON_RENDERERS[icon]();
}
