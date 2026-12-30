import type { SavedPipeline } from '../core/pipeline/saveFile';
import { pipelineStore, toPipeline } from './pipelineStore';
import { playbackStore } from './playbackStore';
import { presetStore } from './presetStore';
import { viewStore } from './viewStore';

export function currentSave(): SavedPipeline {
  return {
    model: viewStore.getState().model,
    reading: playbackStore.getState().mode,
    steps: toPipeline(pipelineStore.getState().blocks),
  };
}

export function openSave({ model, reading, steps }: SavedPipeline): void {
  presetStore.getState().close();
  pipelineStore.getState().unlockAll();
  pipelineStore.getState().setPipeline(steps);
  viewStore.getState().setModel(model);
  playbackStore.getState().setMode(reading);
  playbackStore.getState().jumpToEnd();
}