import { $ } from './dom.js';
import { withPage } from './overlay.js';
import { trQueue } from '../i18n/translate.js';

let MODAL_KEY = null;

let MODAL_BACK = null;

export function closeModal() {
  $('#overlay').innerHTML = '';
  if (MODAL_KEY) document.removeEventListener('keydown', MODAL_KEY, true);
  MODAL_KEY = null;
  try {
    MODAL_BACK && MODAL_BACK.focus();
  } catch (e) {}
}

export function modal(html) {
  MODAL_BACK = document.activeElement;
  $('#overlay').innerHTML =
    `<div class="modal" role="dialog" aria-modal="true"><div class="card stack" style="gap:14px;position:relative">${html}<button class="btn sm ghost md-x" aria-label="Close" style="position:absolute;top:10px;right:10px;z-index:5">✕</button></div></div>`;
  $('#overlay .md-x').onclick = closeModal;
  $('#overlay .modal').addEventListener('click', e => {
    if (e.target.classList.contains('modal')) closeModal();
  });
  MODAL_KEY = e => {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeModal();
    }
  };
  document.addEventListener('keydown', MODAL_KEY, true);
  withPage(closeModal);
  setTimeout(() => {
    const f = $('#overlay .card button.pri, #overlay .card button:not(.md-x)');
    f && f.focus();
  }, 40);
  try {
    trQueue();
  } catch (e) {}
}
