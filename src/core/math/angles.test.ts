import { describe, expect, it } from 'vitest';
import { toDegrees, toRadians } from './angles';
import { piFraction } from './angles';

describe('angle conversion', () => {
  it('converts 180° to π', () => {
    expect(toRadians(180)).toBeCloseTo(Math.PI);
  });

  it('round-trips degrees → radians → degrees', () => {
    expect(toDegrees(toRadians(37))).toBeCloseTo(37);
  });
});

describe('piFraction', () => {
  it.each([
    [45, 'π/4'],
    [90, 'π/2'],
    [180, 'π'],
    [270, '3π/2'],
    [360, '2π'],
    [-90, '−π/2'],
    [120, '2π/3'],
    [15, 'π/12'],
    [0, '0'],
  ])('%i° is %s', (degrees, expected) => {
    expect(piFraction(degrees)).toBe(expected);
  });

  it('gives nothing for angles without a neat fraction', () => {
    expect(piFraction(37)).toBeNull();
    expect(piFraction(22.5)).toBeNull();
    expect(piFraction(1)).toBeNull();
  });
});