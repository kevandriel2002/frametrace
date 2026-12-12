import {
  AmbientLight,
  Color,
  DirectionalLight,
  Frustum,
  GridHelper,
  Group,
  PerspectiveCamera,
  Scene,
  Sphere,
  Vector3,
  WebGLRenderer,
  Matrix4,
  type Line,
  type Sprite,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import type { StoreApi } from 'zustand/vanilla';
import { clipPlanes } from '../core/camera/clipping';
import { edgeArrow } from '../core/camera/edgeArrow';
import { frameDistance, transformedSphere, type BoundingSphere } from '../core/camera/framing';
import { transformPoints } from '../core/math/points';
import { MODEL_CENTRES, MODEL_VERTICES, MODEL_BOUNDS } from '../core/models';
import { composePipeline } from '../core/pipeline/compose';
import { pivotAt } from '../core/pipeline/pivot';
import { composeAt, effectivePlayhead } from '../core/pipeline/playhead';
import { toPipeline, type PipelineState } from '../store/pipelineStore';
import type { PlaybackState } from '../store/playbackStore';
import type { CameraView, ViewState } from '../store/viewStore';
import { disposeObject } from './dispose';
import { createLocalAxes, type LocalAxes } from './localAxes';
import { createModel } from './models';
import { setOpacity } from './overlay';
import { createPivotMarker } from './pivotMarker';
import { createTether, updateTether } from './tether';
import { createVertexOverlay, type VertexOverlay } from './vertexOverlay';
import { createWorldAxes } from './worldAxes';
import { rotationGuide } from '../core/pipeline/rotationGuide';
import { createSweepRing, type SweepRing } from './sweepRing';
import { CameraTween } from './cameraTween';
import { createOffscreenArrow, type OffscreenArrow } from './offscreenArrow';

export type ViewportStores = {
  pipeline: StoreApi<PipelineState>;
  playback: StoreApi<PlaybackState>;
  view: StoreApi<ViewState>;
};

const CLICK_SLOP = 4;
const PICK_RADIUS = 14;
const WORLD_SPHERE: BoundingSphere = { centre: [0, 0, 0], radius: 10 * Math.SQRT2 };
const MIN_VISIBLE_RADIUS = 0.05;
const GHOST_OPACITY = 0.35;
const FLY_MS = 450; // flight time in ms
const FALLBACK_DIRECTION = new Vector3(7, 5.5, 9).normalize(); // direction of starting camera from target
export class SceneViewport {
  private readonly container: HTMLElement;
  private readonly stores: ViewportStores;
  private readonly renderer: WebGLRenderer;
  private readonly labelRenderer: CSS2DRenderer;
  private readonly scene: Scene;
  private readonly camera: PerspectiveCamera;
  private readonly controls: OrbitControls;
  private readonly transformed: Group;
  private readonly resizeObserver: ResizeObserver;
  private readonly worldAxes: Group;
  private readonly localAxes: LocalAxes;
  private readonly pivotMarker: Sprite;
  private readonly tether: Line;
  private readonly sweepRing: SweepRing;
  private readonly matrix = new Matrix4();
  private pressAt: {x: number; y: number} | null = null;
  private readonly unsubscribe: () => void;
  private model: Group;
  private vertexOverlay: VertexOverlay;
  private readonly tween = new CameraTween();
  private readonly arrow: OffscreenArrow;
  private readonly frustum = new Frustum();
  private readonly viewProjection = new Matrix4();
  private readonly visibleSphere = new Sphere();
  private readonly scratch = new Vector3();
  private objectSphere: BoundingSphere | null = null;
  private ghost: Group | null = null;

  constructor(container: HTMLElement, stores: ViewportStores) {
    this.container = container;
    this.stores = stores;

    this.renderer = new WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(this.renderer.domElement);

    this.arrow = createOffscreenArrow(container, () => this.frameObject());

    this.labelRenderer = new CSS2DRenderer();
    this.labelRenderer.domElement.className = 'label-layer';
    container.appendChild(this.labelRenderer.domElement);

    this.scene = new Scene();
    this.scene.background = new Color('#14161b');

    this.camera = new PerspectiveCamera(50, 1, 0.1, 200);
    this.camera.position.set(7, 6, 9);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.target.set(0, 0.5, 0);
    this.controls.minDistance = 0.01; //fixes 'stuck at 0' zoom
    this.controls.maxDistance = 1e9; //stops endless zoom-out
    this.controls.update();
    this.controls.saveState();
    this.controls.addEventListener('start', this.onControlsStart);

    this.scene.add(new AmbientLight(0xffffff, 0.6));
    const sun = new DirectionalLight(0xffffff, 1.5);
    sun.position.set(5, 8, 5);
    this.scene.add(sun);

    const grid = new GridHelper(20, 20, 0x3a3f4b, 0x262a33);
    grid.position.y = -0.001;
    this.scene.add(grid);
    this.worldAxes = createWorldAxes(6);
    this.scene.add(this.worldAxes);

    this.transformed = new Group();
    this.transformed.matrixAutoUpdate = false;
    this.scene.add(this.transformed);

    this.localAxes = createLocalAxes(2.2);
    this.scene.add(this.localAxes.group);

    this.pivotMarker = createPivotMarker();
    this.scene.add(this.pivotMarker);

    this.tether = createTether();
    this.scene.add(this.tether);

    this.sweepRing = createSweepRing();
    this.scene.add(this.sweepRing.group);

    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', this.onPointerDown);
    canvas.addEventListener('pointerup', this.onPointerUp);

    const { model, display, labels, selectedVertex } = stores.view.getState();
    this.model = createModel(model, display);
    this.transformed.add(this.model);
    this.vertexOverlay = createVertexOverlay(model, labels, selectedVertex);
    this.scene.add(this.vertexOverlay.group);

    this.rebuildGhost();

    this.updateFrameEmphasis();
    this.updateTransform();

    const stops = [
      stores.pipeline.subscribe((state, previous) => {
        if (state.blocks !== previous.blocks) this.updateTransform();
      }),
      stores.playback.subscribe((state, previous) => {
        if (state.playhead !== previous.playhead || state.mode !== previous.mode) this.updateTransform();
        if (state.mode !== previous.mode) this.updateFrameEmphasis();
      }),
      stores.view.subscribe((state, previous) => {
        if (state.model !== previous.model || state.display !== previous.display) this.swapModel();
        if (state.model !== previous.model || state.labels !== previous.labels || state.selectedVertex !== previous.selectedVertex) {
          this.rebuildVertexOverlay();
          this.updateTransform();
        }
        if (state.ghost !== previous.ghost || state.model !== previous.model) this.rebuildGhost();
        if (state.cameraRequest && state.cameraRequest !== previous.cameraRequest) {
          this.applyCamera(state.cameraRequest.view);
        }
      }),
    ];
    this.unsubscribe = () => stops.forEach((stop) => stop());

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.resize();

    this.renderer.setAnimationLoop(() => this.frame());
  }

  private updateTransform(): void {
    const pipeline = toPipeline(this.stores.pipeline.getState().blocks);
    const { playhead, mode } = this.stores.playback.getState();
    const t = effectivePlayhead(playhead, pipeline.length);
    const matrix = composeAt(pipeline, t, mode);

    this.matrix.copy(matrix);
    this.objectSphere = transformedSphere(matrix, MODEL_BOUNDS[this.stores.view.getState().model]);

    this.transformed.matrix.copy(matrix);
    this.transformed.matrixWorldNeedsUpdate = true;
    this.localAxes.update(matrix);
    this.vertexOverlay.update(matrix);

    const pivot = pivotAt(pipeline, t, mode);
    this.pivotMarker.position.set(...pivot.world);

    const model = this.stores.view.getState().model;
    const [centre] = transformPoints(matrix, [MODEL_CENTRES[model]]);
    const target = centre ?? pivot.world;
    const length = Math.hypot(...target.map((v, i) => v - (pivot.world[i] ?? 0)));
    updateTether(this.tether, pivot.world, target, pivot.kind !== 'translate' && pivot.kind !== null && length > 1e-6);
    this.sweepRing.update(rotationGuide(pipeline, t, mode, MODEL_CENTRES[model]), mode);
  }

  private swapModel(): void {
    const { model, display } = this.stores.view.getState();
    this.transformed.remove(this.model);
    disposeObject(this.model);
    this.model = createModel(model, display);
    this.transformed.add(this.model);
  }

  private rebuildGhost(): void {
    if (this.ghost) {
      this.scene.remove(this.ghost);
      disposeObject(this.ghost);
      this.ghost = null;
    }
    const { ghost, model } = this.stores.view.getState();
    if (!ghost) return;

    const shape = createModel(model, 'wireframe');
    setOpacity(shape, GHOST_OPACITY);
    shape.matrixAutoUpdate = false;
    shape.matrix.copy(composePipeline(ghost));
    shape.matrixWorldNeedsUpdate = true;
    this.ghost = shape;
    this.scene.add(shape);
  }

  private rebuildVertexOverlay(): void {
    this.vertexOverlay.dispose();
    const { model, labels, selectedVertex } = this.stores.view.getState();
    this.vertexOverlay = createVertexOverlay(model, labels, selectedVertex);
    this.scene.add(this.vertexOverlay.group);
  }

  private applyCamera(view: CameraView): void {
    if (view === 'frame') {
      this.frameObject();
      return;
    }
    if (view === 'reset') {
      this.flyTo(this.controls.position0, this.controls.target0);
      return;
    }
    const target = this.controls.target;
    const distance = this.camera.position.distanceTo(target);
    const direction =
      view === 'front'
        ? new Vector3(0, 0, 1)
        : view === 'right'
          ? new Vector3(1, 0, 0)
          : new Vector3(0, 1, 0.0001).normalize();
    this.flyTo(target.clone().addScaledVector(direction, distance), target);
  }

  private frameObject(): void {
    const sphere = this.objectSphere;
    if (!sphere) {
      this.applyCamera('reset');
      return;
    }
    const centre = new Vector3(...sphere.centre);
    const direction = this.scratch.subVectors(this.camera.position, this.controls.target);
    if (direction.lengthSq() < 1e-12) direction.copy(FALLBACK_DIRECTION);
    else direction.normalize();
    const distance = frameDistance(sphere.radius, this.camera.fov, this.camera.aspect);
    this.flyTo(centre.clone().addScaledVector(direction, distance), centre);
  }

  private flyTo(position: Vector3, target: Vector3): void {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.tween.begin(this.camera.position, this.controls.target, position, target, performance.now(), reduceMotion ? 0 : FLY_MS);
  }

  private readonly onControlsStart = (): void => {
    this.tween.cancel();
  };

  private updateClipPlanes(): void {
    const { position } = this.camera;
    const { target } = this.controls;
    const { near, far } = clipPlanes({
      camera: [position.x, position.y, position.z],
      target: [target.x, target.y, target.z],
      object: this.objectSphere,
      world: WORLD_SPHERE,
    });
    if (near !== this.camera.near || far !== this.camera.far) {
      this.camera.near = near;
      this.camera.far = far;
      this.camera.updateProjectionMatrix();
    }
  }

  private updateOffscreenArrow(): void {
    const sphere = this.objectSphere;
    if (!sphere) {
      this.arrow.update(null, 0);
      return;
    }

    this.camera.updateMatrixWorld();
    this.viewProjection.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.viewProjection);
    this.visibleSphere.center.set(...sphere.centre);
    this.visibleSphere.radius = Math.max(sphere.radius, MIN_VISIBLE_RADIUS);

    if (this.frustum.intersectsSphere(this.visibleSphere)) {
      this.arrow.update(null, 0);
      return;
    }

    const inView = this.scratch.copy(this.visibleSphere.center).applyMatrix4(this.camera.matrixWorldInverse);
    const { clientWidth, clientHeight } = this.container;
    this.arrow.update(
      edgeArrow(inView.x, inView.y, clientWidth, clientHeight),
      this.visibleSphere.center.distanceTo(this.controls.target),
    );
  }

  private resize(): void {
    const { clientWidth: width, clientHeight: height } = this.container;
    if (width === 0 || height === 0) return;
    this.renderer.setSize(width, height);
    this.labelRenderer.setSize(width, height);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  private frame(): void {
    this.tween.step(performance.now(), this.camera.position, this.controls.target);
    this.controls.update();
    this.updateClipPlanes();
    this.updateOffscreenArrow();
    this.renderer.render(this.scene, this.camera);
    this.labelRenderer.render(this.scene, this.camera);
  }

  private updateFrameEmphasis(): void {
    const world = this.stores.playback.getState().mode === 'world';
    setOpacity(this.worldAxes, world ? 1 : 0.35);
    setOpacity(this.localAxes.group, world ? 0.45 : 1);
  }

  private readonly onPointerDown = (event: PointerEvent): void => {
    this.pressAt = { x: event.clientX, y: event.clientY };
  };

  private readonly onPointerUp = (event: PointerEvent): void => {
    const press = this.pressAt;
    this.pressAt = null;
    if (!press || Math.hypot(event.clientX - press.x, event.clientY - press.y) > CLICK_SLOP) return;
    this.stores.view.getState().selectVertex(this.pickVertex(event.clientX, event.clientY));
  };

  private pickVertex(clientX: number, clientY: number): number | null {
    const box = this.renderer.domElement.getBoundingClientRect();
    const { model } = this.stores.view.getState();
    const points = transformPoints(this.matrix, MODEL_VERTICES[model]);
    let best: number | null = null;
    let bestDistance = PICK_RADIUS;
    for (const [index, point] of points.entries()) {
      const screen = new Vector3(...point).project(this.camera);
      if (screen.z > 1) continue;
      const x = box.left + ((screen.x + 1) / 2) * box.width;
      const y = box.top + ((1 - screen.y) / 2) * box.height;
      const distance = Math.hypot(x - clientX, y - clientY);
      if (distance < bestDistance) {
        best = index;
        bestDistance = distance;
      }
    }
    return best;
  }

  dispose(): void {
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.onPointerDown);
    canvas.removeEventListener('pointerup', this.onPointerUp);
    this.renderer.setAnimationLoop(null);
    this.unsubscribe();
    this.resizeObserver.disconnect();
    this.controls.removeEventListener('start', this.onControlsStart);
    this.controls.dispose();
    this.arrow.dispose();
    disposeObject(this.scene);
    this.renderer.dispose();
    this.renderer.domElement.remove();
    this.labelRenderer.domElement.remove();

  }
}