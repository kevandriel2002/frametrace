import { beforeEach, describe, expect, it } from 'vitest';
import { pipelinesEqual } from '../core/pipeline/compare';
import { rotate } from '../core/pipeline/operations';
import { PRESETS } from '../core/presets';
import { openSave } from './savedPipeline';
import { pipelineStore, toPipeline } from './pipelineStore';
import { playbackStore } from './playbackStore';
import { togglePin } from './pin';
import { presetStore } from './presetStore';
import { viewStore } from './viewStore';

const view = () => viewStore.getState();

beforeEach(() => {
  pipelineStore.setState(pipelineStore.getInitialState(), true);
  playbackStore.setState(playbackStore.getInitialState(), true);
  viewStore.setState(viewStore.getInitialState(), true);
  presetStore.setState(presetStore.getInitialState(), true);
});

describe('pinning the result', () => {
  it('keeps a copy of the current steps as the ghost', () => {
    togglePin();
    expect(view().pinned).toBe(true);
    expect(pipelinesEqual(view().ghost ?? [], toPipeline(pipelineStore.getState().blocks))).toBe(true);
  });

  it('keeps the pinned steps when the real steps change afterwards', () => {
    togglePin();
    const pinned = view().ghost;
    pipelineStore.getState().addBlock('rotate');
    expect(view().ghost).toBe(pinned);
    expect(pipelinesEqual(view().ghost ?? [], toPipeline(pipelineStore.getState().blocks))).toBe(false);
  });

  it('unpins when pressed again', () => {
    togglePin();
    togglePin();
    expect(view().pinned).toBe(false);
    expect(view().ghost).toBeNull();
  });

  it('replaces a concept’s ghost and unticks its ghost box', () => {
    presetStore.getState().load('order', 0);
    togglePin();
    expect(view().pinned).toBe(true);
    expect(presetStore.getState().showGhost).toBe(false);
    expect(pipelinesEqual(view().ghost ?? [], PRESETS.order.variants[0].pipeline)).toBe(true);
  });

  it('gives way when the concept’s ghost box is ticked again', () => {
    presetStore.getState().load('order', 0);
    togglePin();
    presetStore.getState().setShowGhost(true);
    expect(view().pinned).toBe(false);
    expect(view().ghost).toEqual(PRESETS.order.variants[1].pipeline);
  });

  it('survives closing a concept, loading a concept without its ghost, and opening a file', () => {
    togglePin();
    const pinned = view().ghost;
    presetStore.getState().setShowGhost(false);
    presetStore.getState().load('pivot', 1);
    presetStore.getState().close();
    openSave({ model: 'cube', reading: 'world', steps: [rotate('x', 10)] });
    expect(view().pinned).toBe(true);
    expect(view().ghost).toBe(pinned);
  });
});