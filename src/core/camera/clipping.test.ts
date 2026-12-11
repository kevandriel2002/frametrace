import { describe, expect, it } from 'vitest';
import { clipPlanes, DEFAULT_CLIP, MAX_DEPTH_RATIO, MIN_FAR, MIN_NEAR, type ClipInput } from './clipping';
import type { BoundingSphere } from './framing';

const WORLD: BoundingSphere = { centre: [0, 0, 0], radius: 10 * Math.SQRT2 };
const HOUSE: BoundingSphere = { centre: [0, 1, 0], radius: 1.6 };

const HOME: ClipInput = { camera: [7, 6, 9], target: [0, 0.5, 0], object: HOUSE, world: WORLD };

describe('clipPlanes', () => {
  it('keeps the old planes (about 0.1 and 200) for the starting view', () => {
    const { near, far } = clipPlanes(HOME);
    expect(near).toBeCloseTo(Math.hypot(7, 5.5, 9) * 0.01, 9);
    expect(far).toBe(MIN_FAR);
  });

  it('pushes far out to reach an object 5000 units away', () => {
    const object: BoundingSphere = { centre: [5000, 0, 0], radius: 1 };
    const { far } = clipPlanes({ ...HOME, object });
    expect(far).toBeGreaterThan(Math.hypot(5000 - 7, 6, 9) + 1);
  });

  it('brings near in when the camera is very close to a tiny object', () => {
    const tiny: BoundingSphere = { centre: [0, 0, 0], radius: 0.001 };
    const { near } = clipPlanes({ camera: [0, 0, 0.01], target: [0, 0, 0], object: tiny, world: WORLD });
    expect(near).toBeLessThan(0.01 - 0.001);
    expect(near).toBeGreaterThanOrEqual(MIN_NEAR);
  });

  it('keeps near in front of an object just in front of the camera', () => {
    const close: BoundingSphere = { centre: [0, 0, 99.5], radius: 0.2 };
    const { near } = clipPlanes({ camera: [0, 0, 100], target: [0, 0, 0], object: close, world: WORLD });
    expect(near).toBeCloseTo(0.15, 9);
  });

  it('never lets far / near exceed the safe ratio', () => {
    const distant: BoundingSphere = { centre: [0, 0, -1e9], radius: 1 };
    const { near, far } = clipPlanes({ ...HOME, object: distant });
    expect(far / near).toBeLessThanOrEqual(MAX_DEPTH_RATIO * (1 + 1e-12));
  });

  it('ignores the object when the camera is inside it', () => {
    const around: BoundingSphere = { centre: [0, 0, 0], radius: 50 };
    const { near } = clipPlanes({ camera: [1, 1, 1], target: [0, 0, 0], object: around, world: WORLD });
    expect(near).toBeCloseTo(Math.sqrt(3) * 0.01, 9);
  });

  it('works with no object (overflowed matrix)', () => {
    const { near, far } = clipPlanes({ ...HOME, object: null });
    expect(near).toBeGreaterThan(0);
    expect(far).toBeGreaterThan(near);
  });

  it('falls back to the defaults if the camera position is not a number', () => {
    expect(clipPlanes({ ...HOME, camera: [NaN, 0, 0] })).toEqual(DEFAULT_CLIP);
  });

  it('can always reach MIN_FAR, even at the smallest near', () => {
    expect(MIN_NEAR * MAX_DEPTH_RATIO).toBeGreaterThanOrEqual(MIN_FAR);
  });
});