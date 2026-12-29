import type { JSX } from 'react';
import {
  Cloud,
  Eraser,
  MessageCircle,
  PaintBucket,
  PenTool,
  Shapes,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { ToolPanelItemId } from '../logic/toolRegistry';

const ICON_MAP: Record<ToolPanelItemId, () => JSX.Element> = {
  brush: () => (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        d="M18 3 L21 6 L10 17 L7 14 Z M6 15 C4 15 3 17 3 19 C3 20 2 21 2 21 C5 21 8 20 8 17 Z"
        fill="currentColor"
      />
    </svg>
  ),
  pencil: () => (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        d="M4 20 L8.5 19 L19.5 8 L16 4.5 L5 15.5 Z M14.5 6 L18 9.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  pen: () => <PenTool size={20} strokeWidth={2.1} aria-hidden="true" />,
  'precision-eraser': () => <Eraser size={20} strokeWidth={2.1} aria-hidden="true" />,
  eraser: () => <Trash2 size={20} strokeWidth={2.1} aria-hidden="true" />,
  fill: () => <PaintBucket size={20} strokeWidth={2.1} aria-hidden="true" />,
  eyedropper: () => (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        d="M19 5 C20 6 20 7.5 19 8.5 L15.5 12 L17 13.5 L15.5 15 L14 13.5 L8 19.5 L4.5 19.5 L4.5 16 L10.5 10 L9 8.5 L10.5 7 L12 8.5 L15.5 5 C16.5 4 18 4 19 5 Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  line: () => (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <line
        x1="4"
        y1="19"
        x2="20"
        y2="5"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </svg>
  ),
  arrow: () => (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        d="M4 18 L19 5 M12 5 H19 V12"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  rect: () => (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <rect
        x="4"
        y="6"
        width="16"
        height="12"
        rx="2.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.3"
      />
    </svg>
  ),
  circle: () => (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <circle
        cx="12"
        cy="12"
        r="7.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.3"
      />
    </svg>
  ),
  star: () => (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        d="M12 3.5 L14.6 8.8 L20.5 9.6 L16.2 13.7 L17.3 19.5 L12 16.7 L6.7 19.5 L7.8 13.7 L3.5 9.6 L9.4 8.8 Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  ),
  polygon: () => (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <polygon
        points="12,3.5 19.5,8 19.5,16 12,20.5 4.5,16 4.5,8"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
    </svg>
  ),
  'speech-bubble': () => <MessageCircle size={20} strokeWidth={2.1} aria-hidden="true" />,
  'thought-bubble': () => <Cloud size={20} strokeWidth={2.1} aria-hidden="true" />,
  burst: () => <Sparkles size={20} strokeWidth={2.1} aria-hidden="true" />,
  'icon-stamp': () => <Shapes size={20} strokeWidth={2.1} aria-hidden="true" />,
  select: () => (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path d="M5 3 L19 12 L12 14 L15 20 L12 21 L9 15 L5 18 Z" fill="currentColor" />
    </svg>
  ),
  lasso: () => (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <ellipse
        cx="12"
        cy="10"
        rx="7.5"
        ry="5.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeDasharray="3.5 2.5"
      />
      <circle cx="9" cy="15.5" r="2" fill="currentColor" />
      <path d="M9 17.5 Q11 21 15 20" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  ),
  move: () => (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        d="M12 3 V21 M3 12 H21 M12 3 L9.5 5.5 M12 3 L14.5 5.5 M12 21 L9.5 18.5 M12 21 L14.5 18.5 M3 12 L5.5 9.5 M3 12 L5.5 14.5 M21 12 L18.5 9.5 M21 12 L18.5 14.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  ),
  resize: () => (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        d="M15 4 H20 V9 M9 20 H4 V15 M20 4 L14 10 M4 20 L10 14"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  rotate: () => (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        d="M19 8 A7.5 7.5 0 1 0 19.5 15 M19 4 V9 H14"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  duplicate: () => (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <rect
        x="8"
        y="8"
        width="11"
        height="11"
        rx="2"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M15 8 V6 A2 2 0 0 0 13 4 H6 A2 2 0 0 0 4 6 V13 A2 2 0 0 0 6 15 H8"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
    </svg>
  ),
  group: () => (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <rect
        x="3.5"
        y="3.5"
        width="17"
        height="17"
        rx="3"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeDasharray="3 2"
      />
      <rect x="7" y="7" width="5" height="5" rx="1" fill="currentColor" />
      <circle cx="14.5" cy="14.5" r="3" fill="currentColor" />
    </svg>
  ),
  ungroup: () => (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <rect
        x="4"
        y="4"
        width="7"
        height="7"
        rx="1.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <circle
        cx="16.5"
        cy="16.5"
        r="3.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M13 6 H18 V11 M11 18 H6 V13"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  ),
  hand: () => (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        d="M8 12 V5 A1.5 1.5 0 0 1 11 5 V10 M11 10 V4 A1.5 1.5 0 0 1 14 4 V10 M14 10 V5.5 A1.5 1.5 0 0 1 17 5.5 V12 M17 11 V8 A1.5 1.5 0 0 1 20 8 V15 C20 18.5 17 21 13 21 C9.5 21 7 19 6 15.5 L4.5 12.5 A1.5 1.5 0 0 1 7 11 Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  text: () => (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        d="M5 6 H19 M12 6 V19 M9 19 H15"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  ),
  sticker: () => (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="9.2" cy="10" r="1.2" fill="currentColor" />
      <circle cx="14.8" cy="10" r="1.2" fill="currentColor" />
      <path
        d="M8.8 14 Q12 17 15.2 14"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  ),
  image: () => (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <rect
        x="3.5"
        y="4.5"
        width="17"
        height="15"
        rx="2.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <circle cx="8.5" cy="9.5" r="1.5" fill="currentColor" />
      <path
        d="M5 17 L10 12 L13.5 15 L16 12.5 L19 17"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  ),
  'rainbow-brush': () => (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        d="M4 17 A8 8 0 0 1 20 17"
        fill="none"
        stroke="#ef4444"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M6.8 17 A5.2 5.2 0 0 1 17.2 17"
        fill="none"
        stroke="#f59e0b"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M9.6 17 A2.4 2.4 0 0 1 14.4 17"
        fill="none"
        stroke="#22c55e"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  ),
  'glow-brush': () => (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        d="M12 3 L14.2 9.5 L21 12 L14.2 14.5 L12 21 L9.8 14.5 L3 12 L9.8 9.5 Z"
        fill="currentColor"
      />
    </svg>
  ),
  'dotted-brush': () => (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <circle cx="5" cy="15" r="2.2" fill="currentColor" />
      <circle cx="10.5" cy="10" r="2.2" fill="currentColor" />
      <circle cx="16" cy="14" r="2.2" fill="currentColor" />
      <circle cx="19.5" cy="7.5" r="2" fill="currentColor" />
    </svg>
  ),
};

export function ToolIconGraphic({ id }: { id: ToolPanelItemId }) {
  return ICON_MAP[id]();
}
