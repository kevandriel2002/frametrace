import { describe, expect, it } from 'vitest';
import { contrastRatio, relativeLuminance } from './contrast';

const BACKGROUND = '#0f1115';

const CODE_COLOURS: Record<string, string> = {
  keyword: '#c586c0',
  string: '#ce9178',
  number: '#b5cea8',
  comment: '#6a9955',
  function: '#dcdcaa',
  type: '#4ec9b0',
  property: '#9cdcfe',
  constant: '#4fc1ff',
  punctuation: '#8a909c',
};

describe('contrastRatio', () => {
  it('gives 21 for black on white and 1 for a colour on itself', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 9);
    expect(contrastRatio('#7aa2ff', '#7aa2ff')).toBeCloseTo(1, 12);
  });

  it('does not care which colour comes first', () => {
    expect(contrastRatio('#0f1115', '#e6e8ec')).toBeCloseTo(contrastRatio('#e6e8ec', '#0f1115'), 12);
  });

  it('rejects colours that are not #rrggbb', () => {
    expect(() => relativeLuminance('red')).toThrow();
  });
});

describe('code colours', () => {
  it.each(Object.entries(CODE_COLOURS))('%s meets WCAG AA (4.5:1) on the code background', (_, colour) => {
    expect(contrastRatio(colour, BACKGROUND)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('interface text', () => {
  it('shows error messages in a red that meets WCAG AA on the panel', () => {
    expect(contrastRatio('#f2777a', '#181b21')).toBeGreaterThanOrEqual(4.5);
  });
});