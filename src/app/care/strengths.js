import { ev } from '../learn/skills.js';
import { cloudCare, cloudInvoke } from '../cloud/care.js';
import { kindError } from '../cloud/errors.js';
import { $, dstr, esc } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { flush, save } from '../core/progress.js';
import { G, P, SKN, UID } from '../core/state.js';
import { LANG, tr } from '../i18n/translate.js';
import { mpAction } from '../motion/primitives.js';
import { focusPct, restOffers } from '../../features/watch/bridge';
import { reportText, summarise } from '../../../supabase/functions/_shared/report';

function skillRank() {
  const o = Object.keys(SKN)
    .filter(k => ev(k) >= 5)
    .map(k => [k, Math.round(G.mastery[k])]);
  o.sort((a, b) => b[1] - a[1]);
  return o;
}

const SKT = {
  read: ['learn-read', 'Letters, sounds and words'],
  num: ['learn-num', 'Counting and number games'],
  pat: ['learn-pat', 'Patterns and shapes'],
  feel: ['learn-grow-emo', 'Feelings stories'],
  know: ['world', 'Our World cards'],
  life: ['learn-grow-life', 'Daily routines, one step at a time'],
  att: ['play', 'Memory match and short tasks'],
  talk: ['learn-grow-talk', 'Let us talk chats'],
};

export const weekDays = () => {
  let t = 0;
  for (let i = 0; i < 7; i++) {
    const d = dstr(new Date(Date.now() - i * 864e5));
    if (G.days.includes(d) || G.mins[d]) t++;
  }
  return t;
};

export const upsetWeek = () => {
  let t = 0;
  for (let i = 0; i < 7; i++) t += (G.upsetN && G.upsetN[dstr(new Date(Date.now() - i * 864e5))]) || 0;
  return t;
};

export function strengthsHTML(role) {
  const r = skillRank(),
    st = r.slice(0, 3),
    wk = r.length > 3 ? r.slice(-3).reverse() : r.slice(-Math.max(0, r.length - 3)).reverse(),
    none = r.length < 2;
  const row = (k, v, good) =>
    `<div class="sw-r ${good ? 'g' : 'n'}"><div><b>${SKN[k]}</b><small>${v}%</small></div><div class="meter"><i data-w="${v}"></i></div>${good ? '' : `<a class="btn sm" data-go="${SKT[k][0]}">Practise: ${SKT[k][1]}</a>`}</div>`;
  const beh = `<dl class="kpis"><div><dt>Focus today</dt><dd class="tn">${focusPct()}</dd></div><div><dt>Calm breaks</dt><dd class="tn">${G.calm}</dd></div><div><dt>Upset moments this week</dt><dd class="tn">${upsetWeek()}</dd></div><div><dt>Breathing alerts</dt><dd class="tn">${restOffers()}</dd></div></dl>`;
  return `<div class="g2"><section class="gr-sec"><div class="gr-sh"><span class="gr-n">+</span><div><h3>Strengths</h3><p class="muted small">What ${esc(P.name)} does best.</p></div></div>${none ? '<p class="muted">Not enough activity yet. Play and learn for a few days to see strengths.</p>' : st.map(([k, v]) => row(k, v, 1)).join('')}</section>
   <section class="gr-sec"><div class="gr-sh"><span class="gr-n" style="background:var(--coral)">!</span><div><h3>Needs support</h3><p class="muted small">Where a little extra help would be good.</p></div></div>${none ? '<p class="muted">Not enough activity yet.</p>' : wk.map(([k, v]) => row(k, v, 0)).join('')}</section></div>
   <section class="gr-sec"><div class="gr-sh"><span class="gr-n">~</span><div><h3>${role === 'therapist' ? 'Behaviour signals' : 'How are feelings and focus?'}</h3><p class="muted small">From the camera and microphone helpers, if they are on.</p></div></div>${beh}${role === 'therapist' && P.traits ? `<p class="muted small">Parent answers at sign-up: ${[...(P.traits.react || []), ...(P.traits.energy || []), ...(P.traits.social || []), ...(P.traits.routine || [])].map(x => esc(x)).join(', ') || 'none'}.</p>` : ''}</section>`;
}

/* the same text as the email (supabase/functions/_shared/report.ts), in the language of the app */
function reportWeek() {
  const now = new Date(),
    tz = Intl.DateTimeFormat().resolvedOptions().timeZone,
    c = summarise(P, G, now, tz),
    up = (G.appts || []).filter(a => a.when > +now).sort((a, b) => a.when - b.when)[0];
  c.notes = G.notes || '';
  return reportText([c], LANG, now, tz, up && { when: new Date(up.when), who: up.who });
}

const weekKey = () => {
  const d = new Date();
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return dstr(d);
};

export function reportHTML() {
  const rp = G.rep || (G.rep = {}),
    due = !cloudCare() && rp.auto && rp.last !== weekKey() && (new Date().getDay() + 6) % 7 >= (rp.day || 6);
  return `${due ? `<div class="trialb"><span class="chip sun">Ready</span><b>Your weekly report is ready to send.</b></div>` : ''}<section class="gr-sec"><div class="gr-sh"><span class="gr-n">1</span><div><h3>Weekly report</h3><p class="muted small">A clear summary from this week's results.</p></div></div>
   <textarea class="in" id="wrt" readonly style="min-height:300px;font-family:inherit"></textarea>
   <label class="stack" style="gap:4px"><b class="small">Send to (email)</b><input class="in" id="wre" type="email" placeholder="parent@example.com, therapist@clinic.com" value="${esc(rp.email || '')}"></label>
   <div class="row" style="gap:10px"><button class="btn pri" id="wrs">${ic('arrow', 16)} Send by email</button><button class="btn" id="wrc">Copy</button><button class="btn" id="wrd">Download</button><span class="muted small" id="wrm" aria-live="polite"></span></div>
   ${cloudCare() ? `<p class="muted small">${tr('LahLahLearn emails the report to the first address above.')}</p>` : `<p class="muted small">"Send by email" opens your email app with the report already written. LahLahLearn works on this device only, so you press Send yourself.</p>`}</section>
   <section class="gr-sec"><div class="gr-sh"><span class="gr-n">2</span><div><h3>Remind me every week</h3></div></div><div class="row" style="gap:12px"><label class="row" style="gap:8px"><input type="checkbox" id="wra" ${rp.auto ? 'checked' : ''}> <span>${cloudCare() ? tr('Email the report automatically every') : 'Show a reminder to send the report on'}</span></label><select class="in" id="wrday" style="width:auto">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, i) => `<option value="${i}" ${(rp.day == null ? 6 : rp.day) === i ? 'selected' : ''}>${d}</option>`).join('')}</select></div></section>`;
}

export function bindReport() {
  const t = reportWeek();
  $('#wrt').value = t;
  // the whole report at once, without a second scroll bar
  $('#wrt').style.height = $('#wrt').scrollHeight + 6 + 'px';
  const rp = G.rep;
  $('#wre').onchange = e => {
    rp.email = e.target.value.trim();
    save();
  };
  if (cloudCare())
    $('#wrs').onclick = async () => {
      rp.email = $('#wre').value.trim();
      rp.last = weekKey();
      save();
      await flush();
      $('#wrm').textContent = tr('Sending…');
      try {
        const d = await cloudInvoke('weekly-report', { family_id: UID });
        $('#wrm').textContent = tr('Sent to') + ' ' + d.to;
      } catch (e) {
        $('#wrm').textContent = kindError(e);
      }
    };
  else
    $('#wrs').onclick = () => {
      rp.email = $('#wre').value.trim();
      rp.last = weekKey();
      save();
      location.href =
        'mailto:' +
        encodeURIComponent(rp.email).replace(/%2C/g, ',').replace(/%40/g, '@') +
        '?subject=' +
        encodeURIComponent(`${tr('Weekly report')}: ${P.name}`) +
        '&body=' +
        encodeURIComponent(t);
      $('#wrm').textContent = tr('Your email app should open now.');
    };
  $('#wrc').onclick = () => {
    try {
      navigator.clipboard.writeText(t).then(
        () => ($('#wrm').textContent = tr('Copied.')),
        () => {
          $('#wrt').select();
          $('#wrm').textContent = tr('Selected. Copy it.');
        },
      );
    } catch (e) {
      $('#wrt').select();
    }
  };
  $('#wrd').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([t], { type: 'text/plain' }));
    a.download = 'lahlahlearn-weekly-report.txt';
    a.click();
    $('#wrm').textContent = tr('Saved.');
  };
  mpAction($('#wrc'));
  mpAction($('#wrd'));
  $('#wra').onchange = e => {
    rp.auto = e.target.checked;
    save();
  };
  $('#wrday').onchange = e => {
    rp.day = +e.target.value;
    save();
  };
}
