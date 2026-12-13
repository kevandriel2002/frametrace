// Maths and settings for resizeable panels
export type SizeKey = 'panelWidth' | 'dockHeight' | 'codeWidth';
export type SizeLimits = { readonly min: number; readonly max: number; readonly initial: number };

export const SIZE_LIMITS: Record<SizeKey, SizeLimits> = {
  panelWidth: { min: 280, max: 640, initial: 400 },
  dockHeight: { min: 120, max: 720, initial: 300 },
  codeWidth: { min: 320, max: 960, initial: 560 },
};

export const KEY_STEP = 16;
export const KEY_STEP_LARGE = 64;

export type Orientation = 'vertical' | 'horizontal';
export type Growth = 1 | -1;

export type FontId = 'system' | 'hyperlegible' | 'lexend' | 'inter';

export const FONT_OPTIONS: readonly { id: FontId; label: string }[] = [
  { id: 'hyperlegible', label: 'Atkinson Hyperlegible' },
  { id: 'lexend', label: 'Lexend' },
  { id: 'inter', label: 'Inter' },
  { id: 'system', label: 'System font' },
];

export const DEFAULT_FONT: FontId = 'hyperlegible';

export type DisplaySettings = {
  readonly panelWidth: number;
  readonly dockHeight: number;
  readonly codeWidth: number;
  readonly font: FontId;
};

export const DEFAULT_DISPLAY: DisplaySettings = {
  panelWidth: SIZE_LIMITS.panelWidth.initial,
  dockHeight: SIZE_LIMITS.dockHeight.initial,
  codeWidth: SIZE_LIMITS.codeWidth.initial,
  font: DEFAULT_FONT,
};

export function clampSize(value: number, { min, max, initial }: SizeLimits): number {
  if (!Number.isFinite(value)) return initial;
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function dragSize(
  startSize: number,
  startPointer: number,
  pointer: number,
  growth: Growth,
  limits: SizeLimits,
): number {
  return clampSize(startSize + (pointer - startPointer) * growth, limits);
}

export function keyMovement(key: string, orientation: Orientation): -1 | 0 | 1 {
  if (orientation === 'vertical') return key === 'ArrowRight' ? 1 : key === 'ArrowLeft' ? -1 : 0;
  return key === 'ArrowDown' ? 1 : key === 'ArrowUp' ? -1 : 0;
}

export function keySize(
  size: number,
  key: string,
  large: boolean,
  orientation: Orientation,
  growth: Growth,
  limits: SizeLimits,
): number | null {
  if (key === 'Home') return limits.min;
  if (key === 'End') return limits.max;
  const movement = keyMovement(key, orientation);
  if (movement === 0) return null;
  const step = large ? KEY_STEP_LARGE : KEY_STEP;
  return clampSize(size + movement * step * growth, limits);
}

export function parseDisplay(raw: string | null): DisplaySettings {
  if (raw === null) return DEFAULT_DISPLAY;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return DEFAULT_DISPLAY;
  }
  if (typeof data !== 'object' || data === null) return DEFAULT_DISPLAY;
  const record = data as Record<string, unknown>;

  const size = (key: SizeKey): number => {
    const value = record[key];
    return typeof value === 'number' ? clampSize(value, SIZE_LIMITS[key]) : SIZE_LIMITS[key].initial;
  };
  const font = FONT_OPTIONS.find((option) => option.id === record.font)?.id ?? DEFAULT_FONT;

  return { panelWidth: size('panelWidth'), dockHeight: size('dockHeight'), codeWidth: size('codeWidth'), font };
}