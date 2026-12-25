import { emailGate } from '../account/sign-in.js';
import { careDraw } from './overview.js';
import { lock, recovery, salt as newSalt } from '../../features/care/pin';
import { ROLES, careLock, portalGet, portalSet, rnd } from './portal.js';
import { careAcc, cloudCare } from '../cloud/care.js';
import { bindTeamCloud } from '../cloud/invites.js';
import { $, $$, esc } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { tr } from '../i18n/translate.js';

const TM_HINT = {
  parent: 'Another parent or carer gets the same full portal as you.',
  teacher: 'Can see progress, strengths and reports, and add shared notes.',
  therapist: 'Can see progress and strengths, add notes and offer check-up times.',
};

export function tmPick(b) {
  $$('#tmr .cg-a').forEach(x => {
    x.classList.toggle('on', x === b);
    x.setAttribute('aria-checked', x === b);
  });
  const h = $('#tmrh');
  if (h) h.textContent = TM_HINT[b.dataset.r] || '';
}

export function teamHTML(user) {
  const pt = careAcc(),
    cl = cloudCare();
  return `<section class="gr-sec"><div class="gr-sh"><span class="gr-n">1</span><div><h3>Care team</h3><p class="muted small">${cl ? tr('Everyone here signs in with their own email.') : 'Everyone here has their own PIN.'}</p></div></div>${pt.acc.map(a => `<div class="vs-r"><span class="vs-d" aria-hidden="true">${ic(ROLES.find(r => r[0] === a.role)[2], 20)}</span><div><b>${esc(a.name)}</b><small>${ROLES.find(r => r[0] === a.role)[1]}${a.me ? ' · ' + tr('You') : ''}${a.email ? ' · ' + esc(a.email) : ''}</small></div>${user.role === 'parent' && a.id !== user.id && !a.owner && !a.me && a !== pt.acc[0] ? `<button class="btn sm ghost" data-rm="${a.id}">Remove</button>` : ''}</div>`).join('')}${cl && pt.invites && pt.invites.length ? pt.invites.map(i => `<div class="vs-r"><span class="vs-d" aria-hidden="true">${ic('chat', 18)}</span><div><b>${esc(i.name || i.email)}</b><small>${(ROLES.find(r => r[0] === i.role) || [0, i.role])[1]} · ${tr('Invited')}${i.name ? ' · ' + esc(i.email) : ''}</small></div>${user.role === 'parent' ? `<button class="btn sm ghost" data-cpinv="${esc(i.token)}">${tr('Copy link')}</button><button class="btn sm ghost" data-rminv="${esc(i.id)}">${tr('Cancel')}</button>` : ''}</div>`).join('') : ''}</section>
  ${user.role === 'parent' ? `<section class="gr-sec"><div class="gr-sh"><span class="gr-n">2</span><div><h3>Add someone to the Care Circle</h3></div></div><label class="stack" style="gap:4px"><b class="small">Name</b><input class="in" id="tmn"></label><div class="cg-who" id="tmr" role="radiogroup" aria-label="Who are they?">${ROLES.map((r, i) => `<button type="button" class="cg-a ${i === 0 ? 'on' : ''}" role="radio" aria-checked="${i === 0}" data-r="${r[0]}"><span>${ic(r[2], 20)}</span><b>${r[1]}</b></button>`).join('')}</div><p class="tm-hint" id="tmrh" aria-live="polite">${TM_HINT.parent}</p><label class="stack" style="gap:4px"><b class="small">Email</b><input class="in" id="tme" type="email"></label>${cl ? `<p class="muted small" style="margin:0">${tr('We email them a link to join. They sign in with their own email, so no PIN is needed.')}</p>` : `<label class="stack" style="gap:4px"><b class="small">Give them a 4-digit PIN</b><input class="in" id="tmp" type="password" inputmode="numeric" maxlength="4"></label>`}<p class="gr-tip" id="tmm" hidden></p><button class="btn pri" id="tmadd">${cl ? tr('Send invite') : 'Add'}</button></section>` : ''}
  <section class="gr-sec"><div class="gr-sh"><span class="gr-n">!</span><div><h3>Privacy</h3></div></div><p class="muted">Care Circle data stays on this device. The portal locks itself after 15 minutes. Anyone who does not know a PIN cannot open it.</p><button class="btn" id="tmlock">${ic('out', 16)} Lock now</button></section>`;
}

export function bindTeam(user) {
  if (cloudCare()) {
    bindTeamCloud(user);
    return;
  }
  $('#tmlock').onclick = careLock;
  $$('[data-rm]').forEach(
    b =>
      (b.onclick = () => {
        const p = portalGet();
        p.acc = p.acc.filter(a => a.id !== b.dataset.rm);
        portalSet(p);
        careDraw();
      }),
  );
  if (!$('#tmadd')) return;
  let role = 'parent';
  $$('#tmr .cg-a').forEach(
    b =>
      (b.onclick = () => {
        role = b.dataset.r;
        tmPick(b);
      }),
  );
  $('#tmadd').onclick = async () => {
    const m = $('#tmm');
    m.hidden = false;
    m.className = 'gr-tip';
    const n = $('#tmn').value.trim(),
      pin = $('#tmp').value;
    if (!n) {
      m.textContent = 'Add a name.';
      return;
    }
    if ($('#tme').value.trim() && !(await emailGate($('#tme'), null, $('#tmadd')))) {
      m.textContent = 'Please check the email address, or leave it empty.';
      return;
    }
    if (!/^\d{4}$/.test(pin)) {
      m.textContent = 'The PIN needs 4 numbers.';
      return;
    }
    const salt = newSalt(),
      h = await lock(pin, salt),
      code = recovery(),
      rs = newSalt(),
      rh = await lock(code, rs),
      p = portalGet();
    p.acc.push({ id: rnd(6), name: n, role, email: $('#tme').value.trim(), salt, h, rs, rh, slots: [] });
    portalSet(p);
    m.className = 'gr-tip ok';
    m.innerHTML = 'Added. Their recovery code is <b data-notr>' + code + '</b>. Give it to them.';
    setTimeout(careDraw, 5000);
  };
}
