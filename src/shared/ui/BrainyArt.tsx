import type { CSSProperties } from 'react';
import { BRAINY_ASSETS, type BrainyAssetKey } from '../assets/brainyAssets';

interface BrainyArtProps {
  asset: BrainyAssetKey;
  alt?: string;
  decorative?: boolean;
  priority?: boolean;
  className?: string;
  style?: CSSProperties;
}

/**
 * Renders an approved, aspect-ratio-safe Brainy illustration with explicit intrinsic
 * dimensions to prevent layout shift. Decorative art automatically receives alt="".
 */
export function BrainyArt({
  asset,
  alt,
  decorative = false,
  priority = false,
  className,
  style,
}: BrainyArtProps) {
  const meta = BRAINY_ASSETS[asset];
  const resolvedAlt = decorative ? '' : (alt ?? meta.defaultAlt);

  return (
    <img
      src={meta.src}
      width={meta.width}
      height={meta.height}
      alt={resolvedAlt}
      aria-hidden={decorative || resolvedAlt === '' ? true : undefined}
      loading={priority ? 'eager' : 'lazy'}
      decoding={priority ? 'sync' : 'async'}
      fetchPriority={priority ? 'high' : undefined}
      draggable={false}
      className={className}
      style={{ objectFit: 'contain', ...style }}
    />
  );
}
