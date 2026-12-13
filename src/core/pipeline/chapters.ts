import type { FrameMode } from './playhead';

const BOUNDARY_EPSILON = 1e-6;

// Returns how full segment 'index' is
export function chapterFill(t: number, index: number): number {
  return Math.min(1, Math.max(0, t - index));
}

// Returns which step the playhead is at
export function chapterAt(t: number, count: number): number | null {
  if (count <= 0) return null;
  return Math.min(count - 1, Math.max(0, Math.floor(t)));
}

// Turns mouse position into a 0-1 position along the slider
export function fractionAtPointer(x: number, width: number, thumb: number): number {
  const travel = width - thumb;
  if (!(travel > 0)) return 0;
  return Math.min(1, Math.max(0, (x - thumb / 2) / travel));
}

// Returns next whole step forwards or backwards
export function nextBoundary(t: number, count: number, direction: 1 | -1): number {
  const target =
    direction === 1 ? Math.floor(t + BOUNDARY_EPSILON) + 1 : Math.ceil(t - BOUNDARY_EPSILON) - 1;
  return Math.min(count, Math.max(0, target));
}

// Turns chapter position into relevant card 
export function listIndexAt(position: number, count: number, mode: FrameMode): number {
  return mode === 'world' ? position : count - 1 - position;
}

// Returns blocks in the order they play
export function inPlaybackOrder<T>(items: readonly T[], mode: FrameMode): readonly T[] {
  return mode === 'world' ? items : [...items].reverse();
}