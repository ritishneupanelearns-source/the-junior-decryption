import type { BrainyMood } from './brainyMascot';
import type { BrainyPaintTool } from './brainyPaintLogic';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface MeshFace {
  readonly verts: readonly Vec3[];
  readonly color: RgbColor;
  /** Emissive boost (0..1) for glowing visor accents, bulb, and chest screen. */
  readonly emissive?: number;
  /** Optional stroke alpha to subtly accentuate crisp low-poly bevels. */
  readonly edgeAlpha?: number;
}

export interface Transform {
  tx: number;
  ty: number;
  tz: number;
  rx: number;
  ry: number;
  rz: number;
  sx: number;
  sy: number;
  sz: number;
}

export interface Pose {
  rootY: number;
  rootRotY: number;
  rootRotZ: number;
  squashX: number;
  squashY: number;
  headRotX: number;
  headRotY: number;
  headRotZ: number;
  leftArmX: number;
  leftArmZ: number;
  rightArmX: number;
  rightArmZ: number;
  leftLegX: number;
  rightLegX: number;
  antennaLag: number;
  bulbColor: RgbColor;
  chestColor: RgbColor;
  eyeMode: 'normal' | 'happy' | 'curious' | 'star' | 'oops' | 'blink';
  /** 0..1 shadow scale inversely tied to jump height */
  shadowScale: number;
  /** Subtle visor eye pupil tracking (-1..1) */
  lookX: number;
  lookY: number;
}

const IDENTITY_TRANSFORM: Transform = {
  tx: 0,
  ty: 0,
  tz: 0,
  rx: 0,
  ry: 0,
  rz: 0,
  sx: 1,
  sy: 1,
  sz: 1,
};

function makeT(partial: Partial<Transform>): Transform {
  return { ...IDENTITY_TRANSFORM, ...partial };
}

function hex(h: string): RgbColor {
  const n = Number.parseInt(h.slice(1), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

const PALETTE = {
  skyBlue: hex('#4AA8E8'),
  deepBlue: hex('#2D7BC2'),
  white: hex('#F7FAFC'),
  cream: hex('#EAF1F6'),
  visor: hex('#162636'),
  teal: hex('#1BA2A8'),
  gold: hex('#FFD23F'),
  coral: hex('#FF7B89'),
  pink: hex('#F78FC3'),
  boot: hex('#2A6BB0'),
  bootSole: hex('#FFFFFF'),
  slate: hex('#6C8296'),
} as const;

function applyLocal(v: Vec3, t: Transform): Vec3 {
  let x = v.x * t.sx;
  let y = v.y * t.sy;
  let z = v.z * t.sz;

  // Rotate Z -> X -> Y (intuitive for articulated limbs & head tilt)
  if (t.rz !== 0) {
    const cz = Math.cos(t.rz);
    const sz = Math.sin(t.rz);
    const nx = x * cz - y * sz;
    y = x * sz + y * cz;
    x = nx;
  }
  if (t.rx !== 0) {
    const cx = Math.cos(t.rx);
    const sx = Math.sin(t.rx);
    const ny = y * cx - z * sx;
    z = y * sx + z * cx;
    y = ny;
  }
  if (t.ry !== 0) {
    const cy = Math.cos(t.ry);
    const sy = Math.sin(t.ry);
    const nx = x * cy + z * sy;
    z = -x * sy + z * cy;
    x = nx;
  }

  return { x: x + t.tx, y: y + t.ty, z: z + t.tz };
}

function transformFaces(faces: readonly MeshFace[], t: Transform): MeshFace[] {
  return faces.map((f) => ({
    ...f,
    verts: f.verts.map((v) => applyLocal(v, t)),
  }));
}

function makeBox(
  w: number,
  h: number,
  d: number,
  color: RgbColor,
  cx = 0,
  cy = 0,
  cz = 0,
  edgeAlpha = 0.08,
): MeshFace[] {
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const y0 = cy - h / 2;
  const y1 = cy + h / 2;
  const z0 = cz - d / 2;
  const z1 = cz + d / 2;

  const p = [
    { x: x0, y: y0, z: z1 }, // 0 front-bot-left
    { x: x1, y: y0, z: z1 }, // 1 front-bot-right
    { x: x1, y: y1, z: z1 }, // 2 front-top-right
    { x: x0, y: y1, z: z1 }, // 3 front-top-left
    { x: x0, y: y0, z: z0 }, // 4 back-bot-left
    { x: x1, y: y0, z: z0 }, // 5 back-bot-right
    { x: x1, y: y1, z: z0 }, // 6 back-top-right
    { x: x0, y: y1, z: z0 }, // 7 back-top-left
  ] as const;

  // Outward CCW winding (+Y up, +Z toward viewer)
  return [
    { verts: [p[0], p[1], p[2], p[3]], color, edgeAlpha }, // front
    { verts: [p[5], p[4], p[7], p[6]], color, edgeAlpha }, // back
    { verts: [p[4], p[0], p[3], p[7]], color, edgeAlpha }, // left
    { verts: [p[1], p[5], p[6], p[2]], color, edgeAlpha }, // right
    { verts: [p[3], p[2], p[6], p[7]], color, edgeAlpha }, // top
    { verts: [p[4], p[5], p[1], p[0]], color, edgeAlpha }, // bottom
  ];
}

/**
 * Low-poly tapered prism (great for limbs, neck, ear discs, antenna stalk).
 */
function makeCylinder(
  rTop: number,
  rBot: number,
  h: number,
  sides: number,
  color: RgbColor,
  cx = 0,
  cy = 0,
  cz = 0,
): MeshFace[] {
  const faces: MeshFace[] = [];
  const y0 = cy - h / 2;
  const y1 = cy + h / 2;
  const topRing: Vec3[] = [];
  const botRing: Vec3[] = [];

  for (let i = 0; i < sides; i += 1) {
    const a = (i / sides) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    topRing.push({ x: cx + ca * rTop, y: y1, z: cz + sa * rTop });
    botRing.push({ x: cx + ca * rBot, y: y0, z: cz + sa * rBot });
  }

  for (let i = 0; i < sides; i += 1) {
    const next = (i + 1) % sides;
    faces.push({
      verts: [botRing[next]!, botRing[i]!, topRing[i]!, topRing[next]!],
      color,
      edgeAlpha: 0.06,
    });
  }
  faces.push({ verts: [...topRing].reverse(), color, edgeAlpha: 0.06 });
  faces.push({ verts: botRing, color, edgeAlpha: 0.06 });
  return faces;
}

/**
 * Low-poly faceted gem/sphere (used for hands, shoulder joints, antenna bulb).
 */
function makeOctaSphere(
  rx: number,
  ry: number,
  rz: number,
  color: RgbColor,
  cx = 0,
  cy = 0,
  cz = 0,
  emissive = 0,
): MeshFace[] {
  const faces: MeshFace[] = [];
  const lat = 3;
  const lon = 6;
  const rings: Vec3[][] = [];

  for (let i = 1; i < lat; i += 1) {
    const phi = (i / lat) * Math.PI;
    const sp = Math.sin(phi);
    const cp = Math.cos(phi);
    const ring: Vec3[] = [];
    for (let j = 0; j < lon; j += 1) {
      const th = (j / lon) * Math.PI * 2;
      ring.push({
        x: cx + sp * Math.cos(th) * rx,
        y: cy + cp * ry,
        z: cz + sp * Math.sin(th) * rz,
      });
    }
    rings.push(ring);
  }

  const north: Vec3 = { x: cx, y: cy + ry, z: cz };
  const south: Vec3 = { x: cx, y: cy - ry, z: cz };

  for (let j = 0; j < lon; j += 1) {
    const next = (j + 1) % lon;
    faces.push({ verts: [north, rings[0]![next]!, rings[0]![j]!], color, emissive });
    const lastRing = rings[rings.length - 1]!;
    faces.push({ verts: [south, lastRing[j]!, lastRing[next]!], color, emissive });
  }
  for (let i = 0; i < rings.length - 1; i += 1) {
    for (let j = 0; j < lon; j += 1) {
      const next = (j + 1) % lon;
      faces.push({
        verts: [rings[i]![j]!, rings[i]![next]!, rings[i + 1]![next]!, rings[i + 1]![j]!],
        color,
        emissive,
      });
    }
  }
  return faces;
}

/**
 * Computes articulated 3D pose for Brainy based on mood, time, and cursor look-at.
 */
export function evaluateBrainyPose(
  mood: BrainyMood,
  t: number,
  lookX: number,
  lookY: number,
): Pose {
  const clampLookX = Math.max(-1, Math.min(1, lookX));
  const clampLookY = Math.max(-1, Math.min(1, lookY));
  const blinkNow = t % 3.6 > 3.44;

  const base: Pose = {
    rootY: Math.sin(t * 2.4) * 0.06,
    rootRotY: clampLookX * 0.24 + Math.sin(t * 1.1) * 0.03,
    rootRotZ: Math.sin(t * 1.4) * 0.03,
    squashX: 1 + Math.sin(t * 2.4) * 0.015,
    squashY: 1 - Math.sin(t * 2.4) * 0.015,
    headRotX: -clampLookY * 0.22,
    headRotY: clampLookX * 0.36,
    headRotZ: Math.sin(t * 1.6) * 0.04 - clampLookX * 0.05,
    leftArmX: Math.sin(t * 1.8) * 0.08,
    leftArmZ: -0.26 - Math.sin(t * 2.0) * 0.06,
    // Keep right hand raised forward-out so the held 3D tool is always easy to see!
    rightArmX: -0.95 + Math.sin(t * 2.2) * 0.08,
    rightArmZ: 0.62 + Math.sin(t * 2.0) * 0.06,
    leftLegX: 0,
    rightLegX: 0,
    antennaLag: Math.sin(t * 2.4 - 0.5) * 0.1 - clampLookX * 0.1,
    bulbColor: PALETTE.teal,
    chestColor: PALETTE.teal,
    eyeMode: blinkNow ? 'blink' : 'normal',
    shadowScale: 1,
    lookX: clampLookX,
    lookY: clampLookY,
  };

  switch (mood) {
    case 'wave':
      return {
        ...base,
        rootY: Math.abs(Math.sin(t * 4.5)) * 0.12,
        rootRotZ: Math.sin(t * 4.5) * 0.06,
        headRotZ: Math.sin(t * 3.0) * 0.1,
        rightArmZ: 2.38 + Math.sin(t * 9.5) * 0.34,
        rightArmX: -0.25,
        leftArmZ: -0.32,
        bulbColor: PALETTE.gold,
        chestColor: PALETTE.gold,
        eyeMode: 'happy',
        shadowScale: 1 - Math.abs(Math.sin(t * 4.5)) * 0.18,
      };
    case 'draw':
      return {
        ...base,
        rootY: Math.abs(Math.sin(t * 8.5)) * 0.12,
        rootRotZ: Math.sin(t * 8.5) * 0.08,
        headRotX: -0.04 - clampLookY * 0.24,
        headRotY: clampLookX * 0.38,
        headRotZ: Math.sin(t * 8.5) * 0.08,
        rightArmX: -1.15 + Math.sin(t * 16) * 0.36,
        rightArmZ: 0.72 + Math.cos(t * 12) * 0.28,
        leftArmX: -0.35 - Math.sin(t * 8.5) * 0.22,
        leftArmZ: -0.45,
        leftLegX: Math.sin(t * 8.5) * 0.28,
        rightLegX: -Math.sin(t * 8.5) * 0.28,
        antennaLag: Math.sin(t * 8.5 - 0.6) * 0.24,
        bulbColor: PALETTE.coral,
        chestColor: PALETTE.gold,
        eyeMode: blinkNow ? 'blink' : 'normal',
        shadowScale: 1 - Math.abs(Math.sin(t * 8.5)) * 0.16,
      };
    case 'cheer': {
      const hop = Math.abs(Math.sin(t * 7.2));
      return {
        ...base,
        rootY: hop * 0.42,
        squashX: 1 - hop * 0.06 + (1 - hop) * 0.08,
        squashY: 1 + hop * 0.08 - (1 - hop) * 0.06,
        headRotZ: Math.sin(t * 7.2) * 0.12,
        leftArmZ: -2.35 - Math.sin(t * 10) * 0.25,
        rightArmZ: 2.35 + Math.sin(t * 10) * 0.25,
        leftLegX: -hop * 0.3,
        rightLegX: hop * 0.3,
        bulbColor: PALETTE.gold,
        chestColor: PALETTE.pink,
        eyeMode: 'star',
        shadowScale: 1 - hop * 0.32,
      };
    }
    case 'curious':
      return {
        ...base,
        rootRotY: clampLookX * 0.24 + Math.sin(t * 1.8) * 0.06,
        headRotZ: 0.16 + Math.sin(t * 2.1) * 0.05,
        headRotY: clampLookX * 0.36,
        rightArmX: -1.18,
        rightArmZ: 0.68,
        leftArmZ: -0.45,
        bulbColor: PALETTE.teal,
        chestColor: PALETTE.teal,
        eyeMode: 'curious',
      };
    case 'oops':
      return {
        ...base,
        rootRotZ: Math.sin(t * 6.5) * 0.07,
        headRotY: Math.sin(t * 8.5) * 0.26,
        leftArmZ: -1.05,
        rightArmZ: 1.05,
        bulbColor: PALETTE.pink,
        chestColor: PALETTE.coral,
        eyeMode: 'oops',
      };
    case 'giggle': {
      const hop = Math.abs(Math.sin(t * 9.0));
      return {
        ...base,
        rootY: hop * 0.34,
        rootRotY: (t * 6.2) % (Math.PI * 2),
        squashX: 1.05 - hop * 0.08,
        squashY: 0.96 + hop * 0.1,
        leftArmZ: -2.1 - Math.sin(t * 14) * 0.3,
        rightArmZ: 2.1 + Math.sin(t * 14) * 0.3,
        bulbColor: PALETTE.pink,
        chestColor: PALETTE.gold,
        eyeMode: 'happy',
        shadowScale: 1 - hop * 0.26,
      };
    }
    case 'idle':
    default:
      return base;
  }
}

function normalize(v: Vec3): Vec3 {
  const len = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

function faceNormal(verts: readonly Vec3[]): Vec3 {
  const a = verts[0]!;
  const b = verts[1]!;
  const c = verts[2]!;
  const ux = b.x - a.x;
  const uy = b.y - a.y;
  const uz = b.z - a.z;
  const vx = c.x - a.x;
  const vy = c.y - a.y;
  const vz = c.z - a.z;
  return normalize({
    x: uy * vz - uz * vy,
    y: uz * vx - ux * vz,
    z: ux * vy - uy * vx,
  });
}

function project(
  v: Vec3,
  cx: number,
  cy: number,
  scale: number,
): { x: number; y: number } {
  const camDist = 6.2;
  const perspective = camDist / Math.max(1.2, camDist - v.z);
  return {
    x: cx + v.x * scale * perspective,
    y: cy - v.y * scale * perspective,
  };
}

const KEY_LIGHT = normalize({ x: 0.48, y: 0.72, z: 0.5 });
const FILL_LIGHT = normalize({ x: -0.65, y: 0.18, z: 0.35 });

function shadeColor(color: RgbColor, normal: Vec3, emissive = 0): string {
  const key = Math.max(
    0,
    normal.x * KEY_LIGHT.x + normal.y * KEY_LIGHT.y + normal.z * KEY_LIGHT.z,
  );
  const fill = Math.max(
    0,
    normal.x * FILL_LIGHT.x + normal.y * FILL_LIGHT.y + normal.z * FILL_LIGHT.z,
  );
  const ambient = 0.46;
  const light = Math.min(1.18, ambient + key * 0.56 + fill * 0.22 + emissive * 0.45);
  const r = Math.min(255, Math.round(color.r * light));
  const g = Math.min(255, Math.round(color.g * light));
  const b = Math.min(255, Math.round(color.b * light));
  return `rgb(${r},${g},${b})`;
}

/**
 * Builds a recognizable low-poly 3D miniature prop matching the user's active tool & color,
 * attached directly in Brainy's right hand (local origin at palm).
 */
function buildToolProp(tool: BrainyPaintTool, colorHex: string): MeshFace[] {
  const accent = hex(colorHex.length === 7 ? colorHex : '#E5383B');
  const wood = hex('#F7C86A');
  const brown = hex('#8B5A3C');
  const pink = hex('#F78FC3');
  const silver = hex('#CBD5E1');
  const glass = hex('#7CCCE5');

  switch (tool) {
    case 'pencil':
      return transformFaces(
        [
          ...makeCylinder(0.11, 0.11, 0.78, 6, wood, 0, 0.24, 0),
          ...makeCylinder(0.11, 0.11, 0.12, 6, silver, 0, -0.18, 0),
          ...makeCylinder(0.1, 0.1, 0.14, 6, pink, 0, -0.3, 0),
          ...makeCylinder(0.02, 0.11, 0.24, 6, hex('#FFE3B8'), 0, 0.74, 0),
          ...makeOctaSphere(0.06, 0.08, 0.06, accent, 0, 0.88, 0, 0.35),
        ],
        makeT({ rz: -0.15, rx: 0.22, ty: 0.06 }),
      );
    case 'brush':
      return transformFaces(
        [
          ...makeCylinder(0.06, 0.09, 0.78, 6, brown, 0, 0.18, 0),
          ...makeCylinder(0.1, 0.08, 0.18, 6, silver, 0, 0.64, 0),
          ...makeOctaSphere(0.15, 0.24, 0.15, accent, 0, 0.9, 0, 0.32),
        ],
        makeT({ rz: -0.22, rx: 0.3 }),
      );
    case 'spray':
      return transformFaces(
        [
          ...makeCylinder(0.24, 0.24, 0.62, 7, silver, 0, 0.22, 0),
          ...makeCylinder(0.25, 0.25, 0.28, 7, accent, 0, 0.22, 0),
          ...makeCylinder(0.11, 0.16, 0.14, 6, PALETTE.white, 0, 0.59, 0),
          ...makeBox(0.12, 0.08, 0.1, PALETTE.coral, 0.04, 0.7, 0.04),
        ],
        makeT({ rz: -0.1, rx: 0.25 }),
      );
    case 'eraser':
      return transformFaces(
        [
          ...makeBox(0.36, 0.26, 0.22, PALETTE.white, 0, 0.14, 0),
          ...makeBox(0.36, 0.24, 0.22, pink, 0, 0.38, 0),
        ],
        makeT({ rz: -0.3, rx: 0.2 }),
      );
    case 'fill':
      return transformFaces(
        [
          ...makeCylinder(0.26, 0.2, 0.48, 6, PALETTE.teal, 0, 0.24, 0),
          ...makeCylinder(0.22, 0.22, 0.08, 6, accent, 0, 0.48, 0),
          ...makeOctaSphere(0.1, 0.12, 0.1, accent, 0.26, 0.34, 0.1, 0.35),
        ],
        makeT({ rz: -0.55, rx: 0.15 }),
      );
    case 'picker':
      return transformFaces(
        [
          ...makeCylinder(0.05, 0.1, 0.66, 6, PALETTE.white, 0, 0.2, 0),
          ...makeCylinder(0.06, 0.09, 0.34, 6, accent, 0, 0.3, 0),
          ...makeOctaSphere(0.14, 0.18, 0.14, PALETTE.visor, 0, -0.18, 0),
          ...makeOctaSphere(0.07, 0.09, 0.07, accent, 0, 0.6, 0, 0.45),
        ],
        makeT({ rz: -0.35, rx: 0.3 }),
      );
    case 'pen':
      return transformFaces(
        [
          ...makeCylinder(0.09, 0.11, 0.62, 6, PALETTE.visor, 0, 0.14, 0),
          ...makeCylinder(0.13, 0.03, 0.36, 4, PALETTE.gold, 0, 0.6, 0),
          ...makeOctaSphere(0.06, 0.08, 0.06, accent, 0, 0.8, 0, 0.45),
        ],
        makeT({ rz: -0.22, rx: 0.32 }),
      );
    case 'zoom':
      return transformFaces(
        [
          ...makeCylinder(0.06, 0.07, 0.44, 6, brown, 0, 0.12, 0),
          ...makeCylinder(0.28, 0.28, 0.1, 8, PALETTE.visor, 0, 0.56, 0),
          ...makeCylinder(0.2, 0.2, 0.12, 8, glass, 0, 0.56, 0),
        ],
        makeT({ rx: Math.PI / 2 - 0.35, rz: -0.2 }),
      );
    case 'words':
      return transformFaces(
        [
          ...makeBox(0.5, 0.5, 0.1, PALETTE.white, 0, 0.38, 0),
          ...makeBox(0.36, 0.36, 0.12, accent, 0, 0.38, 0.02),
        ],
        makeT({ rz: -0.15, rx: 0.2 }),
      );
    case 'star':
      return transformFaces(
        [
          ...makeCylinder(0.05, 0.06, 0.58, 5, brown, 0, 0.16, 0),
          ...makeOctaSphere(0.26, 0.26, 0.14, PALETTE.gold, 0, 0.58, 0, 0.65),
        ],
        makeT({ rz: -0.25, rx: 0.2 }),
      );
    case 'circle':
      return transformFaces(
        [
          ...makeCylinder(0.05, 0.05, 0.46, 5, silver, 0, 0.14, 0),
          ...makeOctaSphere(0.24, 0.24, 0.24, accent, 0, 0.52, 0, 0.3),
        ],
        makeT({ rz: -0.2 }),
      );
    case 'lasso':
    case 'select':
      return transformFaces(
        [
          ...makeCylinder(0.05, 0.05, 0.44, 5, PALETTE.visor, 0, 0.14, 0),
          ...makeBox(0.36, 0.36, 0.08, PALETTE.teal, 0, 0.5, 0),
          ...makeBox(0.22, 0.22, 0.1, PALETTE.white, 0, 0.5, 0.01),
        ],
        makeT({ rz: -0.2 }),
      );
    case 'triangle':
      return transformFaces(
        [
          ...makeCylinder(0.05, 0.05, 0.44, 5, silver, 0, 0.14, 0),
          ...makeCylinder(0.02, 0.28, 0.42, 3, accent, 0, 0.54, 0),
        ],
        makeT({ rz: -0.22 }),
      );
    default:
      // Box / Soft Box / Line / Curve / Corners
      return transformFaces(
        [
          ...makeCylinder(0.05, 0.05, 0.44, 5, silver, 0, 0.14, 0),
          ...makeBox(0.38, 0.34, 0.24, accent, 0, 0.5, 0),
        ],
        makeT({ rz: -0.2 }),
      );
  }
}

/**
 * Builds and renders the articulated low-poly 3D Brainy character onto a 2D canvas.
 */
export function renderBrainy3d(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  pose: Pose,
  activeTool: BrainyPaintTool = 'pencil',
  activeColor = '#E5383B',
): void {
  ctx.clearRect(0, 0, width, height);
  const cx = width * 0.5;
  const cy = height * 0.63;
  const scale = Math.min(width, height) * 0.202;

  // Soft studio contact shadow underneath Brainy
  ctx.save();
  ctx.fillStyle = 'rgba(25, 43, 58, 0.18)';
  ctx.beginPath();
  ctx.ellipse(
    cx,
    height * 0.88,
    width * 0.25 * pose.shadowScale,
    height * 0.065 * pose.shadowScale,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();
  ctx.restore();

  const rootT = makeT({
    ty: pose.rootY - 0.12,
    ry: pose.rootRotY,
    rz: pose.rootRotZ,
    sx: pose.squashX,
    sy: pose.squashY,
    sz: pose.squashX,
  });

  // 1. Torso + chest glowing badge
  const torso = [
    ...makeBox(1.18, 1.0, 0.78, PALETTE.white, 0, 0.0, 0),
    ...makeBox(0.92, 0.14, 0.82, PALETTE.skyBlue, 0, -0.35, 0),
    ...makeBox(0.56, 0.34, 0.1, PALETTE.visor, 0, 0.12, 0.38, 0.04),
    ...makeBox(0.42, 0.2, 0.06, pose.chestColor, 0, 0.12, 0.43, 0),
    // Neck collar
    ...makeCylinder(0.24, 0.3, 0.2, 6, PALETTE.slate, 0, 0.58, 0),
  ].map((f) => ({
    ...f,
    emissive: f.color === pose.chestColor ? 0.55 : 0,
  }));

  // 2. Legs + cute low-poly sneaker boots
  const leftLegLocal = [
    ...makeCylinder(0.16, 0.16, 0.44, 6, PALETTE.skyBlue, 0, -0.22, 0),
    ...makeBox(0.36, 0.22, 0.48, PALETTE.boot, 0, -0.48, 0.08),
    ...makeBox(0.38, 0.08, 0.5, PALETTE.bootSole, 0, -0.6, 0.08),
  ];
  const rightLegLocal = [
    ...makeCylinder(0.16, 0.16, 0.44, 6, PALETTE.skyBlue, 0, -0.22, 0),
    ...makeBox(0.36, 0.22, 0.48, PALETTE.boot, 0, -0.48, 0.08),
    ...makeBox(0.38, 0.08, 0.5, PALETTE.bootSole, 0, -0.6, 0.08),
  ];
  const leftLeg = transformFaces(
    leftLegLocal,
    makeT({ tx: -0.3, ty: -0.48, rx: pose.leftLegX }),
  );
  const rightLeg = transformFaces(
    rightLegLocal,
    makeT({ tx: 0.3, ty: -0.48, rx: pose.rightLegX }),
  );

  // 3. Articulated Left & Right Arms (shoulder pivot + forearm + chunky round paw)
  const armGeom = [
    ...makeOctaSphere(0.19, 0.19, 0.19, PALETTE.deepBlue, 0, 0, 0),
    ...makeCylinder(0.13, 0.14, 0.56, 6, PALETTE.white, 0, -0.34, 0),
    ...makeOctaSphere(0.18, 0.18, 0.18, PALETTE.skyBlue, 0, -0.66, 0),
  ];
  const leftArm = transformFaces(
    armGeom,
    makeT({ tx: -0.74, ty: 0.3, rx: pose.leftArmX, rz: pose.leftArmZ }),
  );
  // Attach the matching miniature 3D tool right in Brainy's right palm!
  const rightArmWithTool = [
    ...armGeom,
    ...transformFaces(
      buildToolProp(activeTool, activeColor),
      makeT({ tx: 0.06, ty: -0.68, tz: 0.14 }),
    ),
  ];
  const rightArm = transformFaces(
    rightArmWithTool,
    makeT({ tx: 0.74, ty: 0.3, rx: pose.rightArmX, rz: pose.rightArmZ }),
  );

  // 4. Head + Ear Discs + Antenna + Glowing Bulb
  const headT = makeT({
    tx: 0,
    ty: 1.18,
    rx: pose.headRotX,
    ry: pose.headRotY,
    rz: pose.headRotZ,
  });
  const headLocal: MeshFace[] = [
    // Main sky-blue rounded-feeling chunky head shell
    ...makeBox(1.48, 1.06, 1.08, PALETTE.skyBlue, 0, 0, 0),
    // Subtle top cap bevel accent
    ...makeBox(1.22, 0.1, 0.86, PALETTE.white, 0, 0.54, 0),
    // Cream visor bezel + dark glossy screen
    ...makeBox(1.24, 0.78, 0.12, PALETTE.cream, 0, -0.02, 0.52, 0.04),
    ...makeBox(1.1, 0.64, 0.08, PALETTE.visor, 0, -0.02, 0.56, 0),
    // Side low-poly ear discs
    ...transformFaces(
      makeCylinder(0.24, 0.24, 0.18, 6, PALETTE.deepBlue),
      makeT({ tx: -0.82, rz: Math.PI / 2 }),
    ),
    ...transformFaces(
      makeCylinder(0.24, 0.24, 0.18, 6, PALETTE.deepBlue),
      makeT({ tx: 0.82, rz: Math.PI / 2 }),
    ),
    // Antenna stalk & glowing bobble with subtle secondary spring lag
    ...transformFaces(
      [
        ...makeCylinder(0.06, 0.08, 0.42, 5, PALETTE.slate, 0, 0.21, 0),
        ...makeOctaSphere(0.18, 0.18, 0.18, pose.bulbColor, 0, 0.48, 0, 0.65),
      ],
      makeT({ ty: 0.56, rz: pose.antennaLag }),
    ),
  ];
  const head = transformFaces(headLocal, headT);

  const worldFaces = transformFaces(
    [...torso, ...leftLeg, ...rightLeg, ...leftArm, ...rightArm, ...head],
    rootT,
  );

  // Back-face cull & painter's sort by average depth
  const drawList: { face: MeshFace; depth: number; normal: Vec3 }[] = [];
  for (const face of worldFaces) {
    const n = faceNormal(face.verts);
    // Reject triangles facing away from the viewer (+Z)
    if (n.z <= -0.05) continue;
    let avgZ = 0;
    for (const v of face.verts) avgZ += v.z;
    avgZ /= face.verts.length;
    drawList.push({ face, depth: avgZ, normal: n });
  }
  drawList.sort((a, b) => a.depth - b.depth);

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (const item of drawList) {
    const pts = item.face.verts.map((v) => project(v, cx, cy, scale));
    ctx.beginPath();
    ctx.moveTo(pts[0]!.x, pts[0]!.y);
    for (let i = 1; i < pts.length; i += 1) {
      ctx.lineTo(pts[i]!.x, pts[i]!.y);
    }
    ctx.closePath();
    ctx.fillStyle = shadeColor(item.face.color, item.normal, item.face.emissive);
    ctx.fill();
    const ea = item.face.edgeAlpha ?? 0.08;
    if (ea > 0) {
      ctx.strokeStyle = `rgba(25, 43, 58, ${ea})`;
      ctx.lineWidth = 0.7;
      ctx.stroke();
    }
  }
  ctx.restore();

  // Draw crisp glowing expressive face projected onto Brainy's 3D visor!
  const toScreen = (lx: number, ly: number, lz = 0.62) =>
    project(applyLocal(applyLocal({ x: lx, y: ly, z: lz }, headT), rootT), cx, cy, scale);

  // Only draw face when visor faces forward
  const visorNormal = applyLocal(
    applyLocal(
      { x: 0, y: 0, z: 1 },
      makeT({ rx: pose.headRotX, ry: pose.headRotY, rz: pose.headRotZ }),
    ),
    makeT({ ry: pose.rootRotY, rz: pose.rootRotZ }),
  );
  if (visorNormal.z < 0.25) return;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const leftEye = toScreen(-0.26 + pose.lookX * 0.042, 0.06 + pose.lookY * 0.032);
  const rightEye = toScreen(0.26 + pose.lookX * 0.042, 0.06 + pose.lookY * 0.032);
  const eyeR = Math.max(2.6, scale * 0.125);

  // Rosy warm coral cheeks
  const leftCheek = toScreen(-0.4, -0.14);
  const rightCheek = toScreen(0.4, -0.14);
  ctx.fillStyle = 'rgba(255, 123, 137, 0.65)';
  ctx.beginPath();
  ctx.ellipse(leftCheek.x, leftCheek.y, eyeR * 1.0, eyeR * 0.58, 0, 0, Math.PI * 2);
  ctx.ellipse(rightCheek.x, rightCheek.y, eyeR * 1.0, eyeR * 0.58, 0, 0, Math.PI * 2);
  ctx.fill();

  const eyeColor = pose.eyeMode === 'star' ? '#FFD23F' : '#7EE8FA';
  ctx.fillStyle = eyeColor;
  ctx.strokeStyle = eyeColor;
  ctx.lineWidth = Math.max(1.8, scale * 0.09);

  if (pose.eyeMode === 'happy') {
    // Cozy joyful ^ ^ arcs
    for (const e of [leftEye, rightEye]) {
      ctx.beginPath();
      ctx.arc(e.x, e.y + eyeR * 0.35, eyeR * 0.9, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
  } else if (pose.eyeMode === 'star') {
    for (const e of [leftEye, rightEye]) {
      ctx.beginPath();
      for (let i = 0; i < 10; i += 1) {
        const rr = i % 2 === 0 ? eyeR * 1.4 : eyeR * 0.62;
        const aa = -Math.PI / 2 + (i * Math.PI) / 5;
        ctx.lineTo(e.x + Math.cos(aa) * rr, e.y + Math.sin(aa) * rr);
      }
      ctx.closePath();
      ctx.fill();
    }
  } else if (pose.eyeMode === 'blink') {
    for (const e of [leftEye, rightEye]) {
      ctx.beginPath();
      ctx.moveTo(e.x - eyeR * 0.9, e.y);
      ctx.lineTo(e.x + eyeR * 0.9, e.y);
      ctx.stroke();
    }
  } else if (pose.eyeMode === 'curious') {
    ctx.beginPath();
    ctx.arc(leftEye.x, leftEye.y, eyeR * 1.18, 0, Math.PI * 2);
    ctx.arc(rightEye.x, rightEye.y, eyeR * 0.85, 0, Math.PI * 2);
    ctx.fill();
  } else if (pose.eyeMode === 'oops') {
    // Sweet friendly surprised hollow "o o" eyes for gentle Undo comfort
    for (const e of [leftEye, rightEye]) {
      ctx.beginPath();
      ctx.arc(e.x, e.y, eyeR * 0.85, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else {
    ctx.beginPath();
    ctx.arc(leftEye.x, leftEye.y, eyeR, 0, Math.PI * 2);
    ctx.arc(rightEye.x, rightEye.y, eyeR, 0, Math.PI * 2);
    ctx.fill();
    // Tiny lively eye sparkles
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(leftEye.x + eyeR * 0.3, leftEye.y - eyeR * 0.3, eyeR * 0.32, 0, Math.PI * 2);
    ctx.arc(
      rightEye.x + eyeR * 0.3,
      rightEye.y - eyeR * 0.3,
      eyeR * 0.32,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }

  // Friendly tiny smile arc
  const mouthL = toScreen(-0.18, -0.14);
  const mouthM = toScreen(0, pose.eyeMode === 'oops' ? -0.12 : -0.24);
  const mouthR = toScreen(0.18, -0.14);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(1.5, scale * 0.068);
  ctx.beginPath();
  ctx.moveTo(mouthL.x, mouthL.y);
  ctx.quadraticCurveTo(mouthM.x, mouthM.y, mouthR.x, mouthR.y);
  ctx.stroke();
  ctx.restore();
}
