import { esc, lsGet, lsSet, toast } from './dom.js';
import { save } from './progress.js';
import { G, P } from './state.js';
import { pipSVG } from '../home/mascots.js';
import { tr } from '../i18n/translate.js';
import { sfxStar } from '../sound/effects.js';

export function sp(text, base = 0) {
  text = tr(text);
  let i = 0;
  return text
    .split(' ')
    .map(w => `<span class="w"><span style="--i:${i++};--b:${base}ms">${esc(w)}</span></span>`)
    .join(' ');
}

function pipOrig(s = 96) {
  return pipSVG('pip').replace('<svg class="pip"', '<svg class="pip" width="' + s + '" height="' + s + '"');
}

export const BUDDIES = [
  ['pip', 'Pip', 'Leafy bunny'],
  ['cloud', 'Cloud', 'Sleepy cloud bunny'],
  ['fox', 'Fox', 'Cosy little fox'],
];

export const BUD_IMG = {
  fox: {
    hello: 'assets/img/fox-hello.webp',
    read: 'assets/img/fox-read.webp',
    teach: 'assets/img/fox-teach.webp',
    calm: 'assets/img/fox-calm.webp',
    cheer: 'assets/img/fox-cheer.webp',
  },
  cloud: {
    hello: 'assets/img/cloud-hello.webp',
    read: 'assets/img/cloud-read.webp',
    teach: 'assets/img/cloud-teach.webp',
    calm: 'assets/img/cloud-calm.webp',
    cheer: 'assets/img/cloud-cheer.webp',
  },
};

export const BUD_NEED = { pip: 0, cloud: 15, fox: 30 };

export const budStars = () => {
  try {
    return (G && G.pts) || 0;
  } catch (e) {
    return 0;
  }
};

export function budOpen(k) {
  const n = BUD_NEED[k] || 0;
  if (!n) return true;
  try {
    if (!G) return false;
    if (!G.ub) G.ub = ['pip'];
    return G.ub.includes(k) || G.pts >= n;
  } catch (e) {
    return false;
  }
}

export function budCheck() {
  try {
    if (!G) return;
    budOpen('fox');
    BUDDIES.forEach(([k, n]) => {
      if (BUD_NEED[k] && !G.ub.includes(k) && G.pts >= BUD_NEED[k]) {
        G.ub.push(k);
        setTimeout(() => {
          try {
            toast(tr('New friend unlocked!') + ' ' + n);
            sfxStar(3);
          } catch (e) {}
        }, 900);
      }
    });
  } catch (e) {}
}

export const buddy = () => {
  const k = (typeof P !== 'undefined' && P && P.buddy) || lsGet('lala_buddy');
  return BUDDIES.some(b => b[0] === k) && budOpen(k) ? k : 'pip';
};

export const setBuddyPref = k => {
  lsSet('lala_buddy', k);
  if (P) {
    P.buddy = k;
    save(true);
  }
};

export function buddySVG(k, s = 96, pose = 'hello') {
  if (k === 'fox' || k === 'cloud') {
    const im = BUD_IMG[k];
    return `<img class="pip" src="${im[pose] || im.hello}" width="${s}" height="${s}" style="object-fit:contain" alt="" aria-hidden="true" draggable="false">`;
  }
  return pipOrig(s);
}

export function pip(s = 96) {
  return buddySVG(buddy(), s);
}
