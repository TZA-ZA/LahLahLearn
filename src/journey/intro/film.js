import { ICON } from '../art/icons.js';
import { T_ } from '../core/language.js';
import { S } from '../core/save.js';

/* ================= The introduction film: plays every time the journey opens =================
   Seven short chapters, made in the same 3D studio as the hand signs and cut into one video, with a player bar like a real one. */
/** name and length of every chapter in milliseconds. The video has the same lengths. */
export const FM_CH = [
  ['Hello', 6000],
  ['12 islands', 6500],
  ['The road', 9600],
  ['How to play', 12000],
  ['Map pieces', 10500],
  ['The prize', 5500],
  ['Starlight Crown', 7500],
];
export const filmFile = name => `../films/journey/${name}`;

/** small signs for the buttons of the player */
const SIGN = {
  play: '<path d="M8 5.2v13.6a1 1 0 0 0 1.5.9l11-6.8a1 1 0 0 0 0-1.8l-11-6.8A1 1 0 0 0 8 5.2Z"/>',
  pause: '<rect x="6" y="5" width="4.4" height="14" rx="1.4"/><rect x="13.6" y="5" width="4.4" height="14" rx="1.4"/>',
  sound:
    '<path d="M4 9.4v5.2h3.4l4.8 4V5.4l-4.8 4Z"/><path d="M15.2 9a4.4 4.4 0 0 1 0 6M17.7 6.6a7.8 7.8 0 0 1 0 10.8" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
  quiet:
    '<path d="M4 9.4v5.2h3.4l4.8 4V5.4l-4.8 4Z"/><path d="m15.6 9.6 4.8 4.8m0-4.8-4.8 4.8" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
  skip: '<path d="M5 6v12a.9.9 0 0 0 1.4.7l8.2-6a.9.9 0 0 0 0-1.4l-8.2-6A.9.9 0 0 0 5 6Z"/><rect x="16.4" y="5" width="2.8" height="14" rx="1.2"/>',
};
export const sign = name => `<svg class="fm-ic" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${SIGN[name]}</svg>`;

export function filmHTML() {
  return `<div class="fm" id="fm" role="dialog" aria-modal="true" aria-label="The Island Journey introduction">
 <div class="fm-screen"><img class="fm-still" id="fmStill" src="${filmFile('film-0.webp')}" alt=""><video class="fm-film" id="fmFilm" muted playsinline preload="auto" disablepictureinpicture aria-hidden="true"></video>
  <h1 class="fm-t1" aria-label="The Island Journey">${[...T_('The Island Journey')]

    .map((c, i) => `<span aria-hidden="true" style="--i:${i}">${c === ' ' ? '&nbsp;' : c}</span>`)
    .join('')}</h1>
  <canvas class="fm-conf" id="fmConf" aria-hidden="true"></canvas>
  <div class="fm-card" id="fmCard" aria-hidden="true"><b></b></div>
  <p class="fm-sub" id="fmSub" aria-live="polite"></p>
  <button class="fm-skip" id="fmSkip"><span>Skip</span>${sign('skip')}</button>
  <div class="fm-end" id="fmEnd" hidden><button class="btn go pulse" id="fmGo">${ICON('play', 28)}<span class="lb">Let's go!</span></button></div>
 </div>
 <div class="fm-ctl"><button class="fm-pp" id="fmPP" aria-label="Pause">${sign('pause')}</button><div class="fm-prog" id="fmProg">${FM_CH.map(([name, ms], i) => `<button class="fm-seg" data-c="${i}" style="flex:${ms}" aria-label="${name}"><i></i><span>${name}</span></button>`).join('')}</div><span class="fm-tm" id="fmTm">0:00</span><button class="fm-pp" id="fmMute" aria-label="Sound">${sign('sound')}</button></div>
 </div>`;
}

/** What is said in every chapter: when (milliseconds from the start of the chapter), the words, and the name of the recording. */
export const FM_SUB = [
  () => [[300, 'Hello, explorer!', '0-0']],
  () => [[300, '12 islands. 60 games.', '1-0']],
  () => [[300, 'Drive, ride a pony, sail and swim to the castle.', '2-0']],
  () => [
    [0, 'First, do one Learn lesson in the app.', '3-0'],
    [3000, 'Then play one game. Now you can explore anywhere!', '3-1'],
    [6000, 'W goes. S goes back. A and D steer.', '3-2'],
    [9000, 'Space is the brake. Steer while braking to drift!', '3-3'],
  ],
  () => [
    [0, 'Find 4 map pieces. Look for the paper scrolls.', '4-0'],
    [3900, 'Win a challenge to take each piece.', '4-1'],
    [6700, 'Each piece makes the red circle smaller.', '4-2'],
  ],
  () => [[300, 'A big trophy and gifts at the castle!', '5-0']],
  () =>
    S.treasure && S.treasure.won
      ? [[300, 'You found the Lost Starlight Crown first!', '6-1']]
      : [[0, 'Search the red circle, dive, and beat the Crown Guardian. Only ONE explorer in the world can win the crown!', '6-0']],
];

export let INTRO_DONE = null;

export function set_INTRO_DONE(value) {
  return (INTRO_DONE = value);
}
