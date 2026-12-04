import type { Matrix4 } from 'three';
import type { Vec3 } from '../pipeline/types';
import { cell } from './matrix';

export type Term = { left: number; right: number };
export type Working = { terms: Term[]; value: number };

const INDICES = [0, 1, 2, 3] as const;

function working(terms: Term[]): Working {
  return { terms, value: terms.reduce((sum, term) => sum + term.left * term.right, 0) };
}

export function cellWorking(left: Matrix4, right: Matrix4, row: number, col: number): Working {
  return working(INDICES.map((k) => ({ left: cell(left, row, k), right: cell(right, k, col) })));
}

export function pointWorking(matrix: Matrix4, point: Vec3): Working[] {
  const column = [point[0], point[1], point[2], 1] as const;
  return INDICES.map((row) =>
    working(INDICES.map((k) => ({ left: cell(matrix, row, k), right: column[k] }))),
  );
}