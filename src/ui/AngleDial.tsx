// Round dial for angle
import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { formatNumber } from '../core/math/format';

const SIZE = 64;
const CENTRE = SIZE / 2;
const RADIUS = 26;
const LIMIT = 360;
const SNAP = 15;

const clamp = (value: number) => Math.min(LIMIT, Math.max(-LIMIT, value));

function arcPoints(degrees: number, radius: number): string {
  const steps = Math.max(1, Math.ceil(Math.abs(degrees) / 5));
  return Array.from({ length: steps + 1 }, (_, i) => {
    const angle = ((degrees * i) / steps) * (Math.PI / 180);
    return `${(CENTRE + radius * Math.cos(angle)).toFixed(2)},${(CENTRE - radius * Math.sin(angle)).toFixed(2)}`;
  }).join(' ');
}

type Props = {
  value: number;
  onEditStart: () => void;
  onChange: (degrees: number) => void;
  onEditEnd: () => void;
  onStep: (degrees: number) => void;
  disabled?: boolean;
};

export function AngleDial({ value, onEditStart, onChange, onEditEnd, onStep, disabled = false }: Props) {  const drag = useRef<{ last: number; total: number } | null>(null);

  const pointerAngle = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - (box.left + box.width / 2);
    const y = box.top + box.height / 2 - event.clientY;
    return (Math.atan2(y, x) * 180) / Math.PI;
  };

  const onPointerDown = (event: PointerEvent<SVGSVGElement>) => {
    if (disabled) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { last: pointerAngle(event), total: value };
    onEditStart();
  };

  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    const state = drag.current;
    if (!state) return;
    const now = pointerAngle(event);
    let delta = now - state.last;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    state.last = now;
    state.total = clamp(state.total + delta);
    onChange(event.shiftKey ? Math.round(state.total) : Math.round(state.total / SNAP) * SNAP);
  };

  const onPointerEnd = () => {
    if (!drag.current) return;
    drag.current = null;
    onEditEnd();
  };

  const onKeyDown = (event: KeyboardEvent<SVGSVGElement>) => {
    if (disabled) return;
    const step = event.shiftKey ? SNAP : 1;
    const moves: Record<string, number> = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step };
    if (event.key === 'Home') {
      event.preventDefault();
      onStep(0);
    } else if (event.key in moves) {
      event.preventDefault();
      onStep(clamp(value + (moves[event.key] ?? 0)));
    }
  };

  const angle = (value * Math.PI) / 180;
  const handleX = CENTRE + RADIUS * Math.cos(angle);
  const handleY = CENTRE - RADIUS * Math.sin(angle);

  return (
    <svg
      className={disabled ? 'angle-dial is-disabled' : 'angle-dial'}
      width={SIZE}
      height={SIZE}
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-disabled={disabled || undefined}
      aria-label="Rotation angle"
      aria-valuemin={-LIMIT}
      aria-valuemax={LIMIT}
      aria-valuenow={value}
      aria-valuetext={`${formatNumber(value)} degrees`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onKeyDown={onKeyDown}
    >
      <circle className="dial-track" cx={CENTRE} cy={CENTRE} r={RADIUS} />
      <line className="dial-zero" x1={CENTRE + RADIUS - 4} y1={CENTRE} x2={CENTRE + RADIUS + 3} y2={CENTRE} />
      <polyline className="dial-arc" points={arcPoints(value, RADIUS - 7)} />
      <line className="dial-hand" x1={CENTRE} y1={CENTRE} x2={handleX} y2={handleY} />
      <circle className="dial-handle" cx={handleX} cy={handleY} r={5} />
    </svg>
  );
}