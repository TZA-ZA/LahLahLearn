/* The child's breathing in breaths a minute, when the microphone helper is on and has heard it. */
let rate: number | null = null;
export const mic = (): number | null => rate;
export const setHeard = (r: number | null): void => {
  rate = r;
};
