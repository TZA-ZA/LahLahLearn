/* The old settings panels draw themselves again after a change, and ask twice before something is lost. */
export let CONFIRM = '';
export function set_CONFIRM(value) {
  return (CONFIRM = value);
}

let again = () => {};
/** the open panel says how it is drawn */
export const drawWith = f => (again = f);
export const settingsRedraw = () => again();
