/* Keys, mouse, fingers and a game controller, all turned into the same few wishes. */
import { clamp } from '../engine/maths';

export interface Wish {
  /** to the right and forward, -1 to 1 */
  x: number;
  y: number;
  run: boolean;
  jump: boolean;
  brake: boolean;
}
export type Press = 'act' | 'phone' | 'map' | 'wave' | 'horn' | 'back' | 'up' | 'down' | 'look';

export class Input {
  readonly wish: Wish = { x: 0, y: 0, run: false, jump: false, brake: false };
  /** how much the view was dragged since the last picture */
  dragX = 0;
  dragY = 0;
  zoom = 0;
  touch = matchMedia('(pointer: coarse)').matches;
  /** seconds since the child moved the view */
  still = 99;
  /** fingers on the round stick and the buttons */
  readonly pad = { x: 0, y: 0, run: false, jump: false, brake: false, up: 0 };
  /** plane: engine lever */
  lever = 0;
  private readonly down = new Set<string>();
  private readonly fingers = new Map<number, { x: number; y: number }>();
  private padWas: boolean[] = [];
  constructor(
    view: HTMLElement,
    private readonly press: (p: Press) => void,
    private readonly awake: () => void,
    /** true while a sheet is open: keys belong to it then */
    private readonly busy: () => boolean,
  ) {
    addEventListener('keydown', e => {
      awake();
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (e.code === 'Escape' || e.code === 'KeyP' || e.code === 'Tab') {
        if (e.code === 'Tab' && this.busy()) return;
        if (e.code === 'Tab') return;
        e.preventDefault();
        if (!e.repeat) this.press(e.code === 'Escape' ? 'back' : 'phone');
        return;
      }
      if (this.busy()) return;
      const onButton = t?.tagName === 'BUTTON';
      if (/^(Arrow|Space|KeyW|KeyA|KeyS|KeyD)/.test(e.code) && !(onButton && e.code === 'Space')) e.preventDefault();
      if (!e.repeat) {
        const p = (
          { KeyE: 'act', Enter: onButton ? undefined : 'act', KeyM: 'map', KeyG: 'wave', KeyH: 'horn', KeyV: 'look' } as Record<
            string,
            Press | undefined
          >
        )[e.code];
        if (p) this.press(p);
      }
      this.down.add(e.code);
    });
    addEventListener('keyup', e => this.down.delete(e.code));
    addEventListener('blur', () => this.down.clear());
    view.addEventListener('pointerdown', e => {
      awake();
      view.focus({ preventScroll: true });
      if (e.pointerType === 'touch') this.touch = true;
      this.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try {
        view.setPointerCapture(e.pointerId);
      } catch {
        // the finger is gone already
      }
    });
    view.addEventListener('pointermove', e => {
      const f = this.fingers.get(e.pointerId);
      if (!f) return;
      if (this.fingers.size > 1) {
        const o = [...this.fingers].find(([k]) => k !== e.pointerId)![1];
        this.zoom += (Math.hypot(f.x - o.x, f.y - o.y) - Math.hypot(e.clientX - o.x, e.clientY - o.y)) * 0.012;
      } else {
        this.dragX += e.clientX - f.x;
        this.dragY += e.clientY - f.y;
        this.still = 0;
      }
      f.x = e.clientX;
      f.y = e.clientY;
    });
    const up = (e: PointerEvent) => this.fingers.delete(e.pointerId);
    view.addEventListener('pointerup', up);
    view.addEventListener('pointercancel', up);
    view.addEventListener(
      'wheel',
      e => {
        e.preventDefault();
        this.zoom += clamp(e.deltaY, -60, 60) * 0.02;
      },
      { passive: false },
    );
    view.addEventListener('contextmenu', e => e.preventDefault());
  }
  release(): void {
    this.down.clear();
    Object.assign(this.pad, { x: 0, y: 0, run: false, jump: false, brake: false, up: 0 });
  }
  read(dt: number): Wish {
    const k = (...c: string[]) => c.some(x => this.down.has(x)),
      w = this.wish;
    this.still += dt;
    w.x = (k('ArrowRight', 'KeyD') ? 1 : 0) - (k('ArrowLeft', 'KeyA') ? 1 : 0) + this.pad.x;
    w.y = (k('ArrowUp', 'KeyW') ? 1 : 0) - (k('ArrowDown', 'KeyS') ? 1 : 0) + this.pad.y;
    w.run = k('ShiftLeft', 'ShiftRight') || this.pad.run;
    w.jump = k('Space') || this.pad.jump;
    w.brake = k('Space') || this.pad.brake;
    this.lever = (k('KeyR', 'PageUp') ? 1 : 0) - (k('KeyF', 'PageDown') ? 1 : 0) + this.pad.up;
    const g = [...(navigator.getGamepads?.() ?? [])].find(Boolean);
    if (g) {
      const dead = (v = 0) => (Math.abs(v) < 0.16 ? 0 : v),
        on = g.buttons.map(b => b.pressed),
        fresh = (i: number) => on[i] && !this.padWas[i];
      w.x += dead(g.axes[0]);
      w.y -= dead(g.axes[1]);
      w.y += (g.buttons[7]?.value ?? 0) - (g.buttons[6]?.value ?? 0);
      const lx = dead(g.axes[2]),
        ly = dead(g.axes[3]);
      if (lx || ly) {
        this.dragX -= lx * 620 * dt;
        this.dragY -= ly * 420 * dt;
        this.still = 0;
      }
      w.run ||= !!on[1];
      w.jump ||= !!on[0];
      w.brake ||= !!on[1];
      if (on.some(Boolean)) this.awake();
      if (fresh(2)) this.press('act');
      if (fresh(3)) this.press('wave');
      if (fresh(9)) this.press('phone');
      if (fresh(8)) this.press('map');
      this.padWas = on;
    }
    w.x = clamp(w.x, -1, 1);
    w.y = clamp(w.y, -1, 1);
    return w;
  }
}
