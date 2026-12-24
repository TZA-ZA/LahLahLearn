import { bump } from '../care/reports.js';
import { buddy, pip, sp } from '../core/buddy.js';
import { $, $$, clamp, esc, fmt, toast } from '../core/dom.js';
import { leftTxt, save, today } from '../core/progress.js';
import { R, teardowns } from '../core/routes.js';
import { mkSeg, segPill } from '../core/segments.js';
import { G, P, mode, session } from '../core/state.js';
import { award, lbRefresh, lbRows, setLbRefresh, starTxt, touchDay } from '../family/stars.js';
import { tr } from '../i18n/translate.js';
import { PIPCHAT } from '../pip/chat.js';
import { STUDY, studyRefresh } from '../pip/config.js';
import { studyView } from '../pip/study-view.js';
import { LB_PRIZE, lbRemember } from '../world/journey-bridge.js';

export let togTab = 'study';

let RK = 'month';

const sprint = null;

function pageTogether() {
  $('#page').innerHTML = `<div class="wrap stack" style="gap:20px;max-width:820px"><h2>${sp('Hall of Fame')}</h2><div id="tb"></div></div>`;
  fameView($('#tb'));
  teardowns.push(() => {
    setLbRefresh(null);
  });
}

function pageStudy() {
  $('#page').innerHTML =
    `<div class="wrap stack" style="gap:20px;max-width:820px"><h2>${sp('Study with Pip')}</h2><div id="tb"></div></div>`;
  studyView($('#tb'));
  teardowns.push(() => {
    clearInterval(sprint);
  });
  teardowns.push(() => {
    try {
      PIPCHAT.rec && PIPCHAT.rec.abort();
    } catch (e) {}
    PIPCHAT.listening = false;
  });
}

/* Study with Pip: one shared timer, so the top bar can show it on every page */
export const studyTotal = () => Math.max(2, (P && P.att) || 3) * 60;

export function studyStop() {
  clearInterval(STUDY.iv);
  STUDY.iv = 0;
  STUDY.run = false;
  STUDY.pause = false;
  STUDY.done = false;
  STUDY.left = 0;
  STUDY.total = 0;
  studyUI();
}

export function studyUI() {
  const b = $('#studyopen');
  if (!b) return;
  if (!session || !P) {
    b.style.display = 'none';
    return;
  }
  b.style.display = '';
  b.classList.toggle('running', STUDY.run);
  if (!$('#studylbl', b) || b.dataset.bud !== buddy()) {
    b.innerHTML = `<span id="studyi">${pip(26)}</span><span class="tn" id="studylbl"></span>`;
    b.dataset.bud = buddy();
  }
  $('#studylbl').textContent = STUDY.run ? (STUDY.pause ? '⏸ ' : '') + fmt(STUDY.left) : 'Pip';
  b.setAttribute('aria-label', STUDY.run ? 'Pip study timer, ' + fmt(STUDY.left) + '. Tap to open.' : 'Study with Pip');
  if (studyRefresh) studyRefresh();
}

export function studyBegin() {
  STUDY.total = studyTotal();
  STUDY.left = STUDY.total;
  STUDY.run = true;
  STUDY.pause = false;
  STUDY.done = false;
  clearInterval(STUDY.iv);
  STUDY.iv = setInterval(studyTick, 1000);
  studyUI();
}

function studyTick() {
  if (!STUDY.run || STUDY.pause) return;
  STUDY.left--;
  if (STUDY.left <= 0) {
    STUDY.left = 0;
    clearInterval(STUDY.iv);
    STUDY.iv = 0;
    STUDY.run = false;
    STUDY.done = true;
    try {
      award(15);
      G.mastery.att = clamp(G.mastery.att + 2, 5, 99);
      bump('att');
      today().sprints++;
      touchDay();
      save();
    } catch (e) {}
    toast(tr('Well done!') + ' ' + starTxt());
  }
  studyUI();
}

export function studyReset() {
  clearInterval(STUDY.iv);
  STUDY.iv = 0;
  STUDY.run = false;
  STUDY.pause = false;
  STUDY.done = false;
  STUDY.total = studyTotal();
  STUDY.left = STUDY.total;
  STUDY.coolUntil = Date.now() + 5000;
  studyUI();
}

function fameView(box) {
  const draw = () => {
    const rows = lbRows(RK),
      unit = RK === 'month' || RK === 'games' || RK === 'pts' ? '★' : 'days',
      me = rows.find(r => r.me),
      top = [rows[1], rows[0], rows[2]];
    const inTop = me && me.rank <= 3 && me.val > 0,
      medal = ['1', '2', '3'];
    lbRemember(me);
    box.innerHTML = `<div class="stack" style="gap:18px">
     ${mkSeg(
       'rseg',
       [
         ['month', 'Stars'],
         ['games', 'Games'],
       ],
       RK,
     )}
     ${!P.prefs.lb ? `<div class="card flat stack" style="gap:10px;align-items:flex-start"><b>Join the Hall of Fame?</b><p class="muted small">A grown-up says yes. Only name and stars show.</p><button class="btn pri" id="lbon">Join</button></div>` : ''}
     ${
       rows.length
         ? `<div class="podium">${top
             .map((r, i) => {
               const pos = [2, 1, 3][i];
               return r
                 ? `<div class="pod p${pos}"><span class="av" style="${pos === 1 ? 'background:var(--on-sun);color:var(--sun)' : ''}">${esc(r.name[0].toUpperCase())}</span><b style="max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(r.name)}</b><span class="big-n tn" style="font-size:1.8rem">${r.val}</span><span class="small" style="opacity:.75">${unit}</span><span class="badge" style="${pos === 1 ? 'background:var(--on-sun);color:var(--sun)' : ''}">${medal[pos - 1]}</span></div>`
                 : `<div class="pod p${pos}" style="opacity:.4"><span class="av" style="background:var(--surf2);color:var(--muted)">?</span><span class="muted small">Open</span></div>`;
             })
             .join('')}</div>
      <div class="stack" style="gap:8px">${rows
        .slice(3)
        .map(
          r =>
            `<div class="lrow ${r.me ? 'me' : ''}"><span class="rk">${r.rank}</span><span class="av" style="width:36px;height:36px;font-size:.95rem">${esc(r.name[0].toUpperCase())}</span><b style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(r.name)}</b><span class="tn" style="font-weight:700">${r.val}</span></div>`,
        )
        .join('')}</div>`
         : ''
     }
     ${P.prefs.lb && rows.length < 4 ? `<div class="card flat stack" style="gap:8px"><b>${rows.length <= 1 ? 'You are first!' : 'Room for more'}</b><p class="muted small">${mode === 'cloud' ? 'Friends who join show up here.' : 'Only you for now.'}</p></div>` : ''}
     <div class="card stack" style="gap:14px;background:linear-gradient(135deg,var(--mint),var(--surf) 75%)"><div class="row between"><h3>Monthly prize</h3><span class="chip sun">${leftTxt()}</span></div>
      <div class="prize">${LB_PRIZE.map(([n, pz, e], i) => `<div class="m ${me && me.rank === i + 1 && me.val > 0 ? 'you' : ''}"><span class="medal m${i + 1}" aria-hidden="true">${i + 1}</span><span class="e" aria-hidden="true">${e}</span><b>${n}</b><span class="muted small">${pz}</span></div>`).join('')}</div>
      <p class="muted small">Top 3 each month win prizes for the 3D Journey. They arrive in the game on the 1st, when stars and games restart.</p>${inTop ? `<div class="fb"><strong>You are in the top 3!</strong></div>` : ''}</div>
     <p class="muted small">${me ? `${esc(P.name)}: #${me.rank} · ${me.val} ${unit}` : ''}</p></div>`;
    const sg = $('#rseg');
    segPill(sg);
    $$('button', sg).forEach(
      b =>
        (b.onclick = () => {
          RK = b.dataset.k;
          draw();
        }),
    );
    const on = $('#lbon');
    if (on)
      on.onclick = () => {
        P.prefs.lb = true;
        save(true);
        draw();
      };
  };
  draw();
  setLbRefresh(draw);
}

export function setTogTab(value) {
  return (togTab = value);
}

export function init() {
  R.together = pageTogether;
  R.study = pageStudy;
}
