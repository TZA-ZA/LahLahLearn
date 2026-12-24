/* The computer friend. It answers after a little think, gets some wrong, and walks behind the child in the 3D worlds. */
import { WARDROBE } from '../../shared/outfits';
import type { Card } from '../../shared/visitors';
import { t } from '../kit/i18n';
import type { Room } from './room';

const some = <T>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)]!;

export function botCard(me: Card): Card {
  const outfits = WARDROBE.filter(x => x.slot === 'outfit'),
    hats = WARDROBE.filter(x => x.slot === 'hat');
  return {
    id: 'computer',
    name: t('Robo'),
    buddy: some((['pip', 'cloud', 'fox'] as const).filter(k => k !== me.buddy)),
    wear: { outfit: some(outfits).id, hat: some(hats).id },
  };
}

export function startBot(r: Room, id: string): void {
  const say = (m: unknown) => r.receive(id, m);
  const timers = new Set<number>();
  const later = (ms: number, f: () => void) => {
    const n = window.setTimeout(() => {
      timers.delete(n);
      f();
    }, ms);
    timers.add(n);
  };
  let trail: { x: number; y?: number; z: number }[] = [];
  let at: { x: number; y?: number; z: number; h: number } | null = null;
  let quiet = 0;

  const walk = window.setInterval(() => {
    if (!trail.length) return;
    // a few steps behind the child, on ground the child has already walked on
    const goal = trail[Math.max(0, trail.length - 9)]!;
    if (!at) at = { ...goal, h: 0 };
    const dx = goal.x - at.x,
      dz = goal.z - at.z,
      d = Math.hypot(dx, dz);
    const go = d > 0.4;
    if (go) {
      const k = Math.min(1, 1.5 / d);
      at = { x: at.x + dx * k, y: goal.y, z: at.z + dz * k, h: Math.atan2(dx, dz) };
      quiet = 0;
    } else quiet++;
    if (go || quiet % 10 === 1) say({ t: 'pos', ...at, go });
    if (quiet === 30) say({ t: 'react', e: some([0, 3, 4]) });
  }, 200);

  const off = r.on(e => {
    if (e.k !== 'sent') return;
    const m = e.m;
    if (m.t === 'pos') {
      trail.push({ x: m.x, y: m.y, z: m.z });
      if (trail.length > 60) trail = trail.slice(-40);
    }
    if (m.t === 'at') later(2400 + Math.random() * 3600, () => say({ t: 'ans', q: m.q, ok: Math.random() < 0.72 }));
    if (m.t === 'help') later(700, () => say({ t: 'react', e: 2 }));
    if (m.t === 'react') later(900, () => say({ t: 'react', e: some([0, 1, 3, 4]) }));
  });
  r.wire = {
    send: () => undefined,
    close: () => {
      off();
      clearInterval(walk);
      timers.forEach(clearTimeout);
    },
  };
}
