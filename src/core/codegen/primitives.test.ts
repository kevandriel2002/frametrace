import { Matrix4 } from 'three';
import { describe, expect, it } from 'vitest';
import { opToMatrix, rotate, scale, translate } from '../pipeline/operations';
import { composeAt } from '../pipeline/playhead';
import type { Operation, Pipeline } from '../pipeline/types';
import { callOrder, jsNumber, primitiveMatrix, primitives } from './primitives';

function expectMatrixNear(actual: Matrix4, expected: Matrix4): void {
  actual.elements.forEach((value, i) => expect(value).toBeCloseTo(expected.elements[i] ?? NaN, 9));
}

const steps: [string, Operation][] = [
  ['a translation', translate(3, -1, 0.5)],
  ['a rotation about the origin', rotate('y', 90)],
  ['a rotation about a point', rotate('z', 45, [1, 2, 0])],
  ['a scale about a point', scale(2, 0.5, 1, [0.5, 0.5, 0.5])],
];

const pipeline: Pipeline = [scale(2, 1, 1, [1, 0, 0]), rotate('z', -45, [0.5, 0.5, 0]), translate(0, -1, 2)];

describe('primitives', () => {
  it.each(steps)('multiply back to the step itself (%s)', (_, op) => {
    const m = new Matrix4();
    for (const part of primitives(op)) m.premultiply(primitiveMatrix(part));
    expectMatrixNear(m, opToMatrix(op));
  });

  it('keeps a step about the origin as one call', () => {
    expect(primitives(rotate('y', 90))).toHaveLength(1);
  });

  it('wraps a pivot in two translations: to the origin first, back last', () => {
    const parts = primitives(rotate('z', 45, [1, 2, 0]));
    expect(parts.map((part) => part.kind)).toEqual(['translate', 'rotate', 'translate']);
    expect(parts[2]).toEqual({ kind: 'translate', v: [1, 2, 0] });
  });
});

describe('callOrder', () => {
  it('world order with premultiply builds the product', () => {
    const m = new Matrix4();
    for (const step of callOrder(pipeline, 'world')) for (const part of step.parts) m.premultiply(primitiveMatrix(part));
    expectMatrixNear(m, composeAt(pipeline, pipeline.length, 'world'));
  });

  it('local order with multiply builds the same product', () => {
    const m = new Matrix4();
    for (const step of callOrder(pipeline, 'local')) for (const part of step.parts) m.multiply(primitiveMatrix(part));
    expectMatrixNear(m, composeAt(pipeline, pipeline.length, 'world'));
  });

  it('keeps each step’s pipeline number when reversed', () => {
    expect(callOrder(pipeline, 'local').map((step) => step.number)).toEqual([3, 2, 1]);
  });
});

describe('jsNumber', () => {
  it('writes numbers exactly, without −0', () => {
    expect(jsNumber(0.1)).toBe('0.1');
    expect(jsNumber(-0)).toBe('0');
    expect(Number(jsNumber(1 / 3))).toBe(1 / 3);
  });
});