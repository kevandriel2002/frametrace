import { describe, expect, it } from 'vitest';
import {
  clampSize,
  DEFAULT_DISPLAY,
  dragSize,
  KEY_STEP,
  KEY_STEP_LARGE,
  keySize,
  parseDisplay,
  SIZE_LIMITS,
} from './display';

const PANEL = SIZE_LIMITS.panelWidth;

describe('clampSize', () => {
  it('keeps a size inside its limits', () => {
    expect(clampSize(100, PANEL)).toBe(PANEL.min);
    expect(clampSize(5000, PANEL)).toBe(PANEL.max);
    expect(clampSize(450, PANEL)).toBe(450);
  });

  it('rounds to whole pixels', () => {
    expect(clampSize(450.6, PANEL)).toBe(451);
  });

  it('falls back to the starting size for a value that is not a number', () => {
    expect(clampSize(NaN, PANEL)).toBe(PANEL.initial);
    expect(clampSize(Infinity, PANEL)).toBe(PANEL.initial);
  });
});

describe('dragSize', () => {
  it('grows the left panel when the handle moves right', () => {
    expect(dragSize(400, 100, 150, 1, PANEL)).toBe(450);
  });

  it('grows the code drawer when its handle moves left', () => {
    expect(dragSize(560, 800, 700, -1, SIZE_LIMITS.codeWidth)).toBe(660);
  });

  it('grows the dock when its handle moves up', () => {
    expect(dragSize(300, 500, 440, -1, SIZE_LIMITS.dockHeight)).toBe(360);
  });

  it('never drags past the limits', () => {
    expect(dragSize(400, 0, -1000, 1, PANEL)).toBe(PANEL.min);
  });
});

describe('keySize', () => {
  it('moves a vertical handle with Left and Right', () => {
    expect(keySize(400, 'ArrowRight', false, 'vertical', 1, PANEL)).toBe(400 + KEY_STEP);
    expect(keySize(400, 'ArrowLeft', true, 'vertical', 1, PANEL)).toBe(400 - KEY_STEP_LARGE);
  });

  it('moves a horizontal handle with Up and Down', () => {
    const dock = SIZE_LIMITS.dockHeight;
    expect(keySize(300, 'ArrowUp', false, 'horizontal', -1, dock)).toBe(300 + KEY_STEP);
    expect(keySize(300, 'ArrowDown', false, 'horizontal', -1, dock)).toBe(300 - KEY_STEP);
  });

  it('ignores keys for the other direction', () => {
    expect(keySize(400, 'ArrowUp', false, 'vertical', 1, PANEL)).toBeNull();
    expect(keySize(400, 'x', false, 'vertical', 1, PANEL)).toBeNull();
  });

  it('jumps to the limits with Home and End', () => {
    expect(keySize(400, 'Home', false, 'vertical', 1, PANEL)).toBe(PANEL.min);
    expect(keySize(400, 'End', false, 'vertical', 1, PANEL)).toBe(PANEL.max);
  });
});

describe('parseDisplay', () => {
  it('uses the defaults when nothing is saved', () => {
    expect(parseDisplay(null)).toEqual(DEFAULT_DISPLAY);
  });

  it('reads back what was saved', () => {
    const saved = { panelWidth: 480, dockHeight: 250, codeWidth: 700, font: 'lexend' };
    expect(parseDisplay(JSON.stringify(saved))).toEqual(saved);
  });

  it('clamps sizes that are out of range', () => {
    expect(parseDisplay(JSON.stringify({ panelWidth: 99999 })).panelWidth).toBe(PANEL.max);
  });

  it('ignores broken JSON, wrong types and unknown fonts', () => {
    expect(parseDisplay('{not json')).toEqual(DEFAULT_DISPLAY);
    expect(parseDisplay('42')).toEqual(DEFAULT_DISPLAY);
    const odd = parseDisplay(JSON.stringify({ panelWidth: 'wide', font: 'comic-sans' }));
    expect(odd.panelWidth).toBe(PANEL.initial);
    expect(odd.font).toBe(DEFAULT_DISPLAY.font);
  });
});