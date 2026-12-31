/* What stays on the screen while playing. Few things on purpose: the next idea with an arrow, the coins, the phone, a
   small map, and one button that does whatever is possible here. */
import type { Input, Press } from '../play/input';
import { h, pic } from './dom';
import { t, type Word } from './words';

export type Drive = 'foot' | 'car' | 'boat' | 'plane';
export class Hud {
  readonly root = h('div', { class: 'hud' });
  readonly small = h('canvas', { width: 220, height: 220, 'aria-hidden': 'true' });
  private readonly coins = h('b', {}, '0');
  private readonly task = h('button', { class: 'task' });
  private readonly taskArrow = pic('up', 22, 'turn');
  private readonly taskText = h('b');
  private readonly taskFar = h('small');
  private readonly act = h('button', { class: 'act', hidden: true });
  private readonly note = h('p', { class: 'note', role: 'status', 'aria-live': 'polite', hidden: true });
  private readonly gauge = h('div', { class: 'gauge', hidden: true });
  private readonly kmh = h('b', {}, '0');
  private readonly unit = h('small', {}, 'km/h');
  private readonly limit = h('span', { class: 'limit', role: 'img', hidden: true });
  private readonly extra = h('small', { class: 'extra' });
  private readonly pad = h('div', { class: 'pad' });
  private readonly knob = h('i');
  private readonly keys = h('div', { class: 'keys' });
  private noteTimer = 0;
  private mode: Drive | '' = '';
  private last = '';
  private coinShown = 0;
  constructor(
    private readonly input: Input,
    private readonly press: (p: Press) => void,
    onTask: () => void,
  ) {
    const map = h('button', { class: 'mini', 'aria-label': t('map'), on: () => press('map') }, this.small);
    this.task.append(this.taskArrow, h('span', {}, this.taskText, this.taskFar));
    this.task.addEventListener('click', onTask);
    this.act.addEventListener('click', () => press('act'));
    this.gauge.append(this.limit, h('span', { class: 'speed' }, this.kmh, this.unit), this.extra);
    const stick = h('div', { class: 'stick', role: 'img', 'aria-label': t('stick') }, this.knob);
    this.pad.append(stick, this.keys);
    this.root.append(
      h(
        'div',
        { class: 'top' },
        h('span', { class: 'coins', role: 'status' }, pic('coin', 22), this.coins),
        h('button', { class: 'phone', on: () => press('phone') }, pic('phone', 24), h('span', {}, t('phone'))),
      ),
      map,
      this.task,
      this.note,
      this.act,
      this.gauge,
      this.pad,
    );
    this.hold(stick);
  }
  private hold(stick: HTMLElement): void {
    let id = -1;
    const move = (e: PointerEvent) => {
        const b = stick.getBoundingClientRect(),
          r = b.width / 2,
          x = (e.clientX - b.left - r) / (r * 0.72),
          y = (e.clientY - b.top - r) / (r * 0.72),
          l = Math.max(1, Math.hypot(x, y));
        this.input.pad.x = Math.abs(x / l) < 0.1 ? 0 : x / l;
        this.input.pad.y = Math.abs(y / l) < 0.1 ? 0 : -y / l;
        this.knob.style.transform = `translate(${(x / l) * r * 0.6}px,${(y / l) * r * 0.6}px)`;
      },
      end = (e: PointerEvent) => {
        if (e.pointerId !== id) return;
        id = -1;
        this.input.pad.x = this.input.pad.y = 0;
        this.knob.style.transform = '';
      };
    stick.addEventListener('pointerdown', e => {
      e.preventDefault();
      id = e.pointerId;
      this.input.touch = true;
      stick.setPointerCapture(id);
      move(e);
    });
    stick.addEventListener('pointermove', e => {
      if (e.pointerId === id) move(e);
    });
    stick.addEventListener('pointerup', end);
    stick.addEventListener('pointercancel', end);
  }
  private key(name: Word, icon: string, k: 'run' | 'jump' | 'brake' | 'more' | 'less' | Press, wide = false): HTMLButtonElement {
    const b = h('button', { class: wide ? 'wide' : '', 'aria-label': t(name) }, pic(icon, 26), h('span', {}, t(name))),
      pad = this.input.pad,
      set = (on: boolean) => {
        if (k === 'run' || k === 'jump' || k === 'brake') pad[k] = on;
        else if (k === 'more' || k === 'less') pad.up = on ? (k === 'more' ? 1 : -1) : 0;
        b.classList.toggle('down', on);
      };
    if (['wave', 'horn', 'look'].includes(k)) b.addEventListener('click', () => this.press(k as Press));
    else {
      b.addEventListener('pointerdown', e => {
        e.preventDefault();
        b.setPointerCapture(e.pointerId);
        set(true);
      });
      for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => set(false));
    }
    return b;
  }
  /** which buttons a finger needs now */
  setMode(m: Drive): void {
    if (m === this.mode) return;
    this.mode = m;
    this.root.dataset.mode = m;
    this.keys.replaceChildren(
      ...(m === 'foot'
        ? [this.key('bWave', 'hand', 'wave'), this.key('bJump', 'jump', 'jump'), this.key('bRun', 'run', 'run', true)]
        : m === 'car'
          ? [this.key('bHorn', 'horn', 'horn'), this.key('bBrake', 'brake', 'brake', true)]
          : m === 'plane'
            ? [this.key('bBrake', 'brake', 'brake'), this.key('bLess', 'down', 'less'), this.key('bMore', 'up', 'more', true)]
            : [this.key('bHorn', 'horn', 'horn')]),
    );
    this.gauge.hidden = m === 'foot';
  }
  touch(on: boolean): void {
    this.root.classList.toggle('touch', on);
  }
  money(n: number, dt: number): void {
    // the number runs to its new value
    const d = n - this.coinShown;
    if (!d) return;
    this.coinShown = Math.abs(d) < 1 || dt > 1 ? n : this.coinShown + Math.sign(d) * Math.max(1, Math.abs(d) * Math.min(1, dt * 6));
    this.coins.textContent = Math.round(this.coinShown).toLocaleString('en');
    this.coins.parentElement!.setAttribute('aria-label', t('coins', { n }));
  }
  goal(text: string, far: number | null, angle: number, icon = false): void {
    const f = far === null ? '' : t('metres', { n: far > 100 ? Math.round(far / 10) * 10 : Math.round(far / 5) * 5 });
    if (this.taskText.textContent !== text) this.taskText.textContent = text;
    if (this.taskFar.textContent !== f) this.taskFar.textContent = f;
    this.taskArrow.style.transform = `rotate(${(-angle).toFixed(2)}rad)`;
    this.taskArrow.hidden = icon || far === null;
  }
  offer(text: string | null, icon = 'check'): void {
    const k = text === null ? '' : text + icon;
    if (k === this.last) return;
    this.last = k;
    this.act.hidden = text === null;
    if (text !== null) this.act.replaceChildren(pic(icon, 26), h('span', {}, text), h('kbd', {}, 'E'));
  }
  speed(kmh: number, limit: number, over: boolean, extra: string): void {
    const s = String(Math.round(kmh));
    if (this.kmh.textContent !== s) this.kmh.textContent = s;
    const l = limit ? String(limit) : '';
    if (this.limit.textContent !== l) {
      this.limit.textContent = l;
      this.limit.hidden = !limit;
      this.limit.setAttribute('aria-label', t('limit', { n: limit }));
    }
    this.gauge.classList.toggle('over', over);
    if (this.extra.textContent !== extra) this.extra.textContent = extra;
  }
  tell(text: string, secs = 5): void {
    this.note.textContent = text;
    this.note.hidden = false;
    clearTimeout(this.noteTimer);
    this.noteTimer = window.setTimeout(() => (this.note.hidden = true), secs * 1000);
  }
  hush(): void {
    this.note.hidden = true;
  }
}
