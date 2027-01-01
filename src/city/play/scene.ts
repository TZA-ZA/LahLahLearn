/* Puts the whole city on the screen: builds it once, then draws it again and again for the hour, the weather and the
   place where the child is. */
import { Matrix4, Mesh, PerspectiveCamera, type Texture, Vector3, WebGLRenderer } from 'three-now';
import { Occlusion } from '../engine/cull';
import { Frame } from '../engine/frame';
import { U, type Uniform } from '../engine/gl';
import { View } from '../engine/herd';
import { clamp, damp, lerp, smooth } from '../engine/maths';
import { Probe } from '../engine/probe';
import type { Quality } from '../engine/quality';
import { Sparks } from '../engine/sparks';
import { drawAt, MIRROR_LAYER, order, Stage, stepOf } from '../engine/stage';
import { HalfPicture, lean, loadScans, makeNoise } from '../engine/textures';
import { Grass } from '../land/grass';
import { Indoors } from '../home/indoors';
import { Things } from '../home/things';
import { Ground } from '../land/ground';
import { Land } from '../land/height';
import { Trees } from '../land/trees';
import { carLook, Many, plainLook } from '../move/look';
import {
  BOATS,
  type BoatName,
  boatBody,
  carBody,
  CARS,
  type CarName,
  helmWheel,
  type Lod,
  planeBody,
  propeller,
  stick,
  wheel,
} from '../move/shapes';
import { Crowd } from '../people/crowd';
import { Ripples } from '../sea/ripples';
import { quiet } from '../sea/spectrum';
import { swellAt } from '../sea/swell';
import { Water } from '../sea/water';
import { Waves } from '../sea/waves';
import { Atmosphere, SKY_H, SKY_W, sunAt } from '../sky/atmosphere';
import { Lightning, rain } from '../sky/weather';
import { bakeTown } from '../town/bake';
import { buildTown, join, type Town } from '../town/build';
import { LAKE, LEVEL, PARK } from '../town/plan';
import { Props } from '../town/props';
import { photograph } from '../town/display';
import { HOLES, ruleOf, townLook } from '../town/look';
import { paintSigns } from '../town/signs';
import { makeTrim } from '../town/trim';

export interface Weather {
  /** 0 clear to 1 covered */
  clouds: number;
  rain: number;
  /** water that lies on the streets */
  wet: number;
  wind: number;
  /** where the wind blows to */
  to: number;
  mist: number;
  storm: number;
}
const pause = () => new Promise<void>(z => setTimeout(z));
const BAND = [
  Math.PI * 0.282095,
  ...[0, 1, 2].map(() => ((Math.PI * 2) / 3) * 0.488603),
  (Math.PI / 4) * 1.092548,
  (Math.PI / 4) * 1.092548,
  (Math.PI / 4) * 0.315392,
  (Math.PI / 4) * 1.092548,
  (Math.PI / 4) * 0.546274,
];

/** the open sea as one flat box */
const SEA = [
    [-9000, -2, 300],
    [9000, 4, 9000],
  ] as const,
  RIVER = [
    [370, -2, -1200],
    [500, 4, 320],
  ] as const;

export class CityScene {
  readonly cam = new PerspectiveCamera(58, 1, 0.2, 9000);
  readonly weather: Weather = { clouds: 0.42, rain: 0, wet: 0, wind: 0.6, to: 0.9, mist: 0, storm: 0 };
  hour = 9;
  time = 0;
  night = 0;
  frame!: Frame;
  town!: Town;
  land!: Land;
  stage!: Stage;
  crowd!: Crowd;
  things!: Things;
  indoors!: Indoors;
  sparks!: Sparks;
  ripples: Ripples | null = null;
  readonly bodies = {} as Record<CarName, Many>;
  readonly boats = {} as Record<BoatName, Many>;
  wheels!: Many;
  plane!: Many;
  prop!: Many;
  /** what boats are steered with */
  helm!: Many;
  sticks!: Many;
  readonly lightning = new Lightning();
  calm = false;
  private waves!: Waves;
  private water!: Water;
  private ground!: Ground;
  trees!: Trees;
  private props!: Props;
  private grass: Grass | null = null;
  private probe: Probe | null = null;
  private rainMesh!: Mesh;
  private look!: ReturnType<typeof townLook>;
  private readonly rooms: Uniform<Texture | null> = { value: null };
  private readonly air = new Atmosphere();
  private readonly sky = new HalfPicture(SKY_W, SKY_H);
  private readonly occ = new Occlusion();
  private readonly view = new View();
  private readonly flip = new PerspectiveCamera();
  private readonly pieces: { m: Mesh; lo: number[]; hi: number[]; far: number }[] = [];
  private grade = new Vector3(1, 0, 0);
  private cloudX = 0;
  private cloudZ = 0;
  private sunKey = -1;
  private count = 0;

  constructor(
    readonly r: WebGLRenderer,
    readonly q: Quality,
  ) {
    r.autoClear = false;
    r.setOpaqueSort(order);
    lean.most = Math.min(q.lean, r.capabilities.getMaxAnisotropy());
    r.info.autoReset = false;
  }

  async build(step: (part: number) => void): Promise<void> {
    const { r, q } = this;
    makeNoise();
    makeTrim(r);
    step(0.05);
    const scans = loadScans(r, q.scans, p => step(0.05 + p * 0.3));
    this.land = new Land();
    await pause();
    this.stage = new Stage();
    this.ground = new Ground(this.land);
    this.ground.add(this.stage);
    await pause();
    this.town = buildTown(this.land);
    this.look = townLook(paintSigns(), this.rooms, q.parallax);
    await scans;
    step(0.45);
    const { fixed, holes, mirror } = this.look;
    for (const [what, cell] of [
      ['base', 240],
      ['near', 130],
    ] as const)
      for (const [look, want] of [
        [fixed, (m: number) => !HOLES.has(m)],
        [holes, (m: number) => HOLES.has(m)],
      ] as const)
        for (const g of join(this.town.pieces, what, cell, want)) {
          const m = new Mesh(look === fixed ? g.build(ruleOf) : g.build(), look.main);
          m.position.set(...g.o);
          if (look === holes) m.renderOrder = 1;
          this.stage.add(m, look.shade);
          const { lo, hi } = m.geometry.userData as { lo: number[]; hi: number[] };
          this.pieces.push({ m, lo, hi, far: what === 'near' ? q.detail : q.name === 'light' ? 1600 : 1e9 });
          if (what === 'near') continue;
          const m2 = new Mesh(m.geometry, mirror);
          m2.position.copy(m.position);
          this.stage.add(m2, null);
          m2.layers.set(MIRROR_LAYER);
        }
    await pause();
    bakeTown(r, this.town);
    this.trees = new Trees(
      r,
      this.stage,
      this.land,
      this.town.plants,
      q.detail,
      q.name === 'light' ? 1700 : 3300,
      q.name === 'light' ? 0.35 : 1,
    );
    step(0.6);
    await pause();
    const landU = this.ground.mesh.material.uniforms.uLand as Uniform;
    if (q.grass) {
      this.grass = new Grass(q.grass, landU, this.town.lawns, this.town.solids, this.town.bare);
      for (const m of this.grass.parts) this.stage.add(m as never, null);
    }
    [this.crowd, this.things] = await Promise.all([
      Crowd.load(this.stage, r, q.name === 'light' ? 512 : 1024),
      Things.load(r, q.name === 'light' ? 512 : 1024),
    ]);
    this.rooms.value = photograph(r, this.things);
    this.props = new Props(this.stage, this.look, this.things, this.town.props, q.name === 'light' ? 0.6 : 1);
    this.indoors = new Indoors(this.stage, this.things, this.town.indoors, this.look.fixed);
    step(0.7);
    const fine = q.name !== 'light',
      lods = <T>(f: (l: Lod) => T): T[] => (fine ? ([0, 1, 2] as const) : ([1, 2] as const)).map(f);
    for (const [k, c] of Object.entries(CARS)) {
      const l = carLook(c);
      this.bodies[k] = new Many(
        this.stage,
        lods(d => carBody(c, d)),
        l.main,
        l.shade,
        90,
        c.long / 2,
      );
    }
    const plain = plainLook();
    this.wheels = new Many(this.stage, lods(wheel), plain.main, plain.shade, 420, 0.6);
    const wing = plainLook([1.0, 0.09, -9]);
    this.plane = new Many(this.stage, fine ? [planeBody(true), planeBody(false)] : [planeBody(false)], wing.main, wing.shade, 6, 6.5);
    const blur = plainLook(undefined, undefined, undefined, true);
    this.prop = new Many(this.stage, [propeller()], blur.main, blur.shade, 6, 1);
    this.helm = new Many(this.stage, [helmWheel()], plain.main, plain.shade, 12, 0.3);
    this.sticks = new Many(this.stage, [stick()], plain.main, plain.shade, 24, 1.5);
    for (const [k, b] of Object.entries(BOATS)) {
      const l = plainLook([b.sail ? 0.8 : 0.66, 0.05, 0.12], [0.86, 0.86, 0.84], [0.04, 0.09, 0.16]);
      this.boats[k] = new Many(
        this.stage,
        fine ? [boatBody(b, true), boatBody(b, false)] : [boatBody(b, false)],
        l.main,
        l.shade,
        12,
        b.long,
      );
    }
    await pause();
    this.frame = new Frame(r, q);
    this.waves = new Waves(r, q.sea, { speed: 7, to: -Math.PI / 2 + 0.25, fetch: 26000 });
    if (q.ripples) this.ripples = new Ripples(r, q.ripples);
    this.water = new Water(this.waves, this.ripples, landU, U.uNoise.value);
    this.sparks = new Sparks(r, q.particles);
    this.rainMesh = rain(q.name === 'light' ? 700 : 2600);
    this.stage.clear.add(this.water.sea, this.water.lake, this.sparks.mesh, this.rainMesh, this.lightning.mesh);
    if (q.probe) this.probe = new Probe();
    U.uSky.value = this.sky.tex;
    U.uSsr.value = q.ssr ? 1 : 0;
    this.light(0, true);
    step(0.8);
    // smoke from the bakery, steam from the harbour, a grill at the beach
    const puff = (i: number, x: number, y: number, z: number, high: number, wide: number, dense: number, dark: number, lean: number) => {
      this.frame.puff[i]!.set(x, y, z, high);
      this.frame.puffIs[i]!.set(wide, dense, dark, lean);
    };
    puff(0, -331, 21, 176, 26, 0.7, 0.16, 0.25, 0.5);
    puff(1, 700, 13, 150, 60, 1.7, 0.1, 0.05, 0.6);
    puff(2, 66, 4.4, 318, 9, 0.35, 0.3, 0.1, 0.45);
    this.r.setRenderTarget(null);
    await this.frame.warmUp();
    step(0.9);
    await Promise.all([this.r.compileAsync(this.stage.scene, this.cam), this.r.compileAsync(this.stage.clear, this.cam)]);
    step(1);
  }

  /** height of the sea; the same waves the picture shows */
  sea = (x: number, z: number): number => {
    if (z < 300 && x > PARK.x0 && x < PARK.x1 && z > PARK.z0 && z < PARK.z1) return LAKE.y;
    const t = this.time % 3600;
    return (this.waves.spectrum.height(x, z, t) + swellAt(x, z, t)) * quiet(this.land.at(x, z));
  };

  /** sun, moon, colour of the air and of the film */
  private light(dt: number, all = false): void {
    const s = sunAt(this.hour),
      w = this.weather,
      day = smooth(-0.1, 0.06, s.elevation),
      haze = 1 + w.rain * 5 + w.mist * 3,
      el = Math.max(s.elevation, -0.22);
    if (all) this.air.all(el, haze);
    const fresh = all || this.air.some(el, haze, this.q.name === 'light' ? 3 : 6) || Math.abs(this.sunKey - w.rain) > 0.04;
    this.night = 1 - day;
    U.uNight.value = smooth(0.06, -0.09, s.elevation);
    const moonE = 0.62,
      dir = U.uSun.value;
    if (s.elevation > -0.035)
      dir.set(Math.cos(s.elevation) * Math.sin(s.azimuth), Math.sin(s.elevation), -Math.cos(s.elevation) * Math.cos(s.azimuth));
    else dir.set(Math.cos(moonE) * 0.62, Math.sin(moonE), -Math.cos(moonE) * 0.78).normalize();
    // the sky table is always turned towards the sun, also when it is below the edge of the sea
    U.uSunFlat.value.set(Math.sin(s.azimuth), -Math.cos(s.azimuth)).normalize();
    this.frame?.moon.set(Math.cos(moonE) * 0.62, Math.sin(moonE), -Math.cos(moonE) * 0.78).normalize();
    const cover = clamp(w.rain * 0.92 + Math.max(0, w.clouds - 0.72) * 1.6),
      sunny = 1 - 0.93 * cover,
      lunar = smooth(-0.035, -0.14, s.elevation);
    if (s.elevation > -0.035) U.uSunE.value.set(...this.air.sun).multiplyScalar(sunny);
    else U.uSunE.value.set(0.26, 0.32, 0.46).multiplyScalar(lunar * sunny);
    if (fresh) {
      this.sunKey = w.rain;
      const grey = cover * 0.86,
        a = this.air.around,
        t = this.air.sky;
      // under a covered sky the light is grey and comes from everywhere
      const mean = (a[0]! + a[1]! + a[2]!) / 3;
      for (let i = 0; i < 9; i++) {
        const v = U.uSH.value[i]!;
        v.set(a[i * 3]!, a[i * 3 + 1]!, a[i * 3 + 2]!);
        if (grey > 0) {
          const m = i === 0 ? mean * 1.25 : i === 1 ? mean * 0.55 : 0;
          v.lerp(new Vector3(m * 0.94, m, m * 1.05), grey);
        }
        v.multiplyScalar(BAND[i]!);
        if (i === 0) v.add(new Vector3(0.055, 0.068, 0.105).multiplyScalar(U.uNight.value));
      }
      if (grey > 0.01) {
        const g = new Float32Array(t);
        for (let i = 0; i < g.length; i += 4) {
          const m = (g[i]! + g[i + 1]! + g[i + 2]!) / 3;
          g[i] = lerp(g[i]!, m * 0.9 + mean * 0.08, grey);
          g[i + 1] = lerp(g[i + 1]!, m * 0.96 + mean * 0.085, grey);
          g[i + 2] = lerp(g[i + 2]!, m * 1.03 + mean * 0.09, grey);
        }
        this.sky.set(g);
      } else this.sky.set(t);
    }
    U.uAir.value.set(9e-6, 1.6e-5, 3.2e-5, 5e-5 + w.rain * 0.0011 + w.mist * 0.0005);
    U.uCloud.value.set(this.cloudX, this.cloudZ, lerp(0.38, 0.86, clamp(w.clouds)), lerp(1, 0.75, w.rain));
    U.uWind.value.set(Math.sin(w.to), Math.cos(w.to), w.wind, 0);
    U.uRain.value = w.rain;
    U.uWet.value = w.wet;
    this.rainMesh.visible = w.rain > 0.03;
    if (!this.frame) return;
    // an eye gets used to the dark, a camera too
    const low = smooth(0.5, 0.02, s.elevation),
      L = this.frame.look;
    L.expose = lerp(lerp(0.235, 0.3, low), 1.3, U.uNight.value) * (1 + cover * 0.55);
    L.key = lerp(0.24, 0.13, U.uNight.value);
    L.widest = lerp(3, 1.5, U.uNight.value);
    const eve = smooth(0.42, 0.08, s.elevation) * (1 - U.uNight.value);
    this.grade.set((1 - eve) * (1 - U.uNight.value), eve, U.uNight.value);
    L.grade.lerp(this.grade, all ? 1 : 1 - Math.exp(-dt * 2));
    L.glow = lerp(0.045, 0.09, U.uNight.value);
    L.line = this.calm ? 0 : lerp(0.02, 0.05, Math.max(U.uNight.value, eve));
    L.rays = (1 - cover) * (this.calm ? 0.5 : 1);
    L.warm = clamp((s.elevation - 0.5) * 2) * (1 - w.wet) * (this.calm ? 0 : 1);
    L.mist = w.mist * 0.0085 + eve * 0.0008;
    L.shutter = this.calm ? 0 : 0.55;
  }

  /** @param focus where the child is */
  draw(dt: number, focus: Vector3, foot: Vector3): void {
    const { r, q, cam, frame, weather: w } = this;
    this.time += dt;
    U.uTime.value = this.time % 3600;
    U.uDt.value = Math.max(0.004, dt);
    this.cloudX += Math.sin(w.to) * dt * (6 + w.wind * 14);
    this.cloudZ += Math.cos(w.to) * dt * (6 + w.wind * 14);
    this.light(dt);
    r.info.reset();
    cam.layers.set(0);
    frame.begin(cam);
    const eye = U.uEye.value;
    // from a room one only sees the street through its windows
    const room = this.indoors.now && this.indoors.at(eye.x, eye.z, eye.y, -0.3) === this.indoors.now ? this.indoors.now : null;
    if (room) this.occ.room(U.uVP.value, this.indoors.openings());
    else this.occ.paint(U.uVP.value, eye, this.town.solids);
    this.view.behind = room ? { sees: (a, b) => this.occ.sees(a, b), x: room.x, z: room.z, r: 8.5 } : null;
    for (const { m, lo, hi, far } of this.pieces) {
      const dx = Math.max(lo[0]! - eye.x, 0, eye.x - hi[0]!),
        dz = Math.max(lo[2]! - eye.z, 0, eye.z - hi[2]!);
      drawAt(m, stepOf(Math.hypot(dx, dz)));
      Stage.show(m, Math.hypot(dx, dz) < far && this.occ.sees(lo, hi));
    }
    this.ground.update(cam, q.name === 'light' ? 0.5 : q.name === 'cinema' ? 1 : 0.72);
    if (this.grass) this.grass.foot.copy(foot);
    this.view.from(U.uVP.value);
    this.indoors.update(dt, eye, foot, this.night);
    for (const p of this.stage.picks) p(eye, this.view);
    this.trees.update(eye, this.view);
    this.props.update(eye, this.view);
    this.grass?.update(eye, this.view);
    this.ripples?.update(focus.x, focus.z, dt);
    this.sparks.update(dt, frame.solid.depthTexture);
    frame.shadows.draw(r, this.stage.scene, cam, focus, U.uSun.value, this.stage.swap, this.stage.aim);
    // the sea or the lake, whichever is near, shows the world upside down
    const lake = eye.x > PARK.x0 - 60 && eye.x < PARK.x1 + 60 && eye.z < PARK.z1 + 60 && eye.y < 60,
      level = lake ? LAKE.y : 0,
      sees = eye.y > level && (lake || eye.z > 120 || eye.y > 40 || Math.abs(eye.x - 435) < 160 || Math.abs(eye.x) > 700);
    // waves that nobody sees do not have to be worked out sixty times a second
    const deep = Math.abs(eye.x) < 760 && eye.z > -600 && eye.z < 290 && eye.y < 60,
      wet = !deep || this.occ.sees(...SEA) || this.occ.sees(...RIVER);
    this.water.sea.visible = wet;
    // from far away nobody can tell whether the sea moves sixty or twenty times a second
    const near = !deep || eye.z > 170 || Math.abs(eye.x - 435) < 150;
    if (wet ? near || this.count % 3 === 0 : this.count % 8 === 0) this.waves.update(this.time % 3600);
    if (frame.mirror && sees) {
      const f = this.flip;
      f.projectionMatrix.copy(cam.projectionMatrix);
      f.matrixAutoUpdate = f.matrixWorldAutoUpdate = false;
      f.matrixWorld.multiplyMatrices(
        new Matrix4().makeTranslation(0, 2 * level, 0).multiply(new Matrix4().makeScale(1, -1, 1)),
        cam.matrixWorld,
      );
      f.matrixWorldInverse.copy(f.matrixWorld).invert();
      f.layers.set(MIRROR_LAYER);
      frame.drawMirror(this.stage.scene, f, level);
    }
    this.water.before(
      r,
      frame.solid.textures[0]!,
      frame.solid.depthTexture,
      sees ? (frame.mirror?.texture ?? null) : null,
      level,
      this.ripples,
    );
    // the little world in paint and glass changes slowly: one of its six sides for every third picture
    if (this.count++ % 3 === 0) this.probe?.draw(frame, this.stage.scene, new Vector3(focus.x, focus.y + 1.6, focus.z));
    frame.draw(this.stage.scene, this.stage, cam);
  }
  /** steps of the weather towards what is wanted */
  become(dt: number, want: { clouds: number; rain: number; mist: number; storm: number; wind: number }): void {
    const w = this.weather;
    w.clouds = damp(w.clouds, want.clouds, 0.08, dt);
    w.rain = damp(w.rain, w.clouds > 0.7 || !want.rain ? want.rain : 0, 0.16, dt);
    if (w.rain < 0.004) w.rain = 0;
    w.wet = clamp(w.wet + (w.rain > 0.1 ? dt * 0.045 * w.rain : -dt * 0.012));
    w.mist = damp(w.mist, want.mist, 0.1, dt);
    w.storm = damp(w.storm, want.storm, 0.3, dt);
    w.wind = damp(w.wind, want.wind, 0.15, dt);
  }
  get lawnLevel(): number {
    return LEVEL;
  }
}
