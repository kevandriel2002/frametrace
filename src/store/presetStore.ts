// Stores which presets are active and whether ghost checkbox is ticked
import { createStore } from 'zustand/vanilla';
import { otherVariant, PRESETS, type PresetId, type VariantIndex } from '../core/presets';
import { pipelineStore } from './pipelineStore';
import { playbackStore } from './playbackStore';
import { viewStore } from './viewStore';

export type ActivePreset = { readonly id: PresetId; readonly variant: VariantIndex };

export type PresetState = {
  active: ActivePreset | null;
  showGhost: boolean;
  load: (id: PresetId, variant: VariantIndex) => void;
  setShowGhost: (showGhost: boolean) => void;
  close: () => void;
};

function syncGhost(active: ActivePreset | null, showGhost: boolean): void {
  const view = viewStore.getState();
  if (active && showGhost) {
    view.setGhost(PRESETS[active.id].variants[otherVariant(active.variant)].pipeline);
  } else if (!view.pinned) {
    view.setGhost(null);
  }
}

export const presetStore = createStore<PresetState>()((set, get) => ({
  active: null,
  showGhost: true,

  load: (id, variant) => {
    const preset = PRESETS[id];
    // Unlocks everything so student can edit
    pipelineStore.getState().unlockAll();
    // Loads pipeline steps
    pipelineStore.getState().setPipeline(preset.variants[variant].pipeline);
    // Picks model
    viewStore.getState().setModel(preset.model);
    // Switches to World reading and jumps tto end
    playbackStore.getState().setMode('world');
    playbackStore.getState().jumpToEnd();
    // Remembers which preset is open, then sets ghost to the other version
    set({ active: { id, variant } });
    syncGhost(get().active, get().showGhost);
  },

  setShowGhost: (showGhost) => {
    set({ showGhost });
    syncGhost(get().active, showGhost);
  },

  close: () => {
    set({ active: null });
    syncGhost(null, get().showGhost);
  },
}));