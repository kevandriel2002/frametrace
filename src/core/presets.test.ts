import { describe, expect, it } from 'vitest';
import { shapeState } from './math/guardrails';
import { matricesEqual } from './math/matrix';
import { transformPoints } from './math/points';
import { MODEL_CENTRES } from './models';
import { composePipeline } from './pipeline/compose';
import { rotationMatrix } from './pipeline/operations';
import type { Vec3 } from './pipeline/types';
import { otherVariant, PRESET_IDS, PRESETS } from './presets';

function expectNear(actual: Vec3 | undefined, expected: Vec3): void {
  expect(actual).toBeDefined();
  actual?.forEach((v, i) => expect(v).toBeCloseTo(expected[i] ?? NaN, 9));
}

function centreAfter(id: 'order' | 'pivot', variant: 0 | 1): Vec3 | undefined {
  const preset = PRESETS[id];
  return transformPoints(composePipeline(preset.variants[variant].pipeline), [MODEL_CENTRES[preset.model]])[0];
}

describe('preset list', () => {
  it('lists every preset once, under its own id', () => {
    expect(new Set(PRESET_IDS).size).toBe(PRESET_IDS.length);
    for (const id of PRESET_IDS) expect(PRESETS[id].id).toBe(id);
  });

  it('gives every preset two variants that end in different poses', () => {
    for (const id of PRESET_IDS) {
      const [a, b] = PRESETS[id].variants;
      expect(matricesEqual(composePipeline(a.pipeline), composePipeline(b.pipeline))).toBe(false);
    }
  });

  it('swaps between the two variants', () => {
    expect(otherVariant(0)).toBe(1);
    expect(otherVariant(1)).toBe(0);
  });
});

describe('order preset', () => {
  it('uses the same two steps, in opposite orders', () => {
    const [a, b] = PRESETS.order.variants;
    expect(b.pipeline).toEqual([...a.pipeline].reverse());
  });

  it('ends at (3, 0, 0) when rotating first and at (0, 0, −3) when translating first', () => {
    const house: Vec3 = [0, 0, 0];
    const [a, b] = PRESETS.order.variants;
    expectNear(transformPoints(composePipeline(a.pipeline), [house])[0], [3, 0, 0]);
    expectNear(transformPoints(composePipeline(b.pipeline), [house])[0], [0, 0, -3]);
  });
});

describe('reflection preset', () => {
  it('makes a true mirror with one negative axis', () => {
    const m = composePipeline(PRESETS.reflection.variants[0].pipeline);
    expect(m.determinant()).toBeCloseTo(-1, 12);
    expect(shapeState(m)).toBe('mirrored');
  });

  it('makes a 180° turn about Z with two negative axes', () => {
    const m = composePipeline(PRESETS.reflection.variants[1].pipeline);
    expect(m.determinant()).toBeCloseTo(1, 12);
    expect(shapeState(m)).toBe('normal');
    expect(matricesEqual(m, rotationMatrix('z', 180))).toBe(true);
  });
});

describe('pivot preset', () => {
  it('swings the cube round the origin when the pivot is the origin', () => {
    expectNear(centreAfter('pivot', 0), [-0.5, 3.5, 0.5]);
  });

  it('keeps the cube’s centre where the move left it when the pivot is that centre', () => {
    expectNear(centreAfter('pivot', 1), [3.5, 0.5, 0.5]);
  });
});