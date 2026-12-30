import { MODEL_KINDS, type ModelKind } from '../models';
import { rotate, scale, translate } from './operations';
import type { FrameMode } from './playhead';
import type { Axis, Operation, Pipeline, Vec3 } from './types';

export const SAVE_FORMAT = 'frametrace-pipeline';
export const SAVE_VERSION = 1;
export const MAX_STEPS = 100;
export const MAX_FILE_BYTES = 100_000;

// what a typical save file holds
export type SavedPipeline = {
  readonly model: ModelKind;
  readonly reading: FrameMode;
  readonly steps: Pipeline;
};

// status of file after saving
export type LoadResult =
  | { readonly ok: true; readonly saved: SavedPipeline }
  | { readonly ok: false; readonly error: string };

const AXES: readonly Axis[] = ['x', 'y', 'z'];
const READINGS: readonly FrameMode[] = ['world', 'local'];
const ORIGIN: Vec3 = [0, 0, 0];

// writes object with proper formatting
export function serializePipeline({ model, reading, steps }: SavedPipeline): string {
  return `${JSON.stringify({ format: SAVE_FORMAT, version: SAVE_VERSION, model, reading, steps }, null, 2)}\n`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readVec3(value: unknown): Vec3 | null {
  if (!Array.isArray(value) || value.length !== 3) return null;
  const [x, y, z]: unknown[] = value;
  if (typeof x !== 'number' || typeof y !== 'number' || typeof z !== 'number') return null;
  if (![x, y, z].every((v) => Number.isFinite(v))) return null;
  return [x, y, z];
}

function readPivot(value: unknown): Vec3 | null {
  return value === undefined ? ORIGIN : readVec3(value);
}

export function readOperation(value: unknown): Operation | string {
  if (!isRecord(value)) return 'is not a step';
  switch (value.kind) {
    case 'translate': {
      const offset = readVec3(value.offset);
      return offset ? translate(...offset) : 'translate needs an offset of three numbers';
    }
    case 'rotate': {
      const axis = AXES.find((a) => a === value.axis);
      if (!axis) return 'rotate needs an axis of "x", "y" or "z"';
      const angle = value.angleDeg;
      if (typeof angle !== 'number' || !Number.isFinite(angle)) return 'rotate needs an angle in degrees';
      const pivot = readPivot(value.pivot);
      return pivot ? rotate(axis, angle, pivot) : 'rotate has a pivot that is not three numbers';
    }
    case 'scale': {
      const factors = readVec3(value.factors);
      if (!factors) return 'scale needs factors of three numbers';
      const pivot = readPivot(value.pivot);
      return pivot ? scale(...factors, pivot) : 'scale has a pivot that is not three numbers';
    }
    default:
      return 'has an unknown kind (expected translate, rotate or scale)';
  }
}

// checks:
// if JSON or not
// if frametrace file or not
// if current version or older
// model and reading
// the steps
export function parsePipelineFile(text: string): LoadResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: 'This file isn’t valid JSON.' };
  }
  const data = parsed;
  if (!isRecord(data) || data.format !== SAVE_FORMAT) {
    return { ok: false, error: 'This isn’t a FrameTrace pipeline file.' };
  }
  if (typeof data.version !== 'number' || data.version > SAVE_VERSION) {
    return { ok: false, error: 'This file was saved by a newer version of FrameTrace.' };
  }

  const model = MODEL_KINDS.find((kind) => kind === data.model);
  if (!model) return { ok: false, error: 'The file names an object FrameTrace doesn’t have.' };
  const reading = data.reading === undefined ? 'world' : READINGS.find((r) => r === data.reading);
  if (!reading) return { ok: false, error: 'The reading must be "world" or "local".' };

  if (!Array.isArray(data.steps)) return { ok: false, error: 'The file has no list of steps.' };
  if (data.steps.length > MAX_STEPS) {
    return { ok: false, error: `The file has more than ${MAX_STEPS} steps.` };
  }

  const steps: Operation[] = [];
  for (const [index, raw] of data.steps.entries()) {
    const step = readOperation(raw);
    if (typeof step === 'string') return { ok: false, error: `Step ${index + 1} ${step}.` };
    steps.push(step);
  }
  return { ok: true, saved: { model, reading, steps } };
}

export function saveFileName(date: Date): string {
  const two = (n: number) => String(n).padStart(2, '0');
  const day = `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
  const time = `${two(date.getHours())}${two(date.getMinutes())}`;
  return `frametrace-pipeline-${day}-${time}.json`;
}