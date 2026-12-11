export type EdgeArrow = {
  readonly x: number;
  readonly y: number;
  readonly angleDeg: number;
};

export const EDGE_INSET = 28;
const TINY = 1e-12;

export function edgeArrow(viewX: number, viewY: number, width: number, height: number, inset = EDGE_INSET): EdgeArrow {
  let dx = viewX;
  let dy = 0 - viewY;
  const length = Math.hypot(dx, dy);
  if (!(length > TINY)) {
    dx = 0;
    dy = 1;
  } else {
    dx /= length;
    dy /= length;
  }

  const halfWidth = Math.max(width / 2 - inset, 0);
  const halfHeight = Math.max(height / 2 - inset, 0);
  const toSide = Math.abs(dx) > TINY ? halfWidth / Math.abs(dx) : Infinity;
  const toTopOrBottom = Math.abs(dy) > TINY ? halfHeight / Math.abs(dy) : Infinity;
  const reach = Math.min(toSide, toTopOrBottom);

  return {
    x: width / 2 + dx * reach,
    y: height / 2 + dy * reach,
    angleDeg: (Math.atan2(dy, dx) * 180) / Math.PI,
  };
}

const SUPERSCRIPT = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];

export function formatDistance(d: number): string {
  if (!Number.isFinite(d)) return '∞';
  if (d < 10) return d.toFixed(2);
  if (d < 10_000) return d.toFixed(1);
  const [mantissa = '', exponent = ''] = d.toExponential(1).split('e');
  const power = exponent
    .replace('+', '')
    .split('')
    .map((ch) => SUPERSCRIPT[Number(ch)] ?? ch)
    .join('');
  return `${mantissa}×10${power}`;
}