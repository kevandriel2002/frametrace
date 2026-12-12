import { beforeEach, describe, expect, it } from 'vitest';
import { PRESETS } from '../core/presets';
import { pipelineStore, toPipeline } from './pipelineStore';
import { playbackStore } from './playbackStore';
import { presetStore } from './presetStore';
import { viewStore } from './viewStore';

const presets = () => presetStore.getState();

beforeEach(() => {
  pipelineStore.setState(pipelineStore.getInitialState(), true);
  playbackStore.setState(playbackStore.getInitialState(), true);
  viewStore.setState(viewStore.getInitialState(), true);
  presetStore.setState(presetStore.getInitialState(), true);
});

describe('loading a preset', () => {
  it('puts the variant’s steps in the pipeline and picks its model', () => {
    presets().load('pivot', 1);
    expect(toPipeline(pipelineStore.getState().blocks)).toEqual(PRESETS.pivot.variants[1].pipeline);
    expect(viewStore.getState().model).toBe('cube');
    expect(presets().active).toEqual({ id: 'pivot', variant: 1 });
  });

  it('switches to the world reading and shows the finished result', () => {
    playbackStore.getState().setMode('local');
    playbackStore.getState().scrubTo(1);
    presets().load('order', 0);
    expect(playbackStore.getState().mode).toBe('world');
    expect(playbackStore.getState().playhead).toBeNull();
  });

  it('shows the other variant as the ghost', () => {
    presets().load('order', 0);
    expect(viewStore.getState().ghost).toEqual(PRESETS.order.variants[1].pipeline);
    presets().load('order', 1);
    expect(viewStore.getState().ghost).toEqual(PRESETS.order.variants[0].pipeline);
  });

  it('unlocks everything so the preset can be edited', () => {
    pipelineStore.getState().toggleLock('translate');
    presets().load('order', 0);
    expect(pipelineStore.getState().locks.translate).toBe(false);
  });

  it('can be undone like any other pipeline change', () => {
    const before = pipelineStore.getState().blocks;
    presets().load('reflection', 0);
    pipelineStore.getState().undo();
    expect(pipelineStore.getState().blocks).toBe(before);
  });
});

describe('the ghost switch', () => {
  it('hides and shows the ghost without changing the pipeline', () => {
    presets().load('order', 0);
    const blocks = pipelineStore.getState().blocks;
    presets().setShowGhost(false);
    expect(viewStore.getState().ghost).toBeNull();
    presets().setShowGhost(true);
    expect(viewStore.getState().ghost).toEqual(PRESETS.order.variants[1].pipeline);
    expect(pipelineStore.getState().blocks).toBe(blocks);
  });

  it('remembers the choice for the next preset', () => {
    presets().setShowGhost(false);
    presets().load('pivot', 0);
    expect(viewStore.getState().ghost).toBeNull();
  });
});

describe('closing', () => {
  it('removes the card and the ghost but keeps the pipeline', () => {
    presets().load('order', 1);
    const blocks = pipelineStore.getState().blocks;
    presets().close();
    expect(presets().active).toBeNull();
    expect(viewStore.getState().ghost).toBeNull();
    expect(pipelineStore.getState().blocks).toBe(blocks);
  });
});