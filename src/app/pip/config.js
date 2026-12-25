import { CFG, CLOUD } from '../cloud/client.js';

export let fromIsl = false;

export let curArg = '';

export const STUDY = { total: 0, left: 0, run: false, pause: false, done: false, coolUntil: 0, iv: 0 };

export let studyRefresh = null;

/* ================= My Talking Pip: AI brain, voice, fatigue ================= */
export let pipTalk = 0;

export function aiReady() {
  return !!(CLOUD.on && CLOUD.user && CFG.pipAI !== false);
}

export function setFromIsl(value) {
  return (fromIsl = value);
}
export function setCurArg(value) {
  return (curArg = value);
}
export function setStudyRefresh(value) {
  return (studyRefresh = value);
}
export function setPipTalk(value) {
  return (pipTalk = value);
}
