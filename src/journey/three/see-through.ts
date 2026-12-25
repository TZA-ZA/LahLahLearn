/* Nothing may hide the child's friend. Whatever stands between the camera and the friend turns to a fine mesh around it, and
   leaves right in front of the camera fade out. Done on the graphics card, so it costs nothing per tree. */
import { T, camera, renderer, scene } from './core.js';

interface Patched {
  onBeforeCompile: (shader: Shader, r: unknown) => void;
  customProgramCacheKey: () => string;
}
interface Shader {
  uniforms: Record<string, { value: unknown }>;
  fragmentShader: string;
}
interface Node3 {
  traverse(f: (o: { material?: Patched | Patched[] }) => void): void;
}

/** where the friend is on the screen (in pixels), how far away, and how large the clear window is */
interface Vec4 {
  z: number;
  set(x: number, y: number, z: number, w: number): void;
}
interface Vec2 {
  x: number;
  y: number;
  set(x: number, y: number): void;
}
const SPOT: { value: Vec4 | null } = { value: null },
  RANGE: { value: Vec2 | null } = { value: null };

const CODE = /* glsl */ `
  if (uSpot.z > 0.) {
    float seeZ = uRange.x * uRange.y / (uRange.y - gl_FragCoord.z * (uRange.y - uRange.x));
    float seeKeep = smoothstep(1.4, 3.4, seeZ);
    if (seeZ < uSpot.z) seeKeep = min(seeKeep, smoothstep(.45, 1., distance(gl_FragCoord.xy, uSpot.xy) / uSpot.w));
    if (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) >= seeKeep) discard;
  }`;

const done = new WeakSet<object>();
function patch(m: Patched): void {
  if (done.has(m)) return;
  done.add(m);
  const before = m.onBeforeCompile,
    key = m.customProgramCacheKey.call(m);
  m.onBeforeCompile = function (this: Patched, sh, r) {
    before.call(this, sh, r);
    sh.uniforms.uSpot = SPOT;
    sh.uniforms.uRange = RANGE;
    sh.fragmentShader = 'uniform vec4 uSpot;\nuniform vec2 uRange;\n' + sh.fragmentShader.replace('void main() {', 'void main() {' + CODE);
  };
  m.customProgramCacheKey = () => key + '|see';
}

/** Everything that `build` adds to the world can be looked through. */
export function seeThrough(build: () => void): void {
  SPOT.value ??= new T.Vector4(0, 0, -1, 1) as Vec4;
  RANGE.value ??= new T.Vector2(0.1, 500) as Vec2;
  const n = scene.children.length;
  build();
  (scene.children.slice(n) as Node3[]).forEach(o =>
    o.traverse(({ material: m }) => {
      if (m) (Array.isArray(m) ? m : [m]).forEach(patch);
    }),
  );
}

/** Once per picture: `on` is false while a film or a ride moves the camera. */
export function lookAtFriend(x: number, y: number, z: number, on: boolean): void {
  const s = SPOT.value,
    r = RANGE.value;
  if (!s || !r || !renderer) return;
  if (!on) {
    s.z = -1;
    return;
  }
  const size = (renderer as { getDrawingBufferSize(v: Vec2): Vec2 }).getDrawingBufferSize(new T.Vector2() as Vec2),
    at = new T.Vector3(x, y + 1.1, z),
    far = camera.position.distanceTo(at) as number;
  r.set(camera.near, camera.far);
  at.project(camera);
  s.set(
    (at.x * 0.5 + 0.5) * size.x,
    (at.y * 0.5 + 0.5) * size.y,
    Math.max(0.1, far - 1.3),
    (size.y * 3.1) / (2 * Math.tan((camera.fov * Math.PI) / 360) * Math.max(2, far)),
  );
}
