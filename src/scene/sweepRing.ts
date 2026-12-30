import {
  ArrowHelper,
  BufferGeometry,
  ConeGeometry,
  Float32BufferAttribute,
  Group,
  Line,
  LineBasicMaterial,
  LineDashedMaterial,
  Mesh,
  MeshBasicMaterial,
  Vector3,
  type Sprite,
} from 'three';
import type { FrameMode } from '../core/pipeline/playhead';
import {
  guideArc,
  guideAxis,
  guidePoint,
  lapAngle,
  oneTurnAtMost,
  polylineLength,
  type RotationGuide,
} from '../core/pipeline/rotationGuide';
import type { Axis, Vec3 } from '../core/pipeline/types';
import { createLabel } from './labels';
import { drawOnTop } from './overlay';

const COLOR = '#c792ea';
const SEGMENTS = 96;
const DASHES_PER_TURN = 80;
const MIN_DASH = 0.12;
const MIN_GAP = 0.08;
const GUIDE_SIZE_RADIUS = 3;
const UP = new Vector3(0, 1, 0);

const AXIS_LABELS: Record<FrameMode, Record<Axis, string>> = {
  world: { x: '+X', y: '+Y', z: '+Z' },
  local: { x: '+x′', y: '+y′', z: '+z′' },
};

export type SweepRing = {
  group: Group;
  update: (guide: RotationGuide | null, mode: FrameMode) => void;
};

function makeLine(material: LineBasicMaterial | LineDashedMaterial): Line {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(new Float32Array((SEGMENTS + 1) * 3), 3));
  const line = new Line(geometry, material);
  line.frustumCulled = false;
  return line;
}

function setPoints(line: Line, points: Vec3[]): void {
  const position = line.geometry.getAttribute('position');
  points.forEach((p, i) => position.setXYZ(i, ...p));
  position.needsUpdate = true;
}

export function createSweepRing(): SweepRing {
  const group = new Group();
  group.name = 'sweep-ring';

  const ring = makeLine(new LineBasicMaterial({ color: COLOR, transparent: true, opacity: 0.25 }));
  const dashes = new LineDashedMaterial({
    color: COLOR,
    dashSize: MIN_DASH,
    gapSize: MIN_GAP,
    transparent: true,
    opacity: 0.6,
  });
  const planned = makeLine(dashes);
  const swept = makeLine(new LineBasicMaterial({ color: COLOR }));
  const head = new Mesh(new ConeGeometry(0.07, 0.18, 16), new MeshBasicMaterial({ color: COLOR }));
  const axisArrow = new ArrowHelper(UP, new Vector3(), 0.9, COLOR, 0.2, 0.12);
  group.add(ring, planned, swept, head, axisArrow);

  const labels = new Map<string, Sprite>();
  for (const mode of ['world', 'local'] as const) {
    for (const axis of ['x', 'y', 'z'] as const) {
      const label = createLabel(AXIS_LABELS[mode][axis], COLOR, 0.35);
      label.visible = false;
      group.add(label);
      labels.set(`${mode}-${axis}`, label);
    }
  }

  drawOnTop(group, 2);
  group.visible = false;

  const update = (guide: RotationGuide | null, mode: FrameMode) => {
    group.visible = guide !== null;
    if (!guide) return;

    const circle = guideArc(guide, 0, 360, SEGMENTS);
    const lap = polylineLength(circle);
    const size = Math.max(1, lap / (2 * Math.PI) / GUIDE_SIZE_RADIUS);

    setPoints(ring, circle);
    dashes.dashSize = Math.max(MIN_DASH, (lap / DASHES_PER_TURN) * 0.6);
    dashes.gapSize = Math.max(MIN_GAP, (lap / DASHES_PER_TURN) * 0.4);
    setPoints(planned, guideArc(guide, 0, oneTurnAtMost(guide.totalDeg), SEGMENTS));
    planned.computeLineDistances();
    setPoints(swept, guideArc(guide, 0, lapAngle(guide.sweptDeg), SEGMENTS));

    const end = new Vector3(...guidePoint(guide, guide.sweptDeg));
    const ahead = new Vector3(...guidePoint(guide, guide.sweptDeg + Math.sign(guide.totalDeg || 1) * 2));
    const tangent = ahead.sub(end);
    head.visible = Math.abs(guide.sweptDeg) > 0.5 && tangent.lengthSq() > 1e-12;
    if (head.visible) {
      head.scale.setScalar(size);
      head.position.copy(end);
      head.quaternion.setFromUnitVectors(UP, tangent.normalize());
    }

    const { origin, direction } = guideAxis(guide);
    const pointing = new Vector3(...direction);
    axisArrow.position.set(...origin);
    axisArrow.setDirection(pointing);
    axisArrow.setLength(0.9 * size, 0.2 * size, 0.12 * size);

    labels.forEach((label) => {
      label.visible = false;
    });
    const label = labels.get(`${mode}-${guide.axisName}`);
    if (label) {
      label.visible = true;
      label.position.set(...origin).addScaledVector(pointing, 1.15 * size);
    }
  };

  return { group, update };
}