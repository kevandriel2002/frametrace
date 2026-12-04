import { Matrix4 } from 'three';
import { describe, expect, it } from 'vitest';
import { opToMatrix, rotate, scale, translate } from '../pipeline/operations';
import { composeAt } from '../pipeline/playhead';
import { cell } from './matrix';
import { transformPoints } from './points';
import { cellWorking, pointWorking } from './working';

describe('cellWorking', () => {
  it('works out row 3, column 4 of R_y(90°) · T(3, 0, 0) as −3', () => {
    const working = cellWorking(opToMatrix(rotate('y', 90)), opToMatrix(translate(3, 0, 0)), 2, 3);
    expect(working.terms[0]?.left).toBeCloseTo(-1, 9);
    expect(working.terms[0]?.right).toBe(3);
    expect(working.terms[3]?.right).toBe(1);
    expect(working.value).toBeCloseTo(-3, 9);
  });

  it('matches every cell of the real product', () => {
    const left = composeAt([scale(1, 2, 1), rotate('x', 30, [0, 1, 0])], 2, 'world');
    const right = composeAt([translate(1, -2, 0.5), rotate('z', -45)], 2, 'world');
    const product = new Matrix4().multiplyMatrices(left, right);
    for (let row = 0; row < 4; row += 1) {
      for (let col = 0; col < 4; col += 1) {
        expect(cellWorking(left, right, row, col).value).toBeCloseTo(cell(product, row, col), 9);
      }
    }
  });
});

describe('pointWorking', () => {
  const matrix = composeAt([scale(2, 1, 1), rotate('z', 90), translate(1, 0, 0)], 3, 'world');

  it('takes (1, 1, 0) to (0, 2, 0)', () => {
    const [x, y, z, w] = pointWorking(matrix, [1, 1, 0]);
    expect(x?.value).toBeCloseTo(0, 9);
    expect(y?.value).toBeCloseTo(2, 9);
    expect(z?.value).toBeCloseTo(0, 9);
    expect(w?.value).toBeCloseTo(1, 9);
  });

  it('agrees with transformPoints', () => {
    const [moved] = transformPoints(matrix, [[0.5, -1, 2]]);
    const rows = pointWorking(matrix, [0.5, -1, 2]);
    moved?.forEach((value, i) => expect(rows[i]?.value).toBeCloseTo(value, 9));
  });
});