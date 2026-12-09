// Informs user of potential missteps and errors
import type { Matrix4 } from 'three';
import type { Axis, Operation, Vec3 } from '../pipeline/types';
import { formatNumber } from './format';
import { EPSILON } from './matrix';
import { isOrigin } from './points';
import { linearRank } from './rank';

export const TINY_SCALE = 0.01;
export const HUGE_SCALE = 100;

// Called by cards to display warning/info
export type StepWarning = {
  kind: 'zero' | 'tiny' | 'huge' | 'mirror' | 'half-turn';
  severity: 'warning' | 'info';
  axis: Axis | null;
  suggestion: number | null;
  message: string;
};

export type ShapeState = 'normal' | 'flat' | 'mirrored';

const AXES = ['x', 'y', 'z'] as const;
const INDEX = { x: 0, y: 1, z: 2 } as const;
const NAME = { x: 'X', y: 'Y', z: 'Z' } as const;
const MIRROR_PLANE = { x: 'YZ', y: 'XZ', z: 'XY' } as const;

function show(value: number): string {
  return Math.abs(value) >= 0.001 ? formatNumber(value) : String(Number(value.toPrecision(3)));
}

// Checks each zxis for zero, tiny or huge values, then counts negative axes
export function scaleWarnings(factors: Vec3, pivot: Vec3 = [0, 0, 0]): StepWarning[] {
  const warnings: StepWarning[] = [];

  for (const axis of AXES) {
    const value = factors[INDEX[axis]];
    const size = Math.abs(value);
    if (size < EPSILON) {
      warnings.push({
        kind: 'zero',
        severity: 'warning',
        axis,
        suggestion: 1,
        message: `${NAME[axis]} is 0 and flattens the object. Did you mean 1?`,
      });
    } else if (size < TINY_SCALE) {
      const suggestion = value < 0 ? -1 : 1;
      warnings.push({
        kind: 'tiny',
        severity: 'warning',
        axis,
        suggestion,
        message: `${NAME[axis]} is ${show(value)}, which makes the object almost flat. Did you mean ${suggestion}?`,
      });
    } else if (size > HUGE_SCALE) {
      warnings.push({
        kind: 'huge',
        severity: 'warning',
        axis,
        suggestion: null,
        message: `${NAME[axis]} is ${show(value)}, which stretches the object ${show(size)} times and may push it out of view.`,
      });
    }
  }

  const negative = AXES.filter((axis) => factors[INDEX[axis]] < -EPSILON);
  const [first, second] = negative;
  const through = isOrigin(pivot) ? '' : ' through the pivot';

  if (negative.length === 1 && first) {
    warnings.push({
      kind: 'mirror',
      severity: 'info',
      axis: first,
      suggestion: null,
      message: `${NAME[first]} is negative, so this step mirrors the object across the ${MIRROR_PLANE[first]} plane${through}.`,
    });
  } else if (negative.length === 2 && first && second) {
    const other = AXES.find((axis) => !negative.includes(axis)) ?? 'z';
    warnings.push({
      kind: 'half-turn',
      severity: 'info',
      axis: null,
      suggestion: null,
      message: `${NAME[first]} and ${NAME[second]} are both negative. Two mirrors make a half turn (180° about ${NAME[other]}), so the object is turned, not mirrored.`,
    });
  } else if (negative.length === 3) {
    warnings.push({
      kind: 'mirror',
      severity: 'info',
      axis: null,
      suggestion: null,
      message: `All three are negative, so this step mirrors the object through ${isOrigin(pivot) ? 'the origin' : 'the pivot'}.`,
    });
  }

  return warnings;
}

export function stepWarnings(op: Operation): StepWarning[] {
  return op.kind === 'scale' ? scaleWarnings(op.factors, op.pivot) : [];
}

// Returns a copy of a VEC3 class with one axis changed
export function withAxis(v: Vec3, axis: Axis, value: number): Vec3 {
  const next: [number, number, number] = [...v];
  next[INDEX[axis]] = value;
  return next;
}

// states whether a whole matrix is normal/flattened or mirrored
export function shapeState(matrix: Matrix4): ShapeState {
  if (linearRank(matrix) < 3) return 'flat';
  return matrix.determinant() < 0 ? 'mirrored' : 'normal';
}