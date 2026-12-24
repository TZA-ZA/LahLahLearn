import { ICON } from '../art/icons.js';
import { $, $$, esc, pick, rand } from '../core/helpers.js';
import { MODE, stopName } from '../core/play-styles.js';
import { S, diff } from '../core/save.js';
import { jxExplain, plainT } from './explain.js';
import { QZ } from './questions.js';
import { sfx, speak, speakHL } from '../sound/audio.js';
import { addCoins } from '../ui/hud.js';
import { hideOv, showOv } from '../ui/messages.js';
import { STOPS } from '../world/stops-plan.js';
import { ZONES } from '../world/zones.js';

function zsRec(st, cur, ok, rightT) {
  const z = S.zsum || (S.zsum = {}),
    Z = z[st.zone] || (z[st.zone] = { r: 0, w: 0, it: [] });
  ok ? Z.r++ : Z.w++;
  if (!ok && Z.it.length < 12) Z.it.push({ s: st.idx, q: plainT(cur.p).slice(0, 80), a: String(rightT || '') });
}

export function runQuiz(st, done) {
  const l = Math.min(3, diff() + (st.hard || 0)),
    R0 = MODE().rounds + (st.hard ? 1 : 0),
    R = ['order', 'spell', 'sentence'].includes(st.t) ? Math.min(4, R0) : R0;
  let r = 0,
    miss = 0,
    cur = null,
    busy = false,
    seqN = 0;
  const optT = o => {
    if (o.t) return String(o.t);
    let m = /class="num[^"]*">([^<]+)</.exec(o.h);
    if (m) return m[1];
    m = /<small>([^<]+)<\/small>/.exec(o.h);
    if (m) return m[1];
    m = /aria-label="([^"]+)"/.exec(o.h);
    return m ? m[1] : '';
  };
  const draw = () => {
    cur = QZ[st.t](l, st);
    busy = false;
    seqN = cur.pre || 0;
    const last = MODE().plan && r === R - 1 && R > 1;
    const Z = ZONES[st.zone],
      rd = MODE().read;
    if (rd) cur.p = cur.p.replace(/\b([A-Z]{2,})\b/g, (m, w) => w.toLowerCase());
    showOv(`<div class="card quiz" role="dialog" aria-modal="true" aria-label="${esc(stopName(st))}" style="--zc:${Z.stone}"><button class="x" aria-label="Close">${ICON('x', 22)}</button>
   <div class="qh"><span class="em">${st.i}</span><div><b>${esc(stopName(st))}${last ? '<span class="last1">Last one!</span>' : ''}</b><small class="w2only">${st.label ? esc(st.label) : `${Z.icon} ${esc(Z.name)} · stop ${st.idx + 1}`}</small></div><span class="qd">${Array.from({ length: R }, (_, k) => `<i class="${k < r ? 'on' : ''}"></i>`).join('')}</span></div>
   <div class="qp"><span>${cur.p}</span><button class="hear" aria-label="Hear it again">${ICON('speaker', 30)}</button><button class="hint" aria-label="Hint">💡</button></div>${rd ? '<div class="rl" id="rl"></div>' : ''}
   <div class="qs">${cur.stage || ''}</div>
   <div class="jx" id="jx" aria-live="polite" hidden></div>
   <div class="qo" style="--c:${cur.cols || Math.min(3, cur.opts.length)}">${cur.opts
     .map((o, k) => {
       const t = rd ? optT(o) : '';
       return `<button data-k="${k}">${o.h}${t ? `<span class="os" data-say="${esc(t)}" aria-label="Hear ${esc(t)}">${ICON('speaker', 20)}</span>` : ''}</button>`;
     })
     .join('')}</div></div>`);
    const hearIt = () => {
      const s = (last ? 'Last one! ' : '') + cur.say;
      rd ? speakHL(s, $('#rl')) : speak(s);
    };
    hearIt();
    $('#ov .x').onclick = () => {
      hideOv();
      speak('');
      done(0);
    };
    $('#ov .hear').onclick = hearIt;
    const rightO = cur.opts.find(o => o.ok),
      rightT = rightO ? optT(rightO) : '',
      jx = (html, cls) => {
        const b = $('#jx');
        if (!b) return;
        b.hidden = false;
        b.className = 'jx ' + cls;
        b.innerHTML = html;
      };
    let firstTry = true;
    $('#ov .hint').onclick = () => {
      const e = jxExplain(st.t, cur, null, rightT);
      jx(`<span>💡</span><p>${esc(e.hint)}</p>`, 'hint');
      speak(e.hint);
    };
    const win = () => {
      busy = true;
      r++;
      if (!cur.seq) {
        const e = jxExplain(st.t, cur, null, rightT);
        if (e.why) jx(`<span>✅</span><p>${esc(e.why)}</p>`, 'ok');
      }
      zsRec(st, cur, firstTry, rightT);
      const q = $$('#ov .qd i')[r - 1];
      if (q) q.classList.add('on');
      if (MODE().instant) addCoins(1, innerWidth / 2, innerHeight * 0.28);
      speak(pick(['Yes!', 'Great!', 'Well done!', 'You got it!', 'Super!', 'Amazing!']));
      confettiCard();
      setTimeout(
        () => {
          if (r >= R) {
            hideOv();
            done(miss === 0 ? 3 : miss <= 2 ? 2 : 1);
          } else draw();
        },
        cur.seq ? 1000 : 1900,
      );
    };
    $$('#ov .qo button').forEach(
      b =>
        (b.onclick = e => {
          const sp = e && e.target && e.target.closest && e.target.closest('.os');
          if (sp) {
            speak(sp.dataset.say);
            return;
          }
          if (busy) return;
          const o = cur.opts[+b.dataset.k];
          if (cur.seq) {
            if (b.classList.contains('ok')) return;
            if (o.o === seqN) {
              b.classList.add('ok');
              b.disabled = true;
              sfx('note', seqN);
              const sl = $$('#ov .slots i')[seqN];
              if (sl) {
                sl.textContent = o.v;
                sl.classList.add('on');
              }
              seqN++;
              if (seqN >= (cur.pre || 0) + cur.opts.filter(x => x.o >= 0).length) {
                sfx('right');
                win();
              }
            } else {
              miss++;
              firstTry = false;
              b.classList.remove('no');
              void b.offsetWidth;
              b.classList.add('no');
              sfx('wrong');
              setTimeout(() => b.classList.remove('no'), 450);
              const e = jxExplain(st.t, cur, o.v, rightT);
              jx(`<span>🤔</span><p>${esc(e.wrong)} <b>💡 ${esc(e.hint)}</b></p>`, 'no');
            }
            return;
          }
          if (o.ok) {
            b.classList.add('ok');
            sfx('right');
            win();
          } else if (!b.classList.contains('no')) {
            miss++;
            firstTry = false;
            b.classList.add('no');
            sfx('wrong');
            const e = jxExplain(st.t, cur, optT(o), rightT);
            jx(`<span>🤔</span><p>${esc(e.wrong || 'Not that one.')}<br><b>💡 ${esc(e.hint)}</b></p>`, 'no');
            speak((e.wrong || 'Not that one.') + ' ' + e.hint + ' Try again!');
          }
        }),
    );
  };
  draw();
}

/* ---- end of each island: what went right first time and the tricky ones to look at again ---- */
export function islandSummary(zi, done) {
  const Z = ZONES[zi],
    D = (S.zsum || {})[zi] || { r: 0, w: 0, it: [] },
    tot = D.r + D.w,
    pct = tot ? Math.round((D.r / tot) * 100) : 100;
  const stops = STOPS.filter(s => s.zone === zi)
    .map(s => `<li><span>${s.i}</span><b>${esc(stopName(s))}</b><em>${'⭐'.repeat(S.done[s.idx] || 0)}</em></li>`)
    .join('');
  const tricky = D.it
    .slice(-5)
    .map(x => `<li><span class="jt-q">${esc(x.q)}</span><span class="jt-a">✅ ${esc(x.a)}</span></li>`)
    .join('');
  showOv(`<div class="card reward isum" role="dialog" aria-modal="true" aria-label="${esc(Z.name)} summary"><i class="tape"></i><h2>${Z.icon} ${esc(Z.name)}</h2>
  <div class="is-row"><div class="is-ring" style="--p:${pct}"><b>${pct}%</b><small>first try</small></div><div class="is-n"><span class="ok">✅ ${D.r}<small>right first time</small></span><span class="no">🤔 ${D.w}<small>tried again</small></span></div></div>
  <ul class="is-stops">${stops}</ul>
  ${tricky ? `<h3>Tricky ones</h3><ul class="is-tr">${tricky}</ul>` : '<p class="mut"><b>No tricky ones. Brilliant!</b></p>'}
  <button class="btn go pulse" data-focus id="isOk">${ICON('arrow', 24)}<span class="lb">Keep going</span></button></div>`);
  speak(`${Z.name} done! You got ${D.r} right first time${D.w ? ' and tried again ' + D.w + (D.w === 1 ? ' time' : ' times') : ''}.`);
  $('#isOk').onclick = () => {
    hideOv();
    done();
  };
}

export function confettiCard() {
  const c = $('#ov .card');
  if (!c) return;
  for (let i = 0; i < 14; i++) {
    const s = document.createElement('i');
    s.className = 'cf';
    s.style.left = rand(10, 90) + '%';
    s.style.background = pick(['#ff6b6b', '#ffd23f', '#7bd389', '#6ec6ff', '#c792ea']);
    s.style.setProperty('--dx', rand(-80, 80) + 'px');
    s.style.animationDelay = rand(0, 0.15) + 's';
    c.appendChild(s);
    setTimeout(() => s.remove(), 1100);
  }
}
