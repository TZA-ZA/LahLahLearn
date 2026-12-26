/* Reading a face: where the child looks, how awake they are and how they seem to feel.
   Pure logic. It gets the face points, the 52 expression values and the head position for one moment and keeps the rest itself.
   Everything is compared with this child's own relaxed face, because no two children look the same when they are calm.
   All shares are counted in seconds and not in pictures, so a slow tablet gives the same answer as a fast laptop. */

export interface Point {
  x: number;
  y: number;
  z?: number;
}
export interface FaceFrame {
  /** time in milliseconds */
  t: number;
  face: Point[] | null;
  shapes: Record<string, number> | null;
  /** 4 by 4, column after column, in centimetres in front of the camera */
  matrix: ArrayLike<number> | null;
  /** width of the picture divided by its height */
  aspect: number;
  /** brightness around the face, 0 to 255 */
  light?: number;
}
export type Tip = 'closer' | 'back' | 'light' | 'edge' | 'turn';
export type Feeling = 'happy' | 'calm' | 'thinking' | 'surprised' | 'tense' | 'frowning' | 'frustrated' | 'sad' | 'upset';
export interface FaceReading {
  here: boolean;
  /** 0 to 1 while it learns the relaxed face, then 1 */
  learned: number;
  /** looking at the screen */
  looking: boolean;
  /** degrees away from the usual: + is to the child's left, + is down, + is tipped to the child's left */
  turn: number;
  nod: number;
  lean: number;
  /** share of the last 20 seconds spent looking at the screen */
  focus: number | null;
  /** how open the eyes are against the usual, 0 to 1 */
  eyes: number;
  /** share of the last 30 seconds with the eyes closed */
  closed: number | null;
  /** blinks a minute */
  blinks: number | null;
  /** yawns in the last 90 seconds */
  yawns: number;
  tired: boolean;
  talking: boolean;
  upset: boolean;
  feeling: Feeling | null;
  /** `distress`: a face that screams or cries */
  scores: Record<'happy' | 'calm' | 'frowning' | 'frustrated' | 'sad' | 'surprised' | 'distress' | 'upset', number>;
  /** how good the picture is for this, 0 to 1, and what would help */
  quality: number;
  tip: Tip | null;
}

const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v));
const ramp = (a: number, b: number, v: number): number => {
  const u = clamp((v - a) / (b - a));
  return u * u * (3 - 2 * u);
};
const deg = (r: number): number => (r * 180) / Math.PI;
const middle = (v: number[]): number => {
  if (!v.length) return 0;
  const s = [...v].sort((a, b) => a - b),
    m = s.length >> 1;
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};

/** The One Euro filter: steady while a value rests, quick when it really moves. (Casiez, Roussel and Vogel, 2012) */
export class Steady {
  private y: number | null = null;
  private dy = 0;
  constructor(
    private rest = 0.9,
    private speed = 0.05,
  ) {}
  step(x: number, dt: number): number {
    if (this.y == null || dt <= 0 || dt > 1.5) {
      this.y = x;
      this.dy = 0;
      return x;
    }
    const k = (hz: number): number => 1 / (1 + 1 / (2 * Math.PI * hz * dt));
    this.dy += k(1) * ((x - this.y) / dt - this.dy);
    this.y += k(this.rest + this.speed * Math.abs(this.dy)) * (x - this.y);
    return this.y;
  }
}

/** What happened in the last few seconds, counted in seconds. */
class Lately {
  private list: { t: number; dt: number; yes: boolean }[] = [];
  constructor(private seconds: number) {}
  add(t: number, dt: number, yes: boolean): void {
    this.list.push({ t, dt, yes });
    while (this.list.length && t - this.list[0]!.t > this.seconds * 1000) this.list.shift();
  }
  get total(): number {
    return this.list.reduce((n, e) => n + e.dt, 0);
  }
  get share(): number {
    const all = this.total;
    return all ? this.list.reduce((n, e) => n + (e.yes ? e.dt : 0), 0) / all : 0;
  }
  clear(): void {
    this.list = [];
  }
}

/** Several faces: stay with the child we were following, and start with the one nearest to the screen. */
export function pickFace(faces: Point[][], last: { x: number; y: number; w: number } | null): number {
  let best = -1,
    top = -1;
  faces.forEach((f, i) => {
    const b = box(f),
      size = b.w;
    const far = last ? Math.hypot(b.x - last.x, b.y - last.y) / Math.max(last.w, 0.05) : 0,
      s = last ? (size / (0.35 + far)) * (1 - 0.5 * clamp(Math.abs(Math.log(size / Math.max(last.w, 0.01))))) : size;
    if (s > top) {
      top = s;
      best = i;
    }
  });
  return best;
}
export function box(f: Point[]): { x: number; y: number; w: number; h: number } {
  const a = f[234]!,
    b = f[454]!,
    c = f[10]!,
    d = f[152]!;
  return { x: (a.x + b.x) / 2, y: (c.y + d.y) / 2, w: Math.hypot(b.x - a.x, b.y - a.y), h: Math.hypot(d.x - c.x, d.y - c.y) };
}

const PARTS = ['brow', 'inner', 'outer', 'frown', 'pout', 'press', 'sneer', 'squint', 'smile', 'stretch', 'wide'] as const;
type Part = (typeof PARTS)[number];
/** How much each part has to change before it counts fully. */
const FULL: Record<Part, number> = {
  brow: 0.4,
  inner: 0.4,
  outer: 0.45,
  frown: 0.3,
  pout: 0.4,
  press: 0.36,
  sneer: 0.3,
  squint: 0.42,
  smile: 0.42,
  stretch: 0.35,
  wide: 0.3,
};
/** Three distances in the face: how far the lips are apart, how high the inner ends of the brows are over the eyes, and how much
    lower they are than the outer ends. The model's own values are weak here: bared teeth often count as a smile. */
interface Lines {
  open: number;
  brow: number;
  slope: number;
}
/** The usual face of most people, and how far a relaxed face can be from it. From 958 labelled photos (github.com/muxspace/facial_expressions). */
const MOST: Record<keyof Lines, [low: number, usual: number, high: number]> = {
  open: [0, 0.05, 0.2],
  brow: [0.064, 0.093, 0.125],
  slope: [-0.025, 0.003, 0.03],
};
const LINES = ['open', 'brow', 'slope'] as const;
function lines(L: Point[], aspect: number): Lines {
  const at = (i: number): [number, number, number] => [L[i]!.x * aspect, L[i]!.y, (L[i]!.z ?? 0) * aspect],
    far = (a: number, b: number): number => {
      const p = at(a),
        q = at(b);
      return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    },
    wide = far(234, 454) || 1,
    [ax, ay] = at(33),
    [bx, by] = at(263),
    tip = Math.atan2(by - ay, bx - ax),
    // heights are measured along the face, also when the head is tipped
    up = (...i: number[]): number => i.reduce((n, k) => n + at(k)[1] * Math.cos(tip) - at(k)[0] * Math.sin(tip), 0) / i.length;
  return {
    open: far(13, 14) / (far(61, 291) || 1),
    brow: (up(133, 362) - up(55, 285)) / wide,
    slope: (up(46, 276) - up(55, 285)) / wide,
  };
}
/** 0 to 1: does this face scream or cry? An open mouth with the brows down, against the own relaxed face. The weights were fitted on the
    same photos: it finds about 6 of 10 angry faces, and is wrong for about 4 of 100 relaxed and 5 of 100 smiling ones. */
const distress = (now: Lines, own: Lines, smile: number, talking: boolean): number =>
  1 /
  (1 +
    Math.exp(
      -1.6 *
        (11.3 * (now.open - own.open) -
          35.8 * (now.brow - own.brow) -
          32.9 * (now.slope - own.slope) -
          1.9 * smile -
          2.65 -
          (talking ? 0.9 : 0)),
    ));

interface Usual {
  parts: Record<Part, number>;
  lines: Lines;
  /** how much each part wobbles by itself */
  wobble: Record<Part, number>;
  turn: number;
  nod: number;
  lean: number;
  lids: number;
  gap: number;
  jaw: number;
}
interface Sample {
  parts: Record<Part, number>;
  lines: Lines;
  turn: number;
  nod: number;
  lean: number;
  lids: number;
  gap: number;
  jaw: number;
}
/** Seconds of a clear, relaxed face that it needs to get to know a child. */
const LEARN = 5;

const NONE: FaceReading['scores'] = { happy: 0, calm: 0, frowning: 0, frustrated: 0, sad: 0, surprised: 0, distress: 0, upset: 0 };

export class FaceReader {
  private last = 0;
  private usual: Usual | null = null;
  private samples: { s: Sample; dt: number }[] = [];
  private turnS = new Steady();
  private nodS = new Steady();
  private leanS = new Steady();
  private look = false;
  private lookSince = 0;
  private focus = new Lately(20);
  private shut = false;
  private shutAt = 0;
  private closed = new Lately(30);
  private blinkAt: number[] = [];
  private seenFor = 0;
  private longShut: number[] = [];
  private jawAt = 0;
  private jaws: number[] = [];
  private yawned = false;
  private yawnAt: number[] = [];
  private talkUntil = 0;
  private jawWas = 0;
  private jawFlips: number[] = [];
  private jawWay = 0;
  private droopAt = 0;
  private tired = false;
  private scores = { ...NONE };
  private tense = new Lately(8);
  private cryAt = 0;
  private upset = false;
  private feeling: Feeling | null = null;
  private nextFeeling: { f: Feeling; since: number } | null = null;
  private still = new Steady(0.6, 0.02);
  private stir = 0;

  /** After a break: keep the child's usual face, forget the tired or upset minutes before it. */
  rest(): void {
    this.closed.clear();
    this.focus.clear();
    this.tense.clear();
    this.yawnAt = [];
    this.longShut = [];
    this.droopAt = this.cryAt = 0;
    this.tired = this.upset = false;
    this.scores = { ...NONE };
  }

  step(f: FaceFrame): FaceReading {
    const { t } = f,
      dt = this.last ? clamp((t - this.last) / 1000, 0, 1) : 0;
    const away = this.last ? (t - this.last) / 1000 : 0;
    this.last = t;
    const out: FaceReading = {
      here: false,
      learned: this.usual ? 1 : clamp(this.samples.reduce((n, s) => n + s.dt, 0) / LEARN),
      looking: false,
      turn: 0,
      nod: 0,
      lean: 0,
      focus: null,
      eyes: 1,
      closed: null,
      blinks: null,
      yawns: 0,
      tired: false,
      talking: false,
      upset: false,
      feeling: null,
      scores: { ...NONE },
      quality: 0,
      tip: null,
    };
    if (away > 4) {
      // the page was hidden or the tablet slept: old seconds say nothing about now
      this.focus.clear();
      this.closed.clear();
      this.tense.clear();
    }
    if (!f.face || f.face.length < 468 || !f.shapes) {
      this.look = false;
      this.lookSince = t;
      this.shutAt = this.jawAt = this.droopAt = this.cryAt = 0;
      this.shut = false;
      this.focus.add(t, dt, false);
      this.upset = false;
      this.feeling = null;
      out.focus = this.focus.total > 8 ? this.focus.share : null;
      out.yawns = this.yawnAt.filter(y => t - y < 90_000).length;
      return out;
    }
    out.here = true;
    this.seenFor += dt;
    const L = f.face,
      g = (n: string): number => f.shapes![n] ?? 0,
      two = (n: string): number => (g(n + 'Left') + g(n + 'Right')) / 2,
      size = box(L);

    /* ---------- the head ---------- */
    const head = this.head(f, L);
    const turn = this.turnS.step(head.turn, dt),
      nod = this.nodS.step(head.nod, dt),
      lean = this.leanS.step(head.lean, dt),
      U = this.usual;
    // the eyes can look somewhere else than the nose points
    const eyeTurn = ((g('eyeLookOutLeft') + g('eyeLookInRight') - g('eyeLookOutRight') - g('eyeLookInLeft')) / 2) * 32,
      eyeNod = ((g('eyeLookDownLeft') + g('eyeLookDownRight') - g('eyeLookUpLeft') - g('eyeLookUpRight')) / 2) * 26;
    out.turn = Math.round(turn - (U?.turn ?? 0));
    out.nod = Math.round(nod - (U?.nod ?? 0));
    out.lean = Math.round(lean - (U?.lean ?? 0));

    /* ---------- how good is the picture ---------- */
    const near = ramp(0.09, 0.17, size.w),
      lit = f.light == null ? 1 : ramp(18, 48, f.light),
      facing = ramp(48, 28, Math.abs(head.turn)) * ramp(42, 28, Math.abs(head.nod)),
      inside = ramp(0, 0.03, Math.min(size.x - size.w / 2, 1 - size.x - size.w / 2, size.y - size.h / 2, 1 - size.y - size.h / 2));
    out.quality = clamp(near * (0.35 + 0.65 * lit) * (0.3 + 0.7 * facing) * (0.4 + 0.6 * inside));
    out.tip = lit < 0.5 ? 'light' : near < 0.5 ? 'closer' : size.w > 0.62 ? 'back' : inside < 0.4 ? 'edge' : facing < 0.25 ? 'turn' : null;

    /* ---------- eyes and blinks ---------- */
    const eye = (a: number, b: number, c: number, d: number): number =>
      Math.hypot((L[a]!.x - L[b]!.x) * f.aspect, L[a]!.y - L[b]!.y) /
      Math.max(1e-4, Math.hypot((L[c]!.x - L[d]!.x) * f.aspect, L[c]!.y - L[d]!.y));
    const gap = (eye(159, 145, 33, 133) + eye(386, 374, 362, 263)) / 2,
      lids = two('eyeBlink'),
      lids0 = U?.lids ?? 0.15,
      gap0 = U?.gap ?? 0.28,
      byLids = clamp((lids - lids0) / Math.max(0.25, 0.8 - lids0)),
      byGap = clamp((1 - gap / gap0) / 0.62),
      // looking down at a tablet lowers the lids too
      reading = 0.22 * ramp(0.4, 0.8, two('eyeLookDown')) * (1 - ramp(0.75, 0.95, byLids)),
      shutness = clamp(0.62 * byLids + 0.38 * byGap - reading);
    const was = this.shut;
    this.shut = was ? shutness > 0.42 : shutness > 0.6;
    if (this.shut && !was) this.shutAt = t;
    if (!this.shut && was && this.shutAt) {
      const s = (t - this.shutAt) / 1000;
      if (s < 0.8) this.blinkAt.push(t);
      else if (s > 1.8) this.longShut.push(t);
    }
    if (this.shut && this.shutAt && t - this.shutAt > 1800 && t - this.shutAt < 1800 + dt * 1100) this.longShut.push(t);
    while (this.blinkAt.length && t - this.blinkAt[0]! > 60_000) this.blinkAt.shift();
    while (this.longShut.length && t - this.longShut[0]! > 60_000) this.longShut.shift();
    if (out.quality > 0.25) this.closed.add(t, dt, this.shut);
    out.eyes = clamp(1 - shutness * 1.15);
    const watched = Math.min(60, this.seenFor);
    out.blinks = watched > 15 ? Math.round((this.blinkAt.length * 60) / watched) : null;
    out.closed = this.closed.total > 10 ? this.closed.share : null;

    /* ---------- looking at the screen ---------- */
    const side = turn + eyeTurn - (U ? U.turn : 0),
      down = nod + (this.shut ? 0 : eyeNod) - (U ? U.nod : 0),
      off = Math.hypot(side / 24, down / (down > 0 ? 24 : 19)),
      looks = !this.shut || t - this.shutAt < 700 ? off < (this.look ? 1.12 : 0.88) : false;
    if (looks !== this.look) {
      // a glance or a blink is not looking away
      if (t - this.lookSince > (this.look ? 700 : 350)) {
        this.look = looks;
        this.lookSince = t;
      }
    } else this.lookSince = t;
    out.looking = this.look;
    this.focus.add(t, dt, this.look);
    out.focus = this.focus.total > 5 ? this.focus.share : null;

    /* ---------- mouth: talking or yawning ---------- */
    const jaw = g('jawOpen'),
      jaw0 = U?.jaw ?? 0.05,
      wideOpen = jaw > Math.max(0.42, jaw0 + 0.32);
    const way = Math.sign(jaw - this.jawWas);
    if (Math.abs(jaw - this.jawWas) > 0.05 && way !== this.jawWay) {
      this.jawWay = way;
      this.jawFlips.push(t);
    }
    if (Math.abs(jaw - this.jawWas) > 0.05) this.jawWas = jaw;
    while (this.jawFlips.length && t - this.jawFlips[0]! > 1600) this.jawFlips.shift();
    if (this.jawFlips.length >= 4) this.talkUntil = t + 700;
    out.talking = t < this.talkUntil;
    const smiling = two('mouthSmile');
    if (wideOpen && smiling < 0.45) {
      this.jawAt ||= t;
      this.jaws.push(jaw);
      const s = (t - this.jawAt) / 1000,
        steady = Math.max(...this.jaws.slice(-6)) - Math.min(...this.jaws.slice(-6)) < 0.25;
      // a yawn is one long slow opening; singing and talking go up and down, crying pulls the brows together
      if (s > 1.4 && s < 9 && steady && !this.yawned && two('browDown') < 0.55) {
        this.yawned = true;
        this.yawnAt.push(t);
      }
    } else {
      this.jawAt = 0;
      this.jaws = [];
      this.yawned = false;
    }
    while (this.yawnAt.length && t - this.yawnAt[0]! > 90_000) this.yawnAt.shift();
    out.yawns = this.yawnAt.length;

    /* ---------- sleepy ---------- */
    if (out.nod > 24 && this.shut) this.droopAt ||= t;
    else this.droopAt = 0;
    const share = out.closed ?? 0,
      sleepy =
        (this.closed.total > 12 && share > (this.tired ? 0.18 : 0.32)) ||
        this.longShut.length >= (this.tired ? 1 : 2) ||
        this.yawnAt.length >= (this.tired ? 1 : 2) ||
        (!!this.droopAt && t - this.droopAt > 3500);
    this.tired = sleepy;
    out.tired = sleepy;

    /* ---------- feelings ---------- */
    const now: Sample = {
      parts: {
        brow: two('browDown'),
        inner: g('browInnerUp'),
        outer: two('browOuterUp'),
        frown: two('mouthFrown'),
        pout: (g('mouthShrugLower') + g('mouthPucker')) / 2,
        press: two('mouthPress'),
        sneer: two('noseSneer'),
        squint: (two('eyeSquint') + two('cheekSquint')) / 2,
        smile: smiling,
        stretch: two('mouthStretch'),
        wide: two('eyeWide'),
      },
      lines: lines(L, f.aspect),
      turn,
      nod,
      lean,
      lids,
      gap,
      jaw,
    };
    this.stir += (Math.abs(this.still.step(turn + nod, dt) - turn - nod) - this.stir) * clamp(dt * 1.2);
    if (!U) {
      this.early(now, dt, t, out);
      this.learn(now, dt, out);
      return out;
    }
    this.feel(now, U, dt, t, out);
    return out;
  }

  /** Which way the head points, in degrees. The model turns a head a little too far when it is not in the middle of the picture.
      Measured with one photo moved about the frame: 0.25 degrees for each degree sideways and 0.28 up or down. */
  private head(f: FaceFrame, L: Point[]): { turn: number; nod: number; lean: number } {
    const m = f.matrix;
    if (m && m.length >= 16) {
      const z = Math.max(1, -m[14]!),
        fromSide = deg(Math.atan2(m[12]!, z)),
        fromTop = deg(Math.atan2(m[13]!, z));
      return {
        turn: deg(Math.atan2(m[8]!, m[10]!)) + 0.25 * fromSide,
        nod: deg(Math.asin(clamp(-m[9]!, -1, 1))) - 0.28 * fromTop,
        lean: deg(Math.atan2(m[1]!, m[0]!)),
      };
    }
    const [n, a, b, top, chin] = [L[1]!, L[234]!, L[454]!, L[10]!, L[152]!];
    return {
      turn: ((n.x - a.x) / (b.x - a.x || 1) - 0.5) * 120,
      nod: ((n.y - top.y) / (chin.y - top.y || 1) - 0.55) * 110,
      lean: deg(Math.atan2((a.y - b.y) / f.aspect, b.x - a.x)),
    };
  }

  /** Before it knows the child: only a clear scream or cry counts, compared with the usual face of most people. */
  private early(s: Sample, dt: number, t: number, out: FaceReading): void {
    const most = Object.fromEntries(LINES.map(k => [k, MOST[k][1]])) as unknown as Lines,
      v = distress(s.lines, most, s.parts.smile, out.talking) * ramp(0.15, 0.6, out.quality),
      S = this.scores;
    S.distress += (v - S.distress) * (1 - Math.exp(-dt / 0.85));
    this.crying(t, S.distress > 0.7, S.distress < 0.4, 4000);
    this.upset = !!this.cryAt && t - this.cryAt > 4000;
    S.upset = this.upset ? 0.8 : 0;
    out.upset = this.upset;
    out.scores = { ...S };
    if (this.upset) out.feeling = 'upset';
  }
  private crying(t: number, yes: boolean, no: boolean, wait: number): boolean {
    if (yes) this.cryAt ||= t;
    else if (no) this.cryAt = 0;
    return !!this.cryAt && t - this.cryAt > wait;
  }

  private learn(s: Sample, dt: number, out: FaceReading): void {
    // Only a clear picture of a face at rest says what this child looks like at rest, and nobody rests with an upset face. But some
    // children always have the mouth open or low brows. After a while that has to be their usual face
    const rest =
      (this.scores.distress < 0.45 || this.seenFor > 20) &&
      out.quality > 0.45 &&
      !out.talking &&
      !this.shut &&
      s.parts.smile < 0.4 &&
      s.jaw < 0.35 &&
      Math.abs(s.turn) < 30;
    if (rest) this.samples.push({ s, dt });
    const seconds = this.samples.reduce((n, x) => n + x.dt, 0);
    out.learned = Math.min(0.99, seconds / LEARN);
    if (seconds < LEARN || this.samples.length < 12) return;
    const all = this.samples.map(x => x.s),
      mid = (get: (x: Sample) => number): number => middle(all.map(get));
    const parts = {} as Record<Part, number>,
      wobble = {} as Record<Part, number>;
    for (const p of PARTS) {
      parts[p] = mid(x => x.parts[p]);
      wobble[p] = 1.4826 * middle(all.map(x => Math.abs(x.parts[p] - parts[p])));
    }
    const own = {} as Lines;
    for (const k of LINES)
      own[k] = clamp(
        mid(x => x.lines[k]),
        MOST[k][0],
        MOST[k][2],
      );
    this.usual = {
      parts,
      lines: own,
      wobble,
      turn: mid(x => x.turn),
      nod: mid(x => x.nod),
      lean: mid(x => x.lean),
      lids: mid(x => x.lids),
      gap: mid(x => x.gap),
      jaw: mid(x => x.jaw),
    };
    this.samples = [];
    out.learned = 1;
  }

  private feel(s: Sample, U: Usual, dt: number, t: number, out: FaceReading): void {
    const d = {} as Record<Part, number>;
    for (const p of PARTS) {
      const w = U.wobble[p];
      d[p] = clamp((s.parts[p] - U.parts[p] - 1.5 * w) / Math.max(FULL[p] * (1 - 0.5 * U.parts[p]), 3 * w));
    }
    const open = ramp(U.jaw + 0.15, U.jaw + 0.45, s.jaw),
      glad = clamp(1.05 * d.smile);
    // a big smile pulls the brows and the eyes along; that part belongs to the smile
    d.brow *= 1 - 0.9 * glad;
    d.squint *= 1 - 0.8 * glad;
    d.sneer *= 1 - 0.7 * glad;
    const bare = distress(s.lines, U.lines, Math.max(0, s.parts.smile - U.parts.smile), out.talking),
      // while talking, the mouth moves for other reasons
      mouth = out.talking ? 0.35 : 1,
      raw = {
        happy: glad * (1 - 0.4 * d.brow),
        frowning: d.brow * (1 - 0.5 * glad),
        frustrated:
          clamp(0.5 * d.brow + mouth * 0.42 * d.press + 0.25 * d.sneer + 0.12 * d.squint) *
          (1 - 0.7 * glad) *
          (d.press * mouth + d.sneer > 0.25 ? 1 : 0.55),
        sad:
          // raised brows and an open mouth are surprise
          clamp(0.5 * d.inner * (1 - 0.8 * d.outer) + mouth * (0.5 * d.frown + 0.35 * d.pout)) *
          (d.inner > 0.12 || d.frown > 0.3 ? 1 : 0.5) *
          (1 - 0.6 * open) *
          (1 - 0.7 * glad),
        surprised:
          clamp(0.45 * d.outer + 0.35 * d.inner + 0.3 * d.wide + 0.25 * open) *
          (d.outer > 0.35 || d.wide > 0.4 ? 1 : 0.4) *
          (1 - 0.4 * d.brow),
        distress: bare,
      };
    // half a picture says half as much
    const k = (1 - Math.exp(-dt / 0.85)) * ramp(0.15, 0.6, out.quality),
      S = this.scores;
    for (const n of ['happy', 'frowning', 'frustrated', 'sad', 'surprised', 'distress'] as const) S[n] += (raw[n] - S[n]) * k;
    const bad = Math.max(0.8 * S.frowning, S.frustrated, S.sad, S.distress);
    // brows together, eyes on the screen and a quiet head: that is thinking hard, and not being cross
    const thinking = S.frowning > 0.3 && S.frustrated < 0.45 && S.sad < 0.35 && this.look && this.stir < 1.6;
    S.calm = 1 - (thinking ? 0.45 * bad : bad);
    // a frown or a sad mouth alone says little about a stranger's face, and not much more about the own one. It has to be very clear
    if (out.quality > 0.2) this.tense.add(t, dt, S.distress > 0.5 || Math.max(S.frustrated, S.sad) > 0.72);
    S.upset = this.tense.total > 4 ? this.tense.share : 0;
    const cries = this.crying(t, S.distress > 0.62, S.distress < 0.4, 2500);
    this.upset = (this.upset ? S.upset > 0.35 : S.upset > 0.6) || cries;
    if (cries) S.upset = Math.max(S.upset, 0.8);
    out.upset = this.upset;
    out.scores = { ...S };

    const worst = (['frustrated', 'sad', 'frowning'] as const).reduce((a, b) =>
      S[b] * (b === 'frowning' ? 0.9 : 1) > S[a] * (a === 'frowning' ? 0.9 : 1) ? b : a,
    );
    const want: Feeling = this.upset
      ? 'upset'
      : S.happy > 0.42 && S.happy > bad
        ? 'happy'
        : S.surprised > 0.5 && S.surprised > bad
          ? 'surprised'
          : thinking
            ? 'thinking'
            : S[worst] > 0.45
              ? worst
              : bad > 0.27
                ? 'tense'
                : 'calm';
    // a word that changes every moment helps nobody: a new one has to stay for a while
    if (want === this.feeling) this.nextFeeling = null;
    else if (!this.feeling) this.feeling = want;
    else if (this.nextFeeling?.f !== want) this.nextFeeling = { f: want, since: t };
    else if (t - this.nextFeeling.since > (want === 'upset' ? 0 : 900)) {
      this.feeling = want;
      this.nextFeeling = null;
    }
    out.feeling = this.feeling;

    // the light and the way a child sits change slowly, so the usual face follows slowly
    if (bad < 0.12 && glad < 0.1 && !this.tired && !out.talking && out.quality > 0.5) {
      const a = 1 - Math.exp(-dt / 45);
      for (const p of PARTS) U.parts[p] += (s.parts[p] - U.parts[p]) * a;
      if (this.look) {
        U.turn += (s.turn - U.turn) * a;
        U.nod += (s.nod - U.nod) * a;
        U.lean += (s.lean - U.lean) * a;
      }
      if (!this.shut) {
        U.lids += (s.lids - U.lids) * a;
        U.gap += (s.gap - U.gap) * a;
      }
    }
  }
}
