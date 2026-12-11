// Works out where the camera must stand to see the whole object
import type { Matrix4 } from 'three';
import type { Bounds } from '../models';
import type { Vec3 } from '../pipeline/types';
import { transformPoints } from '../math/points';

// Smallest radius to frame
export const MIN_FRAME_RADIUS = 0.05;
// Margin around the frame
export const FRAME_MARGIN = 1.25;

export type BoundingSphere = { readonly centre: Vec3; readonly radius: number };

export function distance(a: Vec3, b: Vec3): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

export function boundsCorners({ min, max }: Bounds): Vec3[] {
  const corners: Vec3[] = [];
  for (const x of [min[0], max[0]])
    for (const y of [min[1], max[1]])
      for (const z of [min[2], max[2]]) corners.push([x, y, z]);
  return corners;
}

// A sphere that contains every point: centre of the points' box, radius to the farthest point
export function boundingSphere(points: readonly Vec3[]): BoundingSphere {
  if (points.length === 0) return { centre: [0, 0, 0], radius: 0 };

  let [minX, minY, minZ] = [Infinity, Infinity, Infinity];
  let [maxX, maxY, maxZ] = [-Infinity, -Infinity, -Infinity];
  for (const [x, y, z] of points) {
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    minZ = Math.min(minZ, z);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
    maxZ = Math.max(maxZ, z);
  }

  const centre: Vec3 = [(minX + maxX) / 2, (minY + maxY) / 2, (minZ + maxZ) / 2];
  let radius = 0;
  for (const point of points) radius = Math.max(radius, distance(point, centre));
  return { centre, radius };
}

// The sphere around a model after the matrix has moved it, or null if the numbers have overflowed
export function transformedSphere(m: Matrix4, bounds: Bounds): BoundingSphere | null {
  if (!isFiniteMatrix(m)) return null;
  const sphere = boundingSphere(transformPoints(m, boundsCorners(bounds)));
  return isFiniteSphere(sphere) ? sphere : null;
}

export function isFiniteMatrix(m: Matrix4): boolean {
  return m.elements.every((v) => Number.isFinite(v));
}

export function isFiniteSphere(sphere: BoundingSphere): boolean {
  return sphere.centre.every((v) => Number.isFinite(v)) && Number.isFinite(sphere.radius);
}

// Camera distance from the sphere's centre so the sphere fits the view both ways.
// fovDeg is Three.js's vertical field of view, in degrees.
export function frameDistance(radius: number, fovDeg: number, aspect: number, margin = FRAME_MARGIN): number {
  const r = Math.max(radius, MIN_FRAME_RADIUS);
  const safeAspect = Number.isFinite(aspect) && aspect > 0 ? aspect : 1;
  const halfVertical = (fovDeg * Math.PI) / 360;
  const halfHorizontal = Math.atan(Math.tan(halfVertical) * safeAspect);
  const half = Math.min(halfVertical, halfHorizontal);
  return (r / Math.sin(half)) * margin;
}