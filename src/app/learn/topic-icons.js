import { isDark } from '../core/theme.js';
import { G } from '../core/state.js';
import { curGet, curNext } from './course-state.js';

/* how well the child knows a topic, 0 to 100 */
export const topM = id => G.mastery[id];

export function arcSVG(sec, goalMin) {
  const pct = Math.max(0, Math.min(0.999, sec / 60 / Math.max(1, goalMin))),
    a = Math.PI * (1 - pct),
    cx = 90,
    cy = 92,
    r = 70,
    x = +(cx + r * Math.cos(a)).toFixed(1),
    y = +(cy - r * Math.sin(a)).toFixed(1),
    dk = isDark();
  const rays = dk
    ? ''
    : [0, 1, 2, 3, 4, 5, 6, 7]
        .map(i => {
          const t = (i * Math.PI) / 4,
            c = Math.cos(t),
            s2 = Math.sin(t);
          return `<line x1="${(x + c * 20).toFixed(1)}" y1="${(y + s2 * 20).toFixed(1)}" x2="${(x + c * 26).toFixed(1)}" y2="${(y + s2 * 26).toFixed(1)}" stroke="var(--sun)" stroke-width="4" stroke-linecap="round"/>`;
        })
        .join('');
  return `<svg viewBox="0 0 180 112" width="210" height="130" role="img" aria-label="${Math.round(pct * 100)} percent of today's goal"><path d="M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}" fill="none" stroke="var(--line)" stroke-width="12" stroke-linecap="round"/>${pct > 0.01 ? `<path d="M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${x} ${y}" fill="none" stroke="var(--brand2)" stroke-width="12" stroke-linecap="round"/>` : ''}${rays}<circle cx="${x}" cy="${y}" r="15" fill="${dk ? '#f4e9bd' : 'var(--sun)'}"/>${dk ? `<circle cx="${x - 5}" cy="${y - 4}" r="3" fill="#e2d49a"/><circle cx="${x + 5}" cy="${y + 5}" r="4" fill="#e2d49a"/>` : ''}<text x="${cx}" y="${cy + 16}" text-anchor="middle" font-size="11" font-weight="700" fill="var(--muted)">${Math.round(pct * 100)}% of goal</text></svg>`;
}

/* where "start my lesson" leads: the next lesson, then the class test, then the class itself */
export function hpGoTo() {
  try {
    const nx = curNext();
    if (nx) return 'learn-cu-' + nx.id;
    const c = curGet();
    return c.grad ? 'learn' : 'learn-exam';
  } catch (e) {
    return 'learn';
  }
}
