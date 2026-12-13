import type { DisplaySettings } from '../core/display';
import { displayStore, saveDisplay } from '../store/displayStore';

// Writes panel sizes as CSS custom properties
function apply({ panelWidth, dockHeight, codeWidth, font }: DisplaySettings): void {
  const root = document.documentElement;
  root.style.setProperty('--panel-width', `${panelWidth}px`);
  root.style.setProperty('--dock-height', `${dockHeight}px`);
  root.style.setProperty('--code-width', `${codeWidth}px`);
  root.dataset.font = font;
}

// Applies current settings once then subscribes
export function startDisplaySettings(): () => void {
  apply(displayStore.getState());
  return displayStore.subscribe((state, previous) => {
    apply(state);
    if (
      state.panelWidth !== previous.panelWidth ||
      state.dockHeight !== previous.dockHeight ||
      state.codeWidth !== previous.codeWidth ||
      state.font !== previous.font
    ) {
      saveDisplay(state);
    }
  });
}