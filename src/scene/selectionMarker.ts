import { Mesh, MeshBasicMaterial, SphereGeometry } from 'three';
import { drawOnTop } from './overlay';

export function createSelectionMarker(): Mesh {
  const marker = new Mesh(
    new SphereGeometry(0.07, 16, 12),
    new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.95 }),
  );
  marker.name = 'selection-marker';
  marker.visible = false;
  drawOnTop(marker, 3);
  return marker;
}