/* Small helper to make parts of the page. Texts are always set as text, never as code. */
import { icon } from './icons';

type Child = Node | string | null | undefined | false;
type Props = { class?: string; on?: (e: Event) => void; icon?: string; size?: number; [k: string]: unknown };
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...kids: Child[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === false || v === null) continue;
    if (k === 'on') e.addEventListener(tag === 'input' ? 'input' : 'click', v as EventListener);
    else if (k === 'icon') e.insertAdjacentHTML('afterbegin', icon(v as string, props.size));
    else if (k === 'size') continue;
    else if (k === 'class') e.className = v as string;
    else e.setAttribute(k, v === true ? '' : String(v));
  }
  if (tag === 'button' && !props.type) e.setAttribute('type', 'button');
  e.append(...kids.filter((x): x is Node | string => !!x));
  return e;
}
export const pic = (k: string, size = 24, c = ''): HTMLElement => h('span', { class: 'ic ' + c, icon: k, size });
export const stars = (n: number, label: string): HTMLElement =>
  h('span', { class: 'stars', role: 'img', 'aria-label': label }, ...[1, 2, 3].map(i => pic('star', 18, i <= n ? 'on' : '')));
export function clear(e: Element, ...kids: Child[]): void {
  e.replaceChildren(...kids.filter((x): x is Node | string => !!x));
}
