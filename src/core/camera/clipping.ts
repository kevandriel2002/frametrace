// Chooses the camera's near and far planes
import type { Vec3 } from '../pipeline/types';
import { distance, isFiniteSphere, type BoundingSphere } from './framing';

export const DEFAULT_CLIP = { near: 0.1, far: 200 } as const;
export const MIN_NEAR = 0.001;
export const MIN_FAR = DEFAULT_CLIP.far;

export const NEAR_FRACTION = 0.01;
export const MAX_DEPTH_RATIO = 1e6;

export type ClipPlanes = { readonly near: number; readonly far: number };

export type ClipInput = {
  camera: Vec3; // camera position
  target: Vec3; // the point the orbit controls look at
  object: BoundingSphere | null; // the transformed object
  world: BoundingSphere; // grid and world axes around the origin
};

export function clipPlanes({ camera, target, object, world }: ClipInput): ClipPlanes {
  if (![...camera, ...target].every((v) => Number.isFinite(v))) return DEFAULT_CLIP;

  let near = distance(camera, target) * NEAR_FRACTION;
  let farthest = distance(camera, world.centre) + world.radius;

  if (object && isFiniteSphere(object)) {
    const toCentre = distance(camera, object.centre);
    const gap = toCentre - object.radius;
    if (gap > 0) near = Math.min(near, gap * 0.5);
    farthest = Math.max(farthest, toCentre + object.radius);
  }

  near = Math.max(near, MIN_NEAR);
  let far = Math.max(MIN_FAR, farthest * 1.2);
  if (far / near > MAX_DEPTH_RATIO) far = near * MAX_DEPTH_RATIO;
  return { near, far };
}