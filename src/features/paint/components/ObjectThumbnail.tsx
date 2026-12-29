import type { SceneObject } from '../logic/paintTypes';
import styles from './AnimationPanel.module.css';

interface ObjectThumbnailProps {
  object: SceneObject | undefined;
}

export function ObjectThumbnail({ object }: ObjectThumbnailProps) {
  if (!object) {
    return (
      <div className={styles.thumbBox} aria-hidden="true">
        ?
      </div>
    );
  }

  switch (object.type) {
    case 'stroke': {
      const pts = object.points;
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (const p of pts) {
        if (p.x < minX) minX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.x > maxX) maxX = p.x;
        if (p.y > maxY) maxY = p.y;
      }
      const w = Math.max(1, maxX - minX);
      const h = Math.max(1, maxY - minY);
      const pathD = pts
        .map((p, idx) => {
          const nx = 6 + ((p.x - minX) / w) * 24;
          const ny = 6 + ((p.y - minY) / h) * 24;
          return `${idx === 0 ? 'M' : 'L'}${nx.toFixed(1)} ${ny.toFixed(1)}`;
        })
        .join(' ');
      return (
        <div className={styles.thumbBox} aria-hidden="true">
          <svg viewBox="0 0 36 36" width="32" height="32">
            <path
              d={pathD || 'M8 18 L28 18'}
              fill="none"
              stroke={object.style.stroke}
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      );
    }
    case 'shape': {
      const fill = object.style.fill ?? 'none';
      const stroke = object.style.stroke;
      return (
        <div className={styles.thumbBox} aria-hidden="true">
          <svg viewBox="0 0 36 36" width="32" height="32">
            {object.shapeKind === 'circle' ? (
              <circle
                cx="18"
                cy="18"
                r="10"
                fill={fill}
                stroke={stroke}
                strokeWidth="2.5"
              />
            ) : object.shapeKind === 'line' || object.shapeKind === 'arrow' ? (
              <path
                d="M8 26 L28 10 M21 10 H28 V17"
                fill="none"
                stroke={stroke}
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            ) : object.shapeKind === 'star' ? (
              <path
                d="M18 6 L21.2 13.5 L29 14.3 L23 19.6 L24.8 27.5 L18 23.4 L11.2 27.5 L13 19.6 L7 14.3 L14.8 13.5 Z"
                fill={fill}
                stroke={stroke}
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
            ) : object.shapeKind === 'polygon' ? (
              <polygon
                points="18,6 28,12 28,24 18,30 8,24 8,12"
                fill={fill}
                stroke={stroke}
                strokeWidth="2.3"
              />
            ) : (
              <rect
                x="7"
                y="10"
                width="22"
                height="16"
                rx="3.5"
                fill={fill}
                stroke={stroke}
                strokeWidth="2.5"
              />
            )}
          </svg>
        </div>
      );
    }
    case 'text':
      return (
        <div
          className={styles.thumbBox}
          style={{ color: object.style.stroke }}
          aria-hidden="true"
        >
          <span className={styles.thumbText}>Aa</span>
        </div>
      );
    case 'sticker':
      return (
        <div className={styles.thumbBox} aria-hidden="true">
          <span className={styles.thumbEmoji}>{object.label}</span>
        </div>
      );
    case 'image':
      return (
        <div className={styles.thumbBox} aria-hidden="true">
          <img src={object.dataUrl} alt="" className={styles.thumbImg} />
        </div>
      );
    case 'fill-region':
      return (
        <div className={styles.thumbBox} aria-hidden="true">
          <img src={object.dataUrl} alt="" className={styles.thumbImg} />
        </div>
      );
    case 'icon':
      return (
        <div className={styles.thumbBox} aria-hidden="true">
          <img
            src={`data:image/svg+xml;utf8,${encodeURIComponent(
              object.svgMarkup.replace(/currentColor/g, object.style.stroke),
            )}`}
            alt=""
            className={styles.thumbImg}
          />
        </div>
      );
    case 'combined':
      return (
        <div className={styles.thumbBox} aria-hidden="true">
          <svg viewBox="0 0 36 36" width="32" height="32">
            <rect
              x="7"
              y="11"
              width="14"
              height="14"
              rx="3"
              fill={object.style.fill ?? '#7c3aed'}
              stroke={object.style.stroke}
              strokeWidth="1.8"
            />
            <circle
              cx="22"
              cy="17"
              r="7.5"
              fill={object.style.fill ?? '#f59e0b'}
              stroke={object.style.stroke}
              strokeWidth="1.8"
            />
          </svg>
        </div>
      );
    case 'group':
      return (
        <div className={styles.thumbBox} aria-hidden="true">
          <svg viewBox="0 0 36 36" width="32" height="32">
            <rect
              x="5"
              y="5"
              width="26"
              height="26"
              rx="5"
              fill="rgba(124,58,237,0.08)"
              stroke="#7c3aed"
              strokeWidth="1.8"
              strokeDasharray="3 2"
            />
            <circle cx="13" cy="14" r="4.5" fill="#ef4444" />
            <rect x="17" y="16" width="9" height="9" rx="2" fill="#3b82f6" />
          </svg>
        </div>
      );
  }
}
