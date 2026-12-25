/* Nobody may put our pages into a frame of their own site and trick a parent into tapping something there. Netlify says so
   with a header; GitHub Pages cannot send one, so the page itself looks. On our own addresses only: a preview may be framed. */
const OURS = /(^|\.)lahlahlearn\.com$|^tza-za\.github\.io$/;

export function framedByOthers(): boolean {
  if (window.top === window || !OURS.test(location.hostname)) return false;
  try {
    // the 3D Journey runs in a frame of the app itself
    return window.top!.location.origin !== location.origin;
  } catch {
    return true;
  }
}

if (framedByOthers()) {
  document.documentElement.replaceChildren();
  throw new Error('This page does not run inside other websites.');
}
