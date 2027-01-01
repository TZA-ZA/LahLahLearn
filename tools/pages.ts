/* The pages that search engines and assistants read without running the app: about, team, contact and the legal
   texts, plus the page for wrong addresses, the site map and llms.txt. They are made from the same texts as the app
   while it is built (see vite.config.ts), so there is nothing to keep in step by hand. */
import { FAQ, FUTURE, TEAM } from '../src/app/home/facts.js';
import { DOCS } from '../src/features/legal/all';
import { bits, type Block, dateText, type Doc, isList, isRows, SINCE } from '../src/features/legal/types';
import { plainPolicy } from './headers';

export const SITE = 'https://lahlahlearn.com';
const MAIL = 'lahlahlearn@gmail.com';
const esc = (s: string): string => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

interface Page {
  slug: string;
  title: string;
  desc: string;
  h1: string;
  body: string;
  data?: object[];
  /** not for search engines */
  hidden?: boolean;
  /** shown at any address, so its own addresses start at the root */
  anywhere?: boolean;
  /** without the "Start free" button */
  quiet?: boolean;
}
const NAV = [
  ['about/', 'About'],
  ['team/', 'Our team'],
  ['#pricing', 'Plans'],
  ['contact/', 'Contact'],
];
const FOOT = [
  ['about/', 'About'],
  ['team/', 'Our team'],
  ['contact/', 'Contact'],
  ['terms/', 'Terms of service'],
  ['privacy/', 'Privacy policy'],
  ['refunds/', 'Refund policy'],
  ['cookies/', 'Cookie policy'],
];
const line = (more: string, d: string) =>
  `<svg ${more}width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

function html(p: Page, base = '../'): string {
  const b = p.anywhere ? (process.env.SITE_ROOT ?? '/') : base,
    url = `${SITE}/${p.anywhere ? '' : p.slug + '/'}`,
    links = (l: string[][]) => l.map(([to, name]) => `<a href="${b}${to}">${name}</a>`).join('');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${esc(plainPolicy())}">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.desc)}">
${p.hidden ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">`}
<meta name="theme-color" content="#a9d9f3">
<meta property="og:type" content="website">
<meta property="og:site_name" content="LahLahLearn">
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(p.desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/assets/img/share.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${b}favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="48x48" href="${b}favicon-48.png">
<link rel="apple-touch-icon" href="${b}icon-192.png">
<link rel="preload" href="${b}assets/fonts/fredoka.woff2" as="font" type="font/woff2" crossorigin>
<script src="${b}pages.js"></script>
<link rel="stylesheet" href="${b}pages.css">
${(p.data ?? []).map(d => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...d }).replace(/</g, '\\u003c')}</script>`).join('\n')}
</head>
<body>
<a class="skip" href="#main">Skip to the content</a>
<header class="top"><div class="in"><div class="lft"><a class="back" href="${b}">${line('', '<path d="M15 18l-6-6 6-6"/>')}Back to home</a><a href="${b}" aria-label="LahLahLearn home"><img src="${b}assets/img/logo.webp" alt="LahLahLearn" width="150" height="72"></a></div>
<nav aria-label="Main">${links(NAV)}<span class="tright"><button class="thm" type="button" id="thm" aria-label="Switch light or dark">${line('class="moon" ', '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>')}${line('class="sun" ', '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>')}</button>${p.quiet ? '' : `<a class="cta" href="${b}#auth-register">Start free</a>`}</span></nav></div></header>
<main id="main">
<h1>${esc(p.h1)}</h1>
${p.anywhere ? p.body.replaceAll('href="/', 'href="' + b).replaceAll('src="/', 'src="' + b) : p.body}
</main>
<footer><div class="in">${links(FOOT)}<a href="mailto:${MAIL}">${MAIL}</a><span class="cp">&copy; ${new Date().getFullYear()} LahLahLearn. Selangor, Malaysia.</span></div></footer>
${p.quiet ? '' : `<div class="sticky"><a class="cta" href="${b}#auth-register">Start free</a></div>`}
</body>
</html>
`;
}

/** "[words](address)" with addresses that work from a page of its own */
const words = (s: string): string =>
  bits(s)
    .map(x =>
      x.to
        ? `<a href="${esc(/^#(privacy|terms|refunds|cookies|contact)$/.test(x.to) ? `../${x.to.slice(1)}/` : x.to)}">${esc(x.text)}</a>`
        : esc(x.text),
    )
    .join('');
const block = (b: Block): string =>
  isRows(b)
    ? `<div class="pv-tw"><table><tbody>${b.rows.map(([n, x]) => `<tr><td>${esc(n[0])}</td><td>${words(x[0])}</td></tr>`).join('')}</tbody></table></div>`
    : isList(b)
      ? `<ul>${b.list.map(x => `<li>${words(x[0])}</li>`).join('')}</ul>`
      : `<p>${words(b[0])}</p>`;
/** the legal pages count their sections, as they do in the app */
const sections = (d: Doc, count = false): string =>
  d.s
    .map((s, i) => `<section id="${s.id}"><h2>${count ? i + 1 + '. ' : ''}${esc(s.h[0])}</h2>\n${s.b.map(block).join('\n')}</section>`)
    .join('\n');
const crumbs = (name: string, slug: string) => ({
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'LahLahLearn', item: SITE + '/' },
    { '@type': 'ListItem', position: 2, name, item: `${SITE}/${slug}/` },
  ],
});
const legal = (id: 'privacy' | 'terms' | 'refunds' | 'cookies', h1: string, desc: string): Page => ({
  slug: id,
  title: `${h1} - LahLahLearn`,
  desc,
  h1,
  quiet: true,
  body: `<p class="dt">Effective date: <time datetime="${SINCE}">${dateText(SINCE, 0)}</time></p>\n<p class="lead">${words(DOCS[id].lead[0])}</p>\n${sections(DOCS[id], true)}`,
  data: [crumbs(h1, id)],
});

/* ---- the team ---- */
type Member = [id: string, name: string, jobs: string, instagram: string, linkedin: string, text: string, course: string, facts: string[]];
const PEOPLE = TEAM as unknown as Member[],
  jobs = (m: Member): string => m[2].replace(/\s*[&·]\s*/g, ' and ').toLowerCase(),
  insta = (m: Member) => `https://www.instagram.com/${m[3]}/`,
  linked = (m: Member) => `https://www.linkedin.com/in/${m[4]}/`,
  person = (m: Member) => ({
    '@type': 'Person',
    name: m[1],
    jobTitle: m[2].replace(/\s*[&·]\s*/g, ' and ') + ' at LahLahLearn',
    image: `${SITE}/assets/team/${m[0]}.webp`,
    sameAs: [insta(m), linked(m)],
  }),
  // plain sentences, so that a search engine can answer "who leads LahLahLearn?"
  who = PEOPLE.map(m => `${m[1]} is the ${m[0] === 'thant' ? 'team leader and web developer' : jobs(m)} of LahLahLearn.`).join(' '),
  ORG = {
    '@type': 'Organization',
    name: 'LahLahLearn',
    url: SITE + '/',
    logo: SITE + '/icon-512.png',
    email: MAIL,
    address: { '@type': 'PostalAddress', addressRegion: 'Selangor', addressCountry: 'MY' },
    member: PEOPLE.map(person),
  },
  team = `<ul class="team">${PEOPLE.map(
    m =>
      `<li><span class="ph"><img src="../assets/team/${m[0]}.webp" alt="${esc(m[1])}" width="120" height="120" loading="lazy"></span><b>${esc(m[1])}</b><span class="rl">${m[2].split(' · ').map(esc).join('<br>')}</span><span>${esc(m[6])}</span><span>${esc(m[5])}</span><span class="tl"><a href="${insta(m)}" rel="noopener">Instagram</a><a href="${linked(m)}" rel="noopener">LinkedIn</a></span></li>`,
  ).join('')}</ul>`;

const ABOUT: Page = {
  slug: 'about',
  title: 'About LahLahLearn - Calm learning app for children aged 3 to 8',
  desc: 'A calm, playful learning app for children aged 3 to 8, made with special needs in mind: short lessons, Pip, hand signs and a Care Circle for the grown-ups.',
  h1: 'About LahLahLearn',
  body: `<div class="hero"><div><p class="lead">LahLahLearn is a calm, playful learning app for children aged 3 to 8. Lessons are short, the screen stays quiet, and every child moves at their own pace.</p>
<p><a class="cta" href="../#auth-register">Start free</a> &nbsp; <a href="../#pricing">See plans</a></p></div>
<img src="../assets/img/logo-full.webp" alt="LahLahLearn logo with three friendly characters: a leafy bunny, a cloud bunny and a little fox" width="900" height="427"></div>

<h2>What LahLahLearn is</h2>
<p>LahLahLearn is a web app that runs in the browser on a computer, tablet or phone. A grown-up sets it up in about three minutes by answering gentle, everyday questions about the child. The app then adjusts its fonts, sounds, motion and lesson length to match.</p>
<p>Children learn reading, maths, feelings and everyday life skills with Pip, a friendly guide. Lessons take three to ten minutes, show at most three choices at a time, and give only kind feedback. There are no failure screens and no red crosses.</p>

<h2>Who it is for</h2>
<p>LahLahLearn is made for children who learn best with short lessons, calm screens and a flexible pace. That includes children who learn differently, and children who are deaf or hard of hearing. It is used at home with a parent or guardian, and it can be shared with the teachers and therapists who support the child.</p>

<h2>How it works</h2>
<ol><li><b>A short set-up.</b> A grown-up answers short questions. The child never takes a test.</li>
<li><b>Learn in calm bursts.</b> A few minutes at a time, with stars for effort, never scores.</li>
<li><b>Share progress.</b> The Care Circle shows parents, teachers and therapists the same goals and progress.</li></ol>

<h2>What is inside</h2>
<div class="grid">
<div class="card"><h3>Lessons in order</h3><p>A step-by-step journey through classes. Each lesson opens the next, and a small test opens the next class.</p></div>
<div class="card"><h3>Pip, a friendly guide</h3><p>Pip reads aloud, cheers gently and answers questions in short, simple words.</p></div>
<div class="card"><h3>Calm breaks</h3><p>Breathing and quiet moments whenever a child needs one. Everything pauses until they are ready.</p></div>
<div class="card"><h3>Stories and dances</h3><p>Picture books that read aloud, animated stories, drawing, tracing letters and movement games.</p></div>
<div class="card"><h3>Hand signs</h3><p>71 signs for words, feelings, letters and numbers in Malay, English, Chinese and Tamil sign language.</p></div>
<div class="card"><h3>My World</h3><p>Islands to walk around, with places to play and things to decorate with rewards from lessons.</p></div>
<div class="card"><h3>Friends</h3><p>Two families who share a code can learn and play together. The world challenge brings one short game a week.</p></div>
<div class="card"><h3>Care Circle</h3><p>One calm view of progress for the grown-ups, with weekly reports by email and messages with your therapist.</p></div>
</div>

<h2>Our future plans</h2>
<p>What we planned for children, families and schools, and what is ready.</p>
<ol class="fut">${(FUTURE as [string, string, string, string, string, boolean][]).map((x, i) => `<li><div class="fa">${x[4]}</div><div><span class="fn">${String(i + 1).padStart(2, '0')} · ${x[5] ? 'Ready now' : 'Planned'}</span><h3>${esc(x[1])}</h3><p>${esc(x[2])}</p></div></li>`).join('')}</ol>

<h2>Plans</h2>
<p>LahLahLearn is in a demo phase. Every plan is free, and there is no payment page. The <a href="../#pricing">Plans</a> page shows what each plan includes and what we expect to charge later. We write to every family at least 30 days before anything costs money.</p>

<h2>Safety and privacy</h2>
<ul><li>Accounts are created by a parent or guardian aged 18 or over, who gives consent for the child.</li>
<li>Children are never asked for an email address, phone number or home address, and children never message each other privately. In Kids’ corner they share picture posts that are checked for kind words and personal details.</li>
<li>No advertising, and no advertising or tracking cookies.</li>
<li>A parent can delete the account and all of the child’s data at any time in Settings. A code is emailed to the parent first, to check it is really them.</li></ul>
<p>Read the full <a href="../privacy/">Privacy Policy</a> and <a href="../terms/">Terms of Service</a>.</p>
<p>LahLahLearn supports learning at home. It does not diagnose or treat any condition and does not replace school, therapy or professional advice.</p>

<h2 id="team">Who makes it</h2>
<p>LahLahLearn is made in Selangor, Malaysia, by a small student team. ${esc(who)} Meet everyone on <a href="../team/">Our team</a>, or reach us at <a href="mailto:${MAIL}">${MAIL}</a>.</p>

<h2>Good questions</h2>
${FAQ.map(f => `<details><summary>${esc(f[0]!)}</summary><p>${esc(f[1]!)}</p></details>`).join('\n')}

<h2>Credits and licences</h2>
<ul><li>Fonts: Fredoka, Lexend and Patrick Hand, each under the SIL Open Font License 1.1.</li>
<li>Some pictures are adapted from <a href="https://openmoji.org/" rel="noopener">OpenMoji</a>, licensed CC BY-SA 4.0. The adapted pictures are shared under the same licence.</li>
<li>Maps and places: <a href="https://www.openstreetmap.org/copyright" rel="noopener">OpenStreetMap</a> and its contributors.</li>
<li>Open-source software in the app: React, three.js, Leaflet, supabase-js and MediaPipe.</li>
<li>Pip’s voice is made by a computer, with Supertonic 3 by Supertone Inc. (<a href="../voice-live/LICENSE.txt">BigScience Open RAIL-M licence</a>, whose use restrictions also apply to everyone who takes the voice files from this site) and ONNX Runtime (MIT). The boy’s recordings were made with Kokoro (Apache 2.0).</li>
<li>The official Global Goals names and logos belong to the United Nations. Our goal tiles use our own colours.</li></ul>`,
  data: [
    ORG,
    {
      '@type': 'WebApplication',
      name: 'LahLahLearn',
      url: SITE + '/',
      applicationCategory: 'EducationalApplication',
      operatingSystem: 'Any (web browser)',
      inLanguage: ['en', 'ms', 'zh'],
      audience: { '@type': 'PeopleAudience', suggestedMinAge: 3, suggestedMaxAge: 8 },
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'MYR' },
    },
    {
      '@type': 'FAQPage',
      mainEntity: FAQ.map(f => ({ '@type': 'Question', name: f[0], acceptedAnswer: { '@type': 'Answer', text: f[1] } })),
    },
  ],
};
const OURTEAM: Page = {
  slug: 'team',
  title: 'Our team - the people behind LahLahLearn',
  desc: `Meet the LahLahLearn team: ${PEOPLE.map(m => `${m[1]} (${jobs(m)})`).join(', ')}.`,
  h1: 'The people behind LahLahLearn',
  body: `<p class="lead">We’re a student team building LahLahLearn to give children a calmer, more encouraging space to learn at their own pace.</p>
${team}
<p class="team-who">${esc(who)}</p>
<p>Want to say hello? Email <a href="mailto:${MAIL}">${MAIL}</a> or visit the <a href="../contact/">Contact</a> page.</p>`,
  data: [{ '@type': 'AboutPage', name: 'Our team - LahLahLearn', url: SITE + '/team/', mainEntity: ORG }, crumbs('Our team', 'team')],
};
const CONTACT: Page = {
  slug: 'contact',
  title: 'Contact LahLahLearn',
  desc: 'How to write to LahLahLearn for help, questions, privacy requests or to delete your data.',
  h1: 'Contact us',
  body: `<p class="lead">Questions or ideas? We would love to hear from you.</p>
<div class="card"><h2>Email</h2><p><a href="mailto:${MAIL}">${MAIL}</a></p><p>LahLahLearn<br>Selangor, Malaysia</p></div>
${sections(DOCS.contact)}`,
  data: [{ '@type': 'ContactPage', name: 'Contact LahLahLearn', url: SITE + '/contact/', mainEntity: ORG }],
};
const THANKS: Page = {
  slug: 'thank-you',
  title: 'Thank you - LahLahLearn',
  desc: 'Thank you from LahLahLearn.',
  h1: 'Thank you!',
  hidden: true,
  quiet: true,
  body: `<p class="lead">You are all set. Thank you for being part of LahLahLearn.</p><p><a class="cta" href="../">Back to LahLahLearn</a></p><p>Need anything? Write to <a href="mailto:${MAIL}">${MAIL}</a>.</p>`,
};
const LOST: Page = {
  slug: '404',
  anywhere: true,
  hidden: true,
  title: 'Page not found - LahLahLearn',
  desc: 'This page could not be found.',
  h1: 'We could not find that page',
  body: `<div class="hero lost"><img src="/assets/img/pip-wave.webp" alt="Pip, the leafy bunny, waving hello" width="300" height="300"><div><p class="lead">The page may have moved, or the link may have a small mistake in it. Pip can take you somewhere useful.</p>
<p><a class="cta" href="/">Go to the home page</a></p></div></div>
<h2>Popular pages</h2>
<ul><li><a href="/about/">About LahLahLearn</a></li><li><a href="/#pricing">Plans</a></li><li><a href="/#auth-login">Log in</a></li><li><a href="/contact/">Contact us</a></li></ul>`,
};

/** Every file by its address in the finished site. */
export function pages(): Record<string, string> {
  const all = [
      ABOUT,
      OURTEAM,
      CONTACT,
      legal(
        'privacy',
        'Privacy Policy',
        'What LahLahLearn keeps about you and your child, why, and how you see, change or delete it. Malaysia’s PDPA applies.',
      ),
      legal(
        'terms',
        'Terms of Service',
        'The rules for using LahLahLearn: who can open an account, what it is and is not, plans, and what we are responsible for.',
      ),
      legal(
        'refunds',
        'Refund Policy',
        'LahLahLearn takes no payments during the demo phase. What happens before paid plans start, and your rights.',
      ),
      legal(
        'cookies',
        'Cookie Policy',
        'What LahLahLearn keeps on your device. No advertising or tracking cookies, and how to change your choice.',
      ),
    ],
    today = new Date().toISOString().slice(0, 10),
    out: Record<string, string> = {};
  for (const p of [...all, THANKS]) out[`${p.slug}/index.html`] = html(p);
  out['404.html'] = html(LOST);
  out['sitemap.xml'] =
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    ['', ...all.map(p => p.slug + '/')].map(u => `  <url><loc>${SITE}/${u}</loc><lastmod>${today}</lastmod></url>`).join('\n') +
    '\n</urlset>\n';
  out['llms.txt'] = `# LahLahLearn

> LahLahLearn is a calm, playful web learning app for children aged 3 to 8. Short lessons cover reading, maths, feelings and life skills, guided by Pip, a friendly character. Parents, teachers and therapists follow progress together in the Care Circle. Made in Selangor, Malaysia.

Key facts:
- Runs in the browser on computers, tablets and phones at ${SITE}/
- For children who learn best with short lessons, calm screens and a flexible pace
- Languages: English, Bahasa Melayu, Chinese; hand signs in Malay, English, Chinese and Tamil
- Accounts are created by a parent or guardian aged 18 or over; children are never asked for contact details and have no private messages
- No advertising and no tracking cookies
- Free during the demo phase
- It supports learning at home; it does not diagnose or treat any condition
- Contact: ${MAIL}

Team (a student team in Selangor, Malaysia):
${PEOPLE.map(m => `- ${m[1]}: ${jobs(m)}`).join('\n')}

## Pages
${all.map(p => `- [${p.h1}](${SITE}/${p.slug}/): ${p.desc}`).join('\n')}
`;
  // where to report a security hole (RFC 9116); it has to be renewed once a year, which every build does
  const until = new Date();
  until.setUTCMonth(until.getUTCMonth() + 11);
  out['.well-known/security.txt'] = `Contact: mailto:${MAIL}
Expires: ${until.toISOString().slice(0, 10)}T00:00:00.000Z
Preferred-Languages: en, ms, zh
Canonical: ${SITE}/.well-known/security.txt
Policy: ${SITE}/contact/#security
`;
  return out;
}
