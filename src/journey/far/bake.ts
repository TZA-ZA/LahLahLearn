/* Joins the still parts of a group into one mesh per material, so a house of fifty pieces costs a handful of draw calls. */
import type { BufferGeometry, Group, Material, Mesh, Object3D } from 'three';
import { T } from '../three/core.js';

interface Pile {
  m: Material;
  cast: boolean;
  recv: boolean;
  order: number;
  pos: number[];
  nor: number[];
  uv: number[];
}

/** Things that move (or that code still needs one by one) are marked with `live`. */
export const live = <O extends Object3D>(o: O): O => {
  o.userData.live = true;
  return o;
};

export function bake(g: Group): Group {
  g.updateMatrixWorld(true);
  const home = new T.Matrix4().copy(g.matrixWorld).invert(),
    piles = new Map<string, Pile>(),
    gone: Mesh[] = [];
  const walk = (o: Object3D): void => {
    if (o.userData.live) return;
    const mesh = o as Mesh;
    if (mesh.isMesh && !Array.isArray(mesh.material) && !(mesh as unknown as { isInstancedMesh?: boolean }).isInstancedMesh) {
      const m = mesh.material,
        // materials made with the same settings count as the same one
        key = [look(m), mesh.castShadow, mesh.receiveShadow, mesh.renderOrder].join('|');
      let p = piles.get(key);
      if (!p)
        piles.set(key, (p = { m, cast: mesh.castShadow, recv: mesh.receiveShadow, order: mesh.renderOrder, pos: [], nor: [], uv: [] }));
      const geo: BufferGeometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      geo.applyMatrix4(new T.Matrix4().multiplyMatrices(home, mesh.matrixWorld));
      const n = geo.attributes.position!.count,
        flip = mesh.matrixWorld.determinant() < 0;
      const take = (name: string, size: number, to: number[]) => {
        const a = geo.attributes[name];
        for (let i = 0; i < n; i += 3)
          for (const k of flip ? [0, 2, 1] : [0, 1, 2])
            for (let c = 0; c < size; c++) to.push(a ? (a.array[(i + k) * size + c] as number) : 0);
      };
      take('position', 3, p.pos);
      take('normal', 3, p.nor);
      take('uv', 2, p.uv);
      geo.dispose();
      gone.push(mesh);
    }
    o.children.forEach(walk);
  };
  g.children.forEach(walk);
  gone.forEach(m => m.parent?.remove(m));
  // empty groups go too
  const tidy = (o: Object3D): void => {
    o.children.slice().forEach(tidy);
    if (o !== g && !o.children.length && o.type === 'Group') o.parent?.remove(o);
  };
  tidy(g);
  for (const p of piles.values()) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(p.pos, 3));
    geo.setAttribute('normal', new T.Float32BufferAttribute(p.nor, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(p.uv, 2));
    const m = new T.Mesh(geo, p.m);
    m.castShadow = p.cast;
    m.receiveShadow = p.recv;
    m.renderOrder = p.order;
    g.add(m);
  }
  return g;
}

function look(m: Material): string {
  const s = m as unknown as {
    color?: { getHex(): number };
    emissive?: { getHex(): number };
    emissiveIntensity?: number;
    roughness?: number;
    metalness?: number;
    map?: { uuid: string } | null;
    flatShading?: boolean;
  };
  return [
    m.type,
    s.color?.getHex(),
    s.emissive?.getHex(),
    s.emissiveIntensity,
    s.roughness,
    s.metalness,
    s.map?.uuid,
    s.flatShading,
    m.side,
    m.transparent,
    m.opacity,
    m.blending,
  ].join(',');
}
