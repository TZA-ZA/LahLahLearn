import { ESS_X, PLAN_BASIC, planNow } from '../billing/prices.js';
import { openCalm } from '../calm/session.js';
import { BUDDIES, buddy, buddySVG, sp } from '../core/buddy.js';
import { $, $$, dstr, esc, toast, todayStr } from '../core/dom.js';
import { greetWord } from '../core/greeting.js';
import { ic } from '../core/icons.js';
import { effStreak, minsToday, save, today } from '../core/progress.js';
import { go } from '../core/router.js';
import { R } from '../core/routes.js';
import { G, P, TOP, session } from '../core/state.js';
import { STREAK_SEC, award, plantCount, starTxt, starsToday } from '../family/stars.js';
import { tr } from '../i18n/translate.js';
import { KLCAT } from '../learn/ask.js';
import { curLv, curName, curNext } from '../learn/course-state.js';
import { BACK_SVG, LH_GO, lvBind, lvSimple, lvSwitch, set_LH_GO } from '../learn/learn-page.js';
import { si } from '../learn/scene-icons.js';
import { dashPic, hpGoTo, islGoto, kTiles, streakArt, topM } from '../learn/topic-icons.js';
import { sfxStar } from '../sound/effects.js';
import { setTogTab, togTab } from '../together/leaderboard.js';
import { say } from '../voice/say.js';

/* A feature the family's Essentials plan does not include: a friendly picture, and a way for a grown-up to add it */
function pageLocked(arg) {
  const x = ESS_X.concat(PLAN_BASIC).find(y => y[0] === arg) || ESS_X[0];
  $('#page').innerHTML =
    `<div class="wrap lkd"><div class="lk-c"><span class="lk-ic" aria-hidden="true">${ic(x[2], 64)}<i>${ic('lock', 26)}</i></span><h2>${esc(x[1])}</h2><p class="muted">${esc(x[3])} ${planNow() === 'free' ? 'It is not part of the Free plan. A grown-up can choose a plan to unlock it.' : 'It is not switched on in your plan yet. A grown-up can add it on the Plans page.'}</p>
   <div class="row" style="justify-content:center;gap:12px"><button class="lpx-back" data-go="dashboard" aria-label="Back home">${BACK_SVG}</button><button class="btn pri lg" data-go="pricing">${ic('plus', 18)} ${planNow() === 'free' ? 'See plans' : 'Add ' + esc(x[1])}</button></div></div></div>`;
}

function pageDashboard() {
  R.dashboard0();
  if (!session || !P) return;
  const pg = $('#page'),
    w = pg.firstElementChild;
  /* the Pictures / Words switch sits at the top of the home page */
  if (w && !$('.lv-sw', pg)) {
    w.insertAdjacentHTML('afterbegin', `<div class="hm-sw">${lvSwitch()}</div>`);
  }
  const h = document.createElement('section');
  h.id = 'learnHost';
  h.className = 'learn-host';
  h.setAttribute('aria-label', 'My lessons');
  (w || pg).appendChild(h);
  R.learn('');
  lvBind();
  if (LH_GO || KLCAT) {
    set_LH_GO(false);
    setTimeout(() => h.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  }
}

function pageDashboard0() {
  const greet = greetWord();
  const td = today(),
    goalMin = Math.max(5, +P.att || 0),
    mt = minsToday(),
    td0 = G.mins[todayStr()] || 0;
  const wk = [...Array(7)].map((_, i) => {
    const d = new Date(Date.now() - (6 - i) * 864e5);
    return { on: G.days.includes(dstr(d)), today: i === 6, l: d.toLocaleDateString('en-GB', { weekday: 'narrow' }) };
  });
  const weak = TOP.slice().sort((a, b) => topM(a.id) - topM(b.id))[0];
  const bn = BUDDIES.find(b => b[0] === buddy())[1],
    goalOk = mt >= goalMin,
    SAYS = {
      num: 'Shall we count something?',
      read: 'Want to find a new word?',
      pat: 'Can you spot the pattern?',
      feel: 'Let’s talk about feelings!',
    };
  const HI = goalOk ? 'You did it! Want to play more?' : SAYS[weak.id],
    stk = effStreak(G),
    into = starsToday(),
    plants = plantCount();
  const _mon = new Date();
  _mon.setDate(_mon.getDate() - ((_mon.getDay() + 6) % 7));
  const monK = dstr(_mon);
  const cwk = [...Array(7)].map((_, i) => {
      const d = new Date(_mon);
      d.setDate(_mon.getDate() + i);
      return {
        on: (G.mins[dstr(d)] || 0) >= STREAK_SEC,
        l: d.toLocaleDateString('en-GB', { weekday: 'narrow' }),
        today: dstr(d) === todayStr(),
      };
    }),
    cn = cwk.filter(d => d.on).length,
    cOpen = cn >= 5 && G.chest !== monK,
    cDone = G.chest === monK;
  if (typeof lvSimple === 'function' && lvSimple()) return dashPic({ HI, stk, cwk, cOpen, cDone, monK, goalMin, mt, goalOk });
  const sched = [
    ['First', 'book', 'Learn', 'learn', td.lessons > 0],
    ['Then', 'game', 'Play', 'play', td.games > 0],
    ['Then', 'heart', 'Calm break', 'calm', td.breaks > 0 || (G.calm > 0 && false)],
  ];
  $('#page').innerHTML = `<div class="wrap stack" style="gap:22px">
   <section class="dsky" aria-label="Welcome"><i class="dsky-orb" aria-hidden="true"></i><div class="dsky-sky" aria-hidden="true"><i class="c1"></i><i class="c2"></i><i class="c3"></i></div><i class="dsky-hill h1" aria-hidden="true"></i><i class="dsky-hill h2" aria-hidden="true"></i><i class="kp-sp s1" aria-hidden="true"></i><i class="kp-sp s2" aria-hidden="true"></i><i class="kp-sp s3" aria-hidden="true"></i>
    <div class="dsky-in"><div class="dsky-txt"><span class="chip" style="align-self:flex-start">${si(curLv().e, 20)} ${curName()} level</span><h2>${sp(goalOk ? 'Great job, ' + P.name + '!' : 'Hi ' + P.name + '!')}<br>${sp(goalOk ? 'You reached your goal!' : 'Ready to play?', 2)}</h2><p class="muted">${esc(bn)} picked something fun for you.</p>
     <div class="row"><button class="kp-go" data-go="${hpGoTo()}"><span class="pl" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z" fill="currentColor"/></svg></span><span>Today’s lesson<small>${(() => {
       try {
         const nx = curNext();
         return nx ? esc(tr(nx.n)) : tr('Class test');
       } catch (e) {
         return '';
       }
     })()}</small></span></button><button class="btn lg" data-go="explore-island">${ic('walk', 20)} Go play</button></div>
     <div class="kp-goal" role="img" aria-label="Today's goal ${Math.min(100, Math.round((mt / goalMin) * 100))} percent"><span>${goalOk ? 'Goal reached!' : 'Today’s goal · ' + mt + ' of ' + goalMin + ' min'}</span><span class="meter"><i data-w="${Math.min(100, Math.round((mt / goalMin) * 100))}"></i></span></div></div>
    <div class="dsky-buddy"><div class="bub"><button class="kp-spk" id="kpSay" aria-label="Hear ${esc(bn)}">${ic('vol', 18)}</button><span>${esc(HI)}</span></div><button class="bd" id="kpBuddy" aria-label="Say hi to ${esc(bn)}">${buddySVG(buddy(), 230, goalOk ? 'cheer' : 'hello')}</button></div></div></section>
   <section class="stk card" aria-label="Activity streak: ${stk} day${stk === 1 ? '' : 's'} in a row">
    <div class="stk-art" aria-hidden="true">${streakArt(stk)}</div>
    <div class="stk-main"><h3>${stk > 0 ? stk + '-day streak!' : 'Start a streak today'}</h3><p class="muted">${G.last === todayStr() ? 'You learned 5 minutes today. See you tomorrow!' : stk > 0 ? 'Learn for 5 minutes today to keep it going. ' + Math.min(5, Math.floor(td0 / 60)) + ' of 5 done.' : 'Learn for 5 minutes today to light your first flame.'}</p>
     <ol class="stk-wk">${cwk.map(d => `<li class="${d.on ? 'on' : ''}${d.today ? ' now' : ''}"><i>${d.on ? '<svg viewBox="0 0 20 20" width="14" height="14"><path d="M5 10.5l3.2 3L15 6.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>' : ''}</i><span>${d.l}</span></li>`).join('')}</ol>
     <p class="stk-note">Missed a day? That is okay. Rest days are part of learning.</p></div>
    <div class="stk-side"><div class="stk-best"><b>${Math.max(G.best || 0, stk)}</b><span>best streak</span></div>
     ${cDone ? '<div class="stk-chest done">Chest opened this week</div>' : cOpen ? '<button class="btn sun" id="chestBtn">Open your chest</button>' : `<div class="stk-chest"><span>${cn} of 5 days</span><span class="meter"><i style="width:${Math.round((cn / 5) * 100)}%"></i></span><small>to open this week’s chest</small></div>`}</div>
   </section>
   <div class="stack" style="gap:12px"><div class="sec" style="padding-block:0"><h3>Let’s play</h3></div>
    ${kTiles()}</div>
  </div>`;
  $$('[data-lm]').forEach(b => (b.onclick = () => islGoto(b.dataset.lm)));
  $$('.kt,.kc').forEach(b => b.addEventListener('click', () => sfxStar(1 + Math.floor(Math.random() * 4))));
  const ks = $('#kpSay');
  if (ks)
    ks.onclick = e => {
      e.stopPropagation();
      say(HI);
    };
  const kb = $('#kpBuddy');
  if (kb)
    kb.onclick = () => {
      kb.classList.remove('hop');
      void kb.offsetWidth;
      kb.classList.add('hop');
      sfxStar(1 + Math.floor(Math.random() * 5));
    };
  const cb = $('#chestBtn');
  if (cb)
    cb.onclick = () => {
      G.chest = monK;
      award(20);
      save();
      sfxStar(5, true);
      toast(tr('Chest opened!') + ' ' + starTxt());
      R.dashboard();
    };
  const sc = $('#stepCalm');
  if (sc)
    sc.onclick = () => {
      today().breaks++;
      save();
      openCalm();
    };
  const pc = $('#prizeCard');
  if (pc)
    pc.onclick = () => {
      setTogTab('fame');
      go('together');
    };
}

export function init() {
  R.locked = pageLocked;
  R.dashboard = pageDashboard;
  R.dashboard0 = pageDashboard0;
}
