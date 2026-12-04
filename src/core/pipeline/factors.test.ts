import { Matrix4 } from 'three';
import { describe, expect, it } from 'vitest';
import { isIdentity } from '../math/matrix';
import { productFactors } from './factors';
import { rotate, scale, translate } from './operations';
import { composeAt, type FrameMode } from './playhead';
import type { Pipeline } from './types';

function expectMatrixNear(actual: Matrix4, expected: Matrix4): void {
  actual.elements.forEach((value, i) => expect(value).toBeCloseTo(expected.elements[i] ?? NaN, 9));
}

const demo: Pipeline = [scale(1, 2, 1), rotate('x', 30, [0, 1, 0]), translate(0, 0, 2)];

describe('productFactors', () => {
  it('is null before the first step starts', () => {
    expect(productFactors([rotate('y', 90)], 0, 'world')).toBeNull();
  });

  it('puts the step on the left in the world reading, after the identity for the first step', () => {
    const factors = productFactors([translate(1, 2, 3)], 1, 'world');
    expect(factors?.stepOnLeft).toBe(true);
    expect(factors !== null && isIdentity(factors.right)).toBe(true);
  });

  it('puts the step on the right in the local reading', () => {
    expect(productFactors(demo, 2, 'local')?.stepOnLeft).toBe(false);
  });

  const cases: [string, Pipeline, FrameMode, number][] = [
    ['world, between steps', demo, 'world', 2],
    ['world, part-way', demo, 'world', 2.4],
    ['local, part-way through the first step read', demo, 'local', 0.7],
    ['local, part-way', demo, 'local', 1.5],
    ['local, at the end', demo, 'local', 3],
  ];

  it.each(cases)('left · right is the product the inspector shows (%s)', (_, pipeline, mode, t) => {
    const factors = productFactors(pipeline, t, mode);
    if (!factors) throw new Error('expected factors');
    expectMatrixNear(new Matrix4().multiplyMatrices(factors.left, factors.right), composeAt(pipeline, t, mode));
  });
});