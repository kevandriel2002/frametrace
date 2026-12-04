import { describe, expect, it } from 'vitest';
import { transformPoints } from '../math/points';
import { MODEL_CENTRES } from '../models';
import { rotate, scale, translate } from './operations';
import { composeAt, type FrameMode } from './playhead';
import { DEFAULT_RADIUS, guideAxis, guidePoint, rotationGuide } from './rotationGuide';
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