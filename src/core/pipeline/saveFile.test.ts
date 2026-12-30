import { describe, expect, it } from 'vitest';
import { PRESET_IDS, PRESETS } from '../presets';
import { pipelinesEqual } from './compare';
import { rotate, scale, translate } from './operations';
import {
  MAX_STEPS,
  parsePipelineFile,
  readOperation,
  SAVE_FORMAT,
  SAVE_VERSION,
  saveFileName,
  serializePipeline,
  type SavedPipeline,
} from './saveFile';

const SAMPLE: SavedPipeline = {
  model: 'cube',
  reading: 'local',
  steps: [
    scale(23.7, 18.6, 20.6, [0.5, 0.5, 0.5]),
    rotate('y', 3747.717),
    translate(278.5, -274.5, 1e-7),
    rotate('z', -0.1 + 0.2),
  ],
};

function fileWith(fields: Record<string, unknown>): string {
  return JSON.stringify({ format: SAVE_FORMAT, version: SAVE_VERSION, model: 'house', reading: 'world', steps: [], ...fields });
}

function errorOf(text: string): string {
  const result = parsePipelineFile(text);
  return result.ok ? '' : result.error;
}

describe('saving and opening', () => {
  it('gets back exactly what was saved, to the last digit', () => {
    const result = parsePipelineFile(serializePipeline(SAMPLE));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.saved.model).toBe('cube');
    expect(result.saved.reading).toBe('local');
    expect(pipelinesEqual(result.saved.steps, SAMPLE.steps)).toBe(true);
  });

  it('round-trips every preset', () => {
    for (const id of PRESET_IDS) {
      for (const variant of PRESETS[id].variants) {
        const saved: SavedPipeline = { model: PRESETS[id].model, reading: 'world', steps: variant.pipeline };
        const result = parsePipelineFile(serializePipeline(saved));
        expect(result.ok && pipelinesEqual(result.saved.steps, variant.pipeline)).toBe(true);
      }
    }
  });

  it('writes a readable file with the format and version at the top', () => {
    const text = serializePipeline(SAMPLE);
    expect(text.startsWith('{\n  "format": "frametrace-pipeline",\n  "version": 1,')).toBe(true);
    expect(text.endsWith('\n')).toBe(true);
  });

  it('saves an empty pipeline too', () => {
    const result = parsePipelineFile(serializePipeline({ model: 'house', reading: 'world', steps: [] }));
    expect(result.ok && result.saved.steps.length === 0).toBe(true);
  });
});

describe('opening files that are wrong', () => {
  it('rejects text that is not JSON, or JSON that is not a FrameTrace file', () => {
    expect(errorOf('{oops')).toMatch(/valid JSON/);
    expect(errorOf('[1, 2, 3]')).toMatch(/FrameTrace pipeline/);
    expect(errorOf(JSON.stringify({ format: 'something-else' }))).toMatch(/FrameTrace pipeline/);
  });

  it('rejects files from a newer version', () => {
    expect(errorOf(fileWith({ version: SAVE_VERSION + 1 }))).toMatch(/newer version/);
  });

  it('rejects an unknown object or reading', () => {
    expect(errorOf(fileWith({ model: 'teapot' }))).toMatch(/object/);
    expect(errorOf(fileWith({ reading: 'sideways' }))).toMatch(/reading/);
  });

  it('uses the world reading when the file does not say', () => {
    const result = parsePipelineFile(fileWith({ reading: undefined }));
    expect(result.ok && result.saved.reading).toBe('world');
  });

  it('says which step is wrong', () => {
    const steps = [{ kind: 'translate', offset: [1, 2, 3] }, { kind: 'rotate', axis: 'w', angleDeg: 90 }];
    expect(errorOf(fileWith({ steps }))).toBe('Step 2 rotate needs an axis of "x", "y" or "z".');
  });

  it('rejects too many steps', () => {
    const steps = Array.from({ length: MAX_STEPS + 1 }, () => ({ kind: 'translate', offset: [0, 0, 0] }));
    expect(errorOf(fileWith({ steps }))).toMatch(/more than/);
  });
});

describe('readOperation', () => {
  it('fills in a missing pivot as the origin', () => {
    expect(readOperation({ kind: 'scale', factors: [2, 2, 2] })).toEqual(scale(2, 2, 2));
  });

  it('ignores extra fields', () => {
    expect(readOperation({ kind: 'translate', offset: [1, 0, 0], note: 'hi' })).toEqual(translate(1, 0, 0));
  });

  it('rejects vectors with the wrong length or non-numbers', () => {
    expect(typeof readOperation({ kind: 'translate', offset: [1, 2] })).toBe('string');
    expect(typeof readOperation({ kind: 'translate', offset: [1, '2', 3] })).toBe('string');
    expect(typeof readOperation({ kind: 'scale', factors: [1, 1, 1], pivot: [0, 0] })).toBe('string');
  });

  it('rejects numbers JSON cannot really hold', () => {
    expect(typeof readOperation({ kind: 'rotate', axis: 'x', angleDeg: null })).toBe('string');
  });

  it('rejects unknown kinds and things that are not steps', () => {
    expect(readOperation({ kind: 'shear' })).toMatch(/unknown kind/);
    expect(readOperation(42)).toBe('is not a step');
  });
});

describe('saveFileName', () => {
  it('names the file by local date and time', () => {
    expect(saveFileName(new Date(2026, 11, 19, 18, 5))).toBe('frametrace-pipeline-2026-12-19-1805.json');
  });
});