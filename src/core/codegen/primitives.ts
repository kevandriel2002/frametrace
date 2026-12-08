import type { Matrix4 } from 'three';
import { isOrigin } from '../math/points';
import { opToMatrix, rotate, scale, translate } from '../pipeline/operations';
import type { FrameMode } from '../pipeline/playhead';
import type { Axis, Operation, Pipeline, Vec3 } from '../pipeline/types';

export type Primitive =
  | { kind: 'translate'; v: Vec3 }
  | { kind: 'rotate'; axis: Axis; angleDeg: number }
  | { kind: 'scale'; v: Vec3 };

export type CodeStep = { number: number; op: Operation; parts: Primitive[] };

const negate = ([x, y, z]: Vec3): Vec3 => [-x, -y, -z];

function aroundPivot(step: Primitive, pivot: Vec3): Primitive[] {
  if (isOrigin(pivot)) return [step];
  return [{ kind: 'translate', v: negate(pivot) }, step, { kind: 'translate', v: pivot }];
}

export function primitives(op: Operation): Primitive[] {
  switch (op.kind) {
    case 'translate':
      return [{ kind: 'translate', v: op.offset }]; // ← your fields
    case 'rotate':
      return aroundPivot({ kind: 'rotate', axis: op.axis, angleDeg: op.angleDeg }, op.pivot);
    case 'scale':
      return aroundPivot({ kind: 'scale', v: op.factors }, op.pivot); // ← your fields
  }
}

export function callOrder(pipeline: Pipeline, mode: FrameMode): CodeStep[] {
  const steps = pipeline.map((op, i) => ({ number: i + 1, op, parts: primitives(op) }));
  if (mode === 'world') return steps;
  return steps.reverse().map((step) => ({ ...step, parts: [...step.parts].reverse() }));
}

export function primitiveMatrix(part: Primitive): Matrix4 {
  switch (part.kind) {
    case 'translate':
      return opToMatrix(translate(...part.v));
    case 'rotate':
      return opToMatrix(rotate(part.axis, part.angleDeg));
    case 'scale':
      return opToMatrix(scale(...part.v));
  }
}

export function jsNumber(value: number): string {
  return Object.is(value, -0) ? '0' : String(value);
}