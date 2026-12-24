export const R = {};

export let cur = '';

export let teardowns = [];

export function set_cur(value) {
  return (cur = value);
}
export function setTeardowns(value) {
  return (teardowns = value);
}
