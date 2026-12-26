import { feat } from '../billing/prices.js';
import { openCalm } from '../../features/calm/bridge';
import { buddy, buddySVG } from '../core/buddy.js';
import { $, $$, esc, lsGet, toast } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { leftTxt, monthPts, save, today } from '../core/progress.js';
import { go } from '../core/router.js';
import { R } from '../core/routes.js';
import { G, P } from '../core/state.js';
import { isDark } from '../core/theme.js';
import { award, starTxt } from '../family/stars.js';
import { storybook } from '../home/story-art.js';
import { curGet, curNext } from './course-state.js';
import { LVP_HAND } from './learn-page.js';
import { si } from './scene-icons.js';
import { JR_STAR, RWI } from '../rewards/treasures.js';
import { SIGNS } from '../signs/data.js';
import { sfxStar } from '../sound/effects.js';
import { say } from '../voice/say.js';
import { WTOP } from '../world/goals-data.js';
import { ISL, set_ISLPOS } from '../world3d/characters.js';
import { tr } from '../i18n/translate.js';

export const topM = id => G.mastery[id];

export function islGoto(id) {
  const i = ISL.findIndex(x => x.id === id);
  if (i < 0) return;
  const a = (i / ISL.length) * 6.2832 - Math.PI / 2,
    r = 16.6;
  set_ISLPOS({
    x: Math.cos(a) * r,
    z: Math.sin(a) * r,
    yaw: Math.atan2(-Math.cos(a), -Math.sin(a)),
    face: Math.atan2(Math.cos(a), Math.sin(a)),
  });
  go('explore-island');
}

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

const KPLAY = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l12 7-12 7z" fill="currentColor"/></svg>';

export const KIC = {
  walk: '<svg viewBox="0 0 120 120"><defs><filter id="kkpf" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur in="SourceAlpha" stdDeviation="3.2" result="b"/><feSpecularLighting in="b" surfaceScale="6" specularConstant=".85" specularExponent="24" lighting-color="#fff" result="s"><fePointLight x="10" y="-30" z="130"/></feSpecularLighting><feComposite in="s" in2="SourceAlpha" operator="in" result="s2"/><feComposite in="SourceGraphic" in2="s2" operator="arithmetic" k1="0" k2="1" k3=".85" k4="0" result="lit"/><feGaussianBlur in="SourceAlpha" stdDeviation="2.5" result="sb"/><feOffset in="sb" dy="4" result="so"/><feComponentTransfer in="so" result="sh"><feFuncA type="linear" slope=".28"/></feComponentTransfer><feMerge><feMergeNode in="sh"/><feMergeNode in="lit"/></feMerge></filter></defs><g filter="url(#kkpf)"><ellipse cx="60" cy="96" rx="54" ry="22" fill="#7bd68b"/><ellipse cx="60" cy="86" rx="44" ry="20" fill="#9be8a0"/><path d="M44 108C54 94 76 92 86 82" stroke="#fff3d2" stroke-width="12" fill="none" stroke-linecap="round"/><rect x="26" y="52" width="8" height="30" rx="4" fill="#b9814f"/><circle cx="30" cy="42" r="19" fill="#4fbf6c"/><circle cx="20" cy="50" r="12" fill="#62cf7c"/><rect x="88" y="26" width="5" height="48" rx="2.5" fill="#b9814f"/><path d="M93 26h24l-7 9 7 9H93z" fill="#ff7a6b"/></g><path transform="translate(14 14) scale(1)" d="M0-8l2.2 5.8L8 0l-5.8 2.2L0 8l-2.2-5.8L-8 0l5.8-2.2z" fill="#fff"/><path transform="translate(100 10) scale(0.8)" d="M0-8l2.2 5.8L8 0l-5.8 2.2L0 8l-2.2-5.8L-8 0l5.8-2.2z" fill="#fff"/></svg>',
  hand: '<svg viewBox="0 0 120 120"><defs><filter id="kkpf" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur in="SourceAlpha" stdDeviation="3.2" result="b"/><feSpecularLighting in="b" surfaceScale="6" specularConstant=".85" specularExponent="24" lighting-color="#fff" result="s"><fePointLight x="10" y="-30" z="130"/></feSpecularLighting><feComposite in="s" in2="SourceAlpha" operator="in" result="s2"/><feComposite in="SourceGraphic" in2="s2" operator="arithmetic" k1="0" k2="1" k3=".85" k4="0" result="lit"/><feGaussianBlur in="SourceAlpha" stdDeviation="2.5" result="sb"/><feOffset in="sb" dy="4" result="so"/><feComponentTransfer in="so" result="sh"><feFuncA type="linear" slope=".28"/></feComponentTransfer><feMerge><feMergeNode in="sh"/><feMergeNode in="lit"/></feMerge></filter><linearGradient id="kksk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe0bd"/><stop offset="1" stop-color="#ffb47c"/></linearGradient></defs><g transform="rotate(-10 60 72)"><g filter="url(#kkpf)"><g fill="url(#kksk)"><g transform="translate(83 68) rotate(13)"><rect x="-7.5" y="-38" width="15" height="52" rx="7.5"/></g><g transform="translate(70 62) rotate(5)"><rect x="-8.25" y="-48" width="16.5" height="62" rx="8.25"/></g><g transform="translate(55 60) rotate(-3)"><rect x="-8.5" y="-54" width="17" height="68" rx="8.5"/></g><g transform="translate(40 64) rotate(-14)"><rect x="-8.25" y="-47" width="16.5" height="61" rx="8.25"/></g><g transform="translate(33 88) rotate(-64)"><rect x="-8.5" y="-36" width="17" height="50" rx="8.5"/></g><rect x="29" y="56" width="66" height="54" rx="26"/></g><rect x="34" y="100" width="56" height="15" rx="7.5" fill="#5fc47a"/></g><path d="M46 20v18M60 12v22M74 22v16M88 40v12" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".45"/><ellipse cx="46" cy="86" rx="7" ry="4.5" fill="#ff8fa0" opacity=".45"/><ellipse cx="76" cy="86" rx="7" ry="4.5" fill="#ff8fa0" opacity=".45"/></g><path d="M104 30q10 10 4 24M112 22q14 16 6 38" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".85"/><path transform="translate(10 26) scale(1.1)" d="M0-8l2.2 5.8L8 0l-5.8 2.2L0 8l-2.2-5.8L-8 0l5.8-2.2z" fill="#fff"/><path transform="translate(16 60) scale(0.7)" d="M0-8l2.2 5.8L8 0l-5.8 2.2L0 8l-2.2-5.8L-8 0l5.8-2.2z" fill="#fff"/></svg>',
  shapes:
    '<svg viewBox="0 0 120 120"><defs><filter id="kkpf" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur in="SourceAlpha" stdDeviation="3.2" result="b"/><feSpecularLighting in="b" surfaceScale="6" specularConstant=".85" specularExponent="24" lighting-color="#fff" result="s"><fePointLight x="10" y="-30" z="130"/></feSpecularLighting><feComposite in="s" in2="SourceAlpha" operator="in" result="s2"/><feComposite in="SourceGraphic" in2="s2" operator="arithmetic" k1="0" k2="1" k3=".85" k4="0" result="lit"/><feGaussianBlur in="SourceAlpha" stdDeviation="2.5" result="sb"/><feOffset in="sb" dy="4" result="so"/><feComponentTransfer in="so" result="sh"><feFuncA type="linear" slope=".28"/></feComponentTransfer><feMerge><feMergeNode in="sh"/><feMergeNode in="lit"/></feMerge></filter></defs><g filter="url(#kkpf)"><path d="M60 6l32 54H28z" fill="#6fd08a" stroke="#6fd08a" stroke-width="12" stroke-linejoin="round"/><g transform="rotate(-8 34 80)"><rect x="6" y="50" width="56" height="56" rx="16" fill="#ffd45c"/></g><circle cx="86" cy="86" r="28" fill="#ff8fa8"/></g><g transform="rotate(-8 34 80)"><g transform="translate(34 82) scale(0.8)" fill="none" stroke="#6b3b22" stroke-width="2.8" stroke-linecap="round"><path d="M-14 0q4-6 8 0M6 0q4-6 8 0"/><path d="M-5 7q5 6 10 0"/></g><g transform="translate(34 82) scale(0.8)"><ellipse cx="-17" cy="8" rx="5" ry="3.2" fill="#ff8fa0" opacity=".65"/><ellipse cx="17" cy="8" rx="5" ry="3.2" fill="#ff8fa0" opacity=".65"/></g></g><g transform="translate(86 88) scale(0.7)" fill="none" stroke="#6b3b22" stroke-width="2.8" stroke-linecap="round"><path d="M-14 0q4-6 8 0M6 0q4-6 8 0"/><path d="M-5 7q5 6 10 0"/></g><g transform="translate(86 88) scale(0.7)"><ellipse cx="-17" cy="8" rx="5" ry="3.2" fill="#ff8fa0" opacity=".65"/><ellipse cx="17" cy="8" rx="5" ry="3.2" fill="#ff8fa0" opacity=".65"/></g><path transform="translate(100 22) scale(1)" d="M0-8l2.2 5.8L8 0l-5.8 2.2L0 8l-2.2-5.8L-8 0l5.8-2.2z" fill="#fff"/><path transform="translate(14 30) scale(0.8)" d="M0-8l2.2 5.8L8 0l-5.8 2.2L0 8l-2.2-5.8L-8 0l5.8-2.2z" fill="#fff"/></svg>',
  world:
    '<svg viewBox="0 0 120 120"><defs><filter id="kkpf" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur in="SourceAlpha" stdDeviation="3.2" result="b"/><feSpecularLighting in="b" surfaceScale="6" specularConstant=".85" specularExponent="24" lighting-color="#fff" result="s"><fePointLight x="10" y="-30" z="130"/></feSpecularLighting><feComposite in="s" in2="SourceAlpha" operator="in" result="s2"/><feComposite in="SourceGraphic" in2="s2" operator="arithmetic" k1="0" k2="1" k3=".85" k4="0" result="lit"/><feGaussianBlur in="SourceAlpha" stdDeviation="2.5" result="sb"/><feOffset in="sb" dy="4" result="so"/><feComponentTransfer in="so" result="sh"><feFuncA type="linear" slope=".28"/></feComponentTransfer><feMerge><feMergeNode in="sh"/><feMergeNode in="lit"/></feMerge></filter></defs><g filter="url(#kkpf)"><circle cx="60" cy="68" r="46" fill="#58b8f4"/><path d="M22 56c4-16 24-20 30-8s-6 14-2 22-16 16-26 6-6-12-2-20zM74 40c8-8 24-4 26 10s-10 14-12 24-12 12-16 4 4-16 0-22-2-10 2-16z" fill="#7bd68b"/><path d="M60 22V14" stroke="#4aa862" stroke-width="5" stroke-linecap="round"/><path d="M60 20c-14 0-20-8-18-14 10-2 18 4 18 14z" fill="#5fc47a"/><path d="M60 20c14 0 20-8 18-14-10-2-18 4-18 14z" fill="#86dc96"/></g><g transform="translate(60 76) scale(0.95)" fill="none" stroke="#6b3b22" stroke-width="2.8" stroke-linecap="round"><path d="M-14 0q4-6 8 0M6 0q4-6 8 0"/><path d="M-5 7q5 6 10 0"/></g><g transform="translate(60 76) scale(0.95)"><ellipse cx="-17" cy="8" rx="5" ry="3.2" fill="#ff8fa0" opacity=".65"/><ellipse cx="17" cy="8" rx="5" ry="3.2" fill="#ff8fa0" opacity=".65"/></g><path transform="translate(106 40) scale(1)" d="M0-8l2.2 5.8L8 0l-5.8 2.2L0 8l-2.2-5.8L-8 0l5.8-2.2z" fill="#fff"/><path transform="translate(12 30) scale(0.8)" d="M0-8l2.2 5.8L8 0l-5.8 2.2L0 8l-2.2-5.8L-8 0l5.8-2.2z" fill="#fff"/></svg>',
  trophy:
    '<svg viewBox="0 0 120 120"><defs><filter id="kkpf" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur in="SourceAlpha" stdDeviation="3.2" result="b"/><feSpecularLighting in="b" surfaceScale="6" specularConstant=".85" specularExponent="24" lighting-color="#fff" result="s"><fePointLight x="10" y="-30" z="130"/></feSpecularLighting><feComposite in="s" in2="SourceAlpha" operator="in" result="s2"/><feComposite in="SourceGraphic" in2="s2" operator="arithmetic" k1="0" k2="1" k3=".85" k4="0" result="lit"/><feGaussianBlur in="SourceAlpha" stdDeviation="2.5" result="sb"/><feOffset in="sb" dy="4" result="so"/><feComponentTransfer in="so" result="sh"><feFuncA type="linear" slope=".28"/></feComponentTransfer><feMerge><feMergeNode in="sh"/><feMergeNode in="lit"/></feMerge></filter></defs><g filter="url(#kkpf)"><path d="M32 16h56v28a28 28 0 01-56 0z" fill="#ffc94d"/><path d="M32 24H14c0 18 8 28 20 30M88 24h18c0 18-8 28-20 30" fill="none" stroke="#ffb22e" stroke-width="9" stroke-linecap="round"/><rect x="52" y="70" width="16" height="18" fill="#ffb22e"/><rect x="34" y="86" width="52" height="16" rx="8" fill="#ff9d2a"/></g><path d="M60 24l5 11 12 1-9 8 3 12-11-7-11 7 3-12-9-8 12-1z" fill="#fff"/><path transform="translate(104 14) scale(0.9)" d="M0-8l2.2 5.8L8 0l-5.8 2.2L0 8l-2.2-5.8L-8 0l5.8-2.2z" fill="#fff"/><path transform="translate(12 20) scale(0.8)" d="M0-8l2.2 5.8L8 0l-5.8 2.2L0 8l-2.2-5.8L-8 0l5.8-2.2z" fill="#fff"/></svg>',
};

const KSC = {
  walk: '<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="kkg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd8ff"/><stop offset="1" stop-color="#d9f6ff"/></linearGradient></defs><rect width="400" height="300" fill="url(#kkg1)"/><circle cx="320" cy="60" r="34" fill="#ffe27a"/><ellipse cx="90" cy="70" rx="40" ry="14" fill="#fff"/><ellipse cx="120" cy="60" rx="28" ry="14" fill="#fff"/><path d="M0 190C80 140 180 150 260 175S380 170 400 150V300H0z" fill="#8fdc8a"/><path d="M0 235C100 200 220 215 300 235S390 235 400 225V300H0z" fill="#5cc275"/><path d="M150 300C170 262 230 250 262 228S310 190 322 168" fill="none" stroke="#fff2c8" stroke-width="22" stroke-linecap="round"/><g transform="translate(60 190)"><rect x="-5" y="-4" width="10" height="36" rx="4" fill="#9a6a3c"/><circle cy="-26" r="30" fill="#34a853"/><circle cx="-18" cy="-12" r="18" fill="#47bd63"/></g><g transform="translate(322 170)"><rect x="-2" y="-62" width="5" height="62" fill="#9a6a3c"/><path d="M3-62h38l-10 13 10 13H3z" fill="#ff6b6b"/></g></svg>',
  hand: '<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice"><rect width="400" height="300" fill="#ff9a7a"/><circle cx="300" cy="120" r="120" fill="#ffb59b" opacity=".6"/><circle cx="60" cy="250" r="80" fill="#ff8466" opacity=".7"/><g fill="#fff" opacity=".9"><path d="M60 50l4 10 10 4-10 4-4 10-4-10-10-4 10-4z"/><path d="M350 40l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/><circle cx="120" cy="30" r="4"/><circle cx="360" cy="190" r="5"/></g></svg>',
  cube: '<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="kkg3" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7f8dff"/><stop offset="1" stop-color="#b57bff"/></linearGradient></defs><rect width="400" height="300" fill="url(#kkg3)"/><g fill="#fff" opacity=".85"><path d="M50 60l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/><circle cx="330" cy="40" r="4"/><circle cx="360" cy="150" r="3"/><circle cx="110" cy="130" r="3"/></g><circle cx="320" cy="230" r="26" fill="#ffd25a"/><path d="M60 230l24-14 24 14v28l-24 14-24-14z" fill="#ff9ad0" opacity=".9"/></svg>',
  globe:
    '<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="kkg4" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1fb8a6"/><stop offset="1" stop-color="#7fe3c3"/></linearGradient></defs><rect width="400" height="300" fill="url(#kkg4)"/><circle cx="90" cy="60" r="12" fill="#fff" opacity=".6"/><circle cx="340" cy="50" r="7" fill="#fff" opacity=".7"/><path d="M0 250C80 215 160 240 240 225S360 220 400 235V300H0z" fill="#17a38e"/><path d="M200 250c10-30 30-50 40-30s-10 40-40 30z" fill="#ffd25a" opacity=".0"/></svg>',
  trophy:
    '<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="kkg5" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd24d"/><stop offset="1" stop-color="#ffab3d"/></linearGradient></defs><rect width="400" height="300" fill="url(#kkg5)"/><g opacity=".9"><rect x="50" y="40" width="10" height="18" rx="3" fill="#ff5d8f" transform="rotate(25 55 49)"/><rect x="330" y="70" width="10" height="18" rx="3" fill="#4c8dff" transform="rotate(-30 335 79)"/><rect x="120" y="90" width="9" height="16" rx="3" fill="#fff" transform="rotate(40 124 98)"/><rect x="280" y="30" width="9" height="16" rx="3" fill="#4cc9a0" transform="rotate(15 284 38)"/><circle cx="360" cy="150" r="6" fill="#fff"/><circle cx="40" cy="140" r="5" fill="#ff5d8f"/></g></svg>',
};

const KTL = [
  ['walk', 't1', 'data-go="explore-island"', 'Today’s trail', 'Three stops in My World.', () => ISL.length + ' places', 'cheer', 'walk'],
  ['hand', 't2', 'data-go="signs"', 'Learn signs', 'Words, letters, numbers', () => SIGNS.length + ' signs', 'teach', 'hand'],
  ['cube', 't3', 'data-go="explore"', 'Explore shapes', 'Touch and turn', () => '3D', 'calm', 'shapes'],
  ['globe', 't4', 'data-go="world"', 'Our world', 'Climate, animals, food', () => WTOP.length + ' topics', 'read', 'world'],
  ['trophy', 't5', 'id="prizeCard"', 'Hall of Fame', () => leftTxt(), () => monthPts() + ' ★', 'hello', 'trophy'],
];

export const tilesMode = () => (lsGet('ll.tiles') === 'game' ? 'game' : 'story');

export function kTiles() {
  const tx = v => (typeof v === 'function' ? v() : v);
  if (tilesMode() === 'game') {
    return `<div class="kt-tiles sc"><div class="kc-head">${buddySVG(buddy(), 120, 'cheer')}<div class="kc-bub"><b>Where shall we go today?</b><span>Tap a big button!</span></div></div>${KTL.map(([sc, cl, at, ti, su, ch, po, ic], i) => `<button class="kc ${cl} rv" ${at} style="--d:${i}"><span class="kc-chip">${tx(ch)}</span><span class="kc-ic" aria-hidden="true">${KIC[ic]}</span><b>${ti}</b><span class="kc-go" aria-hidden="true">${KPLAY}</span></button>`).join('')}</div>`;
  }
  return `<div class="kt-tiles sb">${KTL.map(([sc, cl, at, ti, su, ch, po, ic], i) => `<button class="kt ${cl}${i ? '' : ' big'} rv" ${at} style="--d:${i}"><span class="ks" aria-hidden="true">${KSC[sc]}</span>${i ? `<span class="ko" aria-hidden="true">${KIC[ic]}</span>` : ''}<span class="kchip">${tx(ch)}</span><span class="kbd" aria-hidden="true">${buddySVG(buddy(), i ? 96 : 230, po)}</span><span class="krib"><b>${ti}</b><span>${tx(su)}</span></span><span class="kplay" aria-hidden="true">${KPLAY}</span></button>`).join('')}</div>`;
}

export function streakArt(n) {
  const lit = n > 0,
    c1 = lit ? '#ffb347' : '#e6e1d6',
    c2 = lit ? '#ff7a45' : '#cfc8ba',
    c3 = lit ? '#ffe08a' : '#f3efe6';
  return storybook(
    `<svg viewBox="0 0 120 130"><ellipse cx="60" cy="118" rx="34" ry="7" fill="#000" opacity=".12"/>
   <path d="M60 10c8 18 30 30 30 62a30 30 0 01-60 0c0-14 6-24 14-32 0 10 4 16 10 18-2-18 2-34 6-48z" fill="${c2}"/>
   <path d="M60 46c6 12 18 20 18 34a18 18 0 01-36 0c0-10 6-16 10-20 1 7 4 10 8 11-1-10 0-18 0-25z" fill="${c1}"/>
   <path d="M60 74c4 6 9 10 9 16a9 9 0 01-18 0c0-6 5-10 9-16z" fill="${c3}"/>
   </svg>`,
    { w: 2.2, wob: 3, noTex: 1 },
  );
}

/* Pictures home: no words at all. Every picture moves a little and is spoken when tapped (if voice is on). */
/* the big green button on the home page starts today's lesson straight away */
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

/* The pictures of the home page in three small groups: [heading, [name, colour, picture, where it goes]…] */
const homeTiles = () =>
  [
    [
      'Play',
      feat('world') && ['My World', '--kb', `<span class="hpi hp-globe">${ic('globe', 74)}</span>`, 'go:myworld'],
      ['Friends', '--sun', `<span class="hpi hp-book">${ic('users', 70)}</span>`, 'go:friends'],
      ['World challenge', '--coral', `<span class="hpi hp-cup">${ic('planet', 70)}</span>`, 'go:challenge'],
    ],
    [
      'Watch',
      [
        'Story time',
        '--kb',
        `<span class="hp-scene"><img src="films/books/kite-1.webp" alt="" loading="lazy" draggable="false"></span><span class="hp-ear">${ic('vol', 22)}</span>`,
        'go:learn-make-story',
      ],
      ['Clips', '--coral', `<span class="hpi hp-book">${ic('reel', 70)}</span>`, 'go:clips'],
      ['Hand signs', '--brand2', `<span class="hpi hp-pal">${ic('hand', 70)}</span>`, 'go:signs'],
    ],
    [
      'Me',
      feat('calm') && ['Calm break', '--brand2', `<span class="hp-breath"><i></i><i></i><b>${ic('heart', 40)}</b></span>`, 'calm'],
      ['Dress up', '--sun', `<span class="hpi hp-pal">${ic('shirt', 70)}</span>`, 'go:wardrobe'],
      ['Leaderboard', '--brand', `<span class="hpi hp-cup">${ic('trophy', 70)}</span>`, 'go:together'],
    ],
  ].map(([h, ...t]) => [h, t.filter(Boolean)]);

/* The newer things to do, as a row of buttons on the words home page */
export const newDoors = () =>
  `<nav class="hp-doors" aria-label="More to do">${[
    ['friends', 'users', 'Play together', 'With a friend, in 3D or in a quiz'],
    ['challenge', 'planet', 'World challenge', 'Ten questions every week'],
    ['clips', 'reel', 'Clips', 'Short videos to learn from'],
    ['wardrobe', 'shirt', 'Dress up', 'Clothes from around the world'],
  ]
    .map(([go, i, n, d]) => `<button data-go="${go}">${ic(i, 30)}<b>${n}</b><span>${d}</span></button>`)
    .join('')}</nav>`;

export function dashPic(o) {
  const pct = Math.min(100, Math.round((o.mt / o.goalMin) * 100)),
    C = 2 * Math.PI * 104;
  let n = 0;
  $('#page').innerHTML = `<div class="wrap hp lv-s">
   <section class="hp-sky">
    <i class="hp-sun" aria-hidden="true"></i><i class="hp-cl a" aria-hidden="true"></i><i class="hp-cl b" aria-hidden="true"></i><i class="hp-sp s1" aria-hidden="true"></i><i class="hp-sp s2" aria-hidden="true"></i><i class="hp-sp s3" aria-hidden="true"></i><i class="hp-hill" aria-hidden="true"></i>
    <button class="hp-bud" id="kpBuddy" aria-label="${esc(o.HI)}">${buddySVG(buddy(), 210, o.goalOk ? 'cheer' : 'hello')}<span class="hp-bub" aria-hidden="true"><i></i><i></i><i></i></span></button>
    <button class="hp-go" data-go="${hpGoTo()}" aria-label="Start today’s lesson">
     <svg class="hp-ring" viewBox="0 0 240 240" aria-hidden="true"><circle cx="120" cy="120" r="104" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="16"/><circle cx="120" cy="120" r="104" fill="none" stroke="#ffd34d" stroke-width="16" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pct / 100)}" transform="rotate(-90 120 120)"/></svg>
     <span class="hp-play">${o.goalOk ? si('medal', 80) : '<svg width="80" height="80" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z" fill="currentColor"/></svg>'}</span>${LVP_HAND}</button>
   </section>
   <div class="hp-row">
    <span class="hp-stars" role="img" aria-label="${G.pts} stars"><span class="hp-st">${JR_STAR}</span><b class="tn">${G.pts}</b></span>
    <span class="hp-fl" role="img" aria-label="${o.stk} days in a row">${o.cwk.map(d => `<i class="${d.on ? 'on' : ''}${d.today ? ' now' : ''}">${ic('flame', 26)}</i>`).join('')}</span>
    ${o.cOpen ? `<button class="hp-chest" id="chestBtn" aria-label="Open the treasure chest">${RWI.chest}</button>` : ''}
   </div>
   <div id="hwStrip"></div>
   ${homeTiles()
     .map(
       ([h, tiles]) =>
         `<section class="hp-g" aria-label="${h}"><h2 class="hp-h">${h}</h2><div class="hp-grid">${tiles.map(([name, c, pic, go]) => `<button class="hp-t" style="--c:var(${c});--i:${n++}" data-hp="${go}" aria-label="${name}">${pic}<span class="lv-cap" aria-hidden="true">${name}</span></button>`).join('')}</div></section>`,
     )
     .join('')}
  </div>`;
  dispatchEvent(new Event('dash:ready'));
  const spk = el => {
    try {
      if (P.prefs.voice) say(el.getAttribute('aria-label'));
    } catch (e) {}
  };
  $$('[data-hp]').forEach(
    b =>
      (b.onclick = () => {
        sfxStar(1 + Math.floor(Math.random() * 4));
        const a = b.dataset.hp;
        if (a.startsWith('go:')) return go(a.slice(3));
        if (a === 'calm') {
          G.breaks++;
          today().breaks++;
          save();
          openCalm();
        }
      }),
  );
  $$('.hp-t,.hp-go').forEach(el => {
    let t = 0;
    el.addEventListener('pointerenter', e => {
      if (e.pointerType !== 'mouse') return;
      clearTimeout(t);
      t = setTimeout(() => spk(el), 450);
    });
    el.addEventListener('pointerleave', () => clearTimeout(t));
  });
  const kb = $('#kpBuddy');
  kb.onclick = () => {
    kb.classList.remove('hop');
    void kb.offsetWidth;
    kb.classList.add('hop');
    sfxStar(1 + Math.floor(Math.random() * 5));
    try {
      say(tr(o.HI));
    } catch (e) {}
  };
  const cb = $('#chestBtn');
  if (cb)
    cb.onclick = () => {
      G.chest = o.monK;
      award(20);
      save();
      sfxStar(5, true);
      toast(starTxt());
      R.dashboard();
    };
}
