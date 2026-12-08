import { formatOperation } from '../pipeline/describe';
import type { FrameMode } from '../pipeline/playhead';
import type { Pipeline } from '../pipeline/types';
import { callOrder, jsNumber, type Primitive } from './primitives';

const ROTATE_METHOD = { x: 'makeRotationX', y: 'makeRotationY', z: 'makeRotationZ' } as const;

const numbers = (values: readonly number[]): string => values.map((n) => jsNumber(n)).join(', ');

function threeMatrix(part: Primitive): string {
  switch (part.kind) {
    case 'translate':
      return `new THREE.Matrix4().makeTranslation(${numbers(part.v)})`;
    case 'rotate':
      return `new THREE.Matrix4().${ROTATE_METHOD[part.axis]}(THREE.MathUtils.degToRad(${jsNumber(part.angleDeg)}))`;
    case 'scale':
      return `new THREE.Matrix4().makeScale(${numbers(part.v)})`;
  }
}

export function threeMatrixCode(pipeline: Pipeline, mode: FrameMode): string[] {
  const method = mode === 'world' ? 'premultiply' : 'multiply';
  const lines = ['const m = new THREE.Matrix4();'];
  if (pipeline.length === 0) lines.push('// No steps yet, so m stays the identity.');
  for (const step of callOrder(pipeline, mode)) {
    lines.push(`// ${step.number}. ${formatOperation(step.op)}`);
    if (step.parts.length > 1) {
      lines.push(
        mode === 'world'
          ? '//    about a pivot: move it to the origin, apply, move it back'
          : '//    about a pivot: T(p) · step · T(−p), written left to right',
      );
    }
    for (const part of step.parts) lines.push(`m.${method}(${threeMatrix(part)});`);
  }
  return lines;
}

export function threeSnippet(pipeline: Pipeline, mode: FrameMode): string {
  const intro =
    mode === 'world'
      ? '// World reading: each step multiplies on the left (premultiply), in pipeline order.'
      : '// Local reading: the same product, built left to right (multiply), last step first.';
  return [
    "import * as THREE from 'three';",
    '',
    intro,
    ...threeMatrixCode(pipeline, mode),
    '',
    '// Set the matrix directly: position, rotation and scale would rebuild it in a fixed T·R·S order.',
    'object.matrixAutoUpdate = false;',
    'object.matrix.copy(m);',
    'object.matrixWorldNeedsUpdate = true;',
  ].join('\n');
}