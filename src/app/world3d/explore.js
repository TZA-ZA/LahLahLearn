import { sp } from '../core/buddy.js';
import { $ } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { R } from '../core/routes.js';
import { playGate, playLocked } from '../world/my-world.js';
import { x3Big, x3Colour, x3Count, x3Odd, x3Opp, x3Order, x3ShadowGame, x3Shapes, x3Sound, x3Spell } from './games.js';
import { iso } from './palette.js';
import { x3Start } from './stage.js';
import { islandStart } from './trail.js';

export let X3SEC = null;

const X3SECS = [
  [
    'num',
    'Numbers and sizes',
    'hill',
    [
      ['count', 'Count apples', 'Tap to count', ['#e8a08e', '#c4573d', '#d6513e']],
      ['big', 'Bigger or smaller', 'Compare sizes', ['#f6d9a0', '#c98a20', '#f0a030']],
      ['order', 'Number order', 'Pop 1, 2, 3', ['#b8e0f2', '#3f86a8', '#5fb0d0']],
    ],
  ],
  [
    'shapes',
    'Shapes and colours',
    'shapepark',
    [
      ['shapes', 'Find shapes', 'Cube, ball, cone', ['#a9d3b8', '#356a4b', '#5f9c78']],
      ['colour', 'Colour hunt', 'Tap the colour', ['#f6b8c8', '#c4486c', '#e0463c']],
      ['shadow', 'Match the shadow', 'Find the shadow', ['#c8c8e8', '#4a5090', '#6a7ad0']],
    ],
  ],
  [
    'read',
    'Letters and words',
    'tower',
    [
      ['spell', 'Build words', 'Tap the letters', ['#b7d6b0', '#4f8a6a', '#6a9a62']],
      ['sound', 'Letter sounds', 'First sounds', ['#f2c8b8', '#a8503a', '#e0765c']],
      ['opp', 'Opposites', 'Hot and cold', ['#f6e0a0', '#b08a20', '#e9b949']],
    ],
  ],
  [
    'look',
    'Look and remember',
    'garden',
    [
      ['odd', 'Odd one out', 'Spot the different one', ['#bcd8f0', '#3f6aa0', '#6a9ad0']],
      ['play', 'Memory match', 'Find the pairs', ['#f4c9d8', '#b04a78', '#e0709a'], 'play'],
    ],
  ],
  [
    'adv',
    'Adventures',
    'seesaw',
    [['learn-quest', 'Lantern Quest', 'Find the lanterns', ['#f8dca0', '#c08420', '#f2b84a'], 'learn-quest']],
  ],
];

function pageExplore(arg) {
  if (arg === 'island') {
    if (playLocked()) return playGate();
    X3SEC = null;
    return islandStart();
  }
  const M = {
    count: x3Count,
    shapes: x3Shapes,
    spell: x3Spell,
    big: x3Big,
    colour: x3Colour,
    odd: x3Odd,
    order: x3Order,
    sound: x3Sound,
    shadow: x3ShadowGame,
    opp: x3Opp,
  };
  if (M[arg]) {
    const s = X3SECS.find(s => s[3].some(g => g[0] === arg));
    X3SEC = s ? s[0] : null;
    return x3Start(arg, M[arg]);
  }
  X3SEC = null;
  const one = arg && arg.indexOf('sec-') === 0 ? X3SECS.filter(s => s[0] === arg.slice(4)) : [];
  const list = one.length ? one : X3SECS;
  const card = (g, n) =>
    `<button class="card glow rv row" style="--d:${n};flex-wrap:nowrap;gap:18px;text-align:left;padding:22px" data-go="${g[4] ? g[4] : 'explore-' + g[0]}"><span class="x3ico">${iso(g[3][0], g[3][1], g[3][2])}</span><div class="stack" style="gap:4px"><h3>${g[1]}</h3><span class="muted">${g[2]}</span></div></button>`;
  let n = 0;
  $('#page').innerHTML =
    `<div class="wrap stack" style="gap:24px"><div class="row" style="gap:10px"><button class="btn sm ghost" data-go="explore-island"><span style="display:inline-flex;transform:rotate(180deg)">${ic('arrow', 15)}</span> Back to My World</button></div><div class="stack" style="gap:8px"><span class="chip sun" style="align-self:flex-start">3D</span><h2>${sp(one.length ? one[0][1] : '3D games')}</h2><p class="muted rv">Pick a game to play.</p></div>
   ${list.map(s => `<section class="stack" style="gap:12px">${one.length ? '' : `<h3>${s[1]}</h3>`}<div class="g2">${s[3].map(g => card(g, n++)).join('')}</div></section>`).join('')}</div>`;
}

export function init() {
  R.explore = pageExplore;
}
