import { describe, expect, it } from 'vitest';
import { pipelinesEqual } from './compare';
import { rotate, scale, translate } from './operations';

describe('pipelinesEqual', () => {
  it('matches two separately built copies of the same pipeline', () => {
    expect(pipelinesEqual([translate(1, 2, 3), rotate('y', 45)], [translate(1, 2, 3), rotate('y', 45)])).toBe(true);
  });

  it('spots a changed value', () => {
    expect(pipelinesEqual([translate(1, 2, 3)], [translate(1, 2, 4)])).toBe(false);
  });

  it('spots a changed axis or pivot', () => {
    expect(pipelinesEqual([rotate('y', 45)], [rotate('x', 45)])).toBe(false);
    expect(pipelinesEqual([rotate('y', 45)], [rotate('y', 45, [1, 0, 0])])).toBe(false);
    expect(pipelinesEqual([scale(2, 2, 2)], [scale(2, 2, 2, [0, 1, 0])])).toBe(false);
  });

  it('spots a different order or length', () => {
    expect(pipelinesEqual([translate(1, 0, 0), rotate('z', 90)], [rotate('z', 90), translate(1, 0, 0)])).toBe(false);
    expect(pipelinesEqual([translate(1, 0, 0)], [translate(1, 0, 0), translate(1, 0, 0)])).toBe(false);
  });

  it('treats different kinds as different even with the same numbers', () => {
    expect(pipelinesEqual([translate(2, 2, 2)], [scale(2, 2, 2)])).toBe(false);
  });

  it('compares exactly, so 370° and 10° count as different pipelines', () => {
    expect(pipelinesEqual([rotate('z', 370)], [rotate('z', 10)])).toBe(false);
  });
});