import { TF } from '../account/onboarding.js';
import { openCalm } from '../../features/calm/bridge';
import { helpFor } from '../../features/help/lines';
import { calmOpen } from '../calm/state.js';
import { tr } from '../i18n/translate.js';
import { curArg } from '../pip/config.js';
import { $ } from './dom.js';
import { ic } from './icons.js';
import { save, today } from './progress.js';
import { FULL, kidMode } from './router.js';
import { cur } from './routes.js';
import { G, session } from './state.js';

/* The "?" at the top of a child's page, and a calm heart in the games for children who are often overwhelmed. */
export function guideSync() {
  $('#guidebtn')?.remove();
  $('#calmfab')?.remove();
  if (!session || !G || FULL.includes(cur) || calmOpen) return;
  // the lessons, books and cards have their own heart, and the 3D World has it in its menu
  if (TF().big && kidMode() && document.documentElement.classList.contains('game') && curArg !== 'island') {
    const c = document.createElement('button');
    c.id = 'calmfab';
    c.className = 'calmfab';
    c.setAttribute('aria-label', tr('I need a calm break'));
    c.innerHTML = ic('heart', 24);
    c.onclick = () => {
      G.breaks++;
      today().breaks++;
      save();
      openCalm();
    };
    document.body.appendChild(c);
  }
  const k = helpFor(cur, curArg);
  if (!k) return;
  const b = document.createElement('button');
  b.id = 'guidebtn';
  b.className = 'ibtn guidebtn';
  b.setAttribute('aria-label', tr('Help from Pip'));
  b.setAttribute('aria-haspopup', 'dialog');
  b.setAttribute('data-notr', '');
  b.textContent = '?';
  b.onclick = () => {
    void import('../../features/help/HelpCard').then(m => {
      if (helpFor(cur, curArg) === k) m.showHelp(k);
    });
  };
  $('.rtools').prepend(b);
}
