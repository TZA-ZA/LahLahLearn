import { pip } from '../core/buddy.js';
import { $, $$, esc, fmt } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { teardowns } from '../core/routes.js';
import { starTxt } from '../family/stars.js';
import { srSupported } from './ask.js';
import { PIPCHAT, tpBar, tpBubbles, tpSend, trackTyping } from './chat.js';
import { STUDY, pipTalk, setStudyRefresh, studyRefresh } from './config.js';
import { aiModel } from './credits.js';
import { mountPipMascot } from './mascot-3d.js';
import { tpModelBind, tpModelIn } from './model-settings.js';
import { PIP_TASKS } from './prompt.js';
import { voiceRec } from './voice-input.js';
import { studyBegin, studyReset, studyTotal, studyUI } from '../together/leaderboard.js';
import { pipSay } from '../voice/moods.js';

const PIP_POKES = ['Hee hee!', 'That tickles!', 'Hello there!', 'Yes?', 'Ready when you are.'];

/* ---- Study with Pip: one page, no tabs - the focus timer and the chat with Pip share one card, so there's nothing to switch between ---- */
export function studyView(box) {
  PIPCHAT.msgs.length ||
    PIPCHAT.msgs.push({
      r: 'pip',
      t: "Hi! I'm Pip. Type to me, press the microphone, or start the timer and I'll sit with you while you work.",
    });
  const C = 2 * Math.PI * 36;
  box.innerHTML = `<div class="card tpcard stack" style="gap:16px">
   <div class="tp-stage">
    <span class="pip-talk ${pipTalk ? 'on' : ''}" id="tpbud"><div class="pip3d" id="tp3d">${pip(120)}</div></span>
    <div class="tp-timer">
     <div class="ring" style="width:84px;height:84px"><svg width="84" height="84"><circle cx="42" cy="42" r="36" fill="none" stroke="var(--surf)" stroke-width="8"/><circle id="sr" cx="42" cy="42" r="36" fill="none" stroke="var(--brand2)" stroke-width="8" stroke-linecap="round" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="0"/></svg><b id="st" class="tn" style="font-size:1rem"></b></div>
     <div class="tp-timerbtns"><button class="btn pri sm" id="sgo">${ic('clock', 16)} Start focus timer</button><button class="btn ghost sm" id="spz" hidden>I need a stretch</button><button class="btn ghost sm" id="srst">Reset</button></div>
    </div>
   </div>
   <p id="sdone" class="muted small" style="text-align:center;min-height:1.2em" aria-live="polite"></p>
   <div class="tp-bar"><span class="tp-mw"><button class="tp-model" id="tpModel" aria-haspopup="true" aria-expanded="false" aria-controls="tpMp" title="${esc(aiModel().d)}">${tpModelIn()}</button><div class="tp-mp" id="tpMp" role="radiogroup" aria-label="Pip's thinking helper" hidden></div></span><span class="tp-cr tn" id="tpCr"></span><button class="tp-memb" id="tpMem" aria-expanded="false" aria-controls="tpMm">${ic('bookmark', 15)}<span>Pip remembers</span><b class="tn" id="tpMemN"></b></button></div>
   <div class="tp-split"><div class="tpchat-wrap"><div class="tpchat" id="tpchat">${tpBubbles(PIPCHAT.msgs)}</div></div><aside class="mm tp-mm" id="tpMm" hidden aria-label="What Pip remembers"></aside></div>
   <div class="tp-tasks" role="group" aria-label="Things Pip can do">${Object.entries(PIP_TASKS)
     .map(
       ([k, t]) =>
         `<button class="tp-task${PIPCHAT.task === k ? ' on' : ''}" data-task="${k}" aria-pressed="${PIPCHAT.task === k}">${ic(t[1], 15)}<span>${t[0]}</span></button>`,
     )
     .join('')}</div>
   <div class="tp-vr" id="tpVr" hidden></div>
   <div class="row" style="gap:8px;flex-wrap:nowrap"><input id="tpin" class="in" placeholder="Talk to Pip..." aria-label="Message to Pip" autocomplete="off">
    <button class="btn ${srSupported() ? 'sun' : 'ghost'} micbtn" id="tpmic" ${srSupported() ? '' : 'disabled'} aria-label="Speak to Pip" title="${srSupported() ? 'Hold to talk' : 'Voice not supported here'}">${ic('mic', 22)}</button>
    <button class="btn pri" id="tpgo" aria-label="Send">${ic('arrow', 20)}</button></div>
  </div>`;
  const off = trackTyping($('#tpin', box));
  teardowns.push(off);
  const tiv = setInterval(() => {
    const el = $('#tpbud', box);
    if (el) el.classList.toggle('on', !!pipTalk);
  }, 150);
  teardowns.push(() => clearInterval(tiv));
  teardowns.push(mountPipMascot($('#tp3d', box), { onPoke: () => pipSay(PIP_POKES[Math.floor(Math.random() * PIP_POKES.length)]) }));
  const send = () => {
    const v = $('#tpin', box).value;
    $('#tpin', box).value = '';
    tpSend(box, PIPCHAT.task || 'teach', v);
  };
  box.addEventListener('click', e => {
    const c = e.target.closest('[data-choice]');
    if (c && !c.disabled) tpSend(box, PIPCHAT.task || 'teach', c.dataset.choice);
  });
  $$('[data-task]', box).forEach(
    b =>
      (b.onclick = () => {
        const k = b.dataset.task,
          on = PIPCHAT.task !== k;
        PIPCHAT.task = on ? k : null;
        if (k === 'story') PIPCHAT.story = null;
        $$('[data-task]', box).forEach(x => {
          const o = x.dataset.task === PIPCHAT.task;
          x.classList.toggle('on', o);
          x.setAttribute('aria-pressed', o);
        });
        if (on) tpSend(box, k, PIP_TASKS[k][2]);
      }),
  );
  $('#tpgo', box).onclick = send;
  $('#tpin', box).onkeydown = e => {
    if (e.key === 'Enter') send();
  };
  const vr = voiceRec($('#tpVr', box), { onSend: t => tpSend(box, PIPCHAT.task || 'teach', t) });
  const micSync = () => {
    const on = vr.mode() === 'rec',
      mb = $('#tpmic', box);
    if (!mb) return;
    mb.classList.toggle('on', on);
    mb.innerHTML = on ? '<span class="tp-stop" aria-hidden="true"></span>' : ic('mic', 22);
    mb.setAttribute('aria-label', on ? 'Stop recording' : 'Speak to Pip');
  };
  $('#tpmic', box).onclick = async () => {
    await vr.toggle();
    micSync();
    const iv = setInterval(() => {
      if (vr.mode() !== 'rec') {
        clearInterval(iv);
        micSync();
      }
    }, 300);
  };
  teardowns.push(() => vr.stop());
  tpModelBind(box);
  $('#tpMem', box).onclick = () => {
    const mm = $('#tpMm', box),
      o = mm.hidden;
    mm.hidden = !o;
    $('#tpMem', box).setAttribute('aria-expanded', o);
    box.querySelector('.tp-split').classList.toggle('open', o);
    tpBar(box);
  };
  $('.tpchat', box).addEventListener('click', e => {
    if (e.target.closest('[data-memc]')) {
      const mm = $('#tpMm', box);
      if (mm.hidden) $('#tpMem', box).click();
    }
  });
  tpBar(box);
  const paint = () => {
    if (!$('#st', box)) return;
    const total = STUDY.total || studyTotal(),
      left = STUDY.run || STUDY.done ? STUDY.left : total;
    $('#st', box).textContent = fmt(left);
    $('#sr', box).setAttribute('stroke-dashoffset', (C * (1 - left / total)).toFixed(1));
    $('#sgo', box).hidden = STUDY.run;
    $('#sgo', box).innerHTML = STUDY.done ? 'Start another' : `${ic('clock', 16)} Start focus timer`;
    $('#spz', box).hidden = !STUDY.run;
    $('#spz', box).textContent = STUDY.pause ? 'I am ready again' : 'I need a stretch';
    $('#sdone', box).innerHTML = STUDY.done ? '<b>Well done!</b> ' + starTxt() : '';
    const wait = Math.ceil((STUDY.coolUntil - Date.now()) / 1000),
      rb = $('#srst', box);
    rb.disabled = wait > 0;
    rb.textContent = wait > 0 ? 'Reset (' + wait + ')' : 'Reset';
  };
  setStudyRefresh(paint);
  paint();
  const cd = setInterval(() => {
    if (STUDY.coolUntil > Date.now() || ($('#srst', box) && $('#srst', box).disabled)) paint();
  }, 250);
  teardowns.push(() => {
    clearInterval(cd);
    setStudyRefresh(null);
  });
  $('#sgo', box).onclick = () => {
    if (!STUDY.run) studyBegin();
  };
  $('#spz', box).onclick = () => {
    STUDY.pause = !STUDY.pause;
    studyUI();
  };
  $('#srst', box).onclick = () => {
    if (Date.now() < STUDY.coolUntil) return;
    studyReset();
  };
}
