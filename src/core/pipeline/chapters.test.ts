import { describe, expect, it } from 'vitest';
import { chapterAt, chapterFill, fractionAtPointer, inPlaybackOrder, listIndexAt, nextBoundary } from './chapters';
import { blockProgress } from './playhead';

describe('chapterFill', () => {
  it('fills earlier chapters, part-fills the current one and leaves later ones empty', () => {
    expect(chapterFill(1.25, 0)).toBe(1);
    expect(chapterFill(1.25, 1)).toBeCloseTo(0.25, 12);
    expect(chapterFill(1.25, 2)).toBe(0);
  });

  it('fills every chapter at the end of a 3-step pipeline', () => {
    expect([0, 1, 2].map((i) => chapterFill(3, i))).toEqual([1, 1, 1]);
  });
});

describe('chapterAt', () => {
  it('names the chapter the playhead is in', () => {
    expect(chapterAt(0, 3)).toBe(0);
    expect(chapterAt(1.5, 3)).toBe(1);
  });

  it('counts the very end as the last chapter', () => {
    expect(chapterAt(3, 3)).toBe(2);
  });

  it('has no chapter for an empty pipeline', () => {
    expect(chapterAt(0, 0)).toBeNull();
  });
});

describe('fractionAtPointer', () => {
  it('matches the thumb: half a thumb in is 0, half a thumb from the end is 1', () => {
    expect(fractionAtPointer(7, 214, 14)).toBe(0);
    expect(fractionAtPointer(207, 214, 14)).toBe(1);
    expect(fractionAtPointer(107, 214, 14)).toBeCloseTo(0.5, 12);
  });

  it('clamps outside the track and copes with a track narrower than the thumb', () => {
    expect(fractionAtPointer(-50, 214, 14)).toBe(0);
    expect(fractionAtPointer(999, 214, 14)).toBe(1);
    expect(fractionAtPointer(5, 10, 14)).toBe(0);
  });
});

describe('nextBoundary', () => {
  it('jumps forward to the start of the next step', () => {
    expect(nextBoundary(1, 3, 1)).toBe(2);
    expect(nextBoundary(1.5, 3, 1)).toBe(2);
  });

  it('jumps back to the start of this step, or the one before if already there', () => {
    expect(nextBoundary(1.5, 3, -1)).toBe(1);
    expect(nextBoundary(1, 3, -1)).toBe(0);
  });

  it('treats 0.9999999 as already at the boundary', () => {
    expect(nextBoundary(1.9999999, 3, 1)).toBe(3);
  });

  it('stops at the ends', () => {
    expect(nextBoundary(3, 3, 1)).toBe(3);
    expect(nextBoundary(0, 3, -1)).toBe(0);
  });
});

describe('playback order', () => {
  const list = ['scale', 'rotate', 'translate'];

  it('keeps the list order in the world reading', () => {
    expect(inPlaybackOrder(list, 'world')).toEqual(['scale', 'rotate', 'translate']);
    expect([0, 1, 2].map((p) => listIndexAt(p, 3, 'world'))).toEqual([0, 1, 2]);
  });

  it('reverses it in the local reading, so the last card plays first', () => {
    expect(inPlaybackOrder(list, 'local')).toEqual(['translate', 'rotate', 'scale']);
    expect([0, 1, 2].map((p) => listIndexAt(p, 3, 'local'))).toEqual([2, 1, 0]);
  });

  it('does not change the list it was given', () => {
    inPlaybackOrder(list, 'local');
    expect(list).toEqual(['scale', 'rotate', 'translate']);
  });

  it('fills each chapter exactly as much as its card has been applied, in both readings', () => {
    for (const mode of ['world', 'local'] as const) {
      for (let t = 0; t <= 3; t += 0.25) {
        for (let position = 0; position < 3; position++) {
          const card = listIndexAt(position, 3, mode);
          expect(chapterFill(t, position)).toBeCloseTo(blockProgress(t, card, 3, mode), 12);
        }
      }
    }
  });
});