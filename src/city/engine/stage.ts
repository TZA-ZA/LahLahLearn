/* Holds everything that is drawn, and hands out the right material: the full one for the picture, the short one for
   shadows. */
import { type BufferGeometry, type InstancedBufferGeometry, type Material, type Mesh, Scene } from 'three-now';
import { SHADOW_LAYER } from './shadows';

export const MIRROR_LAYER = 1;
interface Item {
  mesh: Mesh<BufferGeometry | InstancedBufferGeometry, Material>;
  main: Material;
  shade: Material | null;
}
export class Stage {
  /** solid things */
  readonly scene = new Scene();
  /** water, glass, sparks */
  readonly clear = new Scene();
  private readonly items: Item[] = [];
  constructor() {
    for (const s of [this.scene, this.clear]) s.matrixWorldAutoUpdate = false;
  }
  add(mesh: Mesh<BufferGeometry | InstancedBufferGeometry, Material>, shade: Material | null, mirror = false): void {
    mesh.updateMatrixWorld();
    mesh.matrixAutoUpdate = false;
    if (mirror) mesh.layers.enable(MIRROR_LAYER);
    if (shade) mesh.layers.enable(SHADOW_LAYER);
    this.items.push({ mesh, main: mesh.material, shade });
    this.scene.add(mesh);
  }
  readonly swap = (on: boolean): void => {
    for (const i of this.items) if (i.shade) i.mesh.material = on ? i.shade : i.main;
  };
  /** hidden from the picture, but its shadow and its mirror image stay */
  static show(m: Mesh, on: boolean): void {
    if (on) m.layers.enable(0);
    else m.layers.disable(0);
  }
}
