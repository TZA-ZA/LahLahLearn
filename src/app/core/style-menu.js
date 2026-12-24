import { $, $$, toast } from './dom.js';
import { ic } from './icons.js';
import { go, kidMode } from './router.js';
import { session } from './state.js';
import { STYLES, isDark, setStyle, setTheme, styleKey } from './theme.js';

let stylePop;

export function styleMenu() {
  const cur = styleKey();
  stylePop.innerHTML =
    '<b class="sph">Style</b>' +
    STYLES.map(
      ([k, n, d, c]) =>
        `<button class="sopt ${k === cur ? 'on' : ''}" data-st="${k}" aria-pressed="${k === cur}"><span class="swa">${c.map(x => `<i style="background:${x}"></i>`).join('')}</span><span><b>${n}</b><small>${d}</small></span></button>`,
    ).join('');
  $$('[data-st]', stylePop).forEach(
    b =>
      (b.onclick = () => {
        setStyle(b.dataset.st);
        toast('Style: ' + STYLES.find(x => x[0] === b.dataset.st)[1]);
        if (cur !== b.dataset.st && typeof renderSettingsHook === 'function') renderSettingsHook();
      }),
  );
}

function styleClose() {
  stylePop.hidden = true;
  $('#stylebtn').setAttribute('aria-expanded', 'false');
}

export function init() {
  $('#themebtn').onclick = () => setTheme(isDark() ? 'light' : 'dark');
  $('#stylebtn').innerHTML = ic('palette');
  stylePop = document.createElement('div');
  stylePop.className = 'stylepop';
  stylePop.hidden = true;
  stylePop.setAttribute('role', 'group');
  stylePop.setAttribute('aria-label', 'Choose a style');
  document.body.appendChild(stylePop);
  $('#stylebtn').onclick = e => {
    e.stopPropagation();
    if (!stylePop.hidden) {
      styleClose();
      return;
    }
    styleMenu();
    const r = e.currentTarget.getBoundingClientRect();
    stylePop.style.top = r.bottom + 10 + 'px';
    stylePop.style.right = Math.max(10, innerWidth - r.right) + 'px';
    stylePop.hidden = false;
    e.currentTarget.setAttribute('aria-expanded', 'true');
    const f = $('.sopt.on', stylePop);
    if (f) f.focus();
  };
  document.addEventListener('click', e => {
    if (!stylePop.hidden && !stylePop.contains(e.target)) styleClose();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !stylePop.hidden) {
      styleClose();
      $('#stylebtn').focus();
    }
  });
  $('#meb').onclick = () => go(session ? (kidMode() ? 'care' : 'profile') : 'auth');
}
