import { $, $$, esc, toast } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { save } from '../core/progress.js';
import { P } from '../core/state.js';
import { storyOf, teller } from '../../features/stories/data';
import { LANG, tr } from '../i18n/translate.js';

/* ===== Grow every day: feelings in real life, my interests, talking, daily life ===== */
/* ---- names in stories: parents choose what their child calls them, and can make their child the hero ---- */
export function nmGet() {
  return Object.assign({ hero: false, main: '', second: '', third: '', mum: '', dad: '', gran: '', friend: '' }, (P && P.names) || {});
}

export function namesHTML() {
  const N = nmGet(),
    kid = esc((P.firstName || P.name || '').split(' ')[0]) || tr('your child');
  const f = (k, l, ph, hint, dis) =>
    `<label class="nm-f${dis ? ' off' : ''}"><b>${l}</b><input class="in" data-nm="${k}" maxlength="24" placeholder="${ph}" value="${esc(N[k] || '')}" ${dis ? 'disabled' : ''}><small class="muted">${hint}</small></label>`;
  return `<div class="card stack nm-card" style="gap:14px"><div class="row" style="gap:12px;flex-wrap:nowrap"><span class="nm-ic" aria-hidden="true">${ic('book', 22)}</span><div class="stack" style="gap:2px"><b>Names in stories</b><span class="muted small">Give the people in every story any names you like. Leave a box empty to keep the story's own name.</span></div></div>
   <label class="row nm-hero" style="justify-content:space-between;gap:12px;flex-wrap:nowrap"><span><b>Make ${kid} the main character</b><br><span class="muted small">Every story is about ${kid}.</span></span><input type="checkbox" data-nm="hero" ${N.hero ? 'checked' : ''}></label>
   <fieldset class="nm-says" ${N.hero ? '' : 'hidden'}><legend>${tr('In the story we say')}</legend>${['he', 'she'].map(x => `<label><input type="radio" name="nmSays" value="${x}" ${N.says === x ? 'checked' : ''}> ${x}</label>`).join('')}</fieldset>
   <div class="nm-grid">${f('main', 'Main character', 'Kai', 'The hero of each story', N.hero)}${f('second', 'Second character', 'Aunty May', 'A friend or grown-up who helps')}${f('third', 'Third character', 'Grandpa', 'Someone else in the story')}</div>
   <div class="nm-pv"><span class="muted small">${tr('Example')}</span><p id="nmPv"></p></div>
   <div class="row"><button class="btn pri" id="nmSave">${ic('check', 16)} Save names</button></div></div>`;
}

export function namesBind(box) {
  const pv = () => {
    const N = Object.assign({}, P.names || {});
    $$('[data-nm]', box).forEach(x => (N[x.dataset.nm] = x.type === 'checkbox' ? x.checked : x.value.trim()));
    N.says = $('[name=nmSays]:checked', box)?.value;
    $('.nm-says', box).hidden = !N.hero;
    const mi = $('[data-nm=main]', box);
    if (mi) {
      mi.disabled = !!N.hero;
      mi.closest('.nm-f').classList.toggle('off', !!N.hero);
    }
    const old = P.names;
    P.names = N;
    const S = storyOf('test'),
      tell = teller(S),
      line = tell(S.pages[0].text) + (LANG === 'zh' ? '' : ' ') + tell(S.pages[3].text);
    P.names = old;
    const e = $('#nmPv', box);
    if (e) e.textContent = line;
  };
  $$('[data-nm], [name=nmSays]', box).forEach(x => (x.oninput = x.onchange = pv));
  pv();
  const b = $('#nmSave', box);
  if (b)
    b.onclick = () => {
      const N = Object.assign({}, P.names || {});
      $$('[data-nm]', box).forEach(
        x => (N[x.dataset.nm] = x.type === 'checkbox' ? x.checked : x.value.replace(/[<>]/g, '').trim().slice(0, 24)),
      );
      N.says = $('[name=nmSays]:checked', box)?.value;
      P.names = N;
      save(true);
      toast(tr('Names saved.'));
    };
}
