// Export presets as data
import type { ModelKind } from './models';
import { rotate, scale, translate } from './pipeline/operations';
import type { Pipeline } from './pipeline/types';

export type PresetId = 'order' | 'reflection' | 'pivot';
export type VariantIndex = 0 | 1;

export type PresetVariant = {
  readonly label: string;
  readonly formula: string;
  readonly pipeline: Pipeline;
  readonly note: string;
};

export type Preset = {
  readonly id: PresetId;
  readonly title: string;
  readonly model: ModelKind;
  readonly summary: string;
  readonly variants: readonly [PresetVariant, PresetVariant];
};

export const PRESET_IDS: readonly PresetId[] = ['order', 'reflection', 'pivot'];

export const PRESETS: Record<PresetId, Preset> = {
  order: {
    id: 'order',
    title: 'Order matters: T·R vs R·T',
    model: 'house',
    summary:
      'The same two steps in a different order give a different result, because matrix multiplication is not commutative.',
    variants: [
      {
        label: 'Rotate, then translate',
        formula: 'M = T · R',
        pipeline: [rotate('y', 90), translate(3, 0, 0)],
        note: 'The house turns on the spot, then slides 3 along X. It ends at (3, 0, 0).',
      },
      {
        label: 'Translate, then rotate',
        formula: 'M = R · T',
        pipeline: [translate(3, 0, 0), rotate('y', 90)],
        note: 'The house slides to (3, 0, 0), then the turn about the world Y axis swings it round to (0, 0, −3).',
      },
    ],
  },
  reflection: {
    id: 'reflection',
    title: 'Reflection: mirror vs half-turn',
    model: 'house',
    summary:
      'A negative scale on one axis mirrors the object. Two negative axes cancel out into a rotation. The determinant tells them apart.',
    variants: [
      {
        label: 'Mirror in the YZ plane',
        formula: 'S(−1, 1, 1), det = −1',
        pipeline: [scale(-1, 1, 1)],
        note: 'A true mirror image: the F reads backwards and the badge says Mirrored. No rotation can do this.',
      },
      {
        label: 'Flip two axes',
        formula: 'S(−1, −1, 1) = Rz(180°), det = +1',
        pipeline: [scale(-1, -1, 1)],
        note: 'The two flips cancel into a 180° turn about Z. The F is upside down but reads the right way round.',
      },
    ],
  },
  pivot: {
    id: 'pivot',
    title: 'Pivot: origin vs object centre',
    model: 'cube',
    summary:
      'A rotation always turns about some point. About the origin, a moved object swings round in a circle. About its own centre, it spins in place.',
    variants: [
      {
        label: 'About the origin',
        formula: 'M = R · T',
        pipeline: [translate(3, 0, 0), rotate('z', 90)],
        note: 'The cube swings round the world origin on a circle of radius about 3.5 and ends up near (−0.5, 3.5, 0.5).',
      },
      {
        label: 'About the cube’s centre',
        formula: 'M = T(p) · R · T(−p) · T, p = (3.5, 0.5, 0.5)',
        pipeline: [translate(3, 0, 0), rotate('z', 90, [3.5, 0.5, 0.5])],
        note: 'The pivot is where the centre is after the move, so the centre stays at (3.5, 0.5, 0.5) and the cube spins in place.',
      },
    ],
  },
};

export function otherVariant(variant: VariantIndex): VariantIndex {
  return variant === 0 ? 1 : 0;
}