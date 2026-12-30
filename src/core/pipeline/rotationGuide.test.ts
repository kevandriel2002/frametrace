import { describe, expect, it } from 'vitest';
import { transformPoints } from '../math/points';
import { MODEL_CENTRES } from '../models';
import { rotate, scale, translate } from './operations';
import { composeAt, type FrameMode } from './playhead';
import {
  DEFAULT_RADIUS,
  describeTurns,
  guideArc,
  guideAxis,
  guidePoint,
  lapAngle,
  oneTurnAtMost,
  polylineLength,
  rotationGuide,
} from './rotationGuide';
import type { Pipeline, Vec3 } from './types';


const cube = MODEL_CENTRES.cube;

function expectNear(actual: Vec3, expected: Vec3): void {
  actual.forEach((v, i) => expect(v).toBeCloseTo(expected[i] ?? NaN, 9));
}

describe('rotationGuide', () => {
  it('is hidden before any step, and for steps that are not rotations', () => {
    expect(rotationGuide([rotate('y', 90)], 0, 'world', cube)).toBeNull();
    expect(rotationGuide([translate(1, 0, 0)], 1, 'world', cube)).toBeNull();
  });

  it('starts at the cube’s centre and ends where the rotation takes it', () => {
    const guide = rotationGuide([rotate('y', 90)], 1, 'world', cube);
    if (!guide) throw new Error('expected a guide');
    expect(guide.radius).toBeCloseTo(Math.SQRT1_2, 9);
    expectNear(guidePoint(guide, 0), [0.5, 0.5, 0.5]);
    expectNear(guidePoint(guide, 90), [0.5, 0.5, -0.5]);
  });

  it('turns positive angles the right-hand way: +90° about Z takes +X to +Y', () => {
    const guide = rotationGuide([rotate('z', 90)], 1, 'world', [1, 0, 0]);
    if (!guide) throw new Error('expected a guide');
    expectNear(guidePoint(guide, 90), [0, 1, 0]);
  });

  it('records how far the step has turned', () => {
    const guide = rotationGuide([rotate('z', 90)], 0.25, 'world', cube);
    expect(guide?.totalDeg).toBe(90);
    expect(guide?.sweptDeg).toBeCloseTo(22.5, 9);
  });

  it('uses a default ring when the object turns about its own centre', () => {
    const guide = rotationGuide([rotate('y', 90, cube)], 1, 'world', cube);
    expect(guide?.followsObject).toBe(false);
    expect(guide?.radius).toBe(DEFAULT_RADIUS);
  });

  it('points the axis along the object’s own turned axis in the local reading', () => {
    const guide = rotationGuide([rotate('x', 30), rotate('z', 90)], 1.5, 'local', cube);
    if (!guide) throw new Error('expected a guide');
    expectNear(guideAxis(guide).direction, [0, 1, 0]);
  });

  const cases: [string, Pipeline, FrameMode, number][] = [
    ['world, after a translation', [translate(3, 0, 0), rotate('y', 90)], 'world', 1.5],
    ['local, after a translation', [translate(3, 0, 0), rotate('y', 90)], 'local', 0.5],
    ['world, about another point', [rotate('z', 120, [1, 0, 0]), translate(0, 2, 0)], 'world', 0.6],
    ['world, after a non-uniform scale', [scale(1, 2, 1), rotate('x', -75, [0, 1, 0])], 'world', 1.4],
    ['local, after a non-uniform scale', [rotate('x', -75, [0, 1, 0]), scale(1, 2, 1)], 'local', 1.4],
  ];

  it.each(cases)('ends exactly where the object’s centre is (%s)', (_, pipeline, mode, t) => {
    const guide = rotationGuide(pipeline, t, mode, cube);
    if (!guide) throw new Error('expected a guide');
    expect(guide.followsObject).toBe(true);
    const [centre] = transformPoints(composeAt(pipeline, t, mode), [cube]);
    if (!centre) throw new Error('expected a point');
    expectNear(guidePoint(guide, guide.sweptDeg), centre);
  });
});

// Tests for big rotation fix (added after participant testing)
describe('rotations of more than one turn', () => {
  it('draws at most one turn', () => {
    expect(oneTurnAtMost(150)).toBe(150);
    expect(oneTurnAtMost(4470)).toBe(360);
    expect(oneTurnAtMost(-800)).toBe(-360);
  });

  it('measures how far into the current lap the step is', () => {
    expect(lapAngle(150)).toBe(150);
    expect(lapAngle(4470)).toBe(150);
    expect(lapAngle(-450)).toBe(-90);
    expect(lapAngle(720)).toBe(360);
    expect(lapAngle(0)).toBe(0);
  });

  it('describes whole turns in words', () => {
    expect(describeTurns(150)).toBeNull();
    expect(describeTurns(360)).toBe('1 full turn');
    expect(describeTurns(4470)).toBe('12 full turns + 150°');
    expect(describeTurns(-3747.717)).toBe('10 full turns + 147.717°');
  });

  it('measures the length of a path', () => {
    expect(polylineLength([[0, 0, 0], [3, 4, 0], [3, 4, 12]])).toBeCloseTo(17, 12);
    expect(polylineLength([])).toBe(0);
  });

  it('never joins far-apart points on the ring with a straight chord, however big the angle', () => {
    for (const angle of [495, 4470, 11505, 13830, -13890, 17370.006]) {
      const pipeline = [translate(3, 0, 0), rotate('y', angle)];
      const guide = rotationGuide(pipeline, 2, 'world', cube);
      expect(guide).not.toBeNull();
      if (!guide) continue;
      const points = guideArc(guide, 0, oneTurnAtMost(guide.totalDeg), 96);
      const longestAllowed = 2 * guide.radius * Math.sin(((360 / 96) * Math.PI) / 360) + 1e-9;
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1] ?? [NaN, NaN, NaN];
        const b = points[i] ?? [NaN, NaN, NaN];
        expect(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])).toBeLessThanOrEqual(longestAllowed);
      }
    }
  });

  it('ends the current lap exactly where the arrow head is', () => {
    const guide = rotationGuide([translate(3, 0, 0), rotate('y', 13830)], 1.6, 'world', cube);
    expect(guide).not.toBeNull();
    if (!guide) return;
    expectNear(guidePoint(guide, lapAngle(guide.sweptDeg)), guidePoint(guide, guide.sweptDeg));
  });
});