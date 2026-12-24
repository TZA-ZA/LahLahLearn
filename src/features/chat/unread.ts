import { inbox } from './api';

let last = { at: 0, n: 0 };

/** The small number next to "Messages". Asked at most every eight seconds. */
export async function showUnread(): Promise<void> {
  if (Date.now() - last.at > 8000) last = { at: Date.now(), n: (await inbox()).reduce((a, x) => a + x.unread, 0) };
  document.querySelectorAll<HTMLElement>('[data-unread]').forEach(el => {
    el.hidden = !last.n;
    el.textContent = String(last.n);
  });
}
