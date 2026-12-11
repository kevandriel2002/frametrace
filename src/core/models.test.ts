import { describe, expect, it } from 'vitest';
import { HIGHLIGHTED_VERTEX, MODEL_BOUNDS, MODEL_CENTRES, MODEL_KINDS, MODEL_VERTICES, type ModelKind } from './models';
import type { Vec3 } from './pipeline/types';

function inside(p: Vec3, kind: ModelKind): boolean {
  const { min, max } = MODEL_BOUNDS[kind];
  return p.every((v, i) => v >= (min[i] ?? NaN) - 1e-12 && v <= (max[i] ?? NaN) + 1e-12);
}
describe('model data', () => {
  it('gives the cube the eight distinct corners of the unit cube', () => {
    const corners = MODEL_VERTICES.cube;
    expect(new Set(corners.map((p) => p.join(','))).size).toBe(8);
    expect(corners.every((p) => p.every((v) => v === 0 || v === 1))).toBe(true);
  });

  it('highlights a real vertex for every labelled model', () => {
    for (const kind of MODEL_KINDS) {
      const index = HIGHLIGHTED_VERTEX[kind];
      if (index === null) expect(MODEL_VERTICES[kind]).toHaveLength(0);
      else expect(MODEL_VERTICES[kind][index]).toBeDefined();
    }
  });

  it('highlights the far corner of the cube', () => {
    expect(MODEL_VERTICES.cube[HIGHLIGHTED_VERTEX.cube ?? -1]).toEqual([1, 1, 1]);
  });

  it('gives every model a box with min below max', () => {
    for (const kind of MODEL_KINDS) {
      const { min, max } = MODEL_BOUNDS[kind];
      expect(min.every((v, i) => v <= (max[i] ?? NaN))).toBe(true);
    }
  });

  it('keeps every labelled vertex and every centre inside the box', () => {
    for (const kind of MODEL_KINDS) {
      expect(MODEL_VERTICES[kind].every((p) => inside(p, kind))).toBe(true);
      expect(inside(MODEL_CENTRES[kind], kind)).toBe(true);
    }
  });
});