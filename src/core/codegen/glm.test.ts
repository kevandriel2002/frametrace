import { describe, expect, it } from 'vitest';
import { rotate, translate } from '../pipeline/operations';
import { cppFloat, glmCode } from './glm';

describe('glmCode', () => {
  it('writes the last step first, multiplying on the right', () => {
    const lines = glmCode([translate(3, 0, 0), rotate('y', 90)]);
    const rotateLine = lines.indexOf('m = glm::rotate(m, glm::radians(90.0f), glm::vec3(0.0f, 1.0f, 0.0f));');
    const translateLine = lines.indexOf('m = glm::translate(m, glm::vec3(3.0f, 0.0f, 0.0f));');
    expect(rotateLine).toBeGreaterThan(0);
    expect(translateLine).toBeGreaterThan(rotateLine);
  });

  it('writes a pivot as translate(p), the step, translate(−p)', () => {
    const lines = glmCode([rotate('z', 45, [1, 2, 0])]);
    const there = lines.indexOf('m = glm::translate(m, glm::vec3(1.0f, 2.0f, 0.0f));');
    const turn = lines.indexOf('m = glm::rotate(m, glm::radians(45.0f), glm::vec3(0.0f, 0.0f, 1.0f));');
    const back = lines.indexOf('m = glm::translate(m, glm::vec3(-1.0f, -2.0f, 0.0f));');
    expect(there).toBeGreaterThan(0);
    expect(turn).toBeGreaterThan(there);
    expect(back).toBeGreaterThan(turn);
  });
});

describe('cppFloat', () => {
  it.each([
    [3, '3.0f'],
    [0.5, '0.5f'],
    [-2, '-2.0f'],
    [-0, '0.0f'],
    [1e-7, '1e-7f'],
  ])('%d is written as %s', (value, expected) => {
    expect(cppFloat(value)).toBe(expected);
  });
});