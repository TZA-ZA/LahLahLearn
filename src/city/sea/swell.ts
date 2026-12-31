/* The long swell that comes in from far away. These are Gerstner waves: every drop of water moves in a circle, so tops
   get narrow and valleys wide. The same numbers go to the graphics chip and to the boats that float on them. */
import { TAU } from '../engine/maths';

export interface Swell {
  /** where it goes */
  x: number;
  z: number;
  /** from top to top, in metres */
  long: number;
  high: number;
  /** how much the drops move forward, 0 to 1 */
  steep: number;
}
const to = (a: number, long: number, high: number, steep: number): Swell => ({ x: Math.cos(a), z: Math.sin(a), long, high, steep });
export const SWELL: readonly Swell[] = [to(-1.42, 96, 0.3, 0.8), to(-1.86, 61, 0.17, 0.75), to(-1.05, 37, 0.09, 0.7)];

const f = (n: number) => n.toFixed(5);
/** `swell` answers how a drop moved, `swellLean` how the surface leans there */
export const SWELL_GLSL = /* glsl */ `
vec3 swell(vec2 p){vec3 o=vec3(0.);${SWELL.map(s => {
  const k = TAU / s.long;
  return `{float a=dot(p,vec2(${f(s.x)},${f(s.z)}))*${f(k)}-uTime*${f(Math.sqrt(9.81 * k))};o+=vec3(${f(s.x * s.high * s.steep)}*cos(a),${f(s.high)}*sin(a),${f(s.z * s.high * s.steep)}*cos(a));}`;
}).join('')}return o;}
vec2 swellLean(vec2 p){vec2 o=vec2(0.);${SWELL.map(s => {
  const k = TAU / s.long;
  return `{float a=dot(p,vec2(${f(s.x)},${f(s.z)}))*${f(k)}-uTime*${f(Math.sqrt(9.81 * k))};o+=vec2(${f(s.x)},${f(s.z)})*${f(s.high * k)}*cos(a);}`;
}).join('')}return o;}`;

const drop = (x: number, z: number, t: number): [number, number, number] => {
  let dx = 0,
    y = 0,
    dz = 0;
  for (const s of SWELL) {
    const k = TAU / s.long,
      a = (x * s.x + z * s.z) * k - t * Math.sqrt(9.81 * k),
      c = Math.cos(a) * s.high * s.steep;
    dx += s.x * c;
    dz += s.z * c;
    y += Math.sin(a) * s.high;
  }
  return [dx, y, dz];
};
/** Height of the swell above a place. The drop that is there now came from a little beside it, so look for it first. */
export function swellAt(x: number, z: number, t: number): number {
  let px = x,
    pz = z,
    d = drop(px, pz, t);
  for (let i = 0; i < 3; i++) {
    px = x - d[0];
    pz = z - d[2];
    d = drop(px, pz, t);
  }
  return d[1];
}
