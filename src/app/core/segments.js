import { shrink } from '../../shared/mouse';
import { $, $$ } from './dom.js';

export function segPill(seg) {
  if (!seg) return;
  const set = () => {
    const on = $('button.on', seg),
      pl = $('.pill', seg);
    if (on && pl) {
      pl.style.left = on.offsetLeft + 'px';
      pl.style.width = on.offsetWidth + 'px';
      pl.style.top = on.offsetTop + 'px';
      pl.style.height = on.offsetHeight + 'px';
      pl.style.bottom = 'auto';
    }
    /* on a phone the bar scrolls: the chosen tab must be in sight */
    if (on && seg.scrollWidth > seg.clientWidth) {
      const a = on.getBoundingClientRect(),
        b = seg.getBoundingClientRect();
      if (a.left < b.left + 8 || a.right > b.right - 8) seg.scrollLeft += (a.left + a.width / 2 - b.left - b.width / 2) / shrink();
    }
  };
  set();
  /* keep the highlight under the chosen tab when fonts load, words get translated or the bar resizes */
  if (window.ResizeObserver) {
    if (seg._ro) seg._ro.disconnect();
    seg._ro = new ResizeObserver(() => set());
    seg._ro.observe(seg);
    $$('button', seg).forEach(b => seg._ro.observe(b));
  }
  try {
    document.fonts && document.fonts.ready.then(set);
  } catch (e) {}
}

export function mkSeg(id, items, cur) {
  return `<div class="seg" id="${id}" role="group"><i class="pill"></i>${items.map(([k, l]) => `<button data-k="${k}" class="${k === cur ? 'on' : ''}">${l}</button>`).join('')}</div>`;
}
