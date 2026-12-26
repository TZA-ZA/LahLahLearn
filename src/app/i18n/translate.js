import { lsGet, lsSet, toast } from '../core/dom.js';
import { route } from '../core/router.js';
import { segPill } from '../core/segments.js';
import { LANGS } from './langs.js';

export let LANG;

/* The Malay and Chinese words are the biggest part of the app, so they are fetched only when one of the two is used. */
let LD = {},
  LP = [],
  lists = null;
export const loadLists = () =>
  (lists ??= import('./strings.js').then(
    m => {
      LD = m.LD;
      LP = m.LP;
    },
    e => {
      lists = null;
      throw e;
    },
  ));
export const wordsReady = () => (LANG === 'en' ? Promise.resolve() : loadLists().catch(e => console.warn('No words:', e)));

export function tr(s, l) {
  l = l || LANG;
  if (l === 'en' || typeof s !== 'string') return s;
  const m = s.match(/^(\s*)([\s\S]*?)(\s*)$/),
    t = m[2];
  if (!t) return s;
  const i = l === 'ms' ? 0 : 1;
  let r = null;
  const dot = /^(.*[^.!?])\.$/.exec(t);
  if (LD[t]) r = LD[t][i];
  /* a word or name that ends a spoken sentence */ else if (dot && LD[dot[1]]) r = LD[dot[1]][i] + (l === 'zh' ? '。' : '.');
  else {
    for (const p of LP) {
      const q = t.match(p[0]);
      if (q) {
        r = p[i + 1]
          .replace(/~(\d)/g, (_, n) => tr(q[n].toLowerCase(), l).replace(/^./, c => c.toUpperCase()))
          .replace(/@(\d)/g, (_, n) => tr(q[n], l))
          .replace(/\$(\d)/g, (_, n) => q[n]);
        break;
      }
    }
    if (r === null && t.includes(' · ')) {
      const ps = t.split(' · '),
        o = ps.map(x => tr(x, l));
      if (o.some((x, k) => x !== ps[k])) r = o.join(' · ');
    }
    if (r === null && /[.!?]\s+\S/.test(t)) {
      const ps = t.replace(/([.!?])\s+/g, '$1\n').split('\n'),
        o = ps.map(x => tr(x, l));
      if (ps.length > 1 && o.some((x, k) => x !== ps[k])) r = o.join(l === 'zh' ? '' : ' ');
    }
  }
  return r === null ? s : m[1] + r + m[3];
}

const TRN = new WeakMap();

const TRA = new WeakMap();

const TRATT = ['placeholder', 'aria-label', 'title', 'alt'];

let trBusy = false;

let trTimer = 0;

let trObs = null;

function trWalk(root) {
  trBusy = true;
  try {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: n => {
        const p = n.parentNode;
        return p &&
          (/^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA)$/.test(p.nodeName) ||
            (p.closest && (p.closest('[data-notr],[data-tr]') || p).matches('[data-notr]')))
          ? NodeFilter.FILTER_REJECT
          : NodeFilter.FILTER_ACCEPT;
      },
    });
    let n;
    while ((n = w.nextNode())) {
      const r = TRN.get(n),
        o = r && n.data === r.t ? r.o : n.data,
        t = tr(o);
      if (t !== n.data) n.data = t;
      if (t !== o || r) TRN.set(n, { o, t });
    }
    const els = root.nodeType === 1 ? [root, ...root.querySelectorAll(TRATT.map(a => '[' + a + ']').join(','))] : [];
    els.forEach(e =>
      TRATT.forEach(a => {
        if (!e.hasAttribute || !e.hasAttribute(a)) return;
        let m = TRA.get(e);
        if (!m) {
          m = {};
          TRA.set(e, m);
        }
        const r = m[a],
          cur = e.getAttribute(a),
          o = r && cur === r.t ? r.o : cur,
          t = tr(o);
        if (t !== cur) e.setAttribute(a, t);
        if (t !== o || r) m[a] = { o, t };
      }),
    );
  } finally {
    trBusy = false;
  }
}

function trAll() {
  trWalk(document.body);
  try {
    document.querySelectorAll('.seg').forEach(segPill);
  } catch (e) {}
  try {
    if (!trAll.t0) trAll.t0 = document.title;
    document.title = LANG === 'en' ? trAll.t0 : tr(trAll.t0);
  } catch (e) {}
}

/* an English word with two meanings: in the other languages it is translated like `meant`. The element needs data-notr */
export const trAs = (en, meant) => (LANG === 'en' ? en : tr(meant));

export function trQueue() {
  if (LANG === 'en' && !trObs.had) return;
  /* never put off by the next change: on a busy page something changes all the time */
  trTimer ||= setTimeout(() => {
    trTimer = 0;
    trAll();
  }, 25);
}

export function trStart() {
  document.documentElement.lang = LANG === 'zh' ? 'zh-Hans' : LANG === 'ms' ? 'ms' : 'en';
  trObs = new MutationObserver(() => {
    if (!trBusy) trQueue();
  });
  trObs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: TRATT });
  if (LANG !== 'en') {
    trObs.had = true;
    trAll();
  }
}

/* dates are written in the chosen language */
export const dateLang = () => ({ ms: 'ms-MY', zh: 'zh-Hans' })[LANG] || 'en-GB';

export async function setLang(k) {
  if (!LANGS.some(x => x[0] === k) || k === LANG) return;
  if (k !== 'en')
    try {
      await loadLists();
    } catch (e) {
      toast(k === 'ms' ? 'Bahasa ini memerlukan internet pada kali pertama.' : '第一次使用这个语言需要联网。');
      return;
    }
  LANG = k;
  lsSet('ll.lang', k);
  document.documentElement.lang = k === 'zh' ? 'zh-Hans' : k === 'ms' ? 'ms' : 'en';
  trObs.had = true;
  try {
    route();
  } catch (e) {}
  setTimeout(() => {
    trAll();
    toast('Language: ' + LANGS.find(x => x[0] === k)[1]);
  }, 60);
}

export function init() {
  LANG = (() => {
    const v = lsGet('ll.lang');
    return LANGS.some(x => x[0] === v) ? v : 'en';
  })();
  /* the 3D Journey runs in its own frame; it borrows this dictionary so it speaks the same language */
  try {
    window.LL_TR = { lang: () => LANG, tr: x => tr(x) };
  } catch (e) {}
}
