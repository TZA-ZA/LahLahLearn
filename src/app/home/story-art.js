export const LP_STORIES = [
  [
    'Quiet by default',
    'Sudden sounds and bright flashes can end a lesson. So everything starts soft, slow and calm.',
    'Calming Corner',
    '#cfe6ff',
    '#8fb8f0',
  ],
  [
    'Say it with pictures',
    'A child who cannot find the words can still say “I want water” with one tap.',
    'Picture cards',
    '#ffe3c7',
    '#f4a56a',
  ],
  [
    'Hands that talk',
    'For deaf and hard of hearing children, key words come with hand signs and pictures.',
    'Hand signs',
    '#e3f3cf',
    '#8fcb7a',
  ],
  [
    'Five minutes is enough',
    'Short lessons that end on a win, so learning feels good instead of heavy.',
    'Short lessons',
    '#fff0b8',
    '#f0c548',
  ],
  [
    'One circle of care',
    'Parents, teachers and therapists see the same progress and plan the next step together.',
    'Care Circle',
    '#f6d5ea',
    '#d98ab9',
  ],
];

/* ---- storybook look: crayon-grain colour, loose ink lines drawn slightly off the fills, paper texture ---- */
export function storybook(svg, o = {}) {
  const id = 'sb' + Math.random().toString(36).slice(2, 8),
    ink = o.ink || '#2f2822',
    w = o.w || 1.7,
    sd = o.seed || (Math.random() * 90) | 0;
  svg = svg
    .replace(/\sfilter="url\(#[^)]*\)"/g, '')
    .replace(/font-family="[^"]*"/g, `font-family="'Patrick Hand','Comic Neue','Fredoka',cursive"`)
    .replace(/<rect[^>]*fill="url\(#[akp]\d_\w+l\)"[^>]*\/>/g, '')
    .replace(/fill="url\(#[akp]\d_\w+g\)"( stroke="#fff" stroke-width="1.5")?/g, 'fill="#fffaf0"');
  const m = svg.match(/^<svg[^>]*>/)[0];
  let body = svg.slice(m.length).replace(/<\/svg>\s*$/, '');
  const defs = (body.match(/<defs>[\s\S]*?<\/defs>/g) || []).join('');
  body = body.replace(/<defs>[\s\S]*?<\/defs>/g, '');
  const lines = body
    .replace(/<g\b[^>]*\sopacity="(0?\.[0-3]\d*)"[^>]*>[\s\S]*?<\/g>/g, '')
    .replace(/<text\b[\s\S]*?<\/text>/g, '')
    .replace(/<line\b[^>]*\/>/g, '')
    .replace(/<(rect|circle|ellipse|path|polygon)\b([^>]*?)\/>/g, (x, t, a) => {
      if (/fill="none"|\sstroke=|stroke:|glow|sea|url\(#[akp]\d_\w+[ab]\)/.test(a) || /width="(400|800|300)"/.test(a)) return '';
      const op = (a.match(/\sopacity="([\d.]+)"/) || [])[1];
      if (op && +op < 0.35) return '';
      return `<${t}${a.replace(/\sfill="[^"]*"/g, '').replace(/style="fill:[^"]*"/g, '')} fill="none"/>`;
    })
    .replace(/(<g\b[^>]*?)\sfill="[^"]*"/g, '$1')
    .replace(/(<g\b[^>]*?)\sopacity="[^"]*"/g, '$1');
  const f = `<defs><filter id="${id}c" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".014" numOctaves="2" seed="${sd}" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="${o.wob || 5}" xChannelSelector="R" yChannelSelector="G" result="d"/>
     <feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="3" seed="${sd + 7}" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 .62  0 0 0 0 .58  0 0 0 0 .52  2 0 0 0 -.85" result="g"/>
     <feComposite in="d" in2="g" operator="arithmetic" k1="0" k2="1" k3="0" k4="0" result="d2"/><feComposite in="g" in2="d" operator="in" result="gin"/><feBlend in="d2" in2="gin" mode="multiply"/></filter>
    <filter id="${id}l" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="${sd + 3}" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="${o.lw || 3.2}" xChannelSelector="G" yChannelSelector="R"/></filter>
    <filter id="${id}p" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="${sd + 11}"/><feColorMatrix values="0 0 0 0 .32 0 0 0 0 .26 0 0 0 0 .18 0 0 0 .09 0"/></filter></defs>`;
  return `${m}${defs}${f}<g filter="url(#${id}c)">${body}</g><g filter="url(#${id}l)" transform="translate(1.4 -1)" stroke="${ink}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none" pointer-events="none">${lines}</g>${o.noTex ? '' : `<rect width="100%" height="100%" filter="url(#${id}p)" pointer-events="none"/>`}</svg>`;
}

export function abKindArt(i) {
  const u = 'k' + i + '_' + Math.random().toString(36).slice(2, 6),
    ink = '#24342c',
    sub = '#6b7a72',
    F = 'font-family="Fredoka,Nunito,system-ui,sans-serif"';
  const d = `<defs><linearGradient id="${u}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".97"/><stop offset="1" stop-color="#fff" stop-opacity=".88"/></linearGradient>
   <filter id="${u}s" x="-30%" y="-30%" width="160%" height="180%"><feDropShadow dx="0" dy="10" stdDeviation="10" flood-color="#1d2a3a" flood-opacity=".2"/></filter>
   <filter id="${u}t" x="-30%" y="-30%" width="160%" height="180%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#1d2a3a" flood-opacity=".16"/></filter></defs>
   <circle cx="360" cy="10" r="90" fill="#fff" opacity=".12"/><circle cx="30" cy="200" r="70" fill="#fff" opacity=".1"/>`;
  const P = (x, y, w, h, r = 18) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="url(#${u}g)" stroke="#fff" stroke-width="1.5" filter="url(#${u}s)"/>`;
  const A = 'style="fill:var(--ac)"',
    AS = 'style="stroke:var(--ac)"';
  const art = [
    /* Predictable: first, then, done */
    `${[
      ['First', 'Wash hands', 1],
      ['Then', 'Snack time', 0],
      ['Done', 'Free play', 0],
    ]
      .map(([k, t, on], j) => {
        const x = 40 + j * 112;
        return (
          `${P(x, 46, 96, 108, 16)}<circle cx="${x + 48}" cy="80" r="17" ${on ? 'fill="#3a8f5a"' : A} ${on ? '' : 'opacity=".25"'}/>${on ? `<path d="M${x + 40} 80l6 6 11-12" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` : `<text x="${x + 48}" y="85.5" font-size="14" font-weight="700" fill="${ink}" text-anchor="middle" ${F}>${j + 1}</text>`}
     <text x="${x + 48}" y="118" font-size="11" font-weight="700" fill="${sub}" text-anchor="middle" letter-spacing=".8" ${F}>${k.toUpperCase()}</text><text x="${x + 48}" y="137" font-size="12.5" font-weight="700" fill="${ink}" text-anchor="middle" ${F}>${t}</text>` +
          (j < 2
            ? `<path d="M${x + 100} 100h8" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M${x + 106} 95l5 5-5 5" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
            : '')
        );
      })
      .join('')}`,
    /* Paced: a visible timer and quick wins */
    `${P(70, 40, 260, 120)}<text x="96" y="74" font-size="12" font-weight="700" fill="${sub}" letter-spacing=".8" ${F}>STEP 2 OF 3</text>
    <g>${[0, 1, 2].map(j => `<rect x="${96 + j * 30}" y="84" width="24" height="7" rx="3.5" fill="${j < 2 ? '#3a8f5a' : '#e4e9e5'}"/>`).join('')}</g>
    <text x="96" y="130" font-size="34" font-weight="700" fill="${ink}" ${F}>2:30</text><text x="178" y="130" font-size="12" font-weight="600" fill="${sub}" ${F}>left</text>
    <circle cx="276" cy="104" r="34" fill="none" stroke="#e8ece9" stroke-width="9"/><circle cx="276" cy="104" r="34" fill="none" ${AS} stroke-width="9" stroke-linecap="round" stroke-dasharray="214" stroke-dashoffset="92" transform="rotate(-90 276 104)"/>
    <path d="M276 90l4.2 8.6 9.4 1.4-6.8 6.6 1.6 9.4-8.4-4.4-8.4 4.4 1.6-9.4-6.8-6.6 9.4-1.4z" fill="#f2c14e"/>
    <g filter="url(#${u}t)"><rect x="262" y="22" width="92" height="30" rx="15" fill="${ink}"/></g><text x="308" y="41.5" font-size="12.5" font-weight="700" fill="#fff" text-anchor="middle" ${F}>Nice one!</text>`,
    /* Readable: big text, wide spacing */
    `${P(64, 30, 272, 140)}<text x="90" y="78" font-size="36" font-weight="700" fill="${ink}" ${F}>Aa</text>
    <g>${[
      [90, 104, 200],
      [90, 124, 170],
      [90, 144, 120],
    ]
      .map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="8" rx="4" fill="#dfe5e1"/>`)
      .join('')}</g>
    <rect x="160" y="54" width="150" height="26" rx="13" fill="#f1f4f2"/><text x="174" y="71" font-size="11" font-weight="700" fill="${sub}" ${F}>A</text><rect x="190" y="65" width="90" height="5" rx="2.5" fill="#dfe5e1"/><rect x="190" y="65" width="62" height="5" rx="2.5" fill="#3a8f5a"/><circle cx="252" cy="67.5" r="7" fill="#fff" filter="url(#${u}t)"/><text x="292" y="72" font-size="16" font-weight="700" fill="${ink}" ${F}>A</text>
    <path d="M300 108v34M296 108h8M296 142h8" stroke="#3a8f5a" stroke-width="2.5" stroke-linecap="round" opacity=".8"/>`,
    /* Visual: signs and captions */
    `${P(74, 26, 252, 150)}<rect x="88" y="40" width="224" height="96" rx="12" style="fill:var(--ac)" opacity=".28"/>
    <circle cx="200" cy="74" r="16" fill="#f1c7a3"/><path d="M184 70q16-20 32 0q-3-16-16-16t-16 16z" fill="#4a3a30"/><path d="M162 136q0-38 38-38t38 38z" ${A}/>
    <g fill="#f1c7a3"><rect x="236" y="78" width="20" height="26" rx="8"/><rect x="237" y="64" width="5" height="18" rx="2.5"/><rect x="243.5" y="61" width="5" height="21" rx="2.5"/><rect x="250" y="64" width="5" height="18" rx="2.5"/></g>
    <path d="M258 84q12-4 15-16" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <rect x="100" y="112" width="34" height="18" rx="5" fill="${ink}" opacity=".85"/><text x="117" y="125" font-size="10" font-weight="700" fill="#fff" text-anchor="middle" ${F}>CC</text>
    <text x="96" y="160" font-size="16" font-weight="700" fill="${ink}" ${F}>Hello</text><text x="146" y="160" font-size="11.5" font-weight="600" fill="${sub}" ${F}>sign · picture · word</text>`,
  ];
  return storybook(`<svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${d}${art[i] || ''}</svg>`);
}

export function abPromiseArt(i) {
  const u = 'p' + i + '_' + Math.random().toString(36).slice(2, 6),
    ink = '#24342c',
    sub = '#6b7a72',
    F = 'font-family="Fredoka,Nunito,system-ui,sans-serif"';
  const d = `<defs><linearGradient id="${u}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".98"/><stop offset="1" stop-color="#fff" stop-opacity=".9"/></linearGradient>
   <filter id="${u}s" x="-30%" y="-30%" width="160%" height="180%"><feDropShadow dx="0" dy="12" stdDeviation="11" flood-color="#0b1a12" flood-opacity=".28"/></filter>
   <filter id="${u}t" x="-30%" y="-30%" width="160%" height="180%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#0b1a12" flood-opacity=".18"/></filter></defs>`;
  const P = (x, y, w, h, r = 18) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="url(#${u}g)" filter="url(#${u}s)"/>`;
  const art = [
    /* Calm: soft sound, soft colours */
    `<g fill="none" stroke="#fff" stroke-linecap="round" opacity=".5"><path d="M44 70q-14 30 0 60" stroke-width="3"/><path d="M26 58q-22 42 0 84" stroke-width="3" opacity=".5"/><path d="M256 70q14 30 0 60" stroke-width="3"/><path d="M274 58q22 42 0 84" stroke-width="3" opacity=".5"/></g>
    ${P(62, 28, 176, 144)}<circle cx="88" cy="56" r="13" fill="#2f7a55" opacity=".14"/><path d="M82 56h4l5-4.5v9l-5-4.5h-4z" fill="#2f7a55"/><path d="M95 51q4 5 0 10" stroke="#2f7a55" stroke-width="2" fill="none" stroke-linecap="round"/>
    <text x="110" y="61" font-size="13" font-weight="700" fill="${ink}" ${F}>Quiet sound</text>
    <rect x="80" y="80" width="140" height="7" rx="3.5" fill="#e4ebe6"/><rect x="80" y="80" width="38" height="7" rx="3.5" fill="#2f7a55"/><circle cx="118" cy="83.5" r="8" fill="#fff" filter="url(#${u}t)"/>
    <text x="80" y="118" font-size="11" font-weight="700" fill="${sub}" letter-spacing=".6" ${F}>SOFT COLOURS</text>
    ${['#cfe8d8', '#d9e7f7', '#f7ecc9', '#f3d9e3', '#e2dcf5'].map((c, k) => `<circle cx="${92 + k * 29}" cy="144" r="11" fill="${c}" stroke="#fff" stroke-width="2.5" filter="url(#${u}t)"/>`).join('')}
    <circle cx="92" cy="144" r="15" fill="none" stroke="#2f7a55" stroke-width="2"/>`,
    /* Clear: one idea on each screen */
    `${P(96, 12, 108, 178, 22)}<rect x="132" y="22" width="36" height="5" rx="2.5" fill="#e4e8e5"/>
    <text x="150" y="50" font-size="10.5" font-weight="700" fill="${sub}" text-anchor="middle" letter-spacing=".6" ${F}>FIND THE</text>
    <rect x="112" y="58" width="76" height="70" rx="14" fill="#fff7dc" stroke="#f0c24b" stroke-width="2.5"/>
    <circle cx="150" cy="96" r="20" fill="#e8604f"/><ellipse cx="143" cy="89" rx="6" ry="4" fill="#fff" opacity=".45"/><path d="M150 76q2-8 9-9" stroke="#6b4a2a" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M152 75q8-6 13 0q-7 5-13 0z" fill="#5fae72"/>
    <text x="150" y="146" font-size="15" font-weight="700" fill="${ink}" text-anchor="middle" ${F}>Apple</text>
    <rect x="114" y="156" width="72" height="22" rx="11" fill="${ink}"/><text x="150" y="171" font-size="11" font-weight="700" fill="#fff" text-anchor="middle" ${F}>Next</text>
    <g fill="#2d2300" opacity=".18"><rect x="30" y="60" width="48" height="60" rx="10"/><rect x="222" y="60" width="48" height="60" rx="10"/></g>
    <g fill="#2d2300" opacity=".35"><circle cx="54" cy="140" r="3"/><circle cx="246" cy="140" r="3"/></g>`,
    /* Kind: praise for effort */
    `<g opacity=".9">${[
      [40, 40, '#f2c14e', 20],
      [262, 52, '#fff', -30],
      [52, 160, '#fff', 40],
      [250, 158, '#9ae6b4', 12],
      [78, 24, '#ffb3c7', -15],
      [226, 22, '#fff', 60],
    ]
      .map(
        ([x, y, c, r]) => `<rect x="${x}" y="${y}" width="12" height="6" rx="3" fill="${c}" transform="rotate(${r} ${x + 6} ${y + 3})"/>`,
      )
      .join('')}</g>
    ${P(58, 36, 184, 132)}
    ${[0, 1, 2].map(k => `<path transform="translate(${118 + k * 32} ${66}) scale(${k === 1 ? 1.2 : 1})" d="M0-14l4.1 8.3 9.2 1.3-6.6 6.5 1.6 9.1L0 6.9l-8.3 4.3 1.6-9.1-6.6-6.5 9.2-1.3z" fill="#f2c14e" stroke="#e0a91f" stroke-width="1"/>`).join('')}
    <text x="150" y="112" font-size="20" font-weight="700" fill="${ink}" text-anchor="middle" ${F}>Great try!</text>
    <text x="150" y="130" font-size="11.5" font-weight="600" fill="${sub}" text-anchor="middle" ${F}>You kept going. That counts.</text>
    <rect x="86" y="144" width="128" height="8" rx="4" fill="#e4ebe6"/><rect x="86" y="144" width="96" height="8" rx="4" fill="#3d8fd0"/>`,
  ];
  return storybook(`<svg viewBox="0 0 300 200" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${d}${art[i] || ''}</svg>`, {
    noTex: 1,
  });
}

export function lpArt(i, c1, c2) {
  const u = 'a' + i + '_' + Math.random().toString(36).slice(2, 7),
    ink = '#24342c',
    sub = '#6b7a72',
    F = 'font-family="Fredoka,Nunito,system-ui,sans-serif"';
  const defs = `<defs><linearGradient id="${u}b" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}" stop-opacity=".75"/></linearGradient>
   <radialGradient id="${u}l" cx=".18" cy=".1" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/></radialGradient>
   <linearGradient id="${u}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".97"/><stop offset="1" stop-color="#fff" stop-opacity=".86"/></linearGradient>
   <linearGradient id="${u}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c2}"/><stop offset="1" stop-color="${c2}" stop-opacity=".55"/></linearGradient>
   <filter id="${u}s" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="12" stdDeviation="12" flood-color="#2a3a50" flood-opacity=".18"/></filter>
   <filter id="${u}t" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#2a3a50" flood-opacity=".16"/></filter></defs>
   <rect width="400" height="310" fill="url(#${u}b)"/><circle cx="330" cy="40" r="120" fill="#fff" opacity=".12"/><circle cx="40" cy="300" r="90" fill="#fff" opacity=".1"/><rect width="400" height="310" fill="url(#${u}l)"/>`;
  const panel = (x, y, w, h, r = 22) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="url(#${u}g)" stroke="#fff" stroke-width="1.5" filter="url(#${u}s)"/>`;
  const slider = (x, y, w, v, lab, val) =>
    `<text x="${x}" y="${y}" font-size="12.5" font-weight="600" fill="${ink}" ${F}>${lab}</text><text x="${x + w}" y="${y}" font-size="11.5" font-weight="600" fill="${sub}" text-anchor="end" ${F}>${val}</text><rect x="${x}" y="${y + 10}" width="${w}" height="8" rx="4" fill="${c2}" opacity=".22"/><rect x="${x}" y="${y + 10}" width="${w * v}" height="8" rx="4" fill="url(#${u}a)"/><circle cx="${x + w * v}" cy="${y + 14}" r="9" fill="#fff" filter="url(#${u}t)"/><circle cx="${x + w * v}" cy="${y + 14}" r="3.5" fill="${c2}"/>`;
  const art = [
    /* Quiet by default: a calm settings panel */
    `<g fill="none" stroke="#fff" stroke-linecap="round"><path d="M70 120q-18 35 0 70" stroke-width="3" opacity=".55"/><path d="M50 104q-28 51 0 102" stroke-width="3" opacity=".3"/><path d="M330 120q18 35 0 70" stroke-width="3" opacity=".55"/><path d="M350 104q28 51 0 102" stroke-width="3" opacity=".3"/></g>
    ${panel(96, 46, 208, 218)}<circle cx="124" cy="76" r="13" fill="${c2}" opacity=".18"/><path d="M118 76h4l5-4.5v9l-5-4.5h-4z" fill="${c2}"/><text x="146" y="81" font-size="14" font-weight="700" fill="${ink}" ${F}>Calm settings</text>
    ${slider(118, 118, 164, 0.22, 'Sound', 'Soft')}${slider(118, 164, 164, 0.5, 'Brightness', '50%')}
    <text x="118" y="222" font-size="12.5" font-weight="600" fill="${ink}" ${F}>Gentle motion</text><rect x="244" y="208" width="40" height="22" rx="11" fill="#3a8f5a"/><circle cx="273" cy="219" r="8.5" fill="#fff"/>`,
    /* Say it with pictures: a picture-card board */
    `${panel(64, 70, 272, 206)}
    ${[
      ['#7fb9e8', 'g'],
      ['#f08a6c', 'a'],
      ['#f2c14e', 'b'],
      ['#9a82cf', 's'],
      ['#5fae72', 't'],
      ['#e8588a', 'h'],
    ]
      .map(([c, k], j) => {
        const x = 82 + (j % 3) * 84,
          y = 88 + Math.floor(j / 3) * 92,
          on = j === 0;
        const ico = {
          g: `<path d="M${x + 26} ${y + 20}h22l-3 32a4 4 0 01-4 4h-8a4 4 0 01-4-4z" fill="${c}"/><path d="M${x + 28} ${y + 34}h18l-1.6 17h-14.8z" fill="#fff" opacity=".45"/>`,
          a: `<circle cx="${x + 37}" cy="${y + 38}" r="15" fill="${c}"/><path d="M${x + 37} ${y + 23}q2-7 8-8" stroke="#6b4a2a" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="${x + 31}" cy="${y + 33}" rx="4" ry="3" fill="#fff" opacity=".5"/>`,
          b: `<circle cx="${x + 37}" cy="${y + 37}" r="16" fill="${c}"/><path d="M${x + 21} ${y + 37}h32M${x + 37} ${y + 21}q-10 16 0 32M${x + 37} ${y + 21}q10 16 0 32" stroke="#fff" stroke-width="2" fill="none" opacity=".7"/>`,
          s: `<rect x="${x + 20}" y="${y + 34}" width="34" height="14" rx="5" fill="${c}"/><rect x="${x + 20}" y="${y + 26}" width="12" height="10" rx="4" fill="${c}" opacity=".6"/><rect x="${x + 19}" y="${y + 48}" width="4" height="7" rx="2" fill="${c}"/><rect x="${x + 51}" y="${y + 48}" width="4" height="7" rx="2" fill="${c}"/>`,
          t: `<path d="M${x + 37} ${y + 18}c10 10 14 18 14 25a14 14 0 01-28 0c0-7 4-15 14-25z" fill="${c}"/><ellipse cx="${x + 32}" cy="${y + 42}" rx="3" ry="5" fill="#fff" opacity=".5"/>`,
          h: `<path d="M${x + 37} ${y + 54}s-17-10-17-22a8.5 8.5 0 0117-3.5 8.5 8.5 0 0117 3.5c0 12-17 22-17 22z" fill="${c}"/>`,
        }[k];
        return `<rect x="${x}" y="${y}" width="74" height="78" rx="14" fill="#fff" stroke="${on ? c2 : '#e8ece9'}" stroke-width="${on ? 3 : 1.5}" ${on ? `filter="url(#${u}t)"` : ''}/>${ico}<rect x="${x + 20}" y="${y + 62}" width="34" height="5" rx="2.5" fill="#dfe5e1"/>`;
      })
      .join('')}
    <g filter="url(#${u}s)"><rect x="150" y="22" width="150" height="40" rx="20" fill="${ink}"/><path d="M168 60l-6 14 18-14z" fill="${ink}"/></g><text x="225" y="47" font-size="14" font-weight="700" fill="#fff" text-anchor="middle" ${F}>I want water</text>`,
    /* Hands that talk: a signed word card */
    `${panel(70, 40, 260, 232)}<rect x="88" y="58" width="224" height="140" rx="16" fill="${c1}"/><rect x="88" y="58" width="224" height="140" rx="16" fill="url(#${u}l)"/>
    <circle cx="200" cy="104" r="22" fill="#f1c7a3"/><path d="M178 98q22-26 44 0q-4-22-22-22t-22 22z" fill="#4a3a30"/><path d="M150 198q0-50 50-50t50 50z" fill="${c2}"/>
    <g fill="#f1c7a3"><rect x="238" y="104" width="24" height="34" rx="10"/><rect x="240" y="88" width="6" height="22" rx="3"/><rect x="247.5" y="84" width="6" height="26" rx="3"/><rect x="255" y="88" width="6" height="22" rx="3"/><rect x="228" y="112" width="14" height="6" rx="3" transform="rotate(-30 235 115)"/></g>
    <path d="M262 112q14-6 18-20M266 126q16 0 24-12" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".9"/>
    <rect x="88" y="190" width="224" height="4" rx="2" fill="#fff" opacity=".5"/><rect x="88" y="190" width="120" height="4" rx="2" fill="#fff"/>
    <rect x="88" y="212" width="40" height="40" rx="12" fill="${c2}" opacity=".18"/><path d="M99 222h18l-2.4 20a3 3 0 01-3 2.6h-7.2a3 3 0 01-3-2.6z" fill="${c2}"/>
    <text x="140" y="230" font-size="16" font-weight="700" fill="${ink}" ${F}>Water</text><text x="140" y="247" font-size="11.5" font-weight="600" fill="${sub}" ${F}>Sign · picture · word</text>`,
    /* Five minutes is enough: a lesson timer that ends on a win */
    `${panel(92, 34, 216, 244)}<circle cx="200" cy="132" r="64" fill="none" stroke="${c2}" stroke-opacity=".2" stroke-width="14"/>
    <circle cx="200" cy="132" r="64" fill="none" stroke="url(#${u}a)" stroke-width="14" stroke-linecap="round" stroke-dasharray="402" stroke-dashoffset="0" transform="rotate(-90 200 132)"/>
    <text x="200" y="138" font-size="34" font-weight="700" fill="${ink}" text-anchor="middle" ${F}>5:00</text><text x="200" y="158" font-size="11.5" font-weight="600" fill="${sub}" text-anchor="middle" ${F}>minutes today</text>
    <rect x="122" y="220" width="156" height="38" rx="19" fill="#3a8f5a" filter="url(#${u}t)"/><circle cx="144" cy="239" r="10" fill="#fff" opacity=".25"/><path d="M139 239l4 4 7-8" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="160" y="244" font-size="13.5" font-weight="700" fill="#fff" ${F}>Lesson done</text>
    <g opacity=".85">${[
      [66, 70, '#fff'],
      [334, 96, '#fff'],
      [54, 200, '#fff'],
      [346, 214, '#fff'],
      [310, 50, c2],
      [80, 128, c2],
    ]
      .map(
        ([x, y, c], k) =>
          `<rect x="${x}" y="${y}" width="10" height="5" rx="2.5" fill="${c}" transform="rotate(${k * 37} ${x + 5} ${y + 2.5})"/>`,
      )
      .join('')}</g>`,
    /* One circle of care: shared progress card */
    `<g fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="2 7" stroke-linecap="round" opacity=".9"><path d="M88 74q40 10 52 46"/><path d="M312 74q-40 10-52 46"/><path d="M200 300v-30"/></g>
    ${panel(118, 104, 164, 150, 20)}<text x="136" y="130" font-size="12.5" font-weight="700" fill="${ink}" ${F}>This week</text><text x="264" y="130" font-size="11.5" font-weight="700" fill="#3a8f5a" text-anchor="end" ${F}>+3 goals</text>
    <path d="M136 220l22-14 22 6 22-24 22 8 26-30v54h-114z" fill="url(#${u}a)" opacity=".35"/><path d="M136 220l22-14 22 6 22-24 22 8 26-30" stroke="${c2}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="250" cy="166" r="5" fill="#fff" stroke="${c2}" stroke-width="3"/>
    <rect x="136" y="232" width="128" height="6" rx="3" fill="#e8ece9"/><rect x="136" y="232" width="84" height="6" rx="3" fill="#3a8f5a"/>
    ${[
      [74, 62, 'Parent', '#f2c14e'],
      [326, 62, 'Teacher', '#7fb9e8'],
      [200, 286, 'Therapist', '#5fae72'],
    ]
      .map(
        ([x, y, l, c]) =>
          `<g filter="url(#${u}t)"><rect x="${x - 46}" y="${y - 17}" width="92" height="34" rx="17" fill="#fff"/></g><circle cx="${x - 29}" cy="${y}" r="11" fill="${c}"/><circle cx="${x - 29}" cy="${y - 3}" r="4" fill="#fff"/><path d="M${x - 36} ${y + 8}q7-8 14 0" fill="#fff"/><text x="${x - 13}" y="${y + 4.5}" font-size="12" font-weight="700" fill="${ink}" ${F}>${l}</text>`,
      )
      .join('')}`,
  ];
  return storybook(`<svg viewBox="0 0 400 310" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${defs}${art[i] || ''}</svg>`);
}
