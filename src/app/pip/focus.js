/* Working with Pip for a few minutes: one timer for the whole app, so the top bar can show it on every page */
import { bump } from '../care/reports.js';
import { buddy, pip } from '../core/buddy.js';
import { $, clamp, fmt, toast } from '../core/dom.js';
import { save, today } from '../core/progress.js';
import { G, P, session } from '../core/state.js';
import { award, starTxt, touchDay } from '../family/stars.js';
import { tr } from '../i18n/translate.js';
import { STUDY, studyRefresh } from './config.js';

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
