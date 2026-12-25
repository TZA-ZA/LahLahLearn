import { ic } from './icons.js';
import { tr } from '../i18n/translate.js';

/** After a tap the button counts down five seconds and can be tapped again to take it back. Only then `run` happens. */
export function withUndo(b, run) {
  const before = b.innerHTML;
  let n = 5,
    iv = 0;
  const draw = () => {
    b.innerHTML = `<span class="undo">${ic('x', 14)} ${tr('Undo')}</span><span class="undo-n" aria-hidden="true">${n}</span>`;
  };
  b.onclick = () => {
    if (iv) {
      clearInterval(iv);
      iv = 0;
      b.innerHTML = before;
      return;
    }
    n = 5;
    draw();
    iv = setInterval(() => {
      if (!b.isConnected) clearInterval(iv);
      else if (--n > 0) draw();
      else {
        clearInterval(iv);
        run();
      }
    }, 1000);
  };
}
