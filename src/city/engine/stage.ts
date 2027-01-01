/* Holds everything that is drawn, and hands out the right material: the full one for the picture, the short one for
   shadows. */
import { type BufferGeometry, type InstancedBufferGeometry, type Material, type Mesh, Scene, type Vector3 } from 'three-now';
import type { View } from './herd';
import { SHADOW_LAYER } from './shadows';

export const MIRROR_LAYER = 1;
/** Near things are drawn first: a dot that is already covered costs nothing, so the order decides how often every dot is
    worked out. `near` is a step, and inside one step things with the same drawing rule stay together. */
export const drawAt = (m: { userData: { near?: number } }, step: number): void => void (m.userData.near = step);
export const stepOf = (metres: number): number => (metres < 20 ? 1 : metres < 70 ? 2 : metres < 200 ? 3 : 4);
/** the land lies under everything */
export const LAST = 9;
interface Drawn {
  renderOrder: number;
  id: number;
  material: { id: number };
  object: { userData: { near?: number } };
}
export const order = (a: Drawn, b: Drawn): number =>
  a.renderOrder - b.renderOrder ||
  (a.object.userData.near ?? 2) - (b.object.userData.near ?? 2) ||
  a.material.id - b.material.id ||
  a.id - b.id;
interface Item {
  mesh: Mesh<BufferGeometry | InstancedBufferGeometry, Material | Material[]>;
  main: Material | Material[];
  shade: Material | null;
}
export class Stage {
  /** solid things */
  readonly scene = new Scene();
  /** water, glass, sparks */
  readonly clear = new Scene();
  private readonly items: Item[] = [];
  /** asked once for every picture: things that move choose what can be seen */
  readonly picks: ((eye: Vector3, view: View) => void)[] = [];
  /** asked before every shadow picture, so things can hand over only what is near; -1 = shadows are done */
  readonly aims: ((cascade: number) => void)[] = [];
  constructor() {
    for (const s of [this.scene, this.clear]) s.matrixWorldAutoUpdate = false;
  }
  add(mesh: Mesh<BufferGeometry | InstancedBufferGeometry, Material | Material[]>, shade: Material | null, mirror = false): void {
    mesh.updateMatrixWorld();
    mesh.matrixAutoUpdate = false;
    if (mirror) mesh.layers.enable(MIRROR_LAYER);
    if (shade) mesh.layers.enable(SHADOW_LAYER);
    this.items.push({ mesh, main: mesh.material, shade });
    this.scene.add(mesh);
  }
  readonly aim = (cascade: number): void => {
    for (const a of this.aims) a(cascade);
  };
  readonly swap = (on: boolean): void => {
    for (const i of this.items) if (i.shade) i.mesh.material = on ? i.shade : i.main;
  };
  /** hidden from the picture, but its shadow and its mirror image stay */
  static show(m: Mesh, on: boolean): void {
    if (on) m.layers.enable(0);
    else m.layers.disable(0);
  }
}
