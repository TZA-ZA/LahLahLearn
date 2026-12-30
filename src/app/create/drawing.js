import { penCursor, shrink, spotIn } from '../../shared/mouse';
import { $, $$, lsGet, lsSet, pick, toast } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { save } from '../core/progress.js';
import { teardowns } from '../core/routes.js';
import { award } from '../family/stars.js';
import { growShell } from '../grow/grow.js';
import { growG } from '../grow/marks.js';
import { sfxPop, sfxStar } from '../sound/effects.js';
import { say } from '../voice/say.js';
import { tr } from '../i18n/translate.js';

/* ---- drawing tool dock: one plate slides between tools; drag the grip and throw it to any edge (it turns upright on the sides) ---- */
function drDock(stage, A) {
  const d = document.createElement('div');
  d.className = 'td';
  d.setAttribute('role', 'toolbar');
  d.setAttribute('aria-label', 'Drawing tools');
  d.innerHTML = `<button class="td-grip" aria-label="Move the toolbar" title="Drag me to any side">${ic('grip', 16)}</button><i class="td-div"></i>
   <span class="td-plate" aria-hidden="true"></span>
   <button class="td-b" data-t="pen" aria-label="Pen" title="Pen (P)">${ic('pen', 19)}</button>
   <button class="td-b" data-t="er" aria-label="Eraser" title="Eraser (E)">${ic('eraser', 19)}</button>
   <button class="td-b" data-t="stamp" data-fly="st" aria-label="Stamps" title="Stamps">${ic('star', 19)}<u></u></button>
   <i class="td-div"></i>
   <button class="td-b" data-fly="col" aria-label="Colour" title="Colour"><span class="td-col"></span><u></u></button>
   <button class="td-b" data-fly="sz" aria-label="Brush size" title="Brush size"><span class="td-sz"></span><u></u></button>
   <i class="td-div"></i>
   <button class="td-b" data-a="undo" aria-label="Undo" title="Undo (Z)">${ic('undo', 19)}</button>
   <button class="td-b" data-a="clear" aria-label="Clear the page" title="Clear the page">${ic('trash', 19)}</button>`;
  stage.appendChild(d);
  let edge = 'bottom',
    fly = null,
    pos = { x: 0, y: 0 };
  const btns = $$('.td-b', d),
    plate = $('.td-plate', d);
  const FLY = {
    col: () => DR_COL.map(c => `<button class="td-fc" data-c="${c}" aria-label="Colour ${c}" style="--k:${c}"></button>`).join(''),
    sz: () =>
      [
        [4, 'Small'],
        [8, 'Medium'],
        [16, 'Big'],
      ]
        .map(([v, l]) => `<button class="td-fi" data-s="${v}"><i style="width:${v + 4}px;height:${v + 4}px"></i>${l}</button>`)
        .join(''),
    st: () => DR_STAMPS.map(s => `<button class="td-fs" data-st="${s}" aria-label="Stamp ${s}">${s}</button>`).join(''),
  };
  const sync = () => {
    const s = A.get();
    $('.td-col', d).style.background = s.col;
    $('.td-sz', d).style.cssText = `width:${s.sz + 4}px;height:${s.sz + 4}px;background:${s.col}`;
    const on = btns.find(b => b.dataset.t === s.tool);
    btns.forEach(b => {
      if (b.dataset.t) b.setAttribute('aria-pressed', b === on);
    });
    if (on) {
      plate.style.width = on.offsetWidth + 'px';
      plate.style.height = on.offsetHeight + 'px';
      plate.style.transform = `translate(${on.offsetLeft}px,${on.offsetTop}px)`;
      plate.style.opacity = 1;
    }
    if (s.stamp) $('[data-t=stamp]', d).innerHTML = `<span class="td-em">${s.stamp}</span><u></u>`;
    else $('[data-t=stamp]', d).innerHTML = ic('star', 19) + '<u></u>';
  };
  const closeFly = () => {
    if (fly) {
      fly.el.remove();
      fly.b.setAttribute('aria-expanded', 'false');
      fly = null;
    }
  };
  const openFly = b => {
    const k = b.dataset.fly;
    if (fly && fly.b === b) {
      closeFly();
      return;
    }
    closeFly();
    const el = document.createElement('div');
    el.className = 'td-fly ' + edge;
    el.setAttribute('role', 'menu');
    el.innerHTML = FLY[k]();
    d.appendChild(el);
    const r = b.getBoundingClientRect(),
      dr = d.getBoundingClientRect();
    const z = shrink();
    if (edge === 'bottom' || edge === 'top') el.style.left = (r.left - dr.left + r.width / 2) / z + 'px';
    else el.style.top = (r.top - dr.top + r.height / 2) / z + 'px';
    fly = { el, b };
    b.setAttribute('aria-expanded', 'true');
    $$('[data-c]', el).forEach(
      x =>
        (x.onclick = () => {
          A.col(x.dataset.c);
          closeFly();
          sync();
        }),
    );
    $$('[data-s]', el).forEach(
      x =>
        (x.onclick = () => {
          A.size(+x.dataset.s);
          closeFly();
          sync();
        }),
    );
    $$('[data-st]', el).forEach(
      x =>
        (x.onclick = () => {
          A.stamp(x.dataset.st);
          closeFly();
          sync();
        }),
    );
    const f = $('button', el);
    f && f.focus({ preventScroll: true });
  };
  btns.forEach(b => {
    b.setAttribute('aria-haspopup', b.dataset.fly ? 'menu' : 'false');
    b.onclick = () => {
      if (b.dataset.fly) return openFly(b);
      if (b.dataset.t === 'pen') A.pen();
      if (b.dataset.t === 'er') A.er();
      if (b.dataset.a === 'undo') A.undo();
      if (b.dataset.a === 'clear') A.clear();
      closeFly();
      sync();
    };
  });
  /* where the dock sits for an edge, in stage pixels (its centre) */
  const target = e => {
    const W = stage.clientWidth,
      H = stage.clientHeight,
      w = d.offsetWidth,
      h = d.offsetHeight,
      g = 10;
    return e === 'top'
      ? { x: W / 2, y: g + h / 2 }
      : e === 'left'
        ? { x: g + w / 2, y: H / 2 }
        : e === 'right'
          ? { x: W - g - w / 2, y: H / 2 }
          : { x: W / 2, y: H - g - h / 2 };
  };
  const place = (p, anim) => {
    pos = p;
    d.classList.toggle('settle', !!anim);
    d.style.left = p.x + 'px';
    d.style.top = p.y + 'px';
  };
  const dockTo = (e, anim) => {
    const was = edge;
    edge = e;
    d.dataset.edge = e;
    d.classList.toggle('v', e === 'left' || e === 'right');
    if (anim && was !== e) {
      /* keep the side that faces the new wall still while the dock reflows */
    }
    place(target(e), anim);
    setTimeout(sync, anim ? 0 : 0);
    requestAnimationFrame(sync);
  };
  const grip = $('.td-grip', d);
  let drag = null;
  grip.onpointerdown = e => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    closeFly();
    try {
      grip.setPointerCapture(e.pointerId);
    } catch (_) {}
    const r = stage.getBoundingClientRect(),
      at = spotIn(e, r);
    drag = { dx: at.x - pos.x, dy: at.y - pos.y, r, s: [[e.timeStamp, pos.x, pos.y]] };
    d.classList.add('drag');
    d.classList.remove('settle');
  };
  grip.onpointermove = e => {
    if (!drag) return;
    const W = stage.clientWidth,
      H = stage.clientHeight,
      hw = d.offsetWidth / 2,
      hh = d.offsetHeight / 2;
    const at = spotIn(e, drag.r),
      x = Math.max(hw, Math.min(W - hw, at.x - drag.dx)),
      y = Math.max(hh, Math.min(H - hh, at.y - drag.dy));
    place({ x, y });
    drag.s.push([e.timeStamp, x, y]);
    if (drag.s.length > 8) drag.s.shift();
  };
  grip.onpointerup = grip.onpointercancel = e => {
    if (!drag) return;
    const s = drag.s.filter(q => e.timeStamp - q[0] < 100),
      a = s[0],
      b = s[s.length - 1];
    drag = null;
    d.classList.remove('drag');
    let vx = 0,
      vy = 0;
    if (a && b && b[0] > a[0]) {
      vx = (b[1] - a[1]) / (b[0] - a[0]);
      vy = (b[2] - a[2]) / (b[0] - a[0]);
    }
    const W = stage.clientWidth,
      H = stage.clientHeight,
      px = pos.x + vx * 120,
      py = pos.y + vy * 120;
    const ds = [
      ['bottom', H - py],
      ['top', py],
      ['left', px],
      ['right', W - px],
    ].sort((m, n) => m[1] - n[1]);
    dockTo(ds[0][0], true);
  };
  const NX = { bottom: 'left', left: 'top', top: 'right', right: 'bottom' };
  grip.onkeydown = e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      dockTo(NX[edge], true);
    }
  };
  d.onkeydown = e => {
    if (e.key === 'Escape' && fly) {
      closeFly();
      return;
    }
    const items = [grip, ...btns],
      i = items.indexOf(document.activeElement);
    if (i < 0) return;
    const v = edge === 'left' || edge === 'right',
      nx = v ? 'ArrowDown' : 'ArrowRight',
      pv = v ? 'ArrowUp' : 'ArrowLeft';
    if (e.key === nx || e.key === pv) {
      e.preventDefault();
      items[(i + (e.key === nx ? 1 : -1) + items.length) % items.length].focus();
    }
  };
  const outside = e => {
    if (fly && !d.contains(e.target)) closeFly();
  };
  document.addEventListener('pointerdown', outside, true);
  let hover = false;
  stage.addEventListener('pointerenter', () => (hover = true));
  stage.addEventListener('pointerleave', () => (hover = false));
  const keys = e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || /INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '')) return;
    if (!hover && !stage.contains(document.activeElement)) return;
    const k = e.key.toLowerCase();
    if (k === 'p') {
      A.pen();
      sync();
    } else if (k === 'e') {
      A.er();
      sync();
    } else if (k === 'z') {
      A.undo();
    } else return;
    e.preventDefault();
  };
  document.addEventListener('keydown', keys);
  const ro = new ResizeObserver(() => {
    if (!drag) place(target(edge), false);
  });
  ro.observe(stage);
  teardowns.push(() => {
    document.removeEventListener('pointerdown', outside, true);
    document.removeEventListener('keydown', keys);
    ro.disconnect();
  });
  dockTo('bottom', false);
  sync();
}

/* free drawing */
export function mkCanvas(box, { size, ratio = 1 }) {
  const cv = document.createElement('canvas'),
    dpr = Math.min(2, devicePixelRatio || 1),
    w = size,
    h = Math.round(size * ratio);
  cv.width = w * dpr;
  cv.height = h * dpr;
  cv.style.width = w + 'px';
  cv.style.height = h + 'px';
  cv.className = 'dr-cv';
  box.appendChild(cv);
  const c = cv.getContext('2d');
  c.scale(dpr, dpr);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  return { cv, c, w, h, dpr };
}

const DR_COL = ['#2b2b2b', '#e0463c', '#f28c28', '#f5c842', '#4fae62', '#3f86d8', '#8a5fd0', '#f48fb8', '#8a5a3a', '#ffffff'];

const DR_IDEAS = [
  'a sun',
  'a house',
  'a cat',
  'a rainbow',
  'a tree',
  'a fish',
  'a car',
  'a flower',
  'your family',
  'a robot',
  'the moon',
  'your favourite food',
];

const DR_STAMPS = ['⭐', '❤️', '🌈', '🦋', '🐶', '🌸'];

export function drawStart() {
  const gal = () => {
    try {
      return JSON.parse(lsGet('ll.gallery') || '[]');
    } catch (e) {
      return [];
    }
  };
  let tool = 'pen',
    col = DR_COL[1],
    sz = 8,
    stamp = '',
    undo = [],
    drawing = false,
    last = null;
  $('#page').innerHTML = growShell(
    'Draw',
    'learn',
    `<div class="dr"><div class="dr-wrap" id="drw"></div>
    <div class="row" style="justify-content:center;gap:10px"><button class="btn sun" id="drIdea">${ic('star', 16)} Give me an idea</button><button class="btn pri" id="drSave">Save</button><button class="btn" id="drDl">Download</button></div><p class="gr-tip" id="dridea" hidden></p>
    <div class="gr-sec"><div class="gr-sh"><span class="gr-n">★</span><div><h3>My drawings</h3></div></div><div id="drtg" class="row" style="margin-bottom:10px"></div><div class="dr-gal" id="drgal"></div></div></div>`,
    { e: '🎨', sub: 'Draw anything you like.', c: '--coral' },
  );
  const W = Math.min(640, Math.max(260, Math.min(innerWidth - 48, 640))),
    { cv, c } = mkCanvas($('#drw'), { size: W, ratio: 0.72 });
  const fill = () => {
    c.fillStyle = '#fff';
    c.fillRect(0, 0, cv.width, cv.height);
  };
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  fill();
  c.restore();
  const snap = () => {
    try {
      undo.push(c.getImageData(0, 0, cv.width, cv.height));
      if (undo.length > 15) undo.shift();
    } catch (e) {}
  };
  const pos = e => {
    const r = cv.getBoundingClientRect();
    return [(e.clientX - r.left) * (W / r.width), (e.clientY - r.top) * ((W * 0.72) / r.height)];
  };
  cv.onpointerdown = e => {
    e.preventDefault();
    cv.setPointerCapture(e.pointerId);
    snap();
    const p = pos(e);
    if (stamp) {
      c.font = '48px serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(stamp, p[0], p[1]);
      sfxPop && sfxPop();
      return;
    }
    drawing = true;
    last = p;
    c.strokeStyle = tool === 'er' ? '#fff' : col;
    c.lineWidth = tool === 'er' ? sz * 2.5 : sz;
    c.beginPath();
    c.moveTo(p[0], p[1]);
    c.lineTo(p[0] + 0.01, p[1]);
    c.stroke();
  };
  cv.onpointermove = e => {
    if (!drawing) return;
    const p = pos(e);
    c.beginPath();
    c.moveTo(last[0], last[1]);
    c.lineTo(p[0], p[1]);
    c.stroke();
    last = p;
  };
  cv.onpointerup = cv.onpointercancel = () => {
    drawing = false;
  };
  cv.style.touchAction = 'none';
  /* the mouse shows the line that will come: its place, its width and its colour */
  const tip = () => {
    const k = cv.getBoundingClientRect().width / W || 1;
    cv.style.cursor = stamp ? 'copy' : penCursor((tool === 'er' ? sz * 2.5 : sz) * k, tool === 'er' ? '#ffffff' : col);
  };
  cv.addEventListener('pointerenter', tip);
  drDock($('#drw'), {
    get: () => ({ tool: stamp ? 'stamp' : tool, col, sz, stamp }),
    pen: () => {
      tool = 'pen';
      stamp = '';
    },
    er: () => {
      tool = 'er';
      stamp = '';
    },
    col: c => {
      col = c;
      if (tool === 'er' || stamp) {
        tool = 'pen';
        stamp = '';
      }
    },
    size: v => {
      sz = v;
    },
    stamp: s => {
      stamp = s;
    },
    undo: () => {
      const s = undo.pop();
      if (s) c.putImageData(s, 0, 0);
    },
    clear: () => {
      snap();
      c.save();
      c.setTransform(1, 0, 0, 1, 0, 0);
      fill();
      c.restore();
    },
  });
  $('#drIdea').onclick = () => {
    const t = pick(DR_IDEAS);
    const e = $('#dridea');
    e.hidden = false;
    e.textContent = 'Draw ' + t + '!';
    say(tr('Draw ' + t));
  };
  const thumb = () => {
    const t = document.createElement('canvas');
    t.width = 240;
    t.height = Math.round(240 * 0.72);
    t.getContext('2d').drawImage(cv, 0, 0, t.width, t.height);
    return t.toDataURL('image/jpeg', 0.7);
  };
  let radMode = false,
    radRot = 0,
    radSel = 0;
  const showGal = () => {
    const g = gal(),
      box = $('#drgal'),
      tgb = $('#drtg');
    tgb.innerHTML =
      g.length >= 3
        ? `<button class="dr-b" id="drRad" aria-pressed="${radMode}">${radMode ? 'Show as grid' : 'Show as circle'}</button>`
        : '';
    if (!g.length) {
      box.className = 'dr-gal';
      box.innerHTML = '<p class="muted">Nothing saved yet.</p>';
    } else if (radMode && g.length >= 3) {
      box.className = '';
      radSel = Math.min(radSel, g.length - 1);
      box.innerHTML = `<div class="dr-rad" id="drr"><div class="dr-rc"><img src="${g[radSel]}" alt="Drawing ${radSel + 1}"></div>${g.map((u, i) => `<button class="dr-rt ${i === radSel ? 'on' : ''}" data-i="${i}" aria-label="Drawing ${i + 1}"><img src="${u}" alt=""></button>`).join('')}</div>`;
      const rr = $('#drr'),
        ts = $$('.dr-rt', rr),
        place = () => {
          const R = Math.min(rr.clientWidth, 420) / 2 - 34;
          ts.forEach((t, i) => {
            const a = (i / ts.length) * 6.2832 - 1.5708 + (radRot * Math.PI) / 180;
            t.style.transform =
              'translate(' + Math.cos(a) * R + 'px,' + Math.sin(a) * R + 'px) rotate(' + ((a * 180) / Math.PI + 90) + 'deg)';
          });
        };
      place();
      let dn = null,
        mv = 0;
      rr.addEventListener('pointerdown', e => {
        dn = e.clientX;
        mv = 0;
      });
      addEventListener('pointerup', () => {
        dn = null;
      });
      rr.addEventListener('pointermove', e => {
        if (dn === null) return;
        const d = e.clientX - dn;
        dn = e.clientX;
        mv += Math.abs(d);
        radRot += d * 0.5;
        place();
      });
      ts.forEach(
        t =>
          (t.onclick = () => {
            if (mv > 6) return;
            radSel = +t.dataset.i;
            showGal();
          }),
      );
    } else {
      box.className = 'dr-gal';
      box.innerHTML = g
        .map(
          (u, i) =>
            `<div class="dr-th"><img src="${u}" alt="Drawing ${i + 1}"><button class="dr-x" data-d="${i}" aria-label="Delete drawing ${i + 1}">${ic('x', 14)}</button></div>`,
        )
        .join('');
      $$('.dr-x').forEach(
        b =>
          (b.onclick = () => {
            const g2 = gal();
            g2.splice(+b.dataset.d, 1);
            lsSet('ll.gallery', JSON.stringify(g2));
            showGal();
          }),
      );
    }
    const rb = $('#drRad');
    if (rb)
      rb.onclick = () => {
        radMode = !radMode;
        showGal();
      };
  };
  $('#drSave').onclick = () => {
    const g = gal();
    g.unshift(thumb());
    lsSet('ll.gallery', JSON.stringify(g.slice(0, 8)));
    showGal();
    toast('Saved!');
    sfxStar(3);
    if (!growG().drawn) {
      growG().drawn = 1;
      award(3);
      save();
    }
  };
  $('#drDl').onclick = () => {
    const a = document.createElement('a');
    a.href = cv.toDataURL('image/png');
    a.download = 'my-drawing.png';
    a.click();
  };
  showGal();
}
