import { clamp } from './dom.js';

export const SKN = {
  read: 'Early reading',
  num: 'Number sense',
  pat: 'Patterns',
  feel: 'Feelings',
  know: 'World knowledge',
  life: 'Daily life',
  att: 'Attention',
  talk: 'Communication',
};

export const lvlOf = m => clamp(1 + Math.floor(m / 26), 1, 4);

export const LVNAME = ['Easy', 'Medium', 'Harder', 'Challenge'];

export let P = null;

export let G = null;

export let session = false;

export let mode = 'local';

export let DB = null;

export let UID = null;

export function set_P(value) {
  return (P = value);
}
export function set_G(value) {
  return (G = value);
}
export function setSession(value) {
  return (session = value);
}
export function setMode(value) {
  return (mode = value);
}
export function set_DB(value) {
  return (DB = value);
}
export function set_UID(value) {
  return (UID = value);
}
