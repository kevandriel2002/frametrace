import type { Matrix4 } from 'three';
import { describe, expect, it } from 'vitest';
import { rotate, scale, translate } from '../pipeline/operations';
import { composeAt } from '../pipeline/playhead';
import type { Pipeline } from '../pipeline/types';
import { runThreeCode } from './runThree';
import { threeMatrixCode, threeSnippet } from './three';

function expectMatrixNear(actual: Matrix4, expected: Matrix4): void {
  actual.elements.forEach((value, i) => expect(value).toBeCloseTo(expected.elements[i] ?? NaN, 9));
}

const pipelines: [string, Pipeline][] = [
  ['no steps', []],
  ['translate then rotate', [translate(3, 0, 0), rotate('y', 90)]],
  ['pivots on scale and rotate', [scale(2, 1, 1, [1, 0, 0]), rotate('z', -45, [0.5, 0.5, 0]), translate(0, -1, 2)]],
  ['a mirror and a large angle', [scale(-1, 1, 1), rotate('x', 270), translate(-0.5, 0, 0)]],
];

describe.each(['world', 'local'] as const)('generated Three.js code, %s reading', (mode) => {
  it.each(pipelines)('runs and builds the same matrix as the maths core (%s)', (_, pipeline) => {
    expectMatrixNear(runThreeCode(threeMatrixCode(pipeline, mode)), composeAt(pipeline, pipeline.length, mode));
  });
});

describe('threeMatrixCode', () => {
  const pipeline: Pipeline = [translate(3, 0, 0), rotate('y', 90)];
  const translateCall = 'makeTranslation(3, 0, 0)';
  const rotateCall = 'makeRotationY(THREE.MathUtils.degToRad(90))';
  const lineWith = (lines: string[], text: string) => lines.findIndex((line) => line.includes(text));

  it('world: premultiply, in pipeline order', () => {
    const lines = threeMatrixCode(pipeline, 'world');
    expect(lines).toContain(`m.premultiply(new THREE.Matrix4().${translateCall});`);
    expect(lineWith(lines, translateCall)).toBeLessThan(lineWith(lines, rotateCall));
  });

  it('local: multiply, last step first', () => {
    const lines = threeMatrixCode(pipeline, 'local');
    expect(lines).toContain(`m.multiply(new THREE.Matrix4().${rotateCall});`);
    expect(lineWith(lines, rotateCall)).toBeLessThan(lineWith(lines, translateCall));
  });

  it('wraps everything in a usable snippet', () => {
    const snippet = threeSnippet(pipeline, 'world');
    expect(snippet).toContain("import * as THREE from 'three';");
    expect(snippet).toContain('object.matrix.copy(m);');
  });
});