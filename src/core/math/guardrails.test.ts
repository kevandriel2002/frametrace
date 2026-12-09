import type { Matrix4 } from 'three';
import { describe, expect, it } from 'vitest';
import { opToMatrix, rotate, scale, translate } from '../pipeline/operations';
import { composeAt } from '../pipeline/playhead';
import type { Vec3 } from '../pipeline/types';
import { scaleWarnings, shapeState, withAxis, type ShapeState } from './guardrails';

function expectMatrixNear(actual: Matrix4, expected: Matrix4): void {
  actual.elements.forEach((value, i) => expect(value).toBeCloseTo(expected.elements[i] ?? NaN, 9));
}

const kinds = (factors: Vec3): string[] => scaleWarnings(factors).map((w) => `${w.kind}:${w.axis ?? '-'}`);

describe('scaleWarnings', () => {
  it('flags a zero scale with the suggested fix', () => {
    expect(scaleWarnings([1, 0, 1])).toEqual([
      {
        kind: 'zero',
        severity: 'warning',
        axis: 'y',
        suggestion: 1,
        message: 'Y is 0 and flattens the object. Did you mean 1?',
      },
    ]);
  });

  it.each<[string, Vec3, string[]]>([
    ['ordinary values', [2, 0.5, 1], []],
    ['−0 counts as zero', [-0, 1, 1], ['zero:x']],
    ['floating-point noise counts as zero', [1, 1e-12, 1], ['zero:y']],
    ['very small', [1, 1, 0.001], ['tiny:z']],
    ['0.01 is not yet tiny', [0.01, 1, 1], []],
    ['100 is not yet huge', [100, 1, 1], []],
    ['large', [150, 1, 1], ['huge:x']],
    ['enormous', [1, 1e6, 1], ['huge:y']],
    ['one negative axis mirrors', [-1, 1, 1], ['mirror:x']],
    ['a tiny negative is tiny and a mirror', [-0.005, 1, 1], ['tiny:x', 'mirror:x']],
    ['two negatives make a half turn', [-1, -1, 1], ['half-turn:-']],
    ['three negatives mirror through a point', [-2, -2, -2], ['mirror:-']],
    ['a zero and a negative together', [0, -1, 1], ['zero:x', 'mirror:y']],
  ])('%s', (_, factors, expected) => {
    expect(kinds(factors)).toEqual(expected);
  });

  it('suggests −1 for a tiny negative, keeping the mirror', () => {
    expect(scaleWarnings([-0.005, 1, 1])[0]?.suggestion).toBe(-1);
  });

  it('shows very small values in full', () => {
    expect(scaleWarnings([1, 1, 0.00001])[0]?.message).toContain('0.00001');
  });

  it('names the mirror plane, and mentions the pivot when there is one', () => {
    expect(scaleWarnings([1, -1, 1])[0]?.message).toContain('XZ plane');
    expect(scaleWarnings([-1, 1, 1], [1, 0, 0])[0]?.message).toContain('through the pivot');
  });
});

describe('withAxis', () => {
  it('changes one axis and leaves the original alone', () => {
    const original: Vec3 = [1, 0, 1];
    expect(withAxis(original, 'y', 1)).toEqual([1, 1, 1]);
    expect(original).toEqual([1, 0, 1]);
  });
});

describe('shapeState', () => {
  const cases: [string, Matrix4, ShapeState][] = [
    ['no change', opToMatrix(scale(1, 1, 1)), 'normal'],
    ['a mirror', opToMatrix(scale(-1, 1, 1)), 'mirrored'],
    ['two negatives', opToMatrix(scale(-1, -1, 1)), 'normal'],
    ['a zero scale', opToMatrix(scale(1, 0, 1)), 'flat'],
    ['flat wins over mirrored', opToMatrix(scale(-1, 0, 1)), 'flat'],
    ['a mirror inside a longer pipeline', composeAt([scale(-1, 1, 1), rotate('y', 90), translate(2, 0, 0)], 3, 'world'), 'mirrored'],
    ['two mirrors cancel', composeAt([scale(1, -1, 1), rotate('x', 30), scale(1, 1, -1)], 3, 'world'), 'normal'],
  ];

  it.each(cases)('%s', (_, matrix, expected) => {
    expect(shapeState(matrix)).toBe(expected);
  });

  it('agrees with Three.js’s rule for flipping faces (determinant < 0) whenever the object is not flat', () => {
    for (const [, matrix, state] of cases) {
      if (state !== 'flat') expect(state === 'mirrored').toBe(matrix.determinant() < 0);
    }
  });

  it('two negative scales are exactly a half turn', () => {
    expectMatrixNear(opToMatrix(scale(-1, -1, 1)), opToMatrix(rotate('z', 180)));
  });

  it('animating a mirror has to pass through flat', () => {
    const mirror = [scale(-1, 1, 1)];
    expect(shapeState(composeAt(mirror, 0.25, 'world'))).toBe('normal');
    expect(shapeState(composeAt(mirror, 0.5, 'world'))).toBe('flat');
    expect(shapeState(composeAt(mirror, 1, 'world'))).toBe('mirrored');
  });
});