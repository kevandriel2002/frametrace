import { beforeEach, describe, expect, it } from 'vitest';
import { pipelinesEqual } from '../core/pipeline/compare';
import { rotate, scale, translate } from '../core/pipeline/operations';
import { parsePipelineFile, serializePipeline, type SavedPipeline } from '../core/pipeline/saveFile';
import { pipelineStore, toPipeline } from './pipelineStore';
import { playbackStore } from './playbackStore';
import { presetStore } from './presetStore';
import { currentSave, openSave } from './savedPipeline';
import { viewStore } from './viewStore';

const SAVED: SavedPipeline = {
  model: 'plane',
  reading: 'local',
  steps: [translate(2, 0, 0), rotate('x', 30, [1, 0, 0]), scale(1, -1, 1)],
};

beforeEach(() => {
  pipelineStore.setState(pipelineStore.getInitialState(), true);
  playbackStore.setState(playbackStore.getInitialState(), true);
  viewStore.setState(viewStore.getInitialState(), true);
  presetStore.setState(presetStore.getInitialState(), true);
});

describe('opening a save', () => {
  it('restores the steps, the object and the reading, and shows the finished result', () => {
    playbackStore.getState().scrubTo(1);
    openSave(SAVED);
    expect(pipelinesEqual(toPipeline(pipelineStore.getState().blocks), SAVED.steps)).toBe(true);
    expect(viewStore.getState().model).toBe('plane');
    expect(playbackStore.getState().mode).toBe('local');
    expect(playbackStore.getState().playhead).toBeNull();
  });

  it('can be undone', () => {
    const before = pipelineStore.getState().blocks;
    openSave(SAVED);
    pipelineStore.getState().undo();
    expect(pipelineStore.getState().blocks).toBe(before);
  });

  it('closes an open concept and its ghost, and unlocks everything', () => {
    presetStore.getState().load('order', 0);
    pipelineStore.getState().toggleLock('rotate');
    openSave(SAVED);
    expect(presetStore.getState().active).toBeNull();
    expect(viewStore.getState().ghost).toBeNull();
    expect(pipelineStore.getState().locks.rotate).toBe(false);
  });
});

describe('a full save and open', () => {
  it('rebuilds the same pipeline after going through the file', () => {
    openSave(SAVED);
    const text = serializePipeline(currentSave());
    pipelineStore.setState(pipelineStore.getInitialState(), true);
    const result = parsePipelineFile(text);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    openSave(result.saved);
    expect(currentSave().model).toBe('plane');
    expect(currentSave().reading).toBe('local');
    expect(pipelinesEqual(currentSave().steps, SAVED.steps)).toBe(true);
  });
});