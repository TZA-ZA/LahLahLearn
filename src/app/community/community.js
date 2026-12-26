import { nfyAdd } from '../care/alerts.js';
import { nfyAgo } from '../care/bell.js';
import { careUser } from '../care/portal.js';
import { CFG, CLOUD, cloudLive } from '../cloud/client.js';
import { BUDDIES, buddy } from '../core/buddy.js';
import { $, $$, esc, lsGet, lsSet, toast } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { kidMode } from '../core/router.js';
import { R, cur } from '../core/routes.js';
import { P, session } from '../core/state.js';
import { lvBind, lvSimple } from '../learn/learn-page.js';
import { ksCheck } from '../pip/kind-words.js';
import { sfxPop, sfxStar } from '../sound/effects.js';
import { say } from '../voice/say.js';

/* ===== Community: Kids' corner, Parents' voices and a feedback form. Posts are public, so they are filtered for unkind words and personal details. ===== */
const CM = { board: null, posts: {}, local: false, loading: false };

const CM_STK = [
  ['star', 'I finished a lesson!'],
  ['book', 'I love story time!'],
  ['heart', 'I feel happy today'],
  ['trophy', 'I passed my class test!'],
  ['globe', 'I decorated My World'],
  ['spark', 'I learned something new'],
];

const CM_PII =
  /(\d[\d\s-]{5,}\d|@|https?:\/\/|www\.|\.com\b|whatsapp|instagram|tiktok|telegram|snapchat|my address|i live (at|in)|my school is|meet me|call me|phone number|my (phone|number) is)/i;

const cmLS = () => {
  try {
    return JSON.parse(lsGet('ll.cm') || '{}');
  } catch (e) {
    return {};
  }
};

function cmCheck(t) {
  if (!t || !t.trim()) return 'Please write something first.';
  const k = ksCheck(t);
  if (k === 'hurt') return 'hurt';
  if (k) return 'Please use kind words.';
  if (CM_PII.test(t)) return 'Please do not share phone numbers, emails, links or where you live.';
  return '';
}

async function cmLoad(b) {
  CM.loading = true;
  if ((typeof cloudLive === 'function' && cloudLive()) || (CLOUD && CLOUD.sb)) {
    try {
      const r = await CLOUD.sb
        .from('community_posts')
        /* which account wrote a post is only for people who are logged in, so that they can delete their own */
        .select((CLOUD.user ? 'author_id,' : '') + 'id,board,author_name,avatar,sticker,body,rating,created_at')
        .eq('board', b)
        .order('created_at', { ascending: false })
        .limit(60);
      if (r.error) throw r.error;
      CM.local = false;
      CM.posts[b] = r.data || [];
      CM.loading = false;
      return;
    } catch (e) {
      CM.local = true;
    }
  } else CM.local = true;
  CM.posts[b] = cmLS()[b] || [];
  CM.loading = false;
}

async function cmPost(b, row) {
  if (!CM.local && CLOUD && CLOUD.sb && CLOUD.user) {
    const r = await CLOUD.sb.from('community_posts').insert(row);
    if (r.error) throw new Error(r.error.message || 'Could not post');
    return;
  }
  const all = cmLS();
  all[b] = [Object.assign({ id: 'l' + Date.now(), created_at: new Date().toISOString(), author_id: 'me' }, row)]
    .concat(all[b] || [])
    .slice(0, 60);
  lsSet('ll.cm', JSON.stringify(all));
}

const cmName = () => {
  if (kidMode()) {
    const fn = ((P && (P.firstName || P.name)) || '').trim();
    return (
      (/^\p{L}/u.test(fn) ? [...fn][0].toUpperCase() + '.' : 'A friend') + ' with ' + (BUDDIES.find(x => x[0] === buddy()) || [0, 'Pip'])[1]
    );
  }
  /* a grown-up writes under their own first name, never under the name of the child */
  const me = careUser();
  return ((me && me.name) || '').trim().split(/\s+/)[0] || 'A parent';
};

const CM_COL = { star: '#f2b72e', book: '#3f86d8', heart: '#e86aa6', trophy: '#e8873a', globe: '#2f9e6b', spark: '#8a5fd0' };

function cmPostHTML(p, b, i) {
  const st = CM_STK.find(x => x[0] === p.sticker),
    mine = (CLOUD && CLOUD.user && p.author_id === CLOUD.user.id) || p.author_id === 'me';
  const acts = `<div class="cm-pa">${mine && !CM.local ? `<button class="cm-x" data-cdel="${esc(p.id)}">Delete</button>` : ''}${!mine && !CM.local && CLOUD && CLOUD.user ? `<button class="cm-x" data-crep="${esc(p.id)}" aria-label="Report this post">Report</button>` : ''}</div>`;
  const when = `<time datetime="${esc(p.created_at)}">${nfyAgo(Date.parse(p.created_at))}</time>`;
  if (b === 'kids') {
    const c = CM_COL[p.sticker] || '#2f9e6b',
      extra = p.body && p.body !== (st && st[1]);
    return `<article class="ck" style="--c:${c};--i:${i}"><span class="ck-ic" aria-hidden="true">${ic(st ? st[0] : 'smile', 34)}</span>${p.rating ? `<div class="cmr-st ck-st" aria-label="${p.rating} out of 5 stars">${'★'.repeat(p.rating)}<i>${'★'.repeat(5 - p.rating)}</i></div>` : ''}<p class="ck-t">${esc(st ? st[1] : p.body)}</p>${extra ? `<p class="ck-b">“${esc(p.body)}”</p>` : ''}<footer class="ck-f"><b>${esc(p.author_name)}</b>${when}${acts}</footer></article>`;
  }
  return `<article class="cp" style="--i:${i}"><div class="cmr-st" aria-label="${p.rating || 5} out of 5 stars">${'★'.repeat(p.rating || 5)}<i>${'★'.repeat(5 - (p.rating || 5))}</i></div><blockquote class="cp-q">${esc(p.body)}</blockquote><footer class="cp-f"><span class="cp-av" aria-hidden="true">${esc((p.author_name || '?')[0].toUpperCase())}</span><span><b>${esc(p.author_name)}</b>${when}</span>${acts}</footer></article>`;
}

function cmSummary(posts) {
  const r = posts.filter(p => p.rating),
    n = r.length;
  if (!n) return '';
  const avg = r.reduce((a, p) => a + p.rating, 0) / n;
  return `<div class="cm-sum"><div class="cm-avg"><b class="tn">${avg.toFixed(1)}</b><span class="cmr-st" aria-hidden="true">${'★'.repeat(Math.round(avg))}<i>${'★'.repeat(5 - Math.round(avg))}</i></span><small>${n} review${n > 1 ? 's' : ''}</small></div>
   <ul class="cm-bars" aria-label="Ratings">${[5, 4, 3, 2, 1]
     .map(k => {
       const c = r.filter(p => p.rating === k).length;
       return `<li><span>${k}★</span><i><em style="width:${Math.round((c / n) * 100)}%"></em></i><small>${c}</small></li>`;
     })
     .join('')}</ul></div>`;
}

const CM_ART = `<svg class="cm-art" viewBox="0 0 260 180" aria-hidden="true"><g class="fu-bob"><path d="M18 30h120a14 14 0 0114 14v40a14 14 0 01-14 14H64l-22 18V98H18A14 14 0 014 84V44a14 14 0 0114-14z" fill="#fff"/><circle cx="48" cy="64" r="7" fill="#f2b72e"/><circle cx="76" cy="64" r="7" fill="#e86aa6"/><circle cx="104" cy="64" r="7" fill="#3f86d8"/></g><g class="fu-bob b"><path d="M118 92h124a14 14 0 0114 14v36a14 14 0 01-14 14h-12v18l-22-18h-90a14 14 0 01-14-14v-36a14 14 0 0114-14z" fill="rgba(255,255,255,.85)"/><path d="M146 124l7 7 15-15" stroke="#2f9e6b" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M186 113l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z" fill="#f2b72e"/></g><path class="fu-tw" d="M226 30l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" fill="#fff"/></svg>`;

function pageCommunity(arg) {
  const kid = kidMode();
  const b = CM.board || (kid ? 'kids' : arg === 'kids' ? 'kids' : 'parents');
  CM.board = b;
  const canPost = !!session && (b === 'kids' ? kid : !kid),
    posts = CM.posts[b];
  if (!posts && !CM.loading && b !== 'feedback') {
    cmLoad(b).then(() => {
      if (cur === 'community') R.community(arg);
    });
  }
  const tabs = [
    ['kids', 'smile', "Kids' corner", 'What children learned'],
    ['parents', 'heart', "Parents' voices", 'Reviews from families'],
  ].concat(kid ? [] : [['feedback', 'pen', 'Send feedback', 'Straight to our team']]);
  $('#page').innerHTML = `<div class="wrap cm${kid && lvSimple() ? ' lv-s' : ''}">
   <header class="cm-hero"><div class="cm-hc"><span class="cm-eb">Community</span><h1>${kid ? 'Friends and ideas' : 'LahLahLearn community'}</h1><p>${kid ? 'Share what you learned. Be kind, and never share where you live.' : 'See what children learn, read what families think, and tell us your ideas.'}</p></div>${CM_ART}</header>
   <div class="cm-tabs" role="tablist" aria-label="Boards">${tabs.map(([k, i, t, d]) => `<button role="tab" aria-selected="${b === k}" data-cb="${k}">${ic(i, 22)}<span><b>${t}</b><small class="lv-w">${d}</small></span></button>`).join('')}</div>
   ${CM.local && b !== 'feedback' ? `<p class="cm-note">${ic('spark', 14)} You are offline, so posts are saved on this device for now.</p>` : ''}
   ${
     b === 'feedback'
       ? cmFeedbackHTML()
       : `<div class="cm-in ${b}">
    <section class="cm-new" aria-labelledby="cmNh">${
      canPost
        ? (b === 'kids'
            ? `<h2 id="cmNh">Share something</h2><div class="cm-stks" role="radiogroup" aria-label="Pick a picture">${CM_STK.map((x, i) => `<button role="radio" aria-checked="${i === 0}" data-stk="${x[0]}" style="--c:${CM_COL[x[0]]}" aria-label="${esc(x[1])}"><span class="cs-ic">${ic(x[0], 26)}</span><span class="lv-w">${esc(x[1])}</span></button>`).join('')}</div><div class="ck-rate"><b>How many stars for today?</b><div class="cm-stars ck-stars" role="radiogroup" aria-label="How many stars">${[1, 2, 3, 4, 5].map(n => `<button role="radio" aria-checked="${n === 5}" data-on="1" data-rt="${n}" aria-label="${n} star${n > 1 ? 's' : ''}">★</button>`).join('')}</div></div><textarea class="in" id="cmT" maxlength="200" rows="2" placeholder="Add a few words (you can skip this)"></textarea>`
            : `<h2 id="cmNh">Share your experience</h2><div class="cm-stars" role="radiogroup" aria-label="Your rating">${[1, 2, 3, 4, 5].map(n => `<button role="radio" aria-checked="${n === 5}" data-on="1" data-rt="${n}" aria-label="${n} star${n > 1 ? 's' : ''}">★</button>`).join('')}</div><textarea class="in" id="cmT" maxlength="500" rows="4" placeholder="What has LahLahLearn been like for your family?"></textarea>`) +
          `<button class="btn pri cm-go" id="cmGo">${ic('arrow', 18)} <span>Post</span></button><small class="muted cm-as">Posting as <b>${esc(cmName())}</b>. Everyone can read this.</small><p class="small" id="cmM" role="status" aria-live="polite"></p>`
        : `<span class="cm-lk" aria-hidden="true">${ic(b === 'kids' ? 'smile' : 'heart', 30)}</span><h2 id="cmNh">${b === 'kids' ? 'Kids share from their home page' : 'Want to share?'}</h2><p class="muted small">${!session ? 'Log in to post. Anyone can read.' : b === 'kids' ? 'Children post from their own home page. Grown-ups can read along.' : 'Unlock the parent portal with your PIN to post.'}</p>${!session ? '<button class="btn pri" data-go="auth">Log in</button>' : ''}`
    }</section>
    <section class="cm-list" aria-live="polite" aria-busy="${!posts}">${posts ? cmSummary(posts) : ''}<div class="cm-feed">${!posts ? '<p class="muted">Loading…</p>' : posts.length ? posts.map((p, i) => cmPostHTML(p, b, i)).join('') : `<div class="cm-empty">${ic(b === 'kids' ? 'smile' : 'heart', 40)}<p>No posts yet. ${canPost ? 'Be the first to share!' : ''}</p></div>`}</div></section>
   </div>`
   }</div>`;
  $$('[data-cb]').forEach(
    x =>
      (x.onclick = () => {
        CM.board = x.dataset.cb;
        R.community();
      }),
  );
  let stk = CM_STK[0][0],
    rt = 5;
  $$('[data-stk]').forEach(
    x =>
      (x.onclick = () => {
        stk = x.dataset.stk;
        $$('[data-stk]').forEach(y => y.setAttribute('aria-checked', y === x));
        try {
          sfxPop('tick');
        } catch (e) {}
        try {
          if (P.prefs.voice) say(x.getAttribute('aria-label'));
        } catch (e) {}
      }),
  );
  $$('[data-rt]').forEach(
    x =>
      (x.onclick = () => {
        rt = +x.dataset.rt;
        $$('[data-rt]').forEach(y => {
          y.setAttribute('aria-checked', +y.dataset.rt === rt);
          y.dataset.on = +y.dataset.rt <= rt ? '1' : '';
        });
      }),
  );
  const go = $('#cmGo');
  if (go)
    go.onclick = async () => {
      const t = $('#cmT').value.trim(),
        m = $('#cmM'),
        body = t || (b === 'kids' ? CM_STK.find(x => x[0] === stk)[1] : '');
      const err = cmCheck(body);
      if (err === 'hurt') {
        m.textContent = 'Please talk to a grown-up you trust right now.';
        nfyAdd('safety', `${P.name} wrote something in Friends that may mean they are upset. Please check in with them.`);
        return;
      }
      if (err) {
        m.textContent = err;
        return;
      }
      go.disabled = true;
      m.textContent = 'Posting…';
      try {
        await cmPost(b, { board: b, author_name: cmName(), body, sticker: b === 'kids' ? stk : null, rating: rt });
        CM.posts[b] = null;
        try {
          sfxStar(4);
        } catch (e) {}
        toast(b === 'kids' ? 'Shared! Well done.' : 'Thank you for sharing.');
        R.community();
      } catch (e) {
        go.disabled = false;
        m.textContent = e.message;
      }
    };
  $$('[data-cdel]').forEach(
    x =>
      (x.onclick = async () => {
        const r = await CLOUD.sb.from('community_posts').delete().eq('id', x.dataset.cdel);
        if (r.error) return toast(r.error.message);
        CM.posts[b] = null;
        R.community();
      }),
  );
  $$('[data-crep]').forEach(
    x =>
      (x.onclick = async () => {
        const r = await CLOUD.sb.rpc('community_report', { p_id: x.dataset.crep });
        if (r.error) return toast(r.error.message);
        x.textContent = 'Reported';
        x.disabled = true;
        toast('Thank you. We will check it.');
      }),
  );
  cmFeedbackBind();
  if (kid) lvBind();
}

function cmFeedbackHTML() {
  return `<section class="cm-fb" aria-labelledby="fbH"><aside class="fb-side"><span class="fb-big" aria-hidden="true">${ic('pen', 40)}</span><h2 id="fbH">Tell us anything</h2><p>Ideas, problems or kind words. It goes straight to our team, and we read every message.</p><p class="fb-or">Or email <a href="mailto:lahlahlearn@gmail.com">lahlahlearn@gmail.com</a></p></aside>
   <form id="fbF" name="feedback" class="fb-form" novalidate>
    <p hidden><label>Leave empty <input name="bot-field"></label></p>
    <div class="fb-k" role="radiogroup" aria-label="Kind of feedback">${[
      ['idea', 'Idea', 'spark', '#8a5fd0'],
      ['problem', 'Problem', 'shield', '#e0483e'],
      ['praise', 'Praise', 'heart', '#e86aa6'],
      ['other', 'Other', 'pen', '#3f86d8'],
    ]
      .map(
        ([k, l, i, c], n) =>
          `<label style="--c:${c}"><input type="radio" name="kind" value="${k}" ${n === 0 ? 'checked' : ''}><span>${ic(i, 22)}<b>${l}</b></span></label>`,
      )
      .join('')}</div>
    <div class="fb-2"><label class="stack" style="gap:6px"><b class="small">Your name</b><input class="in" name="name" maxlength="60" autocomplete="name"></label>
    <label class="stack" style="gap:6px"><b class="small">Email (optional, so we can reply)</b><input class="in" type="email" name="email" maxlength="120" autocomplete="email" value="${esc((CLOUD && CLOUD.user && CLOUD.user.email) || '')}"></label></div>
    <label class="stack" style="gap:6px"><b class="small">Message</b><textarea class="in" name="message" rows="5" maxlength="2000" required placeholder="What should we know?"></textarea></label>
    <button class="btn pri fb-send" type="submit">${ic('arrow', 18)} Send feedback</button>
    <p class="small" id="fbM" role="status" aria-live="polite" style="margin:0"></p></form></section>`;
}

function cmFeedbackBind() {
  const f = $('#fbF');
  if (!f) return;
  f.onsubmit = async e => {
    e.preventDefault();
    const d = new FormData(f),
      m = $('#fbM');
    if (!String(d.get('message') || '').trim()) {
      m.textContent = 'Please write a message.';
      return;
    }
    const em = String(d.get('email') || '').trim();
    if (em && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) {
      m.textContent = 'Please check the email address.';
      return;
    }
    d.set('form-name', 'feedback');
    d.set('page', location.href.split('#')[0]);
    const btn = $('button[type=submit]', f);
    btn.disabled = true;
    m.textContent = 'Sending…';
    try {
      /* our own server saves it and emails the team; Netlify Forms is the backup */
      let ok = false,
        msg = '';
      try {
        if (CFG && CFG.supabaseUrl) {
          const r = await fetch(CFG.supabaseUrl.replace(/\/$/, '') + '/functions/v1/feedback', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', apikey: CFG.supabaseAnonKey || '' },
            body: JSON.stringify(Object.fromEntries(d)),
          });
          const j = await r.json().catch(() => ({}));
          ok = r.ok && j.ok;
          msg = j.error || '';
        }
      } catch (e) {}
      if (!ok && msg) {
        m.textContent = msg;
        return;
      }
      if (!ok) {
        const r = await fetch('/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams(d).toString(),
        });
        if (!r.ok) throw new Error(r.status);
      }
      f.reset();
      m.textContent = 'Thank you! Your feedback reached the LahLahLearn team.';
      toast('Feedback sent. Thank you!');
    } catch (err) {
      const body = encodeURIComponent(`${d.get('kind')}: ${d.get('message')}\n\nFrom: ${d.get('name') || ''} ${em}`);
      m.innerHTML = `We could not send it from here. <a href="mailto:lahlahlearn@gmail.com?subject=LahLahLearn%20feedback&body=${body}">Send it by email instead</a>.`;
    } finally {
      btn.disabled = false;
    }
  };
}

export function init() {
  R.community = pageCommunity;
}
