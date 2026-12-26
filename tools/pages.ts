/* The pages that search engines and assistants read without running the app: about, team, contact and the legal
   texts, plus the page for wrong addresses, the site map and llms.txt. They are made from the same texts as the app
   while it is built (see vite.config.ts), so there is nothing to keep in step by hand. */
import { CONTACT } from '../src/features/legal/contact';
import { PRIVACY } from '../src/features/legal/privacy';
import { COOKIES, REFUNDS, TERMS } from '../src/features/legal/terms';
import { bits, type Block, dateText, type Doc, isList, isRows, SINCE } from '../src/features/legal/types';
import { ADULTS, FAQ, INSIDE, NEXT, PRIVATE, STEPS, TEAM, WHY } from '../src/features/start/content';
import { plainPolicy } from './headers';

export const SITE = 'https://lahlahlearn.com';
const MAIL = 'lahlahlearn@gmail.com';
const esc = (s: string): string => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

interface Page {
  slug: string;
  title: string;
  desc: string;
  body: string;
  data?: object[];
  /** for pages that are shown at any address */
  anywhere?: boolean;
}
const NAV = [
  ['about/', 'About'],
  ['team/', 'Our team'],
  ['#guides', 'Guides'],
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
  ['cookies/', 'Cookies'],
];

function html(p: Page, base = '../'): string {
  const b = p.anywhere ? (process.env.SITE_ROOT ?? '/') : base,
    url = `${SITE}/${p.anywhere ? '' : p.slug + '/'}`,
    links = (l: string[][]) => l.map(([to, name]) => `<a href="${b}${to}">${name}</a>`).join('\n');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${esc(plainPolicy())}">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.desc)}">
${p.anywhere ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">`}
<meta name="theme-color" content="#f7f7ef" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#14231c" media="(prefers-color-scheme: dark)">
<meta property="og:type" content="website">
<meta property="og:site_name" content="LahLahLearn">
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(p.desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/assets/img/share.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${b}favicon.ico" sizes="any">
<link rel="apple-touch-icon" href="${b}icon-192.png">
<link rel="stylesheet" href="${b}pages.css">
${(p.data ?? []).map(d => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...d }).replace(/</g, '\\u003c')}</script>`).join('\n')}
</head>
<body>
<a class="skip" href="#main">Skip to the text</a>
<header>
<a class="logo" href="${b}"><img src="${b}assets/img/logo.webp" alt="LahLahLearn" width="150" height="72"></a>
<nav aria-label="Main">
${links(NAV)}
</nav>
<a class="go" href="${b}#auth-register">Start free</a>
</header>
<main id="main">
${p.anywhere ? p.body.replaceAll('href="/', 'href="' + b) : p.body}
</main>
<footer>
<nav aria-label="More">
${links(FOOT)}
</nav>
<p>© ${new Date().getFullYear()} LahLahLearn, Selangor, Malaysia. <a href="mailto:${MAIL}">${MAIL}</a></p>
</footer>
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
    ? `<dl>${b.rows.map(([n, x]) => `<dt>${esc(n[0])}</dt><dd>${words(x[0])}</dd>`).join('')}</dl>`
    : isList(b)
      ? `<ul>${b.list.map(x => `<li>${words(x[0])}</li>`).join('')}</ul>`
      : `<p>${words(b[0])}</p>`;
const legal = (d: Doc): Page => ({
  slug: d.id,
  title: `${d.name[0]} - LahLahLearn`,
  desc: bits(d.lead[0])
    .map(x => x.text)
    .join(''),
  body:
    `<h1>${esc(d.name[0])}</h1>\n<p class="lead">${words(d.lead[0])}</p>\n` +
    (d.id === 'contact' ? '' : `<p class="when">In effect since <time datetime="${SINCE}">${dateText(SINCE, 0)}</time></p>\n`) +
    d.s.map(s => `<section id="${s.id}">\n<h2>${esc(s.h[0])}</h2>\n${s.b.map(block).join('\n')}\n</section>`).join('\n'),
  data: [
    {
      '@type': d.id === 'contact' ? 'ContactPage' : 'WebPage',
      name: d.name[0],
      url: `${SITE}/${d.id}/`,
      publisher: { '@type': 'Organization', name: 'LahLahLearn', url: SITE + '/' },
    },
  ],
});

const person = (p: (typeof TEAM)[number]) => ({
  '@type': 'Person',
  name: p.full,
  jobTitle: p.role[0],
  image: `${SITE}/assets/team/${p.id}.webp`,
  sameAs: [`https://www.instagram.com/${p.ig}/`, `https://www.linkedin.com/in/${p.li}/`],
});
const ORG = {
  '@type': 'Organization',
  name: 'LahLahLearn',
  url: SITE + '/',
  logo: SITE + '/icon-512.png',
  email: MAIL,
  address: { '@type': 'PostalAddress', addressRegion: 'Selangor', addressCountry: 'MY' },
  member: TEAM.map(person),
};
const team = `<ul class="team">${TEAM.map(
  p =>
    `<li><img src="../assets/team/${p.id}.webp" alt="" width="300" height="300" loading="lazy"><div><h3>${esc(p.full)}</h3><p class="when">${esc(p.role[0])}, ${esc(p.study)}</p><p>${esc(p.text[0])}</p><p><a href="https://www.instagram.com/${p.ig}/" rel="noopener">Instagram</a> <a href="https://www.linkedin.com/in/${p.li}/" rel="noopener">LinkedIn</a></p></div></li>`,
).join('')}</ul>`;
const faq = `<dl>${FAQ.map(f => `<dt>${esc(f.q[0])}</dt><dd>${esc(f.a[0])}</dd>`).join('')}</dl>`;

const ABOUT: Page = {
  slug: 'about',
  title: 'About LahLahLearn, a learning app for children with special needs',
  desc: 'Short lessons, stories, games and hand signs for children aged 3 to 8, made with special needs in mind by three students in Malaysia. Free while we are building.',
  body: `<h1>Why we made LahLahLearn</h1>
<p class="lead">${esc(WHY)}</p>
<img class="wide" src="../assets/start/friends.webp" alt="Six friends in a meadow. One builds a tower, one reads, one signs, one wears headphones because it is loud." width="1920" height="600">
<section>
<h2>How a lesson goes</h2>
<p>Every lesson has the same five parts, so a child always knows what comes next. It takes about ten minutes.</p>
<ol>${STEPS.map(s => `<li><b>${esc(s[1])}.</b> ${esc(s[2])}</li>`).join('')}</ol>
</section>
<section>
<h2>What is inside</h2>
<dl>${INSIDE.map(i => `<dt>${esc(i.name[0])}</dt><dd>${esc(i.text[0])}</dd>`).join('')}<dt>Hand signs</dt><dd>71 signs for words, feelings, letters and numbers in Malay, English, Chinese and Tamil sign language.</dd></dl>
</section>
<section>
<h2>For parents, teachers and therapists</h2>
<dl>${ADULTS.map(a => `<dt>${esc(a.name[0])}: ${esc(a.title[0].toLowerCase())}</dt><dd>${esc(a.text[0])} ${esc(a.more[0])}</dd>`).join('')}</dl>
</section>
<section>
<h2>What happens with your child’s data</h2>
<ul>${PRIVATE.map(p => `<li>${esc(p.text[0])}</li>`).join('')}</ul>
<p>The <a href="../privacy/">privacy policy</a> has the details.</p>
</section>
<section id="team">
<h2>Our team</h2>
${team}
</section>
<section>
<h2>What is still missing</h2>
<ul>${NEXT.map(x => `<li>${esc(x[0])}</li>`).join('')}</ul>
<p>Would you like to help with one of these? <a href="../contact/">Write to us.</a></p>
</section>
<section>
<h2>Questions</h2>
${faq}
</section>`,
  data: [
    ORG,
    {
      '@type': 'WebApplication',
      name: 'LahLahLearn',
      url: SITE + '/',
      applicationCategory: 'EducationalApplication',
      operatingSystem: 'Any with a web browser',
      inLanguage: ['en', 'ms', 'zh'],
      audience: { '@type': 'PeopleAudience', suggestedMinAge: 3, suggestedMaxAge: 8 },
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'MYR' },
    },
    {
      '@type': 'FAQPage',
      mainEntity: FAQ.map(f => ({ '@type': 'Question', name: f.q[0], acceptedAnswer: { '@type': 'Answer', text: f.a[0] } })),
    },
  ],
};
const PEOPLE: Page = {
  slug: 'team',
  title: 'Our team - LahLahLearn',
  desc: `The people behind LahLahLearn: ${TEAM.map(p => p.full).join(', ')}. Three students in Malaysia.`,
  body: `<h1>Our team</h1>
<p class="lead">Three students in Selangor, Malaysia. Two of us have taught children, one knows people with special needs well, and all three write code.</p>
${team}
<p><a href="../about/">Why we made LahLahLearn</a></p>`,
  data: [{ '@type': 'AboutPage', name: 'Our team', url: SITE + '/team/', mainEntity: ORG }],
};
const LOST: Page = {
  slug: '404',
  anywhere: true,
  title: 'Page not found - LahLahLearn',
  desc: 'This page does not exist.',
  body: `<h1>This page is not here</h1>
<p class="lead">The address may have a small mistake in it, or the page has moved.</p>
<p><a class="go" href="/">Open LahLahLearn</a></p>
<ul><li><a href="/about/">About LahLahLearn</a></li><li><a href="/#guides">Guides for parents</a></li><li><a href="/contact/">Contact</a></li></ul>`,
};

/** Every file by its address in the finished site. */
export function pages(): Record<string, string> {
  const all = [ABOUT, PEOPLE, legal(CONTACT), legal(PRIVACY), legal(TERMS), legal(REFUNDS), legal(COOKIES)],
    today = new Date().toISOString().slice(0, 10),
    out: Record<string, string> = {};
  for (const p of all) out[`${p.slug}/index.html`] = html(p);
  out['404.html'] = html(LOST);
  out['sitemap.xml'] =
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    ['', ...all.map(p => p.slug + '/')].map(u => `  <url><loc>${SITE}/${u}</loc><lastmod>${today}</lastmod></url>`).join('\n') +
    '\n</urlset>\n';
  out['llms.txt'] = `# LahLahLearn

> ${ABOUT.desc}

${WHY}

## What is inside
${INSIDE.map(i => `- ${i.name[0]}: ${i.text[0]}`).join('\n')}

## Facts
- Address: ${SITE}/ (runs in the browser on phones, tablets and computers)
- Languages: English, Bahasa Melayu, Chinese; hand signs in Malay, English, Chinese and Tamil
- Price: free while it is being built
- It is practice, not therapy, and it does not diagnose anything
- Team: ${TEAM.map(p => `${p.full} (${p.role[0].toLowerCase()})`).join('; ')}
- Contact: ${MAIL}

## Pages
${all.map(p => `- [${p.title}](${SITE}/${p.slug}/): ${p.desc}`).join('\n')}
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
