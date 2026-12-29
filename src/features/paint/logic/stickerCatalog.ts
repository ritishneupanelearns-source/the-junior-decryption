export interface StickerDefinition {
  id: string;
  label: string;
  title: string;
  defaultSize: number;
}

export const STICKER_CATALOG: readonly StickerDefinition[] = [
  { id: 'car-red', label: '🚗', title: 'Red Car', defaultSize: 88 },
  { id: 'car-blue', label: '🚙', title: 'Blue Car', defaultSize: 88 },
  { id: 'traffic-light', label: '🚦', title: 'Traffic Light', defaultSize: 82 },
  { id: 'sun', label: '☀️', title: 'Bright Sun', defaultSize: 76 },
  { id: 'cloud', label: '☁️', title: 'Fluffy Cloud', defaultSize: 82 },
  { id: 'tree', label: '🌳', title: 'Park Tree', defaultSize: 84 },
  { id: 'rocket', label: '🚀', title: 'Rocket', defaultSize: 80 },
  { id: 'star-badge', label: '⭐', title: 'Gold Star', defaultSize: 72 },
  { id: 'heart', label: '💜', title: 'Purple Heart', defaultSize: 70 },
  { id: 'trophy', label: '🏆', title: 'Trophy', defaultSize: 76 },
  { id: 'house', label: '🏠', title: 'House', defaultSize: 84 },
  { id: 'flag', label: '🏁', title: 'Finish Flag', defaultSize: 76 },
];

export function getStickerById(id: string): StickerDefinition {
  return STICKER_CATALOG.find((s) => s.id === id) ?? STICKER_CATALOG[0]!;
}
