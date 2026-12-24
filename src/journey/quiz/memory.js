import { ICON } from '../art/icons.js';
import { $, $$, esc, shuffle } from '../core/helpers.js';
import { MODE, stopName } from '../core/play-styles.js';
import { diff } from '../core/save.js';
import { confettiCard } from './quiz.js';
import { sfx, speak } from '../sound/audio.js';
import { hideOv, showOv } from '../ui/messages.js';
import { ZONES } from '../world/zones.js';

export function runMemory(st, done) {
  const l = diff(),
    pairs = MODE().short ? (l === 1 ? 3 : 4) : l === 1 ? 3 : l === 2 ? 4 : 6,
    set = st.zone === 7 ? ['👑', '💎', '🦄', '🏰', '🌈', '⭐', '🎺', '🎀'] : ['🐶', '🐱', '🐰', '🦊', '🐼', '🐸', '🐵', '🦁', '🐷', '🐨'],
    em = shuffle(set).slice(0, pairs),
    cards = shuffle(em.concat(em));
  let open = [],
    got = 0,
    moves = 0,
    lock = false;
  showOv(`<div class="card quiz" role="dialog" aria-modal="true" aria-label="${esc(stopName(st))}" style="--zc:${ZONES[st.zone].stone}"><button class="x" aria-label="Close">${ICON('x', 22)}</button>
  <div class="qh"><span class="em">${st.i}</span><div><b>${esc(stopName(st))}</b><small class="w1up">Find the matching pairs!</small></div></div>
  <div class="mem" style="--c:${pairs === 3 ? 3 : 4}">${cards.map((c, k) => `<button data-k="${k}" aria-label="Card ${k + 1}">${c}</button>`).join('')}</div></div>`);
  speak('Find the matching pairs!');
  $('#ov .x').onclick = () => {
    hideOv();
    done(0);
  };
  $$('#ov .mem button').forEach(
    b =>
      (b.onclick = () => {
        if (lock || b.classList.contains('up') || b.classList.contains('got')) return;
        b.classList.add('up');
        sfx('pop');
        open.push(b);
        if (open.length === 2) {
          moves++;
          const [a, c] = open;
          if (cards[+a.dataset.k] === cards[+c.dataset.k]) {
            a.classList.add('got');
            c.classList.add('got');
            open = [];
            got++;
            sfx('right');
            confettiCard();
            if (got === pairs)
              setTimeout(() => {
                hideOv();
                done(moves <= pairs + 2 ? 3 : moves <= pairs * 2 + 1 ? 2 : 1);
              }, 700);
          } else {
            lock = true;
            setTimeout(() => {
              a.classList.remove('up');
              c.classList.remove('up');
              open = [];
              lock = false;
            }, 800);
          }
        }
      }),
  );
}
