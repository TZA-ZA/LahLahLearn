import { dateLang } from '../i18n/translate.js';
import { dstr } from '../core/dom.js';
import { G } from '../core/state.js';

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
          lab: d.toLocaleDateString(dateLang(), { month: 'short', year: 'numeric' }),
          sh: d.toLocaleDateString(dateLang(), { month: 'short' }),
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
          lab: d.toLocaleDateString(dateLang(), { weekday: 'short', day: 'numeric', month: 'short' }),
          sh: d.toLocaleDateString(dateLang(), { day: 'numeric', month: 'short' }),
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
