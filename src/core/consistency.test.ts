import { Matrix4 } from 'three';
import { describe, expect, it } from 'vitest';
import { runThreeCode } from './codegen/runThree';
import { threeMatrixCode } from './codegen/three';
import { transformPoints } from './math/points';
import { pointWorking } from './math/working';
import { MODEL_CENTRES } from './models';
import { productFactors } from './pipeline/factors';
import { rotate, scale, translate } from './pipeline/operations';
import { composeAt } from './pipeline/playhead';
import { guidePoint, rotationGuide } from './pipeline/rotationGuide';
import type { Operation, Pipeline, Vec3 } from './pipeline/types';

function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(next: () => number, options: readonly T[]): T {
  const choice = options[Math.floor(next() * options.length)];
  if (choice === undefined) throw new Error('no options');
  return choice;
}

const VALUES = [-2, -1, -0.5, 0.5, 1, 1.5, 3] as const;
const ANGLES = [-270, -90, -45, 30, 60, 90, 135, 180, 360] as const;
const PIVOTS: readonly Vec3[] = [[0, 0, 0], [0, 0, 0], [1, 0, 0], [0.5, 0.5, 0.5], [-1, 2, 0]];
const AXES = ['x', 'y', 'z'] as const;

function randomStep(next: () => number): Operation {
  const kind = pick(next, ['translate', 'rotate', 'scale'] as const);
  if (kind === 'translate') return translate(pick(next, VALUES), pick(next, VALUES), pick(next, VALUES));
  if (kind === 'rotate') return rotate(pick(next, AXES), pick(next, ANGLES), pick(next, PIVOTS));
  return scale(pick(next, VALUES), pick(next, VALUES), pick(next, VALUES), pick(next, PIVOTS));
}

function randomPipeline(seed: number): Pipeline {
  const next = seeded(seed);
  return Array.from({ length: 1 + Math.floor(next() * 5) }, () => randomStep(next));
}

function expectMatrixNear(actual: Matrix4, expected: Matrix4): void {
  actual.elements.forEach((value, i) => expect(value).toBeCloseTo(expected.elements[i] ?? NaN, 6));
}

function expectPointNear(actual: readonly number[], expected: readonly number[]): void {
  actual.forEach((value, i) => expect(value).toBeCloseTo(expected[i] ?? NaN, 6));
}

const centre = MODEL_CENTRES.cube;
const seeds = Array.from({ length: 40 }, (_, i) => i + 1);

describe.each(seeds)('every view agrees (random pipeline %i)', (seed) => {
  const pipeline = randomPipeline(seed);
  const times = Array.from({ length: pipeline.length * 2 }, (_, i) => (i + 1) / 2);

  it('ends with the same product in both readings', () => {
    expectMatrixNear(composeAt(pipeline, pipeline.length, 'local'), composeAt(pipeline, pipeline.length, 'world'));
  });

  it.each(['world', 'local'] as const)('code drawer: running the code gives the product (%s)', (mode) => {
    expectMatrixNear(runThreeCode(threeMatrixCode(pipeline, mode)), composeAt(pipeline, pipeline.length, mode));
  });

  it.each(['world', 'local'] as const)('inspector and rotation ring agree with the 3D view at every half step (%s)', (mode) => {
    for (const t of times) {
      const product = composeAt(pipeline, t, mode);

      const factors = productFactors(pipeline, t, mode);
      if (factors) expectMatrixNear(new Matrix4().multiplyMatrices(factors.left, factors.right), product);

      const [moved] = transformPoints(product, [centre]);
      if (!moved) throw new Error('expected a point');
      expectPointNear(pointWorking(product, centre).slice(0, 3).map((row) => row.value), moved);

      const guide = rotationGuide(pipeline, t, mode, centre);
      if (guide?.followsObject) expectPointNear(guidePoint(guide, guide.sweptDeg), moved);
    }
  });
});