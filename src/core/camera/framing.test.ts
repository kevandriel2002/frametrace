import { Frustum, Matrix4, PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { MODEL_BOUNDS } from '../models';
import type { Vec3 } from '../pipeline/types';
import { clipPlanes } from './clipping';
import {
  boundingSphere,
  boundsCorners,
  frameDistance,
  isFiniteMatrix,
  MIN_FRAME_RADIUS,
  transformedSphere,
  type BoundingSphere,
} from './framing';

const WORLD: BoundingSphere = { centre: [0, 0, 0], radius: 10 * Math.SQRT2 };

function framedCamera(sphere: BoundingSphere, fov: number, aspect: number, direction: Vector3): PerspectiveCamera {
  const centre = new Vector3(...sphere.centre);
  const camera = new PerspectiveCamera(fov, aspect);
  camera.position.copy(centre).addScaledVector(direction.clone().normalize(), frameDistance(sphere.radius, fov, aspect));
  camera.lookAt(centre);
  const { near, far } = clipPlanes({
    camera: [camera.position.x, camera.position.y, camera.position.z],
    target: sphere.centre,
    object: sphere,
    world: WORLD,
  });
  camera.near = near;
  camera.far = far;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  return camera;
}

function fullyVisible(camera: PerspectiveCamera, sphere: BoundingSphere): boolean {
  const frustum = new Frustum().setFromProjectionMatrix(
    new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
  );
  const centre = new Vector3(...sphere.centre);
  const slack = 1e-9 * (1 + centre.length());
  return frustum.planes.every((plane) => plane.distanceToPoint(centre) >= sphere.radius - slack);
}

describe('boundingSphere', () => {
  it('puts the unit cube in a sphere through its corners', () => {
    const { centre, radius } = boundingSphere(boundsCorners(MODEL_BOUNDS.cube));
    centre.forEach((v) => expect(v).toBeCloseTo(0.5, 12));
    expect(radius).toBeCloseTo(Math.sqrt(3) / 2, 12);
  });

  it('gives a single point a radius of 0', () => {
    expect(boundingSphere([[3, -2, 5]]).radius).toBe(0);
  });

  it('copes with no points', () => {
    expect(boundingSphere([]).radius).toBe(0);
  });

  it('contains every corner of every model', () => {
    for (const bounds of Object.values(MODEL_BOUNDS)) {
      const corners = boundsCorners(bounds);
      const { centre, radius } = boundingSphere(corners);
      for (const p of corners) {
        expect(Math.hypot(p[0] - centre[0], p[1] - centre[1], p[2] - centre[2])).toBeLessThanOrEqual(radius + 1e-12);
      }
    }
  });
});

describe('transformedSphere', () => {
  it('follows a huge translation without losing the size', () => {
    const sphere = transformedSphere(new Matrix4().makeTranslation(1e6, 0, 0), MODEL_BOUNDS.cube);
    expect(sphere?.centre[0]).toBeCloseTo(1e6 + 0.5, 6);
    expect(sphere?.radius).toBeCloseTo(Math.sqrt(3) / 2, 6);
  });

  it('shrinks to a point under scale 0', () => {
    const sphere = transformedSphere(new Matrix4().makeScale(0, 0, 0), MODEL_BOUNDS.house);
    expect(sphere?.radius).toBe(0);
  });

  it('returns null when the numbers overflow', () => {
    const huge = new Matrix4().makeScale(1e200, 1e200, 1e200).multiply(new Matrix4().makeScale(1e200, 1, 1));
    expect(isFiniteMatrix(huge)).toBe(false);
    expect(transformedSphere(huge, MODEL_BOUNDS.cube)).toBeNull();
  });
});

describe('frameDistance', () => {
  it('matches r / sin(half angle) for a square view', () => {
    expect(frameDistance(1, 90, 1, 1)).toBeCloseTo(1 / Math.sin(Math.PI / 4), 12);
  });

  it('backs off further on a tall, narrow view', () => {
    expect(frameDistance(1, 50, 0.5)).toBeGreaterThan(frameDistance(1, 50, 2));
  });

  it('never returns 0, even for a collapsed object', () => {
    expect(frameDistance(0, 50, 1.6)).toBeCloseTo(frameDistance(MIN_FRAME_RADIUS, 50, 1.6), 12);
    expect(frameDistance(0, 50, 1.6)).toBeGreaterThan(0);
  });

  it('treats a zero-width viewport as square instead of returning Infinity', () => {
    expect(Number.isFinite(frameDistance(1, 50, 0))).toBe(true);
  });

  const centres: Vec3[] = [
    [0, 0, 0],
    [12, -3, 7],
    [1e6, 0, -1e6],
    [-5e4, 2e4, 1e3],
  ];
  const radii = [0, 0.001, 1, 250, 1e4];
  const aspects = [0.5, 1, 1.8, 3];
  const directions = [new Vector3(1, 1, 1), new Vector3(0, 0.2, 1), new Vector3(-1, 0.3, -0.2)];

  it('frames every sphere completely, for any size, place, aspect and direction', () => {
    for (const centre of centres)
      for (const radius of radii)
        for (const aspect of aspects)
          for (const direction of directions) {
            const sphere = { centre, radius };
            expect(fullyVisible(framedCamera(sphere, 50, aspect, direction), sphere)).toBe(true);
          }
  });
});