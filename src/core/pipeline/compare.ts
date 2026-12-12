// COmpares pipelines
import type { Operation, Pipeline, Vec3 } from './types';

export function vec3Equal(a: Vec3, b: Vec3): boolean {
  return a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
}

export function operationsEqual(a: Operation, b: Operation): boolean {
  switch (a.kind) {
    case 'translate':
      return b.kind === 'translate' && vec3Equal(a.offset, b.offset);
    case 'rotate':
      return b.kind === 'rotate' && a.axis === b.axis && a.angleDeg === b.angleDeg && vec3Equal(a.pivot, b.pivot);
    case 'scale':
      return b.kind === 'scale' && vec3Equal(a.factors, b.factors) && vec3Equal(a.pivot, b.pivot);
  }
}

export function pipelinesEqual(a: Pipeline, b: Pipeline): boolean {
  return (
    a.length === b.length &&
    a.every((op, i) => {
      const other = b[i];
      return other !== undefined && operationsEqual(op, other);
    })
  );
}