import { PREFS, featLines } from '../account/onboarding.js';
import { cloudCare, cloudNotesSave } from '../cloud/care.js';
import { pip, sp } from '../core/buddy.js';
import { $, dstr, esc } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { minsToday, save } from '../core/progress.js';
import { R } from '../core/routes.js';
import { G, P, SKN } from '../core/state.js';
import { satVal } from '../core/theme.js';
import { curName } from '../learn/course-state.js';
import { breathAvg, focusPct, restOffers } from '../safety/helpers.js';
import { WTOP } from '../world/goals-data.js';

export const ev = k => (k === 'talk' ? G.speaks : G.st[k] ? G.st[k][0] : 0);

export const bump = k => {
  const t = G.st[k] || (G.st[k] = [0, 0]);
  t[0]++;
  t[1]++;
};

const GOALS = [
  ['Counts a group of objects up to 10', 'Number', 'num', 70, 45],
  ['Matches a pictured word to its written form', 'Early reading', 'read', 70, 45],
  ['Continues a simple repeating pattern', 'Reasoning', 'pat', 70, 45],
  ['Names common feelings and calm-down ideas', 'Wellbeing', 'feel', 70, 45],
  ['Talks about caring for the planet and for others', 'World knowledge', 'know', 70, 45],
  ['Stays with a short task for five minutes', 'Attention', 'att', 65, 40],
  ['Uses picture cards to make a request', 'Communication', 'talk', 60, 40],
];

function weekChart() {
  const vals = [],
    days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 864e5);
    vals.push(Math.round((G.mins[dstr(d)] || 0) / 6) / 10);
    days.push(d.toLocaleDateString('en-GB', { weekday: 'short' }));
  }
  const W0 = 560,
    H = 230,
    pl = 34,
    pr = 10,
    pt = 18,
    pb = 30,
    ih = H - pt - pb,
    max = Math.max(6, Math.ceil(Math.max(...vals))),
    step = max <= 6 ? 2 : Math.ceil(max / 3),
    bw = (W0 - pl - pr) / 7;
  let g = '';
  for (let v = 0; v <= max; v += step) {
    const y = pt + ih * (1 - v / max);
    g += `<line x1="${pl}" x2="${W0 - pr}" y1="${y}" y2="${y}" stroke="var(--line)"/><text x="${pl - 6}" y="${y + 4}" text-anchor="end">${v}</text>`;
  }
  const gy = pt + ih * (1 - 5 / max);
  g += `<line x1="${pl}" x2="${W0 - pr}" y1="${gy}" y2="${gy}" stroke="var(--sun)" stroke-width="2" stroke-dasharray="6 5"/>`;
  vals.forEach((v, i) => {
    const h = ih * (v / max),
      x = pl + i * bw + bw * 0.2,
      w = bw * 0.6,
      y = pt + ih - h;
    g += `<rect x="${x}" y="${y}" width="${w}" height="${Math.max(h, 0)}" rx="5" fill="${i === 6 ? 'var(--sun)' : 'var(--brand2)'}"/>${v ? `<text class="v" x="${x + w / 2}" y="${y - 5}" text-anchor="middle">${v}</text>` : ''}<text x="${x + w / 2}" y="${H - 10}" text-anchor="middle">${days[i]}</text>`;
  });
  return `<svg class="chart" viewBox="0 0 ${W0} ${H}" role="img" aria-label="Minutes learned in the last seven days">${g}</svg>`;
}

function reportText() {
  const lv = curName();
  return `LahLahLearn progress summary for ${P.name}\nLevel: ${lv}\nLearning time today: ${minsToday()} min\nLessons completed: ${G.lessons}\nWorld topics explored: ${Object.keys(G.wd || {}).length} of ${WTOP.length + 1}\n\nSkills:\n${Object.keys(
    SKN,
  )
    .map(k => `- ${SKN[k]}: ${Math.round(G.mastery[k])}%`)
    .join('\n')}\n\nGoal progress:\n${GOALS.map(x => {
    const v = G.mastery[x[2]];
    return `- ${x[0]}: ${ev(x[2]) < 5 ? 'Getting started' : v >= x[3] ? 'Secure' : v >= x[4] ? 'Working on it' : 'Needs support'}`;
  }).join(
    '\n',
  )}\n\nWellbeing:\n- Calm breaks suggested: ${G.breaks}\n- Calming Corner used: ${G.calm} times${G.notes ? `\n\nNotes:\n${G.notes}` : ''}`;
}

function pageCare() {
  const skills = Object.keys(SKN)
    .map(k => {
      const v = Math.round(G.mastery[k]),
        tg =
          ev(k) < 5
            ? '<span class="tag" style="color:var(--muted)">Getting started</span>'
            : v >= 65
              ? '<span class="tag good">Strength</span>'
              : v >= 45
                ? '<span class="tag mid">Steady</span>'
                : '<span class="tag need">Needs support</span>';
      return `<div class="skill"><span>${SKN[k]}</span><div class="meter" role="img" aria-label="${SKN[k]} ${v} percent"><i data-w="${v}"></i></div>${tg}</div>`;
    })
    .join('');
  const goals = GOALS.map(x => {
    const v = G.mastery[x[2]],
      st =
        ev(x[2]) < 5
          ? '<span class="tag" style="color:var(--muted)">Getting started</span>'
          : v >= x[3]
            ? '<span class="tag good">Secure</span>'
            : v >= x[4]
              ? '<span class="tag mid">Working on it</span>'
              : '<span class="tag need">Needs support</span>';
    return `<tr><td>${x[0]}</td><td>${x[1]}</td><td>${st}</td></tr>`;
  }).join('');
  const acc = (() => {
    let a = 0,
      c = 0;
    Object.values(G.st).forEach(s => {
      a += s[0];
      c += s[1];
    });
    return a ? Math.round((c / a) * 100) + '%' : '–';
  })();
  const used = Object.keys(P.prefs)
    .filter(k => P.prefs[k] && !(k === 'sat' && satVal(P.prefs) === 100))
    .map(k => {
      if (k === 'sat') return 'Colour intensity ' + satVal(P.prefs) + '%';
      if (k === 'soft') return 'Low colour intensity';
      const f = PREFS.find(x => x[0] === k);
      return f ? f[1] : '';
    })
    .filter(Boolean)
    .concat(featLines());
  const ring = (pct, txt, lab, c) => {
    const C = 2 * Math.PI * 26,
      o = C * (1 - Math.max(0, Math.min(1, pct)));
    return `<div class="cc-ring" style="--c:${c}"><svg viewBox="0 0 64 64" width="84" height="84" aria-hidden="true"><circle cx="32" cy="32" r="26" fill="none" stroke="var(--line)" stroke-width="7"/><circle cx="32" cy="32" r="26" fill="none" stroke="var(--c)" stroke-width="7" stroke-linecap="round" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${o.toFixed(1)}" transform="rotate(-90 32 32)"/></svg><b class="tn" data-notr>${txt}</b><span>${lab}</span></div>`;
  };
  const fp = focusPct(),
    fpn = parseInt(fp) || 0,
    lvN = curName();
  $('#page').innerHTML =
    `<div class="wrap stack cc" style="gap:20px"><section class="cc-hero rv"><div class="cc-who"><span class="cc-av" aria-hidden="true">${pip(76)}</span><div class="stack" style="gap:6px;min-width:0"><span class="muted small">For parents, teachers and therapists</span><h2>${sp('Care Circle for ' + P.name)}</h2><div class="row" style="gap:6px"><span class="chip sun">${lvN}</span><span class="chip">${G.lessons} lessons</span></div></div><button class="btn sm" data-go="profile">${ic('gear', 15)} Settings</button></div>
   <div class="cc-rings">${ring(minsToday() / 5, minsToday(), 'min today', 'var(--brand)')}${ring(fpn / 100, fp, 'focus today', 'var(--sun)')}${ring(Math.min(1, G.calm / 5), G.calm, 'calm breaks', 'var(--coral)')}</div></section>
   <div class="g2"><div class="card rv stack" style="gap:12px"><b>Minutes this week</b>${weekChart()}<span class="muted small">Dashed line marks 5 minutes a day.${Object.keys(G.mins).length ? '' : ' Nothing recorded yet. Time appears here once your child starts learning.'}</span></div>
   <div class="card rv stack" style="--d:1;gap:14px"><b>Strengths and support needs</b>${skills}<span class="muted small">Scores come from lessons, games, study sprints and Talk use. A skill shows Getting started until there are five answers or activities.</span></div></div>
   <div class="cc-more rv"><details class="acc"><summary>Learning goals</summary><div class="accb"><div class="tblw"><table><thead><tr><th>Goal</th><th>Area</th><th>Status</th></tr></thead><tbody>${goals}</tbody></table></div></div></details>
   <details class="acc" open><summary>Wellbeing signals</summary><div class="accb stack" style="gap:12px"><dl class="kpis"><div><dt>Breaks suggested</dt><dd class="tn">${G.breaks}</dd></div><div><dt>Calming Corner</dt><dd class="tn">${G.calm}</dd></div><div><dt>Focus today</dt><dd class="tn">${focusPct()}</dd></div><div><dt>Rest offers</dt><dd class="tn">${restOffers()}</dd></div><div><dt>Breathing</dt><dd class="tn">${breathAvg()}</dd></div></dl><p class="muted small">A break is suggested after three wrong answers in a row, or when answers slow down a lot.</p></div></details>
   <details class="acc"><summary>Settings in use</summary><div class="accb stack" style="gap:12px"><div class="row" style="gap:8px">${(used.length ? used : ['Standard settings']).map(c => `<span class="chip">${esc(c)}</span>`).join('')}<span class="chip">${P.att} min lessons</span></div><p class="muted small">Change these any time in Settings.</p></div></details>
   <details class="acc"><summary>Shared care notes</summary><div class="accb stack" style="gap:12px"><label for="notes" class="sr">Shared care notes</label><span class="muted small">For example: responds well to picture cards before lessons.</span><textarea class="in" id="notes" placeholder="Write a note for the team"></textarea></div></details>
   <details class="acc"><summary>Report summary</summary><div class="accb stack" style="gap:12px"><textarea class="in" id="rep" readonly style="min-height:230px"></textarea><div class="row"><button class="btn pri" id="copy">Copy summary</button><span class="muted small" id="copied" aria-live="polite"></span></div></div></details></div></div>`;
  const n = $('#notes');
  n.value = G.notes || '';
  n.oninput = () => {
    G.notes = n.value;
    if (cloudCare()) cloudNotesSave(n.value);
    else save();
  };
  const rp = $('#rep');
  rp.value = reportText();
  n.addEventListener('input', () => {
    rp.value = reportText();
  });
  $('#copy').onclick = () => {
    const ok = () => ($('#copied').textContent = 'Copied.'),
      bad = () => {
        rp.focus();
        rp.select();
        $('#copied').textContent = 'Selected. Use copy on your device.';
      };
    try {
      navigator.clipboard.writeText(rp.value).then(ok, bad);
    } catch (e) {
      bad();
    }
  };
}

export function init() {
  R.care = pageCare;
}
