import { formatOperation } from '../pipeline/describe';
import type { Pipeline, Vec3 } from '../pipeline/types';
import { callOrder, jsNumber, type Primitive } from './primitives';

const AXIS_VECTOR = {
  x: 'glm::vec3(1.0f, 0.0f, 0.0f)',
  y: 'glm::vec3(0.0f, 1.0f, 0.0f)',
  z: 'glm::vec3(0.0f, 0.0f, 1.0f)',
} as const;

export function cppFloat(value: number): string {
  const text = jsNumber(value);
  return /[.e]/.test(text) ? `${text}f` : `${text}.0f`;
}

const vec3 = (v: Vec3): string => `glm::vec3(${v.map((n) => cppFloat(n)).join(', ')})`;

function glmCall(part: Primitive): string {
  switch (part.kind) {
    case 'translate':
      return `m = glm::translate(m, ${vec3(part.v)});`;
    case 'rotate':
      return `m = glm::rotate(m, glm::radians(${cppFloat(part.angleDeg)}), ${AXIS_VECTOR[part.axis]});`;
    case 'scale':
      return `m = glm::scale(m, ${vec3(part.v)});`;
  }
}

export function glmCode(pipeline: Pipeline): string[] {
  const lines = ['glm::mat4 m(1.0f);'];
  if (pipeline.length === 0) lines.push('// No steps yet, so m stays the identity.');
  for (const step of callOrder(pipeline, 'local')) {
    lines.push(`// ${step.number}. ${formatOperation(step.op)}`);
    lines.push(...step.parts.map((part) => glmCall(part)));
  }
  return lines;
}

export function glmSnippet(pipeline: Pipeline): string {
  return [
    '#include <glm/glm.hpp>',
    '#include <glm/gtc/matrix_transform.hpp>',
    '#include <glm/gtc/type_ptr.hpp>',
    '',
    '// GLM multiplies each call on the right (m = m * T), so the last step is written first.',
    ...glmCode(pipeline),
    '',
    '// GLM stores matrices column-major, like OpenGL, so no transpose is needed (GL_FALSE).',
    'glUniformMatrix4fv(modelLocation, 1, GL_FALSE, glm::value_ptr(m));',
  ].join('\n');
}