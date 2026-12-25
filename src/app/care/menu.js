import { ic } from '../core/icons.js';

/* The sections of the Care Circle on phones and tablets: one button that says where you are, and under it a grid with
   all of them. Wide screens show the list on the left instead. */
export function careMenu(items, active, onPick) {
  const box = document.createElement('details'),
    now = items.find(x => x[0] === active) || items[0];
  box.className = 'care-menu';
  box.innerHTML = `<summary aria-label="Section: ${now[1]}. Show all sections">${ic(now[2], 20)}<span>${now[1]}</span>${ic('chev', 18)}</summary>
   <nav aria-label="Care Circle sections">${items
     .map(
       ([k, name, icon]) =>
         `<a href="#care" data-k="${k}" ${k === active ? 'aria-current="page"' : ''}>${ic(icon, 20)}<span>${name}</span>${k === 'chat' ? '<i class="pc-new tn" data-unread hidden></i>' : ''}</a>`,
     )
     .join('')}</nav>`;
  box.onclick = e => {
    const a = e.target.closest('a');
    if (!a) return;
    e.preventDefault();
    box.open = false;
    if (a.dataset.k !== active) onPick(a.dataset.k);
  };
  box.onkeydown = e => {
    if (e.key !== 'Escape' || !box.open) return;
    e.stopPropagation();
    box.open = false;
    box.querySelector('summary').focus();
  };
  box.addEventListener('focusout', e => {
    if (e.relatedTarget && !box.contains(e.relatedTarget)) box.open = false;
  });
  return box;
}
