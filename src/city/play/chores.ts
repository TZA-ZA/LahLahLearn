/* Runs the skills for real life: shows where to go, moves the hands, changes the home, and asks why. */
import { Vector3 } from 'three-now';
import type { Indoors } from '../home/indoors';
import { Loose } from '../home/loose';
import { toHome, toTown } from '../home/plan';
import { type Ask, type Lay, Run, type Skill, SKILLS, type Step } from '../home/skills';
import type { Indoor } from '../town/build';
import type { P3 } from '../people/pose';
import type { Someone } from '../people/crowd';
import { say3 } from '../ui/words';
import type { Me } from './me';
import type { CityScene } from './scene';

export interface ChoreHost {
  readonly s: CityScene;
  readonly me3: Me;
  readonly sound: {
    water(long?: number): void;
    sizzle(): void;
    knock(): void;
    alarm(): void;
    tap(): void;
    right(): void;
    loop(name: string, level: number, a?: number): void;
  };
  tell(text: string, secs?: number): void;
  /** a question; `wrong` is called for every wrong answer, `right` once at the end */
  ask(skill: Skill, a: Ask, at: { i: number; n: number }, wrong: () => void, right: () => void): void;
  /** all steps are done */
  learnt(run: Run): void;
}

export class Chores {
  run: Run | null = null;
  readonly loose: Loose;
  /** where the skill happens */
  home: Indoor | null = null;
  private held: string | null = null;
  private lying = new Map<string, Lay>();
  private working = false;
  private state = { tap: 0, stove: 0, smoke: 0, washer: 0 };
  private drip = 0;
  private fx: Step['fx'] | null = null;
  private wait = 0;
  constructor(
    private readonly g: ChoreHost,
    private readonly indoors: Indoors,
    /** the grown-up in the kitchen */
    readonly grandma: Someone,
  ) {
    this.loose = new Loose(g.s.stage, g.s.things);
  }
  get step(): Step | null {
    return this.run?.step ?? null;
  }
  /** the place in the town where the next step happens */
  spot(): { x: number; y: number; z: number } | null {
    const s = this.step;
    if (!s || !this.home) return null;
    const [x, z] = toTown(this.home, s.at[0], s.at[1]);
    return { x, y: this.home.y, z };
  }
  get text(): string | null {
    const s = this.step;
    return s ? say3(s.do) : null;
  }

  start(skill: Skill, home: Indoor): void {
    this.stop();
    this.run = new Run(skill);
    this.home = home;
    this.lying = new Map(Object.entries(skill.things));
    this.state = { tap: skill.id === 'save' ? 1 : 0, stove: 0, smoke: 0, washer: 0 };
    this.indoors.lamps = skill.id === 'save' ? 1 : null;
    this.indoors.shut = skill.id === 'door';
    if (skill.id === 'bed') this.indoors.neat = false;
    if (skill.id === 'door') this.g.sound.knock();
    this.loose.forget();
    this.wait = 0;
  }
  stop(): void {
    this.run = null;
    this.held = null;
    this.lying.clear();
    this.state = { tap: 0, stove: 0, smoke: 0, washer: 0 };
    this.indoors.lamps = null;
    this.indoors.shut = false;
    this.fx = null;
    this.working = false;
    this.g.sound.loop('tyre', 0);
  }
  /** is the child near enough for the next step? */
  near(x: number, z: number): boolean {
    const p = this.spot();
    return !!p && !this.working && Math.hypot(p.x - x, p.z - z) < (this.home && Math.abs(toHome(this.home, p.x, p.z)[1]) > 6 ? 2.2 : 1.05);
  }
  /** the best skill to begin at this spot: one that is new, or the one with the fewest stars */
  here(home: Indoor, x: number, z: number, stars: Readonly<Record<string, number>>): Skill | null {
    const [a, b] = toHome(home, x, z);
    return (
      SKILLS.map((s, i) => ({ s, i, d: Math.hypot(s.steps[0]!.at[0] - a, s.steps[0]!.at[1] - b) }))
        .filter(q => q.d < 0.85)
        .sort((p, q) => (stars[p.s.id] ?? 0) - (stars[q.s.id] ?? 0) || p.i - q.i)[0]?.s ?? null
    );
  }
  go(): void {
    const run = this.run,
      s = this.step;
    if (!run || !s || this.working) return;
    if (s.ask)
      this.g.ask(
        run.skill,
        s.ask,
        { i: run.skill.steps.slice(0, run.i + 1).filter(q => q.ask).length, n: run.asked },
        () => run.miss(),
        () => this.act(run, s),
      );
    else this.act(run, s);
  }
  private act(run: Run, s: Step): void {
    if (this.run !== run || !this.home) return;
    const h = this.home,
      [x, z] = toTown(h, s.at[0], s.at[1]);
    let reach: P3 | null = null;
    if (Array.isArray(s.reach)) {
      const r = s.reach as readonly [number, number, number],
        [rx, rz] = toTown(h, r[0], r[2]);
      reach = [rx, h.y + r[1], rz];
    }
    this.working = true;
    this.g.me3.play({
      x,
      z,
      turn: h.turn + s.at[2],
      reach,
      low: s.low ?? false,
      ...(s.reach === 'mouth' && { face: true }),
      ...(s.hold && { hold: s.hold }),
      ...(s.both && { both: true }),
      ...(s.rub && { rub: s.rub }),
      touch: () => this.touch(s),
      busy: dt => this.during(s, dt),
      end: () => {
        this.fx = null;
        this.working = false;
        if (this.run !== run) return;
        if (s.why) this.g.tell(say3(s.why), 7);
        run.next();
        if (!run.step) {
          this.wait = s.why ? 3.6 : 1.2;
          return;
        }
        this.g.sound.tap();
      },
    });
  }
  private touch(s: Step): void {
    const { state, indoors, g } = this;
    if (s.take) {
      this.held = s.take;
      g.sound.tap();
    }
    if (s.put) {
      this.lying.set(s.put.id, s.put.at);
      if (this.held === s.put.id) this.held = null;
      g.sound.tap();
    }
    for (const [k, v] of Object.entries(s.show ?? {})) {
      if (v) this.lying.set(k, v);
      else this.lying.delete(k);
    }
    const w = s.set ?? {};
    if (w.tap !== undefined) state.tap = w.tap;
    if (w.stove !== undefined) state.stove = w.stove;
    if (w.smoke !== undefined) state.smoke = w.smoke;
    if (w.washer !== undefined) state.washer = w.washer;
    if (w.bed !== undefined) indoors.neat = w.bed === 1;
    if (w.lamp !== undefined) indoors.lamps = w.lamp;
    if (s.with === 'grandma') g.sound.right();
    this.fx = s.fx ?? null;
    if (s.fx === 'sizzle') g.sound.sizzle();
  }
  private during(s: Step, dt: number): void {
    this.fx = s.fx ?? null;
    if ((this.drip -= dt) > 0) return;
    this.drip = 0.42;
    if (s.fx === 'water') this.g.sound.water(0.5);
    else if (s.fx === 'sizzle') this.g.sound.sizzle();
  }

  /** @param high the height of the child */
  update(dt: number, high: number): void {
    const { g, home, state, loose, indoors } = this,
      m = g.me3.m;
    loose.begin();
    this.old(dt);
    if (!this.run || !home) return;
    if (this.wait > 0 && (this.wait -= dt) <= 0) {
      const r = this.run;
      this.stop();
      g.learnt(r);
      return;
    }
    for (const [id, l] of this.lying) if (id !== this.held) loose.lay(id, home, l);
    const sp = g.s.sparks,
      at = (x: number, y: number, z: number): P3 => {
        const [a, b] = toTown(home, x, z);
        return [a, home.y + y, b];
      };
    if (state.tap) {
      loose.lay('stream', home, { t: 'stream', x: 2.15, y: 0.735, z: -4.68 });
      if (!this.fx && (this.drip -= dt) < 0) {
        this.drip = 0.6;
        g.sound.water(0.6);
      }
    }
    if (state.stove) loose.lay('heat', home, { t: 'heat', x: -0.8, y: 0.906, z: -4.5 });
    if (state.stove && this.fx === 'sizzle') sp.from('steam', ...at(-0.95, 0.96, -4.5), 0.07, 0, 0.35, 0, 0.06, 26 * dt);
    if (state.smoke) {
      sp.from('smoke', ...at(-0.9, 1, -4.5), 0.25, 0, 1.1, 0, 0.35, 120 * dt);
      sp.from('smoke', ...at(-1.6, 2.3, -2.6), 1.4, 0, 0, 0, 0.3, 90 * dt);
      if ((this.drip -= dt) < 0) {
        this.drip = 1.5;
        g.sound.alarm();
      }
    }
    if (state.washer) g.sound.loop('tyre', 0.05, 0.25);
    // foam on the hands, or on the brush
    if (this.fx === 'foam' && m.right) {
      const y = m.right[1] + 0.01;
      loose.put('foam', 'foam', m.right[0], y, m.right[2], m.time * 2, this.run.skill.id === 'teeth' ? 0.55 : 1.15);
      if (m.left) loose.put('foam2', 'foam', m.left[0], y, m.left[2], -m.time * 2, 1);
    }
    if (this.held) {
      const l = this.lying.get(this.held) ?? this.run.skill.things[this.held];
      if (l) {
        // carried in front of the body, or wherever the hand is just now
        if (!m.right) {
          const sn = Math.sin(m.turn),
            cs = Math.cos(m.turn),
            wide = ['box', 'pile', 'plate', 'books', 'teddy'].includes(l.t) ? 0 : 0.1,
            y = m.y + high * 0.6;
          m.right = [m.x + sn * 0.24 * high - cs * wide, y, m.z + cs * 0.24 * high + sn * wide];
          if (!wide) {
            m.left = [m.right[0] + cs * 0.1, y, m.right[2] - sn * 0.1];
            m.right = [m.right[0] - cs * 0.1, y, m.right[2] + sn * 0.1];
          }
          m.grip = 0.35;
        }
        const two = m.left ?? m.right,
          c: P3 = [(m.right[0] + two[0]) / 2, (m.right[1] + two[1]) / 2, (m.right[2] + two[2]) / 2];
        this.loose.put('held', l.t, c[0], c[1] - HANG[l.t]!, c[2], m.turn + (l.t === 'brush' ? 1.2 : 0), l.size ?? 1, l.tint);
      }
    }
    if (state.stove === 0 && indoors.now !== home && this.run.skill.id !== 'fire' && indoors.now) this.stop();
  }
  /** the grown-up looks at the child who comes near, and waves when called */
  private old(dt: number): void {
    const { grandma: o, indoors, g } = this,
      h = indoors.now,
      m = o.move,
      me = g.me3.m;
    o.shown = !!h && this.lives(h);
    if (!h || !o.shown) return;
    const [x, z] = toTown(h, 0.36, -3.3);
    m.x = x;
    m.y = h.y;
    m.z = z;
    m.time += dt;
    m.speed = 0;
    const d = Math.hypot(me.x - x, me.z - z),
      base = h.turn - Math.PI / 2,
      to = d < 4 ? Math.atan2(me.x - x, me.z - z) : base,
      a = Math.atan2(Math.sin(to - m.turn), Math.cos(to - m.turn));
    m.turn += a * (1 - Math.exp(-dt * 2.5));
    const call = this.step?.with === 'grandma' && d < 3;
    m.wave += ((call ? 1 : 0) - m.wave) * (1 - Math.exp(-dt * 5));
    o.smile = 0.9;
    o.talk = call ? 1 : 0;
  }
  /** which homes the family is in */
  lives: (h: Indoor) => boolean = h => h.id === 'family';
  /** for the camera */
  look(): Vector3 | null {
    const p = this.spot();
    return p ? new Vector3(p.x, p.y, p.z) : null;
  }
}
/** how far below the hand a thing hangs or stands */
const HANG: Partial<Record<Lay['t'], number>> & Record<string, number> = new Proxy(
  {
    box: 0.12,
    pile: 0.02,
    plate: 0.01,
    books: 0.05,
    teddy: 0.12,
    bag: 0.38,
    bottle: 0.17,
    jar: 0.08,
    mug: 0.05,
    pan: 0.06,
    can2: 0.17,
    egg: 0.02,
    fork: 0.12,
  },
  { get: (o: Record<string, number>, k: string) => o[k] ?? 0.005 },
);
