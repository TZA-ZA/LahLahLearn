import { NFG, nfyOffGet, nfyPush, pushEnable, pushOn } from './alerts.js';
import { careDraw } from './overview.js';
import { $, $$, esc, lsDel, lsSet, toast } from '../core/dom.js';
import { IC, ic } from '../core/icons.js';
import { save } from '../core/progress.js';
import { cur } from '../core/routes.js';
import { P } from '../core/state.js';
import { tr } from '../i18n/translate.js';
import { settingsChanged, watching } from '../../features/watch/start';

export function alertSetHTML(full = true) {
  const on = pushOn(),
    off = nfyOffGet();
  return `<section class="gr-sec al-sec"><div class="gr-sh"><span class="gr-ico">${ic('bell', 22)}</span><div><h3>Alerts</h3><p class="al-desc">Get a notification on this phone or computer when something happens. Choose which kinds you want.</p></div></div>
   <div class="al-dev"><span class="al-dot ${on ? 'on' : ''}" aria-hidden="true"></span><span>${on ? 'Alerts are on for this device.' : 'Alerts are off for this device.'}</span><button class="btn ${on ? 'ghost' : 'pri'} sm" id="alDev">${on ? 'Turn off here' : 'Turn on alerts here'}</button>${on ? '<button class="btn ghost sm" id="alTest">Send a test</button>' : ''}</div>
   <div class="al-list">${NFG.map(([k, n, i, d]) => `<label class="al-row"><span class="es-ic">${ic(i, 20)}</span><span class="al-t"><b>${n}</b><small>${d}</small></span><input type="checkbox" class="sw-in" data-alg="${k}" ${off[k] ? '' : 'checked'} aria-label="${esc(n)} alerts"></label>`).join('')}</div>
  </section>
  ${full ? safetyHTML() : ''}`;
}

/* phone numbers with country codes. Numbers are saved in full international form (+60123456789), so the call buttons work from any phone */
const CC = [
  ['MY', 'Malaysia', '60', '🇲🇾', '999', [8, 10]],
  ['SG', 'Singapore', '65', '🇸🇬', '995', [8, 8]],
  ['MM', 'Myanmar', '95', '🇲🇲', '199', [7, 10]],
  ['TH', 'Thailand', '66', '🇹🇭', '1669', [8, 9]],
  ['ID', 'Indonesia', '62', '🇮🇩', '112', [8, 12]],
  ['PH', 'Philippines', '63', '🇵🇭', '911', [9, 10]],
  ['BN', 'Brunei', '673', '🇧🇳', '991', [7, 7]],
  ['VN', 'Vietnam', '84', '🇻🇳', '115', [9, 10]],
  ['KH', 'Cambodia', '855', '🇰🇭', '119', [8, 9]],
  ['CN', 'China', '86', '🇨🇳', '120', [11, 11]],
  ['HK', 'Hong Kong', '852', '🇭🇰', '999', [8, 8]],
  ['TW', 'Taiwan', '886', '🇹🇼', '119', [9, 9]],
  ['JP', 'Japan', '81', '🇯🇵', '119', [9, 10]],
  ['KR', 'South Korea', '82', '🇰🇷', '119', [9, 10]],
  ['IN', 'India', '91', '🇮🇳', '112', [10, 10]],
  ['BD', 'Bangladesh', '880', '🇧🇩', '999', [10, 10]],
  ['PK', 'Pakistan', '92', '🇵🇰', '1122', [10, 10]],
  ['AU', 'Australia', '61', '🇦🇺', '000', [9, 9]],
  ['NZ', 'New Zealand', '64', '🇳🇿', '111', [8, 10]],
  ['GB', 'United Kingdom', '44', '🇬🇧', '999', [10, 10]],
  ['IE', 'Ireland', '353', '🇮🇪', '112', [9, 9]],
  ['US', 'United States', '1', '🇺🇸', '911', [10, 10]],
  ['CA', 'Canada', '1', '🇨🇦', '911', [10, 10]],
  ['AE', 'UAE', '971', '🇦🇪', '998', [8, 9]],
  ['SA', 'Saudi Arabia', '966', '🇸🇦', '997', [9, 9]],
  ['DE', 'Germany', '49', '🇩🇪', '112', [10, 11]],
  ['FR', 'France', '33', '🇫🇷', '112', [9, 9]],
];

const ccOf = k => CC.find(c => c[0] === k) || CC[0];

export const sfCountry = () => ccOf((P && P.safety && P.safety.cc) || 'MY');

/* turn what a parent typed into +<code><number>; returns {ok, e164, msg} */
function phoneNorm(raw, k) {
  const c = ccOf(k),
    t = String(raw || '').trim();
  if (!t) return { ok: true, e164: '' };
  let d = t.replace(/[^\d+]/g, '');
  if (d.startsWith('00')) d = '+' + d.slice(2);
  if (d.startsWith('+')) {
    const m = CC.filter(x => d.slice(1).startsWith(x[2])).sort((a, b) => b[2].length - a[2].length)[0];
    if (!m) return { ok: false, msg: 'Check the country code.' };
    const n = d.slice(1 + m[2].length);
    return n.length >= 6 && n.length <= 12
      ? { ok: true, e164: '+' + m[2] + n, cc: m[0] }
      : { ok: false, msg: 'This number looks too short or too long.' };
  }
  d = d.replace(/^0+/, '');
  if (c[2] === '60' && d.startsWith('60') && d.length >= 11) d = d.slice(2);
  const [lo, hi] = c[5];
  if (d.length < lo - 1 || d.length > hi + 1)
    return { ok: false, msg: `A ${c[1]} number usually has ${lo === hi ? lo : lo + ' to ' + hi} digits after the code.` };
  return { ok: true, e164: '+' + c[2] + d, cc: c[0] };
}

export const phoneShow = e => {
  if (!e) return '';
  const m = CC.filter(x => e.slice(1).startsWith(x[2])).sort((a, b) => b[2].length - a[2].length)[0];
  if (!m) return e;
  const n = e.slice(1 + m[2].length);
  return '+' + m[2] + ' ' + (n.length >= 8 ? n.replace(/^(\d+?)(\d{3})(\d{4})$/, '$1 $2 $3') : n);
};

export function safetyHTML() {
  const sf = (P && P.safety) || {},
    on = !!sf.on,
    cts = sf.contacts || [],
    ctry = sfCountry();
  const shown = Math.max(1, Math.min(3, cts.filter(c => c.p || c.e).length || 1));
  const row = i => {
    const c = cts[i] || {};
    return `<div class="sx-c swp-c${i < shown ? '' : ' sx-hide'}" data-sxc="${i}">
     <input class="in sx-name" data-ctn="${i}" placeholder="${['Mum', 'Dad', 'Grandma'][i]}" value="${esc(c.n || '')}" aria-label="Contact ${i + 1} name">
     <div class="sx-ph"><select class="in sx-cc" data-ctc="${i}" aria-label="Contact ${i + 1} country code">${CC.map(x => `<option value="${x[0]}"${x[0] === (c.cc || ctry[0]) ? ' selected' : ''}>+${x[2]}</option>`).join('')}</select>
      <input class="in" data-ctp="${i}" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="${ctry[0] === 'MY' ? '12 345 6789' : 'Phone number'}" value="${esc(
        c.p
          ? c.p.replace(/^\+(\d+)/, (m, d) => {
              const x = ccOf(c.cc || ctry[0]);
              return d.startsWith(x[2]) ? d.slice(x[2].length) : m;
            })
          : '',
      )}" aria-label="Contact ${i + 1} phone"></div>
     <input class="in sx-mail" data-cte="${i}" type="email" placeholder="Email (optional)" value="${esc(c.e || '')}" aria-label="Contact ${i + 1} email">
     <small class="sf-err" data-cterr="${i}" aria-live="polite"></small></div>`;
  };
  const sens = SW_HINT[sf.sens] ? sf.sens : 'normal',
    SN = [
      ['gentle', 'Fewer alerts'],
      ['normal', 'Balanced'],
      ['careful', 'Catch more'],
    ];
  const camOk = !!sf.cam,
    camT = CAM[sf.cam === 2 ? 2 : sf.cam ? 1 : 0],
    live = watching();
  return `<section class="sx" id="swSec" aria-labelledby="swH">
   <div class="sx-top swp-hero ${on ? 'on' : ''}"><span class="sx-ic" aria-hidden="true">${ic('shield', 26)}</span><div><h3 id="swH">Safety watch</h3><p>If your child falls, lies still or slumps over, it asks if they are okay, then alerts you.</p></div>
    <label class="sx-sw"><input type="checkbox" id="swOn" ${on ? 'checked' : ''} aria-label="Safety watch"><span class="sf-tg" aria-hidden="true"></span><b id="swPill">${on ? 'On' : 'Off'}</b></label>
    <ul class="sx-facts">
     <li><span class="sx-fi">${ic('user', 16)}</span><span><b>33</b> body points</span></li>
     <li><span class="sx-fi">${ic('eye', 16)}</span><span>Up to <b>12</b> checks a second</span></li>
     <li class="${camOk ? 'ok' : 'todo'}"><span class="sx-fi">${ic(camOk ? 'check' : 'cam', 16)}</span><span>${camT}</span></li>
     ${on ? `<li class="${live ? 'ok' : ''}"><span class="sx-fi">${ic(live ? 'check' : 'shield', 16)}</span><span>${live ? 'Watching now' : 'Starts on the child screens'}</span></li>` : ''}
    </ul></div>
   <div class="sx-box"><h4>How it works</h4>
    <ol class="sx-steps">
     <li><b>1</b><div><strong>Watches</strong><span>Reads 33 points from head to feet, in the picture and in depth, to spot a fall, lying still or slumping over.</span></div></li>
     <li><b>2</b><div><strong>Asks</strong><span>Your child sees “Are you okay?” for 20 seconds. Getting up and moving about counts as an answer.</span></div></li>
     <li><b>3</b><div><strong>Alerts</strong><span>No answer, or a tap on Help, and the people below are told. With the microphone helper on, crying after a fall is told at once.</span></div></li>
    </ol></div>
   <div class="sx-box"><h4>How sensitive</h4>
    <div class="sx-seg" role="radiogroup" aria-label="How sensitive">${SN.map(([k, l]) => `<button type="button" role="radio" aria-checked="${k === sens}" class="${k === sens ? 'on' : ''}" data-sxs="${k}">${l}</button>`).join('')}</div>
    <p class="sx-hint" id="sxSensT">${SW_HINT[sens]}</p>
    <label class="sx-away"><span><b>Tell me when my child leaves the picture</b><small>A fall outside the picture cannot be seen. This helps you notice.</small></span><select class="in" id="swAway">${AWAY.map(([v, l]) => `<option value="${v}"${v === (sf.away || 0) ? ' selected' : ''}>${l}</option>`).join('')}</select></label></div>
   <div class="sx-box"><h4>Who should we alert?</h4>
    <div class="sx-list">${[0, 1, 2].map(row).join('')}</div>
    ${shown < 3 ? `<button class="sx-add" id="sxAdd" type="button">+ Add another person</button>` : ''}</div>
   <div class="sx-act"><button class="btn pri" id="swSave">Save</button><div class="sx-tools"><button class="sx-tool" id="swCam" type="button"><span class="sx-ti" aria-hidden="true">${ic('cam', 20)}</span><span class="sx-tt"><b>Check the camera</b><small>See if the whole body fits</small></span></button><button class="sx-tool" id="swTry" type="button"><span class="sx-ti" aria-hidden="true">${ic('bell', 20)}</span><span class="sx-tt"><b>Preview the alert</b><small>What your child will see</small></span></button></div></div>
   <p class="small" id="swMsg" role="status" aria-live="polite" style="margin:0"></p>
   <p class="sx-note">Video stays on this device and is never recorded. It can miss a fall, so it does not replace a grown-up nearby. Emergency: ${ctry[4]}.</p>
  </section>`;
}

const SW_HINT = {
  gentle: 'Asks only after a clear fall, or after 70 seconds lying still.',
  normal: 'Asks after a fall, or after 45 seconds lying still.',
  careful: 'Asks after smaller falls too, or after 30 seconds lying still.',
};
const CAM = ['Camera not checked yet', 'Camera sees the whole body', 'Camera sees the upper body only'];
const AWAY = [
  [0, 'Never'],
  [60, 'After 1 minute'],
  [180, 'After 3 minutes'],
  [300, 'After 5 minutes'],
];

export function alertSetBind(sec, redo) {
  const d = $('#alDev', sec);
  if (d)
    d.onclick = async () => {
      if (pushOn()) {
        lsDel('ll.push');
        toast('Alerts are off for this device.');
      } else if (await pushEnable()) toast('Alerts are on for this device.');
      redo();
    };
  const t = $('#alTest', sec);
  if (t)
    t.onclick = () => {
      const n = {
        id: 'test' + Date.now(),
        t: Date.now(),
        k: 'danger',
        m: 'This is a test alert from LahLahLearn. Real alerts look like this.',
      };
      nfyPush(n, P && P.name);
    };
  $$('[data-alg]', sec).forEach(
    c =>
      (c.onchange = () => {
        const o = nfyOffGet();
        if (c.checked) delete o[c.dataset.alg];
        else o[c.dataset.alg] = true;
        lsSet('ll.nfyOff', JSON.stringify(o));
      }),
  );
  const tr2 = $('#swTry', sec);
  if (tr2) tr2.onclick = () => import('../../features/watch/safety').then(m => m.ask('fall', true));
  const cm = $('#swCam', sec);
  if (cm)
    cm.onclick = () =>
      import('../../features/watch/CameraCheck').then(m =>
        m.openCheck(() => {
          // only the small sign changes, so names and numbers that were just typed stay where they are
          const li = $('.sx-facts .todo', sec);
          if (!li || !(P.safety && P.safety.cam)) return;
          li.className = 'ok';
          li.innerHTML = `<span class="sx-fi">${ic('check', 16)}</span><span>${tr(CAM[P.safety.cam === 2 ? 2 : 1])}</span>`;
        }),
      );
  $$('[data-sxs]', sec).forEach(
    b =>
      (b.onclick = () => {
        $$('[data-sxs]', sec).forEach(x => {
          const on = x === b;
          x.classList.toggle('on', on);
          x.setAttribute('aria-checked', on);
        });
        const t = $('#sxSensT', sec);
        if (t) t.textContent = tr(SW_HINT[b.dataset.sxs]);
      }),
  );
  const ad = $('#sxAdd', sec);
  if (ad)
    ad.onclick = () => {
      const h = $('.sx-c.sx-hide', sec);
      if (h) {
        h.classList.remove('sx-hide');
        const f = h.querySelector('input');
        if (f) f.focus();
      }
      if (!$('.sx-c.sx-hide', sec)) ad.remove();
    };
  const so = $('#swOn', sec);
  if (so)
    so.onchange = () => {
      const h = $('.swp-hero', sec);
      if (h) h.classList.toggle('on', so.checked);
      const pl = $('#swPill', sec);
      if (pl) pl.textContent = so.checked ? 'On' : 'Off';
    };
  $$('[data-ctn]', sec).forEach(
    x =>
      (x.oninput = () => {
        const a = x.closest('.swp-c').querySelector('.swp-av');
        if (a) a.innerHTML = x.value.trim() ? esc(x.value.trim()[0].toUpperCase()) : ic('user', 20);
      }),
  );
  $$('.swp-c', sec).forEach(
    c =>
      (c.oninput = () =>
        c.classList.toggle(
          'has',
          [...c.querySelectorAll('[data-ctp],[data-cte]')].some(x => x.value.trim()),
        )),
  );
  const cty = $('#swCty', sec);
  if (cty)
    cty.onchange = () => {
      $$('[data-ctc]', sec).forEach(x => {
        const i = x.dataset.ctc;
        if (!$(`[data-ctp="${i}"]`, sec).value.trim()) x.value = cty.value;
      });
    };
  $$('[data-ctp]', sec).forEach(
    x =>
      (x.onblur = () => {
        const i = x.dataset.ctp,
          r = phoneNorm(x.value, $(`[data-ctc="${i}"]`, sec).value),
          er = $(`[data-cterr="${i}"]`, sec);
        if (er) er.textContent = r.ok ? (r.e164 ? '✓ ' + phoneShow(r.e164) : '') : tr(r.msg);
        x.classList.toggle('bad', !r.ok);
      }),
  );
  const sv = $('#swSave', sec);
  if (sv)
    sv.onclick = () => {
      let bad = 0;
      const cts = [0, 1, 2]
        .map(i => {
          const k = $(`[data-ctc="${i}"]`, sec).value,
            r = phoneNorm($(`[data-ctp="${i}"]`, sec).value, k),
            er = $(`[data-cterr="${i}"]`, sec);
          if (!r.ok) {
            bad++;
            if (er) er.textContent = tr(r.msg);
          }
          const em = $(`[data-cte="${i}"]`, sec).value.trim().slice(0, 120),
            emOk = !em || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em);
          if (!emOk) {
            bad++;
            if (er) er.textContent = tr('Check the email address.');
          }
          return { n: $(`[data-ctn="${i}"]`, sec).value.trim().slice(0, 40), p: r.ok ? r.e164 : '', cc: r.cc || k, e: emOk ? em : '' };
        })
        .filter(c => c.p || c.e);
      if (bad) {
        $('#swMsg', sec).textContent = tr('Please fix the highlighted contact, then save again.');
        return;
      }
      const sxs = $('[data-sxs].on', sec);
      P.safety = Object.assign({}, P.safety, {
        on: $('#swOn', sec).checked,
        contacts: cts,
        cc: cty ? cty.value : 'MY',
        sens: sxs ? sxs.dataset.sxs : 'normal',
        away: Number($('#swAway', sec).value) || 0,
      });
      save(true);
      $('#swMsg', sec).textContent = P.safety.on
        ? cts.length
          ? 'Saved. Safety watch is on.'
          : 'Saved. Add at least one phone number so help can be called.'
        : 'Saved. Safety watch is off.';
      settingsChanged();
      setTimeout(() => {
        try {
          (typeof careDraw === 'function' && cur === 'care' ? careDraw : () => {})();
        } catch (e) {}
      }, 900);
    };
}

export function init() {
  Object.assign(IC, {
    eye: 'M2 12s3.600-7 10-7 10 7 10 7-3.600 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z',
    cam: 'M3 7h4l2-3h6l2 3h4v13H3zM12 17a4 4 0 100-8 4 4 0 000 8z',
  });
}
