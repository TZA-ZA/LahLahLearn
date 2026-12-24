import { $, $$, dstr } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { G } from '../core/state.js';

/* ---- split nav: one bar, the chosen section splits away from the rest; folds to a single pill on phones ---- */
export function splitNav(items, active, onPick) {
  const nav = document.createElement('nav');
  nav.className = 'sn';
  nav.setAttribute('aria-label', 'Care Circle sections');
  const ai = Math.max(
      0,
      items.findIndex(x => x[0] === active),
    ),
    n = items.length;
  nav.innerHTML = `<div class="sn-row">${items
    .map(([k, l], i) => {
      const L = i === 0 || i === ai || i === ai + 1,
        R = i === n - 1 || i === ai || i === ai - 1;
      return `<a href="#care" data-k="${k}" class="sn-a${i === ai ? ' on' : ''}${L ? ' l' : ''}${R ? ' r' : ''}" ${i === ai ? 'aria-current="page"' : ''}><span>${l}</span><i aria-hidden="true"></i></a>`;
    })
    .join('')}</div>
   <button class="sn-fold" aria-expanded="false" aria-label="Section: ${items[ai][1]}. Show all sections"><span>${items[ai][1]}</span>${ic('chev', 16)}</button>`;
  const as = $$('.sn-a', nav);
  as.forEach((a, i) => {
    a.onclick = e => {
      e.preventDefault();
      nav.classList.remove('open');
      if (i !== ai) onPick(a.dataset.k);
    };
    a.onpointerenter = e => {
      if (e.pointerType === 'mouse') as.forEach((b, j) => b.classList.toggle('hv', j === i && i !== ai));
    };
    a.onpointerleave = () => a.classList.remove('hv');
  });
  nav.onkeydown = e => {
    const i = as.indexOf(document.activeElement);
    if (i < 0) return;
    const m = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: n - 1 }[e.key];
    if (m === undefined) return;
    e.preventDefault();
    as[Math.max(0, Math.min(n - 1, m))].focus();
  };
  const fold = $('.sn-fold', nav);
  fold.onclick = () => {
    const o = nav.classList.toggle('open');
    fold.setAttribute('aria-expanded', o);
    if (o) (as[ai] || as[0]).focus();
  };
  /* scrub: drag along the bar and let go on a section */
  let sc = null;
  const row = $('.sn-row', nav);
  row.onpointerdown = e => {
    if (e.pointerType !== 'mouse' && e.pointerType !== 'pen' && e.pointerType !== 'touch') return;
    sc = { x: e.clientX, on: false };
  };
  row.onpointermove = e => {
    if (!sc) return;
    if (!sc.on && Math.abs(e.clientX - sc.x) < 6) return;
    if (!sc.on) {
      sc.on = true;
      try {
        row.setPointerCapture(e.pointerId);
      } catch (_) {}
      row.classList.add('scrub');
    }
    const hit = as.find(a => {
      const r = a.getBoundingClientRect();
      return e.clientX >= r.left && e.clientX <= r.right;
    });
    as.forEach(a => a.classList.toggle('hv', a === hit && !a.classList.contains('on')));
  };
  row.onpointerup = e => {
    const s = sc;
    sc = null;
    row.classList.remove('scrub');
    if (!s || !s.on) return;
    const h = as.find(a => a.classList.contains('hv'));
    as.forEach(a => a.classList.remove('hv'));
    const block = ev => {
      ev.preventDefault();
      ev.stopPropagation();
    };
    row.addEventListener('click', block, { capture: true, once: true });
    setTimeout(() => row.removeEventListener('click', block, { capture: true }), 0);
    if (h) onPick(h.dataset.k);
  };
  row.onpointercancel = () => {
    sc = null;
    row.classList.remove('scrub');
    as.forEach(a => a.classList.remove('hv'));
  };
  return nav;
}

const PG_M = [
  ['min', 'Minutes'],
  ['les', 'Lessons'],
  ['star', 'Stars'],
];

export const PG_P = [
  [7, '7D'],
  [30, '30D'],
  [90, '90D'],
  [12, '12M'],
];

export function pgVal(k, metric) {
  if (metric === 'min') return Math.round((G.mins[k] || 0) / 6) / 10;
  if (metric === 'les') return (G.dl || {})[k] || 0;
  return (G.ds || {})[k] || 0;
}

export function pgData(metric, per) {
  const cur = [],
    prev = [];
  if (per === 12) {
    const now = new Date(),
      sumM = (y, m) => {
        let t = 0;
        const pre = `${y}-${String(m + 1).padStart(2, '0')}-`,
          src = metric === 'min' ? G.mins : metric === 'les' ? G.dl || {} : G.ds || {};
        for (const k in src) if (k.startsWith(pre)) t += src[k];
        return metric === 'min' ? Math.round(t / 6) / 10 : t;
      };
    for (let i = 23; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1),
        o = {
          k: dstr(d),
          lab: d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }),
          sh: d.toLocaleDateString('en-GB', { month: 'short' }),
          v: sumM(d.getFullYear(), d.getMonth()),
        };
      (i >= 12 ? prev : cur).push(o);
    }
  } else {
    for (let i = per * 2 - 1; i >= 0; i--) {
      const d = new Date(Date.now() - i * 864e5),
        k = dstr(d),
        o = {
          k,
          lab: d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }),
          sh: d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
          v: pgVal(k, metric),
        };
      (i >= per ? prev : cur).push(o);
    }
  }
  return { cur, prev };
}

export const PGW = 400;

export const PGH = 120;

const PGY = 10;

export const pgY = h => PGY + (1 - h) * (PGH - PGY * 2);

export function pgPath(hs) {
  if (!hs.length) return '';
  const p = hs.map((h, i) => [(i / Math.max(1, hs.length - 1)) * PGW, pgY(h)]);
  let d = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] || p[i],
      b = p[i],
      c = p[i + 1],
      e = p[i + 2] || c;
    d += `C${(b[0] + (c[0] - a[0]) / 6).toFixed(1)} ${(b[1] + (c[1] - a[1]) / 6).toFixed(1)} ${(c[0] - (e[0] - b[0]) / 6).toFixed(1)} ${(c[1] - (e[1] - b[1]) / 6).toFixed(1)} ${c[0].toFixed(1)} ${c[1].toFixed(1)}`;
  }
  return d;
}
