/* Cascaded shadow maps: four pictures of the town seen from the sun, small and sharp near the child, large and rough
   far away. They lie next to each other in one square. The near ones are drawn again for every picture, the far ones
   now and then. */
import {
  DepthTexture,
  LessEqualCompare,
  LinearFilter,
  Matrix4,
  NearestFilter,
  OrthographicCamera,
  type PerspectiveCamera,
  type Scene,
  UnsignedIntType,
  Vector3,
  type WebGLRenderer,
  WebGLRenderTarget,
} from 'three-now';
import { U } from './gl';

/** half the width of every shadow picture in metres */
export const REACH = [16, 60, 230, 1500] as const;
export const SHADOW_LAYER = 2;

export class Shadows {
  readonly target: WebGLRenderTarget;
  private readonly cams = REACH.map(r => new OrthographicCamera(-r, r, r, -r, 1, r < 100 ? 900 : r < 500 ? 1400 : 5000));
  private readonly last = REACH.map(() => new Vector3(1e9, 0, 0));
  private readonly sun = new Vector3();
  private n = 0;
  constructor(private readonly size: number) {
    const depth = new DepthTexture(size * 2, size * 2, UnsignedIntType);
    depth.compareFunction = LessEqualCompare;
    depth.minFilter = depth.magFilter = LinearFilter;
    this.target = new WebGLRenderTarget(size * 2, size * 2, { depthTexture: depth, minFilter: NearestFilter, magFilter: NearestFilter });
    U.uShadow.value = depth;
    // light may not touch the thing itself: the larger the dots, the further away it is asked
    U.uCascN.value.set((REACH[0] / size) * 3, (REACH[1] / size) * 3, (REACH[2] / size) * 3, (REACH[3] / size) * 3.4);
  }

  /** @param swap hands every drawing its shadow material, and back */
  draw(
    r: WebGLRenderer,
    scene: Scene,
    eye: PerspectiveCamera,
    focus: Vector3,
    sun: Vector3,
    swap: (on: boolean) => void,
    aim: (cascade: number) => void,
  ): void {
    this.n++;
    const moved = this.sun.distanceToSquared(sun) > 1e-5,
      look = eye.getWorldDirection(new Vector3());
    if (moved) this.sun.copy(sun);
    let open = false;
    REACH.forEach((reach, i) => {
      // the picture lies a little in front of the eye: what is behind is not seen
      const at = i < 3 ? focus.clone().addScaledVector(look.setY(0).normalize(), reach * 0.55) : focus.clone();
      if (i === 3) at.set(Math.round(at.x / 300) * 300, 0, Math.round(at.z / 300) * 300);
      const far = at.distanceTo(this.last[i]!) > reach * (i < 3 ? 0.04 : 0.01),
        due = i === 0 || (i === 1 && (far || this.n % 2 === 0)) || (i === 2 && (far || this.n % 5 === 0)) || (i === 3 && (far || moved));
      if (!due) return;
      this.last[i]!.copy(at);
      const cam = this.cams[i]!,
        back = cam.far * 0.55;
      cam.position.copy(at).addScaledVector(sun, back);
      cam.up.set(0, Math.abs(sun.y) > 0.98 ? 0 : 1, Math.abs(sun.y) > 0.98 ? 1 : 0);
      cam.lookAt(at);
      cam.updateMatrixWorld();
      // move in whole dots, or the edges of shadows would swim
      const right = new Vector3().setFromMatrixColumn(cam.matrixWorld, 0),
        up = new Vector3().setFromMatrixColumn(cam.matrixWorld, 1),
        dot = (reach * 2) / this.size,
        x = cam.position.dot(right),
        y = cam.position.dot(up);
      cam.position.addScaledVector(right, Math.round(x / dot) * dot - x).addScaledVector(up, Math.round(y / dot) * dot - y);
      cam.updateMatrixWorld();
      cam.updateProjectionMatrix();
      cam.layers.set(SHADOW_LAYER);
      const cx = (i & 1) * 0.5,
        cy = (i >> 1) * 0.5;
      U.uCasc.value[i]!.copy(new Matrix4().set(0.25, 0, 0, cx + 0.25, 0, 0.25, 0, cy + 0.25, 0, 0, 0.5, 0.5, 0, 0, 0, 1))
        .multiply(cam.projectionMatrix)
        .multiply(cam.matrixWorldInverse);
      if (!open) {
        swap(true);
        open = true;
      }
      aim(i);
      const s = this.size;
      this.target.viewport.set((i & 1) * s, (i >> 1) * s, s, s);
      this.target.scissor.copy(this.target.viewport);
      this.target.scissorTest = true;
      r.setRenderTarget(this.target);
      r.clear(true, true, false);
      r.render(scene, cam);
    });
    if (!open) return;
    swap(false);
    aim(-1);
  }
  dispose(): void {
    this.target.depthTexture?.dispose();
    this.target.dispose();
  }
}
