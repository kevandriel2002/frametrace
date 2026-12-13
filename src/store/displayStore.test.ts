import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_DISPLAY, SIZE_LIMITS } from '../core/display';
import { displayStore } from './displayStore';

const state = () => displayStore.getState();

beforeEach(() => {
  displayStore.setState(displayStore.getInitialState(), true);
});

describe('displayStore', () => {
  it('starts from the defaults when nothing is saved', () => {
    expect(state().panelWidth).toBe(DEFAULT_DISPLAY.panelWidth);
    expect(state().font).toBe(DEFAULT_DISPLAY.font);
  });

  it('resizes one panel and leaves the others alone', () => {
    state().resize('panelWidth', 500);
    expect(state().panelWidth).toBe(500);
    expect(state().dockHeight).toBe(DEFAULT_DISPLAY.dockHeight);
  });

  it('clamps sizes to their limits', () => {
    state().resize('dockHeight', 5);
    expect(state().dockHeight).toBe(SIZE_LIMITS.dockHeight.min);
  });

  it('resets the layout but keeps the chosen font', () => {
    state().setFont('lexend');
    state().resize('codeWidth', 900);
    state().resetLayout();
    expect(state().codeWidth).toBe(DEFAULT_DISPLAY.codeWidth);
    expect(state().font).toBe('lexend');
  });
});