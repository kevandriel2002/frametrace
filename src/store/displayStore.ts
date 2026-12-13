import { createStore } from 'zustand/vanilla';
import {
  clampSize,
  DEFAULT_DISPLAY,
  parseDisplay,
  SIZE_LIMITS,
  type DisplaySettings,
  type FontId,
  type SizeKey,
} from '../core/display';

export const DISPLAY_STORAGE_KEY = 'frametrace.display';

export type DisplayState = DisplaySettings & {
  resize: (key: SizeKey, size: number) => void;
  resetLayout: () => void;
  setFont: (font: FontId) => void;
};

function loadDisplay(): DisplaySettings {
  try {
    return parseDisplay(localStorage.getItem(DISPLAY_STORAGE_KEY));
  } catch {
    return DEFAULT_DISPLAY;
  }
}

export function saveDisplay({ panelWidth, dockHeight, codeWidth, font }: DisplaySettings): void {
  try {
    localStorage.setItem(DISPLAY_STORAGE_KEY, JSON.stringify({ panelWidth, dockHeight, codeWidth, font }));
  } catch {
    return;
  }
}

export const displayStore = createStore<DisplayState>()((set) => ({
  ...loadDisplay(),

  resize: (key, size) => {
    const next: { -readonly [K in SizeKey]?: number } = {};
    next[key] = clampSize(size, SIZE_LIMITS[key]);
    set(next);
  },

  resetLayout: () =>
    set({
      panelWidth: DEFAULT_DISPLAY.panelWidth,
      dockHeight: DEFAULT_DISPLAY.dockHeight,
      codeWidth: DEFAULT_DISPLAY.codeWidth,
    }),

  setFont: (font) => set({ font }),
}));