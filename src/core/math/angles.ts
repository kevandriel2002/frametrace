/** Degrees are used in the UI, radians internally (see docs/CONVENTIONS.md). */
export const toRadians = (degrees: number): number => (degrees * Math.PI) / 180;

export const toDegrees = (radians: number): number => (radians * 180) / Math.PI;

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

// Writes an angle in radians as a fraction of pi
export function piFraction(degrees: number): string | null {
  if (!Number.isInteger(degrees)) return null;
  if (degrees === 0) return '0';
  const divisor = gcd(Math.abs(degrees), 180);
  const numerator = degrees / divisor;
  const denominator = 180 / divisor;
  if (denominator > 12) return null;
  const sign = numerator < 0 ? '−' : '';
  const size = Math.abs(numerator) === 1 ? '' : String(Math.abs(numerator));
  return denominator === 1 ? `${sign}${size}π` : `${sign}${size}π/${denominator}`;
}