export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  phase: number;
  driftSpeed: number;
  /** Slight per-particle orbit offset so stars frame an attractor instead of clumping. */
  haloFactor: number;
  /** Depth parallax tier (0.3 far field → 1.0 near bright star). */
  depth: number;
  /** Natural starlight tint blended subtly with the active accent color. */
  tintMix: number;
  /** Whether a bright near-field star renders a whisper-thin 4-point glint. */
  isGlint: boolean;
}

export interface AttractorState {
  x: number;
  y: number;
  radius: number;
  strength: number;
}

export interface SimulationParams {
  width: number;
  height: number;
  elapsedSec: number;
  dtSec: number;
  attractor: AttractorState | null;
}

export const DEFAULT_PARTICLE_COLOR: RgbColor = { r: 226, g: 232, b: 255 };

const MAX_DT_SEC = 0.05;
const WRAP_MARGIN = 24;
const MIN_PARTICLES = 28;
const MAX_PARTICLES = 68;

export function parseHexColor(hex: string): RgbColor | null {
  const cleaned = hex.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const r = Number.parseInt(`${cleaned[0]}${cleaned[0]}`, 16);
    const g = Number.parseInt(`${cleaned[1]}${cleaned[1]}`, 16);
    const b = Number.parseInt(`${cleaned[2]}${cleaned[2]}`, 16);
    return { r, g, b };
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    const r = Number.parseInt(cleaned.slice(0, 2), 16);
    const g = Number.parseInt(cleaned.slice(2, 4), 16);
    const b = Number.parseInt(cleaned.slice(4, 6), 16);
    return { r, g, b };
  }
  return null;
}

export function lerpNumber(from: number, to: number, t: number): number {
  return from + (to - from) * Math.max(0, Math.min(1, t));
}

export function lerpColor(from: RgbColor, to: RgbColor, t: number): RgbColor {
  const k = Math.max(0, Math.min(1, t));
  return {
    r: from.r + (to.r - from.r) * k,
    g: from.g + (to.g - from.g) * k,
    b: from.b + (to.b - from.b) * k,
  };
}

/**
 * Scales star count modestly with screen area to deliver a rich Interstellar
 * sky while staying feather-light on mobile GPUs.
 */
export function getTargetParticleCount(width: number, height: number): number {
  if (width <= 0 || height <= 0) {
    return MIN_PARTICLES;
  }
  const area = width * height;
  // ~30 stars on a phone, ~52 on a 1280x800 laptop, capped at 68 on wide displays.
  const scaled = Math.round(area / 20000);
  return Math.max(MIN_PARTICLES, Math.min(MAX_PARTICLES, scaled));
}

export function createParticles(
  count: number,
  width: number,
  height: number,
  rng: () => number = Math.random,
): Particle[] {
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  return Array.from({ length: Math.max(0, count) }, () => {
    const roll = rng();
    const depth = 0.3 + roll * 0.7;
    const isGlint = roll > 0.88;
    return {
      x: rng() * safeW,
      y: rng() * safeH,
      vx: (rng() - 0.5) * 4 * depth,
      vy: (rng() - 0.5) * 4 * depth,
      radius: isGlint ? 1.65 + rng() * 0.95 : 0.65 + roll * 1.15,
      alpha: isGlint ? 0.68 + rng() * 0.25 : 0.22 + roll * 0.52,
      phase: rng() * Math.PI * 2,
      driftSpeed: (0.28 + rng() * 0.42) * depth,
      haloFactor: 0.74 + rng() * 0.68,
      depth,
      tintMix: 0.25 + rng() * 0.45,
      isGlint,
    };
  });
}

export function stepParticles(particles: Particle[], params: SimulationParams): void {
  const dt = Math.max(0, Math.min(MAX_DT_SEC, params.dtSec));
  if (dt === 0) {
    return;
  }

  const { width, height, elapsedSec, attractor } = params;
  const damping = Math.exp(-dt * 1.9);

  for (const p of particles) {
    // Slow laminar cosmic drift scaled by star depth for subtle parallax.
    const flowAngle =
      Math.sin(p.y * 0.002 + elapsedSec * 0.16 + p.phase) * 0.85 +
      Math.cos(p.x * 0.0018 - elapsedSec * 0.13) * 0.85;
    let ax = Math.cos(flowAngle) * 4.5 * p.driftSpeed;
    let ay = Math.sin(flowAngle) * 4.0 * p.driftSpeed;

    if (attractor && attractor.strength > 0.005) {
      const dx = attractor.x - p.x;
      const dy = attractor.y - p.y;
      const distSq = dx * dx + dy * dy;
      const dist = Math.sqrt(distSq) || 0.001;
      const nx = dx / dist;
      const ny = dy / dist;

      // Soft gravitational orbit ring keeps stars curving gracefully around the target.
      const desiredRadius = Math.max(52, attractor.radius) * p.haloFactor;
      const radialDelta = dist - desiredRadius;
      const maxInfluence = Math.max(width, height) * 0.9;
      const falloff = Math.max(0.24, 1 - dist / maxInfluence);
      const depthWeight = 0.55 + p.depth * 0.65;
      const radialPull = radialDelta * 0.46 * attractor.strength * falloff * depthWeight;

      // Gentle orbital swirl feels reminiscent of a distant accretion ring.
      const swirl =
        24 * attractor.strength * depthWeight * Math.exp(-dist / (desiredRadius * 2.2));

      ax += nx * Math.max(-78, Math.min(78, radialPull)) - ny * swirl;
      ay += ny * Math.max(-78, Math.min(78, radialPull)) + nx * swirl;
    }

    p.vx = (p.vx + ax * dt) * damping;
    p.vy = (p.vy + ay * dt) * damping;

    // Gentle speed ceiling keeps motion serene and cinematic.
    const speed = Math.hypot(p.vx, p.vy);
    const maxSpeed = attractor && attractor.strength > 0.05 ? 52 * p.depth + 8 : 11;
    if (speed > maxSpeed) {
      const scale = maxSpeed / speed;
      p.vx *= scale;
      p.vy *= scale;
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;

    if (p.x < -WRAP_MARGIN) p.x = width + WRAP_MARGIN;
    else if (p.x > width + WRAP_MARGIN) p.x = -WRAP_MARGIN;

    if (p.y < -WRAP_MARGIN) p.y = height + WRAP_MARGIN;
    else if (p.y > height + WRAP_MARGIN) p.y = -WRAP_MARGIN;
  }
}

export function resolveHighestPriorityTarget<T extends { priority: number; seq: number }>(
  entries: Iterable<T>,
): T | null {
  let winner: T | null = null;
  for (const entry of entries) {
    if (
      winner === null ||
      entry.priority > winner.priority ||
      (entry.priority === winner.priority && entry.seq > winner.seq)
    ) {
      winner = entry;
    }
  }
  return winner;
}
