/* The game: what the child does, what the city answers. It keeps all parts together, one picture after the other. */
import { Mesh, Vector3 } from 'three-now';
import { U } from '../engine/gl';
import { clamp, damp, rng, turn as way } from '../engine/maths';
import type { Boat } from '../move/boat';
import type { Car } from '../move/car';
import { Cloth } from '../move/cloth';
import type { Plane } from '../move/plane';
import { BOATS, CARS } from '../move/shapes';
import { type Body as Block3, CYCLE, Traffic } from '../move/traffic';
import { World } from '../move/world';
import { anyone, type Dress, type Someone } from '../people/crowd';
import { type P3, still } from '../people/pose';
import { DEEP, toHome, toTown } from '../home/plan';
import { type Ask, type Run, type Skill, skill as skillOf, SKILLS } from '../home/skills';
import { Animals } from '../people/animals';
import { Walkers } from '../people/walkers';
import { Synth } from '../sound/synth';
import { hex } from '../town/geo';
import { type Home, type Indoor, type Place, ROUND } from '../town/build';
import { LAKE, LEVEL, PARK, SCHOOL } from '../town/plan';
import { Hud } from '../ui/hud';
import { askStep, learntSheet } from '../ui/skills';
import { clothes, openPhone, mapSheet } from '../ui/phone';
import { homeSheet, needLicence, openPlace, reward, word } from '../ui/places';
import { Sheet } from '../ui/sheet';
import { drawMap, drawSmall } from '../ui/townmap';
import { say3, t, type Word } from '../ui/words';
import type { City, Show } from './api';
import { Block } from './blocks';
import { Eye, type View } from './camera';
import { Chores } from './chores';
import { AXIS, course, type CourseName, FOAM, passed, starsFor } from './courses';
import { Goods } from './goods';
import { Input, type Press } from './input';
import { PAY } from './jobs';
import { type Gate, Marks } from './marks';
import { Me } from './me';
import { kerbNear, type Kind, type Ride, Rides, START } from './rides';
import { crossing, limitAt, redFor, sideOf } from './rules';
import { type CitySave } from './save';
import type { CityScene } from './scene';

export interface Host {
  save: CitySave;
  keep(s: CitySave): void;
  say(text: string, asked?: boolean): void;
  tell(what: string, more?: Record<string, unknown>): void;
  /** where the child was before the city had to start again */
  at: { x: number; z: number; turn: number } | null;
  /** starts the city again with another picture */
  again(): void;
}
interface Spot {
  x: number;
  y: number;
  z: number;
  name: string;
}
const HOURS = { morning: 7.6, noon: 12.4, evening: 18.1, night: 21.5 } as const;
/** one hour of the city takes this many seconds */
const HOUR = 70;

export class Game implements City {
  readonly map: HTMLCanvasElement;
  readonly sound = new Synth();
  readonly save: CitySave;
  readonly sheet: Sheet;
  readonly input: Input;
  readonly me3 = new Me();
  readonly rides: Rides;
  readonly world: World;
  readonly eye: Eye;
  readonly traffic: Traffic;
  readonly walkers: Walkers;
  readonly hud: Hud;
  using: Ride | null = null;
  goalId: string | null = null;
  paused = false;
  held = (): boolean => false;
  /** the clock of the traffic lights */
  clock = 3;
  private readonly marks: Marks;
  private readonly goods: Goods;
  private readonly kid: Someone;
  private readonly flag = new Cloth(12, 8, hex(0xf6f2e6), hex(0xd8362a), 1, 0.25);
  private readonly blocks: Block[];
  private readonly r = rng(Date.now() & 0xffffff);
  private readonly told = new Map<string, number>();
  private shown: Show = null;
  private showRide: Ride | null = null;
  private spin = 0;
  private hour: number;
  private mood = { clouds: 0.42, rain: 0, mist: 0, storm: 0, wind: 0.55 };
  private moodLeft = 110;
  private run: { name: CourseName; gates: Gate[]; i: number; faults: number; was: Set<string> } | null = null;
  private round: {
    name: 'post' | 'park';
    list: Spot[];
    i: number;
    litter: { x: number; y: number; z: number; kind: number }[];
    all: number;
    got: number | null;
  } | null = null;
  private last = 0.016;
  private inCross = false;
  private stood = 0;
  private wrong = 0;
  private kind = 0;
  private flown = 0;
  private lever = 0;
  private hide = 0;
  private seen = 0;
  private readonly animals: Animals;
  private readonly chores: Chores;
  /** a skill that starts as soon as the child is at home */
  private wish: string | null = null;
  private offer: { text: string; icon: string; go: () => void } | null = null;
  private slowMap = 0;

  constructor(
    readonly s: CityScene,
    private readonly host: Host,
    view: HTMLElement,
    ui: HTMLElement,
  ) {
    this.save = host.save;
    const special = [...s.town.places.map(p => [p.x, p.z] as const), ...s.town.homes.map(p => p.car), [START.car.x, START.car.z] as const],
      parked = s.town.parked.filter(p => special.every(q => Math.hypot(q[0] - p.x, q[1] - p.z) > 9)),
      stand = parked.map(p => {
        const ew = Math.abs(Math.sin(p.turn)) > 0.5;
        return {
          x0: p.x - (ew ? 2.2 : 0.9),
          x1: p.x + (ew ? 2.2 : 0.9),
          z0: p.z - (ew ? 0.9 : 2.2),
          z1: p.z + (ew ? 0.9 : 2.2),
          y0: LEVEL,
          y1: LEVEL + 1.5,
        };
      });
    const posts = Object.entries(ROUND).flatMap(([k, r]) =>
      (s.town.props.get(k as keyof typeof ROUND) ?? []).map(p => ({ x: p.x, y: p.y, z: p.z, r })),
    );
    this.world = new World(
      s.land,
      [...s.town.solids.filter(q => !q.hollow), ...stand, ...s.indoors.solids],
      [...s.trees.trunks(), ...posts],
      s.town.indoors,
    );
    this.rides = new Rides(s, this.world, parked);
    this.eye = new Eye(s.cam, this.world);
    this.traffic = new Traffic(s.q.cars);
    this.walkers = new Walkers(s.crowd, s.q.people);
    const den = s.town.indoors.find(h => h.id === 'family')!,
      [dx, dz] = toTown(den, -1.5, 8.6);
    this.animals = new Animals(
      s.stage,
      s.things,
      this.world,
      { x: dx, z: dz, r: 4 },
      { x: PARK.x1 - 42, z: PARK.z1 - 24, r: 6.5 },
      s.q.name === 'light' ? 6 : 14,
    );
    this.marks = new Marks(s.stage.clear, s.town.props.get('signal') ?? []);
    this.goods = new Goods(s);
    this.blocks = FOAM.map(([x, z], i) => new Block(s.stage, x, z, hex([0xe8743b, 0x2f8fc4, 0xf0b429, 0x4a9d62][i % 4]!), 90 + i));
    s.stage.add(this.flag.mesh as Mesh<never, never>, this.flag.shade, false);
    this.kid = s.crowd.add(this.save.dress ?? { ...anyone(0.31, true), look: 'girl', hair: 'pony' }, this.me3.m);
    this.me3.body = this.kid.body;
    this.chores = new Chores(
      this,
      s.indoors,
      s.crowd.add(
        {
          look: 'woman',
          hair: 'scarf',
          skin: hex(0xc98d5e),
          hairColor: hex(0x7a5a86),
          shirt: hex(0xb9a6c9),
          trousers: hex(0x4d3f63),
          print: 0,
          bag: false,
        },
        still(0.7),
      ),
    );
    this.chores.lives = h => this.mine(h);
    s.indoors.creak = () => this.sound.door();
    this.map = drawMap(s.land, s.town);
    this.input = new Input(
      view,
      p => this.press(p),
      () => this.sound.start(),
      () => this.sheet.open,
    );
    this.sheet = new Sheet(
      () => {
        this.show(null);
        this.host.tell('quiet');
        document.documentElement.classList.remove('sheet-open');
        view.focus({ preventScroll: true });
      },
      () => this.sound.tap(),
    );
    this.hud = new Hud(
      this.input,
      p => this.press(p),
      () => this.open('map'),
    );
    ui.append(this.hud.root, this.sheet.root);
    this.hour = this.save.hour;
    for (const b of this.save.boats) this.rides.boat(b);
    const home = s.town.homes.find(h => h.id === (this.save.home || 'family')),
      den2 = s.town.indoors.find(h => h.id === home?.id),
      // on the path in front of the own door, looking at it
      [hx, hz] = den2 ? toTown(den2, 0, DEEP / 2 + 5) : [0, 0],
      at = den2 ? { ...this.world.foot(hx, hz), turn: den2.turn + Math.PI } : START.foot,
      car = this.save.cars[0];
    this.me3.place(at.x, this.world.floor(at.x, at.z).y, at.z, at.turn);
    if (car)
      this.carTo(
        car.kind,
        car.paint,
        home ? { x: home.car[0], z: home.car[1], turn: this.kerbTurn(home.car[0], home.car[1]) } : (kerbNear(at.x, at.z) ?? START.car),
      );
    this.eye.yaw = at.turn;
    if (host.at) {
      // the city was started again in the middle of the game
      const { x, z, turn } = host.at;
      this.me3.place(x, this.world.floor(x, z).y, z, turn);
      this.eye.yaw = turn;
    }
    this.set();
  }
  private kerbTurn(x: number, z: number): number {
    return kerbNear(x, z, 14)?.turn ?? 0;
  }

  // ------------------------------------------------------------------------------------------ what screens may ask
  get town() {
    return this.s.town;
  }
  me(): { x: number; z: number } {
    return this.using ? this.using.body : this.me3.m;
  }
  keep(): void {
    this.save.hour = Math.round(this.hour * 10) / 10;
    this.host.keep(this.save);
  }
  earn(n: number): void {
    this.save.coins += n;
    this.sound.coin();
    this.keep();
    const m = this.me3.m;
    this.s.sparks.from('party', m.x, m.y + 1.4, m.z, 0.4, 0, 3.4, 0, 1.6, 60);
  }
  pay(n: number): boolean {
    if (this.save.coins < n) return false;
    this.save.coins -= n;
    this.sound.coin();
    this.keep();
    return true;
  }
  show(what: Show): void {
    if (this.showRide) {
      this.rides.drop(this.showRide);
      this.showRide = null;
    }
    this.shown = what;
    this.eye.jump();
    if (what?.what === 'car') {
      const p = this.place('cars');
      this.showRide = this.rides.car(what.kind, what.paint, { x: p.x - 13, z: p.z + 2.2, turn: 0.9 }, false);
    } else if (what?.what === 'boat') this.showRide = this.rides.boat(what.kind, false);
    this.s.frame.fresh();
  }
  way(id: string | null): void {
    this.goalId = id;
  }
  bus(id: string): void {
    const p = this.spot(id);
    if (!p) return;
    if (this.save.coins >= 2) this.pay(2);
    this.leave();
    const g = this.stand(p);
    this.fade(() => {
      this.me3.place(g.x, this.world.floor(g.x, g.z).y, g.z, g.turn);
      this.eye.yaw = g.turn;
      this.eye.jump();
      this.s.frame.fresh();
    });
  }
  /** a place in front of a door, looking at it */
  private stand(p: { x: number; z: number; turn: number }): { x: number; z: number; turn: number } {
    const x = p.x + Math.sin(p.turn) * 2.6,
      z = p.z + Math.cos(p.turn) * 2.6,
      q = this.world.foot(x, z);
    // the airfield is one big apron: there one stands where one is
    return { ...(Math.hypot(q.x - x, q.z - z) < 5 ? q : { x, z }), turn: p.turn + Math.PI };
  }
  course(name: CourseName): void {
    this.stop();
    const g = course(name);
    if (name === 'drive') g.forEach((q, i) => (q.turn = AXIS[i]!));
    this.run = { name, gates: g, i: 0, faults: 0, was: new Set() };
    this.goalId = null;
    // the borrowed one waits at its place
    const r = this.rides.all.find(q => !q.mine && q.what === this.runKind)!;
    if (r !== this.using) this.rides.home(r);
    this.hud.tell(t(name === 'drive' ? 'practiceCar' : name === 'boat' ? 'practiceBoat' : 'practicePlane'));
  }
  private get runKind(): Kind {
    return this.run?.name === 'boat' ? 'boat' : this.run?.name === 'fly' ? 'plane' : 'car';
  }
  job(name: 'post' | 'park'): void {
    this.stop();
    this.goalId = null;
    if (name === 'post') {
      const from = this.place('post'),
        all: Spot[] = [
          ...this.town.homes.filter(h => h.id !== 'hill').map(h => ({ x: h.x, z: h.z, y: 0, name: word(h.id) })),
          ...this.town.places
            .filter(p => ['bakery', 'market', 'library', 'clinic', 'bank', 'homes', 'fire'].includes(p.id))
            .map(p => ({ x: p.x, z: p.z, y: 0, name: word(p.id) })),
        ].map(p => ({ ...p, y: this.world.floor(p.x, p.z).y })),
        far = (p: Spot) => Math.hypot(p.x - from.x, p.z - from.z),
        near = all
          .filter(p => far(p) > 60 && far(p) < 430)
          .sort(() => this.r() - 0.5)
          .slice(0, 3);
      this.round = { name, list: near.sort((a, b) => far(a) - far(b)), i: 0, litter: [], all: 3, got: null };
    } else {
      const litter = Array.from({ length: 8 }, (_, i) => {
        const g = ((i + this.r() * 0.6) / 8) * Math.PI * 2,
          k = 1.12 + this.r() * 0.16,
          q = { x: LAKE.x + Math.cos(g) * 82 * k, z: LAKE.z + Math.sin(g) * 58 * k };
        this.world.push(q, 0.8, LEVEL, LEVEL + 1);
        return { ...q, y: this.world.floor(q.x, q.z).y, kind: i % 3 };
      });
      this.round = { name, list: [], i: 0, litter, all: 8, got: null };
    }
    this.hud.tell(this.busy!);
  }
  // ------------------------------------------------------------------------------------------ skills at home
  private mine(h: Indoor): boolean {
    return h.id === 'family' || this.save.homes.includes(h.id);
  }
  /** the own home in which the child stands now */
  private get inside(): Indoor | null {
    const i = this.s.indoors;
    return !this.using && i.within && i.now && this.mine(i.now) ? i.now : null;
  }
  skill(id: string): void {
    const k = skillOf(id);
    if (!k) return;
    this.stop();
    this.goalId = null;
    const h = this.inside;
    if (h) return this.begin(k, h);
    this.wish = id;
    this.tell(t('goHomeFirst'), 6);
  }
  private begin(k: Skill, h: Indoor): void {
    this.wish = null;
    this.stop();
    this.chores.start(k, h);
    this.tell(`${say3(k.name)}. ${this.chores.text ?? ''}`, 6);
  }
  ask(k: Skill, a: Ask, at: { i: number; n: number }, wrong: () => void, right: () => void): void {
    this.input.release();
    document.documentElement.classList.add('sheet-open');
    this.hud.hush();
    this.sheet.start(askStep(this, k, a, at, wrong, right));
  }
  learnt(r: Run): void {
    this.finish(learntSheet(this, r));
  }
  /** the skill to learn next: new ones first */
  private get nextSkill(): Skill | null {
    return SKILLS.find(k => !this.save.skills[k.id]) ?? null;
  }
  get riding(): boolean {
    return !!this.using;
  }
  get busy(): string | null {
    const k = this.chores.run?.skill;
    if (k) return say3(k.name);
    const r = this.round,
      c = this.run;
    if (r?.name === 'post') return t('parcel', { a: r.i + 1, b: r.all, x: r.list[r.i]?.name ?? '' });
    if (r) return t('litter', { a: r.all - r.litter.length, b: r.all });
    if (c) return t(c.name === 'fly' ? 'ring' : 'gate', { a: c.i + 1, b: c.gates.length });
    return null;
  }
  stop(): void {
    this.run = this.round = null;
    this.wish = null;
    this.chores.stop();
    this.marks.gates(null, null);
  }
  sleep(): void {
    this.fade(() => {
      this.hour = 7.5;
      this.s.indoors.neat = false;
      this.hud.tell(t('slept'));
      this.keep();
    });
  }
  bring(kind: string): boolean {
    const c = this.save.cars.find(q => q.kind === kind),
      m = this.me(),
      k = kerbNear(m.x, m.z);
    if (!c || !k || this.using) return false;
    for (let i = 0; i < 12; i++) {
      // along the kerb until there is a free place
      const d = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 3,
        q = { ...k, x: k.x + Math.sin(k.turn) * d, z: k.z + Math.cos(k.turn) * d };
      if (
        this.rides.cars.some(p => Math.hypot(p.x - q.x, p.z - q.z) < 5.4) ||
        this.rides.all.some(p => p.what === 'car' && !(p.mine && p.what === 'car') && Math.hypot(p.body.x - q.x, p.body.z - q.z) < 5.4)
      )
        continue;
      this.carTo(c.kind, c.paint, q);
      this.save.cars.sort((a, b) => Number(b === c) - Number(a === c));
      this.keep();
      this.sound.door();
      return true;
    }
    return false;
  }
  private carTo(kind: string, paint: number, at: { x: number; z: number; turn: number }): void {
    this.rides.car(kind, paint, at, true);
  }
  bought(what: 'car' | 'boat' | 'home', id: string): void {
    this.host.tell('bought', { what, id });
    if (what === 'boat') this.rides.boat(id);
    if (what === 'car') {
      const p = this.place('cars'),
        k = kerbNear(p.x - 8, p.z + 6) ?? START.car;
      this.carTo(id, this.save.cars[0]!.paint, k);
    }
  }
  dress(d: Dress): void {
    this.kid.dress = d;
  }
  set(): void {
    const o = this.save.set;
    this.s.calm = o.calm;
    this.sound.setVolume(o.sound, o.calm);
    if (o.day !== 'move') this.hour = HOURS[o.day];
    if (o.weather !== 'change')
      this.mood =
        o.weather === 'sun'
          ? { clouds: 0.3, rain: 0, mist: 0, storm: 0, wind: 0.5 }
          : { clouds: 0.95, rain: 0.85, mist: 0.25, storm: 0, wind: 0.7 };
    if (this.pic !== null && this.pic !== o.pic) this.host.again();
    this.pic = o.pic;
  }
  private pic: string | null = null;
  say(text: string): void {
    if (this.save.set.voice) this.host.say(text);
  }
  hear(text: string): void {
    this.host.say(text, true);
  }
  done(lesson: string): void {
    this.host.tell('done', { what: lesson });
  }
  tell(text: string, secs = 5): void {
    this.hud.tell(text, secs);
    this.say(text);
  }
  /** a hint that comes again only after a while */
  hint(w: Word, put: Record<string, string | number> = {}, again = 45): void {
    const now = this.s.time;
    if (now - (this.told.get(w) ?? -1e9) < again) return;
    this.told.set(w, now);
    this.tell(t(w, put));
  }
  /** a hint for the first time in the whole life of this city */
  private once(w: Word): void {
    if (this.save.seen[w]) return;
    this.save.seen[w] = 1;
    this.keep();
    this.tell(t(w), 8);
  }
  open(name: string): void {
    this.input.release();
    document.documentElement.classList.add('sheet-open');
    this.hud.hush();
    if (name === 'phone') openPhone(this, this.sheet);
    else if (name === 'map') this.sheet.start(mapSheet(this));
    else if (name === 'clothes') {
      if (this.sheet.open) this.sheet.go(clothes(this));
      else this.sheet.start(clothes(this));
    } else if (name.startsWith('home:')) this.sheet.start(homeSheet(this, name.slice(5)));
    else openPlace(this, this.sheet, name);
  }
  close(): void {
    this.sheet.close();
  }
  /** the very first time: who are you? */
  welcome(): void {
    const go = () => {
      this.once(this.input.touch ? 'hWalkT' : 'hWalk');
    };
    if (this.save.dress) return go();
    document.documentElement.classList.add('sheet-open');
    this.sheet.start(clothes(this, go));
  }
  private fade(then: () => void): void {
    this.hide = 1;
    setTimeout(() => {
      then();
      this.hide = 0;
    }, 520);
  }

  // ------------------------------------------------------------------------------------------ keys and buttons
  private press(p: Press): void {
    this.sound.start();
    if (p === 'back') {
      if (this.sheet.open) this.sheet.back();
      else this.open('phone');
    } else if (p === 'phone') {
      if (this.sheet.open) this.close();
      else this.open('phone');
    } else if (this.sheet.open) return;
    else if (p === 'map') this.open('map');
    else if (p === 'act') this.offer?.go();
    else if (p === 'horn' && this.using) this.sound.horn();
    else if (p === 'wave' && !this.using) {
      this.kind = 2.4;
      if (this.walkers.all.some(w => Math.hypot(w.m.x - this.me3.m.x, w.m.z - this.me3.m.z) < 7)) this.hint('hello', {}, 6);
    }
  }
  private place(id: string): Place {
    return this.town.places.find(p => p.id === id)!;
  }
  private spot(id: string): Place | Home | undefined {
    return id.startsWith('home:') ? this.town.homes.find(h => h.id === id.slice(5)) : this.town.places.find(p => p.id === id);
  }

  /** goes to the door of a ride, opens it and gets in */
  private enter(r: Ride): void {
    if (!r.mine && !(this.save.lessons[r.what === 'car' ? 'drive' : r.what === 'boat' ? 'sail' : 'fly'] ?? 0))
      return this.tell(needLicence(r.what), 7);
    const b = r.body,
      m = this.me3.m,
      sn = Math.sin(b.turn),
      cs = Math.cos(b.turn),
      [, w] = this.rides.size(r),
      side = (m.x - b.x) * cs - (m.z - b.z) * sn > 0 ? 1 : -1,
      at = (x: number, z: number) => ({ x: b.x + cs * x + sn * z, z: b.z - sn * x + cs * z }),
      inside = () => {
        this.using = r;
        this.seen = 0.32;
        this.inCross = false;
        this.wrong = this.flown = this.lever = 0;
        this.input.release();
        this.eye.still();
        this.sound.door();
        const touch = this.input.touch;
        this.hud.tell(t(r.what === 'boat' ? 'hVest' : 'hBelt'), 3);
        setTimeout(() => {
          if (this.using !== r) return;
          this.once(
            r.what === 'car'
              ? touch
                ? 'hCarT'
                : 'hCar'
              : r.what === 'plane'
                ? touch
                  ? 'hPlaneT'
                  : 'hPlane'
                : r.kind === 'sail'
                  ? 'hSail'
                  : touch
                    ? 'hCarT'
                    : 'hBoat',
          );
        }, 3200);
      };
    if (r.what === 'boat') {
      // from the edge of the pier it is one step down
      const e = this.rides.exit(r);
      if (!e) return;
      this.me3.play({
        x: e.x,
        z: e.z,
        turn: Math.atan2(b.x - e.x, b.z - e.z),
        reach: null,
        low: false,
        touch: () => undefined,
        end: inside,
      });
      return;
    }
    const car = r.what === 'car',
      door = at(side * (car ? w / 2 + 0.42 : 1.02), car ? -0.1 : 0.2),
      grip = at(side * (car ? w / 2 : 0.6), car ? -0.35 : 0.1);
    this.me3.play({
      ...door,
      turn: b.turn - (side * Math.PI) / 2,
      reach: [grip.x, b.y + (car ? 0.86 : 1.15), grip.z],
      low: false,
      touch: () => this.sound.door(),
      end: inside,
    });
  }
  private leave(): boolean {
    const r = this.using;
    if (!r) return true;
    const p = this.rides.exit(r);
    if (!p) {
      this.hint('hPier', {}, 4);
      return false;
    }
    this.using = null;
    this.me3.place(p.x, p.y, p.z, r.body.turn, true);
    this.eye.still();
    this.sound.door();
    for (const k of ['car', 'boat', 'plane', 'tyre']) this.sound.loop(k, 0);
    if (r.what !== 'plane') r.body.v = 0;
    else Object.assign(r.body, { power: 0, v: 0 });
    return true;
  }

  // ------------------------------------------------------------------------------------------ one picture
  tick(ms: number): void {
    const { s, input } = this,
      dt = clamp(ms / 1000, 0.001, 0.06);
    this.clock += dt;
    this.last = dt;
    this.weather(dt);
    const w = input.read(dt),
      sheet = this.sheet.open;
    if (sheet) Object.assign(w, { x: 0, y: 0, run: false, jump: false, brake: false });
    const m = this.me3.m,
      high = s.crowd.high(this.kid);
    for (const k of [...Object.values(s.bodies), ...Object.values(s.boats), s.wheels, s.plane, s.prop, s.helm, s.sticks]) k.begin();
    this.kind = Math.max(0, this.kind - dt);
    m.wave = clamp(m.wave + (this.kind > 0.4 ? dt * 5 : -dt * 4));
    const wind = new Vector3(U.uWind.value.x, 0, U.uWind.value.y).multiplyScalar(2 + s.weather.wind * 9);
    if (this.using) this.drive(dt, w, sheet);
    else {
      this.me3.update(dt, w, this.eye.yaw, this.world, this.traffic, this.rides, s.sea, high, sheet);
      this.walk(dt);
    }
    // cars look out for the child, for people on the street and for the child's car
    const at = this.me(),
      stop: Block3[] = [...this.walkers.crossing];
    if (!this.using) stop.push({ x: m.x, z: m.z, r: 0.45 });
    for (const r of this.rides.all)
      if (r.what === 'car' && Math.abs(r.body.x - at.x) < 90 && r !== this.showRide) {
        const q = CARS[r.kind]!.long / 2 - 0.95;
        for (const k of [-1, 0, 1])
          stop.push({ x: r.body.x + Math.sin(r.body.turn) * q * k, z: r.body.z + Math.cos(r.body.turn) * q * k, r: 1 });
      }
    this.traffic.update(dt, this.clock, at.x, at.z, this.eye.yaw, stop);
    const bodies = this.traffic.bodies();
    if (this.using?.what === 'car') bodies.push({ x: at.x, z: at.z, r: 2 });
    this.walkers.update(dt, this.clock, at.x, at.z, this.eye.yaw, this.world, bodies, { x: m.x, z: m.z, wave: m.wave > 0.5 });
    this.traffic.draw(s.bodies, s.wheels, s.night);
    this.rides.draw(dt, s.cam.position, this.using, s.night, wind);
    this.kid.shown = true;
    if (this.using) {
      this.rides.seat(this.using, m);
      // cars and planes are closed: nobody is seen inside any more
      if (this.using.what !== 'boat' && (this.seen -= dt) < 0) this.kid.shown = false;
      m.time += dt;
    }
    this.animals.update(dt, m, !this.using && !s.indoors.within && !sheet);
    this.animals.draw(s.cam.position);
    this.carry(high);
    s.crowd.update(dt, s.cam.position, (x, z, y) => this.world.floor(x, z, y + 0.4).y);
    if (this.me3.landed > 8.2)
      this.me3.tumble(s.crowd.rigs[this.kid.dress.look], s.crowd.joints(this.kid), Math.sin(m.turn) * 2.2, -2, Math.cos(m.turn) * 2.2);
    // cloth and foam blocks only when they can be seen
    if (Math.hypot(at.x + 433, at.z + 222) < 190) {
      const pole = [(SCHOOL.x0 + SCHOOL.x1) / 2 - 13, LEVEL + 0.15 + 10.8, -222] as const,
        a = Math.atan2(wind.x, wind.z),
        p = (u: number, v: number) => [pole[0] + Math.sin(a) * u * 2.5, pole[1] - (1 - v) * 1.6, pole[2] + Math.cos(a) * u * 2.5] as const;
      this.flag.update(dt, (u, v) => (u === 0 ? p(0, v) : null), p, wind);
      this.flag.mesh.visible = true;
    } else this.flag.mesh.visible = false;
    if (Math.hypot(at.x - 460, at.z - 550) < 420) for (const b of this.blocks) b.update(dt, s.sea);
    this.camera(dt, sheet, high);
    this.guide(dt);
    this.noise(dt);
    s.frame.look.fade = damp(s.frame.look.fade, this.hide ? 0 : 1, this.hide ? 9 : 4, dt);
    const f = new Vector3(at.x, this.using ? this.using.body.y : m.y, at.z);
    s.draw(dt, f, f);
    this.hud.money(this.save.coins, dt);
    this.hud.touch(input.touch);
  }

  private weather(dt: number): void {
    const { s } = this,
      o = this.save.set;
    if (o.day === 'move') this.hour = (this.hour + (dt / HOUR) * (s.night > 0.6 ? 2.2 : 1)) % 24;
    s.hour = this.hour;
    if (o.weather === 'change' && (this.moodLeft -= dt) < 0) {
      this.moodLeft = 100 + this.r() * 90;
      const k = this.r();
      this.mood =
        k < 0.5
          ? { clouds: 0.25 + this.r() * 0.3, rain: 0, mist: 0, storm: 0, wind: 0.4 + this.r() * 0.3 }
          : k < 0.7
            ? { clouds: 0.62, rain: 0, mist: this.hour < 9 ? 0.6 : 0.1, storm: 0, wind: 0.5 }
            : k < 0.88
              ? { clouds: 0.95, rain: 0.5 + this.r() * 0.4, mist: 0.3, storm: 0, wind: 0.75 }
              : { clouds: 0.78, rain: 0, mist: 0.1, storm: o.calm ? 0 : 1, wind: 0.85 };
    }
    s.become(dt, this.mood);
    if (s.lightning.update(dt, o.calm ? 0 : s.weather.storm, s.cam.position)) this.sound.thunder();
  }

  // ------------------------------------------------------------------------------------------ on foot
  private walk(dt: number): void {
    const { me3, s, rides } = this,
      m = me3.m;
    if (me3.stepped) {
      this.sound.step(me3.what);
      if (me3.what === 'sand' || (me3.what === 'grass' && m.speed > 3))
        s.sparks.from('dust', m.x, m.y + 0.05, m.z, 0.12, 0, 0.5, 0, 0.35, 3);
    }
    if (me3.landed > 2) {
      this.sound.step('grass');
      s.sparks.from('dust', m.x, m.y + 0.05, m.z, 0.25, 0, 0.6, 0, 0.8, 12);
    }
    if (me3.splash > 0) {
      s.ripples?.touch(m.x, m.z, 0.45, me3.splash);
      if (m.speed > 2.4 && me3.what !== 'water') s.sparks.from('spray', m.x, m.y + 0.1, m.z, 0.2, 0, 2, 0, 1.1, 90 * dt);
      if (m.swim > 0.4) this.hint('hSwim', {}, 400);
    }
    this.offer = null;
    if (me3.busy || this.sheet.open) return this.hud.offer(null);
    const near = (p: { x: number; z: number }) => Math.hypot(p.x - m.x, p.z - m.z),
      job = this.round;
    if (job?.name === 'post') {
      const p = job.list[job.i];
      if (p && near(p) < 3.4) this.offer = { text: t('give'), icon: 'parcel', go: () => this.deliver(p) };
    }
    if (!this.offer && job?.name === 'park') {
      const l = [...job.litter].sort((a, b) => near(a) - near(b))[0];
      if (l && near(l) < 1.9) this.offer = { text: t('pick'), icon: 'hand', go: () => this.pickUp(l) };
    }
    // at home: the next step of a skill, the bed, the wardrobe, or something new to learn
    const home = this.inside,
      ch = this.chores;
    if (!this.offer && ch.run) {
      if (ch.near(m.x, m.z)) this.offer = { text: ch.text!, icon: 'hand', go: () => ch.go() };
    } else if (!this.offer && home) {
      const [a, b] = toHome(home, m.x, m.z),
        k = ch.here(home, m.x, m.z, this.save.skills),
        is = (x: number, z: number, r = 0.9) => Math.hypot(a - x, b - z) < r;
      if (this.wish) this.begin(skillOf(this.wish)!, home);
      else if (is(4.02, 2.2) && s.indoors.neat && s.night > 0.35)
        this.offer = { text: t('sleepNow'), icon: 'moon', go: () => this.sleep() };
      else if (is(2.65, 1.65)) this.offer = { text: t('clothes'), icon: 'shirt', go: () => this.open('clothes') };
      else if (k) this.offer = { text: t('learnThis', { x: say3(k.name) }), icon: k.icon, go: () => this.begin(k, home) };
      else if (is(4.02, 2.2)) this.offer = { text: t('sleepNow'), icon: 'moon', go: () => this.sleep() };
    }
    const dog = this.animals.dog;
    if (!this.offer && !home && !ch.run && !s.indoors.within && near(dog) < 1.75 && dog.v < 0.6)
      this.offer = { text: t('stroke'), icon: 'heart', go: () => this.stroke() };
    if (!this.offer && !home && !ch.run) {
      const doors = [
        ...this.town.places.map(p => ({
          p,
          go: () => this.door(p, p.id),
          text: `${t(p.id === 'park' || p.id === 'lookout' ? 'look' : 'enter')}: ${word(p.id)}`,
          icon: p.id === 'park' || p.id === 'lookout' ? 'view' : 'next',
        })),
        // the own door is open: nobody needs a button for it
        ...this.town.homes
          .filter(p => p.price > 0 && !this.save.homes.includes(p.id))
          .map(p => ({
            p,
            go: () => this.door(p, 'home:' + p.id),
            text: `${t('look')}: ${word(p.id)}`,
            icon: 'home',
          })),
      ]
        .map(d => ({ ...d, d: near(d.p) }))
        .filter(d => d.d < 4.2)
        .sort((a, b) => a.d - b.d)[0];
      const r = rides.nearest(m.x, m.z, m.y);
      if (r && (!doors || rides.gap(r, m.x, m.z) < doors.d - 1))
        this.offer = {
          text: `${t(r.what === 'boat' ? 'board' : 'getIn')}: ${r.mine ? word(r.kind) : t(r.what === 'car' ? 'practiceCar' : r.what === 'boat' ? 'practiceBoat' : 'practicePlane')}`,
          icon: r.what,
          go: () => this.enter(r),
        };
      else if (doors) this.offer = doors;
    }
    this.hud.offer(this.offer?.text ?? null, this.offer?.icon);
  }
  private door(p: { x: number; z: number; turn: number }, id: string): void {
    // the last steps to the door, and a hand on it
    const x = p.x - Math.sin(p.turn) * 0.7,
      z = p.z - Math.cos(p.turn) * 0.7,
      q = { x, z };
    this.world.push(q, 0.36, LEVEL, LEVEL + 1.5);
    const open = () => {
      if (this.goalId === id) this.goalId = null;
      this.open(id);
    };
    this.me3.play({ ...q, turn: p.turn + Math.PI, reach: null, low: false, touch: () => this.sound.door(), end: open });
  }
  private stroke(): void {
    const m = this.me3.m,
      d = this.animals.dog,
      a = Math.atan2(d.x - m.x, d.z - m.z),
      far = Math.hypot(d.x - m.x, d.z - m.z),
      k = Math.max(0, far - 0.75);
    d.goal = null;
    this.me3.play({
      x: m.x + Math.sin(a) * k,
      z: m.z + Math.cos(a) * k,
      turn: a,
      reach: [d.x - Math.sin(a) * 0.2, d.y + 0.6, d.z - Math.cos(a) * 0.2],
      low: true,
      hold: 1.6,
      rub: 0.05,
      touch: () => this.sound.bark(),
      end: () => this.hint('dogRule', {}, 60),
    });
  }
  private deliver(p: Spot): void {
    const m = this.me3.m,
      a = Math.atan2(p.x - m.x, p.z - m.z),
      j = this.round!;
    this.me3.play({
      x: m.x,
      z: m.z,
      turn: a,
      reach: [m.x + Math.sin(a) * 0.55, m.y + 0.85, m.z + Math.cos(a) * 0.55],
      low: false,
      touch: () => this.sound.right(),
      end: () => {
        this.earn(PAY.parcel);
        if (++j.i < j.list.length) return this.tell(this.busy!);
        this.save.jobs.post = (this.save.jobs.post ?? 0) + 1;
        this.stop();
        this.finish(reward(this, t('wellDone'), t('thanksPost'), 0, null, 'parcel'));
      },
    });
  }
  private pickUp(l: { x: number; y: number; z: number; kind: number }): void {
    const m = this.me3.m,
      j = this.round!,
      a = Math.atan2(l.x - m.x, l.z - m.z),
      // stops one arm away from it, a little to the left, so the right hand meets it
      x = l.x - Math.sin(a) * 0.34 + Math.cos(a) * 0.12,
      z = l.z - Math.cos(a) * 0.34 - Math.sin(a) * 0.12;
    this.me3.play({
      x,
      z,
      turn: a,
      reach: [l.x, l.y + 0.06, l.z],
      low: true,
      touch: () => {
        j.litter.splice(j.litter.indexOf(l), 1);
        j.got = l.kind;
        this.sound.tap();
      },
      end: () => {
        j.got = null;
        this.earn(1);
        if (j.litter.length) return;
        this.save.jobs.park = (this.save.jobs.park ?? 0) + 1;
        this.stop();
        this.finish(reward(this, t('wellDone'), t('thanksPark'), PAY.park - 8, null, 'tree'));
      },
    });
  }
  private finish(b: ReturnType<typeof reward>): void {
    this.input.release();
    document.documentElement.classList.add('sheet-open');
    this.hud.hush();
    this.sheet.start(b);
  }
  /** what is in the hands */
  private carry(high: number): void {
    const j = this.round,
      m = this.me3.m,
      sn = Math.sin(m.turn),
      cs = Math.cos(m.turn);
    let hand: Parameters<Goods['draw']>[1] = null;
    if (j?.name === 'post' && !this.using && !m.swim && !this.shown) {
      const bob = Math.abs(Math.sin(m.step * Math.PI * 2)) * 0.02 * clamp(m.speed),
        c: P3 = [m.x + sn * 0.27 * high, m.y + high * (0.56 - 0.2 * m.crouch) + bob + m.jump * 0.05, m.z + cs * 0.27 * high],
        side = (k: number): P3 => [c[0] + cs * 0.175 * k, c[1] - 0.03, c[2] - sn * 0.175 * k];
      hand = { x: c[0], y: c[1], z: c[2], turn: m.turn, what: 'box' };
      m.left = side(1);
      if (!m.right) m.right = side(-1);
      // flat hands on both sides of the box
      m.grip = 0.12;
    } else if (j?.got !== null && j?.got !== undefined && m.right)
      hand = { x: m.right[0], y: m.right[1] - 0.015, z: m.right[2], turn: m.turn, what: j.got };
    this.goods.draw(j?.litter ?? [], hand);
    this.chores.update(this.last, high);
    const next = this.sheet.open || this.me3.busy ? null : this.chores.spot();
    this.marks.small([...(j?.litter ?? []).map(l => ({ x: l.x, y: l.y, z: l.z })), ...(next ? [{ ...next, size: 0.42 }] : [])]);
  }

  // ------------------------------------------------------------------------------------------ driving, sailing, flying
  private drive(dt: number, w: { x: number; y: number; run: boolean; brake: boolean }, sheet: boolean): void {
    const r = this.using!,
      b = r.body,
      was = { x: b.x, y: b.y, z: b.z };
    if (r.what === 'car') this.driveCar(dt, r, b as Car, w, sheet);
    else if (r.what === 'boat') this.sail(dt, r, b as Boat, w);
    else this.fly(dt, b as Plane, w);
    this.gates(was, b);
    this.offer =
      Math.abs(b.v) < 1.2 && (r.what !== 'plane' || (b as Plane).onGround)
        ? { text: t('getOut'), icon: 'walk', go: () => this.leave() }
        : null;
    this.hud.offer(sheet ? null : (this.offer?.text ?? null), 'walk');
    if (!this.offer && r.what === 'plane') this.offer = null;
  }
  private driveCar(dt: number, r: Ride, c: Car, w: { x: number; y: number; run: boolean; brake: boolean }, sheet: boolean): void {
    const { s } = this,
      p = CARS[r.kind]!,
      sn = Math.sin(c.turn),
      cs = Math.cos(c.turn),
      f0 = c.v;
    let go = sheet ? 0 : w.y,
      brake = w.brake || sheet ? 1 : 0;
    // down is the brake; only after a moment of standing still the car goes backwards
    this.stood = Math.abs(c.v) < 0.35 ? this.stood + dt : c.v < 0 ? 9 : 0;
    if (go < 0 && c.v < 0.4 && this.stood < 0.5) {
      brake = 1;
      go = 0;
    }
    // a gentle foot: without Shift the car keeps to the speed limit by itself
    const most = limitAt(c.x, c.z);
    if (most && !w.run && go > 0) go *= clamp((most - 1 - c.kmh) / 5);
    // the car helps: it stops for people, always
    const see = (x: number, z: number, room: number) => {
      const dx = x - c.x,
        dz = z - c.z,
        f = (dx * sn + dz * cs) * Math.sign(c.v || 1) - p.long / 2,
        o = Math.abs(dx * cs - dz * sn);
      return f > -0.6 && f < (c.v * c.v) / 13 + room && o < p.wide / 2 + 0.45 + Math.abs(c.steer) * 1.5;
    };
    if (Math.abs(c.v) > 0.2 || go) {
      const person = this.walkers.all.some(
        q =>
          Math.abs(q.m.x - c.x) < 45 &&
          Math.abs(q.m.z - c.z) < 45 &&
          q.m.y < c.y + 0.6 &&
          this.world.floor(q.m.x, q.m.z).what === 'street' &&
          see(q.m.x, q.m.z, 2.4),
      );
      if (person && (c.v >= 0 ? go >= 0 : go <= 0)) {
        brake = 1;
        go = 0;
        if (Math.abs(c.v) < 0.6) this.hint('hKind', {}, 120);
      } else if (c.v > 3 && this.traffic.bodies().some(q => Math.abs(q.x - c.x) < 45 && Math.abs(q.z - c.z) < 45 && see(q.x, q.z, 0.4)))
        brake = Math.max(brake, 0.9);
    }
    const before = { x: c.x, z: c.z };
    c.update(dt, { go, brake, steer: w.x, hand: false }, this.world, s.weather.wet);
    // no way through other cars
    let hit = 0;
    for (const o of [
      ...this.traffic.cars,
      ...this.rides.all
        .filter(q => q !== r && q.what === 'car' && q !== this.showRide)
        .map(q => ({ x: q.body.x, z: q.body.z, turn: q.body.turn, kind: q.kind })),
    ]) {
      if (Math.abs(o.x - c.x) > 16 || Math.abs(o.z - c.z) > 16) continue;
      const q = CARS[o.kind]!;
      for (const e of [0.3, -0.3]) {
        const a = { x: c.x + sn * p.long * e, z: c.z + cs * p.long * e },
          b = { ...a };
        const d = Rides.out(b, p.wide * 0.5, o, q.long, q.wide);
        if (!d) continue;
        c.x += b.x - a.x;
        c.z += b.z - a.z;
        hit = Math.max(hit, d);
        c.v *= 0.6;
      }
    }
    // the sea and steep hills are no streets
    const g = this.world.floor(c.x + sn * p.front * Math.sign(c.v || 1), c.z + cs * p.front * Math.sign(c.v || 1), c.y);
    if (g.what === 'water' || g.y < 0.5 || Math.abs(g.y - c.y) > 1.6) {
      c.x = before.x;
      c.z = before.z;
      c.v = c.side = 0;
    }
    if ((hit > 0.02 || c.bump > 0.38) && Math.abs(f0) > 2.4) {
      this.sound.bump();
      this.fault('bump');
      c.bump = 0.2;
    }
    if (c.slip > 0.35 || (this.world.floor(c.x, c.z, c.y).what !== 'street' && Math.abs(c.v) > 5))
      s.sparks.from('dust', c.x + sn * p.rear, c.y + 0.1, c.z + cs * p.rear, 0.6, -sn * 1.5, 0.7, -cs * 1.5, 0.8, 45 * dt);
    if (s.weather.wet > 0.4 && Math.abs(c.v) > 8)
      s.sparks.from('spray', c.x + sn * p.rear, c.y + 0.15, c.z + cs * p.rear, 0.6, -sn * 2, 1.3, -cs * 2, 0.8, 160 * dt);
    // rules of the road
    const limit = limitAt(c.x, c.z),
      over = limit > 0 && c.kmh > limit + 5,
      x = crossing(c.x + sn * p.front, c.z + cs * p.front);
    if (over) {
      this.hint('hSlow', { n: limit }, 25);
      if (c.kmh > limit + 12) this.fault('speed' + Math.floor(this.clock / 12));
    }
    if (x && !this.inCross && c.v > 1.5 && redFor(x, c.turn, this.clock)) {
      this.hint('hRed', {}, 12);
      this.fault(`red${x.x},${x.z},${Math.floor(this.clock / 20)}`);
    }
    this.inCross = !!x;
    this.wrong = !x && c.v > 4 && sideOf(c.x, c.z, c.turn) < 0 ? this.wrong + dt : 0;
    if (this.wrong > 2.2) this.hint('hLeft', {}, 30);
    this.hud.speed(c.kmh, limit, over, '');
    this.sound.loop('car', 0.15, c.rev, Math.max(0, go));
    this.sound.loop('tyre', clamp(c.slip * 0.12, 0, 0.1) + clamp(Math.abs(c.v) / 60) * 0.03, clamp(Math.abs(c.v) / 40));
  }
  private fault(k: string): void {
    const u = this.run;
    if (!u || u.was.has(k) || u.name !== 'drive') return;
    u.was.add(k);
    u.faults++;
  }
  private sail(dt: number, r: Ride, b: Boat, w: { x: number; y: number }): void {
    const { s } = this,
      p = BOATS[r.kind]!,
      sn = Math.sin(b.turn),
      cs = Math.cos(b.turn),
      air = s.weather;
    b.update(dt, { go: w.y, steer: w.x }, this.world, s.sea, { to: air.to, strong: 0.35 + air.wind * 0.65 });
    if (b.bump > 0.55) this.hint('hShallow', {}, 15);
    const v = Math.abs(b.v),
      k = clamp(v / 12);
    if (v > 0.6) {
      s.ripples?.touch(b.x - sn * p.long * 0.4, b.z - cs * p.long * 0.4, p.wide * 0.45, 0.35 + k * 0.5);
      s.ripples?.touch(b.x + sn * p.long * 0.3, b.z + cs * p.long * 0.3, p.wide * 0.4, 0.2 + k * 0.3);
    }
    if (v > 2.5) {
      for (const e of [-1, 1])
        s.sparks.from(
          'spray',
          b.x + sn * p.long * 0.25 + cs * p.wide * 0.5 * e,
          s.sea(b.x, b.z) + 0.1,
          b.z + cs * p.long * 0.25 - sn * p.wide * 0.5 * e,
          0.3,
          sn * b.v * 0.5 + cs * e * (1 + k * 3),
          1 + k * 2.6,
          cs * b.v * 0.5 - sn * e * (1 + k * 3),
          0.8,
          (120 + k * 420) * dt,
        );
      if (!p.sail)
        s.sparks.from(
          'spray',
          b.x - sn * p.long * 0.55,
          s.sea(b.x, b.z) + 0.15,
          b.z - cs * p.long * 0.55,
          0.35,
          -sn * 1.5,
          1.6 + k * 2.4,
          -cs * 1.5,
          1,
          (140 + k * 380) * dt,
        );
    }
    for (const q of this.blocks)
      if (q.hit(b.x + sn * p.long * 0.3, b.z + cs * p.long * 0.3, p.wide * 0.55, sn * b.v, cs * b.v)) {
        this.sound.crack();
        b.v *= 0.82;
        s.sparks.from('spray', q.x, 0.5, q.z, 1.2, 0, 4, 0, 2.4, 170);
      }
    this.hud.speed(b.kmh, 0, false, '');
    this.sound.loop('boat', p.sail && w.y <= 0 ? 0.015 : 0.05 + 0.1 * clamp(Math.abs(w.y)), clamp(v / (p.top / 3.6)), Math.abs(w.y));
    this.sound.loop('splash', 0.02 + k * 0.09, k);
  }
  private fly(dt: number, b: Plane, w: { x: number; y: number; brake: boolean }): void {
    const { s, input } = this;
    // on the ground the stick is also the engine, so one hand is enough
    if (b.onGround && w.y > 0.2) this.lever += dt * 0.7;
    if (b.onGround && w.y < -0.2 && b.kmh < 70) this.lever -= dt * 0.9;
    this.lever = clamp(this.lever + input.lever * dt * 0.55, 0, 1);
    const pull = b.onGround ? (b.kmh > 62 ? -w.y : 0) : -w.y;
    b.update(dt, { pull, bank: w.x, power: this.lever, brake: w.brake || (b.onGround && this.lever < 0.05) }, this.world);
    this.lever = Math.max(this.lever, b.helped > 0 ? 0.85 : 0);
    if (!b.onGround) this.flown += dt;
    if (b.helped > 1) this.hint('hHelper', {}, 25);
    if (b.stall > 0.4) this.hint('hStall', {}, 12);
    const floor = Math.max(0, this.world.floor(b.x, b.z, b.y).y),
      up = b.y - floor;
    if (!b.onGround && up < 45 && b.climb < -3.5) this.hint('hLand', {}, 20);
    if (b.touch > 0.55 && this.flown > 5) {
      this.sound.bump();
      for (const e of [-1.1, 1.1])
        s.sparks.from('smoke', b.x + Math.cos(b.turn) * e, b.y + 0.1, b.z - Math.sin(b.turn) * e, 0.3, 0, 0.5, 0, 0.6, 14);
      this.flown = 0;
    }
    this.hud.speed(
      b.kmh,
      0,
      false,
      `${t('high', { n: Math.max(0, Math.round(up / 5) * 5) })}, ${t('engine')} ${Math.round(this.lever * 100)}%`,
    );
    this.sound.loop('plane', 0.05 + 0.13 * this.lever, 0.1 + 0.9 * b.power, b.power);
  }
  private gates(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): void {
    const u = this.run;
    if (!u || this.using?.what !== this.runKind) return;
    const g = u.gates[u.i]!;
    if (!passed(g, a, b)) {
      // flown past beside it: the next one is already waiting, nobody has to turn round
      if (u.name === 'drive' || !passed(g, a, b, u.name === 'fly' ? 6 : 3.4)) return;
      u.faults += 0.5;
      this.sound.wrong();
      return this.gateDone();
    }
    this.sound.right();
    this.s.sparks.from('party', g.x, g.y + (u.name === 'drive' ? 2.4 : 1), g.z, g.r * 0.6, 0, 3, 0, 3, 110);
    this.gateDone();
  }
  private gateDone(): void {
    const u = this.run!;
    if (++u.i < u.gates.length) return;
    const n = u.name,
      star = starsFor(u.faults),
      pay = Math.round((PAY[n] * star) / 3);
    this.save.jobs[n] = (this.save.jobs[n] ?? 0) + 1;
    this.stop();
    const done = () =>
      this.finish(
        reward(
          this,
          t('wellDone'),
          n === 'drive' ? t(star === 3 ? 'safeStars' : 'notSafe') : t('youGot', { n: pay }),
          pay,
          star,
          n === 'drive' ? 'car' : n === 'boat' ? 'boat' : 'plane',
        ),
      );
    // up in the sky a sheet would be in the way: the coins come at once
    if (n === 'fly') {
      this.earn(pay);
      this.sound.win();
      this.tell(`${t('wellDone')} ${t('youGot', { n: pay })}`, 7);
      this.goalId = 'airport';
    } else done();
  }

  // ------------------------------------------------------------------------------------------ eye, guide, sound
  private camera(dt: number, sheet: boolean, high: number): void {
    const { s, eye, shown } = this,
      m = this.me3.m,
      narrow = innerWidth <= 640,
      shift = sheet ? (narrow ? { x: 0, y: 0.31 } : { x: Math.min(452, innerWidth - 24) / 2 / (innerHeight / 2), y: 0 }) : { x: 0, y: 0 };
    if (shown && shown.what !== 'me') {
      if (!this.s.calm) this.spin += dt * 0.12;
      let at: P3, from: P3, fov: number;
      if (shown.what === 'home') {
        const h = this.town.homes.find(q => q.id === shown.id)!,
          tall = shown.id === 'flat' || shown.id === 'riverflat',
          d = tall ? 46 : shown.id === 'hill' ? 30 : shown.id === 'shophouse' ? 13.4 : 21,
          a = h.turn + Math.sin(this.spin * 0.7) * 0.16 + (shown.id === 'hill' ? 0.35 : 0.22),
          y = this.world.floor(h.x, h.z).y;
        at = [h.x - Math.sin(h.turn) * 6, y + (tall ? 13 : 3.6), h.z - Math.cos(h.turn) * 6];
        from = [h.x + Math.sin(a) * d, y + (tall ? 9 : 5.5), h.z + Math.cos(a) * d];
        fov = tall ? 58 : shown.id === 'shophouse' ? 64 : 46;
        // never from inside the house on the other side of the street
        const free = this.world.free(h.x + Math.sin(h.turn) * 1.5, y + 3, h.z + Math.cos(h.turn) * 1.5, ...from);
        if (free < 1) {
          const k = Math.max(0.35, free - 0.08);
          from = [h.x + Math.sin(a) * d * k, y + 3.4, h.z + Math.cos(a) * d * k];
          fov = Math.min(74, fov / k ** 0.55);
          at = [h.x - Math.sin(h.turn) * 2, y + 4.2, h.z - Math.cos(h.turn) * 2];
        }
      } else {
        const b = this.showRide!.body,
          long = this.rides.size(this.showRide!)[0],
          // a narrow phone needs more distance
          far = (long * 1.15 + 2.6) * Math.max(1, 0.86 / (innerWidth / innerHeight)),
          a = shown.what === 'car' ? 0.35 + Math.sin(this.spin * 1.4) * 0.75 : 2.5 + Math.sin(this.spin) * 0.35;
        if (shown.what === 'car') b.turn += s.calm ? 0 : dt * 0.22;
        at = [b.x, b.y + (shown.kind === 'sail' ? 3 : 0.75), b.z];
        from = [b.x + Math.sin(a) * far, b.y + (shown.kind === 'sail' ? 3.4 : 1.9), b.z + Math.cos(a) * far];
        fov = shown.kind === 'sail' ? 62 : 44;
      }
      eye.look(from, at, fov, shift);
      return;
    }
    if (shown?.what === 'me' && !this.using) {
      // a mirror: the child from the front
      const d = narrow ? 5.4 : 2.9,
        open = (k: number): number =>
          this.world.free(m.x, m.y + 1, m.z, m.x + Math.sin(m.turn + k) * d, m.y + 1, m.z + Math.cos(m.turn + k) * d),
        // from where no wall is in between
        a = m.turn + ([0.28, -0.4, 0.9, -1, 1.5, -1.6].find(k => open(k) > 0.98) ?? 0.28);
      eye.look([m.x + Math.sin(a) * d, m.y + high * 0.75, m.z + Math.cos(a) * d], [m.x, m.y + high * 0.52, m.z], 40, shift);
      return;
    }
    const r = this.using;
    if (r) {
      const [long, , top] = this.rides.size(r),
        v: View = r.what;
      eye.update(
        dt,
        this.input,
        v,
        { x: r.body.x, y: r.body.y, z: r.body.z, turn: r.body.turn, v: r.body.v, long, high: r.kind === 'sail' ? 2.6 : top },
        s.calm,
        shift,
      );
    } else {
      eye.work = this.chores.run && this.me3.busy ? m.turn : null;
      eye.update(dt, this.input, 'foot', { x: m.x, y: m.y, z: m.z, turn: m.turn, v: m.speed, long: 1, high }, s.calm, shift);
    }
  }

  /** the next good idea: what runs now, the place the child chose, or something new */
  private idea(): { text: string; at: { x: number; y?: number; z: number } | null; ring?: boolean } {
    const S = this.save,
      j = this.round,
      u = this.run;
    if (j?.name === 'post') return { text: this.busy!, at: j.list[j.i]! };
    if (j) {
      const m = this.me();
      return {
        text: this.busy!,
        at: [...j.litter].sort((a, b) => Math.hypot(a.x - m.x, a.z - m.z) - Math.hypot(b.x - m.x, b.z - m.z))[0] ?? null,
      };
    }
    if (u) {
      if (this.using?.what === this.runKind) return { text: this.busy!, at: u.gates[u.i]!, ring: true };
      const m = this.me(),
        r = this.rides.all
          .filter(q => q.what === this.runKind)
          .sort((a, b) => Math.hypot(a.body.x - m.x, a.body.z - m.z) - Math.hypot(b.body.x - m.x, b.body.z - m.z))[0]!;
      return { text: t(this.runKind === 'car' ? 'driveCourse' : this.runKind === 'boat' ? 'boatCourse' : 'flyCourse'), at: r.body };
    }
    const ch = this.chores,
      door = (k: Skill): { text: string; at: { x: number; y?: number; z: number }; ring?: boolean } => {
        const h = this.town.indoors.find(q => q.id === (S.home || 'family'))!,
          st = k.steps[0]!,
          [x, z] = this.inside === h ? toTown(h, st.at[0], st.at[1]) : toTown(h, 0, 6.2);
        return { text: t('gSkill', { x: say3(k.name) }), at: { x, y: h.y, z }, ring: this.inside === h };
      };
    if (ch.run) return { text: ch.text ?? say3(ch.run.skill.name), at: ch.spot(), ring: true };
    if (this.wish) return door(skillOf(this.wish)!);
    if (this.goalId) {
      const p = this.spot(this.goalId);
      if (p) return { text: word(this.goalId.replace('home:', '')), at: p };
    }
    const to = (w: Word, id: string) => ({ text: t(w), at: this.place(id) }),
      L = S.lessons;
    const own = this.nextSkill;
    // first something at home, then the school; and whoever is at home sees what else one can learn there
    if (own && (!Object.keys(S.skills).length || this.inside)) return door(own);
    if (!Object.keys(L).length) return to('gSchool', 'school');
    if (!S.jobs.post) return to('gWork', 'post');
    if (!L.drive) return to('gDrive', 'driving');
    if (!S.jobs.drive) return to('gCourse', 'driving');
    if (!S.bank && S.coins > 60 && !S.cars.length) return to('gBank', 'bank');
    if (!S.cars.length && S.coins + S.bank >= 900) return to('gCar', 'cars');
    if (!S.jobs.park) return to('gPark', 'park');
    if (!L.sail) return to('gSail', 'harbour');
    if (!L.fly) return to('gFly', 'airport');
    if (Object.keys(L).length < 9) return to('gSchool', 'school');
    if (!S.homes.length && S.coins + S.bank >= 1200) return to('gHome', 'homes');
    if (own) return door(own);
    return { text: t('gFree'), at: null };
  }
  private guide(dt: number): void {
    const { hud, marks } = this,
      m = this.me(),
      i = this.idea(),
      far = i.at ? Math.hypot(i.at.x - m.x, i.at.z - m.z) : null,
      a = i.at ? way(this.eye.yaw, Math.atan2(i.at.x - m.x, i.at.z - m.z)) : 0;
    hud.setMode(this.using?.what ?? 'foot');
    // the last steps need no number
    hud.goal(i.text, far !== null && far < 2.5 ? null : far, a);
    const u = this.run,
      on = !!u && this.using?.what === this.runKind;
    marks.gates(on ? u.gates[u.i]! : null, on ? (u.gates[u.i + 1] ?? null) : null);
    const g = i.at;
    marks.goal(
      g?.x ?? 0,
      g ? (g.y ?? this.world.floor(g.x, g.z).y) : 0,
      g?.z ?? 0,
      !!g && !i.ring && this.round?.name !== 'park' && !this.sheet.open,
    );
    marks.tick(this.clock % CYCLE);
    if ((this.slowMap -= dt) < 0) {
      this.slowMap = 0.05;
      drawSmall(
        hud.small,
        this.map,
        m,
        this.eye.yaw,
        this.using ? this.using.body.turn : this.me3.m.turn,
        this.using?.what === 'plane' ? 1500 : this.using ? 420 : 240,
        g,
      );
    }
  }
  private noise(dt: number): void {
    const { sound, s } = this,
      c = s.cam.position,
      shore = clamp(1 - Math.abs(c.z - 345) / 130) * clamp(1 - c.y / 90),
      green = clamp(1 - Math.hypot(c.x + 120, c.z + 500) / 160) + (c.z < -640 ? 0.7 : 0),
      // walls keep the noise of the street out
      quiet = s.indoors.within ? 0.3 : 1,
      town = clamp(1 - Math.hypot(c.x - 60, c.z + 150) / 520) * clamp(1 - c.y / 120) * quiet;
    sound.loop('sea', shore * 0.11 + (c.z > 420 ? 0.05 : 0), 0.4);
    sound.loop('wind', clamp(c.y / 500) * 0.07 + s.weather.wind * 0.012 + (this.using?.what === 'plane' ? 0.05 : 0), clamp(c.y / 300));
    sound.loop('rain', s.weather.rain * 0.08 * (0.45 + 0.55 * quiet), 0.5);
    sound.loop('town', town * 0.09, 0.5);
    if (this.using?.what !== 'boat') sound.loop('splash', 0);
    sound.life(dt, clamp(green), s.night);
    // the lamps of the child's car
    const r = this.using,
      lamps = U.uLampPos.value,
      dirs = U.uLampDir.value,
      on = r?.what === 'car' && s.night > 0.25;
    for (const i of [0, 1] as const) {
      if (!on) {
        lamps[i]!.w = 0;
        continue;
      }
      const p = CARS[r.kind]!,
        sn = Math.sin(r.body.turn),
        cs = Math.cos(r.body.turn),
        x = (i ? -1 : 1) * p.wide * 0.36,
        z = p.long / 2;
      lamps[i]!.set(r.body.x + cs * x + sn * z, r.body.y + p.nose - 0.18, r.body.z - sn * x + cs * z, 9 * s.night);
      dirs[i]!.set(sn, -0.09, cs).normalize();
    }
    // warm air behind an engine
    const h = s.frame.hot[0]!;
    if (r && r.what !== 'boat' && !s.calm) {
      const back = this.rides.size(r)[0] / 2 + 1.1;
      h.set(
        r.body.x - Math.sin(r.body.turn) * back,
        r.body.y + 0.35,
        r.body.z - Math.cos(r.body.turn) * back,
        r.what === 'plane' ? 0.7 : 0.35,
      );
    } else h.w = 0;
  }
  /** a break: everything waits */
  hold(on: boolean): void {
    this.paused = on;
    this.sound.hold(on);
    if (on) this.input.release();
  }
}
