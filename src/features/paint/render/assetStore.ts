const MAX_IMAGE_CACHE = 48;
const imageCache = new Map<string, HTMLImageElement>();

export function getCachedImage(
  dataUrl: string,
  onLoad?: () => void,
): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  const cached = imageCache.get(dataUrl);
  if (cached) return cached;

  const img = new Image();
  if (onLoad) {
    img.addEventListener('load', onLoad, { once: true });
  }
  img.src = dataUrl;
  if (imageCache.size >= MAX_IMAGE_CACHE) {
    const oldestKey = imageCache.keys().next().value;
    if (oldestKey !== undefined) {
      imageCache.delete(oldestKey);
    }
  }
  imageCache.set(dataUrl, img);
  return img;
}

export interface ImportedImageAsset {
  dataUrl: string;
  width: number;
  height: number;
  name: string;
}

const MAX_IMPORT_DIM = 420;
const MAX_STORED_DIM = 960;

/**
 * Loads a user-selected image file, scales down ultra-large photos so project files
 * stay lightweight, and returns a self-contained data URL + display dimensions.
 */
export async function loadImageFileAsset(file: File): Promise<ImportedImageAsset> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a PNG, JPG, GIF, WebP, or SVG image file.');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read the selected image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to load the selected image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('The image file could not be decoded.'));
    el.src = rawDataUrl;
  });

  const naturalW = Math.max(1, img.naturalWidth || 240);
  const naturalH = Math.max(1, img.naturalHeight || 240);

  let finalDataUrl = rawDataUrl;
  if (
    file.type !== 'image/svg+xml' &&
    (naturalW > MAX_STORED_DIM || naturalH > MAX_STORED_DIM)
  ) {
    const scale = Math.min(MAX_STORED_DIM / naturalW, MAX_STORED_DIM / naturalH);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(naturalW * scale);
    canvas.height = Math.round(naturalH * scale);
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      finalDataUrl = canvas.toDataURL('image/png');
    }
  }

  const displayScale = Math.min(1, MAX_IMPORT_DIM / Math.max(naturalW, naturalH));
  return {
    dataUrl: finalDataUrl,
    width: Math.max(32, Math.round(naturalW * displayScale)),
    height: Math.max(32, Math.round(naturalH * displayScale)),
    name: file.name.replace(/\.[^.]+$/, '') || 'Imported Image',
  };
}

function drawCarSticker(
  ctx: CanvasRenderingContext2D,
  size: number,
  bodyColor: string,
  roofColor: string,
): void {
  const s = size / 88;
  ctx.save();
  ctx.scale(s, s);
  // Car body
  ctx.fillStyle = bodyColor;
  ctx.strokeStyle = '#21103d';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-36, -6, 72, 24, 9);
  ctx.fill();
  ctx.stroke();

  // Cabin roof
  ctx.fillStyle = roofColor;
  ctx.beginPath();
  ctx.moveTo(-22, -6);
  ctx.lineTo(-12, -24);
  ctx.lineTo(14, -24);
  ctx.lineTo(24, -6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Windows
  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath();
  ctx.roundRect(-16, -20, 14, 11, 3);
  ctx.roundRect(2, -20, 14, 11, 3);
  ctx.fill();

  // Headlight
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(31, 4, 4, 0, Math.PI * 2);
  ctx.fill();

  // Wheels
  for (const wx of [-20, 20]) {
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(wx, 18, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(wx, 18, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawTrafficLightSticker(ctx: CanvasRenderingContext2D, size: number): void {
  const s = size / 82;
  ctx.save();
  ctx.scale(s, s);
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-14, -36, 28, 66, 9);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#475569';
  ctx.fillRect(-4, 30, 8, 12);

  const lights: [number, string][] = [
    [-21, '#ef4444'],
    [-3, '#f59e0b'],
    [15, '#22c55e'],
  ];
  for (const [ly, color] of lights) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, ly, 6.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

const STICKER_DRAWERS: Record<
  string,
  (ctx: CanvasRenderingContext2D, size: number, fallbackLabel: string) => void
> = {
  'car-red': (ctx, size) => drawCarSticker(ctx, size, '#ef4444', '#f87171'),
  'car-blue': (ctx, size) => drawCarSticker(ctx, size, '#3b82f6', '#60a5fa'),
  'traffic-light': (ctx, size) => drawTrafficLightSticker(ctx, size),
  sun: (ctx, size) => {
    const r = size * 0.28;
    ctx.save();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = Math.max(2.5, size * 0.05);
    ctx.lineCap = 'round';
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (r * 1.25), Math.sin(a) * (r * 1.25));
      ctx.lineTo(Math.cos(a) * (r * 1.65), Math.sin(a) * (r * 1.65));
      ctx.stroke();
    }
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  },
  cloud: (ctx, size) => {
    const s = size / 82;
    ctx.save();
    ctx.scale(s, s);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-14, 4, 14, Math.PI * 0.5, Math.PI * 1.5);
    ctx.arc(-2, -8, 16, Math.PI * 1.0, Math.PI * 1.85);
    ctx.arc(16, -2, 13, Math.PI * 1.35, Math.PI * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  },
  tree: (ctx, size) => {
    const s = size / 84;
    ctx.save();
    ctx.scale(s, s);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(-6, 8, 12, 26);
    ctx.fillStyle = '#22c55e';
    ctx.strokeStyle = '#15803d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -10, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  },
};

export function drawStickerVector(
  ctx: CanvasRenderingContext2D,
  stickerId: string,
  size: number,
  fallbackLabel: string,
): void {
  const customDrawer = STICKER_DRAWERS[stickerId];
  if (customDrawer) {
    customDrawer(ctx, size, fallbackLabel);
    return;
  }
  ctx.save();
  ctx.font = `${size * 0.82}px 'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(fallbackLabel, 0, 2);
  ctx.restore();
}
