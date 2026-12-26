import { bump } from '../learn/skills.js';
import { sp } from '../core/buddy.js';
import { $, $$, clamp, shuffle } from '../core/dom.js';
import { save, today } from '../core/progress.js';
import { R } from '../core/routes.js';
import { mkSeg, segPill } from '../core/segments.js';
import { G } from '../core/state.js';
import { calmMotion, reveal } from '../core/theme.js';
import { awardGame, starTxt, touchDay } from '../family/stars.js';
import { comboHit } from '../learn/star-rush.js';

let memSize = 's';

function pagePlay() {
  const draw = () => {
    $('#page').innerHTML =
      `<div class="wrap stack" style="gap:20px"><h2>${sp('Play')}</h2><p class="gdesc">Memory match: flip two cards to find the matching pair. Every pair you find adds to your run. Take your time. There is no timer.</p><div id="pb"></div></div>`;
    memoryView($('#pb'));
    reveal($('#pb'));
  };
  draw();
}

function memoryView(box) {
  const sizes = { s: ['Small', 4, 2], m: ['Medium', 6, 3], b: ['Big', 8, 4] };
  const EM = [
    '\u{1F436}',
    '\u{1F431}',
    '\u{1F41F}',
    '\u{1F98B}',
    '\u{1F338}',
    '★',
    '\u{1F697}',
    '\u{1F34E}',
    '\u{1F995}',
    '\u{1F3B5}',
    '\u{1F319}',
    '\u{1F33B}',
  ];
  const start = () => {
    const pairs = sizes[memSize][1],
      cols = memSize === 'b' ? 4 : memSize === 'm' ? 4 : 4;
    const pool = shuffle(EM).slice(0, pairs),
      deck = shuffle([...pool, ...pool]);
    let up = [],
      found = 0,
      lock = false;
    box.innerHTML = `<div class="stack" style="gap:16px"><div class="row">${mkSeg(
      'mseg',
      Object.entries(sizes).map(([k, v]) => [k, v[0]]),
      memSize,
    )}<span class="muted" id="mst">Found 0 of ${pairs}</span></div><p class="muted small">Find the pairs.</p>
     <div class="mem" style="grid-template-columns:repeat(${cols},1fr)">${deck.map((e, i) => `<button class="mc" data-i="${i}" aria-label="Card ${i + 1}, face down"><span class="back">?</span></button>`).join('')}</div><div id="mwin"></div></div>`;
    const sg = $('#mseg');
    segPill(sg);
    $$('button', sg).forEach(
      b =>
        (b.onclick = () => {
          memSize = b.dataset.k;
          start();
        }),
    );
    $$('.mc', box).forEach(
      c =>
        (c.onclick = () => {
          const i = +c.dataset.i;
          if (lock || c.classList.contains('up') || c.classList.contains('ok')) return;
          c.classList.add('up');
          c.innerHTML = deck[i];
          c.setAttribute('aria-label', 'Card ' + (i + 1) + ', ' + deck[i]);
          up.push(c);
          if (up.length === 2) {
            const [a, b] = up;
            if (deck[+a.dataset.i] === deck[+b.dataset.i]) {
              a.classList.add('ok');
              b.classList.add('ok');
              up = [];
              found++;
              try {
                comboHit(true);
              } catch (e) {}
              $('#mst').textContent = 'Found ' + found + ' of ' + pairs;
              if (found === pairs) {
                awardGame(20);
                G.mastery.att = clamp(G.mastery.att + 2, 5, 99);
                bump('att');
                today().games++;
                touchDay();
                save();
                $('#mwin').innerHTML =
                  `<div class="fb"><strong>You found them all!</strong><span>${starTxt()}</span><div class="row"><button class="btn pri" id="again">Play again</button><button class="btn" data-go="explore-island">Back to My World</button><button class="btn ghost" data-go="dashboard">Home</button></div></div>`;
                $('#again').onclick = start;
              }
            } else {
              lock = true;
              try {
                comboHit(false);
              } catch (e) {}
              setTimeout(
                () => {
                  [a, b].forEach(x => {
                    x.classList.remove('up');
                    x.innerHTML = '<span class="back">?</span>';
                    x.setAttribute('aria-label', 'Card ' + (+x.dataset.i + 1) + ', face down');
                  });
                  up = [];
                  lock = false;
                },
                calmMotion() ? 700 : 950,
              );
            }
          }
        }),
    );
  };
  start();
}

export function init() {
  R.play = pagePlay;
}
