import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AmbientBackdrop } from './AmbientBackdrop';
import { BackdropProvider } from './BackdropProvider';
import { useBackdropFocus } from './useBackdrop';
import {
  createParticles,
  DEFAULT_PARTICLE_COLOR,
  getTargetParticleCount,
  lerpColor,
  parseHexColor,
  resolveHighestPriorityTarget,
  stepParticles,
} from './backdropEngine';

describe('backdropEngine pure logic', () => {
  it('scales star count modestly between mobile and desktop caps', () => {
    expect(getTargetParticleCount(320, 640)).toBe(28);
    expect(getTargetParticleCount(1280, 800)).toBeGreaterThanOrEqual(48);
    expect(getTargetParticleCount(3840, 2160)).toBe(68);
  });

  it('parses 3-digit and 6-digit hex colors safely', () => {
    expect(parseHexColor('#fff')).toEqual({ r: 255, g: 255, b: 255 });
    expect(parseHexColor('#c84327')).toEqual({ r: 200, g: 67, b: 39 });
    expect(parseHexColor('not-a-color')).toBeNull();
  });

  it('interpolates colors clamped between 0 and 1', () => {
    const mid = lerpColor(DEFAULT_PARTICLE_COLOR, { r: 15, g: 118, b: 110 }, 0.5);
    expect(mid.r).toBeCloseTo(120.5, 1);
    expect(mid.g).toBeCloseTo(175, 1);
    expect(mid.b).toBeCloseTo(182.5, 1);
  });

  it('creates particles and gently draws them toward an active attractor without exploding', () => {
    let seed = 0.25;
    const rng = () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };
    const particles = createParticles(12, 1000, 800, rng);
    const farParticle = particles[0]!;
    farParticle.x = 50;
    farParticle.y = 50;
    farParticle.vx = 0;
    farParticle.vy = 0;

    const initialDist = Math.hypot(800 - farParticle.x, 600 - farParticle.y);

    for (let i = 0; i < 40; i += 1) {
      stepParticles(particles, {
        width: 1000,
        height: 800,
        elapsedSec: i * 0.03,
        dtSec: 0.03,
        attractor: { x: 800, y: 600, radius: 120, strength: 0.9 },
      });
    }

    const finalDist = Math.hypot(800 - farParticle.x, 600 - farParticle.y);
    expect(finalDist).toBeLessThan(initialDist);
    expect(Number.isFinite(farParticle.x)).toBe(true);
    expect(Number.isFinite(farParticle.y)).toBe(true);
  });

  it('selects the highest-priority target and breaks ties by most recent registration', () => {
    const winner = resolveHighestPriorityTarget([
      { id: 'hover', priority: 1, seq: 1 },
      { id: 'timer', priority: 2, seq: 2 },
      { id: 'hint', priority: 2, seq: 5 },
    ]);
    expect(winner?.id).toBe('hint');
    expect(resolveHighestPriorityTarget([])).toBeNull();
  });
});

function FocusProbe() {
  const ref = useBackdropFocus<HTMLDivElement>(true, {
    color: '#0f766e',
    strength: 0.7,
    priority: 2,
  });
  return <div ref={ref}>Focused target</div>;
}

describe('AmbientBackdrop component', () => {
  it('mounts safely with aria-hidden and skips drawing cleanly when canvas 2D is unavailable', () => {
    render(
      <BackdropProvider>
        <AmbientBackdrop />
        <FocusProbe />
      </BackdropProvider>,
    );

    const canvas = screen.getByTestId('ambient-backdrop');
    expect(canvas).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByText('Focused target')).toBeInTheDocument();
  });
});
