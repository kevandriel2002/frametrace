import { createStore } from 'zustand/vanilla';
import type { ModelKind } from '../core/models';
import type { Pipeline } from '../core/pipeline/types';

export type DisplayMode = 'solid' | 'wireframe';
export type LabelMode = 'none' | 'one' | 'all';
export type CameraView = 'frame' |'reset' | 'front' | 'right' | 'top';

export type ViewState = {
  model: ModelKind;
  display: DisplayMode;
  labels: LabelMode;
  setModel: (model: ModelKind) => void;
  setDisplay: (display: DisplayMode) => void;
  setLabels: (labels: LabelMode) => void;
  cameraRequest: { view: CameraView } | null;
  requestCamera: (view: CameraView) => void;
  selectedVertex: number | null;
  selectVertex: (index: number | null) => void;
  ghost: Pipeline | null;
  pinned: boolean;
  setGhost: (ghost: Pipeline | null) => void;
  pinGhost: (ghost: Pipeline) => void;
};


export const viewStore = createStore<ViewState>()((set) => ({
  model: 'house',
  display: 'solid',
  labels: 'one',
  cameraRequest: null,
  selectedVertex: null,
  ghost: null,
  pinned: false,

  setModel: (model) => set({ model, selectedVertex: null }),
  setDisplay: (display) => set({ display }),
  setLabels: (labels) => set({ labels }),
  requestCamera: (view) => set({ cameraRequest: { view } }),
  selectVertex: (selectedVertex) => set({ selectedVertex }),
  setGhost: (ghost) => set({ ghost, pinned: false }),
  pinGhost: (ghost) => set({ ghost, pinned: true }),
}));