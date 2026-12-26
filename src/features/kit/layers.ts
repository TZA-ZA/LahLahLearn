/* Whole-screen pages, windows and the calm corner can lie on top of each other. They are counted, so that the last one
   to go frees the page and not the first. */
const worn = new Map<string, number>();

/** Gives the page a class until the function that comes back is called. Several can ask for the same one. */
export function wear(name: string): () => void {
  const html = document.documentElement.classList;
  let on = true;
  worn.set(name, (worn.get(name) ?? 0) + 1);
  html.add(name);
  return () => {
    if (!on) return;
    on = false;
    const left = worn.get(name)! - 1;
    worn.set(name, left);
    if (!left) html.remove(name);
  };
}
/** Keeps the page from scrolling until the function that comes back is called. */
export const holdPage = (): (() => void) => wear('fx-lock');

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
