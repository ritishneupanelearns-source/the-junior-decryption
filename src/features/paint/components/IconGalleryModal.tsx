import { createElement, useMemo, useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { icons } from 'lucide-react';
import styles from './IconGalleryModal.module.css';

interface IconGalleryModalProps {
  strokeColor: string;
  onSelectIcon: (name: string, svgMarkup: string) => void;
  onClose: () => void;
}

const QUICK_FILTERS = [
  { id: 'all', label: 'All Icons', terms: [] },
  {
    id: 'arrows',
    label: 'Arrows',
    terms: ['arrow', 'chevron', 'move', 'corner', 'undo', 'redo', 'refresh'],
  },
  {
    id: 'transport',
    label: 'Cars & Travel',
    terms: ['car', 'bus', 'bike', 'train', 'plane', 'rocket', 'ship', 'map', 'traffic'],
  },
  {
    id: 'nature',
    label: 'Nature',
    terms: ['sun', 'moon', 'cloud', 'tree', 'leaf', 'flower', 'star', 'flame', 'water'],
  },
  {
    id: 'faces',
    label: 'Faces & Fun',
    terms: ['smile', 'laugh', 'heart', 'trophy', 'crown', 'sparkles', 'music', 'game'],
  },
  {
    id: 'shapes',
    label: 'Shapes',
    terms: ['circle', 'square', 'triangle', 'hexagon', 'pentagon', 'octagon', 'diamond'],
  },
] as const;

const PAGE_SIZE = 72;
const ALL_ICON_ENTRIES = Object.entries(icons);

export function IconGalleryModal({
  strokeColor,
  onSelectIcon,
  onClose,
}: IconGalleryModalProps) {
  const [query, setQuery] = useState('');
  const [filterId, setFilterId] = useState<string>('all');
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const activeFilter = QUICK_FILTERS.find((f) => f.id === filterId);
    const terms = activeFilter?.terms ?? [];

    return ALL_ICON_ENTRIES.filter(([name]) => {
      const lower = name.toLowerCase();
      if (q && !lower.includes(q)) return false;
      if (terms.length > 0 && !terms.some((t) => lower.includes(t))) return false;
      return true;
    });
  }, [filterId, query]);

  const shown = filtered.slice(0, visibleLimit);

  function handlePickIcon(name: string) {
    const Component = icons[name as keyof typeof icons];
    if (!Component) return;
    const rawSvg = renderToStaticMarkup(
      createElement(Component, { size: 48, strokeWidth: 2, color: 'currentColor' }),
    );
    const withXmlns = rawSvg.includes('xmlns=')
      ? rawSvg
      : rawSvg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
    onSelectIcon(name, withXmlns);
    onClose();
  }

  return (
    <div
      className={styles.backdrop}
      role="dialog"
      aria-modal="true"
      aria-label="Vector Icon Gallery"
    >
      <div className={`squircle-card ${styles.modal}`}>
        <div className={styles.header}>
          <div>
            <h2 className={styles.title}>
              Vector Icon Gallery ({ALL_ICON_ENTRIES.length} icons)
            </h2>
            <p className={styles.sub}>
              Click any icon to stamp it on canvas as a colorable, animatable layer!
            </p>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Close icon gallery"
          >
            Done
          </button>
        </div>

        <div className={styles.controlsRow}>
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisibleLimit(PAGE_SIZE);
            }}
            placeholder="Search icons (e.g. car, rocket, heart, ghost, home...)"
            aria-label="Search icon gallery"
            className={styles.searchInput}
          />
          <div className={styles.filterPills}>
            {QUICK_FILTERS.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`${styles.filterBtn} ${
                  filterId === cat.id ? styles.filterBtnActive : ''
                }`}
                onClick={() => {
                  setFilterId(cat.id);
                  setVisibleLimit(PAGE_SIZE);
                }}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.gridScroll}>
          {shown.length === 0 ? (
            <p className={styles.emptyMsg}>No icons matched &ldquo;{query}&rdquo;.</p>
          ) : (
            <div className={styles.iconGrid}>
              {shown.map(([name, Comp]) => (
                <button
                  key={name}
                  type="button"
                  className={styles.iconCard}
                  onClick={() => handlePickIcon(name)}
                  title={`Stamp ${name}`}
                  aria-label={`Stamp icon ${name}`}
                >
                  <span style={{ color: strokeColor }} aria-hidden="true">
                    {createElement(Comp, { size: 24, strokeWidth: 2 })}
                  </span>
                  <span className={styles.iconLabel}>{name}</span>
                </button>
              ))}
            </div>
          )}

          {shown.length < filtered.length ? (
            <button
              type="button"
              className={styles.loadMoreBtn}
              onClick={() => setVisibleLimit((prev) => prev + PAGE_SIZE)}
            >
              Show More ({filtered.length - shown.length} remaining)
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
