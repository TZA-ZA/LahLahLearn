import { ART, ICON } from '../art/icons.js';
import { $ } from '../core/helpers.js';
import { S } from '../core/save.js';
import { FMB } from './film-shots.js';
import { auInit, sfx, speak } from '../sound/audio.js';
import { showOv } from '../ui/messages.js';
import { LEARN_TYPES, PLAN } from '../world/stops-plan.js';
import { ZONES } from '../world/zones.js';

/* ================= welcome ================= */
/* the welcome reel: who you are, every island and its games, the road, then the big trophy and gifts at the end */
/* The Lost Starlight Crown art: a glowing golden chest */
export const OP_SVG = `<svg class="opc" viewBox="0 0 200 170" aria-hidden="true"><defs><radialGradient id="opg" cx="50%" cy="45%" r="55%"><stop offset="0" stop-color="#fff6c4"/><stop offset=".6" stop-color="#ffd23f" stop-opacity=".55"/><stop offset="1" stop-color="#ffd23f" stop-opacity="0"/></radialGradient><linearGradient id="opw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9773c"/><stop offset="1" stop-color="#7a4a22"/></linearGradient></defs>
 <circle cx="100" cy="88" r="84" fill="url(#opg)"/><g class="opl"><path d="M40 78 Q40 36 100 36 Q160 36 160 78 Z" fill="url(#opw)" stroke="#5a3415" stroke-width="4"/><path d="M40 78 Q40 36 100 36 Q160 36 160 78" fill="none" stroke="#ffd23f" stroke-width="9"/><path d="M92 36v42M108 36v42" stroke="#ffd23f" stroke-width="7"/></g>
 <rect x="40" y="76" width="120" height="66" rx="8" fill="url(#opw)" stroke="#5a3415" stroke-width="4"/><path d="M40 92h120M40 126h120" stroke="#ffd23f" stroke-width="7"/><path d="M92 76v66M108 76v66" stroke="#ffd23f" stroke-width="7"/>
 <rect x="86" y="88" width="28" height="30" rx="5" fill="#ffd23f" stroke="#5a3415" stroke-width="3"/><circle cx="100" cy="100" r="4.5" fill="#5a3415"/><path d="M100 103v8" stroke="#5a3415" stroke-width="3"/>
 <g fill="#fff8d0"><path class="ops" d="M30 40l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/><path class="ops" style="animation-delay:.5s" d="M172 30l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5z"/><path class="ops" style="animation-delay:1s" d="M168 120l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/></g></svg>`;

function reelHTML(final, page) {
  const isl = ZONES.map(
      (z, k) =>
        `<div class="it" style="--i:${k}"><span class="n">${k + 1}</span><b>${z.icon}</b><small>${PLAN[k].map(p => `<span>${p[2]}</span>`).join('')}</small></div>`,
    ).join(''),
    games = [
      ...new Set(
        PLAN.flat()
          .filter(p => !LEARN_TYPES.includes(p[0]))
          .map(p => p[2]),
      ),
    ]
      .slice(0, 10)
      .map((g, i) => `<div class="g1" style="--i:${i}">${g}</div>`)
      .join(''),
    cf = Array.from(
      { length: 18 },
      (_, i) =>
        `<i class="cf" style="--i:${i};left:${4 + i * 5.3}%;background:${['#ff6b6b', '#ffd23f', '#5aa8ff', '#7bd389', '#ff8fc8', '#c9a7ff'][i % 6]}"></i>`,
    ).join(''),
    opDone = S.treasure && S.treasure.won;
  return `<div class="card reward reel" role="dialog" aria-modal="true" aria-label="Welcome">${page ? '' : '<i class="tape"></i>'}<div class="stage">
 <div class="sc" data-s="0"><div class="hero" style="display:flex;align-items:flex-end;gap:2px">${ART('b-cloud', 90, 110)}${ART('b-pip', 112, 136)}${ART('b-fox', 90, 110)}</div><h2>🌈 The Island Journey</h2></div>
 <div class="sc" data-s="1"><div class="isl">${isl}</div></div>
 <div class="sc" data-s="2"><div class="games">${games}</div><div class="road"><svg viewBox="0 0 620 120" preserveAspectRatio="none" aria-hidden="true"><path d="M20 90 C 120 10, 220 110, 320 50 S 520 20, 600 70" fill="none" stroke="#fff" stroke-width="16" stroke-linecap="round"/><path d="M20 90 C 120 10, 220 110, 320 50 S 520 20, 600 70" fill="none" stroke="#e2c896" stroke-width="8" stroke-dasharray="2 16" stroke-linecap="round"/><text x="600" y="60" font-size="38" text-anchor="middle">🏰</text></svg><span class="car">🚗</span></div></div>
 <div class="sc" data-s="3">${cf}<div class="rays"></div><div class="trophy">🏆</div><div class="gifts">${['🎁', '👑', '🌟', '🎁'].map((g, i) => `<span style="--i:${i}">${g}</span>`).join('')}</div><h2>${final ? 'You did it!' : 'A big surprise at the end!'}</h2></div>
 <div class="sc op" data-s="4"><div class="rays gold"></div>${OP_SVG}<h2>💎 Lost Starlight Crown</h2><p class="opt">${opDone ? '👑 You found it first!' : final ? 'Now find it! Under the sea, near the castle.' : 'Only ONE explorer in the whole world can find it.'}</p><div class="opw">🌍 ➜ 🧒 ➜ 👑</div></div>
 </div><div class="dots">${[0, 1, 2, 3, 4].map(i => `<i data-d="${i}"></i>`).join('')}</div>
 <div class="rowc"><button class="btn" id="wSkip" aria-label="Next">${ICON('play', 22)}</button><button class="btn go pulse" data-focus id="wGo" aria-label="Let's go">${ICON('play', 28)}<span class="lb">Let's go!</span></button></div></div>`;
}

function reelBind(root, final, onGo) {
  const SAY = [
    'The Island Journey!',
    'Eight islands, forty games!',
    'Drive, swim and play all the way to the castle!',
    final ? 'You did it! Here is your trophy!' : 'Get to the end for a big trophy and surprise gifts!',
    final
      ? 'Now find the Lost Starlight Crown!'
      : 'The Lost Starlight Crown! Only one explorer in the whole world can find it. Will it be you?',
  ];
  let i = -1,
    tm = 0;
  const sc = [...root.querySelectorAll('.reel .sc')],
    dt = [...root.querySelectorAll('.reel .dots i')],
    L = sc.length - 1;
  const show = n => {
    i = n;
    sc.forEach((e, k) => {
      e.classList.toggle('on', k === n);
      e.classList.toggle('off', k < n);
    });
    dt.forEach((e, k) => e.classList.toggle('on', k === n));
    try {
      speak(SAY[n]);
    } catch (e) {}
    try {
      sfx(n >= 3 ? 'star' : 'pop');
    } catch (e) {}
    clearTimeout(tm);
    if (n < L) tm = setTimeout(() => show(n + 1), n === 2 ? 3800 : 3300);
  };
  dt.forEach((d, k) => (d.onclick = () => show(k)));
  root.querySelector('#wSkip').onclick = () => show(Math.min(L, i + 1));
  root.querySelector('#wGo').onclick = () => {
    clearTimeout(tm);
    try {
      auInit();
    } catch (e) {}
    onGo();
  };
  const sk = root.querySelector('#wSkipAll');
  if (sk)
    sk.onclick = () => {
      clearTimeout(tm);
      try {
        speechSynthesis.cancel();
      } catch (e) {}
      onGo();
    };
  show(0);
}

export function reelRun(final, onGo) {
  showOv(reelHTML(final));
  reelBind($('#ov'), final, onGo);
}

/* the introduction page: shows every time the journey opens, straight away, while the islands load behind it */
/* ================= The introduction film: plays every time the journey opens =================
   Five short chapters drawn live (sky, islands, the road, the trophy, the Starlight Crown), with a player bar like a real video. */
export const FM_CH = [
  ['🌅', 'Hello', 6000],
  ['🏝️', '8 islands', 6500],
  ['🚗', 'The road', 6500],
  ['🎮', 'How to play', 12000],
  ['🗺️', 'Map pieces', 10500],
  ['🏆', 'The prize', 5500],
  ['👑', 'Starlight Crown', 7500],
];

export function filmHTML() {
  const won = S.treasure && S.treasure.won;
  const IP = ZONES.map((z, k) => [12 + k * (76 / (ZONES.length - 1)), 66 - Math.sin(k * 0.9) * 18 - k * 2.6]);
  /* a smooth route that passes through the middle of every island */
  const route = IP.map((p, k) => {
    if (!k) return `M${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
    const p0 = IP[k - 2] || IP[k - 1],
      p1 = IP[k - 1],
      p3 = IP[k + 1] || p;
    const c1 = [p1[0] + (p[0] - p0[0]) / 6, p1[1] + (p[1] - p0[1]) / 6],
      c2 = [p[0] - (p3[0] - p1[0]) / 6, p[1] - (p3[1] - p1[1]) / 6];
    return `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)},${c2[0].toFixed(1)} ${c2[1].toFixed(1)},${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
  }).join(' ');
  const isl = ZONES.map((z, k) => {
    const x = IP[k][0],
      y = IP[k][1];
    return `<div class="fm-is" style="--i:${k};left:${x}%;top:${y}%;--g:${z.ground};--e:${z.edge}"><i></i><b>${z.icon}</b><span class="fm-ig">${PLAN[
      k
    ]
      .slice(0, 3)
      .map(p => `<em>${p[2]}</em>`)
      .join('')}</span></div>`;
  }).join('');
  const fw = Array.from(
    { length: 3 },
    (_, k) =>
      `<span class="fm-fw" style="--k:${k};left:${20 + k * 30}%;top:${18 + (k % 2) * 14}%">${Array.from({ length: 12 }, (_, j) => `<i style="--a:${j * 30}deg;--c:${['#ff6b6b', '#ffd23f', '#5aa8ff', '#7bd389'][j % 4]}"></i>`).join('')}</span>`,
  ).join('');
  const bub = Array.from(
    { length: 14 },
    (_, k) => `<i class="fm-bb" style="--k:${k};left:${(k * 37) % 100}%;--s:${6 + ((k * 7) % 14)}px"></i>`,
  ).join('');
  return `<div class="fm" id="fm" role="dialog" aria-modal="true" aria-label="The Island Journey introduction">
 <div class="fm-screen"><div class="fm-card" id="fmCard" aria-hidden="true"><i></i><b></b></div><div class="fm-motes" aria-hidden="true"></div><canvas class="fm-conf" id="fmConf" aria-hidden="true"></canvas>
  <section class="fm-sc s0"><div class="fm-sky"></div><div class="fm-sun"></div><div class="fm-cl c1"></div><div class="fm-cl c2"></div><div class="fm-cl c3"></div><div class="fm-sea"><i></i><i></i></div><div class="fm-sand"></div>
   <div class="fm-buds"><span style="--i:0" data-b="b-cloud">${FMB('b-cloud', 96, 116)}</span><span style="--i:1" data-b="b-pip">${FMB('b-pip', 122, 148)}</span><span style="--i:2" data-b="b-fox">${FMB('b-fox', 96, 116)}</span></div><h1 class="fm-t1">${'The Island Journey'
     .split('')
     .map((c, i) => `<span style="--i:${i}">${c === ' ' ? '&nbsp;' : c}</span>`)
     .join('')}</h1></section>
  <section class="fm-sc s1"><div class="fm-map"><svg class="fm-route" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${route}" fill="none" stroke="#fff" stroke-width=".9" stroke-dasharray="2 2" stroke-linecap="round"/></svg>${isl}</div></section>
  <section class="fm-sc s2"><div class="fm-sky day"></div><div class="fm-castle">🏰</div><div class="fm-hill h1"></div><div class="fm-hill h2"></div><div class="fm-road"><i></i></div>
   <svg class="fm-car" viewBox="0 0 220 110" aria-hidden="true"><defs><linearGradient id="fmCb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8a80"/><stop offset=".45" stop-color="#ff4b4b"/><stop offset="1" stop-color="#c62828"/></linearGradient><linearGradient id="fmGl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e8f7ff"/><stop offset="1" stop-color="#8fcdf2"/></linearGradient><radialGradient id="fmRim"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#9aa3ad"/></radialGradient></defs>
<ellipse cx="110" cy="100" rx="96" ry="7" fill="rgba(0,0,0,.18)"/>
<g transform="translate(220 0) scale(-1 1)"><path d="M14 78 Q10 58 30 54 L62 50 Q78 22 108 20 L140 20 Q160 22 172 48 L196 54 Q210 58 208 78 Z" fill="url(#fmCb)" stroke="#7a1414" stroke-width="3" stroke-linejoin="round"/>
<path d="M70 50 Q84 28 106 27 L118 27 L118 50 Z" fill="url(#fmGl)" stroke="#7a1414" stroke-width="2.5"/><path d="M124 27 L138 27 Q156 29 165 50 L124 50 Z" fill="url(#fmGl)" stroke="#7a1414" stroke-width="2.5"/>
<path d="M78 46 Q86 34 98 32" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7" fill="none"/>
</g><g transform="translate(-22 0)"><circle cx="146" cy="38" r="9" fill="#7fd39c" stroke="#2c6b45" stroke-width="2"/><path d="M140 31 q-2 -10 3 -12 M152 31 q2 -10 -3 -12" stroke="#7fd39c" stroke-width="4" stroke-linecap="round" fill="none"/><circle cx="149" cy="37" r="1.6" fill="#222"/><path d="M147 41 q3 2 5 0" stroke="#222" stroke-width="1.4" fill="none"/></g>
<g transform="translate(220 0) scale(-1 1)"><path d="M121 52 V76 M66 60 H108 M132 60 H170" stroke="#9e1f1f" stroke-width="2"/><rect x="100" y="58" width="12" height="3" rx="1.5" fill="#f3f3f3"/><rect x="150" y="58" width="12" height="3" rx="1.5" fill="#f3f3f3"/></g>
<path d="M198 58 Q206 60 206 66 L196 66 Z" fill="#fff6b0" stroke="#7a1414" stroke-width="2"/><rect x="12" y="60" width="8" height="8" rx="2" fill="#ff2d2d" stroke="#7a1414" stroke-width="1.5"/>
<path d="M14 76 H208" stroke="#2b2b33" stroke-width="6" stroke-linecap="round"/>
<g class="fm-wh"><circle cx="56" cy="80" r="17" fill="#22252b"/><circle cx="56" cy="80" r="10" fill="url(#fmRim)" stroke="#555" stroke-width="1.5"/><path d="M56 71v18M47 80h18M50 74l12 12M62 74l-12 12" stroke="#6b7480" stroke-width="2"/><circle cx="56" cy="80" r="3" fill="#444"/></g>
<g class="fm-wh"><circle cx="166" cy="80" r="17" fill="#22252b"/><circle cx="166" cy="80" r="10" fill="url(#fmRim)" stroke="#555" stroke-width="1.5"/><path d="M166 71v18M157 80h18M160 74l12 12M172 74l-12 12" stroke="#6b7480" stroke-width="2"/><circle cx="166" cy="80" r="3" fill="#444"/></g></svg>
<div class="fm-trees"><i style="--k:0;left:0%"></i><i style="--k:1;left:14%"></i><i style="--k:2;left:28%"></i><i style="--k:3;left:42%"></i><i style="--k:4;left:56%"></i><i style="--k:5;left:70%"></i><i style="--k:6;left:84%"></i><i style="--k:7;left:98%"></i><i style="--k:8;left:112%"></i><i style="--k:9;left:126%"></i><i style="--k:10;left:140%"></i><i style="--k:11;left:154%"></i><i style="--k:12;left:168%"></i><i style="--k:13;left:182%"></i><i style="--k:14;left:196%"></i><i style="--k:15;left:210%"></i></div>
<div class="fm-pony" aria-hidden="true"><svg viewBox="0 0 160 120"><g class="hz-tail"><path d="M30 44 Q8 50 10 78 Q18 66 30 58Z" fill="#4a2e1a"/></g>
<g class="hz-leg hz-bl"><path d="M38 66 l-2 36 l8 0 l2 -34z" fill="#8a5a33"/><rect x="34" y="100" width="12" height="6" rx="2" fill="#2b1d14"/></g>
<g class="hz-leg hz-fl"><path d="M100 66 l-2 36 l8 0 l2 -34z" fill="#8a5a33"/><rect x="96" y="100" width="12" height="6" rx="2" fill="#2b1d14"/></g>
<path d="M28 44 Q30 28 56 30 L96 30 Q114 30 116 48 L114 70 Q100 78 70 76 Q40 78 32 68 Z" fill="#a8703f"/>
<path d="M104 36 Q112 14 128 8 L138 12 Q146 22 142 30 L132 34 Q126 40 120 54 Z" fill="#a8703f"/>
<path d="M104 34 Q112 14 128 6 Q124 16 116 26 Q112 34 110 44Z" fill="#4a2e1a"/><circle cx="133" cy="17" r="2.2" fill="#1b1410"/><path d="M128 6 l4 -6 l3 7z" fill="#a8703f"/>
<path d="M60 30 Q66 24 76 30 L76 46 L60 46Z" fill="#c0392b"/><path d="M58 46 L80 46" stroke="#7a2a20" stroke-width="3"/>
<g class="hz-leg hz-br"><path d="M44 66 l-2 36 l8 0 l2 -34z" fill="#a8703f"/><rect x="40" y="100" width="12" height="6" rx="2" fill="#2b1d14"/></g>
<g class="hz-leg hz-fr"><path d="M106 66 l-2 36 l8 0 l2 -34z" fill="#a8703f"/><rect x="102" y="100" width="12" height="6" rx="2" fill="#2b1d14"/></g></svg></div>
   <div class="fm-dust"><i></i><i></i><i></i></div></section>
  <section class="fm-sc s5"><div class="fm-sky day"></div><div class="fm-hill h1"></div><div class="fm-flow"><div class="fm-st st1"><b>📚</b><span>Learn 1 lesson</span></div><i class="fm-ar">➜</i><div class="fm-st st2"><b>🎮</b><span>Play 1 game</span></div><i class="fm-ar">➜</i><div class="fm-st st3"><b>🗺️</b><span>Explore!</span></div></div><div class="fm-keys"><div class="fm-kr"><span class="fm-k " data-k="w"><b>W</b></span></div><div class="fm-kr"><span class="fm-k " data-k="a"><b>A</b></span><span class="fm-k " data-k="s"><b>S</b></span><span class="fm-k " data-k="d"><b>D</b></span></div><div class="fm-kr"><span class="fm-k wide" data-k="sp"><b>Space</b></span></div></div><div class="fm-pad"><svg viewBox="0 0 100 70" aria-hidden="true"><defs><pattern id="fmGr" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#86cf6e"/><path d="M1 5 l1 -3 M4 6 l.6 -3" stroke="#5fae4e" stroke-width=".6"/></pattern></defs>
<rect width="100" height="70" rx="8" fill="url(#fmGr)"/><path class="fm-road" d="M14 64 L14 22 Q14 8 30 8 L72 8 Q88 8 88 24 L88 40 Q88 52 76 52 L56 52" fill="none" stroke="#6b717c" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 64 L14 22 Q14 8 30 8 L72 8 Q88 8 88 24 L88 40 Q88 52 76 52 L56 52" fill="none" stroke="#fff" stroke-width=".8" stroke-dasharray="3 3"/>
<path class="fm-skids" d="" fill="none" stroke="#2b2b33" stroke-width="1.3" stroke-linecap="round" opacity=".55"/>
<g class="fm-tcar"><rect x="-4.5" y="-7.5" width="9" height="15" rx="3" fill="#ff4b4b" stroke="#7a1414" stroke-width=".8"/><rect x="-3.4" y="-4.6" width="6.8" height="3.6" rx="1" fill="#bfe6ff"/><rect x="-3.2" y="2.4" width="6.4" height="2.6" rx="1" fill="#9fd3f2"/><rect x="-5.6" y="-5.6" width="1.6" height="3.4" rx=".6" fill="#222"/><rect x="4" y="-5.6" width="1.6" height="3.4" rx=".6" fill="#222"/><rect x="-5.6" y="2.6" width="1.6" height="3.4" rx=".6" fill="#222"/><rect x="4" y="2.6" width="1.6" height="3.4" rx=".6" fill="#222"/><circle cx="-2.6" cy="-7.4" r=".9" fill="#fff6b0"/><circle cx="2.6" cy="-7.4" r=".9" fill="#fff6b0"/></g></svg><b class="fm-act"></b></div></section><section class="fm-sc s6"><div class="fm-parch"></div><div class="fm-pcs"><span class="fm-pc p0" style="--k:0"><em>🌴</em></span><span class="fm-pc p1" style="--k:1"><em>⛰️</em></span><span class="fm-pc p2" style="--k:2"><em>🌊</em></span><span class="fm-pc p3" style="--k:3"><em>🌋</em></span><i class="fm-area"><b>?</b></i><svg class="fm-trail" viewBox="0 0 100 100" aria-hidden="true"><path d="M12 84 C 30 60, 20 40, 44 44 S 70 30, 72 26" fill="none" stroke="#a0522d" stroke-width="2.4" stroke-dasharray="4 4"/></svg></div><div class="fm-chal"><span style="--i:0">🧩</span><span style="--i:1">🐉</span><span style="--i:2">🫧</span></div></section>
  <section class="fm-sc s3"><div class="fm-stage"></div>${fw}<div class="fm-spot"></div><div class="fm-tro"><span class="fm-shine"></span>🏆</div><div class="fm-gifts">${['🎁', '🎉', '🎁', '⭐', '🎁'].map((g, i) => `<span style="--i:${i}">${g}</span>`).join('')}</div></section>
  <section class="fm-sc s4"><div class="fm-deep"></div><div class="fm-rays"><i></i><i></i><i></i><i></i></div>${bub}<span class="fm-fish f1">🐠</span><span class="fm-fish f2">🐟</span><span class="fm-fish f3">🐡</span><div class="fm-chest">${OP_SVG}<span class="fm-crown">👑</span></div></section>
  <div class="fm-bars"><i></i><i></i></div>
  <p class="fm-sub" id="fmSub" aria-live="polite"></p>
  <button class="fm-skip" id="fmSkip">Skip <span aria-hidden="true">⏭</span></button>
  <div class="fm-end" id="fmEnd" hidden><button class="btn go pulse" id="fmGo">${ICON('play', 28)}<span class="lb">Let's go!</span></button></div>
 </div>
 <div class="fm-ctl"><button class="fm-pp" id="fmPP" aria-label="Pause">❚❚</button><div class="fm-prog" id="fmProg">${FM_CH.map((c, i) => `<button class="fm-seg" data-c="${i}" style="flex:${c[2]}" aria-label="${c[1]}"><i></i><span>${c[0]} <small>${c[1]}</small></span></button>`).join('')}</div><span class="fm-tm" id="fmTm">0:00</span><button class="fm-pp" id="fmMute" aria-label="Sound">🔊</button></div>
 </div>`;
}

export const FM_SUB = [
  'Hello, explorer!',
  '8 islands. 40 games.',
  'Drive, ride a pony, sail and swim to the castle.',
  [
    'First, do one Learn lesson in the app.',
    'Then play one game. Now you can explore anywhere!',
    'W goes. S goes back. A and D steer.',
    'Space is the brake. Steer while braking to drift!',
  ],
  [
    'Find 4 map pieces on 4 islands. Look for 📜',
    'Win a challenge to take each piece.',
    'Each piece makes the red circle smaller. The crown is hiding inside!',
  ],
  'A big trophy and gifts at the castle!',
  () =>
    S.treasure && S.treasure.won
      ? 'You found the Lost Starlight Crown first!'
      : 'Search the red circle, dive, and beat the Crown Guardian. Only ONE explorer in the world can win the crown!',
];

export let INTRO_DONE = null;

export function set_INTRO_DONE(value) {
  return (INTRO_DONE = value);
}
