import { OB, PREFS } from './onboarding.js';
import { setAccount } from './profile.js';
import { KIDS, KID_MAX } from '../billing/prices.js';
import { alertSetBind, alertSetHTML, safetyHTML } from '../care/alert-settings.js';
import { bindSettings, settingsHTML } from '../care/settings.js';
import { BUDDIES, BUD_NEED, budOpen, budStars, buddy, buddySVG, setBuddyPref } from '../core/buddy.js';
import { $, $$, esc, lsSet, toast } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { save } from '../core/progress.js';
import { go } from '../core/router.js';
import { R, cur } from '../core/routes.js';
import { mkSeg, segPill } from '../core/segments.js';
import { P } from '../core/state.js';
import { STYLES, applyA11y, applySat, isDark, satVal, setStyle, setTheme, styleKey } from '../core/theme.js';
import { ageLabel, kidAdd, kidBud, kidRemove, kidSwitch, kidsSync } from '../family/children.js';
import { lbPush } from '../family/stars.js';
import { intNames } from '../grow/scenes.js';
import { namesBind, namesHTML } from '../grow/story-names.js';
import { LANGS } from '../i18n/langs.js';
import { LANG, setLang, tr } from '../i18n/translate.js';
import { tilesMode } from '../learn/topic-icons.js';
import { aiCfg, aiReady, aiSave } from '../pip/config.js';
import { planName } from '../pip/credits.js';
import { aiSetBind, aiSetHTML } from '../pip/model-settings.js';
import { ownAllowed, ownNames } from '../pip/services.js';
import { sfxPop, uiSndOn } from '../sound/effects.js';
import { musOn, musSync } from '../sound/music.js';
import { VOX, VOXL, voxGet, voxSave } from '../voice/config.js';
import { voxSpeak } from '../voice/engines.js';
import { device, fits, liveChosen, liveState, watchLive, wish } from '../../features/live/live';
import { hear } from '../voice/say.js';
import { WTIME, wtMode } from '../world3d/palette.js';

export let CONFIRM = '';

export let setTab = 'comfort';

const SETTABS = [
  ['comfort', 'Comfort'],
  ['time', 'Time and alerts'],
  ['safety', 'Safety watch'],
  ['kids', 'Children'],
  ['helpers', 'Helpers'],
  ['learn', 'Learning'],
  ['offline', 'Offline'],
  ['account', 'Account'],
];

function setSafety(box) {
  box.innerHTML = safetyHTML();
  alertSetBind(box, () => (SET_REDRAW || R.profile)());
}

/* one settings panel, used on the Settings page and inside Care Circle, so both always show the same thing */
export let SET_REDRAW = null;

function setTime(box) {
  const u = { role: 'parent' };
  box.innerHTML =
    settingsHTML(u).replace(/<button class="btn" data-go="profile">All settings[\s\S]*?<\/button>/, '') + alertSetHTML(false) + aiSetHTML();
  bindSettings(u);
  alertSetBind(box, () => (SET_REDRAW || R.profile)());
  aiSetBind(box);
}

export function settingsPanel(host, redraw) {
  SET_REDRAW = redraw;
  host.innerHTML =
    mkSeg('setseg', SETTABS, setTab).replace(/data-k=/g, 'data-st=') + '<div id="setbody" class="stack" style="gap:14px"></div>';
  const sg = $('#setseg', host);
  segPill(sg);
  $$('button', sg).forEach(
    b =>
      (b.onclick = () => {
        setTab = b.dataset.st;
        CONFIRM = '';
        redraw();
      }),
  );
  ({
    comfort: setComfort,
    time: setTime,
    safety: setSafety,
    kids: setKids,
    helpers: setHelpers,
    learn: setLearn,
    offline: setOffline,
    account: setAccount,
  })[setTab]($('#setbody', host));
}

function setHelpers(box) {
  import('../../features/watch/LiveCheck').then(m => box.isConnected && m.show(box));
}

function setOffline(box) {
  import('../../features/offline/OfflineTab').then(m => box.isConnected && m.show(box));
}

function pageHelpers() {
  setTab = 'helpers';
  go('profile');
}

/* names, sums and answers that nobody could record are said in Pip's own voice too, made on this device */
const liveOn = () => fits(wish(), device()) || wish() === 'on';
function liveText() {
  const s = liveState();
  if (!liveOn()) return 'The voice of this device reads those.';
  if (s.step === 'loading') return tr('Loading…') + ` ${Math.round(s.part * 100)}%`;
  return {
    ready: 'Ready on this device.',
    slow: 'This device is too slow for it. Its own voice helps out.',
    failed: 'It could not be loaded. Please check the internet connection.',
    off: 'It loads the first time it is needed.',
  }[s.step];
}
function liveRow() {
  const on = liveOn();
  return `<button class="card flat row" style="flex-wrap:nowrap;justify-content:space-between;text-align:left;padding:14px 18px" id="voxLive" role="switch" aria-checked="${on}"><span class="stack" style="gap:2px"><b>Say names, sums and new answers in this voice too</b><span class="muted small">Made on this device, nothing is sent anywhere. The files are about 150 MB and load once.</span><span class="small" id="voxLiveIs" role="status">${liveText()}</span></span><i class="sw ${on ? 'on' : ''}"></i></button>`;
}

function voxCard() {
  const v = voxGet(),
    e = v.engine,
    c = v[e],
    kv = v.kokoro.voice,
    opt = (arr, cur) => arr.map(([k, l]) => `<option value="${esc(k)}" ${k === cur ? 'selected' : ''}>${esc(l)}</option>`).join('');
  const fld = (f, l, html) => `<label class="stack" style="gap:4px"><span class="small muted"><b>${l}</b></span>${html}</label>`;
  const inp = (f, type, ph, list) =>
    `<input class="in" data-vf="${f}" type="${type}" value="${esc(c[f] || '')}" placeholder="${ph}" autocomplete="off" spellcheck="false" ${list ? 'list="vxl"' : ''}>`;
  const sel = (f, arr) => `<select class="in" data-vf="${f}">${opt(arr, c[f])}</select>`;
  const girl = e === 'kokoro' && kv === 'af_heart',
    boy = e === 'kokoro' && kv === 'am_puck',
    dev = e === 'device',
    adv = !(girl || boy || dev);
  const face = k =>
    k === 'girl'
      ? `<svg viewBox="0 0 64 64" width="58" height="58" aria-hidden="true"><circle cx="14" cy="26" r="9" fill="#e08a4b"/><circle cx="50" cy="26" r="9" fill="#e08a4b"/><circle cx="32" cy="34" r="22" fill="#ffd9b8"/><path d="M10 30C10 12 54 12 54 30 46 22 18 22 10 30z" fill="#e08a4b"/><circle cx="24" cy="36" r="2.6" fill="#3b2a1a"/><circle cx="40" cy="36" r="2.6" fill="#3b2a1a"/><path d="M24 44q8 8 16 0" stroke="#3b2a1a" stroke-width="2.6" fill="none" stroke-linecap="round"/><circle cx="19" cy="42" r="3.2" fill="#ff9aa8" opacity=".7"/><circle cx="45" cy="42" r="3.2" fill="#ff9aa8" opacity=".7"/></svg>`
      : k === 'boy'
        ? `<svg viewBox="0 0 64 64" width="58" height="58" aria-hidden="true"><circle cx="32" cy="34" r="22" fill="#ffd9b8"/><path d="M10 30C8 8 56 8 54 30 48 20 16 20 10 30z" fill="#6b4a2f"/><path d="M26 12q6-10 14 0z" fill="#6b4a2f"/><circle cx="24" cy="36" r="2.6" fill="#3b2a1a"/><circle cx="40" cy="36" r="2.6" fill="#3b2a1a"/><path d="M24 44q8 8 16 0" stroke="#3b2a1a" stroke-width="2.6" fill="none" stroke-linecap="round"/><circle cx="19" cy="42" r="3.2" fill="#ff9aa8" opacity=".7"/><circle cx="45" cy="42" r="3.2" fill="#ff9aa8" opacity=".7"/></svg>`
        : `<span class="x3ico" style="width:58px;height:58px;border-radius:50%;color:var(--brand)">${ic('vol', 26)}</span>`;
  const tile = (k, on, n, d) =>
    `<button class="bpick ${on ? 'on' : ''}" data-vq="${k}" aria-pressed="${on}">${face(k)}<b>${n}</b><span class="muted small">${d}</span></button>`;
  let body = '';
  if (e === 'eleven')
    body =
      fld('key', 'ElevenLabs API key', inp('key', 'password', 'xi-api-key')) +
      fld(
        'voice',
        'Voice',
        inp('voice', 'text', 'Voice ID', 1) +
          `<datalist id="vxl">${VOXL.eleven.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</datalist>`,
      ) +
      fld('model', 'Model', inp('model', 'text', 'eleven_multilingual_v2'));
  else if (e === 'google')
    body = fld('key', 'Google Cloud API key', inp('key', 'password', 'AIza…')) + fld('voice', 'Voice', sel('voice', VOXL.google));
  else if (e === 'gemini')
    body =
      fld('key', 'Gemini API key', inp('key', 'password', 'AIza…')) +
      fld('voice', 'Voice', sel('voice', VOXL.gemini)) +
      fld('model', 'Model', inp('model', 'text', 'gemini-2.5-flash-preview-tts'));
  else if (e === 'azure')
    body =
      fld('key', 'Azure Speech key', inp('key', 'password', 'Speech resource key')) +
      fld('region', 'Region', inp('region', 'text', 'eastus')) +
      fld('voice', 'Voice', sel('voice', VOXL.azure));
  else if (e === 'device') {
    const vs = ('speechSynthesis' in window ? speechSynthesis.getVoices() : []).filter(x => /^en/i.test(x.lang));
    body = fld(
      'voice',
      'Device voice',
      `<select class="in" data-vf="voice"><option value="">Default for this device</option>${vs.map(x => `<option value="${esc(x.voiceURI)}" ${x.voiceURI === c.voice ? 'selected' : ''}>${esc(x.name)} (${esc(x.lang)})</option>`).join('')}</select>`,
    );
  }
  const more = Object.keys(VOX).filter(k => !['device', 'kokoro'].includes(k));
  return `<div class="card stack" style="gap:14px"><div class="stack" style="gap:2px"><b>Voice</b><span class="muted small">Used whenever the app reads aloud: questions, feelings, hand signs and your buddy.</span><span class="muted small">All these voices are made by a computer. Nobody is speaking live.</span></div>
   <div class="g3" style="gap:10px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr))">${tile('girl', girl, 'Happy girl', 'Soft and warm')}${tile('boy', boy, 'Happy boy', 'Bright and playful')}${tile('device', dev, 'Device voice', 'Built in, works offline')}</div>
   ${girl || boy ? liveRow() : ''}
   <div class="row" style="gap:10px"><button class="btn sm" id="voxTest">${ic('vol', 16)} Test this voice</button><span class="muted small" id="voxMsg" role="status"></span></div>
   <details class="vxadv" ${adv ? 'open' : ''}><summary class="small"><b>More voices</b> <span class="muted">(other voices and online services)</span></summary>
    <div class="stack" style="gap:12px;margin-top:12px"><div class="g3" style="gap:10px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr))">${more.map(k => `<button class="bpick ${e === k ? 'on' : ''}" data-vox="${k}" aria-pressed="${e === k}" style="padding:12px 10px"><b>${VOX[k].n}</b><span class="muted small">${VOX[k].d}</span></button>`).join('')}</div>
    <div class="stack" style="gap:10px;max-width:520px">${body}</div>
    ${e !== 'device' && e !== 'kokoro' && c.key ? '<div><button class="btn sm ghost" id="voxForget">Forget key</button></div>' : ''}
    ${e === 'device' || e === 'kokoro' ? '' : '<p class="muted small">Your key is stored on this device only and is never saved to your account. Anyone who can use this browser could read it, so use a key that is limited to text-to-speech and has a spending cap. If a service blocks calls from web pages, the app falls back to the device voice.</p>'}</div></details></div>`;
}

function voxMsgErr(e) {
  const m = String((e && e.message) || 'That did not work');
  return /fetch|NetworkError|Load failed/i.test(m)
    ? 'Could not reach the service. Check the key, or the service may block calls from web pages.'
    : m;
}

function voxBind(box) {
  $$('[data-vq]', box).forEach(
    b =>
      (b.onclick = () => {
        const o = voxGet(),
          q = b.dataset.vq;
        if (q === 'device') o.engine = 'device';
        else {
          o.engine = 'kokoro';
          o.kokoro.voice = q === 'girl' ? 'af_heart' : 'am_puck';
        }
        voxSave(o);
        setComfort(box);
      }),
  );
  $$('[data-vox]', box).forEach(
    b =>
      (b.onclick = () => {
        const o = voxGet();
        o.engine = b.dataset.vox;
        voxSave(o);
        setComfort(box);
      }),
  );
  $$('[data-vf]', box).forEach(
    i =>
      (i.onchange = () => {
        const o = voxGet();
        o[o.engine][i.dataset.vf] = i.value.trim();
        voxSave(o);
        if (i.dataset.vf === 'key') setComfort(box);
      }),
  );
  const own = $('#voxLive', box);
  if (own) {
    own.onclick = () => {
      const o = voxGet();
      o.kokoro.live = liveOn() ? 'off' : 'on';
      voxSave(o);
      liveChosen();
      setComfort(box);
    };
    const off = watchLive(() => {
      const el = $('#voxLiveIs', box);
      if (!el || !el.isConnected) return off();
      el.textContent = tr(liveText());
    });
  }
  const t = $('#voxTest', box);
  if (t)
    t.onclick = async () => {
      const m = $('#voxMsg', box);
      const text = 'Hello! I am your learning buddy. Let us play and learn together.';
      if (['kokoro', 'device'].includes(voxGet().engine)) return hear(text);
      m.textContent = 'Loading…';
      t.disabled = true;
      try {
        await voxSpeak(text, true);
        m.textContent = 'Playing';
      } catch (e) {
        m.textContent = voxMsgErr(e);
      }
      t.disabled = false;
    };
  const f = $('#voxForget', box);
  if (f)
    f.onclick = () => {
      const o = voxGet();
      o[o.engine].key = '';
      voxSave(o);
      setComfort(box);
      toast('Key removed from this device');
    };
}

function setComfort(box) {
  const sw = (k, l, d) =>
    `<button class="card flat row" style="flex-wrap:nowrap;justify-content:space-between;text-align:left;padding:14px 18px" data-pref="${k}" role="switch" aria-checked="${!!P.prefs[k]}"><span class="stack"><b>${l}</b><span class="muted small">${d}</span></span><i class="sw ${P.prefs[k] ? 'on' : ''}"></i></button>`;
  const bd = buddy();
  const sk0 = styleKey();
  box.innerHTML = `<div class="card stack" style="gap:12px"><b>Language</b><span class="muted small">Choose the language for buttons, menus and pages.</span><div class="g3" style="gap:10px;grid-template-columns:repeat(auto-fit,minmax(140px,1fr))" data-notr>${LANGS.map(([k, n, e, s]) => `<button class="bpick ${LANG === k ? 'on' : ''}" data-lang="${k}" aria-pressed="${LANG === k}" lang="${k === 'zh' ? 'zh-Hans' : k}"><b style="font-size:1.5rem">${s}</b><b>${n}</b></button>`).join('')}</div></div>
   <div class="card stack" style="gap:12px"><b>Style</b><div class="g4" style="gap:10px;grid-template-columns:repeat(auto-fit,minmax(140px,1fr))">${STYLES.map(([k, n, d, c]) => `<button class="bpick ${sk0 === k ? 'on' : ''}" data-style="${k}" aria-pressed="${sk0 === k}"><span class="swa big">${c.map(x => `<i style="background:${x}"></i>`).join('')}</span><b>${n}</b><span class="muted small">${d}</span></button>`).join('')}</div></div>
   <div class="card stack" style="gap:12px"><b>Your buddy</b><div class="g3" style="gap:10px">${BUDDIES.map(([k, n, d]) => {
     const op = budOpen(k);
     return `<button class="bpick ${bd === k ? 'on' : ''} ${op ? '' : 'lk'}" data-buddy="${k}" aria-pressed="${bd === k}" ${op ? '' : 'aria-disabled="true"'}><span class="lkw">${buddySVG(k, 84)}${op ? '' : '<span class="lkb" aria-hidden="true">' + ic('lock', 22) + '</span>'}</span><b>${n}</b><span class="muted small">${op ? d : 'Unlocks at ' + BUD_NEED[k] + ' stars (' + Math.min(budStars(), BUD_NEED[k]) + '/' + BUD_NEED[k] + ')'}</span></button>`;
   }).join('')}</div></div>
   <div class="card stack" style="gap:12px"><div class="row between"><b>Click sounds</b><div class="mini-seg"><button data-uisnd="1" class="${uiSndOn() ? 'on' : ''}">On</button><button data-uisnd="0" class="${uiSndOn() ? '' : 'on'}">Off</button></div></div><span class="muted small">Soft pops when you tap buttons.</span></div>
   <div class="card stack" style="gap:12px"><div class="row between"><b>Background music</b><div class="mini-seg"><button data-music="1" class="${musOn() ? 'on' : ''}">On</button><button data-music="0" class="${musOn() ? '' : 'on'}">Off</button></div></div><span class="muted small">Plays softly while you use the app. It pauses for lessons, voices and My World.</span></div>
   <div class="card stack" style="gap:12px"><b>Play tiles</b><div class="g3" style="gap:10px;grid-template-columns:repeat(auto-fit,minmax(160px,1fr))">${[
     ['story', 'Storybook scenes', 'A little painted scene for each place'],
     ['game', 'Game buttons', 'Big glossy buttons with your buddy'],
   ]
     .map(
       ([k, n, d]) =>
         `<button class="bpick ${tilesMode() === k ? 'on' : ''}" data-tiles="${k}" aria-pressed="${tilesMode() === k}"><b>${n}</b><span class="muted small">${d}</span></button>`,
     )
     .join('')}</div></div>
   ${voxCard()}
   <div class="card stack" style="gap:14px"><div class="row between"><b>My World time</b><div class="mini-seg">${WTIME.map(x => `<button data-wt="${x[0]}" class="${wtMode() === x[0] ? 'on' : ''}">${x[1]}</button>`).join('')}</div></div><p class="muted small">Auto follows the time where you are. Or pick day, sunset or night.</p></div>
   <div class="card stack" style="gap:12px"><div class="row between"><b>Colour intensity</b><span class="tn" id="satv" style="font-weight:700">${satVal(P.prefs)}%</span></div><input type="range" id="satr" min="20" max="200" step="5" value="${satVal(P.prefs)}" aria-label="Colour intensity" style="width:100%;accent-color:var(--brand)"><div class="row between muted small"><span>Calmer</span><button class="btn ghost sm" id="satz">Reset to normal</button><span>Brighter</span></div><span class="muted small">Slide to make colours gentler or brighter. Applies to every page.</span></div>
   <div class="card stack" style="gap:14px"><div class="row between"><b>Colour theme</b><div class="mini-seg"><button data-th="light" class="${isDark() ? '' : 'on'}">Light</button><button data-th="dark" class="${isDark() ? 'on' : ''}">Dark</button></div></div></div>
   <div class="card stack" style="gap:12px" id="aicard"><b>My Talking Pip: AI brain</b><span class="muted small">Add your AI key so Pip can really chat, teach and explain things back. Stays on this device only. Leave blank and Pip still works with gentle practice answers.</span>
    <label class="stack" style="gap:4px"><span class="muted small">API URL</span><input id="aiurl" class="in" placeholder="https://api.example.com/v1/chat/completions" value="${esc(aiCfg().url)}"></label>
    <label class="stack" style="gap:4px"><span class="muted small">API key</span><input id="aikey" class="in" type="password" placeholder="sk-..." value="${esc(aiCfg().key)}"></label>
    <label class="stack" style="gap:4px"><span class="muted small">Model (optional)</span><input id="aimodel" class="in" placeholder="e.g. gpt-4o-mini" value="${esc(aiCfg().model)}"></label>
    <div class="row" style="justify-content:flex-end"><button class="btn pri sm" id="aisave">Save</button></div></div>
   <div class="stack" style="gap:10px">${PREFS.map(([k, l, d]) => sw(k, l, d)).join('')}</div>`;
  $$('[data-lang]', box).forEach(b => (b.onclick = () => setLang(b.dataset.lang)));
  if ($('#aisave', box))
    $('#aisave', box).onclick = () => {
      const to = $('#aiurl', box).value.trim();
      if (to && !ownAllowed(to)) return toast(tr('For safety Pip can only use these services:') + ' ' + ownNames());
      aiSave({ url: to, key: $('#aikey', box).value.trim(), model: $('#aimodel', box).value.trim() });
      toast(aiReady() ? 'Pip is connected!' : 'Saved. Add a URL and key to connect an AI brain.');
      setComfort(box);
    };

  $$('[data-style]', box).forEach(
    b =>
      (b.onclick = () => {
        setStyle(b.dataset.style);
        R.profile();
        toast('Style: ' + STYLES.find(x => x[0] === b.dataset.style)[1]);
      }),
  );
  $$('[data-music]', box).forEach(
    b =>
      (b.onclick = () => {
        lsSet('ll.music', b.dataset.music);
        musSync();
        setComfort(box);
      }),
  );
  $$('[data-uisnd]', box).forEach(
    b =>
      (b.onclick = () => {
        lsSet('ll.uisnd', b.dataset.uisnd);
        if (b.dataset.uisnd === '1') sfxPop();
        setComfort(box);
      }),
  );
  $$('[data-tiles]', box).forEach(
    b =>
      (b.onclick = () => {
        lsSet('ll.tiles', b.dataset.tiles);
        R.profile();
        toast('Tiles: ' + (b.dataset.tiles === 'game' ? 'Game buttons' : 'Storybook scenes'));
      }),
  );
  $$('[data-buddy]', box).forEach(
    b =>
      (b.onclick = () => {
        if (!budOpen(b.dataset.buddy)) {
          toast(
            'Keep collecting stars. ' +
              BUDDIES.find(x => x[0] === b.dataset.buddy)[1] +
              ' unlocks at ' +
              BUD_NEED[b.dataset.buddy] +
              ' stars.',
          );
          return;
        }
        setBuddyPref(b.dataset.buddy);
        R.profile();
        toast('Buddy: ' + BUDDIES.find(x => x[0] === b.dataset.buddy)[1]);
      }),
  );
  {
    const r = $('#satr', box),
      lab = $('#satv', box);
    r.oninput = () => {
      lab.textContent = r.value + '%';
      applySat(P.prefs, +r.value);
    };
    r.onchange = () => {
      P.prefs.sat = +r.value;
      delete P.prefs.soft;
      save(true);
      applySat(P.prefs);
    };
    $('#satz', box).onclick = () => {
      P.prefs.sat = 100;
      delete P.prefs.soft;
      save(true);
      applySat(P.prefs);
      setComfort(box);
    };
  }
  $$('[data-th]', box).forEach(
    b =>
      (b.onclick = () => {
        setTheme(b.dataset.th);
        R.profile();
      }),
  );
  $$('[data-wt]', box).forEach(
    b =>
      (b.onclick = () => {
        lsSet('ll.wtime', b.dataset.wt);
        toast('My World time: ' + WTIME.find(x => x[0] === b.dataset.wt)[1]);
        R.profile();
      }),
  );
  voxBind(box);
  try {
    if ('speechSynthesis' in window && !speechSynthesis.getVoices().length)
      speechSynthesis.onvoiceschanged = () => {
        if (cur === 'profile' && setTab === 'comfort' && voxGet().engine === 'device' && !document.activeElement.matches('select,input'))
          setComfort(box);
      };
  } catch (e) {}
  $$('[data-pref]', box).forEach(
    b =>
      (b.onclick = () => {
        const k = b.dataset.pref;
        P.prefs[k] = !P.prefs[k];
        save(true);
        applyA11y();
        R.profile();
        if (k === 'lb') lbPush();
      }),
  );
}

function setLearn(box) {
  box.innerHTML = `<div class="card stack" style="gap:12px"><b>Learning set-up</b><p class="muted">${esc(P.att)} minute lessons · Pip is ${{ gentle: 'soft and quiet', cheerful: 'warm and playful', simple: 'short and simple' }[P.tone] || 'soft and quiet'}${intNames() ? ' · Loves ' + intNames() : ''}</p><div class="row"><button class="btn" id="retake">Change set-up answers</button><button class="btn ghost" data-go="learn-plan">What each lesson teaches</button><button class="btn ghost" data-go="care">Open Care Circle</button></div></div>
   <div class="card flat stack" style="gap:6px"><b>Plan</b><p class="muted">${planName()} plan</p><div class="row"><button class="btn sm" data-go="pricing">See plans</button></div></div>`;
  box.insertAdjacentHTML('beforeend', namesHTML());
  namesBind(box);
  $('#retake').onclick = () => OB.start(P);
}

function setKids(box) {
  kidsSync();
  const L = KIDS ? KIDS.list : [],
    n = L.length;
  box.innerHTML = `<div class="card stack" style="gap:14px"><div class="row between"><b>Children on this account</b><span class="chip">${n} of ${KID_MAX}</span></div>
   <p class="muted small" style="margin-top:-6px">Each child has their own level, stars, buddy and comfort settings. The plan is shared.</p>
   <div class="stack" style="gap:10px">${L.map(k => `<div class="card flat row kid-row" style="flex-wrap:nowrap;gap:14px;padding:12px 16px"><span class="kid-av">${buddySVG(kidBud(k.buddy), 54)}</span><div class="stack" style="gap:2px;flex:1;min-width:0"><b>${esc(k.name)}${k.id === P.kid ? ' <span class="chip">Learning now</span>' : ''}</b><span class="muted small">${ageLabel(k)} · ${k.pts || 0} stars</span></div>${k.id !== P.kid ? `<button class="btn sm" data-ksw="${k.id}">Switch</button>` : ''}${n > 1 ? `<button class="btn sm ghost" data-krm="${k.id}" style="color:var(--warn)">${CONFIRM === 'k' + k.id ? 'Press again to remove' : 'Remove'}</button>` : ''}</div>`).join('')}</div>
   ${n < KID_MAX ? `<div class="row"><button class="btn pri" id="kAdd">${ic('plus', 18)} Add a child</button>${n > 1 ? '<button class="btn ghost" data-go="who">Open the profile picker</button>' : ''}</div>` : '<p class="muted small">This account has 3 children, the most one account can hold.</p><div class="row"><button class="btn ghost" data-go="who">Open the profile picker</button></div>'}</div>
   <div class="card flat row" style="justify-content:space-between;gap:10px"><b>Family plan</b><button class="btn sm" data-go="pricing">See plans</button></div>`;
  $$('[data-ksw]', box).forEach(
    b =>
      (b.onclick = async () => {
        CONFIRM = '';
        if (await kidSwitch(b.dataset.ksw, true)) {
          toast(P.name + ' is learning now');
          R.profile();
        }
      }),
  );
  $$('[data-krm]', box).forEach(
    b =>
      (b.onclick = async () => {
        const id = b.dataset.krm;
        if (CONFIRM !== 'k' + id) {
          CONFIRM = 'k' + id;
          R.profile();
          return;
        }
        CONFIRM = '';
        await kidRemove(id);
        R.profile();
      }),
  );
  const a = $('#kAdd', box);
  if (a) a.onclick = kidAdd;
}

export function set_CONFIRM(value) {
  return (CONFIRM = value);
}
export function setSetTab(value) {
  return (setTab = value);
}

export function init() {
  R.helpers = pageHelpers;
}
