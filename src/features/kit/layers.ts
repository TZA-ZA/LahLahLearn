/* Whole-screen pages, windows and the calm corner can lie on top of each other. They are counted, so that the last one
   to go frees the page and not the first. */
let held = 0;

/** Keeps the page from scrolling until the function that comes back is called. */
export function holdPage(): () => void {
  let on = true;
  held++;
  document.documentElement.classList.add('fx-lock');
  return () => {
    if (!on) return;
    on = false;
    if (!--held) document.documentElement.classList.remove('fx-lock');
  };
}

let covers = 0;

/** What lies under a whole-screen page is out of reach for the keyboard and for screen readers. */
export function coverPage(): () => void {
  const under = (off: boolean) =>
    document.querySelectorAll<HTMLElement>('header.top, #main, #dock').forEach(x => {
      x.inert = off;
    });
  covers++;
  under(true);
  return () => {
    if (!--covers) under(false);
  };
}
