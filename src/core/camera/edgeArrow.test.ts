import { describe, expect, it } from 'vitest';
import { edgeArrow, formatDistance } from './edgeArrow';

const W = 800;
const H = 600;
const INSET = 28;

function expectArrow(actual: ReturnType<typeof edgeArrow>, x: number, y: number, angleDeg: number): void {
  expect(actual.x).toBeCloseTo(x, 9);
  expect(actual.y).toBeCloseTo(y, 9);
  expect(actual.angleDeg).toBeCloseTo(angleDeg, 9);
}

describe('edgeArrow', () => {
  it('sits on the right edge, pointing right, for an object to the right', () => {
    expectArrow(edgeArrow(5, 0, W, H, INSET), W - INSET, H / 2, 0);
  });

  it('sits on the top edge, pointing up, for an object above (screen y is flipped)', () => {
    expectArrow(edgeArrow(0, 5, W, H, INSET), W / 2, INSET, -90);
  });

  it('sits on the left edge for an object to the left', () => {
    expectArrow(edgeArrow(-5, 0, W, H, INSET), INSET, H / 2, 180);
  });

  it('hits the top edge first for a 45° direction on a wide view', () => {
    const arrow = edgeArrow(1, 1, W, H, INSET);
    expect(arrow.y).toBeCloseTo(INSET, 9);
    expect(arrow.x).toBeCloseTo(W / 2 + (H / 2 - INSET), 9);
    expect(arrow.angleDeg).toBeCloseTo(-45, 9);
  });

  it('points down when there is no sideways direction', () => {
    expectArrow(edgeArrow(0, 0, W, H, INSET), W / 2, H - INSET, 90);
  });

  it('only cares about direction, not distance', () => {
    const near = edgeArrow(0.3, -0.1, W, H, INSET);
    const far = edgeArrow(3e6, -1e6, W, H, INSET);
    expect(far.x).toBeCloseTo(near.x, 6);
    expect(far.y).toBeCloseTo(near.y, 6);
  });

  it('always stays inside the inset rectangle', () => {
    for (let i = 0; i < 200; i++) {
      const angle = (i / 200) * 2 * Math.PI;
      const { x, y } = edgeArrow(Math.cos(angle), Math.sin(angle), W, H, INSET);
      expect(x).toBeGreaterThanOrEqual(INSET - 1e-9);
      expect(x).toBeLessThanOrEqual(W - INSET + 1e-9);
      expect(y).toBeGreaterThanOrEqual(INSET - 1e-9);
      expect(y).toBeLessThanOrEqual(H - INSET + 1e-9);
    }
  });

  it('stays in the middle of a viewport too small for the inset', () => {
    const { x, y } = edgeArrow(1, 1, 40, 30, INSET);
    expect(x).toBe(20);
    expect(y).toBe(15);
  });
});

describe('formatDistance', () => {
  it('shows small distances with two decimals', () => {
    expect(formatDistance(3.14159)).toBe('3.14');
  });

  it('shows medium distances with one decimal', () => {
    expect(formatDistance(250)).toBe('250.0');
  });

  it('switches to powers of ten from 10 000', () => {
    expect(formatDistance(12_345)).toBe('1.2×10⁴');
    expect(formatDistance(1e6)).toBe('1.0×10⁶');
    expect(formatDistance(3.2e12)).toBe('3.2×10¹²');
  });

  it('shows ∞ for an overflowed distance', () => {
    expect(formatDistance(Infinity)).toBe('∞');
  });
});