import { calmOpen, calmT, setCalmOpen } from '../billing/trial.js';
import { calmStop, setCalmStop } from './session.js';
import { $, $$ } from '../core/dom.js';
import { HS } from '../safety/helpers.js';
import { BGM, bgmOn, bgmWanted } from '../sound/music.js';
import { stopSay } from '../voice/playback.js';

export let calmLockUntil = 0;

/* pause every sound, video and reading while the calm break is open; pick back up after */
let calmHeld = [];

export function calmHush() {
  calmHeld = [];
  try {
    stopSay();
  } catch (e) {}
  try {
    speechSynthesis.cancel();
  } catch (e) {}
  $$('audio,video').forEach(m => {
    if (!m.paused && !m.closest('#overlay')) {
      try {
        m.pause();
        calmHeld.push(m);
      } catch (e) {}
    }
  });
  try {
    if (typeof BGM !== 'undefined' && BGM && !BGM.paused) {
      BGM.pause();
      calmHeld.push('bgm');
    }
  } catch (e) {}
  try {
    dispatchEvent(new CustomEvent('ll:calm', { detail: { on: true } }));
  } catch (e) {}
}

function calmResume() {
  const h = calmHeld;
  calmHeld = [];
  h.forEach(m => {
    try {
      if (m === 'bgm') {
        if (bgmWanted && bgmOn() && BGM) BGM.play().catch(() => {});
      } else if (m.isConnected) m.play().catch(() => {});
    } catch (e) {}
  });
  try {
    dispatchEvent(new CustomEvent('ll:calm', { detail: { on: false } }));
  } catch (e) {}
}

function calmRelease() {
  document.body.classList.remove('calming');
  setTimeout(calmResume, 300);
  const n = Date.now(),
    c = HS.cam,
    m = HS.mic;
  c.cool = m.cool = n + 10 * 60000;
  c.eyes = [];
  c.yawns = [];
  c.recent = [];
  c.tired = false;
  c.perclos = 0;
  c.droop = 0;
  c.mood = [];
  c.upset = false;
  m.fast = 0;
  calmLast = n;
}

export function overlayClose() {
  if (calmOpen) {
    if (Date.now() < calmLockUntil) return;
    setCalmOpen(false);
    clearTimeout(calmT);
    clearInterval(calmI);
    if (calmStop) {
      try {
        calmStop();
      } catch (e) {}
      setCalmStop(null);
    }
    calmRelease();
  }
  $('#overlay').innerHTML = '';
  document.removeEventListener('keydown', escKey, true);
}

export const escKey = e => {
  if (e.key === 'Escape') {
    e.preventDefault();
    e.stopPropagation();
    overlayClose();
  }
};

const calmI = 0;

export let calmLast = 0;

export let wrongRun = 0;

/* LahLahLearn calm fox: vector character, every part rigged. */
export function foxSVG() {
  const M = s => s.replace(/(-?\d+(?:\.\d+)?)[ ,](-?\d+(?:\.\d+)?)/g, (m, x, y) => 300 - x + ' ' + y); // mirror x around 150
  const ear = 'M62 124 C50 82 54 42 72 14 C98 30 122 56 132 96 Z',
    earEdge = 'M72 14 C56 40 50 80 60 120 C57 92 60 62 72 40 C82 34 92 32 100 33 C91 25 82 19 72 14 Z',
    earIn = 'M74 112 C66 84 68 56 79 36 C96 52 110 72 117 98 C110 96 106 100 104 104 C98 100 92 104 90 108 C84 104 78 106 74 112 Z';
  const arm = (id, x) =>
    `<g id="${id}"><rect x="${x - 14}" y="208" width="28" height="64" rx="14" fill="url(#fxO)"/><g id="${id}P"><path d="M${x - 15} 258 C${x - 15} 250 ${x + 15} 250 ${x + 15} 258 L${x + 16} 276 C${x + 16} 292 ${x - 16} 292 ${x - 16} 276 Z" fill="url(#fxPaw)"/><path d="M${x - 7} 288 v-6 M${x} 289 v-7 M${x + 7} 288 v-6" stroke="#3f1f10" stroke-width="1.6" stroke-linecap="round" opacity=".55"/><ellipse cx="${x - 4}" cy="262" rx="5" ry="3" fill="#fff" opacity=".18"/></g></g>`;
  const leg = (id, x) =>
    `<g id="${id}"><rect x="${x - 18}" y="276" width="36" height="48" rx="18" fill="url(#fxO2)"/><path d="M${x - 23} 322 C${x - 23} 310 ${x + 23} 310 ${x + 23} 322 C${x + 23} 334 ${x - 23} 336 ${x - 23} 322 Z" fill="url(#fxPaw)"/><ellipse cx="${x}" cy="326" rx="9" ry="5" fill="#c58a66" opacity=".8"/><circle cx="${x - 12}" cy="320" r="3.2" fill="#c58a66" opacity=".8"/><circle cx="${x}" cy="317" r="3.2" fill="#c58a66" opacity=".8"/><circle cx="${x + 12}" cy="320" r="3.2" fill="#c58a66" opacity=".8"/></g>`;
  const eye = (id, x) => `<g id="${id}"><clipPath id="${id}C"><ellipse cx="${x}" cy="140" rx="20" ry="22"/></clipPath>
     <ellipse cx="${x}" cy="140" rx="18" ry="20" fill="#2a130a"/><ellipse cx="${x}" cy="141" rx="16" ry="18" fill="url(#fxEye)"/>
     <g id="${id}P"><ellipse cx="${x}" cy="143" rx="9" ry="10.5" fill="#140804"/><circle cx="${x + 6}" cy="131" r="6.4" fill="#fff"/><circle cx="${x - 6}" cy="151" r="3" fill="#fff" opacity=".9"/><circle cx="${x + 9}" cy="146" r="1.6" fill="#fff" opacity=".7"/></g>
     <path id="${id}L" clip-path="url(#${id}C)" fill="url(#fxH)" d=""/><path id="${id}S" fill="none" stroke="#3a1d10" stroke-width="3.2" stroke-linecap="round" d=""/></g>`;
  return `<svg class="fox" viewBox="-20 -36 340 386" aria-hidden="true"><defs>
   <radialGradient id="fxH" gradientUnits="userSpaceOnUse" cx="130" cy="86" r="175"><stop offset="0" stop-color="#ffb871"/><stop offset=".5" stop-color="#f7913f"/><stop offset="1" stop-color="#e06d22"/></radialGradient>
   <radialGradient id="fxO" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#ffb26a"/><stop offset=".6" stop-color="#f58b3c"/><stop offset="1" stop-color="#d9661f"/></radialGradient>
   <radialGradient id="fxO2" cx=".35" cy=".25" r=".95"><stop offset="0" stop-color="#ffad60"/><stop offset="1" stop-color="#d9661f"/></radialGradient>
   <radialGradient id="fxC" cx=".45" cy=".3" r=".85"><stop offset="0" stop-color="#ffffff"/><stop offset=".65" stop-color="#fdf3e7"/><stop offset="1" stop-color="#f0dcc6"/></radialGradient>
   <radialGradient id="fxPaw" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#9a5c38"/><stop offset="1" stop-color="#5c2f1b"/></radialGradient>
   <radialGradient id="fxEye" cx=".45" cy=".6" r=".75"><stop offset="0" stop-color="#9a5a30"/><stop offset=".55" stop-color="#5a2c15"/><stop offset="1" stop-color="#26100a"/></radialGradient>
   <linearGradient id="fxG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5cc27a"/><stop offset="1" stop-color="#2f904e"/></linearGradient>
   <radialGradient id="fxK"><stop offset="0" stop-color="#ff98a6" stop-opacity=".9"/><stop offset=".6" stop-color="#ffa3ae" stop-opacity=".55"/><stop offset="1" stop-color="#ffa3ae" stop-opacity="0"/></radialGradient>
   <linearGradient id="fxAL" gradientUnits="userSpaceOnUse" x1="4" y1="0" x2="140" y2="0"><stop offset="0" stop-color="#4aa8e6" stop-opacity="0"/><stop offset=".55" stop-color="#4aa8e6" stop-opacity=".85"/><stop offset="1" stop-color="#2f8fd6"/></linearGradient>
   <linearGradient id="fxAR" gradientUnits="userSpaceOnUse" x1="296" y1="0" x2="160" y2="0"><stop offset="0" stop-color="#4aa8e6" stop-opacity="0"/><stop offset=".55" stop-color="#4aa8e6" stop-opacity=".85"/><stop offset="1" stop-color="#2f8fd6"/></linearGradient>
   <linearGradient id="fxOL" gradientUnits="userSpaceOnUse" x1="145" y1="0" x2="6" y2="0"><stop offset="0" stop-color="#5bb6ee"/><stop offset=".5" stop-color="#7cc4f0" stop-opacity=".8"/><stop offset="1" stop-color="#7cc4f0" stop-opacity="0"/></linearGradient>
   <linearGradient id="fxOR" gradientUnits="userSpaceOnUse" x1="155" y1="0" x2="294" y2="0"><stop offset="0" stop-color="#5bb6ee"/><stop offset=".5" stop-color="#7cc4f0" stop-opacity=".8"/><stop offset="1" stop-color="#7cc4f0" stop-opacity="0"/></linearGradient>
   <filter id="fxFur" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".22" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="3.4" xChannelSelector="R" yChannelSelector="G"/></filter>
  </defs>
  <ellipse id="fxShadow" cx="150" cy="336" rx="80" ry="10" fill="#1d4a33" opacity=".16"/>
  <g id="fxAll">
   <g id="fxTail" filter="url(#fxFur)"><path fill="url(#fxO)" d="M176 302 C222 322 284 300 290 240 C294 196 266 162 236 170 C220 175 218 194 234 204 C252 216 252 252 226 270 C210 282 190 286 176 302 Z"/>
     <path fill="url(#fxC)" d="M236 170 C266 162 294 196 290 240 C289 250 286 258 281 264 C278 256 272 254 268 258 C266 246 260 240 254 242 C254 228 248 214 240 206 C226 198 220 180 236 170 Z"/></g>
   ${leg('fxLegL', 120)}${leg('fxLegR', 180)}
   <g id="fxBody" filter="url(#fxFur)"><path fill="url(#fxO)" d="M150 192 C96 192 72 244 78 284 C82 318 114 332 150 332 C186 332 218 318 222 284 C228 244 204 192 150 192 Z"/>
     <path id="fxBelly" fill="url(#fxC)" d="M150 212 C118 212 100 236 100 268 C100 300 122 318 150 318 C178 318 200 300 200 268 C200 236 182 212 150 212 Z"/></g>
   <g id="fxScarf"><path fill="url(#fxG)" d="M84 198 Q150 226 216 198 L208 218 Q182 240 150 264 Q118 240 92 218 Z"/>
     <path fill="#fff" opacity=".95" d="M150 248 C150 240 150 236 150 232 C142 234 134 230 132 222 C140 220 148 224 150 232 C152 224 160 220 168 222 C166 230 158 234 150 232 Z"/><path stroke="#fff" stroke-width="2.4" stroke-linecap="round" d="M150 232 L150 248" fill="none"/></g>
   ${arm('fxArmL', 92)}${arm('fxArmR', 208)}
   <g id="fxHead"><g transform="translate(150 205) scale(1.08) translate(-150 -205)">
     <g id="fxEarL"><path fill="url(#fxH)" d="${ear}"/><path fill="#7a3e1f" d="${earEdge}"/><path fill="#fff1e8" d="${earIn}"/></g>
     <g id="fxEarR"><path fill="url(#fxH)" d="${M(ear)}"/><path fill="#7a3e1f" d="${M(earEdge)}"/><path fill="#fff1e8" d="${M(earIn)}"/></g>
     <g filter="url(#fxFur)"><path fill="url(#fxH)" d="M150 52 C206 52 246 86 248 130 C254 140 262 148 274 154 C264 158 262 162 268 168 C256 170 252 174 256 182 C244 186 238 194 228 200 C210 210 182 216 150 216 C118 216 90 210 72 200 C62 194 56 186 44 182 C48 174 44 170 32 168 C38 162 36 158 26 154 C38 148 46 140 52 130 C54 86 94 52 150 52 Z"/>
     <path fill="url(#fxC)" d="M150 150 C170 150 186 158 200 158 C220 156 240 150 262 156 C254 160 252 164 258 168 C248 170 244 174 248 180 C236 186 228 194 220 198 C200 210 176 214 150 214 C124 214 100 210 80 198 C72 194 64 186 52 180 C56 174 52 170 42 168 C48 164 46 160 38 156 C60 150 80 156 100 158 C114 158 130 150 150 150 Z"/></g>
     <path fill="#e9782c" d="M130 60 C132 46 142 40 148 48 C150 36 162 36 164 48 C170 42 178 48 174 58 C166 54 158 56 152 62 C146 56 138 56 130 60 Z"/>
     <ellipse cx="94" cy="174" rx="20" ry="13" fill="url(#fxK)"/><ellipse cx="206" cy="174" rx="20" ry="13" fill="url(#fxK)"/>
     <path id="fxBrowL" d="M104 110 Q115 104 127 108" stroke="#6a3519" stroke-width="3.2" fill="none" stroke-linecap="round"/>
     <path id="fxBrowR" d="M173 108 Q185 104 196 110" stroke="#6a3519" stroke-width="3.2" fill="none" stroke-linecap="round"/>
     ${eye('fxEyeL', 115)}${eye('fxEyeR', 185)}
     <g id="fxMouth"><path id="fxMO" fill="#8a2a2a" d=""/><ellipse id="fxTo" cx="150" cy="180" rx="6" ry="3" fill="#f27f8d"/><path id="fxMW" fill="none" stroke="#3a1d10" stroke-width="2.6" stroke-linecap="round" d="M136 170 Q143 177 150 170 Q157 177 164 170"/></g>
     <path fill="#2b150b" d="M140 157 Q150 152 160 157 Q161 162 150 168 Q139 162 140 157 Z"/><ellipse cx="145.5" cy="157.5" rx="3.4" ry="1.7" fill="#fff" opacity=".6"/>
     <filter id="fxAirBlur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation=".6"/></filter><radialGradient id="fxPuff" cx=".38" cy=".35" r=".7"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#bfe6fb"/><stop offset="1" stop-color="#5fb3ea"/></radialGradient>
     <g id="fxAirIn" opacity="0" fill="url(#fxPuff)" filter="url(#fxAirBlur)"><circle r="0" cx="150" cy="164"/><circle r="0" cx="150" cy="164"/><circle r="0" cx="150" cy="164"/><circle r="0" cx="150" cy="164"/><circle r="0" cx="150" cy="164"/><circle r="0" cx="150" cy="164"/><circle r="0" cx="150" cy="164"/><circle r="0" cx="150" cy="164"/><circle r="0" cx="150" cy="164"/><circle r="0" cx="150" cy="164"/><circle r="0" cx="150" cy="164"/><circle r="0" cx="150" cy="164"/><circle r="0" cx="150" cy="164"/><circle r="0" cx="150" cy="164"/><circle r="0" cx="150" cy="164"/><circle r="0" cx="150" cy="164"/></g><g id="fxAirOut" opacity="0" fill="url(#fxPuff)" filter="url(#fxAirBlur)"><circle r="0" cx="150" cy="164"/><circle r="0" cx="150" cy="164"/><circle r="0" cx="150" cy="164"/><circle r="0" cx="150" cy="164"/><circle r="0" cx="150" cy="164"/><circle r="0" cx="150" cy="164"/><circle r="0" cx="150" cy="164"/><circle r="0" cx="150" cy="164"/><circle r="0" cx="150" cy="164"/><circle r="0" cx="150" cy="164"/><circle r="0" cx="150" cy="164"/><circle r="0" cx="150" cy="164"/><circle r="0" cx="150" cy="164"/><circle r="0" cx="150" cy="164"/><circle r="0" cx="150" cy="164"/><circle r="0" cx="150" cy="164"/></g>
   </g></g>
  </g></svg>`;
}

/* Pose the fox. s: {b breath 0..1, t seconds, lid 0..1, mouth 0..1, look -1..1, lookY, sway, armL/armR deg, wrist, tail deg, earL/earR deg, hop} */
export function foxPose(root, s) {
  const q = id => root.querySelector('#' + id),
    T = (id, v) => {
      const e = q(id);
      if (e) e.setAttribute('transform', v);
    };
  const b = s.b;
  T('fxAll', `translate(0 ${(-7 * b - (s.hop || 0)).toFixed(2)}) rotate(${(s.sway || 0).toFixed(2)} 150 330)`);
  T('fxShadow', `translate(150 336) scale(${(1 - 0.12 * b - (s.hop || 0) * 0.01).toFixed(3)} 1) translate(-150 -336)`);
  T('fxLegL', `translate(0 ${(7 * b + (s.hop || 0)).toFixed(2)}) rotate(${(s.legL || 0).toFixed(2)} 122 282)`);
  T('fxLegR', `translate(0 ${(7 * b + (s.hop || 0)).toFixed(2)}) rotate(${(s.legR || 0).toFixed(2)} 178 282)`);
  T('fxBody', `translate(150 324) scale(${(1 + 0.07 * b).toFixed(3)} ${(1 + 0.09 * b).toFixed(3)}) translate(-150 -324)`);
  T('fxBelly', `translate(150 264) scale(${(1 + 0.1 * b).toFixed(3)} ${(1 + 0.08 * b).toFixed(3)}) translate(-150 -266)`);
  const sh = -18 * b;
  T('fxArmL', `translate(${(-4 * b).toFixed(2)} ${sh.toFixed(2)}) rotate(${s.armL.toFixed(2)} 92 218)`);
  T('fxArmLP', `rotate(${(s.wristL || 0).toFixed(2)} 92 262)`);
  T('fxArmR', `translate(${(4 * b).toFixed(2)} ${sh.toFixed(2)}) rotate(${s.armR.toFixed(2)} 208 218)`);
  T('fxArmRP', `rotate(${(s.wristR || 0).toFixed(2)} 208 262)`);
  T('fxScarf', `translate(0 ${(-16 * b).toFixed(2)}) translate(150 210) scale(${(1 + 0.05 * b).toFixed(3)}) translate(-150 -210)`);
  T(
    'fxHead',
    `translate(${(s.look * 4).toFixed(2)} ${(-17 * b + (s.nod || 0)).toFixed(2)}) rotate(${(s.look * 7 + (s.tilt || 0)).toFixed(2)} 150 205)`,
  );
  T('fxTail', `rotate(${s.tail.toFixed(2)} 186 296)`);
  T('fxEarL', `rotate(${(s.earL || 0).toFixed(2)} 96 100)`);
  T('fxEarR', `rotate(${(s.earR || 0).toFixed(2)} 204 100)`);
  T('fxBrowL', `translate(0 ${(-3 * b - (s.brow || 0)).toFixed(2)})`);
  T('fxBrowR', `translate(0 ${(-3 * b - (s.brow || 0)).toFixed(2)})`);
  for (const [id, x] of [
    ['fxEyeL', 115],
    ['fxEyeR', 185],
  ]) {
    T(id + 'P', `translate(${(s.look * 4.5 + (s.px || 0)).toFixed(2)} ${(s.lookY || 0).toFixed(2)})`);
    const l = Math.max(0, Math.min(1, s.lid)),
      top = 140 - 23,
      bot = 140 + 22,
      ys = top + (bot - top) * l * 0.62,
      yc = top + (bot - top + 10) * l * 1.02;
    const midY = (ys + yc) / 2;
    q(id + 'L').setAttribute(
      'd',
      `M${x - 22} ${top} H${x + 22} V${ys.toFixed(2)} Q${x} ${(2 * midY - ys).toFixed(2)} ${x - 22} ${ys.toFixed(2)} Z`,
    );
    const sd = q(id + 'S');
    if (l > 0.55) {
      const yy = ys,
        cy = 2 * midY - ys;
      sd.setAttribute(
        'd',
        `M${x - 17} ${(yy + (cy - yy) * 0.17).toFixed(2)} Q${x} ${cy.toFixed(2)} ${x + 17} ${(yy + (cy - yy) * 0.17).toFixed(2)}`,
      );
      sd.setAttribute('opacity', Math.min(1, (l - 0.55) / 0.3).toFixed(2));
    } else sd.setAttribute('opacity', '0');
  }
  const m = Math.max(0, s.mouth),
    w = 9 + 5 * m,
    h = 2 + 19 * m;
  q('fxMO').setAttribute(
    'd',
    m < 0.03
      ? ''
      : `M${150 - w} 172 Q150 ${170} ${150 + w} 172 Q${150 + w * 0.8} ${172 + h} 150 ${172 + h} Q${150 - w * 0.8} ${172 + h} ${150 - w} 172 Z`,
  );
  const to = q('fxTo');
  to.setAttribute('cy', (172 + h * 0.78).toFixed(2));
  to.setAttribute('ry', Math.max(0, h * 0.22).toFixed(2));
  to.setAttribute('rx', (w * 0.55).toFixed(2));
  to.setAttribute('opacity', m < 0.12 ? 0 : 1);
}

export function setCalmLockUntil(value) {
  return (calmLockUntil = value);
}
export function setCalmLast(value) {
  return (calmLast = value);
}
export function setWrongRun(value) {
  return (wrongRun = value);
}
