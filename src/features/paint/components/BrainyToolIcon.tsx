import type { BrainyPaintTool } from '../logic/brainyPaintLogic';

interface BrainyToolIconProps {
  tool: BrainyPaintTool;
  activeColor?: string;
  selected?: boolean;
}

/**
 * Hand-crafted, playful multi-color SVG art icons for Brainy Paint tools.
 * Gives every button character and instant visual meaning for young artists.
 */
export function BrainyToolIcon({
  tool,
  activeColor = '#0f7479',
  selected = false,
}: BrainyToolIconProps) {
  const ink = selected ? '#132a33' : '#192b3a';
  const swatch = activeColor.toUpperCase() === '#FFFFFF' ? '#7ccce5' : activeColor;

  switch (tool) {
    case 'pencil':
      return (
        <svg width="34" height="34" viewBox="0 0 36 36" aria-hidden="true">
          <path
            d="M23 5l8 8-15 15-9 2 2-9L23 5z"
            fill="#ffd23f"
            stroke={ink}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M21 7l8 8 2.5-2.5a3 3 0 0 0 0-4.2l-3.8-3.8a3 3 0 0 0-4.2 0L21 7z"
            fill="#f78fc3"
            stroke={ink}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M19.5 8.5l8 8" stroke="#e2e8f0" strokeWidth="3.2" />
          <path d="M7 30l4-1-3-3-1 4z" fill="#192b3a" />
        </svg>
      );

    case 'brush':
      return (
        <svg width="34" height="34" viewBox="0 0 36 36" aria-hidden="true">
          <path
            d="M27.5 4.5a3.2 3.2 0 0 1 4.5 4.5L18.5 22.5l-4.5-4.5L27.5 4.5z"
            fill="#c68b59"
            stroke={ink}
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <path
            d="M14 18l4.5 4.5-2.2 2.2-4.5-4.5L14 18z"
            fill="#d9e2ec"
            stroke={ink}
            strokeWidth="2"
          />
          <path
            d="M11.8 20.2c-4.4 0-5.8 4.4-7.8 8.3 4.6 1.5 11.2 1 12.3-4.6l-4.5-3.7z"
            fill={swatch}
            stroke={ink}
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <circle cx="9.2" cy="25.8" r="1.4" fill="#ffffff" opacity="0.7" />
        </svg>
      );

    case 'spray':
      return (
        <svg width="34" height="34" viewBox="0 0 36 36" aria-hidden="true">
          <rect
            x="10"
            y="12"
            width="13"
            height="19"
            rx="3.5"
            fill={swatch}
            stroke={ink}
            strokeWidth="2.3"
          />
          <rect
            x="12"
            y="17"
            width="9"
            height="7"
            rx="1.5"
            fill="#ffffff"
            opacity="0.85"
          />
          <rect
            x="13"
            y="7.5"
            width="7"
            height="4.5"
            rx="1.5"
            fill="#e2e8f0"
            stroke={ink}
            strokeWidth="2.1"
          />
          <circle cx="27" cy="6.5" r="2" fill="#ef6062" />
          <circle cx="31" cy="10.5" r="1.8" fill="#ffd23f" />
          <circle cx="27" cy="13.5" r="1.6" fill="#7ccce5" />
          <circle cx="32" cy="5.5" r="1.3" fill="#4caf50" />
          <circle cx="25.5" cy="10" r="1.3" fill="#8e6bab" />
        </svg>
      );

    case 'pen':
      return (
        <svg width="34" height="34" viewBox="0 0 36 36" aria-hidden="true">
          {/* Bezier tangent line & handles */}
          <line
            x1="5"
            y1="10"
            x2="31"
            y2="10"
            stroke="#0f7479"
            strokeWidth="2"
            strokeDasharray="3 2"
          />
          <circle cx="5" cy="10" r="3" fill="#ffffff" stroke="#0f7479" strokeWidth="2" />
          <circle cx="31" cy="10" r="3" fill="#ffffff" stroke="#0f7479" strokeWidth="2" />
          {/* Nib body */}
          <path
            d="M18 10l9 14-4.5 7h-9L9 24l9-14z"
            fill="#ffd23f"
            stroke={ink}
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <line x1="18" y1="10" x2="18" y2="21" stroke={ink} strokeWidth="2.2" />
          <circle cx="18" cy="22" r="2.6" fill={ink} />
        </svg>
      );

    case 'eraser':
      return (
        <svg width="34" height="34" viewBox="0 0 36 36" aria-hidden="true">
          <path
            d="M21 6l9 9-12.5 12.5a3 3 0 0 1-4.2 0L6.5 20.7a3 3 0 0 1 0-4.2L21 6z"
            fill="#f78fc3"
            stroke={ink}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M12.5 14.5l9 9-4 4a3 3 0 0 1-4.2 0l-6.8-6.8a3 3 0 0 1 0-4.2l6-2z"
            fill="#ffffff"
            stroke={ink}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <line
            x1="15"
            y1="29.5"
            x2="31"
            y2="29.5"
            stroke={ink}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'fill':
      return (
        <svg width="34" height="34" viewBox="0 0 36 36" aria-hidden="true">
          <path
            d="M16 7l10 10-8.5 8.5a3 3 0 0 1-4.2 0L6.5 18.7a3 3 0 0 1 0-4.2L16 7z"
            fill="#7ccce5"
            stroke={ink}
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <path d="M13 10L9.5 6.5" stroke={ink} strokeWidth="2.5" strokeLinecap="round" />
          <path
            d="M28.5 18.5c2.6 4 4.2 6.2 4.2 8.2a4.2 4.2 0 1 1-8.4 0c0-2 1.6-4.2 4.2-8.2z"
            fill={swatch}
            stroke={ink}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'picker':
      return (
        <svg width="34" height="34" viewBox="0 0 36 36" aria-hidden="true">
          <path
            d="M21 6.5l8.5 8.5-3.2 3.2-8.5-8.5 3.2-3.2z"
            fill="#ef6062"
            stroke={ink}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M18 11.5l6.5 6.5L13 29.5l-6.5 1.2 1.2-6.5L18 11.5z"
            fill="#ffffff"
            stroke={ink}
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <circle cx="9.5" cy="27.5" r="2.2" fill={swatch} />
          <circle cx="29" cy="26" r="4.5" fill={swatch} stroke={ink} strokeWidth="2" />
        </svg>
      );

    case 'zoom':
      return (
        <svg width="34" height="34" viewBox="0 0 36 36" aria-hidden="true">
          <line
            x1="21.5"
            y1="21.5"
            x2="30.5"
            y2="30.5"
            stroke="#c68b59"
            strokeWidth="5.2"
            strokeLinecap="round"
          />
          <circle
            cx="15.5"
            cy="15.5"
            r="9.5"
            fill="#d9f3fa"
            stroke={ink}
            strokeWidth="2.5"
          />
          <path
            d="M11 12.5a5 5 0 0 1 5-3.2"
            stroke="#ffffff"
            strokeWidth="2.5"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M15.5 11.5v8M11.5 15.5h8"
            stroke={ink}
            strokeWidth="2.3"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'lasso':
      return (
        <svg width="34" height="34" viewBox="0 0 36 36" aria-hidden="true">
          <ellipse
            cx="18"
            cy="15"
            rx="12"
            ry="8.5"
            fill="#fdebbd"
            stroke={ink}
            strokeWidth="2.4"
            strokeDasharray="4 2.5"
          />
          <circle cx="14" cy="23.5" r="2.8" fill="#ffd23f" stroke={ink} strokeWidth="2" />
          <path
            d="M14 26c-1 3.5-4.5 5-7 4"
            stroke={ink}
            strokeWidth="2.4"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      );

    case 'select':
      return (
        <svg width="34" height="34" viewBox="0 0 36 36" aria-hidden="true">
          <rect
            x="6"
            y="6"
            width="20"
            height="20"
            rx="3.5"
            fill="#e3f4fa"
            stroke={ink}
            strokeWidth="2.3"
            strokeDasharray="4 3"
          />
          <path
            d="M18 17l12 5-5 2-2 5-5-12z"
            fill="#ffd23f"
            stroke={ink}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'words':
      return (
        <svg width="34" height="34" viewBox="0 0 36 36" aria-hidden="true">
          <rect
            x="4.5"
            y="5.5"
            width="27"
            height="25"
            rx="6"
            fill="#f2ecf8"
            stroke={ink}
            strokeWidth="2.3"
          />
          <path
            d="M11 25l7-15 7 15M13.5 20.5h9"
            stroke={swatch}
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </svg>
      );

    case 'line':
      return (
        <svg width="34" height="34" viewBox="0 0 36 36" aria-hidden="true">
          <line
            x1="8"
            y1="28"
            x2="28"
            y2="8"
            stroke={swatch}
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <circle cx="8" cy="28" r="3.4" fill="#ffd23f" stroke={ink} strokeWidth="2" />
          <circle cx="28" cy="8" r="3.4" fill="#ffd23f" stroke={ink} strokeWidth="2" />
        </svg>
      );

    case 'curve':
      return (
        <svg width="34" height="34" viewBox="0 0 36 36" aria-hidden="true">
          <path
            d="M6 27C10 6 26 6 30 27"
            stroke={swatch}
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
          />
          <circle cx="6" cy="27" r="3" fill="#ffffff" stroke={ink} strokeWidth="2" />
          <circle cx="30" cy="27" r="3" fill="#ffffff" stroke={ink} strokeWidth="2" />
          <circle cx="18" cy="11" r="3.2" fill="#f78fc3" stroke={ink} strokeWidth="2" />
        </svg>
      );

    case 'square':
      return (
        <svg width="34" height="34" viewBox="0 0 36 36" aria-hidden="true">
          <rect
            x="6.5"
            y="6.5"
            width="23"
            height="23"
            rx="2"
            fill="#ffd3b0"
            stroke={ink}
            strokeWidth="2.6"
          />
        </svg>
      );

    case 'round':
      return (
        <svg width="34" height="34" viewBox="0 0 36 36" aria-hidden="true">
          <rect
            x="6.5"
            y="6.5"
            width="23"
            height="23"
            rx="8.5"
            fill="#a8e063"
            stroke={ink}
            strokeWidth="2.6"
          />
        </svg>
      );

    case 'circle':
      return (
        <svg width="34" height="34" viewBox="0 0 36 36" aria-hidden="true">
          <circle cx="18" cy="18" r="12" fill="#7ccce5" stroke={ink} strokeWidth="2.6" />
          <path
            d="M12.5 13a6 6 0 0 1 5.5-3.4"
            stroke="#ffffff"
            strokeWidth="2.4"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      );

    case 'triangle':
      return (
        <svg width="34" height="34" viewBox="0 0 36 36" aria-hidden="true">
          <path
            d="M18 6l13 23H5L18 6z"
            fill="#f78fc3"
            stroke={ink}
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'corners':
      return (
        <svg width="34" height="34" viewBox="0 0 36 36" aria-hidden="true">
          <path
            d="M18 5l12 9-4.5 15h-15L6 14 18 5z"
            fill="#fdebbd"
            stroke={ink}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="18" cy="5" r="2.8" fill="#ef6062" stroke={ink} strokeWidth="1.5" />
          <circle cx="30" cy="14" r="2.5" fill="#ffd23f" stroke={ink} strokeWidth="1.5" />
          <circle cx="6" cy="14" r="2.5" fill="#ffd23f" stroke={ink} strokeWidth="1.5" />
        </svg>
      );

    case 'star':
      return (
        <svg width="34" height="34" viewBox="0 0 36 36" aria-hidden="true">
          <path
            d="M18 4.5l4.1 8.4 9.2 1.3-6.7 6.5 1.6 9.1L18 25.4l-8.2 4.4 1.6-9.1-6.7-6.5 9.2-1.3L18 4.5z"
            fill="#ffd23f"
            stroke={ink}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <circle cx="15.5" cy="14.5" r="1.5" fill="#fff8d6" />
        </svg>
      );
  }
}
