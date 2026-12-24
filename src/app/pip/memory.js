import { $, $$, esc, pick } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { save } from '../core/progress.js';
import { G, P } from '../core/state.js';

/* ---- memory: small facts the child shares, kept with their progress, editable in the chat and in Care Circle ---- */
const MEM_G = ['About me', 'Likes', 'Learning'];

export const memGet = () => {
  if (!G) return { on: true, items: [] };
  G.mem = G.mem && typeof G.mem === 'object' ? G.mem : { on: true, items: [] };
  if (!Array.isArray(G.mem.items)) G.mem.items = [];
  return G.mem;
};

const MEM_BAD = /\d{3,}|@|street|road|jalan|address|school|password|phone|lorong|taman|apartment|flat\b/i;

function memExtract(t) {
  const s = String(t || '')
    .trim()
    .replace(/\s+/g, ' ');
  if (!s || MEM_BAD.test(s)) return null;
  const cap = x =>
    x
      .replace(/[.!?,]+$/, '')
      .trim()
      .slice(0, 40);
  const R = [
    [
      /\b(?:call me|my name is|i am called|i'm called)\s+([a-z][a-z'-]{1,15})\b/i,
      m => ({ k: 'name', g: 'About me', t: 'Likes to be called ' + m[1][0].toUpperCase() + m[1].slice(1).toLowerCase() }),
    ],
    [/\bi(?:'m| am)\s+(\d|three|four|five|six|seven|eight)\s*(?:years? old)?\b/i, null],
    [
      /\bmy fav(?:ou?rite)?\s+(colou?r|food|animal|toy|game|book|song|sport|fruit|shape|number)\s+is\s+([^.!?]{2,30})/i,
      m => ({
        k: 'fav-' + m[1].toLowerCase().replace('our', 'or'),
        g: 'Likes',
        t: 'Favourite ' + m[1].toLowerCase().replace('colour', 'colour') + ': ' + cap(m[2]),
      }),
    ],
    [
      /\bi (?:have|got) an? (dog|cat|fish|rabbit|bird|hamster|turtle|puppy|kitten)(?:\s+(?:called|named)\s+([a-z]{2,15}))?/i,
      m => ({
        k: 'pet-' + m[1].toLowerCase(),
        g: 'About me',
        t: 'Has a ' + m[1].toLowerCase() + (m[2] ? ' called ' + m[2][0].toUpperCase() + m[2].slice(1) : ''),
      }),
    ],
    [
      /\bi (?:have|got) an? (?:little |big |baby )?(brother|sister)(?:\s+(?:called|named)\s+([a-z]{2,15}))?/i,
      m => ({
        k: 'sib-' + m[1].toLowerCase() + (m[2] || ''),
        g: 'About me',
        t: 'Has a ' + m[1].toLowerCase() + (m[2] ? ' called ' + m[2][0].toUpperCase() + m[2].slice(1) : ''),
      }),
    ],
    [
      /\bi (?:want|would like) to learn(?: about)?\s+([^.!?]{2,30})/i,
      m => ({ k: 'learn-' + cap(m[1]).toLowerCase(), g: 'Learning', t: 'Wants to learn about ' + cap(m[1]) }),
    ],
    [
      /\bi (?:find|think)\s+([^.!?]{2,24})\s+(?:is |are )?(?:hard|tricky|difficult)/i,
      m => ({ k: 'hard-' + cap(m[1]).toLowerCase(), g: 'Learning', t: 'Finds ' + cap(m[1]) + ' tricky' }),
    ],
    [
      /\bmy (?:best )?friend(?:'s name)? is\s+([a-z][a-z'-]{1,15})\b/i,
      m => ({
        k: 'friend-' + m[1].toLowerCase(),
        g: 'About me',
        t: 'Has a friend called ' + m[1][0].toUpperCase() + m[1].slice(1).toLowerCase(),
      }),
    ],
    [
      /\bmy (dog|cat|fish|rabbit|bird|hamster|turtle|puppy|kitten)(?:'s name)? is (?:called |named )?([a-z]{2,15})\b/i,
      m => ({
        k: 'pet-' + m[1].toLowerCase(),
        g: 'About me',
        t: 'Has a ' + m[1].toLowerCase() + ' called ' + m[2][0].toUpperCase() + m[2].slice(1).toLowerCase(),
      }),
    ],
    [
      /\bi(?:'m| am) (?:really )?good at\s+([^.!?]{2,30})/i,
      m => ({ k: 'good-' + cap(m[1]).toLowerCase(), g: 'Learning', t: 'Is good at ' + cap(m[1]) }),
    ],
    [
      /\bi(?:'m| am) (?:scared|afraid) of\s+([^.!?]{2,30})/i,
      m => ({ k: 'fear-' + cap(m[1]).toLowerCase(), g: 'About me', t: 'Feels scared of ' + cap(m[1]) }),
    ],
    [
      /\bwhen i grow up i (?:want to be|wanna be|will be) ([^.!?]{2,30})/i,
      m => ({ k: 'dream', g: 'About me', t: 'Wants to be ' + cap(m[1]) + ' when grown up' }),
    ],
    [
      /\bi (?:don't|do not|dont) like\s+([^.!?]{2,30})/i,
      m => ({ k: 'no-' + cap(m[1]).toLowerCase(), g: 'Likes', t: 'Does not like ' + cap(m[1]) }),
    ],
    [
      /\bi (?:really )?(?:like|love|enjoy)\s+([^.!?]{2,30})/i,
      m => ({ k: 'like-' + cap(m[1]).toLowerCase(), g: 'Likes', t: 'Loves ' + cap(m[1]) }),
    ],
  ];
  for (const [re, f] of R) {
    const m = s.match(re);
    if (m && f) return f(m);
  }
  return null;
}

export function memRemember(text) {
  const M = memGet();
  if (!M.on) return null;
  const f = memExtract(text);
  if (!f) return null;
  const old = M.items.find(x => x.k === f.k);
  if (old && old.t === f.t) return null;
  const it = { id: Date.now().toString(36), k: f.k, g: f.g, t: f.t, s: Date.now() };
  if (old) {
    M.items = M.items.map(x => (x === old ? it : x));
  } else {
    M.items.push(it);
    if (M.items.length > 24) M.items.shift();
  }
  save();
  return { it, replaced: old ? old.t : null };
}

/* answering "what is my favourite colour?" or "do you remember my cat?" straight from memory, for free */
export function memRecallAll() {
  const M = memGet();
  if (!M.on) return 'My remembering is switched off right now. A grown-up can switch it on.';
  const it = M.items.slice(-4).map(x =>
    x.t
      .replace(/^Likes to be called /, 'You like to be called ')
      .replace(/^Loves /, 'You love ')
      .replace(/^Has a /, 'You have a ')
      .replace(/^Favourite /, 'Your favourite ')
      .replace(/^Wants to learn about /, 'You want to learn about ')
      .replace(/^Finds (.+) tricky$/, 'You find $1 tricky')
      .replace(/^Does not like /, "You don't like ")
      .replace(/^Feels scared of /, 'You feel scared of ')
      .replace(/^Wants to be (.+) when grown up$/, 'You want to be $1 when you grow up')
      .replace(/^Is good at /, 'You are good at '),
  );
  return it.length
    ? 'I remember! ' + it.join('. ') + '. Tell me something new about you!'
    : "You haven't told me about you yet. What do you love to do?";
}

export function memAnswer(text) {
  const s = String(text || '').toLowerCase(),
    M = memGet();
  const ask = /\b(what('?s| is| are)|who('?s| is)|do you (know|remember)|remember|how old)\b/.test(s) && /\bmy\b|\bme\b|\bi\b/.test(s);
  if (!ask) return null;
  if (!M.on) return 'My remembering is switched off right now. A grown-up can switch it on.';
  const find = re =>
    M.items
      .slice()
      .reverse()
      .find(x => re.test(x.k) || re.test(x.t.toLowerCase()));
  let m = s.match(/\bfav(?:ou?rite)?\s+(colou?r|food|animal|toy|game|book|song|sport|fruit|shape|number)/);
  if (m) {
    const it = find(new RegExp('fav-' + m[1].replace('our', 'or').replace('colour', 'color')));
    return it
      ? `Your ${it.t.replace(/^Favourite /, 'favourite ').replace(/^favourite (\w+): /, 'favourite $1 is ')}! ${pick(['I remembered!', 'I kept that in my memory.', 'I did not forget!'])}`
      : `You haven't told me your favourite ${m[1]} yet. What is it?`;
  }
  m = s.match(/\b(dog|cat|fish|rabbit|bird|hamster|turtle|puppy|kitten|pet|brother|sister)\b/);
  if (m && /name|called|remember/.test(s)) {
    const it = find(new RegExp(m[1] === 'pet' ? 'pet-' : '(pet|sib)-' + m[1]));
    return it ? `${it.t.replace(/^Has a /, 'You have a ')}. I remember!` : `You haven't told me about your ${m[1]} yet. Tell me!`;
  }
  if (/\bmy name\b|\bwhat.*call me\b/.test(s)) {
    const it = find(/^name$/);
    return it ? it.t.replace(/^Likes to be called /, 'You like to be called ') + '!' : P && P.name ? `Your name is ${P.name}!` : null;
  }
  if (/\bhow old am i\b/.test(s) && P && P.ageN) return `You are ${P.ageN} years old!`;
  if (/\bwhat do i (like|love)\b|\bremember (me|about me)\b|\bwhat do you (know|remember)\b/.test(s)) return memRecallAll();
  return null;
}

export const memForPrompt = () => {
  const M = memGet();
  return M.on ? M.items.slice(-12).map(x => x.t) : [];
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
                     `<li data-id="${x.id}"><span class="mm-t">${esc(x.t)}</span><span class="mm-d">${new Date(x.s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span><span class="mm-a"><button data-ed aria-label="Edit: ${esc(x.t)}">${ic('pen', 13)}</button><button data-rm aria-label="Forget: ${esc(x.t)}">${ic('trash', 13)}</button></span></li>`,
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
