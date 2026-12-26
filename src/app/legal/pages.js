import { $, $$, esc } from '../core/dom.js';
import { R, cur } from '../core/routes.js';
import { session } from '../core/state.js';
import { LANG, tr } from '../i18n/translate.js';

/* Privacy, terms, refunds, cookies and contact. The words are in src/features/legal, in three languages, so that the app and
   the pages for search engines (tools/pages.ts) always say the same. */
const TITLE = {
  privacy: 'Privacy Policy',
  terms: 'Terms of Service',
  refunds: 'Refund Policy',
  cookies: 'Cookie Policy',
  contact: 'Contact',
};

function draw(id, { DOCS, bits, dateText, isList, isRows, SINCE }) {
  const l = { en: 0, ms: 1, zh: 2 }[LANG] || 0,
    line = x =>
      bits(x[l])
        .map(b =>
          b.to
            ? `<a href="${esc(b.to)}"${b.to.startsWith('https') ? ' target="_blank" rel="noopener noreferrer"' : ''}>${esc(b.text)}</a>`
            : esc(b.text),
        )
        .join(''),
    part = b =>
      isRows(b)
        ? `<div class="pv-tw"><table class="pv-t pv-2"><tbody>${b.rows.map(([name, text]) => `<tr><td>${line(name)}</td><td>${line(text)}</td></tr>`).join('')}</tbody></table></div>`
        : isList(b)
          ? `<ul>${b.list.map(x => `<li>${line(x)}</li>`).join('')}</ul>`
          : `<p>${line(b)}</p>`,
    d = DOCS[id];
  $('#page').innerHTML =
    `<div class="pv wrap"><button class="pv-back" data-go="${session ? 'dashboard' : 'welcome'}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>${tr('Back to home')}</button><header class="pv-hd"><p class="pv-eb">${tr('Legal')}</p><h1>${tr(TITLE[id])}</h1>${id === 'contact' ? '' : `<p class="pv-dt">${tr('Effective date')}: ${dateText(SINCE, l)}</p>`}<p class="pv-note" data-notr>${line(d.lead)}</p></header>
   <div class="pv-grid"><nav data-notr class="pv-toc" aria-label="${tr('Contents')}"><p>${tr('Contents')}</p><ol>${d.s.map((s, i) => `<li><a href="#" data-pv="${i}">${line(s.h)}</a></li>`).join('')}</ol></nav>
   <article data-notr class="pv-body">${d.s.map((s, i) => `<section class="pv-s" id="pv${i}"><h2>${i + 1}. ${line(s.h)}</h2>${s.b.map(part).join('')}</section>`).join('')}</article></div></div>`;
  $$('[data-pv]').forEach(
    a =>
      (a.onclick = e => {
        e.preventDefault();
        const t = $('#pv' + a.dataset.pv);
        if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }),
  );
}

let texts = null;
function legalPage(id) {
  if (texts) return draw(id, texts);
  $('#page').innerHTML = `<div class="pv wrap" role="status"><p class="muted">${tr('Loading…')}</p></div>`;
  import('../../features/legal/all')
    .then(m => {
      texts = m;
      if (cur === id) draw(id, m);
    })
    .catch(e => {
      console.warn(e);
      if (cur === id)
        $('#page').innerHTML =
          `<div class="pv wrap" role="alert"><p>${tr('This page could not load.')} ${tr('Check your internet connection, then try again.')}</p></div>`;
    });
}

export function init() {
  for (const id of Object.keys(TITLE)) R[id] = () => legalPage(id);
}
