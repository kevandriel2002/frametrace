import { describe, expect, it } from 'vitest';
import { rotate, scale, translate } from '../pipeline/operations';
import { glmSnippet } from './glm';
import { tokenize, type Token, type TokenKind } from './highlight';
import { threeSnippet } from './three';

function kindOf(tokens: Token[], text: string): TokenKind | undefined {
  return tokens.find((token) => token.text === text)?.kind;
}

const PIPELINE = [scale(1, 1.5, 1), rotate('y', -45, [0.5, 0.5, 0.5]), translate(3, 0, 1e-7)];

describe('tokenize', () => {
  it('loses nothing: the tokens join back into the exact code', () => {
    for (const mode of ['world', 'local'] as const) {
      const code = threeSnippet(PIPELINE, mode);
      expect(tokenize(code, 'javascript').map((t) => t.text).join('')).toBe(code);
    }
    const glm = glmSnippet(PIPELINE);
    expect(tokenize(glm, 'cpp').map((t) => t.text).join('')).toBe(glm);
  });

  it('colours the parts of a Three.js line', () => {
    const tokens = tokenize("m.premultiply(new THREE.Matrix4().makeScale(1, 1.5, 1));", 'javascript');
    expect(kindOf(tokens, 'm')).toBe('plain');
    expect(kindOf(tokens, 'premultiply')).toBe('function');
    expect(kindOf(tokens, 'new')).toBe('keyword');
    expect(kindOf(tokens, 'THREE')).toBe('type');
    expect(kindOf(tokens, 'Matrix4')).toBe('type');
    expect(kindOf(tokens, 'makeScale')).toBe('function');
    expect(kindOf(tokens, '1.5')).toBe('number');
    expect(kindOf(tokens, '(')).toBe('punctuation');
  });

  it('keeps a whole comment together, even with brackets and numbers inside', () => {
    const tokens = tokenize('// 2. Ry(45°) about (1, 0, 0)\nconst m = 1;', 'javascript');
    expect(tokens[0]).toEqual({ kind: 'comment', text: '// 2. Ry(45°) about (1, 0, 0)' });
    expect(kindOf(tokens, 'const')).toBe('keyword');
  });

  it('reads strings, properties and import keywords', () => {
    const tokens = tokenize("import * as THREE from 'three';\nobject.matrixAutoUpdate = false;", 'javascript');
    expect(kindOf(tokens, "'three'")).toBe('string');
    expect(kindOf(tokens, 'from')).toBe('keyword');
    expect(kindOf(tokens, 'matrixAutoUpdate')).toBe('property');
    expect(kindOf(tokens, 'false')).toBe('keyword');
  });

  it('reads numbers with exponents and the C++ f suffix as one token', () => {
    expect(kindOf(tokenize('x = 1e-7;', 'javascript'), '1e-7')).toBe('number');
    expect(kindOf(tokenize('glm::vec3(0.5f, 1.0f, 0.0f)', 'cpp'), '0.5f')).toBe('number');
  });

  it('colours the parts of a GLM snippet', () => {
    const tokens = tokenize(
      '#include <glm/glm.hpp>\nglm::mat4 m(1.0f);\nglUniformMatrix4fv(modelLocation, 1, GL_FALSE, glm::value_ptr(m));',
      'cpp',
    );
    expect(kindOf(tokens, '#include')).toBe('keyword');
    expect(kindOf(tokens, '<glm/glm.hpp>')).toBe('string');
    expect(kindOf(tokens, 'glm')).toBe('type');
    expect(kindOf(tokens, 'mat4')).toBe('type');
    expect(kindOf(tokens, 'glUniformMatrix4fv')).toBe('function');
    expect(kindOf(tokens, 'GL_FALSE')).toBe('constant');
    expect(kindOf(tokens, 'value_ptr')).toBe('function');
  });

  it('treats the name in a C++ declaration like m(1.0f) as a variable, not a function', () => {
    const tokens = tokenize('glm::mat4 m(1.0f);', 'cpp');
    expect(kindOf(tokens, 'm')).toBe('plain');
  });

  it('returns nothing for empty code', () => {
    expect(tokenize('', 'javascript')).toEqual([]);
  });
});