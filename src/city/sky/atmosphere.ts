/* The colour of the sky, worked out from the air itself (atmospheric scattering). Sunlight meets air, haze and ozone on
   its way; blue is scattered most, so the day sky is blue and the evening sky is red. The result is a small table that
   the shaders read, the light of the sun, and the light that comes from the whole sky. */
import { clamp } from '../engine/maths';

type Vec3 = [number, number, number];
const EARTH = 6360,
  TOP = 6460,
  AIR: Vec3 = [5.802e-3, 13.558e-3, 33.1e-3],
  HAZE = 3.996e-3,
  HAZE_OUT = 4.44e-3,
  OZONE: Vec3 = [0.65e-3, 1.881e-3, 0.085e-3];
/** how strong the sun is before it meets the air */
export const SUN = 20;
/** a camera sees the sky a little brighter than the sum above, which leaves out some light that is scattered often */
const GAIN = 2.1;

const airAt = (h: number): number => Math.exp(-h / 8),
  hazeAt = (h: number): number => Math.exp(-h / 1.2),
  ozoneAt = (h: number): number => Math.max(0, 1 - Math.abs(h - 25) / 15);

/** how far it is to the top of the air */
const toTop = (r: number, mu: number): number => -r * mu + Math.sqrt(Math.max(0, r * r * (mu * mu - 1) + TOP * TOP));
const hitsGround = (r: number, mu: number): number => {
  const d = r * r * (mu * mu - 1) + EARTH * EARTH;
  return mu < 0 && d >= 0 ? -r * mu - Math.sqrt(d) : -1;
};

const TW = 96,
  TH = 32;
let through: Float32Array | null = null;
/** what is left of the light after the way to the top of the air */
function throughTable(): Float32Array {
  if (through) return through;
  const out = new Float32Array(TW * TH * 3);
  for (let y = 0; y < TH; y++) {
    const h = (TOP - EARTH) * (y / (TH - 1)) ** 2,
      r = EARTH + 0.002 + h;
    for (let x = 0; x < TW; x++) {
      const mu = (x / (TW - 1)) * 1.3 - 0.3,
        n = 40,
        d = toTop(r, mu) / n;
      let a = 0,
        m = 0,
        o = 0;
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) * d,
          hh = Math.max(0, Math.sqrt(r * r + t * t + 2 * r * mu * t) - EARTH);
        a += airAt(hh) * d;
        m += hazeAt(hh) * d;
        o += ozoneAt(hh) * d;
      }
      const k = (y * TW + x) * 3,
        dark = hitsGround(r, mu) > 0 ? 0 : 1;
      for (let c = 0; c < 3; c++) out[k + c] = dark * Math.exp(-(AIR[c]! * a + HAZE_OUT * m + OZONE[c]! * o));
    }
  }
  return (through = out);
}
export function transmittance(h: number, mu: number, out: Vec3 = [0, 0, 0]): Vec3 {
  const t = throughTable(),
    x = clamp((mu + 0.3) / 1.3) * (TW - 1),
    y = Math.sqrt(clamp(h / (TOP - EARTH))) * (TH - 1),
    xi = Math.min(TW - 2, Math.floor(x)),
    yi = Math.min(TH - 2, Math.floor(y)),
    fx = x - xi,
    fy = y - yi,
    k = (yi * TW + xi) * 3;
  for (let c = 0; c < 3; c++)
    out[c] =
      (t[k + c]! * (1 - fx) + t[k + 3 + c]! * fx) * (1 - fy) + (t[k + TW * 3 + c]! * (1 - fx) + t[k + TW * 3 + 3 + c]! * fx) * fy;
  return out;
}

export const SKY_W = 64,
  SKY_H = 96;
/** height above the horizon ↔ row of the table: more rows near the horizon, where the colour changes fast */
export const rowOf = (elevation: number): number => 0.5 + 0.5 * Math.sign(elevation) * Math.sqrt(Math.abs(elevation) / (Math.PI / 2));
const elevationOf = (v: number): number => {
  const q = v * 2 - 1;
  return Math.sign(q) * q * q * (Math.PI / 2);
};

export class Atmosphere {
  /** the table: across = angle away from the sun (0 to half a turn), up = height above the horizon */
  readonly sky = new Float32Array(SKY_W * SKY_H * 4);
  /** light of the sun on the ground */
  readonly sun: Vec3 = [1, 1, 1];
  /** light of the sky from every side, as nine colours (spherical harmonics) */
  readonly around = new Float32Array(27);
  private el = 9;
  private row = SKY_H;
  private want = 9;

  /** Works out the whole table at once. */
  all(sunElevation: number, haze: number): void {
    this.el = this.want = sunElevation;
    for (let y = 0; y < SKY_H; y++) this.line(y, haze);
    this.finish(haze);
    this.row = SKY_H;
  }
  /** Does a few rows of the table; true when a new table is ready. The sun moves slowly, so nobody sees the wait. */
  some(sunElevation: number, haze: number, rows = 5): boolean {
    if (this.row >= SKY_H) {
      if (Math.abs(sunElevation - this.want) < 0.004) return false;
      this.el = this.want = sunElevation;
      this.row = 0;
    }
    for (let i = 0; i < rows && this.row < SKY_H; i++) this.line(this.row++, haze);
    if (this.row < SKY_H) return false;
    this.finish(haze);
    return true;
  }

  private line(y: number, haze: number): void {
    const el = elevationOf((y + 0.5) / SKY_H),
      sinV = Math.sin(el),
      cosV = Math.cos(el),
      sinS = Math.sin(this.el),
      cosS = Math.cos(this.el),
      r = EARTH + 0.05,
      ground = hitsGround(r, sinV),
      far = ground > 0 ? ground : toTop(r, sinV),
      n = 22,
      t: Vec3 = [0, 0, 0];
    for (let x = 0; x < SKY_W; x++) {
      const az = ((x + 0.5) / SKY_W) * Math.PI,
        nu = sinV * sinS + cosV * cosS * Math.cos(az),
        pAir = (3 / (16 * Math.PI)) * (1 + nu * nu),
        g = 0.8,
        pHaze = ((3 / (8 * Math.PI)) * ((1 - g * g) * (1 + nu * nu))) / ((2 + g * g) * (1 + g * g - 2 * g * nu) ** 1.5),
        sum: Vec3 = [0, 0, 0],
        left: Vec3 = [1, 1, 1];
      let was = 0;
      for (let i = 0; i < n; i++) {
        // short steps near the eye, long ones far away
        const at = far * ((i + 1) / n) ** 2.2,
          d = at - was,
          mid = (at + was) / 2;
        was = at;
        const rr = Math.sqrt(r * r + mid * mid + 2 * r * sinV * mid),
          h = Math.max(0, rr - EARTH),
          mu = (r * sinS + mid * nu) / rr,
          a = airAt(h),
          m = hazeAt(h) * haze,
          o = ozoneAt(h);
        transmittance(h, mu, t);
        // light that was scattered more than once, close enough for a sky (after Hillaire 2020)
        const more = 0.09 * (0.25 + 0.75 * clamp(sinS * 1.4 + 0.18)) * clamp((this.el + 0.12) / 0.2) ** 1.5;
        for (let c = 0; c < 3; c++) {
          const out = AIR[c]! * a + HAZE_OUT * m + OZONE[c]! * o,
            step = Math.exp(-out * d),
            inn = AIR[c]! * a * (pAir * t[c]! + more * 0.42) + HAZE * m * (pHaze * t[c]! + more * 0.3);
          sum[c]! += left[c]! * inn * (out > 1e-7 ? (1 - step) / out : d);
          left[c]! *= step;
        }
      }
      if (ground > 0) {
        // the ground far away sends a little light back
        transmittance(0, sinS, t);
        for (let c = 0; c < 3; c++) sum[c]! += left[c]! * 0.05 * t[c]! * Math.max(0, sinS);
      }
      const k = (y * SKY_W + x) * 4;
      for (let c = 0; c < 3; c++) this.sky[k + c] = sum[c]! * SUN * GAIN;
      this.sky[k + 3] = 1;
    }
  }

  private finish(haze: number): void {
    const s = Math.sin(this.el);
    transmittance(0.02, s, this.sun);
    const edge = clamp((this.el + 0.03) / 0.05);
    for (let c = 0; c < 3; c++) this.sun[c]! *= SUN * edge * (c ? 1 : 1) * Math.exp(-0.02 * (haze - 1));
    // the light from all sides, with the sun at angle 0 (x axis)
    const sh = this.around.fill(0),
      add = (x: number, y: number, z: number, rgb: Vec3, w: number) => {
        const b = [
          0.282095,
          0.488603 * y,
          0.488603 * z,
          0.488603 * x,
          1.092548 * x * y,
          1.092548 * y * z,
          0.315392 * (3 * z * z - 1),
          1.092548 * x * z,
          0.546274 * (x * x - y * y),
        ];
        for (let i = 0; i < 9; i++) for (let c = 0; c < 3; c++) sh[i * 3 + c]! += b[i]! * rgb[c]! * w;
      },
      N = 16,
      A = 24,
      down: Vec3 = [0, 0, 0];
    for (let j = 0; j < N; j++) {
      const y = (j + 0.5) / N,
        c0 = Math.sqrt(1 - y * y),
        w = (Math.PI * 2) / (N * A);
      for (let i = 0; i < A; i++) {
        const a = ((i + 0.5) / A) * Math.PI * 2,
          rgb = this.look(Math.asin(y), a);
        add(c0 * Math.cos(a), y, c0 * Math.sin(a), rgb, w);
        for (let c = 0; c < 3; c++) down[c]! += rgb[c]! * y * w;
      }
    }
    // light that the ground throws back up
    const back = down.map((d, c) => (0.2 * (d + this.sun[c]! * Math.max(0, s))) / Math.PI) as Vec3;
    for (let j = 0; j < N; j++) {
      const y = -(j + 0.5) / N,
        c0 = Math.sqrt(1 - y * y);
      for (let i = 0; i < A; i++) {
        const a = ((i + 0.5) / A) * Math.PI * 2;
        add(c0 * Math.cos(a), y, c0 * Math.sin(a), back, (Math.PI * 2) / (N * A));
      }
    }
  }

  /** the colour in one direction */
  look(elevation: number, away: number): Vec3 {
    let a = Math.abs(away) % (Math.PI * 2);
    if (a > Math.PI) a = Math.PI * 2 - a;
    const x = Math.min(SKY_W - 1, Math.floor((a / Math.PI) * SKY_W)),
      y = Math.min(SKY_H - 1, Math.floor(rowOf(elevation) * SKY_H)),
      k = (y * SKY_W + x) * 4;
    return [this.sky[k]!, this.sky[k + 1]!, this.sky[k + 2]!];
  }
}

/** Height of the sun and its direction (from north, clockwise) for an hour of the day, near the equator in Malaysia. */
export function sunAt(hour: number): { elevation: number; azimuth: number } {
  const lat = (3.07 * Math.PI) / 180,
    // a sun a little to the south keeps the shadows long enough to look good
    dec = -0.4,
    H = ((hour - 13.1) / 24) * Math.PI * 2,
    s = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H),
    elevation = Math.asin(s),
    azimuth = Math.atan2(-Math.cos(dec) * Math.sin(H), Math.sin(dec) * Math.cos(lat) - Math.cos(dec) * Math.sin(lat) * Math.cos(H));
  return { elevation, azimuth };
}
