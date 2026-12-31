/* A sheet of paper beside the city: on a computer it lies on the right, on a phone it comes up from the bottom. The city
   stays visible and waits. */
import { clear, h, pic } from './dom';
import { t } from './words';

type Build = (s: Sheet) => { title: string; icon?: string; body: (Node | string | null | undefined | false)[] };
export class Sheet {
  readonly root = h('section', { class: 'sheet', role: 'dialog', 'aria-labelledby': 'sheet-t', hidden: true });
  private readonly head = h('h1', { id: 'sheet-t', tabindex: '-1' });
  private readonly sign = h('span');
  private readonly body = h('div', { class: 'body' });
  private readonly backB: HTMLButtonElement;
  private readonly trail: Build[] = [];
  private focusBack: Element | null = null;
  constructor(
    private readonly closed: () => void,
    private readonly tap: () => void,
  ) {
    this.backB = h('button', { class: 'round', 'aria-label': t('back'), on: () => this.back() }, pic('back'));
    this.root.append(
      h(
        'header',
        {},
        this.backB,
        this.sign,
        this.head,
        h('button', { class: 'round', 'aria-label': t('close'), on: () => this.close() }, pic('close')),
      ),
      this.body,
    );
    this.root.addEventListener('click', e => {
      if ((e.target as Element).closest('button')) this.tap();
    });
    this.root.addEventListener('keydown', e => {
      if (e.key !== 'Tab') return;
      const all = [...this.root.querySelectorAll<HTMLElement>('button:not([disabled]),input,[href]')].filter(x => x.offsetParent),
        first = all[0],
        last = all[all.length - 1];
      if (!first || !last) return;
      if (e.shiftKey && (document.activeElement === first || document.activeElement === this.head)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });
  }
  get open(): boolean {
    return !this.root.hidden;
  }
  private draw(focus: boolean): void {
    const b = this.trail[this.trail.length - 1];
    if (!b) return;
    const { title, icon, body } = b(this);
    this.head.textContent = title;
    clear(this.sign, icon ? pic(icon, 26) : null);
    this.sign.hidden = !icon;
    this.backB.hidden = this.trail.length < 2;
    clear(this.body, ...body);
    if (focus) {
      this.body.scrollTop = 0;
      this.head.focus({ preventScroll: true });
    }
  }
  /** a new sheet, with nothing to go back to */
  start(b: Build): void {
    if (!this.open) this.focusBack = document.activeElement;
    this.trail.length = 0;
    this.trail.push(b);
    this.root.hidden = false;
    this.draw(true);
  }
  /** one step deeper */
  go(b: Build): void {
    this.trail.push(b);
    this.draw(true);
  }
  /** instead of this one */
  swap(b: Build): void {
    this.trail[this.trail.length - 1] = b;
    this.draw(true);
  }
  /** the same sheet again, after something has changed */
  again(): void {
    const a = document.activeElement,
      k = a instanceof HTMLElement && this.body.contains(a) ? a.dataset.k : undefined,
      top = this.body.scrollTop;
    this.draw(false);
    this.body.scrollTop = top;
    if (k) this.body.querySelector<HTMLElement>(`[data-k="${CSS.escape(k)}"]`)?.focus({ preventScroll: true });
  }
  back(): void {
    if (this.trail.length < 2) return this.close();
    this.trail.pop();
    this.draw(true);
  }
  close(): void {
    if (!this.open) return;
    this.root.hidden = true;
    this.trail.length = 0;
    clear(this.body);
    if (this.focusBack instanceof HTMLElement) this.focusBack.focus({ preventScroll: true });
    this.closed();
  }
}
export type { Build };
