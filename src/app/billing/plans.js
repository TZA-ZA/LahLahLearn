import { cloudCheckout, cloudPortal, demoNotice, planSwitch } from './launch.js';
import {
  CUR,
  CUR_N,
  CUR_P,
  CUR_SN,
  ESS,
  ESS_BASE,
  ESS_X,
  FAM,
  KIDS,
  KID_MAX,
  SCH_MAX,
  SCH_MIN,
  billCycle,
  curNum,
  curSym,
  essAmt,
  essOn,
  essPart,
  rmTxt,
  schAI,
  schN,
  setBillCycle,
  setCur,
  setSchAI,
  setSchN,
  set_ESS,
} from './prices.js';
import { trialSync } from './trial.js';
import { cloudInvoke } from '../cloud/care.js';
import { CFG, CLOUD, cloudApplyPlan, cloudContext, cloudLive } from '../cloud/client.js';
import { pip, sp } from '../core/buddy.js';
import { $, $$, lsDel, lsSet, toast } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { save } from '../core/progress.js';
import { chrome, go } from '../core/router.js';
import { R, cur } from '../core/routes.js';
import { P, UID, session } from '../core/state.js';
import { calmMotion, reveal } from '../core/theme.js';
import { tr } from '../i18n/translate.js';
import { AI_MODELS, AI_PACKS, AI_PACK_P, PLAN_N } from '../pip/credits.js';
import { aiBuy } from '../pip/model-settings.js';
import { sfxPop } from '../sound/effects.js';

function cancelFlow() {
  const steps = [
    [`<span class="wob">${pip(84)}</span>`, 'Pip is packing!', 'Please stay?'],
    [`<span style="color:var(--sun)">${ic('star', 64)}</span>`, 'Wait! A gift!', 'A gold star. A bit crooked.'],
    [`<span class="wob">${pip(84)}</span>`, 'Pip does a sad dance.', 'Last chance?'],
  ];
  let i = 0;
  const close = () => {
    $('#overlay').innerHTML = '';
    document.removeEventListener('keydown', esc2, true);
  };
  const esc2 = e => {
    if (e.key === 'Escape') close();
  };
  const draw = () => {
    const calm = calmMotion();
    if (i >= steps.length) {
      P.plan = 'free';
      save(true);
      $('#overlay').innerHTML =
        `<div class="modal" role="dialog" aria-modal="true" aria-label="Cancelled"><div class="card stack" style="gap:14px"><div style="font-size:3.4rem;line-height:1" aria-hidden="true">${pip(84)}</div><h3>Cancelled.</h3><p class="muted">Pip waves. Your stars stay safe.</p><button class="btn pri" id="cx">OK</button></div></div>`;
      $('#cx').onclick = () => {
        close();
        if (cur === 'pricing') R.pricing();
        reveal($('#page'));
      };
      $('#cx').focus();
      return;
    }
    const [e, h, t] = steps[i];
    $('#overlay').innerHTML =
      `<div class="modal" role="dialog" aria-modal="true" aria-label="${h}"><div class="card stack" style="gap:14px"><div style="font-size:3.4rem;line-height:1" aria-hidden="true">${calm ? e.replace('wob', '') : e}</div><h3>${h}</h3><p class="muted">${t}</p><button class="btn pri lg" id="ckeep">Keep Family</button><button class="btn ghost" id="cgo">${i === steps.length - 1 ? 'Cancel now' : 'Still cancel'}</button></div></div>`;
    $('#ckeep').onclick = () => {
      close();
      toast('Yay! Family stays.');
    };
    $('#ckeep').focus();
    $('#cgo').onclick = () => {
      i++;
      draw();
    };
  };
  document.addEventListener('keydown', esc2, true);
  draw();
}

function pagePricing() {
  const cp = (P && P.plan) || 'free',
    on = session;
  let kn = Math.min(KID_MAX, Math.max(1, (KIDS && KIDS.list.length) || 1));
  const yr = m => Math.round(m * 10); // 2 months free when billed yearly
  const cycAmt = m => (billCycle === 'year' ? Math.round(yr(m) / 12) : m);
  const SCH_PER = schAI ? CUR_P[CUR][1] : CUR_SN[CUR],
    Y = billCycle === 'year';
  if (schN < SCH_MIN) setSchN(SCH_MIN);
  const schAmt = n => cycAmt(SCH_PER * n),
    schSub = n => (Y ? `a month, billed ${rmTxt(yr(SCH_PER * n))} a year` : 'a month');
  const famWas = n => (Y ? FAM[n] : 0); /* only show a crossed-out price when there is a real saving (yearly) */
  const famSub = n => (Y ? `a month, billed ${rmTxt(yr(FAM[n]))} a year` : 'a month');
  const tick =
    '<svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M3.5 8.4l2.8 2.8 6.2-6.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const fam = cp === 'family' && on;
  const cf = cloudLive() && !CLOUD.readonly && CLOUD.fam ? CLOUD.fam : null,
    cSub = !!(cf && cf.has_subscription && ['active', 'trialing', 'past_due'].includes(cf.plan_status)),
    cTrial = !!(cf && !cSub && cf.trial_ends_at && Date.parse(cf.trial_ends_at) > Date.now()),
    cUsed = !!(cf && cf.trial_started_at);
  const plans = [
    {
      id: 'free',
      n: 'Free',
      d: 'For trying at home.',
      amt: 0,
      sub: 'forever',
      cta: cp === 'free' && on ? 'Your plan' : 'Start free',
      f: ['1 child', 'Daily lessons: letters, numbers, shapes and colours'],
      x: ['Pip, your learning buddy', 'Calm breaks', 'Picture cards and hand signs', 'Games, drawing and tracing', 'My World', 'Pip AI'],
    },
    {
      id: 'family',
      n: 'Family',
      d: 'Everything, plus Pip AI.',
      ai: 1,
      amt: cycAmt(FAM[kn]),
      was: famWas(kn),
      sub: famSub(kn),
      cta: fam ? 'Your plan' : 'Choose Family',
      note: 'Free during our demo phase',
      f: [
        '1 child, and you can add up to 2 more',
        'Every lesson, game and story',
        'My World: 3D World and 3D Journey',
        'Pip AI: chat and study, 1,000 credits a month',
        'Care Circle for parents, teachers and therapists',
        'Weekly progress reports by email',
        'Book check-ups with a therapist',
        'Live check-in with calm breaks',
      ],
    },
    {
      id: 'school',
      n: 'School or clinic',
      d: 'For teams of 15 children or more.',
      ai: schAI ? 1 : 0,
      amt: schAmt(schN),
      was: Y ? SCH_PER * schN : 0,
      sub: schSub(schN),
      cta: 'Contact us',
      f: [
        schAI ? 'Everything in Family, for each child' : 'Everything in Family except Pip AI',
        schAI ? '300 Pip AI credits per child' : 'No Pip AI, so it costs less',
        'One Care Circle for your whole team',
        'Teacher and therapist accounts',
        'Weekly reports for every family',
        'Check-up booking across all children',
        'Progress view for each child',
        'Help setting up your team',
      ],
    },
  ];
  const faq = [
    [
      'What is Essentials?',
      `A smaller plan you build yourself. It starts at ${rmTxt(essPart(ESS_BASE, 1))} a month for 1 child with every lesson, game and story. Then switch on only what you need: ${ESS_X.map(x => x[1] + ' (+' + rmTxt(essPart(x[4], 1)) + ')').join(', ')}. You can change it any time. Family has everything for ${rmTxt(FAM[1])}.`,
    ],
    [
      'Can I add more than one child?',
      `Yes, up to 3 on one account. Family: ${rmTxt(FAM[1])} for 1, ${rmTxt(FAM[2])} for 2, ${rmTxt(FAM[3])} for 3 a month. Essentials depends on what you switch on.`,
    ],
    [
      'How does the School or clinic plan work?',
      `It starts at ${SCH_MIN} children. With Pip AI it is ${rmTxt(CUR_P[CUR][1])} per child a month, or ${rmTxt(CUR_SN[CUR])} without Pip AI. Pick how many children you have and press Contact us, and we will set up your team.`,
    ],
    ['Can I cancel any time?', 'Yes. Pip gets a little dramatic about it, but she gets over it.'],
    ['Is progress kept?', 'Always, on every plan.'],
    ['Do I need a card for the trial?', 'No. The 7-day trial needs no payment details.'],
    ['Monthly or yearly?', 'Yearly gives you 2 months free. You can switch back any time.'],
  ];
  const price = p =>
    `<div class="px-price">${p.was ? `<s class="px-was" id="${p.id === 'family' ? 'plW' : p.id === 'school' ? 'scW' : p.id === 'learn' ? 'lrW' : ''}">${rmTxt(p.was)}</s>` : ''}<span class="px-rm">${curSym().trim()}</span><b class="tn" ${p.id === 'family' ? 'id="plT"' : p.id === 'school' ? 'id="scT"' : p.id === 'learn' ? 'id="lrT"' : ''}>${curNum(p.amt)}</b></div><p class="px-sub" ${p.id === 'family' ? 'id="plS"' : p.id === 'school' ? 'id="scS"' : p.id === 'learn' ? 'id="lrS"' : ''}>${p.sub}</p>`;
  $('#page').innerHTML = `<div class="px">
   <header class="px-head">
    <h1>${sp('Choose a plan')}</h1>
    <p>Every plan keeps your child's progress.</p>
    <div class="px-cyc" role="group" aria-label="Billing"><button data-cyc="month" class="${Y ? '' : 'on'}" aria-pressed="${!Y}">Monthly</button><button data-cyc="year" class="${Y ? 'on' : ''}" aria-pressed="${Y}">Yearly <small>2 months free</small></button></div>
    <label class="px-cur">${ic('globe', 16)}<span>Prices in</span><select id="plCur" aria-label="Currency">${Object.keys(CUR_P)
      .map(c => `<option value="${c}" ${c === CUR ? 'selected' : ''}>${c} · ${CUR_N[c]}</option>`)
      .join('')}</select></label>
   </header>
   <section class="px-demo"><span class="px-demo-i" aria-hidden="true">🌱</span><div><b>Every plan is free while we grow.</b><span>Pick any plan and it switches on straight away. No card, no payment page.</span></div><button class="btn sm" id="pxNotify">${ic('bell', 14)} Notify me at launch</button></section>
   <div class="px-sheet">${plans
     .map(
       p => `<article class="px-col ${p.id === 'family' ? 'is-fam' : ''}" aria-label="${p.n} plan">
     <div class="px-top"><h2>${p.n}</h2>${p.id === 'family' ? '<span class="px-mark">Recommended</span>' : cp === p.id && on && p.id !== 'school' ? '<span class="px-mark">Current</span>' : ''}</div>
     ${p.ai != null ? `<span class="px-ai ${p.ai ? 'on' : ''}">${ic('spark', 14)} ${p.ai ? 'Pip AI included' : 'No AI'}</span>` : ''}
     <p class="px-d">${p.d}</p>
     ${price(p)}
     ${p.id === 'family' || p.id === 'learn' ? `<div class="px-kids pl-calc" role="group" aria-label="Number of children"><span>Children</span>${[1, 2, 3].map(n => `<button class="pl-cb ${n === kn ? 'on' : ''}" data-n="${n}" aria-pressed="${n === kn}">${n}</button>`).join('')}</div>` : ''}
     ${p.id === 'school' ? `<div class="px-kids px-step" role="group" aria-label="Number of children"><span>Children</span><button class="sc-b" data-d="-1" aria-label="One fewer child">&minus;</button><output id="scN" aria-live="polite">${schN}</output><button class="sc-b" data-d="1" aria-label="One more child">+</button></div><p class="px-min">Minimum ${SCH_MIN} children · ${rmTxt(SCH_PER)} per child</p><div class="px-aitg" role="group" aria-label="Pip AI"><button data-sai="1" aria-pressed="${schAI}">With Pip AI</button><button data-sai="0" aria-pressed="${!schAI}">Without AI</button></div>` : ''}
     <button class="px-btn" data-plan="${p.id}" ${(p.id === 'family' && fam) || (p.id === 'free' && cp === 'free' && on) || (p.id === 'learn' && cp === 'learn' && on && !(cf && cSub)) ? 'disabled' : ''}>${p.cta}</button>
     ${p.note ? `<p class="px-note">${p.note}</p>` : ''}
     <ul class="px-f">${p.f.map(x => `<li>${tick}<span>${x}</span></li>`).join('')}${(p.x || []).map(x => `<li class="px-no"><svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg><span>${x}</span></li>`).join('')}</ul></article>`,
     )
     .join('')}</div>
   ${essHTML(kn, Y, yr, cycAmt, cp, on, cf, cSub)}
   <ul class="px-sure"><li>Cancel any time</li><li>Progress always kept</li><li>Made with therapists and teachers</li></ul>
   <section class="pcr" id="credits" aria-labelledby="pcrT"><div class="pcr-in">
    <div class="pcr-hd"><span class="pcr-ic" aria-hidden="true">${ic('spark', 22)}</span><div><h2 id="pcrT">Need more Pip AI?</h2><p>Every plan comes with monthly credits. Top up any time. Bought credits never expire.</p></div></div>
    <ul class="pcr-cost" aria-label="Credits per answer">${AI_MODELS.map((m, i) => `<li><span class="ai-gl" aria-hidden="true">${[1, 2, 3].map(j => `<i class="${j <= i + 1 ? 'on' : ''}" style="height:${j * 3 + 3}px"></i>`).join('')}</span><b>${m.name}</b><span>${m.cost} credit${m.cost > 1 ? 's' : ''} per answer</span></li>`).join('')}</ul>
    <div class="pcr-packs">${AI_PACKS.map((k, i) => {
      const pr = AI_PACK_P[CUR][i],
        per = (pr / k.n) * 100,
        best = i === 1;
      return `<button class="pcr-p${best ? ' best' : ''}" data-pack="${k.id}" aria-label="Buy ${k.n.toLocaleString()} credits for ${curSym()}${curNum(pr)}">${best ? '<span class="pcr-tag">Recommended</span>' : ''}<span class="pcr-pr tn">${curSym()}${curNum(pr)}</span><span class="pcr-n tn">${k.n.toLocaleString()} <small>credits</small></span><span class="pcr-n">${['Starter', 'Popular', 'Family'][i]}</span><span class="pcr-h">${['Try it out', 'Best for most families', 'For daily Pip chats'][i]} · up to ${Math.round(k.n / AI_MODELS[0].cost).toLocaleString()} answers</span><span class="pcr-b">Buy ${ic('arrow', 15)}</span></button>`;
    }).join('')}</div>
   </div></section>
   <section class="px-faq" aria-label="Questions"><h2>Questions</h2>${faq.map(f => `<details class="px-q"><summary>${f[0]}</summary><p>${f[1]}</p></details>`).join('')}</section></div>`;
  $$('[data-pack]').forEach(b => (b.onclick = () => aiBuy(b.dataset.pack)));
  if (R.pricing.arg === 'credits' || /credits/.test(location.hash))
    setTimeout(() => {
      const c = $('#credits');
      c && c.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 400);
  $$('[data-cyc]').forEach(
    b =>
      (b.onclick = () => {
        if (b.dataset.cyc === billCycle) return;
        setBillCycle(b.dataset.cyc);
        R.pricing();
        reveal($('#page'));
      }),
  );
  const pc = $('#plCur');
  if (pc)
    pc.onchange = () => {
      setCur(pc.value);
      try {
        lsSet('ll.cur', CUR);
      } catch (e) {}
      R.pricing();
      reveal($('#page'));
      const p2 = $('#plCur');
      p2 && p2.focus();
    };
  $$('.pl-cb').forEach(
    b =>
      (b.onclick = () => {
        kn = +b.dataset.n;
        $$('.pl-cb').forEach(x => {
          x.classList.toggle('on', x === b);
          x.setAttribute('aria-pressed', x === b);
        });
        $$('.pl-cb').forEach(x => {
          const o = +x.dataset.n === kn;
          x.classList.toggle('on', o);
          x.setAttribute('aria-pressed', o);
        });
        $('#plT').textContent = curNum(cycAmt(FAM[kn]));
        (() => {
          const w = $('#plW');
          if (w) w.textContent = rmTxt(famWas(kn));
        })();
        $('#plS').textContent = famSub(kn);
        essDraw();
      }),
  );
  const essDraw = () => {
    const a = essAmt(kn),
      f1 = FAM[kn];
    $('#esT').textContent = curNum(cycAmt(a));
    $('#esS').textContent = Y ? `a month, billed ${rmTxt(yr(a))} a year` : 'a month';
    $('#esK').textContent = kn === 1 ? '1 child' : kn + ' children';
    $$('[data-ex]').forEach(b => {
      const k = b.dataset.ex,
        x = ESS_X.find(y => y[0] === k);
      $('.es-p', b).textContent = '+' + rmTxt(cycAmt(essPart(x[4], kn)));
    });
    $('#esBase').textContent = rmTxt(cycAmt(essPart(ESS_BASE, kn)));
    const n = ESS_X.filter(x => essOn()[x[0]]).length,
      sv = a - f1;
    $('#esN').textContent = n + ' of ' + ESS_X.length + ' extras';
    const t = $('#esTip');
    t.hidden = sv < 0;
    if (sv >= 0)
      t.innerHTML = `${ic('star', 16)} <span>Family has everything for ${rmTxt(cycAmt(f1))}${sv > 0 ? `, ${rmTxt(cycAmt(sv))} less` : ''}. <button class="es-link" data-plan="family">Choose Family</button></span>`;
    $$('#esTip [data-plan]').forEach(b => (b.onclick = planClick));
    const go = $('.es-go'),
      mine = !!(on && P && P.plan === 'learn'),
      same = mine && ESS_X.every(x => !!(P.addons || {})[x[0]] === !!essOn()[x[0]]);
    go.disabled = same;
    go.textContent = mine ? (same ? 'Your plan' : 'Update my extras') : 'Choose Essentials';
  };
  $$('[data-ex]').forEach(
    b =>
      (b.onclick = () => {
        const k = b.dataset.ex,
          o = essOn();
        o[k] = !o[k];
        b.setAttribute('aria-checked', o[k]);
        b.classList.toggle('on', o[k]);
        try {
          sfxPop('tick');
        } catch (e) {}
        essDraw();
      }),
  );
  $$('.es-kid').forEach(
    b =>
      (b.onclick = () => {
        kn = +b.dataset.n;
        $$('.es-kid').forEach(x => x.setAttribute('aria-pressed', +x.dataset.n === kn));
        $$('.pl-cb').forEach(x => {
          const o = +x.dataset.n === kn;
          x.classList.toggle('on', o);
          x.setAttribute('aria-pressed', o);
        });
        $('#plT').textContent = curNum(cycAmt(FAM[kn]));
        $('#plS').textContent = famSub(kn);
        essDraw();
      }),
  );
  $$('[data-pt]').forEach(
    b =>
      (b.onclick = () => {
        const k = b.dataset.pt;
        if (k) lsSet('ll.planTest', k);
        else lsDel('ll.planTest');
        if (k === 'learn' && P) {
          P.addons = Object.assign({}, essOn());
          save(true);
        }
        chrome();
        R.pricing();
        reveal($('#page'));
        toast(k ? 'Previewing ' + PLAN_N[k] + ' on this device. Nothing is charged.' : 'Back to your real plan.');
      }),
  );
  $$('[data-sai]').forEach(
    b =>
      (b.onclick = () => {
        const v = b.dataset.sai === '1';
        if (v === schAI) return;
        setSchAI(v);
        R.pricing();
        reveal($('#page'));
      }),
  );
  const scDraw = () => {
    $('#scN').textContent = schN;
    $('#scT').textContent = curNum(schAmt(schN));
    const w = $('#scW');
    if (w) w.textContent = rmTxt(SCH_PER * schN);
    $('#scS').textContent = schSub(schN);
    $$('.sc-b').forEach(x => (x.disabled = (+x.dataset.d < 0 && schN <= SCH_MIN) || (+x.dataset.d > 0 && schN >= SCH_MAX)));
  };
  $$('.sc-b').forEach(
    b =>
      (b.onclick = () => {
        setSchN(Math.min(SCH_MAX, Math.max(SCH_MIN, schN + +b.dataset.d)));
        scDraw();
      }),
  );
  scDraw();
  const schoolMail = () => {
    location.href =
      'mailto:' +
      (CFG.contactEmail || 'lahlahlearn@gmail.com') +
      '?subject=' +
      encodeURIComponent('LahLahLearn for schools and clinics') +
      '&body=' +
      encodeURIComponent(
        `Hello LahLahLearn,\n\nWe would like the School or clinic plan ${schAI ? 'with' : 'without'} Pip AI for ${schN} ${schN === 1 ? 'child' : 'children'} (${rmTxt(SCH_PER * schN)} a month).\n\nName of school or clinic:\nContact person:\nPhone:\n`,
      );
  };
  const pxn = $('#pxNotify');
  if (pxn) pxn.onclick = () => demoNotice('plans');
  function planClick() {
    const b = this;
    if (b.dataset.plan === 'school') {
      schoolMail();
      return;
    }
    if (!session) {
      go('auth-register');
      return;
    }
    const id = b.dataset.plan;
    planSwitch(id, { kn, features: ESS_X.filter(x => essOn()[x[0]]).map(x => x[0]) });
    return;
    if (cf) {
      if (id === 'free') {
        if (cSub) cloudPortal();
        else toast(tr('You are on Free.'));
        return;
      }
      if (id === 'learn') {
        const fs = ESS_X.filter(x => essOn()[x[0]]).map(x => x[0]);
        if (cSub && cf.plan === 'learn') {
          b.disabled = true;
          cloudInvoke('billing', { action: 'features', family_id: UID, features: fs })
            .then(async () => {
              await cloudContext();
              cloudApplyPlan();
              save(true);
              set_ESS(null);
              R.pricing();
              reveal($('#page'));
              toast(tr('Your extras are updated.'));
            })
            .catch(e => {
              b.disabled = false;
              toast(e.message);
            });
          return;
        }
        if (cSub) {
          cloudPortal();
          return;
        }
        cloudCheckout(kn, billCycle, 'learn', fs);
        return;
      }
      if (id === 'family') {
        if (cSub) {
          cloudPortal();
          return;
        }
        if (cUsed) {
          cloudCheckout(kn, billCycle);
          return;
        }
        CLOUD.sb.rpc('start_trial', { p_family: UID }).then(async r => {
          if (r.error || !r.data || !r.data.ok) {
            toast(tr('Could not start the trial. Please try again.'));
            return;
          }
          await cloudContext();
          cloudApplyPlan();
          save(true);
          R.pricing();
          reveal($('#page'));
          trialSync();
          toast(tr('Your 7-day free trial has started. No payment needed.'));
        });
        return;
      }
      location.href =
        'mailto:' + (CFG.contactEmail || 'lahlahlearn@gmail.com') + '?subject=' + encodeURIComponent('LahLahLearn for schools and clinics');
      return;
    }
    if (id === 'free') {
      P.plan = 'free';
      save(true);
      R.pricing();
      reveal($('#page'));
      toast('You are on Free.');
      return;
    }
    if (id === 'learn') {
      P.plan = 'learn';
      P.addons = Object.assign({}, essOn());
      P.billCycle = billCycle;
      P.trial = null;
      save(true);
      R.pricing();
      reveal($('#page'));
      toast('You are on Essentials. You can change the extras any time.');
      return;
    }
    if (id === 'family') {
      if (P.plan === 'family') {
        cancelFlow();
        return;
      }
      P.plan = 'family';
      P.billCycle = billCycle;
      P.trial = { start: Date.now(), end: Date.now() + 7 * 864e5, keep: false };
      save(true);
      R.pricing();
      reveal($('#page'));
      trialSync();
      toast('Your 7-day free trial has started. No payment needed.');
      return;
    }
    toast('We will be in touch (demo).');
  }
  $$('[data-plan]').forEach(b => (b.onclick = planClick));
  essDraw();
}

function essHTML(kn, Y, yr, cycAmt, cp, on, cf, cSub) {
  const o = essOn(),
    a = essAmt(kn),
    mine = cp === 'learn' && on,
    same = mine && ESS_X.every(x => !!(P.addons || {})[x[0]] === !!o[x[0]]);
  return `<section class="es" aria-labelledby="esH">
   <div class="es-hd"><span class="es-eb">Build your own</span><h2 id="esH">Essentials</h2><p>Every lesson, game and story, for less. Switch on only the extras your family needs. Change them any time.</p></div>
   <div class="es-in">
    <div class="es-list">
     <div class="es-base"><span class="es-ic">${ic('book', 26)}</span><div><b>Lessons, games and stories</b><small>Pip your buddy, calm breaks, picture cards and signs, memory games, drawing and tracing. Always included.</small></div><span class="es-p" id="esBase">${rmTxt(cycAmt(essPart(ESS_BASE, kn)))}</span></div>
     ${ESS_X.map(([k, n, i, d, p]) => `<button class="es-x${o[k] ? ' on' : ''}" role="switch" aria-checked="${!!o[k]}" data-ex="${k}"><span class="es-ic">${ic(i, 26)}</span><span class="es-t"><b>${n}</b><small>${d}</small></span><span class="es-p">+${rmTxt(cycAmt(essPart(p, kn)))}</span><i class="es-sw" aria-hidden="true"></i></button>`).join('')}
    </div>
    <aside class="es-sum" aria-live="polite">
     <span class="es-eb">Your Essentials</span>
     <div class="es-kids" role="group" aria-label="Number of children">${[1, 2, 3].map(n => `<button class="es-kid" data-n="${n}" aria-pressed="${n === kn}">${n}</button>`).join('')}<span id="esK">${kn === 1 ? '1 child' : kn + ' children'}</span></div>
     <div class="px-price"><span class="px-rm">${curSym().trim()}</span><b class="tn" id="esT">${curNum(cycAmt(a))}</b></div>
     <p class="px-sub" id="esS">${Y ? `a month, billed ${rmTxt(yr(a))} a year` : 'a month'}</p>
     <p class="es-n" id="esN"></p>
     <button class="px-btn es-go" data-plan="learn" ${same ? 'disabled' : ''}>${mine ? (same ? 'Your plan' : 'Update my extras') : 'Choose Essentials'}</button>
     <p class="es-tip" id="esTip" hidden></p>
    </aside>
   </div></section>`;
}

export function init() {
  R.pricing = pagePricing;
}
