/* How much a device can draw. The city starts with a careful guess and then watches the clock: when pictures come too
   slowly it draws fewer dots first, and gives up an effect only when that is not enough. */

export interface Quality {
  name: 'light' | 'normal' | 'beautiful' | 'cinema';
  /** dots of the finished picture for every dot of the page */
  scale: number;
  /** the part of these dots (along one side) that is really drawn; the rest comes from the last pictures */
  inner: number;
  scans: 512 | 1024;
  shadow: number;
  ao: boolean;
  ssr: boolean;
  mirror: number;
  probe: boolean;
  /** steps through a cloud; 0 = a flat picture of clouds */
  clouds: number;
  mist: number;
  particles: number;
  grass: number;
  sea: 64 | 128 | 256;
  ripples: number;
  blur: boolean;
  /** metres up to which houses and trees show all their parts */
  detail: number;
  cars: number;
  people: number;
  parallax: number;
  /** sharpness of surfaces at a flat angle */
  lean: number;
}
export const LEVELS: readonly Quality[] = [
  {
    name: 'light',
    scale: 1,
    inner: 0.7,
    scans: 512,
    shadow: 768,
    ao: false,
    ssr: false,
    mirror: 0,
    probe: false,
    clouds: 0,
    mist: 0,
    particles: 32,
    grass: 0,
    sea: 64,
    ripples: 0,
    blur: false,
    detail: 70,
    cars: 14,
    people: 12,
    parallax: 0,
    lean: 1,
  },
  {
    name: 'normal',
    scale: 1.2,
    inner: 0.7,
    scans: 512,
    shadow: 1024,
    ao: true,
    ssr: false,
    mirror: 0.35,
    probe: false,
    clouds: 18,
    mist: 10,
    particles: 64,
    grass: 14000,
    sea: 128,
    ripples: 128,
    blur: false,
    detail: 130,
    cars: 26,
    people: 24,
    parallax: 0,
    lean: 2,
  },
  {
    name: 'beautiful',
    scale: 1.15,
    inner: 0.66,
    scans: 1024,
    shadow: 1536,
    ao: true,
    ssr: true,
    mirror: 0.5,
    probe: true,
    clouds: 28,
    mist: 16,
    particles: 96,
    grass: 40000,
    sea: 128,
    ripples: 192,
    blur: true,
    detail: 190,
    cars: 40,
    people: 40,
    parallax: 8,
    lean: 2,
  },
  {
    name: 'cinema',
    scale: 2,
    inner: 0.67,
    scans: 1024,
    shadow: 2048,
    ao: true,
    ssr: true,
    mirror: 0.6,
    probe: true,
    clouds: 44,
    mist: 24,
    particles: 128,
    grass: 90000,
    sea: 256,
    ripples: 256,
    blur: true,
    detail: 260,
    cars: 56,
    people: 60,
    parallax: 18,
    lean: 8,
  },
];

/** The level to begin with, from what the browser says about the graphics chip. */
export function firstGuess(gpu: string, touch: boolean, cores: number): number {
  if (/swiftshader|llvmpipe|software|basic render/i.test(gpu)) return 0;
  if (/apple m\d|rtx|radeon rx|geforce gtx 1[06-9]|arc a\d/i.test(gpu) && !touch) return 2;
  if (touch) return /apple gpu/i.test(gpu) || cores >= 8 ? 1 : 0;
  // Safari hides the name of the chip: "Apple GPU" on a computer is a Mac
  if (/apple gpu/i.test(gpu)) return 2;
  return /intel|uhd|iris|mali|adreno|powervr/i.test(gpu) ? 1 : cores >= 8 ? 2 : 1;
}

/** A lower level is remembered for some days only: a computer is often slow for a while, and the city gets quicker too. */
const KEEP = 3 * 86_400_000;
export const levelNote = (level: number, now: number): string => `${level}@${now}`;
export function levelRead(note: string | null, now: number): number | null {
  const [level, at] = (note ?? '').split('@');
  return at && LEVELS[Number(level)] && now - Number(at) < KEEP && now >= Number(at) ? Number(level) : null;
}

/** How long the chip really works on a picture. The time between two pictures does not tell: a browser that saves power
    shows thirty a second however little there is to draw. One picture in twenty is watched until the chip has finished. */
export class Work {
  ms: number | undefined;
  private n = 0;
  private busy = false;
  private from = 0;
  constructor(private readonly gl: WebGL2RenderingContext) {}
  begin(): void {
    this.from = performance.now();
  }
  end(): void {
    if (this.busy || ++this.n % 20) return;
    const { gl, from } = this,
      sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!sync) return;
    gl.flush();
    this.busy = true;
    const look = () => {
      const now = performance.now();
      if (gl.getSyncParameter(sync, gl.SYNC_STATUS) !== gl.SIGNALED && now - from < 300 && !gl.isContextLost())
        return void setTimeout(look, 1);
      gl.deleteSync(sync);
      this.ms = this.ms === undefined ? now - from : this.ms + (now - from - this.ms) * 0.3;
      this.busy = false;
    };
    setTimeout(look, 1);
  }
}

/** Keeps the pictures coming at a steady speed. Give it the time between two pictures, and the time the chip works on one
    if that is known; it answers with a new size of the picture (1 = as planned), or with -1 when the level has to go down. */
export class Governor {
  size = 1;
  /** the pictures come slowly although the chip is idle most of the time: the browser or the screen sets the pace */
  held = false;
  private mean = 0;
  private n = 0;
  private calm = 0;
  /** how many pictures in a row have to be quick before more dots are tried; longer after every failed try */
  private wait = 240;
  private tried = false;
  constructor(
    private readonly goal = 1000 / 58,
    private readonly low = 0.72,
  ) {}
  tick(ms: number, work?: number): number | null {
    if (ms > 400) return null; // the page was in the background, or something was loading
    this.mean += (ms - this.mean) * 0.05;
    if (++this.n < 45) return null;
    this.held = this.mean > this.goal * 1.12 && work !== undefined && work < this.mean * 0.72;
    if (this.held) return null;
    if (this.mean > this.goal * 1.12) {
      this.n = 0;
      this.calm = 0;
      if (this.tried) this.wait = Math.min(this.wait * 2, 7680);
      this.tried = false;
      if (this.size <= this.low + 0.01) return -1;
      this.size = Math.max(this.low, this.size * (this.mean > this.goal * 1.8 ? 0.75 : 0.88));
      return this.size;
    }
    // a screen never shows more than 60 (or 120) pictures a second, so "in time" is all that can be measured
    if (this.mean < this.goal && this.size < 1) {
      if (++this.calm < this.wait) return null;
      this.calm = this.n = 0;
      this.tried = true;
      this.size = Math.min(1, this.size * 1.12);
      return this.size;
    }
    return null;
  }
  fresh(): void {
    this.n = this.calm = this.mean = 0;
    this.size = 1;
    this.wait = 240;
    this.tried = this.held = false;
  }
}
