/* What shines in car paint and window glass is the real street around the child: a small picture of all six sides that
   is drawn again and again, one side for every picture (dynamic reflections). */
import {
  HalfFloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  PerspectiveCamera,
  Vector3,
  WebGLCubeRenderTarget,
  type Scene,
} from 'three-now';
import type { Frame } from './frame';
import { U } from './gl';
import { MIRROR_LAYER } from './stage';

const LOOK: readonly (readonly [Vector3, Vector3])[] = [
  [new Vector3(1, 0, 0), new Vector3(0, 1, 0)],
  [new Vector3(-1, 0, 0), new Vector3(0, 1, 0)],
  [new Vector3(0, 1, 0), new Vector3(0, 0, -1)],
  [new Vector3(0, -1, 0), new Vector3(0, 0, 1)],
  [new Vector3(0, 0, 1), new Vector3(0, 1, 0)],
  [new Vector3(0, 0, -1), new Vector3(0, 1, 0)],
];
export class Probe {
  private readonly two: [WebGLCubeRenderTarget, WebGLCubeRenderTarget];
  private readonly cam = new PerspectiveCamera(-90, 1, 0.4, 2600);
  private readonly at = new Vector3();
  private side = 0;
  private full = 0;
  constructor(size = 128) {
    const mk = () =>
      new WebGLCubeRenderTarget(size, {
        type: HalfFloatType,
        generateMipmaps: true,
        minFilter: LinearMipmapLinearFilter,
        magFilter: LinearFilter,
      });
    this.two = [mk(), mk()];
    this.cam.layers.set(MIRROR_LAYER);
  }
  draw(f: Frame, scene: Scene, eye: Vector3): void {
    if (this.side === 0) this.at.copy(eye);
    const [dir, up] = LOOK[this.side]!,
      c = this.cam;
    c.position.copy(this.at);
    c.up.copy(up);
    c.lookAt(this.at.clone().add(dir));
    c.updateMatrixWorld();
    c.updateProjectionMatrix();
    f.drawSide(scene, c, this.two[0], this.side);
    if (++this.side < 6) return;
    this.side = 0;
    this.two.reverse();
    U.uProbe.value = this.two[1].texture;
    this.full++;
    U.uProbeOn.value = 1;
  }
}
