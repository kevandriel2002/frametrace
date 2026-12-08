import { Group, Mesh, MeshBasicMaterial, SphereGeometry, type Matrix4 } from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { formatPoint } from '../core/math/format';
import { transformPoints } from '../core/math/points';
import { HIGHLIGHTED_VERTEX, MODEL_VERTICES, type ModelKind } from '../core/models';
import type { LabelMode } from '../store/viewStore';
import { disposeObject } from './dispose';
import { drawOnTop } from './overlay';

const SELECTED_COLOR = '#74a7ff';

// Markers and corner labels
export type VertexOverlay = {
  group: Group;
  update: (matrix: Matrix4) => void;
  dispose: () => void;
};

export function createVertexOverlay(model: ModelKind, labels: LabelMode, selectedVertex: number | null): VertexOverlay {
  const group = new Group();
  group.name = 'vertex-overlay';
  const vertices = MODEL_VERTICES[model];
  const selected = selectedVertex !== null && selectedVertex < vertices.length ? selectedVertex : null;
  const highlighted = selected ?? HIGHLIGHTED_VERTEX[model];

  const markers = vertices.map((_, i) => {
    const isSelected = i === selected;
    const isHighlighted = i === highlighted;
    const marker = new Mesh(
      new SphereGeometry(isSelected ? 0.08 : isHighlighted ? 0.06 : 0.045, 16, 12),
      new MeshBasicMaterial({ color: isSelected ? SELECTED_COLOR : isHighlighted ? '#ffffff' : '#c9ccd3' }),
    );
    if (isSelected) drawOnTop(marker, 3);
    group.add(marker);
    return marker;
  });

  const labelled =
    labels === 'all'
      ? vertices.map((_, i) => i)
      : labels === 'one' && highlighted !== null
        ? [highlighted]
        : selected !== null
          ? [selected]
          : [];

  const tags = labelled.map((vertexIndex) => {
    const element = document.createElement('div');
    element.className = vertexIndex === selected ? 'vertex-label is-selected' : 'vertex-label';
    const object = new CSS2DObject(element);
    object.center.set(-0.1, 1.1);
    group.add(object);
    return { object, vertexIndex, prefix: vertexIndex === selected ? 'p′ ' : '' };
  });

  const update = (matrix: Matrix4) => {
    const moved = transformPoints(matrix, vertices);
    markers.forEach((marker, i) => {
      const point = moved[i];
      if (point) marker.position.set(...point);
    });
    for (const { object, vertexIndex, prefix } of tags) {
      const point = moved[vertexIndex];
      if (!point) continue;
      object.position.set(...point);
      object.element.textContent = `${prefix}${formatPoint(point)}`;
    }
  };

  const dispose = () => {
    for (const { object } of tags) object.removeFromParent();
    group.removeFromParent();
    disposeObject(group);
  };

  return { group, update, dispose };
}