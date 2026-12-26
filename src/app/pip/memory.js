import { $, $$, esc } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { save } from '../core/progress.js';
import { G, P } from '../core/state.js';
import { dateLang } from '../i18n/translate.js';

/* What Pip remembers, as a list that a child or a grown-up can change. What is worth keeping is decided in features/pip/memory.ts. */
const MEM_G = ['About me', 'Likes', 'Learning'];
const MEM_BAD = /\d{3,}|@|street|road|jalan|address|school|password|phone|lorong|taman|apartment|flat\b/i;

export const memGet = () => {
  if (!G) return { on: true, items: [] };
  G.mem = G.mem && typeof G.mem === 'object' ? G.mem : { on: true, items: [] };
  if (!Array.isArray(G.mem.items)) G.mem.items = [];
  return G.mem;
};

export function memPanelHTML() {
  const M = memGet(),
    gs = MEM_G.filter(g => M.items.some(x => x.g === g));
  return `<div class="mm-hd"><b>Pip remembers</b><span class="tn">${M.items.length}</span><button class="mm-sw" role="switch" aria-checked="${M.on}" aria-label="Let Pip remember things">${M.on ? 'On' : 'Off'}<i><u></u></i></button></div>
   <div class="mm-body${M.on ? '' : ' off'}">${
     gs.length
       ? gs
           .map(
             g =>
               `<div class="mm-g"><p>${g}</p><ul>${M.items
                 .filter(x => x.g === g)
                 .map(
                   x =>
                     `<li data-id="${x.id}"><span class="mm-t">${esc(x.t)}</span><span class="mm-d">${new Date(x.s).toLocaleDateString(dateLang(), { day: 'numeric', month: 'short' })}</span><span class="mm-a"><button data-ed aria-label="Edit: ${esc(x.t)}">${ic('pen', 13)}</button><button data-rm aria-label="Forget: ${esc(x.t)}">${ic('trash', 13)}</button></span></li>`,
                 )
                 .join('')}</ul></div>`,
           )
           .join('')
       : `<p class="mm-empty">Nothing yet. When ${esc(P ? P.name : 'your child')} tells Pip something like "my favourite colour is blue", Pip keeps it here so chats feel personal. Pip never keeps addresses, school names or phone numbers.</p>`
   }</div>
   <div class="mm-undo" aria-live="polite"></div>`;
}

export function memBind(box, after) {
  const M = memGet(),
    re = () => {
      box.innerHTML = memPanelHTML();
      memBind(box, after);
      after && after();
    };
  $('.mm-sw', box).onclick = () => {
    M.on = !M.on;
    save();
    re();
  };
  $$('[data-rm]', box).forEach(
    b =>
      (b.onclick = () => {
        const li = b.closest('li'),
          id = li.dataset.id,
          i = M.items.findIndex(x => x.id === id),
          it = M.items[i];
        M.items.splice(i, 1);
        save();
        re();
        const u = $('.mm-undo', box);
        u.innerHTML = `<span>Forgot "${esc(it.t)}"</span><button>Undo</button>`;
        const bt = $('button', u);
        bt.focus();
        bt.onclick = () => {
          M.items.splice(i, 0, it);
          save();
          re();
        };
        setTimeout(() => {
          if (u.isConnected) u.innerHTML = '';
        }, 5000);
      }),
  );
  $$('[data-ed]', box).forEach(
    b =>
      (b.onclick = () => {
        const li = b.closest('li'),
          it = M.items.find(x => x.id === li.dataset.id),
          sp = $('.mm-t', li);
        sp.innerHTML = `<input class="mm-in" value="${esc(it.t)}" aria-label="Edit memory" maxlength="60">`;
        const inp = $('input', sp);
        inp.focus();
        inp.select();
        const done = ok => {
          const v = inp.value.trim();
          if (ok && v && !MEM_BAD.test(v)) {
            it.t = v;
            it.s = Date.now();
            save();
          }
          re();
        };
        inp.onkeydown = e => {
          if (e.key === 'Enter') {
            e.preventDefault();
            done(true);
          }
          if (e.key === 'Escape') {
            e.preventDefault();
            done(false);
          }
        };
        inp.onblur = () => done(true);
      }),
  );
}
