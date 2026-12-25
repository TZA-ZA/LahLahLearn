import { careDraw } from './overview.js';
import { portalGet, portalSet } from './portal.js';
import { upsetWeek, weekDays } from './strengths.js';
import { careAcc, cloudCare, cloudInvoke, cloudRefreshCare } from '../cloud/care.js';
import { CLOUD } from '../cloud/client.js';
import { kindError } from '../cloud/errors.js';
import { $, $$, esc, toast } from '../core/dom.js';
import { withUndo } from '../core/undo.js';
import { ic } from '../core/icons.js';
import { save } from '../core/progress.js';
import { G, P, UID } from '../core/state.js';
import { tr, dateLang } from '../i18n/translate.js';

const SLOT_D = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

const SLOT_H = ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00'];

function nextSlots(acc) {
  const out = [],
    ap = G.appts || [];
  for (let d = 1; d <= 21 && out.length < 24; d++) {
    const dt = new Date();
    dt.setDate(dt.getDate() + d);
    const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][dt.getDay()];
    (acc.slots || []).forEach(s => {
      const [w, h] = s.split(' ');
      if (w !== wd) return;
      const [hh, mm] = h.split(':');
      const t = new Date(dt);
      t.setHours(+hh, +mm, 0, 0);
      if (!ap.some(a => a.when === t.getTime() && a.accId === acc.id)) out.push([t.getTime(), t]);
    });
  }
  return out;
}

export function visitsHTML(user) {
  const pt = careAcc(),
    th = pt.acc.filter(a => a.role === 'therapist'),
    ap = (G.appts || []).filter(a => a.when > Date.now()).sort((a, b) => a.when - b.when);
  const fmt = t =>
    new Date(t).toLocaleString(dateLang(), { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const sug =
    weekDays() < 3
      ? 'Not many learning days this week. A short check-in could help.'
      : upsetWeek() >= 3
        ? 'There were ' + upsetWeek() + ' upset moments this week. A check-up may help.'
        : 'Things look steady. A regular weekly check-up is still a good idea.';
  return `<section class="gr-sec"><div class="gr-sh"><span class="gr-n">1</span><div><h2 class="h3">Upcoming check-ups</h2><p class="muted small">Suggestion from the Care Circle: ${esc(sug)}</p></div></div>${ap.length ? ap.map(a => `<div class="vs-r"><span class="vs-d" aria-hidden="true">${new Date(a.when).getDate()}</span><div><b>${fmt(a.when)}</b><small>${esc(a.who)} · ${a.mode === 'online' ? 'Online' : 'In person'}${a.note ? ' · ' + esc(a.note) : ''}</small></div><button class="btn sm ghost" data-ics="${a.when}">Add to calendar</button>${user.role !== 'teacher' ? `<button class="btn sm ghost" data-cx="${a.when}">Cancel</button>` : ''}</div>`).join('') : '<p class="muted">No check-ups booked yet.</p>'}</section>
   ${
     user.role === 'teacher'
       ? ''
       : `<section class="gr-sec"><div class="gr-sh"><span class="gr-n">2</span><div><h2 class="h3">Book a check-up</h2></div></div>
   <label class="stack" style="gap:4px"><b class="small">Therapist</b><select class="in" id="vwho">${th.map(a => `<option value="a:${a.id}">${esc(a.name)} (on LahLahLearn)</option>`).join('')}<option value="x">Someone else</option></select></label>
   <div id="vsl"></div>
   <label class="stack" style="gap:4px"><b class="small">Note for the therapist (optional)</b><input class="in" id="vnote" maxlength="120" placeholder="For example: more tantrums this week"></label>
   <div class="row" style="gap:10px"><label class="row" style="gap:6px"><input type="radio" name="vm" value="in" checked> In person</label><label class="row" style="gap:6px"><input type="radio" name="vm" value="online"> Online</label></div>
   <p class="gr-tip" id="vm" hidden></p><button class="btn pri" id="vbook">Book check-up ${ic('check', 16)}</button></section>`
   }
   ${
     user.role === 'therapist'
       ? `<section class="gr-sec"><div class="gr-sh"><span class="gr-n">3</span><div><h2 class="h3">My available times</h2><p class="muted small">Parents can book these times.</p></div></div><div class="vs-slots">${SLOT_D.map(
           d =>
             `<div class="vs-c"><b>${d}</b>${SLOT_H.map(h => {
               const k = d + ' ' + h,
                 on = ((pt.acc.find(a => a.id === user.id) || {}).slots || []).includes(k);
               return `<button class="vs-s ${on ? 'on' : ''}" data-sl="${k}" aria-pressed="${on}">${h}</button>`;
             }).join('')}</div>`,
         ).join('')}</div></section>`
       : ''
   }`;
}

export function bindVisits(user) {
  const pt = careAcc();
  $$('[data-ics]').forEach(
    b =>
      (b.onclick = () => {
        const a = G.appts.find(x => x.when === +b.dataset.ics),
          f = t => new Date(t).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
        const ics = `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nBEGIN:VEVENT\r\nUID:${a.when}@lahlahlearn\r\nDTSTAMP:${f(Date.now())}\r\nDTSTART:${f(a.when)}\r\nDTEND:${f(a.when + 3600000)}\r\nSUMMARY:Check-up for ${P.name} with ${a.who}\r\nDESCRIPTION:${(a.note || 'LahLahLearn check-up').replace(/[\r\n]/g, ' ')}\r\nEND:VEVENT\r\nEND:VCALENDAR`;
        const l = document.createElement('a');
        l.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
        l.download = 'checkup.ics';
        l.click();
      }),
  );
  if (cloudCare())
    $$('[data-cx]').forEach(b =>
      withUndo(b, async () => {
        const a = (G.appts || []).find(x => x.when === +b.dataset.cx);
        if (!a || !a.id) return;
        const r = await CLOUD.sb.from('appointments').update({ status: 'canceled' }).eq('id', a.id);
        if (r.error) {
          toast(tr('Could not cancel. Please try again.'));
          return;
        }
        cloudInvoke('checkup', { appointment_id: a.id, action: 'canceled' }).catch(() => {});
        cloudRefreshCare();
      }),
    );
  else
    $$('[data-cx]').forEach(b =>
      withUndo(b, () => {
        G.appts = G.appts.filter(x => x.when !== +b.dataset.cx);
        save();
        careDraw();
      }),
    );
  if (cloudCare()) {
    const me = ((CLOUD.care || {}).members || []).find(x => x.user_id === CLOUD.user.id),
      s = new Set((me && me.availability) || []);
    $$('[data-sl]').forEach(
      b =>
        (b.onclick = async () => {
          const k = b.dataset.sl;
          if (s.has(k)) s.delete(k);
          else s.add(k);
          b.classList.toggle('on', s.has(k));
          b.setAttribute('aria-pressed', s.has(k));
          const arr = [...s];
          if (me) me.availability = arr;
          const r = await CLOUD.sb.from('family_members').update({ availability: arr }).eq('family_id', UID).eq('user_id', CLOUD.user.id);
          if (r.error) toast(tr('Could not save your times. Please try again.'));
        }),
    );
  } else
    $$('[data-sl]').forEach(
      b =>
        (b.onclick = () => {
          const p2 = portalGet(),
            a = p2.acc.find(x => x.id === user.id);
          a.slots = a.slots || [];
          const k = b.dataset.sl,
            i = a.slots.indexOf(k);
          if (i >= 0) a.slots.splice(i, 1);
          else a.slots.push(k);
          portalSet(p2);
          b.classList.toggle('on');
          b.setAttribute('aria-pressed', b.classList.contains('on'));
        }),
    );
  const who = $('#vwho');
  if (!who) return;
  const fillSl = () => {
    const v = who.value,
      box = $('#vsl');
    if (v === 'x') {
      box.innerHTML = `<div class="row" style="gap:10px"><label class="stack" style="gap:4px;flex:1"><b class="small">Therapist name</b><input class="in" id="vxn"></label><label class="stack" style="gap:4px;min-width:0"><b class="small">Date and time</b><input class="in" id="vxt" type="datetime-local"></label></div>`;
    } else {
      const acc = pt.acc.find(a => 'a:' + a.id === v),
        sl = nextSlots(acc);
      box.innerHTML = sl.length
        ? `<label class="stack" style="gap:4px"><b class="small">Pick a time</b><select class="in" id="vts">${sl.map(([t]) => `<option value="${t}">${new Date(t).toLocaleString(dateLang(), { weekday: 'long', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</option>`).join('')}</select></label>`
        : '<p class="muted">This therapist has not shared any times yet. Choose "Someone else" to pick your own time.</p>';
    }
  };
  who.onchange = fillSl;
  fillSl();
  $('#vbook').onclick = () => {
    const m = $('#vm');
    m.hidden = false;
    m.className = 'gr-tip';
    let when,
      name,
      accId = '';
    if (who.value === 'x') {
      name = ($('#vxn') || {}).value;
      const dt = ($('#vxt') || {}).value;
      if (!name || !dt) {
        m.textContent = 'Add a name, date and time.';
        return;
      }
      when = new Date(dt).getTime();
    } else {
      const ts = $('#vts');
      if (!ts) {
        m.textContent = 'Pick a time first.';
        return;
      }
      when = +ts.value;
      const acc = pt.acc.find(a => 'a:' + a.id === who.value);
      name = acc.name;
      accId = acc.id;
    }
    if (when < Date.now()) {
      m.textContent = 'Please pick a time in the future.';
      return;
    }
    const mo = (document.querySelector('input[name=vm]:checked') || {}).value,
      nt = $('#vnote').value.trim();
    if (cloudCare()) {
      $('#vbook').disabled = true;
      CLOUD.sb
        .from('appointments')
        .insert({
          child_id: P.kid,
          family_id: UID,
          starts_at: new Date(when).toISOString(),
          therapist_user_id: accId || null,
          therapist_name: name,
          mode: mo === 'online' ? 'online' : 'person',
          note: nt,
          booked_by_name: user.name || '',
        })
        .select('id')
        .single()
        .then(r => {
          $('#vbook').disabled = false;
          if (r.error) {
            m.textContent = /duplicate|unique/i.test(r.error.message)
              ? tr('That time was just booked. Please pick another.')
              : kindError(r.error);
            return;
          }
          cloudInvoke('checkup', { appointment_id: r.data.id, action: 'booked' }).catch(() => {});
          toast(tr('Check-up booked'));
          cloudRefreshCare();
        });
      return;
    }
    (G.appts = G.appts || []).push({ when, who: name, accId, mode: mo, note: nt, by: user.name });
    save();
    toast('Check-up booked');
    careDraw();
  };
}
