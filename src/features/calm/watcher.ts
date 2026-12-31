/* Listens for the small signs all over the app and decides what to do about them. Runs only while a child is using the app. */
import { calmOpen } from '../../app/calm/state.js';
import { cur } from '../../app/core/routes.js';
import { curArg } from '../../app/pip/config.js';
import { way as helps } from '../../app/family/ways.js';
import { child, kidMode, progress, save, signedIn, today, todayStr } from '../kit/app';
import { mountIn } from '../kit/mount';
import { createElement } from 'react';
import { openCalm, ready, type Reason } from './bridge';
import { sheet } from './Friend';
import { Burst, learn, type Learned, type Sign, Signs, Switches, Taps, type Verdict, type When } from './signs';

export interface CalmSettings {
  /** begins by itself when it gets too much */
  auto?: boolean;
  when?: When;
  /** ask first, also when the signs are strong */
  ask?: boolean;
  learned?: Learned;
}
export const settings = (): CalmSettings => {
  const c = child() as { calm?: CalmSettings } | null;
  if (!c) return {};
  return typeof c.calm === 'object' && c.calm ? c.calm : (c.calm = {});
};
export function change(k: Partial<CalmSettings>): void {
  Object.assign(settings(), k);
  save(true);
}

/** Pages for grown-ups, and pages before a child is chosen. */
const OFF = [
    'welcome',
    'auth',
    'onboard',
    'who',
    'care',
    'profile',
    'pricing',
    'school',
    'guides',
    'places',
    'chat',
    'community',
    'privacy',
    'terms',
    'refunds',
    'cookies',
    'home',
    'team',
    'helping',
    'billing',
    'join',
    'locked',
  ],
  /** pages that only lead somewhere: home, the rooms and every page where the child picks something */
  PLACE = /^#(dashboard|room(-|$)|(myworld|learn|signs|world|explore|clips)$|learn-(make|grow)-[a-z]+(-low)?$)/;
/** Here fast fingers, shaking and dancing are the game. */
const wild = (): boolean =>
  ['myworld', 'journey', 'city', 'explore', 'play', 'friends', 'wardrobe'].includes(cur) ||
  (cur === 'learn' && /draw|trace|make-(?!story)|quest/.test(curArg || ''));
const REST_FOR = 10 * 60_000,
  A_DAY = 8;

const signs = new Signs();
let quiet = 0,
  asking = false,
  /** takes the question away when the signs get stronger */
  unask: (() => void) | null = null;

const on = (): boolean => signedIn() && !!progress() && kidMode() && !calmOpen && !OFF.includes(cur) && settings().auto !== false;
const now = (): number => performance.now();

export function feel(sign: Sign, by: number): void {
  if (by > 0 && on()) signs.add(now(), sign, by);
}
export function sense(sign: Sign, value: number): void {
  // a dance has the same movements
  if (value > 0 && on() && !(sign === 'body' && wild())) signs.hold(now(), sign, value);
}
export function goesWell(): void {
  signs.ease(now(), 'wrong', 0.7);
  signs.ease(now(), 'taps', 0.4);
}
/** After a rest nothing asks again for ten minutes. */
export function rested(minutes = 10): void {
  quiet = Date.now() + minutes * 60_000;
  signs.clear();
}

/** How often it began by itself today. */
function begun(add = 0): number {
  const g = progress()!,
    n = ((g.autoCalmN as Record<string, number> | undefined) ?? (g.autoCalmN = {})) as Record<string, number>,
    d = todayStr();
  if (add) {
    for (const k of Object.keys(n)) if (k !== d) delete n[k];
    n[d] = (n[d] ?? 0) + add;
  }
  return n[d] ?? 0;
}
function count(which: 'upsetN' | 'focusN' | 'tiredN'): void {
  const g = progress()!,
    n = ((g[which] as Record<string, number> | undefined) ?? (g[which] = {})) as Record<string, number>;
  n[todayStr()] = (n[todayStr()] ?? 0) + 1;
}

function begin(why: Reason[]): void {
  begun(1);
  count(why[0] === 'tired' ? 'tiredN' : 'upsetN');
  save();
  openCalm({ auto: true, why });
}

/** A friendly question first. `why` stays empty when the child only looks tired or far away. */
function ask(kind: 'rest' | 'tired' | 'focus', why: Sign[] = []): void {
  if (asking) return;
  asking = true;
  if (kind === 'focus') count('focusN');
  save();
  void import('./Offer')
    .then(m => {
      const close = mountIn(
        document.body,
        createElement(m.Offer, {
          kind,
          onDone: (yes: boolean | null) => {
            if (!asking) return;
            unask?.();
            if (why.length && yes !== null) change({ learned: learn(settings().learned ?? {}, why, yes) });
            if (yes) {
              (today() as { breaks: number }).breaks++;
              openCalm({ why: why.length ? why : kind === 'tired' ? ['tired'] : [] });
            } else rested(yes === false ? 5 : 3);
          },
        }),
      );
      unask = () => {
        asking = false;
        unask = null;
        close();
      };
    })
    .catch(() => (asking = false));
}
export function offer(kind: 'tired' | 'focus'): void {
  if (!on() || Date.now() < quiet) return;
  quiet = Date.now() + REST_FOR;
  if (kind === 'tired' && !settings().ask && begun() < A_DAY) return begin(['tired']);
  ask(kind);
}

export function decide(v: Verdict): void {
  if (v.level === 'fine' || Date.now() < quiet || document.hidden) return;
  if (v.level === 'rest' && !settings().ask && begun() < A_DAY) {
    unask?.();
    quiet = Date.now() + REST_FOR;
    begin(v.why);
  } else ask('rest', v.why);
}

export function init(): void {
  ready({ feel, sense, goesWell, offer });
  const taps = new Taps(),
    ways = new Switches(),
    keys = new Burst(1.6, 14, 0.3),
    turns = new Burst(3, 8, 0.25),
    jolts = new Burst(2.5, 4, 0.22);

  let place = true,
    down = 0;
  addEventListener('hashchange', () => {
    const by = ways.page(now(), location.hash, place);
    place = PLACE.test(location.hash);
    feel('switch', by);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) ways.hide(now());
    else feel('switch', ways.show(now()));
  });

  document.addEventListener(
    'pointerdown',
    e => {
      down++;
      if (!on() || wild() || (e.pointerType === 'mouse' && e.button)) return;
      const at = e.target as Element,
        hit = at.closest?.('button,a,input,textarea,select,label,canvas,video,[role],[data-go],[data-tap]');
      // counting ducks or beating a drum: the same picture is meant to be tapped
      if (hit?.matches('canvas,video,[data-tap]')) return;
      const what = hit && !hit.matches('main,[role="dialog"],[role="main"]') ? hit : null;
      feel('taps', taps.tap(now(), what, down, e.pointerType === 'touch' ? Math.min(e.width, e.height) : 0));
    },
    true,
  );
  for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => (down = Math.max(0, down - 1)), true);

  document.addEventListener(
    'keydown',
    e => {
      if (!e.repeat && !wild() && !e.ctrlKey && !e.metaKey) feel('keys', keys.hit(now()));
    },
    true,
  );

  let y = 0,
    way = 0;
  addEventListener(
    'scroll',
    () => {
      const d = Math.sign(scrollY - y);
      if (Math.abs(scrollY - y) < 30) return;
      y = scrollY;
      if (d && d !== way) {
        way = d;
        if (!wild()) feel('scroll', turns.hit(now()));
      }
    },
    { passive: true },
  );

  // a tablet that is shaken or hit. Devices that want to be asked for this are left alone
  const M = window.DeviceMotionEvent as (typeof DeviceMotionEvent & { requestPermission?: unknown }) | undefined;
  if (M && !M.requestPermission && matchMedia('(pointer: coarse)').matches) {
    let last = 0;
    addEventListener('devicemotion', e => {
      const a = e.acceleration;
      if (!a || a.x === null || now() - last < 120) return;
      if (Math.hypot(a.x, a.y ?? 0, a.z ?? 0) < 16) return;
      last = now();
      if (!wild()) feel('shake', jolts.hit(now()));
    });
  }

  // the corner is ready before it is needed, also when the internet is gone by then
  setTimeout(() => {
    const get = () => void import('./open').then(() => sheet()).catch(() => undefined);
    if ('requestIdleCallback' in window) requestIdleCallback(get, { timeout: 8000 });
    else get();
  }, 6000);

  setInterval(() => {
    if (!on()) return;
    const s = settings();
    signs.when = s.when ?? 'usual';
    signs.soon = helps('calm');
    signs.learned = s.learned ?? {};
    decide(signs.look(now()));
  }, 400);
}
