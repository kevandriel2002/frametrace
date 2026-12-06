import type { Matrix4 } from 'three';
import { composeAt, stepProgress, type FrameMode } from './playhead';
import type { Pipeline } from './types';

type Step = Pipeline[number];

export type ProductFactors = {
  op: Step;
  position: number;
  progress: number;
  left: Matrix4;
  right: Matrix4;
  stepOnLeft: boolean;
};

export function productFactors(
  pipeline: Pipeline,
  playhead: number,
  mode: FrameMode,
): ProductFactors | null {
  const t = Math.min(Math.max(playhead, 0), pipeline.length);
  const position = Math.ceil(t) - 1;
  if (position < 0) return null;

  const ordered = mode === 'world' ? pipeline : [...pipeline].reverse();
  const op = ordered.at(position);
  if (!op) return null;

  const progress = stepProgress(t, position);
  const before = composeAt(pipeline, position, mode);
  const step = composeAt([op], progress, 'world');

  return mode === 'world'
    ? { op, position, progress, left: step, right: before, stepOnLeft: true }
    : { op, position, progress, left: before, right: step, stepOnLeft: false };
}