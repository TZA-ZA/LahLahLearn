/* ================= LahLahLearn mascot art (2D, from the app) ================= */
let PPN = 0;

const PIP_K = {
  pip: {
    b: ['#8fd6a9', '#3f9a6a'],
    e: ['#7acb98', '#2f7a52'],
    v: ['#fff6d2', '#ffdf8f'],
    lim: '#3f9a6a',
    ch: '#ff8fa3',
    nose: '#2a5a40',
    nm: 'Pip',
  },
  fox: {
    b: ['#ffbf78', '#e17a2b'],
    e: ['#f2994f', '#c85a1c'],
    v: ['#fff6e6', '#ffe4c2'],
    lim: '#d4691f',
    ch: '#ff9aa8',
    nose: '#3a2216',
    nm: 'Fox',
  },
  cloud: {
    b: ['#ffffff', '#e6eefc'],
    e: ['#ffffff', '#dce8fb'],
    v: ['#ffffff', '#eef4fd'],
    lim: '#b4cbee',
    ch: '#ffa9bd',
    nose: '#e07b93',
    nm: 'Cloud',
  },
};

export function pipSVG(kind = 'pip', opts = {}) {
  const u = 'pp' + ++PPN,
    K = PIP_K[kind] || PIP_K.pip;
  const earPath = side =>
    kind === 'fox'
      ? `<g transform="rotate(-14 120 110)"><path d="M100 116Q78 56 94 -8Q154 16 164 100Z" fill="url(#${u}e)"/><path d="M94 -8Q116 0 132 18Q110 14 96 32Z" fill="#6b3414"/><path d="M116 100Q102 58 108 22Q142 38 148 96Z" fill="#fff3e4"/></g>`
      : kind === 'pip'
        ? `<g transform="rotate(-5 120 118)"><path d="M105 120C100 96 103 70 114 56A15 15 0 0 1 136 58C144 76 144 100 135 120Z" fill="url(#${u}e)"/><ellipse cx="120" cy="84" rx="8" ry="22" fill="#fff" opacity=".18"/></g>`
        : `<path d="M120 108C86 66 80 8 110 -16 144 0 154 62 148 106Z" fill="url(#${u}e)"/><path d="M121 90C104 60 101 30 112 10 128 24 134 58 134 90Z" fill="${kind === 'cloud' ? '#8fd6a9' : '#ffb9c4'}" opacity="${kind === 'cloud' ? '.85' : '.75'}"/>`;
  const ear = side =>
    `<g class="pp-ear ${side}" style="transform-origin:${side === 'l' ? '122px' : '198px'} 108px"><g ${side === 'r' ? 'transform="translate(320 0) scale(-1 1)"' : ''}>${earPath(side)}</g></g>`;
  const eye = x =>
    `<g class="pp-eye" style="transform-origin:${x}px 172px"><ellipse cx="${x}" cy="172" rx="20" ry="23" fill="#fff"/><g class="pp-pup"><circle cx="${x}" cy="174" r="13.5" fill="#1b2a22"/><circle cx="${x + 4}" cy="167" r="4.4" fill="#fff"/><circle cx="${x - 4}" cy="180" r="2.2" fill="#fff" opacity=".8"/></g></g>`;
  const tail =
    kind === 'fox'
      ? `<g class="pp-tail" style="transform-origin:226px 300px"><path d="M226 306C292 310 326 252 296 190 286 232 262 250 222 252Z" fill="url(#${u}b)"/><path d="M296 190C284 214 280 232 262 244 290 246 312 222 296 190Z" fill="#fff"/></g>`
      : '';
  const puffs =
    kind === 'cloud'
      ? `<g><path d="M150 66a18 18 0 1 0 25 25 23 23 0 0 1-25-25Z" fill="#ffe9a8"/><path d="M194 56l3.6 8 8.8 1.6-7 6 1.8 8.8-7.8-4.4-7.8 4.4 1.8-8.8-7-6 8.8-1.6Z" fill="#ffd36a"/></g>`
      : '';
  const cheeks =
    kind === 'fox'
      ? `<path d="M70 210Q92 196 122 214Q110 248 84 242Q64 234 70 210Z" fill="#fff"/><path d="M250 210Q228 196 198 214Q210 248 236 242Q256 234 250 210Z" fill="#fff"/>`
      : '';
  const feet =
    kind === 'cloud'
      ? `<ellipse cx="116" cy="336" rx="28" ry="14" fill="#e4eefc"/><ellipse cx="204" cy="336" rx="28" ry="14" fill="#e4eefc"/>`
      : `<ellipse cx="116" cy="336" rx="28" ry="14" fill="${K.lim}"/><ellipse cx="204" cy="336" rx="28" ry="14" fill="${K.lim}"/>`;
  const belly = kind === 'cloud' ? `<path d="M160 270l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#ffd96a"/>` : '';
  const muzzle = kind === 'fox' ? `<ellipse cx="160" cy="206" rx="22" ry="17" fill="#fff"/>` : '';
  const bandana =
    kind === 'fox' || kind === 'cloud'
      ? `<path d="M100 244Q160 276 220 244L218 262Q160 292 102 262Z" fill="#4faf63"/><path d="M100 244Q160 276 220 244L220 251Q160 280 100 251Z" fill="#6fcf8a" opacity=".65"/><path d="M146 268L160 294L174 268Q160 278 146 268Z" fill="#3f9452"/>`
      : '';
  return `<svg class="pip" viewBox="0 -30 320 392" role="img" aria-label="${K.nm}, a LahLahLearn friend"><defs>
   <linearGradient id="${u}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${K.b[0]}"/><stop offset="1" stop-color="${K.b[1]}"/></linearGradient>
   <linearGradient id="${u}e" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${K.e[0]}"/><stop offset="1" stop-color="${K.e[1]}"/></linearGradient>
   <linearGradient id="${u}v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${K.v[0]}"/><stop offset="1" stop-color="${K.v[1]}"/></linearGradient></defs>
   <ellipse class="pp-sh" cx="160" cy="346" rx="92" ry="12" fill="rgba(15,45,28,.28)"/>
   <g class="pp-all">${tail}
    <g class="pp-wave" style="transform-origin:236px 270px"><ellipse cx="248" cy="268" rx="17" ry="30" transform="rotate(-24 248 268)" fill="url(#${u}b)"/></g>
    <ellipse cx="160" cy="278" rx="74" ry="66" fill="url(#${u}b)"/>
    <ellipse cx="160" cy="292" rx="46" ry="46" fill="url(#${u}v)"/>
    ${belly}${feet}
    <ellipse cx="72" cy="270" rx="17" ry="30" transform="rotate(24 72 270)" fill="url(#${u}b)"/>
    <g class="pp-head" style="transform-origin:160px 190px">
     ${ear('l')}${ear('r')}
     <circle cx="160" cy="172" r="94" fill="url(#${u}b)"/>${puffs}${cheeks}
     <ellipse cx="160" cy="150" rx="60" ry="34" fill="#fff" opacity=".12"/>
     ${opts.bow ? `<g class="pp-bow" transform="translate(160 72) rotate(-8)"><path d="M0 2 L-36 -16 Q-46 2 -36 20 Z" fill="#ff8aa6"/><path d="M0 2 L36 -16 Q46 2 36 20 Z" fill="#ff8aa6"/><path d="M-4 8 L-10 26 L0 18 Z" fill="#ff6f91"/><path d="M4 8 L10 26 L0 18 Z" fill="#ff6f91"/><circle cx="0" cy="2" r="10" fill="#ff6f91"/><circle cx="-2" cy="0" r="4" fill="#ffd3de"/></g>` : ''}
     <g class="pp-face">
      <circle class="pp-ch" cx="102" cy="204" r="15" fill="${K.ch}" opacity=".6"/><circle class="pp-ch" cx="218" cy="204" r="15" fill="${K.ch}" opacity=".6"/>
      ${eye(133)}${eye(187)}${muzzle}
      <path class="pp-sm" d="M141 208Q160 226 179 208" fill="none" stroke="#1b2a22" stroke-width="5.5" stroke-linecap="round"/>
      <g class="pp-op" style="display:none"><path d="M140 206Q160 250 180 206Z" fill="#1b2a22"/><path d="M148 224Q160 238 172 224Q160 216 148 224Z" fill="#ff7f92"/></g>
      <ellipse cx="160" cy="198" rx="7" ry="5" fill="${K.nose}"/>
     </g></g>${bandana}</g></svg>`;
}
