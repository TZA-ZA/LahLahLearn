/* Safety watch: is the child all right? Pure logic, no camera and no screen, so it can be tested with made-up bodies.
   Give it one frame at a time: the 33 body points in the picture and, when the model has them, the same points in metres.
   Lengths are measured in the child's own body size, so it works near and far, for small and tall children. */

export interface Dot {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
}
export interface BodyFrame {
  /** time in milliseconds */
  t: number;
  dots: Dot[] | null;
  world?: Dot[] | null;
  /** width of the picture divided by its height */
  aspect: number;
  /** the camera itself was moved or bumped, so everything in the picture jumped */
  bumped?: boolean;
  /** this is somebody else than in the picture before */
  other?: boolean;
  /** how much of the picture is changing, 0 to 1. An empty room and a child who does not move are both close to 0 */
  stir?: number;
}
export type Pose = 'up' | 'sit' | 'bend' | 'down' | 'none';
/** How much of the child is in the picture. */
export type View = 'whole' | 'body' | 'upper' | 'head' | 'none';
export type Danger = 'fall' | 'still' | 'slump' | 'away';
export type Care = 'gentle' | 'normal' | 'careful';

export interface BodyReading {
  danger: Danger | null;
  why: string;
  pose: Pose;
  view: View;
  /** body points that can be seen, out of 33 */
  points: number;
  /** 0 to 1: how sure it is that something is wrong */
  score: number;
  /** seconds without moving */
  still: number;
  /** degrees away from upright */
  tilt: number;
}

/** How soon it asks. `sure` is how much a tumble has to look like one (0 to 1); the rest are seconds. */
export const CARE: Record<Care, { sure: number; hold: number; still: number; slump: number }> = {
  gentle: { sure: 0.66, hold: 3.4, still: 70, slump: 60 },
  normal: { sure: 0.54, hold: 2.6, still: 45, slump: 40 },
  careful: { sure: 0.42, hold: 2, still: 30, slump: 25 },
};
const REST = 60_000;

const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v));
/** 0 at `a`, 1 at `b`, smooth between. Works in both directions. */
const ramp = (a: number, b: number, v: number): number => {
  const u = clamp((v - a) / (b - a));
  return u * u * (3 - 2 * u);
};
const middle = (v: number[]): number => {
  if (!v.length) return 0;
  const s = [...v].sort((a, b) => a - b),
    m = s.length >> 1;
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};
const deg = (r: number): number => (r * 180) / Math.PI;

interface P {
  x: number;
  y: number;
}
type V3 = [number, number, number];
interface Past {
  t: number;
  /** height of the head, the chest and the hips in the picture, growing downwards, in child sizes */
  head: number | null;
  chest: number | null;
  hip: number | null;
  /** how high the hips are over the feet: about 1.7 when standing, 1 on a chair, 0 on the floor */
  legs: number | null;
  /** how far the back is from upright, in degrees */
  tilt: number | null;
  lie: number;
  pts: (P | null)[];
}
/** What a tumble looks like: how far it went down, how quickly, and how quickly the back tipped over. */
interface Tumble {
  far: number;
  fast: number;
  tip: number;
  /** all of it together, 0 to 1 */
  sure: number;
}

/** Where a point was in these pictures. The middle value, so one picture that was read wrongly does not count. */
const spot = (list: Past[], i: number, least = 2): P | null => {
  const seen = list.map(p => p.pts[i]).filter((p): p is P => !!p);
  return seen.length < least ? null : { x: middle(seen.map(p => p.x)), y: middle(seen.map(p => p.y)) };
};

const [NOSE, L_EAR, R_EAR, L_SH, R_SH, L_HIP, R_HIP, L_KNEE, R_KNEE, L_ANKLE, R_ANKLE] = [0, 7, 8, 11, 12, 23, 24, 25, 26, 27, 28];

export class BodyWatch {
  care: Care;
  /** ask when the child has been out of the picture for this many seconds; 0 is never */
  away = 0;
  private past: Past[] = [];
  /** the child's size: from the middle of the shoulders to the middle of the hips, in picture heights */
  private size = 0;
  private sizes: number[] = [];
  /** what upright looks like for this camera, which may be tilted */
  private upright: [number, number, number] | null = null;
  private drop: ({ t: number } & Tumble) | null = null;
  private lying = false;
  private downAt = 0;
  /** what they landed on is high: a bed or a sofa. This is how high the hips lie on it, or null on the floor */
  private cushion: number | null = null;
  /** where the feet and the hips were while the child was upright. The feet show the floor. In picture heights */
  private stood: { t: number; feet: number; hip: number }[] = [];
  private stillAt = 0;
  /** seconds of moving about, going down again while they rest */
  private busy = 0;
  private lostAt = 0;
  /** they went down fast and then could not be seen any more */
  private sank = false;
  /** they stayed at one place and were gone from one moment to the next */
  private vanished = false;
  /** they were bent over when the reader lost them, and since when nothing has moved in the picture */
  private bent = false;
  private calmAt = 0;
  /** since when they have been bent over, 0 when they are not */
  private bentAt = 0;
  private bentEnd = 0;
  private last: { bent: boolean; x: number; low?: boolean } | null = null;
  private restUntil = 0;
  /** after "I'm okay" it waits longer before it asks about lying still again */
  private patience = 1;
  /** when a fall turned out to be play */
  private fun: number[] = [];
  private everSeen = false;
  /** seconds between two pictures. An old tablet may only manage one or two a second */
  private gaps: number[] = [];
  private gap = 0.1;
  private before = 0;
  private get slow(): boolean {
    return this.gap > 0.28;
  }

  constructor(care: Care = 'normal') {
    this.care = care;
  }

  /** The child answered that everything is fine. */
  okay(kind: Danger | null, t = this.before): void {
    if (kind === 'still' || kind === 'slump') this.patience = Math.min(6, this.patience * 2);
    // some children love to fall down for fun. They get a little longer to stand up again
    if (kind === 'fall') this.fun = [...this.fun, t].slice(-2);
    this.drop = null;
    this.downAt = this.stillAt = 0;
  }

  step(f: BodyFrame): BodyReading {
    const { t } = f,
      base = CARE[this.care],
      K = { ...base, hold: base.hold * (1 + 0.4 * this.fun.filter(x => t - x < 15 * 60_000).length) };
    if (this.before && t > this.before) {
      this.gaps.push(Math.min(3, (t - this.before) / 1000));
      if (this.gaps.length > 9) this.gaps.shift();
      this.gap = middle(this.gaps);
    }
    this.before = t;
    const say = (danger: Danger | null, why: string, r: Partial<BodyReading> = {}): BodyReading => {
      if (danger) {
        this.restUntil = t + REST;
        this.drop = null;
        this.downAt = this.stillAt = this.lostAt = 0;
      }
      return { danger, why, pose: 'none', view: 'none', points: 0, score: 0, still: 0, tilt: 0, ...r };
    };
    const quiet = t < this.restUntil;
    if (f.other) {
      // a parent stood here and now it is the child who lies there: nobody fell
      this.past = [];
      this.sizes = [];
      this.stood = [];
      this.size = this.stillAt = this.downAt = this.busy = this.bentAt = 0;
      this.drop = null;
      this.lying = false;
    }
    if (f.bumped) {
      // a tablet that is picked up or tilted looks like a fall of the whole room
      this.past = [];
      this.sizes = [];
      this.drop = this.upright = null;
      this.stood = [];
      this.sank = this.bent = this.vanished = false;
      this.stillAt = this.downAt = 0;
    }

    // the picture is wider than it is high, so x has to be stretched before angles mean anything
    const seen = (d: Dot | undefined): d is Dot =>
      !!d && (d.visibility ?? 1) > 0.5 && d.x > -0.03 && d.x < 1.03 && d.y > -0.03 && d.y < 1.03;
    const at = (i: number): P | null => {
      const d = f.dots?.[i];
      return seen(d) ? { x: d.x * f.aspect, y: d.y } : null;
    };
    const mid = (a: P | null, b: P | null): P | null => (a && b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : (a ?? b));
    const pts = Array.from({ length: 33 }, (_, i) => at(i)),
      points = pts.filter(Boolean).length;
    const shoulders = pts[L_SH!] && pts[R_SH!] ? mid(pts[L_SH!]!, pts[R_SH!]!) : null,
      hips = pts[L_HIP!] && pts[R_HIP!] ? mid(pts[L_HIP!]!, pts[R_HIP!]!) : null,
      knees = mid(pts[L_KNEE!]!, pts[R_KNEE!]!),
      ankles = mid(pts[L_ANKLE!]!, pts[R_ANKLE!]!),
      ears = mid(pts[L_EAR!]!, pts[R_EAR!]!),
      face = pts.slice(0, 11).filter((p): p is P => !!p),
      head = ears ?? pts[NOSE!] ?? (face.length >= 3 ? { x: middle(face.map(p => p.x)), y: middle(face.map(p => p.y)) } : null);
    const view: View =
      shoulders && hips ? (head && ankles ? 'whole' : 'body') : shoulders && head ? 'upper' : head && face.length >= 5 ? 'head' : 'none';

    if (view === 'none') return this.lost(t, K, say, quiet, points, f.stir ?? 0);
    this.everSeen = true;
    const gone = this.lostAt ? t - this.lostAt : 0;
    this.lostAt = 0;
    this.sank = false;

    /* ---------- how big is the child ---------- */
    const width = pts[L_SH!] && pts[R_SH!] ? Math.hypot(pts[L_SH!]!.x - pts[R_SH!]!.x, pts[L_SH!]!.y - pts[R_SH!]!.y) : 0,
      torso = shoulders && hips ? Math.hypot(shoulders.x - hips.x, shoulders.y - hips.y) : 0,
      reach = shoulders && head ? Math.hypot(shoulders.x - head.x, shoulders.y - head.y) : 0,
      // the longest of three measures: lying towards the camera makes some of them look short
      now = Math.max(torso, width * 1.15, reach * 1.6, face.length >= 5 && !shoulders ? this.spread(face) * 2.6 : 0, 0.05);
    if (gone > 1500 || !this.size) {
      this.sizes = [];
      this.size = now;
      if (gone > 1500) this.past = [];
    }
    if (!this.lying && !this.drop) {
      this.sizes.push(now);
      if (this.sizes.length > 40) this.sizes.shift();
      this.size = middle(this.sizes);
    }
    const S = this.size;

    /* ---------- lying, sitting, bending or upright ---------- */
    const up2 = shoulders && hips ? deg(Math.atan2(Math.abs(shoulders.x - hips.x), hips.y - shoulders.y)) : null,
      up3 = this.angle(f.world, [L_SH!, R_SH!], [L_HIP!, R_HIP!]);
    // a body that points at the camera looks short in the picture; then only the depth can tell
    const foreshort = shoulders && hips ? clamp(1 - torso / S) : 0;
    const clues: [weight: number, value: number][] = [];
    if (up2 != null) clues.push([1.5 * (1 - foreshort), ramp(42, 72, up2)]);
    if (up3 != null) clues.push([1.6, ramp(46, 72, up3)]);
    if (head && hips) clues.push([1.3, ramp(0.75, 0.15, (hips.y - head.y) / S)]);
    if (head && ankles && hips) {
      const line = deg(Math.atan2(Math.abs(head.x - ankles.x), Math.max(1e-3, ankles.y - head.y)));
      clues.push([1.1, ramp(40, 65, line)]);
    }
    if (hips && points >= 12) {
      const all = pts.filter((p): p is P => !!p),
        w = Math.max(...all.map(p => p.x)) - Math.min(...all.map(p => p.x)),
        h = Math.max(...all.map(p => p.y)) - Math.min(...all.map(p => p.y));
      clues.push([0.9, ramp(0.95, 1.6, w / Math.max(h, 1e-3))]);
    }
    if (!hips && shoulders && head) {
      // only the upper body: the line from the shoulders to the head, and how level the shoulders are
      const neck = deg(Math.atan2(Math.abs(head.x - shoulders.x), shoulders.y - head.y)),
        a = pts[L_SH!]!,
        b = pts[R_SH!]!,
        slope = deg(Math.atan2(Math.abs(a.y - b.y), Math.abs(a.x - b.x)));
      clues.push([1.2, ramp(50, 85, neck)], [1, ramp(35, 65, slope)]);
    }
    const sum = clues.reduce((n, c) => n + c[0], 0),
      // The head lower than the hips, and the hips high over the feet: that is bending down. Without the feet under them it is
      // somebody who lies with the head towards a camera that looks down
      under = ankles && hips ? (ankles.y - hips.y) / S : knees && hips ? ((knees.y - hips.y) / S) * 2 : 0.6,
      // legs that point at the camera seem to stand. But hips that are down on the floor are not held up by anything, except when crawling
      sat = hips && this.stood.length ? ramp(0.7, 1.1, (hips.y - middle(this.stood.map(p => p.hip))) / S) : 0,
      held = Math.max(
        this.arms(f.world),
        (1 - sat) * Math.max(this.held(f.world, pts, S), up3 == null ? 0 : ramp(106, 124, up3) * ramp(0.3, 0.9, under)),
      ),
      flat = sum ? clues.reduce((n, c) => n + c[0] * c[1], 0) / sum : 0,
      // bending over and crawling are flat too, but there the legs hold the body up
      lie = flat * (1 - 0.7 * held);
    this.lying = this.lying ? lie > 0.42 : lie > 0.56;
    const back = up3 != null && up2 != null ? up3 * (0.5 + foreshort / 2) + up2 * (0.5 - foreshort / 2) : (up3 ?? up2),
      tilt = Math.round(back ?? 0);
    const lowHead = !!(head && hips && hips.y - head.y < 0.35 * S),
      seated = !!(hips && knees && (knees.y - hips.y) / S < 0.45) || !!(hips && ankles && (ankles.y - hips.y) / S < 0.85);
    this.last = {
      bent: tilt >= 28 || lowHead || (!hips && this.slumped(head, shoulders, S)),
      x: (head ?? shoulders ?? hips)!.x / f.aspect,
    };
    if (this.last.bent) {
      this.bentAt ||= t;
      this.bentEnd = t;
    } else if (t - this.bentEnd > 600 + this.gap * 1000) this.bentAt = 0;
    const pose: Pose = this.lying ? 'down' : lowHead || tilt > 45 ? 'bend' : seated ? 'sit' : 'up';

    /* ---------- a quick drop ---------- */
    const chest = shoulders ?? head;
    this.past.push({
      t,
      head: head ? head.y / S : null,
      chest: chest ? chest.y / S : null,
      hip: hips ? hips.y / S : null,
      legs: hips && ankles ? (ankles.y - hips.y) / S : null,
      tilt: back,
      lie,
      pts,
    });
    while (this.past.length && t - this.past[0]!.t > Math.max(5000, this.gap * 6000)) this.past.shift();
    if (tilt < 35 && lie < 0.35) {
      const low = [27, 28, 29, 30, 31, 32].map(i => pts[i]).filter((q): q is P => !!q);
      if (low.length > 1 && hips) this.stood.push({ t, feet: Math.max(...low.map(q => q.y)), hip: hips.y });
    }
    while (this.stood.length && t - this.stood[0]!.t > 8000) this.stood.shift();
    const fell = this.falling(t),
      sunk = this.downAt && t - this.downAt < 3500 ? this.wentDown(t) : 0,
      off = this.downAt ? this.rolledOff(t) : 0;
    fell.sure = Math.max(fell.sure, sunk, off);
    if (fell.sure > K.sure && (!this.drop || fell.sure > this.drop.sure)) {
      if (off > K.sure && !this.drop) this.downAt = t;
      this.drop = { t, ...fell };
    }
    if (this.drop && t - this.drop.t > 7000) this.drop = null;

    /* ---------- moving or still ---------- */
    const motion = this.motion(t, S);
    // the reader trembles now and then, also on somebody who does not move. Moving is moving for about a second
    const dt = Math.min(1.2, this.gap),
      limit = this.slow ? 0.14 : 0.1;
    if (motion == null || motion <= limit) this.busy = Math.max(0, this.busy - dt * 1.1);
    else this.busy = Math.min(1.6, this.busy + dt * (motion > 0.3 ? 2 : 1));
    if (this.busy > 1) this.stillAt = 0;
    else if (motion != null && motion <= limit) this.stillAt ||= t;
    const still = this.stillAt ? (t - this.stillAt) / 1000 : 0;

    // after a clear tumble a body that points at the camera counts as down too, even if it looks as if it leans
    const low = this.lying || (held < 0.5 && (tilt > 58 || (!!this.drop && lie > 0.36)));
    if (low) this.downAt ||= t;
    else {
      const recent = this.past.filter(p => t - p.t < Math.max(1600, this.gap * 2200));
      if (recent.length > (this.slow ? 1 : 3) && recent.filter(p => p.lie > 0.36).length / recent.length < 0.35) {
        this.downAt = 0;
        // up again after a tumble: nothing to worry about
        if (this.drop && t - this.drop.t > 1200 && (pose === 'up' || pose === 'sit')) this.drop = null;
      }
    }
    const down = this.downAt ? (t - this.downAt) / 1000 : 0;

    const score =
      (this.drop ? 0.2 + 0.3 * this.drop.sure : 0) + 0.3 * ramp(0, K.hold, down) + (lowHead && low ? 0.08 : 0) + 0.12 * ramp(1, 4, still);
    const info: Partial<BodyReading> = { pose, view, points, tilt, still, score: clamp(score) };
    // the picture of how they stood is needed for this, and that is only kept for a few seconds
    if (!low) this.cushion = null;
    else if (t - this.downAt < 2000) this.cushion = this.soft(t, S);
    // they rolled off it
    else if (this.cushion != null) {
      const v = this.past.filter(p => t - p.t < Math.max(500, this.gap * 2500) && p.hip != null).map(p => p.hip!);
      if (v.length > 1 && middle(v) - this.cushion > 0.45) this.cushion = null;
    }
    this.last.low = low && this.cushion == null;
    if (quiet) return say(null, 'resting', info);

    if (this.drop && this.downAt && this.downAt - this.drop.t < 1600 + this.gap * 1000 && this.cushion == null && this.flat(t)) {
      // rolling about and playing on the floor gets more time than lying where they landed
      const busy = motion != null && motion > 0.3;
      if (down >= K.hold * (busy ? 2.6 : 1)) return say('fall', 'a quick drop, then lying down', info);
    }
    if (low && down > 6 && still > K.still * this.patience) return say('still', 'lying without moving', info);
    if (!low && still > K.slump * this.patience && this.slumped(head, shoulders, S))
      return say('slump', 'slumped over without moving', info);
    return say(null, '', info);
  }

  /** Nobody can be seen in this frame. */
  private lost(
    t: number,
    K: (typeof CARE)[Care],
    say: (d: Danger | null, why: string, r?: Partial<BodyReading>) => BodyReading,
    quiet: boolean,
    points: number,
    stir: number,
  ): BodyReading {
    if (!this.lostAt) {
      this.lostAt = t;
      this.sank = this.sinking(t);
      this.bent = !!this.bentAt && !!this.last && this.last.x > 0.14 && this.last.x < 0.86;
      // folding over slowly is something else
      this.vanished = !(this.bentAt && t - this.bentAt > 450 + this.gap * 1000) && this.gone(t);
      this.calmAt = t;
    }
    if (stir > 0.03) this.calmAt = t;
    const gone = (t - this.lostAt) / 1000;
    // one missed frame is not somebody leaving
    if (gone > 0.8 + this.gap * 2) this.stillAt = 0;
    if (quiet) return say(null, 'resting', { points });
    // somebody on the floor is hard to read, the points come and go. They went down and have not been seen upright since
    if (this.drop && this.downAt && this.last?.low && (t - this.downAt) / 1000 >= K.hold * 1.6)
      return say('fall', 'a quick drop, then hard to see on the floor', { points, score: 0.8 });
    // a fast drop and then nobody: they may be on the floor below the picture
    if (this.sank && gone >= K.hold * 1.7) {
      this.sank = false;
      return say('fall', 'dropped out of the picture', { points, score: 0.8 });
    }
    // Nobody walks away without being seen on the way. They sat or stood there, were gone, and nothing has moved since
    if (this.vanished && t - this.calmAt > Math.max(5000, K.hold * 2300)) {
      this.vanished = false;
      return say('fall', 'gone from one moment to the next', { points, score: 0.6 });
    }
    // folded over a table or their knees, a child is hard to read. They bent down, did not walk out, and nothing moves
    if (this.bent && t - this.calmAt > K.slump * this.patience * 1000) {
      this.bent = false;
      return say('slump', 'bent over and nothing has moved since', { points, still: (t - this.calmAt) / 1000, score: 0.6 });
    }
    if (this.away && this.everSeen && gone > this.away) {
      this.everSeen = false;
      return say('away', 'left the picture', { points, score: 0.5 });
    }
    return say(null, '', { points });
  }

  /** Did they stay at one place, well inside the picture, until they could not be seen any more? Whoever walks away moves to the
      side with the head as high as before; whoever falls to the side goes down on the way. */
  private gone(t: number): boolean {
    const list = this.past
        .filter(p => p.head != null)
        .map(p => {
          const v = p.pts.slice(0, 13).filter((q): q is P => !!q);
          return { t: p.t, y: p.head!, x: v.length > 2 ? middle(v.map(q => q.x)) / this.size : NaN };
        })
        .filter(p => !Number.isNaN(p.x)),
      long = list.filter(p => t - p.t > 1300 && t - p.t < 2800),
      end = list[list.length - 1];
    if (!end || t - end.t > 400 + this.gap * 1500 || long.length < 2) return false;
    const side = Math.abs(middle(long.map(p => p.x)) - end.x),
      down = end.y - middle(long.map(p => p.y));
    return (side < 0.35 && !!this.last && Math.abs(this.last.x - 0.5) < 0.35) || (side < 3 && down > 0.42 && down > side * 0.3);
  }

  /** Were they on the way down, and not out of the side, when they were last seen? */
  private sinking(t: number): boolean {
    if (this.drop && t - this.drop.t < 1100) return true;
    const list = this.past.filter(p => t - p.t < 700 && p.head != null);
    if (list.length < 3) return false;
    const end = list[list.length - 1]!,
      top = list.reduce((a, p) => (p.head! < a.head! ? p : a)),
      side = (p: Past): number =>
        middle(
          p.pts
            .slice(0, 13)
            .filter((q): q is P => !!q)
            .map(q => q.x),
        ) / this.size,
      dt = (end.t - top.t) / 1000,
      down = end.head! - top.head!,
      tipped = (end.tilt ?? 0) - (top.tilt ?? 0);
    if (dt < 0.05) return false;
    // somebody who runs or skips out of the picture goes up and down as well
    const from = this.past.find(p => t - p.t < 1200 && p.head != null)!,
      run = Math.abs(side(end) - side(from)) / Math.max(0.3, (end.t - from.t) / 1000) > 2.2 && Math.abs(side(top) - side(from)) > 0.5;
    if (run && down < 0.7) return false;
    return (down > 0.28 && down / dt > 1.9 && Math.abs(side(end) - side(top)) < down * 2.6) || (tipped > 26 && down > 0.1);
  }

  /** Degrees between upright and the line from `low` to `high`, in the room and not in the picture. */
  private angle(w: Dot[] | null | undefined, high: [number, number], low: [number, number]): number | null {
    if (!w) return null;
    if (![...high, ...low].every(i => w[i] && (w[i]!.visibility ?? 1) > 0.5)) return null;
    const m = ([a, b]: [number, number]): V3 => [(w[a]!.x + w[b]!.x) / 2, (w[a]!.y + w[b]!.y) / 2, ((w[a]!.z ?? 0) + (w[b]!.z ?? 0)) / 2],
      s = m(high),
      h = m(low),
      v: V3 = [s[0] - h[0], s[1] - h[1], s[2] - h[2]],
      n = Math.hypot(...v);
    if (n < 0.08) return null;
    const u: V3 = [v[0] / n, v[1] / n, v[2] / n],
      base = this.upright ?? [0, -1, 0],
      a = deg(Math.acos(clamp(u[0] * base[0] + u[1] * base[1] + u[2] * base[2], -1, 1)));
    // learn slowly how this camera sees an upright child, but never further than a tilted laptop lid
    if (!this.lying && !this.drop && -u[1] > 0.82) {
      const b = this.upright ?? u,
        k = 0.02,
        q: V3 = [b[0] + (u[0] - b[0]) * k, b[1] + (u[1] - b[1]) * k, b[2] + (u[2] - b[2]) * k],
        l = Math.hypot(...q);
      this.upright = [q[0] / l, q[1] / l, q[2] / l];
    }
    return a;
  }

  /** 0 to 1: the hips are off the floor, on the feet or on the knees. A bent child often hides one leg behind the arms, so each leg counts by itself. */
  private held(w: Dot[] | null | undefined, pts: (P | null)[], S: number): number {
    if (!w) return 0;
    const up = this.upright ?? [0, -1, 0];
    let best = 0;
    for (const [hip, joint, long] of [
      [L_HIP!, L_KNEE!, 1],
      [R_HIP!, R_KNEE!, 1],
      [L_HIP!, L_ANKLE!, 1.8],
      [R_HIP!, R_ANKLE!, 1.8],
    ] as const) {
      const a = w[hip],
        b = w[joint],
        p = pts[hip],
        q = pts[joint];
      if (!a || !b || !p || !q) continue;
      const v = [a.x - b.x, a.y - b.y, (a.z ?? 0) - (b.z ?? 0)],
        n = Math.hypot(v[0]!, v[1]!, v[2]!) || 1,
        lean = deg(Math.acos(clamp((v[0]! * up[0] + v[1]! * up[1] + v[2]! * up[2]) / n, -1, 1)));
      best = Math.max(best, ramp(62, 32, lean) * ramp(0.25, 0.55, (q.y - p.y) / S / long));
    }
    return best;
  }

  /** Where the head and the hips are now, and 0 to 1 how flat the back is. One picture that was read wrongly does not count. */
  private place(t: number): { head: number; hip: number; flat: number } | null {
    const last = this.past.filter(p => t - p.t < Math.max(400, this.gap * 2200)),
      y = (k: 'head' | 'hip' | 'tilt'): number | null => {
        const v = last.map(p => p[k]).filter((q): q is number => q != null);
        return v.length ? middle(v) : null;
      },
      head = y('head'),
      hip = y('hip'),
      tilt = y('tilt');
    // somebody who sits on the floor and bends over a drawing leans a lot, but is not flat
    return head == null || hip == null || tilt == null ? null : { head, hip, flat: ramp(62, 76, tilt) };
  }

  /** 0 to 1: they went from upright to flat on the floor in one go. People brace themselves, so a real fall is often slower
      than one thinks, but the hips always end near the floor. Whoever lies down on purpose sits first, and on a bed the hips stay up. */
  private wentDown(t: number): number {
    const at = this.place(t);
    if (!at?.flat) return 0;
    const all = this.past.filter(p => p.head != null && p.hip != null),
      // whoever sat on the floor already did not fall down. When the feet are out of the picture nobody can tell
      feet = all.filter(p => p.legs != null).length > 3,
      old = all.filter(p => (p.tilt ?? 90) < 50 && p.lie < 0.5 && (p.legs ?? (feet ? 0 : 1)) > 0.6),
      far = Math.max(0, ...old.map(p => at.head - p.head!)),
      deep = Math.max(0, ...old.map(p => at.hip - p.hip!));
    if (far < 1.1 || deep < 0.3) return 0;
    // from the last moment the hips were still half way up until everything is down
    const up = all.filter(p => at.hip - p.hip! > deep * 0.5).pop()!,
      land = all.find(p => p.t > up.t && p.lie > 0.45 && at.head - p.head! < far * 0.25) ?? all[all.length - 1]!;
    return ramp(1.1, 1.8, far) * ramp(0.3, 0.6, deep) * ramp(2.4, 1.2, (land.t - up.t) / 1000) * at.flat;
  }

  /** 0 to 1: out of the bed or off the sofa. They were flat before and are flat now, and all of the body went down together. */
  private rolledOff(t: number): number {
    const at = this.place(t);
    if (!at?.flat) return 0;
    const lay = this.past.filter(p => p.lie > 0.5 && p.head != null && p.hip != null && t - p.t > 300 && t - p.t < 1100 + this.gap * 2000);
    // more than one picture has to show them up there
    const by = lay.map(p => Math.min(at.head - p.head!, at.hip - p.hip!)).sort((x, y) => y - x);
    return by.length < 2 ? 0 : ramp(0.5, 0.85, by[Math.min(by.length - 1, this.slow ? 1 : 2)]!) * at.flat;
  }

  /** Really flat, and not somebody who sits on the floor and leans over a drawing. */
  private flat(t: number): boolean {
    const v = this.past.filter(p => t - p.t < Math.max(1200, this.gap * 3500) && p.tilt != null).map(p => p.tilt!);
    return !v.length || middle(v) > 70;
  }

  /** They landed on something high, like a bed or a sofa: the hips hardly went down and are far above the place where the feet stood. */
  private soft(t: number, S: number): number | null {
    if (!this.stood.length) return null;
    const hip = this.past.filter(p => t - p.t < 1200 && p.hip != null).map(p => p.hip!),
      before = this.past.filter(p => p.hip != null && (p.tilt ?? 90) < 40).map(p => p.hip!);
    if (!hip.length || !before.length) return null;
    const now = middle(hip),
      high = middle(this.stood.map(p => p.feet)) / S - now;
    return high > 1.05 || (high > 0.8 && now - Math.min(...before) < 0.6) ? now : null;
  }

  /** 0 to 1: the hands carry the chest, as in crawling and push-ups. Somebody who lies has the shoulders close to the floor. */
  private arms(w: Dot[] | null | undefined): number {
    if (!w) return 0;
    const up = this.upright ?? [0, -1, 0],
      over = (a: Dot, b: Dot): number => (a.x - b.x) * up[0] + (a.y - b.y) * up[1] + ((a.z ?? 0) - (b.z ?? 0)) * up[2],
      ok = (i: number): boolean => !!w[i] && (w[i]!.visibility ?? 1) > 0.5;
    if (![L_SH!, R_SH!, L_HIP!, R_HIP!].every(ok)) return 0;
    const back = Math.hypot(
      (w[L_SH!]!.x + w[R_SH!]!.x - w[L_HIP!]!.x - w[R_HIP!]!.x) / 2,
      (w[L_SH!]!.y + w[R_SH!]!.y - w[L_HIP!]!.y - w[R_HIP!]!.y) / 2,
      ((w[L_SH!]!.z ?? 0) + (w[R_SH!]!.z ?? 0) - (w[L_HIP!]!.z ?? 0) - (w[R_HIP!]!.z ?? 0)) / 2,
    );
    const high = Math.max(...[[L_SH!, 15] as const, [R_SH!, 16] as const].map(([s, h]) => (ok(h) ? over(w[s]!, w[h]!) : 0)));
    return ramp(0.66, 0.85, high / (back || 1));
  }

  /** The quickest drop of the head and chest in the last second or so. */
  private falling(t: number): Tumble {
    const slow = this.slow,
      span = slow ? Math.max(1300, this.gap * 1600) : 1300,
      list = this.past.filter(p => t - p.t <= span);
    /** three frames make one point, so a single bad frame is not a fall. With few pictures every one counts */
    const calm = (get: (p: Past) => number | null): { t: number; y: number }[] => {
      const l = list.filter(p => get(p) != null);
      if (slow) return l.map(p => ({ t: p.t, y: get(p)! }));
      return l.map((p, i) => ({ t: p.t, y: middle(l.slice(Math.max(0, i - 1), i + 2).map(q => get(q)!)) }));
    };
    const quick = (v: { t: number; y: number }[]): { far: number; fast: number } => {
      if (v.length < (slow ? 2 : 3)) return { far: 0, fast: 0 };
      const end = v[v.length - 1]!.y;
      let far = 0,
        from = 0,
        fast = 0;
      v.forEach((p, i) => {
        if (end - p.y > far) {
          far = end - p.y;
          from = i;
        }
      });
      for (let i = from; i < v.length - 1; i++)
        for (let j = i + 1; j < v.length; j++) {
          const dt = (v[j]!.t - v[i]!.t) / 1000;
          if (dt >= 0.18 && (slow || dt <= 0.45)) fast = Math.max(fast, (v[j]!.y - v[i]!.y) / dt);
        }
      return { far, fast };
    };
    const h = quick(calm(p => p.head)),
      c = quick(calm(p => p.chest)),
      tip = quick(calm(p => p.tilt)).fast,
      // a nod moves only the head; a fall takes the chest along
      far = Math.min(h.far || c.far, c.far * 1.6),
      fast = Math.min(h.fast || c.fast, c.fast * 1.8);
    // the time between two pictures hides how quick the quickest part was
    const k = clamp((this.gap - 0.3) / 0.7),
      quickness = ramp(1.6 - 0.6 * k, 4.4 - 2.2 * k, fast),
      tipping = ramp(90 - 48 * k, 240 - 152 * k, tip);
    return { far, fast, tip, sure: ramp(0.6, 1.4, far) * (0.55 * quickness + 0.45 * tipping) };
  }

  /** How much the body moved in the last second or so, in child sizes: going somewhere, or waving and rocking on the spot. */
  private motion(t: number, S: number): number | null {
    const g = this.gap * 1000,
      few = this.slow,
      now = few ? this.past.slice(-1) : this.past.filter(p => t - p.t < 550),
      old = few ? this.past.slice(-3, -1) : this.past.filter(p => t - p.t >= 900 && t - p.t < 1600),
      last = this.past.filter(p => t - p.t < Math.max(1100, g * 2.5));
    if (now.length < (few ? 1 : 2) || old.length < (few ? 1 : 2)) return null;
    const go: number[] = [],
      shake: number[] = [];
    for (let i = 0; i < 33; i++) {
      const a = spot(now, i, few ? 1 : 2),
        b = spot(old, i, few ? 1 : 2),
        c = spot(last, i);
      if (a && b) go.push(Math.hypot(a.x - b.x, a.y - b.y) / S);
      if (c) shake.push((1.4 * middle(last.filter(p => p.pts[i]).map(p => Math.hypot(p.pts[i]!.x - c.x, p.pts[i]!.y - c.y)))) / S);
    }
    if (go.length < 4) return null;
    // hands that play count, a single flickering point does not
    const high = (v: number[]): number => v.sort((x, y) => x - y)[Math.floor(v.length * 0.8)] ?? 0;
    return Math.max(high(go), high(shake) - (few ? 0.08 : 0.05));
  }

  /** The head has sunk onto the chest or to one side. */
  private slumped(head: P | null, shoulders: P | null, S: number): boolean {
    if (!head || !shoulders) return false;
    return (shoulders.y - head.y) / S < 0.12;
  }

  private spread(f: P[]): number {
    const x = f.map(p => p.x),
      y = f.map(p => p.y);
    return Math.max(Math.max(...x) - Math.min(...x), Math.max(...y) - Math.min(...y));
  }
}
