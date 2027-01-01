/* Pictures of real surfaces (photoscans) and noise, put into stacks that one drawing can read from. */
import {
  ClampToEdgeWrapping,
  Data3DTexture,
  DataArrayTexture,
  DataTexture,
  DataUtils,
  HalfFloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  NoColorSpace,
  RepeatWrapping,
  RGBAFormat,
  SRGBColorSpace,
  UnsignedByteType,
  type WebGLRenderer,
} from 'three-now';
import { U } from './gl';
import { get } from './load';
import { clamp, fbm, lerp, rng, smooth } from './maths';

/** The order of the scans in the stack; the shaders use the same numbers. */
export const SCAN = {
  asphalt: 0,
  paving: 1,
  concrete: 2,
  plaster: 3,
  brick: 4,
  lawn: 5,
  sand: 6,
  cliff: 7,
  jungle: 8,
  clayroof: 9,
  slate: 10,
  panels: 11,
  sheet: 12,
  cobble: 13,
  granite: 14,
  bark: 15,
  mountain: 16,
  terracotta: 17,
} as const;
export type Scan = keyof typeof SCAN;
/** metres of a real wall or street on one picture, how rough it is, how deep its bumps are in metres */
export const SCAN_IS: Record<Scan, readonly [size: number, rough: number, deep: number]> = {
  asphalt: [3, 0.86, 0.006],
  paving: [3, 0.72, 0.018],
  concrete: [4, 0.8, 0.012],
  plaster: [3, 0.85, 0.004],
  brick: [1.9, 0.86, 0.022],
  lawn: [5, 0.95, 0.05],
  sand: [2.6, 0.95, 0.02],
  cliff: [14, 0.88, 0.8],
  jungle: [11, 0.95, 0.5],
  clayroof: [3.6, 0.78, 0.06],
  slate: [4, 0.7, 0.03],
  panels: [6, 0.75, 0.02],
  sheet: [2, 0.5, 0.03],
  cobble: [3.4, 0.72, 0.025],
  granite: [3, 0.5, 0.006],
  bark: [1.6, 0.93, 0.04],
  mountain: [26, 0.9, 1.2],
  terracotta: [2.6, 0.55, 0.012],
};

/** where the pictures live: next to the page, or in public/ while developing */
const place = new URL('../', document.baseURI).href;

/** Several pictures of one size as the layers of one. They come one by one, straight into their layer. */
/** how many times a picture is read where it is seen at a flat angle, like a street that runs away from the eye. Eight
    times looks best on a single picture, but here every picture is added to the last ones, so two are enough. */
export const lean = { most: 2 };
export async function loadStack(
  r: WebGLRenderer,
  files: readonly string[],
  size: number,
  srgb = false,
  step?: () => void,
  /** the smallest copy that may be used, for pictures made of many small ones */
  most?: number,
): Promise<DataArrayTexture> {
  const gl = r.getContext() as WebGL2RenderingContext,
    t = new DataArrayTexture(null, size, size, files.length);
  t.format = RGBAFormat;
  t.type = UnsignedByteType;
  t.colorSpace = srgb ? SRGBColorSpace : NoColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.anisotropy = lean.most;
  t.generateMipmaps = true;
  t.source.dataReady = false;
  t.needsUpdate = true;
  r.initTexture(t);
  const raw = (r.properties.get(t) as { __webglTexture: WebGLTexture }).__webglTexture,
    bind = (): void => {
      r.state.activeTexture(gl.TEXTURE0);
      r.state.bindTexture(gl.TEXTURE_2D_ARRAY, raw);
    };
  await Promise.all(
    files.map(async (file, layer) => {
      const blob = await (await get(file)).blob(),
        how: ImageBitmapOptions = { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
      let pic = await createImageBitmap(blob, how);
      if (pic.width !== size) {
        pic.close();
        pic = await createImageBitmap(blob, { ...how, resizeWidth: size, resizeHeight: size, resizeQuality: 'high' });
      }
      bind();
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, layer, size, size, 1, gl.RGBA, gl.UNSIGNED_BYTE, pic);
      pic.close();
      step?.();
    }),
  );
  bind();
  gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  if (most !== undefined) gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAX_LEVEL, most);
  r.resetState();
  return t;
}

export async function loadScans(r: WebGLRenderer, size: 512 | 1024, step: (part: number) => void): Promise<void> {
  const names = Object.keys(SCAN) as Scan[],
    dir = `${place}city/${size === 1024 ? 'scans' : 'scans-small'}/`;
  let done = 0;
  const one = (): void => step(++done / (names.length * 2));
  [U.uScan.value, U.uShape.value] = await Promise.all([
    loadStack(
      r,
      names.map(n => `${dir}${n}.webp`),
      size,
      true,
      one,
    ),
    loadStack(
      r,
      names.map(n => `${dir}${n}-shape.jpg`),
      size,
      false,
      one,
    ),
  ]);
}

/** Noise that repeats without a seam. Red: big soft shapes, green: finer, blue: round bubbles, alpha: grain. */
export function makeNoise(n = 256): DataTexture {
  const d = new Uint8Array(n * n * 4),
    r = rng(77),
    round = (cells: number, seed: number) => {
      const s = rng(seed),
        px = Array.from({ length: cells * cells }, () => [s(), s()] as const);
      return (x: number, y: number) => {
        const fx = x * cells,
          fy = y * cells,
          ix = Math.floor(fx),
          iy = Math.floor(fy);
        let best = 9;
        for (let j = -1; j < 2; j++)
          for (let i = -1; i < 2; i++) {
            const p = px[((iy + j + cells) % cells) * cells + ((ix + i + cells) % cells)]!,
              dx = ix + i + p[0] - fx,
              dy = iy + j + p[1] - fy;
            best = Math.min(best, dx * dx + dy * dy);
          }
        return 1 - Math.min(1, Math.sqrt(best));
      };
    },
    b1 = round(6, 5),
    b2 = round(13, 9),
    b3 = round(27, 11),
    // noise that repeats: four copies mixed at the edges
    soft = (x: number, y: number, f: number, o: number) => {
      const a = (u: number, v: number) => fbm(u * f, v * f, o);
      return lerp(lerp(a(x, y), a(x - 1, y), x), lerp(a(x, y - 1), a(x - 1, y - 1), x), y);
    };
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const u = x / n,
        v = y / n,
        k = (y * n + x) * 4,
        bub = b1(u, v) * 0.6 + b2(u, v) * 0.27 + b3(u, v) * 0.13;
      d[k] = 255 * clamp(0.5 + soft(u, v, 5, 5) * 0.75 + (bub - 0.62) * 0.5);
      d[k + 1] = 255 * clamp(0.5 + soft(u + 3, v + 5, 14, 5) * 1.1);
      d[k + 2] = 255 * clamp(smooth(0.2, 0.95, bub));
      d[k + 3] = 255 * r();
    }
  const t = new DataTexture(d, n, n, RGBAFormat, UnsignedByteType);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  U.uNoise.value = t;
  return t;
}

/** a table of light as a picture with half-size numbers, which every device can read softly */
export class HalfPicture {
  readonly tex: DataTexture;
  private readonly half: Uint16Array;
  constructor(w: number, h: number) {
    this.half = new Uint16Array(w * h * 4);
    this.tex = new DataTexture(this.half, w, h, RGBAFormat, HalfFloatType);
    this.tex.minFilter = this.tex.magFilter = LinearFilter;
    this.tex.wrapS = this.tex.wrapT = ClampToEdgeWrapping;
  }
  set(from: Float32Array): void {
    for (let i = 0; i < from.length; i++) this.half[i] = DataUtils.toHalfFloat(Math.min(65000, from[i]!));
    this.tex.needsUpdate = true;
  }
}

/** Colour grading: three small cubes of colour (day, evening, night), like a film studio uses them. */
export function makeGrades(n = 24): Data3DTexture {
  const d = new Uint8Array(n * n * n * 3 * 4),
    looks = [
      // lift, gamma, gain for red, green, blue; saturation; contrast
      { lift: [0, 0.004, 0.012], gamma: [1.02, 1, 0.98], gain: [1.03, 1.01, 0.97], sat: 1.12, con: 1.06 },
      { lift: [0.002, 0.004, 0.02], gamma: [1.06, 1, 0.95], gain: [1.08, 1, 0.9], sat: 1.16, con: 1.08 },
      { lift: [0, 0.006, 0.024], gamma: [0.96, 1, 1.08], gain: [0.96, 1, 1.08], sat: 1.05, con: 1.04 },
    ];
  let k = 0;
  for (const l of looks)
    for (let b = 0; b < n; b++)
      for (let g = 0; g < n; g++)
        for (let r = 0; r < n; r++) {
          const c = [r, g, b].map((x, i) => {
              const v = Math.pow(x / (n - 1), 1 / l.gamma[i]!) * l.gain[i]! + l.lift[i]! * (1 - x / (n - 1));
              return clamp(0.5 + (v - 0.5) * l.con);
            }),
            m = c[0]! * 0.2126 + c[1]! * 0.7152 + c[2]! * 0.0722;
          for (const x of c) d[k++] = 255 * clamp(m + (x - m) * l.sat);
          d[k++] = 255;
        }
  const t = new Data3DTexture(d, n, n, n * 3);
  t.format = RGBAFormat;
  t.type = UnsignedByteType;
  t.minFilter = t.magFilter = LinearFilter;
  t.wrapS = t.wrapT = t.wrapR = ClampToEdgeWrapping;
  t.needsUpdate = true;
  return t;
}
