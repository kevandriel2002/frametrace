import { Matrix4, Vector3 } from 'three';
import { toRadians } from '../math/angles';
import { formatNumber } from '../math/format';
import { transformPoints } from '../math/points';
import { composeAt, stepProgress, type FrameMode } from './playhead';
import type { Axis, Pipeline, Vec3 } from './types';

export const DEFAULT_RADIUS = 1;
export const FULL_TURN = 360;

const UNIT: Record<Axis, Vec3> = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
const START_ON_AXIS: Record<Axis, Vec3> = { x: [0, 1, 0], y: [1, 0, 0], z: [1, 0, 0] };

export type RotationGuide = {
  axisName: Axis;
  frame: Matrix4;
  centre: Vec3;
  axis: Vec3;
  start: Vec3;
  radius: number;
  followsObject: boolean;
  totalDeg: number;
  sweptDeg: number;
};

const toVec3 = (v: Vector3): Vec3 => [v.x, v.y, v.z];

// Returns everything needed to draw the ring (frame, ring centre, axis, start direction, radius, total rotation angle, step completion status)
export function rotationGuide(
  pipeline: Pipeline,
  playhead: number,
  mode: FrameMode,
  modelCentre: Vec3,
): RotationGuide | null {
  const count = pipeline.length;
  const t = Math.min(Math.max(playhead, 0), count);
  const position = Math.ceil(t) - 1;
  if (position < 0) return null;

  const ordered = mode === 'world' ? pipeline : [...pipeline].reverse();
  const op = ordered.at(position);
  if (!op || op.kind !== 'rotate') return null;

  const before = composeAt(pipeline, position, mode);
  const frame = mode === 'world' ? new Matrix4() : before;
  const [objectCentre = modelCentre] =
    mode === 'world' ? transformPoints(before, [modelCentre]) : [modelCentre];

  const axis = new Vector3(...UNIT[op.axis]);
  const pivot = new Vector3(...op.pivot);
  const offset = new Vector3(...objectCentre).sub(pivot);
  const along = axis.clone().multiplyScalar(offset.dot(axis));
  const sideways = offset.clone().sub(along);
  const distance = sideways.length();
  const followsObject = distance > 1e-6;

  return {
    axisName: op.axis,
    frame,
    centre: toVec3(followsObject ? pivot.clone().add(along) : pivot),
    axis: UNIT[op.axis],
    start: followsObject ? toVec3(sideways.divideScalar(distance)) : START_ON_AXIS[op.axis],
    radius: followsObject ? distance : DEFAULT_RADIUS,
    followsObject,
    totalDeg: op.angleDeg,
    sweptDeg: op.angleDeg * stepProgress(t, position),
  };
}

// Gives world position of the point at current angle
export function guidePoint(guide: RotationGuide, angleDeg: number): Vec3 {
  const a = toRadians(angleDeg);
  const axis = new Vector3(...guide.axis);
  const start = new Vector3(...guide.start);
  const across = axis.clone().cross(start);
  const point = new Vector3(...guide.centre)
    .addScaledVector(start, guide.radius * Math.cos(a))
    .addScaledVector(across, guide.radius * Math.sin(a))
    .applyMatrix4(guide.frame);
  return toVec3(point);
}

// Samples many points between two angles
export function guideArc(guide: RotationGuide, fromDeg: number, toDeg: number, segments = 64): Vec3[] {
  return Array.from({ length: segments + 1 }, (_, i) =>
    guidePoint(guide, fromDeg + ((toDeg - fromDeg) * i) / segments),
  );
}

// Returns where axis arrow starts and which way it points
export function guideAxis(guide: RotationGuide): { origin: Vec3; direction: Vec3 } {
  const origin = new Vector3(...guide.centre).applyMatrix4(guide.frame);
  const tip = new Vector3(...guide.centre).add(new Vector3(...guide.axis)).applyMatrix4(guide.frame);
  const direction = tip.sub(origin);
  const length = direction.length();
  return {
    origin: toVec3(origin),
    direction: length > 1e-9 ? toVec3(direction.divideScalar(length)) : guide.axis,
  };
}

// Returns angle capped at one turn either way
export function oneTurnAtMost(deg: number): number {
  return Math.abs(deg) >= FULL_TURN ? Math.sign(deg) * FULL_TURN : deg;
}

// How far into the current lap the angle is
export function lapAngle(deg: number): number {
  const remainder = deg % FULL_TURN;
  return remainder === 0 && deg !== 0 ? Math.sign(deg) * FULL_TURN : remainder;
}

// Description for the card (ex: 12 full turns + 150)
export function describeTurns(deg: number): string | null {
  const size = Math.abs(deg);
  const turns = Math.floor(size / FULL_TURN);
  if (turns === 0) return null;
  const remainder = size - turns * FULL_TURN;
  const turnText = `${turns} full turn${turns === 1 ? '' : 's'}`;
  return remainder < 1e-9 ? turnText : `${turnText} + ${formatNumber(remainder)}°`;
}

// SIzes dashes and arrows
export function polylineLength(points: readonly Vec3[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    if (a && b) total += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  }
  return total;
}