/* What the microphone helper hears, for the other parts of the app: the breathing in breaths a minute, and whether somebody cries. */
let rate: number | null = null;
export const mic = (): number | null => rate;
export const setHeard = (r: number | null): void => {
  rate = r;
};
let cry = 0;
/** 0 to 1, and 0 when the microphone helper is off */
export const crying = (): number => cry;
export const setCrying = (v: number): void => {
  cry = v;
};
