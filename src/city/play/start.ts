/* Opens the city: finds out how much the device can draw, builds everything behind a loading picture, and starts the
   clock. Inside the app it talks to the page around it. */
import { WebGLRenderer } from 'three-now';
import { firstGuess, Governor, LEVELS, levelNote, levelRead, Work } from '../engine/quality';
import { h } from '../ui/dom';
import { setLang, t, type Word } from '../ui/words';
import { Game, type Host } from './game';
import { type CitySave, KEY, read } from './save';
import { CityScene } from './scene';

/** the level that was right last time on this device */
const LEVEL_KEY = 'lahlah.city.level2';
const store = {
  get(k: string): string | null {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set(k: string, v: string): void {
    try {
      localStorage.setItem(k, v);
    } catch {
      // private windows may refuse; the city works without it
    }
  },
};
/** a note for the next start: where the child stands */
const NOTE = 'lahlah.city.at';
const leaveNote = (m: { x: number; z: number; turn: number }): void => {
  try {
    sessionStorage.setItem(NOTE, JSON.stringify({ x: m.x, z: m.z, turn: m.turn, t: Date.now() }));
  } catch {
    // then it starts at home
  }
};
const here = (): Host['at'] => {
  try {
    const o = JSON.parse(sessionStorage.getItem(NOTE) ?? 'null') as { x: number; z: number; turn: number; t: number } | null;
    sessionStorage.removeItem(NOTE);
    return o && Date.now() - o.t < 90_000 && [o.x, o.z, o.turn].every(Number.isFinite) ? o : null;
  } catch {
    return null;
  }
};
type Outer = Window & { LL_TR?: { lang(): string } };
const outer = (): Outer | null => {
  try {
    return parent !== window && parent.location.origin === location.origin ? (parent as Outer) : null;
  } catch {
    return null;
  }
};

export async function start(): Promise<void> {
  const app = outer(),
    q = new URLSearchParams(location.search),
    view = document.querySelector<HTMLCanvasElement>('#view')!,
    ui = document.querySelector<HTMLElement>('#ui')!;
  let lang = q.get('lang') ?? 'en';
  try {
    lang = app?.LL_TR?.lang() ?? lang;
  } catch {
    // the app is not ready; English then
  }
  document.documentElement.lang = ['en', 'ms', 'zh'][setLang(lang)]!;
  // opened alone on the real site: the city belongs into the app, where a child's progress is known
  if (!app && !import.meta.env.DEV) {
    location.replace('../#city');
    return;
  }
  const say = (type: string, more: Record<string, unknown> = {}) =>
      app?.postMessage({ source: 'lahlah-city', type, ...more }, location.origin),
    bar = h('i'),
    step = h('p', { role: 'status' }, t('loadTown')),
    load = h('div', { class: 'load' }, h('h1', {}, t('title')), h('p', {}, t('realLife')), h('div', { class: 'bar' }, bar), step);
  ui.append(load);
  const fail = (w: Word) => {
    step.textContent = t(w);
    bar.parentElement!.hidden = true;
    if (w === 'noLoad') load.append(h('button', { class: 'main', on: () => location.reload() }, t('again')));
    say('failed');
  };
  const save: CitySave = read(store.get(KEY));
  // a child who needs calm pictures in the app gets them here from the start, and a quiet app stays quiet
  if (!save.dress && (matchMedia('(prefers-reduced-motion: reduce)').matches || app?.document.body.classList.contains('noanim')))
    save.set.calm = true;
  let r: WebGLRenderer;
  try {
    r = new WebGLRenderer({ canvas: view, powerPreference: 'high-performance', antialias: false, alpha: false });
    if (!r.extensions.has('EXT_color_buffer_float') && !r.extensions.has('EXT_color_buffer_half_float'))
      throw new Error('no float pictures');
  } catch (e) {
    console.warn('city', e);
    return fail('noGl');
  }
  const gl = r.getContext(),
    info = gl.getExtension('WEBGL_debug_renderer_info'),
    gpu = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)),
    names = LEVELS.map(l => l.name),
    chosen = names.indexOf(save.set.pic as (typeof names)[number]),
    known = levelRead(store.get(LEVEL_KEY), Date.now()),
    level = q.has('q')
      ? Number(q.get('q'))
      : chosen >= 0
        ? chosen
        : (known ?? firstGuess(gpu, matchMedia('(pointer: coarse)').matches, navigator.hardwareConcurrency || 4)),
    quality = LEVELS[level]!,
    scene = new CityScene(r, quality);
  try {
    await scene.build(p => {
      bar.style.width = `${Math.round(p * 100)}%`;
      step.textContent = t(p < 0.45 ? 'loadTown' : p < 0.7 ? 'loadTrees' : p < 0.9 ? 'loadSea' : 'loadReady');
    });
  } catch (e) {
    console.error('city', e);
    return fail('noLoad');
  }
  const host: Host = {
      save,
      at: here(),
      keep: s => {
        store.set(KEY, JSON.stringify(s));
        say('saved');
      },
      say: (text, asked) => say('say', { text, asked: !!asked }),
      tell: (type, more) => say(type, more),
      again: () => {
        step.textContent = t('smoother');
        load.classList.remove('gone');
        game.keep();
        const m = game.me3.m;
        if (!game.using && !m.swim) leaveNote(m);
        setTimeout(() => location.reload(), 500);
      },
    },
    game = new Game(scene, host, view, ui);
  game.sound.quiet = store.get('ll.mute') === '1';
  game.set();
  const resize = () => scene.frame.resize(innerWidth, innerHeight, devicePixelRatio || 1);
  resize();
  addEventListener('resize', resize);
  addEventListener('message', e => {
    if (e.origin !== location.origin || (e.data as { source?: string } | null)?.source !== 'lahlah-app') return;
    const d = e.data as { type?: string; on?: boolean };
    if (d.type === 'hold') game.hold(!!d.on);
  });
  document.addEventListener('visibilitychange', () => {
    game.sound.hold(document.hidden || game.paused);
    if (document.hidden) game.keep();
  });
  addEventListener('pagehide', () => game.keep());
  view.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    load.classList.remove('gone');
    fail('noLoad');
  });
  const gov = new Governor(),
    work = new Work(gl as WebGL2RenderingContext);
  game.held = () => gov.held;
  let last = performance.now(),
    count = 0;
  const loop = (now: number): void => {
    requestAnimationFrame(loop);
    const ms = now - last;
    last = now;
    if (game.paused || document.hidden) return;
    work.begin();
    game.tick(ms);
    work.end();
    if (++count < 90 || q.has('q')) return;
    const g = gov.tick(ms, work.ms);
    if (g === null) return;
    if (g > 0) {
      scene.frame.size = g;
      resize();
    } else if (level > 0 && save.set.pic === 'auto') {
      // even a small picture is too much: one level lower, and remember it
      store.set(LEVEL_KEY, levelNote(level - 1, Date.now()));
      gov.fresh();
      host.again();
    }
  };
  // one picture behind the curtain, so the first one that is seen is complete
  game.tick(16);
  load.classList.add('gone');
  say('ready');
  setTimeout(() => load.remove(), 1200);
  view.focus({ preventScroll: true });
  game.welcome();
  if (import.meta.env.DEV) (window as unknown as { city: unknown }).city = { game, scene, gov };
  if (!q.has('still')) requestAnimationFrame(loop);
}
