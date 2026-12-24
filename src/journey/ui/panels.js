import { $ } from '../core/helpers.js';

/* ================= side panel (album, quests) ================= */
export function openPanel(html) {
  const p = $('#panel');
  p.innerHTML = html;
  p.hidden = false;
  const x = $('#panel .x');
  if (x) x.onclick = closePanel;
}

export function closePanel() {
  $('#panel').hidden = true;
}
