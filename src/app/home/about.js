import { BUD_IMG, sp } from '../core/buddy.js';
import { $, $$, esc } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { R, teardowns } from '../core/routes.js';
import { session } from '../core/state.js';
import { calmMotion } from '../core/theme.js';
import { LOGO_SRC } from './landing.js';
import { countUp, mtFox } from './mascots.js';
import { spiral3D, spiralCards } from './spiral.js';
import { abKindArt, abPromiseArt } from './story-art.js';
import { tr } from '../i18n/translate.js';
import { sfxPop } from '../sound/effects.js';

export const mtImg = (p, cls = '') => `<img src="${BUD_IMG[mtFox()][p]}" alt="" draggable="false" ${cls}>`;

const FAQ = [
  [
    'Which children is LahLahLearn for?',
    'Children who learn best with short lessons, calm screens and a flexible pace. That includes children who learn differently, and children who are deaf or hard of hearing.',
  ],
  [
    'Does my child take a test?',
    'No. A grown-up answers a few questions at set-up, and the Lantern Quest is a three-minute story game. Your child never sees a score.',
  ],
  [
    'Why levels instead of grades?',
    'Grades compare children with their classmates. Levels describe what a child can do today, so there is nothing to fall behind on.',
  ],
  [
    'Is it safe for my child to play with others?',
    'Children never chat. The Hall of Fame is switched off until a grown-up turns it on, and it shows only a nickname and stars.',
  ],
  [
    'Does it replace therapy or school?',
    'No. It adds practice between sessions, and the Care Circle shows teachers and therapists what happened so they can plan the next one.',
  ],
];

/* scroll-driven About sections (vanilla port of sticky stack, flip stack and split-flip cards) */
function abFx(root) {
  if (!root) return () => {};
  const kts = $$('.kx', root);
  kts.forEach(el => {
    if (el.dataset.kt) return;
    el.dataset.kt = '1';
    const t = el.textContent;
    el.setAttribute('aria-label', t);
    el.innerHTML = t
      .split(' ')
      .map((w, i) => `<span class="kx-m" aria-hidden="true"><span class="kx-w" style="--i:${i}">${esc(w)}</span></span>`)
      .join(' ');
  });
  const io = new IntersectionObserver(
    es =>
      es.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('kon');
          io.unobserve(e.target);
        }
      }),
    { threshold: 0.35 },
  );
  kts.forEach(el => io.observe(el));
  if (calmMotion()) {
    root.classList.add('ab-static');
    return () => io.disconnect();
  }
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const rng = (p, a, b, x, y) => x + (y - x) * cl((p - a) / (b - a || 1));
  const mp = (p, xs, ys) => {
    if (p <= xs[0]) return ys[0];
    for (let i = 1; i < xs.length; i++) if (p <= xs[i]) return rng(p, xs[i - 1], xs[i], ys[i - 1], ys[i]);
    return ys[ys.length - 1];
  };
  const prog = el => {
    const r = el.getBoundingClientRect(),
      t = r.height - innerHeight;
    return t <= 0 ? 0 : cl(-r.top / t);
  };
  const fx = [];
  $$('.ab-flip', root).forEach(sec => {
    const cards = $$('.ab-fa', sec),
      n = cards.length,
      seg = 1 / Math.max(n - 1, 1);
    sec.style.height = n * 65 + 45 + 'vh';
    const prt = cards.map(c => [$('.ab-fb', c), $('.ab-fp img', c), $('.ab-fnum', c)]),
      rail = $$('.ab-fr i', sec);
    fx.push(() => {
      const p = prog(sec);
      cards.forEach((c, i) => {
        const e = i < n - 1 ? cl((p - i * seg) / seg) : 0,
          off = Math.min(24, 72 / Math.max(n - 1, 1)) * i;
        c.style.transform = `translateY(calc(${-118 * e}% + ${off * e}px)) rotateX(${22 * e}deg)`;
        const inner = c.firstElementChild;
        if (i > 0) {
          const en = cl((p - (i - 1) * seg) / (seg * 0.7)),
            rs = 1 - Math.min(i * 0.012, 0.035),
            ro = Math.min(i * 12, 34);
          inner.style.transform = `translateY(${ro * (1 - en)}px) scale(${rs + (1 - rs) * en})`;
          const pr = prt[i];
          pr[0].style.transform = `translateY(${(1 - en) * 38}px)`;
          pr[0].style.opacity = 0.15 + 0.85 * en;
          pr[1].style.transform = `translateY(${(1 - en) * 30}px) rotate(${(1 - en) * -7}deg) scale(${0.88 + 0.12 * en})`;
          pr[2].style.transform = `scale(${0.6 + 0.4 * en}) rotate(${(1 - en) * -14}deg)`;
        }
      });
      const act = Math.min(n - 1, Math.floor(p / seg + 0.5));
      rail.forEach((r, j) => r.classList.toggle('on', j <= act));
    });
  });
  $$('.ab-sk', root).forEach(sec => {
    const items = $$('.ab-skf', sec),
      n = items.length,
      tilt = [-1.25, 0.85, -0.65, 1.35];
    fx.push(() => {
      const p = prog(sec);
      items.forEach((f, i) => {
        const st = n > 1 ? i / (n + 1) : 0,
          rs = Math.max(0.56, 1 - (n - i - 1) * 0.095),
          s = rng(p, st, 1, 1, rs);
        f.style.transform = `scale(${s}) rotate(${tilt[i % 4]}deg)`;
      });
    });
  });
  $$('.ab-split', root).forEach(sec => {
    const pan = $$('.ab-spp', sec),
      row = $('.ab-sp', sec),
      sh = $('.ab-sph', sec),
      en = $('.ab-spe', sec);
    fx.push(() => {
      const p = prog(sec),
        big = innerWidth > 640;
      const lx = mp(p, [0, 0.4, 0.8], [0, -48, -24]),
        sc = rng(p, 0, 0.4, 1, 0.9),
        ry = rng(p, 0.4, 0.8, 0, 180),
        rz = rng(p, 0.4, 0.8, 0, 6),
        cy = rng(p, 0.8, 1, 0, -200);
      row.style.transform = `translateY(${cy}px) scale(${sc})`;
      pan.forEach((c, i) => {
        const x = i === 0 ? lx : i === 2 ? -lx : 0,
          z = i === 0 ? rz : i === 2 ? -rz : 0;
        c.style.transform = `translateX(${x}px) rotateY(${ry}deg) rotateZ(${z}deg)`;
        const k = cl(p / 0.2),
          q = 16 * k,
          Lc = i === 0 ? 16 : q,
          Rc = i === 2 ? 16 : q;
        c.style.setProperty('--br', `${Lc}px ${Rc}px ${Rc}px ${Lc}px`);
      });
      sh.style.opacity = rng(p, 0, 0.1, 1, 0);
      sh.style.transform = `translateY(${rng(p, 0, 0.1, 0, 20)}px)`;
      en.style.opacity = rng(p, 0.8, 1, 0, 1);
      en.style.transform = `translateY(${rng(p, 0.8, 1, 40, 0)}px)`;
    });
  });
  let raf = 0;
  const upd = () => {
      raf = 0;
      fx.forEach(f => f());
    },
    on = () => {
      if (!raf) raf = requestAnimationFrame(upd);
    };
  addEventListener('scroll', on, { passive: true });
  addEventListener('resize', on);
  upd();
  setTimeout(upd, 300);
  return () => {
    io.disconnect();
    removeEventListener('scroll', on);
    removeEventListener('resize', on);
    cancelAnimationFrame(raf);
  };
}

/* the people behind LahLahLearn: [photo, name, role, Instagram handle, LinkedIn id] */
const TEAM = [
  [
    'nay',
    'Nay Myo Thiha',
    'Researcher',
    'o.nax.o',
    '',
    'As an assistant teacher, Nay has seen up close how young children really learn. That experience guides the research behind every lesson, and every idea is checked with real families first.',
    'BSc IT (Networking & Security)',
    ['Assistant teacher'],
  ],
  [
    'htoo',
    'Htoo Thi Kyi',
    'Content & Media Lead',
    'dumplingboyboy._',
    'htoo-thi-kyi-2867692a2',
    'Four years of video editing and a year as an IGCSE tutor mean Htoo knows how to explain things simply and make them look friendly, which is exactly what our stories, pictures and videos need.',
    'Software Engineering',
    ['4 yrs video editing', 'IGCSE tutor, 1 yr'],
  ],
  [
    'thant',
    'Thant Zaw Aung',
    'Leader · Web Developer',
    'tzaa_za',
    'thant-zaw-aung-5aa5192ab',
    'Six years of coding and real experience teaching children with special needs help Thant lead the team and build an app that is both well made and truly gentle for the children who use it.',
    'BSc IT (Networking & Security)',
    ['6 yrs coding', 'Taught special-needs kids'],
  ],
  [
    'fatima',
    'Fatima Abdullah',
    'Secretary · Treasurer',
    '5ati3a',
    'fatima-abdullah-24135667abc',
    'Three years of coding and experience with people with special needs help Fatima keep the team organised while making sure every plan stays focused on what children need.',
    'BSc Computer Science',
    ['3 yrs coding', 'Interacted w/ special needs'],
  ],
  [
    'chelsea',
    'Chelsea Choo Minshe',
    'Marketing Lead',
    '3helsea',
    'chelsea-choo-981099366',
    'Three years of coding and experience teaching young learners give Chelsea a sharp eye for what works for children, so problems are caught early and families hear about us clearly.',
    'BSc Computer Science',
    ['3 yrs coding', 'Taught young learners'],
  ],
];

/* team cards: tilt toward the pointer, tap a photo to hear hello */
function teamFx(root) {
  if (!root) return () => {};
  $$('.tm-c', root).forEach(c => {
    const card = $('.tm-in', c),
      back = $('.tm-b', c);
    const set = on => {
      c.classList.add('turning');
      clearTimeout(c._tt);
      c._tt = setTimeout(() => c.classList.remove('turning'), calmMotion() ? 0 : 750);
      c.classList.toggle('flip', on);
      card.setAttribute('aria-pressed', on);
      back.setAttribute('aria-hidden', !on);
      $$('a', $('.tm-f', c)).forEach(a => (a.tabIndex = on ? -1 : 0));
    };
    card.addEventListener('click', e => {
      if (e.target.closest('a')) return;
      set(!c.classList.contains('flip'));
      try {
        sfxPop && sfxPop();
      } catch (_) {}
    });
    card.addEventListener('keydown', e => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target === card) {
        e.preventDefault();
        card.click();
      }
    });
  });
  return () => {};
}

const TM_IC = {
  ig: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  li: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 011-1h4a1 1 0 011 1v2M3 13h18"/></svg>',
};

const tmLinks = (m, back) =>
  `<span class="tm-l">${m[3] ? `<a href="https://www.instagram.com/${m[3]}/" target="_blank" rel="noopener" ${back ? 'tabindex="-1" ' : ''}aria-label="${esc(m[1])} on Instagram" data-notr>${TM_IC.ig}Instagram</a>` : ''}${m[4] ? `<a href="https://www.linkedin.com/in/${m[4]}/" target="_blank" rel="noopener" ${back ? 'tabindex="-1" ' : ''}aria-label="${esc(m[1])} on LinkedIn" data-notr>${TM_IC.li}LinkedIn</a>` : ''}</span>`;

const teamCards = () =>
  TEAM.map(
    (
      m,
      i,
    ) => `<li class="tm-c rv" style="--d:${i}"><div class="tm-in" role="button" tabindex="0" aria-pressed="false" aria-label="${esc(m[1] + ', ' + m[2] + '. Tap to read more')}">
  <div class="tm-f"><span class="tm-ph"><img src="assets/team/${m[0]}.webp" alt="${esc(m[1])}" width="300" height="300" loading="lazy" decoding="async"><span class="tm-hi" aria-hidden="true">Hi! <span class="tm-wv">👋</span></span></span><b class="tm-n" data-notr>${esc(m[1])}</b><span class="tm-role" data-notr>${m[2].split(' · ').map(esc).join('<br>')}</span>${tmLinks(m)}<span class="tm-turn">Tap to read more</span></div>
  <div class="tm-b" aria-hidden="true"><b class="tm-n" data-notr>${esc(m[1])}</b><span class="tm-deg" data-notr>${esc(m[6])}</span><span class="tm-why">Why ${esc(m[1].split(' ')[0])} fits</span><p>${esc(m[5])}</p><span class="tm-turn">Tap to turn back</span></div></div></li>`,
  ).join('');

function pageTeam() {
  const cta = session ? 'dashboard' : 'auth-register',
    ctaT = session ? 'Open my page' : 'Start free';
  $('#page').innerHTML = `<div class="ab tm-pg">
   <section class="ab-sec ab-team" id="team" aria-labelledby="teamT"><div class="ab-hd rv"><span class="ab-ey">Our team</span><h1 class="kx tm-h1" id="teamT" data-notr>${tr('The people behind LahLahLearn')}</h1><p class="tm-intro">We’re a student team building LahLahLearn to give children a calmer, more encouraging space to learn at their own pace.</p></div><ul class="tm-g">${teamCards()}</ul></section>
   <section class="ab-cta rv"><h2 class="kx" data-notr>${tr('Every child can do this.')}</h2><button class="btn sun lg" data-go="${cta}">${ctaT} ${ic('arrow', 18)}</button></section></div>`;
  teardowns.push(teamFx($('#team')));
}

/* What we plan next. Plain strings only: scripts/build-pages.cjs reads this list for the static About page. */
const FUTURE = [
  [
    'world',
    'World Kids Challenge',
    'Friendly contests with kids around the world.',
    '#f2b72e',
    '<svg viewBox="0 0 240 180" aria-hidden="true"><circle class="fu-spin" cx="120" cy="96" r="58" fill="#7cc6ef"/><path class="fu-spin" d="M84 64c14 4 18 16 10 24s-4 20 8 22M150 54c-8 10-2 20 10 22M140 132c-6-10 2-20 14-18" fill="none" stroke="#5fae5a" stroke-width="14" stroke-linecap="round"/><g class="fu-bob"><path d="M104 18h32v14a16 16 0 01-32 0z" fill="#f2b72e"/><rect x="114" y="44" width="12" height="10" fill="#d99a1e"/><rect x="106" y="54" width="28" height="7" rx="3" fill="#d99a1e"/></g><g class="fu-orb"><rect x="24" y="96" width="4" height="34" fill="#8a5a3a"/><path d="M28 96h24l-6 8 6 8H28z" fill="#e8483f"/></g><g class="fu-orb b"><rect x="206" y="80" width="4" height="34" fill="#8a5a3a"/><path d="M210 80h24l-6 8 6 8h-24z" fill="#3f86d8"/></g><circle class="fu-tw" cx="40" cy="40" r="5" fill="#f2b72e"/><circle class="fu-tw b" cx="196" cy="30" r="4" fill="#f2b72e"/></svg>',
  ],
  [
    'friends',
    'Learn together with friends',
    'Learn with friends and dress up your buddy.',
    '#e86aa6',
    '<svg viewBox="0 0 240 180" aria-hidden="true"><rect x="10" y="140" width="220" height="30" rx="15" fill="#9fd58b"/><g class="fu-bob"><ellipse cx="78" cy="110" rx="34" ry="36" fill="#6cc68a"/><circle cx="66" cy="102" r="6" fill="#222"/><circle cx="90" cy="102" r="6" fill="#222"/><path d="M68 118q10 8 20 0" stroke="#222" stroke-width="4" fill="none" stroke-linecap="round"/><path class="fu-hat" d="M52 78l26-40 26 40z" fill="#e8483f"/><circle class="fu-hat" cx="78" cy="38" r="7" fill="#ffd34d"/></g><g class="fu-bob b"><ellipse cx="164" cy="110" rx="34" ry="36" fill="#f6a35c"/><circle cx="152" cy="102" r="6" fill="#222"/><circle cx="176" cy="102" r="6" fill="#222"/><path d="M154 118q10 8 20 0" stroke="#222" stroke-width="4" fill="none" stroke-linecap="round"/><path class="fu-cape" d="M134 120q30 50 60 0v40h-60z" fill="#8a5fd0" opacity=".9"/><path d="M140 74h48v-10l-8-12-8 10-8-14-8 14-8-10-8 12z" fill="#ffd34d"/></g><path class="fu-tw" d="M121 60l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" fill="#e86aa6"/></svg>',
  ],
  [
    'reels',
    'Learning reels',
    'Short, calm learning videos to scroll.',
    '#e0483e',
    '<svg viewBox="0 0 240 180" aria-hidden="true"><rect x="78" y="10" width="84" height="160" rx="16" fill="#2b2b3a"/><rect x="86" y="24" width="68" height="132" rx="8" fill="#fff"/><g clip-path="url(#fuc)"><defs><clipPath id="fuc"><rect x="86" y="24" width="68" height="132" rx="8"/></clipPath></defs><g class="fu-scroll"><rect x="90" y="28" width="60" height="58" rx="8" fill="#7cc6ef"/><path d="M112 46l18 11-18 11z" fill="#fff"/><rect x="90" y="92" width="60" height="58" rx="8" fill="#ffcf5c"/><path d="M112 110l18 11-18 11z" fill="#fff"/><rect x="90" y="156" width="60" height="58" rx="8" fill="#a6dc8c"/><path d="M112 174l18 11-18 11z" fill="#fff"/></g></g><g class="fu-bob"><circle cx="190" cy="60" r="18" fill="#e0483e"/><path d="M185 52l12 8-12 8z" fill="#fff"/></g><path class="fu-tw" d="M44 70q-10-14 4-20q10 10-4 20z M50 92q-12-6-2-16q12 4 2 16z" fill="#e86aa6"/><path class="fu-bob b" d="M40 120l6 12 12 2-9 9 2 12-11-6-11 6 2-12-9-9 12-2z" fill="#f2b72e"/></svg>',
  ],
  [
    'schools',
    'Partner schools',
    'Tools for staff, teachers and parents.',
    '#3f86d8',
    '<svg viewBox="0 0 240 180" aria-hidden="true"><path d="M60 70l60-40 60 40z" fill="#e8483f"/><rect x="66" y="70" width="108" height="80" fill="#ffe7b3"/><rect x="108" y="110" width="24" height="40" rx="4" fill="#8a5a3a"/><rect x="78" y="84" width="20" height="18" rx="3" fill="#7cc6ef"/><rect x="142" y="84" width="20" height="18" rx="3" fill="#7cc6ef"/><circle cx="120" cy="56" r="8" fill="#fff"/><path class="fu-flag" d="M120 12v18M120 12h16l-4 5 4 5h-16" stroke="#8a5a3a" stroke-width="2" fill="#3f86d8"/><rect x="0" y="150" width="240" height="30" fill="#9fd58b"/><g class="fu-bob"><circle cx="30" cy="118" r="10" fill="#f6c39a"/><rect x="20" y="128" width="20" height="24" rx="8" fill="#3f86d8"/></g><g class="fu-bob b"><circle cx="210" cy="114" r="11" fill="#c98b5f"/><rect x="199" y="125" width="22" height="27" rx="8" fill="#5fae5a"/></g><g class="fu-bob"><circle cx="196" cy="134" r="7" fill="#f6c39a"/><rect x="189" y="141" width="14" height="13" rx="5" fill="#f2b72e"/></g></svg>',
  ],
  [
    'offline',
    'Learn offline',
    'Lessons that work without internet.',
    '#5fae5a',
    '<svg viewBox="0 0 240 180" aria-hidden="true"><g class="fu-bob"><path d="M62 74a26 26 0 0150-6 20 20 0 0134 14h0a18 18 0 01-2 36H66a22 22 0 01-4-44z" fill="#cfe9f7"/><path d="M60 40l120 100" stroke="#e0483e" stroke-width="10" stroke-linecap="round"/></g><rect x="88" y="104" width="64" height="70" rx="10" fill="#2b2b3a"/><rect x="94" y="112" width="52" height="52" rx="6" fill="#fff"/><g class="fu-drop"><path d="M120 120v24M110 136l10 10 10-10" stroke="#5fae5a" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g><circle class="fu-tw" cx="190" cy="40" r="5" fill="#f2b72e"/><circle class="fu-tw b" cx="40" cy="130" r="4" fill="#f2b72e"/></svg>',
  ],
  [
    'therapist',
    'Chat with a therapist',
    'Talk to a therapist from the Care Circle.',
    '#8a5fd0',
    '<svg viewBox="0 0 240 180" aria-hidden="true"><rect x="20" y="20" width="130" height="96" rx="14" fill="#2b2b3a"/><rect x="28" y="28" width="114" height="80" rx="8" fill="#e8dcff"/><circle cx="85" cy="60" r="16" fill="#c98b5f"/><path d="M60 104a25 25 0 0150 0z" fill="#8a5fd0"/><rect x="100" y="80" width="34" height="22" rx="6" fill="#fff"/><circle cx="117" cy="91" r="6" fill="#6cc68a"/><g class="fu-bob"><path d="M150 96h68a10 10 0 0110 10v28a10 10 0 01-10 10h-40l-16 14v-14h-12a10 10 0 01-10-10v-28a10 10 0 0110-10z" fill="#fff" stroke="#8a5fd0" stroke-width="3"/><circle class="fu-tw" cx="172" cy="120" r="5" fill="#8a5fd0"/><circle class="fu-tw b" cx="188" cy="120" r="5" fill="#8a5fd0"/><circle class="fu-tw" cx="204" cy="120" r="5" fill="#8a5fd0"/></g><path class="fu-hb" d="M60 140c-10-10-24 4-10 16l10 9 10-9c14-12 0-26-10-16z" fill="#e86aa6"/></svg>',
  ],
  [
    'apps',
    'Phone and tablet apps',
    'On the App Store and Google Play.',
    '#2f9e5b',
    '<svg viewBox="0 0 240 180" aria-hidden="true"><g class="fu-bob"><rect x="40" y="20" width="72" height="140" rx="14" fill="#2b2b3a"/><rect x="47" y="32" width="58" height="114" rx="6" fill="#bfe6f7"/><rect x="54" y="42" width="20" height="20" rx="6" fill="#6cc68a"/><rect x="78" y="42" width="20" height="20" rx="6" fill="#f2b72e"/><rect x="54" y="68" width="20" height="20" rx="6" fill="#e86aa6"/><rect x="78" y="68" width="20" height="20" rx="6" fill="#3f86d8"/></g><g class="fu-bob b"><rect x="128" y="44" width="92" height="120" rx="12" fill="#2b2b3a"/><rect x="135" y="52" width="78" height="104" rx="6" fill="#ffe7b3"/><path class="fu-drop" d="M174 74v34M162 96l12 12 12-12" stroke="#2f9e5b" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="152" y="124" width="44" height="12" rx="6" fill="#2f9e5b"/></g><path class="fu-tw" d="M120 18l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" fill="#f2b72e"/></svg>',
  ],
];

function fuDeck() {
  const cs = [...document.querySelectorAll('.fu-c')];
  if (!cs.length || fuDeck.on) return;
  fuDeck.on = true;
  const io = new IntersectionObserver(
    es =>
      es.forEach(e => {
        if (e.isIntersecting) {
          e.target.style.setProperty('--d', +e.target.style.getPropertyValue('--i') % 2 ? 1 : -1);
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      }),
    { threshold: 0.15 },
  );
  cs.forEach(c => io.observe(c));
  const upd = () => {
    const list = [...document.querySelectorAll('.fu-c')];
    if (!list.length) {
      removeEventListener('scroll', upd);
      fuDeck.on = false;
      return;
    }
    list.forEach((c, i) => {
      const nx = list[i + 1];
      if (!nx) {
        c.style.setProperty('--fs', 1);
        return;
      }
      const a = c.getBoundingClientRect(),
        b = nx.getBoundingClientRect();
      const p = Math.max(0, Math.min(1, 1 - (b.top - a.top) / Math.max(1, a.height)));
      c.style.setProperty('--fs', (1 - p * 0.08).toFixed(3));
      c.style.setProperty('--fb', (1 - p * 0.12).toFixed(3));
      c.style.setProperty('--fr', (p * (i % 2 ? 0.6 : -0.6)).toFixed(2) + 'deg');
    });
  };
  addEventListener('scroll', upd, { passive: true });
  upd();
}

function futureHTML() {
  setTimeout(fuDeck, 60);
  return `<section class="ab-sec fu" aria-labelledby="fuH"><div class="ab-hd rv"><span class="ab-ey">Coming next</span><h2 class="kx" id="fuH" data-notr>${tr('Our future plans')}</h2><p class="fu-sub">Scroll to see what is next.</p></div>
   <ol class="fu-l">${FUTURE.map((x, i) => `<li class="fu-c" style="--fc:${x[3]};--i:${i}"><figure class="fu-art">${x[4]}</figure><div class="fu-t"><span class="fu-n">${String(i + 1).padStart(2, '0')}</span><h3>${esc(x[1])}</h3><p>${esc(x[2])}</p><span class="fu-tag">${ic('spark', 13)} Planned</span></div></li>`).join('')}</ol></section>`;
}

function pageHome() {
  const cta = session ? 'dashboard' : 'auth-register',
    ctaT = session ? 'Open my page' : 'Register';
  const kinds = [
    ['Predictable', 'Clear and predictable', 'Same layout every time.', 'check', '--brand'],
    ['Paced', 'Short and quick', 'Small steps, visible timer.', 'flame', '--coral'],
    ['Readable', 'Easy to read', 'Big text, wide spacing.', 'book', '--sky'],
    ['Visual', 'See everything', 'Hand signs and captions.', 'hand', '--sun'],
  ];
  const steps = [
    ['A short set-up', 'A grown-up answers about 12 gentle questions. Fonts, sounds, motion and lesson length adjust to match.'],
    ['Learn in calm bursts', 'Three to five minutes, three choices at most, and only kind feedback.'],
    ['Share progress', 'The Care Circle turns daily activity into goals that parents, teachers and therapists all see.'],
  ];
  const facts = [
    ['3–8', 'Ages we design for'],
    ['3–5', 'Minutes per lesson'],
    ['3', 'Choices on screen, at most'],
    ['0', 'Failure screens or red crosses'],
  ];
  const pr = [
    ['Calm', 'Soft colours, quiet sound.'],
    ['Clear', 'One idea on each screen.'],
    ['Kind', 'Praise for effort. No red crosses.'],
  ];
  const flip = [
    ['01', 'Set-up', tr('A short set-up'), 'About 12 gentle questions.', 'hello', '#1f5c3f', '#eafaf1'],
    ['02', 'Learn', tr('Learn in calm bursts'), 'Three to five minutes. Kind feedback only.', 'read', '#17697a', '#e8fbff'],
    ['03', 'Together', tr('Share progress'), 'Everyone sees the same goals.', 'cheer', '#a4521f', '#fff4e8'],
  ];
  const logo = LOGO_SRC
    ? `<img class="ab-logo" src="${LOGO_SRC}" alt="LahLahLearn: three friendly characters" width="520" height="247">`
    : '';
  $('#page').innerHTML = `<div class="ab">
   <section class="ab-hero"><div class="ab-hc"><span class="ab-chip">For parents, teachers and therapists</span><h1>${sp('Made for the way')} <em>${sp('your child learns.')}</em></h1><p>Calm lessons that adapt to your child.</p>
     <div class="row"><button class="btn sun lg" data-go="${cta}">${ctaT} ${ic('arrow', 18)}</button><button class="btn ghost lg" data-go="pricing">See plans</button></div></div>
     <div class="ab-hv">${logo}<span class="ab-fl a">${ic('star', 16)} Stars, never scores</span></div></section>
   <section class="ab-facts rv" aria-label="At a glance">${facts
     .map(
       f =>
         `<div><b>${f[0]
           .split(/\s*–\s*/)
           .map(n => `<span data-count="${n}">${n}</span>`)
           .join('<i class="ab-dash" aria-hidden="true">–</i>')}</b><span>${f[1]}</span></div>`,
     )
     .join('')}</section>
   <section class="ab-sec ab-sech"><div class="ab-hd"><span class="ab-ey">A look inside</span><h2 class="kx" data-notr>${tr('Little moments, every day')}</h2></div></section>
   <section class="ab-spiral" id="abspiral" role="region" aria-label="Pictures from inside LahLahLearn"><ul class="sr-only">${spiralCards()
     .map(c => `<li>${esc(c[1])}: ${esc(c[2])}</li>`)
     .join('')}</ul><p class="ab-sph2">Scroll or drag to turn</p></section>
   <section class="ab-sec ab-sech"><div class="ab-hd"><span class="ab-ey">How it works</span><h2 class="kx" data-notr>${tr('Three simple steps')}</h2></div></section>
   <section class="ab-flip" data-n="3"><div class="ab-fs"><div class="ab-fc">${flip.map((c, i) => `<article class="ab-fa" style="z-index:${3 - i}"><div class="ab-fi" style="background:${c[5]};color:${c[6]}"><div class="ab-ft"><span class="ab-fnum">${c[0]}</span><div class="ab-fb"><small>${c[1]}</small><h3>${c[2]}</h3><p>${c[3]}</p></div></div><div class="ab-fp"><img src="${BUD_IMG[mtFox()][c[4]]}" alt="" draggable="false"></div></div></article>`).join('')}</div><div class="ab-fr" aria-hidden="true">${flip.map(c => `<i><b></b></i>`).join('')}</div></div></section>
   <section class="ab-sec ab-sech"><div class="ab-hd"><span class="ab-ey">What you will notice</span><h2 class="kx" data-notr>${tr('Small details that feel kind')}</h2></div></section>
   <section class="ab-sk">${kinds.map((x, i) => `<div class="ab-ski"><figure class="ab-skf" style="--ac:var(${x[4]});--i:${i}"><div class="ab-skt ab-skart">${abKindArt(i)}</div><figcaption><small>${x[0]}</small><h3>${x[1]}</h3><p>${x[2]}</p></figcaption></figure></div>`).join('')}</section>
   <section class="ab-sec ab-sech"><div class="ab-hd"><span class="ab-ey">Our promise</span><h2 class="kx" data-notr>${tr('Calm. Clear. Kind.')}</h2></div></section>
   <section class="ab-split"><div class="ab-sps"><p class="ab-sph">Scroll down</p><div class="ab-sp">${pr.map((x, i) => `<div class="ab-spp"><div class="ab-spf" style="${LOGO_SRC ? `--lg:url(${LOGO_SRC});` : ''}--o:${-100 * i}%"><i></i></div><div class="ab-spb" style="background:${['#2f7a55', '#f0c24b', '#3d8fd0'][i]};color:${['#fff', '#2d2300', '#fff'][i]}"><span>${ic(['heart', 'shape', 'star'][i], 30)}</span><div class="ab-spa">${abPromiseArt(i)}</div><h3>${x[0]}</h3><p>${x[1]}</p></div></div>`).join('')}</div><p class="ab-spe">Calm, clear and kind.</p></div></section>
   <section class="ab-care"><div class="ab-cct"><span class="ab-ey">For grown-ups</span><h2 class="kx" data-notr>${tr('One calm view')}</h2><p>Progress at a glance.</p><button class="btn pri lg" data-go="${cta}">${ctaT} ${ic('arrow', 18)}</button></div>
    <div class="ab-mock rv" aria-hidden="true"><div class="ab-mh"><i></i><i></i><i></i><span>Care Circle</span></div>
     <div class="ab-ms"><div style="--ac:var(--brand)"><b>42</b><span>${ic('star', 14)}</span></div><div style="--ac:var(--sun)"><b>5/7</b><span>${ic('heart', 14)}</span></div><div style="--ac:var(--sky)"><b>3</b><span>${ic('check', 14)}</span></div></div>
     <div class="ab-mb">${[40, 62, 35, 78, 55, 90, 66].map((v, i) => `<i style="--v:${v}%;--i:${i}"></i>`).join('')}</div>
     <div class="ab-mk"><i style="--w:34%;--c:var(--brand)"></i><i style="--w:22%;--c:var(--sun)"></i><i style="--w:18%;--c:var(--coral)"></i><i style="--w:26%;--c:var(--sky)"></i></div>
     <div class="ab-mg">${[72, 48, 60].map(v => `<div><i style="--w:${v}%"></i></div>`).join('')}</div></div></section>
   ${futureHTML()}
   <section class="ab-sec ab-faq"><div class="ab-hd rv"><span class="ab-ey">FAQ</span><h2 class="kx" data-notr>${tr('Good questions')}</h2></div>
    <div class="rv">${FAQ.slice(0, 3)
      .map(f => `<details class="acc"><summary>${f[0]}</summary><div class="accb"><p class="muted">${f[1]}</p></div></details>`)
      .join('')}</div></section>
   <section class="ab-cta rv"><h2 class="kx" data-notr>${tr('Every child can do this.')}</h2><button class="btn sun lg" data-go="${cta}">${ctaT} ${ic('arrow', 18)}</button></section></div>`;
  teardowns.push(abFx($('.ab')));
  countUp($('.ab'));
  teardowns.push(
    spiral3D($('#abspiral'), {
      radius: 235,
      verticalGap: 64,
      cardWidth: 255,
      cardAspectRatio: 3 / 2,
      autoRotate: true,
      autoSpeed: 0.08,
      scrollSensitivity: 0.0018,
      smoothing: 0.05,
      blurStrength: 1.65,
      bend: 0.17,
      fov: 44,
    }),
  );
}

export function init() {
  R.team = pageTeam;
  R.home = pageHome;
}
