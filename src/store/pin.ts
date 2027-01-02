// Pins or unpins model state in viewport
import { pipelineStore, toPipeline } from './pipelineStore';
import { presetStore } from './presetStore';
import { viewStore } from './viewStore';

export function togglePin(): void {
  if (viewStore.getState().pinned) {
    viewStore.getState().setGhost(null);
    return;
  }
  const presets = presetStore.getState();
  if (presets.active && presets.showGhost) presets.setShowGhost(false);
  viewStore.getState().pinGhost(toPipeline(pipelineStore.getState().blocks));
}