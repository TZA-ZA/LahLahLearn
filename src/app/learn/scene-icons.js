/* ---------- School look: drawn icons (no emoji) ---------- */
const SI = {
  seed: '<svg viewBox="0 0 48 48" aria-hidden="true"><ellipse cx="24" cy="31" rx="11" ry="9" fill="#c58a4a"/><ellipse cx="21" cy="28" rx="4" ry="2.5" fill="#e3b07a" opacity=".7"/><path d="M24 22c0-6 3-10 9-11-1 6-4 10-9 11z" fill="#5cbf7f"/><path d="M24 22v-5" stroke="#3f9a62" stroke-width="2.2" stroke-linecap="round"/></svg>',
  sprout:
    '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 42V22" stroke="#3f9a62" stroke-width="3" stroke-linecap="round"/><path d="M24 27c-1-8-7-12-15-12 0 8 6 13 15 12z" fill="#5cbf7f"/><path d="M24 22c1-8 7-12 15-12 0 8-6 13-15 12z" fill="#7fd39c"/><path d="M14 42h20" stroke="#a8743f" stroke-width="3" stroke-linecap="round"/></svg>',
  bloom:
    '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 44V26" stroke="#3f9a62" stroke-width="3" stroke-linecap="round"/><path d="M24 36c-6 0-10-3-11-8 6 0 10 3 11 8z" fill="#5cbf7f"/>' +
    [0, 72, 144, 216, 288].map(a => `<ellipse cx="24" cy="12" rx="5.5" ry="8" fill="#f59ab9" transform="rotate(${a} 24 19)"/>`).join('') +
    '<circle cx="24" cy="19" r="5" fill="#ffd25e"/></svg>',
  medal:
    '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M16 4h7l3 12h-7zM32 4h-7l-3 12h7z" fill="#e2675f"/><circle cx="24" cy="29" r="13" fill="#f2c14e"/><circle cx="24" cy="29" r="9.5" fill="#ffd978" stroke="#d9a32f" stroke-width="1.5"/><path d="M24 23l1.9 3.9 4.3.6-3.1 3 .7 4.3-3.8-2-3.8 2 .7-4.3-3.1-3 4.3-.6z" fill="#d9a32f"/></svg>',
  bell: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 6c-8 0-12 6-12 14v8l-4 6h32l-4-6v-8c0-8-4-14-12-14z" fill="#f2c14e"/><circle cx="24" cy="38" r="4" fill="#d9a32f"/><path d="M24 2v4" stroke="#d9a32f" stroke-width="3" stroke-linecap="round"/></svg>',
  drop: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 5C17 16 11 23 11 30a13 13 0 0 0 26 0c0-7-6-14-13-25z" fill="#5ab4ea"/><path d="M18 31a6 6 0 0 0 6 6" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/></svg>',
  apple:
    '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 15c-4-3-14-3-15 8-1 10 6 20 11 20 2 0 3-1 4-1s2 1 4 1c5 0 12-10 11-20-1-11-11-11-15-8z" fill="#ef5a5a"/><path d="M24 15c0-4 1-7 4-9" stroke="#8a5a2a" stroke-width="2.5" stroke-linecap="round" fill="none"/><path d="M26 11c3-3 7-3 9-1-3 2-6 3-9 1z" fill="#5cbf7f"/></svg>',
  earth:
    '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="19" fill="#5ab4ea"/><path d="M14 12c5 2 4 7 9 7 3 0 3 5 0 7-4 2-2 8-6 10-5-3-9-9-9-15 0-4 2-7 6-9zM30 8c4 2 8 6 9 11-4 0-5 3-8 3s-3-5-6-6c1-4 3-6 5-8zM31 30c3-1 6 0 7 2-2 4-5 7-9 8 0-4 0-8 2-10z" fill="#6cc58f"/></svg>',
  fish: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M6 24c6-9 16-12 26-6l8-6v24l-8-6C22 36 12 33 6 24z" fill="#ff9f43"/><circle cx="15" cy="22" r="2.4" fill="#1d2a23"/><path d="M22 16c3 5 3 11 0 16" stroke="#fff" stroke-width="2" fill="none" opacity=".7"/></svg>',
  tree: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="21" y="30" width="6" height="14" rx="2" fill="#a8743f"/><circle cx="24" cy="20" r="14" fill="#5cbf7f"/><circle cx="17" cy="16" r="5" fill="#7fd39c"/></svg>',
  hands:
    '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 40C14 33 6 27 6 18a9 9 0 0 1 18-3 9 9 0 0 1 18 3c0 9-8 15-18 22z" fill="#f59ab9"/><path d="M15 15c-3 0-5 2-5 5" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".7"/></svg>',
  pencil:
    '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M10 38l4-12L34 6l8 8-20 20z" fill="#ffd25e"/><path d="M34 6l8 8-4 4-8-8z" fill="#f59ab9"/><path d="M10 38l4-12 8 8z" fill="#f3d3a6"/><path d="M10 38l2-6 4 4z" fill="#1d2a23"/></svg>',
  school:
    '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 6l18 10v4H6v-4z" fill="#e2675f"/><rect x="9" y="20" width="30" height="22" fill="#ffe7b8"/><rect x="21" y="30" width="6" height="12" fill="#a8743f"/><rect x="13" y="24" width="6" height="5" rx="1" fill="#5ab4ea"/><rect x="29" y="24" width="6" height="5" rx="1" fill="#5ab4ea"/><circle cx="24" cy="15" r="2.5" fill="#ffd25e"/></svg>',
  recycle:
    '<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="#3f9a62" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M17 14l5-8 5 8M22 6l-8 14"/><path d="M38 28l-4 9h-9M34 37l-8-14"/><path d="M10 30h10l-4 8M20 30H8l6-10"/></svg>',
  bee: '<svg viewBox="0 0 48 48" aria-hidden="true"><ellipse cx="17" cy="16" rx="7" ry="9" fill="#cfeaff" opacity=".9"/><ellipse cx="31" cy="16" rx="7" ry="9" fill="#cfeaff" opacity=".9"/><ellipse cx="24" cy="29" rx="13" ry="10" fill="#ffd25e"/><path d="M20 20v18M28 20v18" stroke="#3a2a1a" stroke-width="3.5"/><circle cx="35" cy="27" r="1.8" fill="#1d2a23"/></svg>',
};

export const si = (k, s) => `<span class="si" style="--s:${s || 84}px">${SI[k] || ''}</span>`;

export const faceSVG = m => {
  const mouth =
      { happy: 'M15 30q9 8 18 0', sad: 'M15 34q9-8 18 0', angry: 'M16 33h16', scared: 'M19 33a5 4 0 1 0 10 0a5 4 0 1 0-10 0' }[m] ||
      'M15 30q9 8 18 0',
    brow =
      m === 'angry'
        ? '<path d="M13 15l8 3M35 15l-8 3" stroke="#1d2a23" stroke-width="2.5" stroke-linecap="round"/>'
        : m === 'sad' || m === 'scared'
          ? '<path d="M13 18l8-3M35 18l-8-3" stroke="#1d2a23" stroke-width="2.5" stroke-linecap="round"/>'
          : '';
  return `<svg viewBox="0 0 48 48" class="tface" aria-label="${m}"><circle cx="24" cy="24" r="21" fill="#ffd25e"/>${brow}<circle cx="17" cy="22" r="3" fill="#1d2a23"/><circle cx="31" cy="22" r="3" fill="#1d2a23"/><path d="${mouth}" stroke="#1d2a23" stroke-width="2.8" fill="${m === 'scared' ? '#1d2a23' : 'none'}" stroke-linecap="round"/></svg>`;
};

export const tw = (a, b) => `<div class="tv-w"><b>${a}</b>${b ? `<small>${b}</small>` : ''}</div>`;
