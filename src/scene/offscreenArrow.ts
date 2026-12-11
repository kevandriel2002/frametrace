import { formatDistance, type EdgeArrow } from '../core/camera/edgeArrow';

export type OffscreenArrow = {
  update: (arrow: EdgeArrow | null, distance: number) => void;
  dispose: () => void;
};

export function createOffscreenArrow(container: HTMLElement, onClick: () => void): OffscreenArrow {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'offscreen-arrow';
  button.title = 'The object is off screen. Click (or press F) to frame it.';
  button.hidden = true;

  const glyph = document.createElement('span');
  glyph.className = 'offscreen-arrow-glyph';
  glyph.textContent = '→';
  glyph.setAttribute('aria-hidden', 'true');

  const label = document.createElement('span');
  label.className = 'offscreen-arrow-label';

  button.append(glyph, label);
  button.addEventListener('click', onClick);
  container.appendChild(button);

  let shownText = '';

  return {
    update(arrow, distance) {
      if (!arrow) {
        if (!button.hidden) button.hidden = true;
        return;
      }
      button.hidden = false;
      button.style.transform = `translate(${arrow.x}px, ${arrow.y}px) translate(-50%, -50%)`;
      glyph.style.transform = `rotate(${arrow.angleDeg}deg)`;

      const text = `${formatDistance(distance)} away`;
      if (text !== shownText) {
        label.textContent = text;
        button.setAttribute('aria-label', `Object is off screen, ${text}. Frame it.`);
        shownText = text;
      }
    },
    dispose() {
      button.removeEventListener('click', onClick);
      button.remove();
    },
  };
}