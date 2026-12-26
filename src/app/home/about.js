import { BUD_IMG, sp } from '../core/buddy.js';
import { $, $$, esc } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { R, teardowns } from '../core/routes.js';
import { session } from '../core/state.js';
import { calmMotion } from '../core/theme.js';
import { FAQ, FUTURE, TEAM } from './facts.js';
import { LOGO_SRC } from './landing.js';
import { countUp, mtFox } from './mascots.js';
import { spiral3D, spiralCards } from './spiral.js';
import { abKindArt, abPromiseArt } from './story-art.js';
import { tr } from '../i18n/translate.js';
import { sfxPop } from '../sound/effects.js';

export const mtImg = (p, cls = '') => `<img src="${BUD_IMG[mtFox()][p]}" alt="" draggable="false" ${cls}>`;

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
      const p = prog(sec);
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
  <div class="tm-f"><span class="tm-ph"><img src="assets/team/${m[0]}.webp" alt="${esc(m[1])}" width="300" height="300" loading="lazy" decoding="async"><span class="tm-hi" aria-hidden="true">Hi! <span class="tm-wv">👋</span></span></span><b class="tm-n" data-notr>${esc(m[1])}</b><span class="tm-role" data-notr>${m[2]
    .split(' · ')
    .map(x => esc(tr(x)))
    .join('<br>')}</span>${tmLinks(m)}<span class="tm-turn">Tap to read more</span></div>
  <div class="tm-b" aria-hidden="true"><b class="tm-n" data-notr>${esc(m[1])}</b><span class="tm-deg" data-notr>${esc(tr(m[6]))}</span><span class="tm-why">Why ${esc(m[1].split(' ')[0])} fits</span><p>${esc(m[5])}</p><span class="tm-turn">Tap to turn back</span></div></div></li>`,
  ).join('');

function pageTeam() {
  const cta = session ? 'dashboard' : 'auth-register',
    ctaT = session ? 'Open my page' : 'Start free';
  $('#page').innerHTML = `<div class="ab tm-pg">
   <section class="ab-sec ab-team" id="team" aria-labelledby="teamT"><div class="ab-hd rv"><span class="ab-ey">Our team</span><h1 class="kx tm-h1" id="teamT" data-notr>${tr('The people behind LahLahLearn')}</h1><p class="tm-intro">We’re a student team building LahLahLearn to give children a calmer, more encouraging space to learn at their own pace.</p></div><ul class="tm-g">${teamCards()}</ul></section>
   <section class="ab-cta rv"><h2 class="kx" data-notr>${tr('Every child can do this.')}</h2><button class="btn sun lg" data-go="${cta}">${ctaT} ${ic('arrow', 18)}</button></section></div>`;
  teardowns.push(teamFx($('#team')));
}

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
  return `<section class="ab-sec fu" aria-labelledby="fuH"><div class="ab-hd rv"><span class="ab-ey">Coming next</span><h2 class="kx" id="fuH" data-notr>${tr('Our future plans')}</h2><p class="fu-sub">Six of these are ready now. Scroll to see them.</p></div>
   <ol class="fu-l">${FUTURE.map((x, i) => `<li class="fu-c" style="--fc:${x[3]};--i:${i}"><figure class="fu-art">${x[4]}</figure><div class="fu-t"><span class="fu-n">${String(i + 1).padStart(2, '0')}</span><h3>${esc(x[1])}</h3><p>${esc(x[2])}</p><span class="fu-tag">${ic(x[5] ? 'check' : 'spark', 13)} ${x[5] ? 'Ready now' : 'Planned'}</span></div></li>`).join('')}</ol></section>`;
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
