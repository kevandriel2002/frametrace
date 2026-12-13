// Dividing line between panels
import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { useStore } from 'zustand';
import { dragSize, keySize, SIZE_LIMITS, type Growth, type Orientation, type SizeKey } from '../core/display';
import { displayStore } from '../store/displayStore';

type Props = {
  sizeKey: SizeKey;
  orientation: Orientation;
  growth: Growth;
  label: string;
  className: string;
};

export function Splitter({ sizeKey, orientation, growth, label, className }: Props) {
  const size = useStore(displayStore, (s) => s[sizeKey]);
  const drag = useRef<{ pointer: number; size: number } | null>(null);
  const limits = SIZE_LIMITS[sizeKey];
  const { resize } = displayStore.getState();

  const pointerAt = (event: PointerEvent<HTMLDivElement>) =>
    orientation === 'vertical' ? event.clientX : event.clientY;

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { pointer: pointerAt(event), size: displayStore.getState()[sizeKey] };
    document.documentElement.classList.add(`is-resizing-${orientation}`);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = drag.current;
    if (!start) return;
    resize(sizeKey, dragSize(start.size, start.pointer, pointerAt(event), growth, limits));
  };

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    drag.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    document.documentElement.classList.remove(`is-resizing-${orientation}`);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const next = keySize(size, event.key, event.shiftKey, orientation, growth, limits);
    if (next === null) return;
    event.preventDefault();
    resize(sizeKey, next);
  };

  return (
    <div
      role="separator"
      tabIndex={0}
      aria-orientation={orientation}
      aria-label={label}
      aria-valuenow={size}
      aria-valuemin={limits.min}
      aria-valuemax={limits.max}
      title="Drag to resize. Double-click to reset."
      className={`splitter splitter-${orientation} ${className}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onKeyDown={onKeyDown}
      onDoubleClick={() => resize(sizeKey, limits.initial)}
    />
  );
}