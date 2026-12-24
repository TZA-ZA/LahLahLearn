import { ICON } from '../art/icons.js';
import { CH } from '../challenges/pieces.js';
import { $, SR, TAU, esc, pick } from '../core/helpers.js';
import { S, earnedMax, emit, save, zoneOpen } from '../core/save.js';
import { confetti } from '../effects/particles.js';
import { OP_SVG } from '../intro/film.js';
import { PL, stopWalking, toggleRide } from '../player/player.js';
import { confettiCard, runQuiz } from '../quiz/quiz.js';
import { giveSticker } from '../rewards/levels.js';
import { chestMesh } from '../scene/collectibles.js';
import { zoneSpot } from '../scene/platforms.js';
import { sfx, speak } from '../sound/audio.js';
import { EMOJI_FONT, T, add, canvasTex, glowTex, scene, sprite, std } from '../three/core.js';
import { TIME } from '../three/loop.js';
import { addCoins, addGems } from '../ui/hud.js';
import { enqueue, hideOv, modalOpen, showOv, toast } from '../ui/messages.js';
import { NZ, WSC, ZONES, terrainH } from '../world/zones.js';

/* ================= The Lost Starlight Crown =================
   One golden chest under the sea near the castle. It can only be opened once you reach the last island.
   The app (when the journey runs inside LahLahLearn) asks the server, so only the first explorer in the world wins it. */
export const OP = { x: 0, y: -4, z: 0, m: null, beam: null, sp: null, st: null, asked: 0, told: 0, wait: 0 };

export function buildTreasure() {
  const zi = NZ - 1,
    Z = ZONES[zi],
    p = zoneSpot(zi, { water: 1, hmin: -4.4, hmax: -2.6, d0: Z.r + 6, d1: Z.r + 28, clear: 3 });
  OP.x = p[0];
  OP.z = p[1];
  OP.y = terrainH(p[0], p[1]);
  const m = chestMesh();
  m.scale.setScalar(1.9);
  m.position.set(OP.x, OP.y, OP.z);
  m.rotation.y = SR() * TAU;
  m.traverse(o => {
    if (o.isMesh) {
      o.material = o.material.clone();
      o.material.color.lerp(new T.Color('#ffcf3a'), 0.5);
      o.material.metalness = 0.55;
      o.material.roughness = 0.28;
      o.material.emissive = new T.Color('#4a2c00');
      o.material.emissiveIntensity = 0.35;
    }
  });
  scene.add(m);
  OP.m = m;
  if (S.treasure && S.treasure.won) m.userData.lid.rotation.x = -1.9;
  const bm = new T.MeshBasicMaterial({
    color: 0xffd23f,
    transparent: true,
    opacity: 0,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
  });
  OP.beam = new T.Mesh(new T.CylinderGeometry(0.7, 1.6, 46, 18, 1, true), bm);
  OP.beam.position.set(OP.x, OP.y + 23, OP.z);
  scene.add(OP.beam);
  OP.sp = sprite(glowTex(255, 210, 80), 7, { blending: T.AdditiveBlending, opacity: 0 });
  OP.sp.position.set(OP.x, OP.y + 2.2, OP.z);
  scene.add(OP.sp);
  emit('treasure-ask');
}

/* ---- the 4 map pieces: each sits on a glowing stone on its own island and is won with a harder challenge.
   With all 4 the map shows the X, the crown's light switches on, and the Crown Guardian asks one last challenge. ---- */
const MP_Z = [1, 3, 5, 6];

const MP_GAME = ['count', 'shapes', 'bigger', 'spell'];

export const MP = { list: [] };

export const piecesN = () => (S.mapP || []).length;

export const hasPiece = k => (S.mapP || []).includes(k);

function pieceTex(k) {
  return canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = '#f3dfb0';
    x.beginPath();
    const jag = (a, b, c, d) => {
      x.lineTo(a, b);
      for (let i = 1; i < 6; i++) x.lineTo(a + ((c - a) * i) / 6 + (i % 2 ? 6 : -6), b + ((d - b) * i) / 6 + (i % 2 ? -6 : 6));
      x.lineTo(c, d);
    };
    x.moveTo(10, 10);
    jag(10, 10, 246, 10);
    jag(246, 10, 246, 246);
    jag(246, 246, 10, 246);
    jag(10, 246, 10, 10);
    x.fill();
    x.strokeStyle = '#8a5a2b';
    x.lineWidth = 6;
    x.stroke();
    x.strokeStyle = '#c98a4a';
    x.lineWidth = 5;
    x.setLineDash([12, 10]);
    x.beginPath();
    x.moveTo(k % 2 ? 0 : 256, k < 2 ? 60 : 200);
    x.bezierCurveTo(128, 40 + k * 30, 90, 220 - k * 20, k % 2 ? 256 : 0, 150);
    x.stroke();
    x.setLineDash([]);
    x.font = 'bold 64px Fredoka,system-ui,sans-serif';
    x.fillStyle = '#8a5a2b';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(String(k + 1), 128, 128);
    x.font = '40px ' + EMOJI_FONT;
    x.fillText(['🌴', '⛰️', '🌊', '🌋'][k], 128, 200);
  });
}

export function buildPieces() {
  MP.list = MP_Z.map((zi, k) => {
    const p = zoneSpot(zi, { clear: 3, pm: 4, d0: 5 }),
      y = Math.max(0, terrainH(p[0], p[1])),
      g = new T.Group();
    g.position.set(p[0], y, p[1]);
    const st = std('#b9b3a6', { roughness: 0.9 });
    add(new T.CylinderGeometry(0.9, 1.1, 0.7, 10), st, 0, 0.35, 0, g);
    add(new T.CylinderGeometry(0.7, 0.9, 0.25, 10), std('#d8d2c4', { roughness: 0.8 }), 0, 0.82, 0, g);
    const pc = new T.Group();
    pc.position.y = 2.1;
    g.add(pc);
    const m = new T.Mesh(
      new T.PlaneGeometry(1.5, 1.5),
      new T.MeshBasicMaterial({ map: pieceTex(k), transparent: true, side: T.DoubleSide }),
    );
    pc.add(m);
    [-1, 1].forEach(s => {
      const r = add(new T.CylinderGeometry(0.09, 0.09, 1.6, 10), std('#a0672f', { roughness: 0.6 }), s * 0.78, 0, 0, pc);
    });
    const gl = sprite(glowTex(255, 220, 120), 3.6, { blending: T.AdditiveBlending, opacity: 0.6 });
    gl.position.y = 2.1;
    g.add(gl);
    scene.add(g);
    return { k, zi, x: p[0], z: p[1], y, g, pc, gl, asked: 0 };
  });
}

function updPieces(P) {
  MP.list.forEach(m => {
    const got = hasPiece(m.k),
      open = zoneOpen(m.zi);
    m.g.visible = open && !got;
    if (!m.g.visible) return;
    m.pc.rotation.y += 0.02;
    m.pc.position.y = 2.1 + Math.sin(TIME * 2 + m.k) * 0.15;
    m.gl.material.opacity = 0.45 + Math.sin(TIME * 3 + m.k) * 0.2;
    const d = Math.hypot(m.x - P.x, m.z - P.z);
    if (d < 2.6 && !modalOpen() && !CH && !m.asked) {
      m.asked = 1;
      pieceChallenge(m);
    } else if (d > 6) m.asked = 0;
  });
}

function pieceChallenge(m) {
  stopWalking();
  if (PL.vk) toggleRide();
  sfx('magic');
  showOv(
    `<div class="card reward mp-card" role="dialog" aria-modal="true" aria-label="Map piece ${m.k + 1}"><div class="mp-art">${mpSlots(m.k)}</div><h2>🗺️ Map piece ${m.k + 1} of 4</h2><p>Win this challenge to take the piece. It is a bit harder than a normal stop!</p><div class="row"><button class="btn go" data-focus id="mpGo">${ICON('play', 24)}<span class="lb">Start</span></button><button class="btn" id="mpNo"><span class="lb">Later</span></button></div></div>`,
  );
  try {
    speak('Map piece ' + (m.k + 1) + ' of 4! Win this challenge to take it.');
  } catch (e) {}
  $('#mpNo').onclick = () => hideOv();
  $('#mpGo').onclick = () => {
    hideOv();
    const st = {
      t: MP_GAME[m.k],
      zone: m.zi,
      idx: -1,
      i: '🗺️',
      n: 'Map piece challenge',
      label: 'Map piece ' + (m.k + 1) + ' of 4',
      hard: 1,
    };
    runQuiz(st, stars => {
      if (stars >= 2) {
        S.mapP = [...new Set([...(S.mapP || []), m.k])].sort();
        save();
        emit('map-piece', { piece: m.k + 1, total: piecesN() });
        confetti(m.x, m.y + 2, m.z, 50);
        sfx('star', 5);
        addCoins(40);
        const n = piecesN();
        enqueue(done => {
          showOv(
            `<div class="card reward mp-card"><div class="mp-art">${mpSlots()}</div><h2>${n >= 4 ? 'The map is complete!' : 'You got map piece ' + (m.k + 1) + '!'}</h2><p>${n >= 4 ? 'The red circle on the map shows where the Lost Starlight Crown might be. Search inside it and dive!' : 'The red circle on the map got smaller. ' + n + ' of 4 pieces.'}</p><p><b>+40 🪙</b></p><button class="btn go" data-focus id="mpOk">${ICON('check', 24)}<span class="lb">OK</span></button></div>`,
          );
          try {
            speak(n >= 4 ? 'The map is complete! Look for the red X.' : 'You have ' + n + ' of 4 map pieces!');
          } catch (e) {}
          $('#mpOk').onclick = () => {
            hideOv();
            done();
          };
        });
      } else {
        toast('So close! Try again to win the map piece 💪', 3600);
        m.asked = 0;
      }
    });
  };
}

export function mpSlots(hi) {
  return `<div class="mp-sl">${[0, 1, 2, 3].map(k => `<i class="${hasPiece(k) ? 'on' : ''}${k === hi ? ' hi' : ''}">${hasPiece(k) ? ['🌴', '⛰️', '🌊', '🌋'][k] : k + 1}</i>`).join('')}</div>`;
}

/* the Crown Guardian: one last, harder challenge before the chest opens */
function guardian() {
  stopWalking();
  showOv(
    `<div class="card reward mp-card" role="dialog" aria-modal="true" aria-label="Crown Guardian"><div class="mp-art"><span style="font-size:64px">🐉</span></div><h2>The Crown Guardian</h2><p>"Only a clever explorer may open this chest. Win my challenge!"</p><div class="row"><button class="btn go" data-focus id="gdGo">${ICON('play', 24)}<span class="lb">I'm ready</span></button><button class="btn" id="gdNo"><span class="lb">Later</span></button></div></div>`,
  );
  try {
    speak('I am the Crown Guardian. Only a clever explorer may open this chest. Win my challenge!');
  } catch (e) {}
  $('#gdNo').onclick = () => {
    hideOv();
    OP.asked = 0;
  };
  $('#gdGo').onclick = () => {
    hideOv();
    runQuiz(
      { t: pick(['count', 'bigger', 'shapes']), zone: NZ - 1, idx: -1, i: '🐉', n: 'Crown Guardian', label: 'The last challenge', hard: 2 },
      stars => {
        if (stars >= 2) opFound();
        else {
          toast('The Guardian says: try again, brave explorer!', 3600);
          OP.asked = 0;
        }
      },
    );
  };
}

/* the map pieces never show the exact spot: each one shrinks a red circle that the crown is somewhere inside */
export function crownArea() {
  const n = piecesN();
  if (!n || !OP.m) return null;
  const r = [0, 60, 40, 24, 12][Math.min(4, n)] * WSC,
    h = (((OP.x * 73.1 + OP.z * 19.7) % 1) + 1) % 1,
    a = h * TAU + n * 1.7,
    off = r * 0.55;
  return { x: OP.x + Math.cos(a) * off, z: OP.z + Math.sin(a) * off, r };
}

export function opGone() {
  return !!(OP.st && OP.st.found && !OP.st.mine && !(S.treasure && S.treasure.won));
}

export function updTreasure(P, em) {
  if (!OP.m) return;
  updPieces(P);
  const pcs = piecesN(),
    hid = pcs < 4 && !(S.treasure && S.treasure.won);
  OP.m.visible = !hid;
  if (hid) {
    OP.beam.material.opacity = 0;
    OP.sp.material.opacity = 0;
    return;
  }
  const can = em >= NZ - 1,
    won = S.treasure && S.treasure.won,
    gone = opGone();
  const A = crownArea(),
    near = won || (A && Math.hypot(P.x - A.x, P.z - A.z) < A.r + 8);
  OP.vis = (OP.vis || 0) + ((near ? 1 : 0) - (OP.vis || 0)) * 0.03;
  OP.beam.material.opacity = can && !won && !gone ? (0.16 + Math.sin(TIME * 2) * 0.06) * OP.vis : 0;
  OP.beam.rotation.y += 0.01;
  OP.sp.material.opacity = can && !gone ? (0.55 + Math.sin(TIME * 3) * 0.25) * OP.vis : 0;
  const d = Math.hypot(OP.x - P.x, OP.z - P.z);
  if (d < 2.8 && Math.abs(P.y - OP.y) < 3.2 && !modalOpen()) {
    if (!can) {
      if (!OP.told) {
        OP.told = 1;
        toast('💎 The Lost Starlight Crown! It opens when you reach the last island.', 4200);
        sfx('tick');
      }
      return;
    }
    if (won) {
      if (!OP.told) {
        OP.told = 1;
        toast('👑 Your Lost Starlight Crown. You found it first!', 4200);
      }
      return;
    }
    if (gone) {
      if (!OP.told) {
        OP.told = 1;
        toast('💎 ' + (OP.st.name || 'Another explorer') + ' found this treasure first.', 4200);
      }
      return;
    }
    if (!OP.asked) {
      OP.asked = 1;
      guardian();
    }
  } else if (d > 7) {
    OP.told = 0;
    if (!OP.wait) OP.asked = 0;
  }
}

function opFound() {
  OP.m.userData.lid.rotation.x = -0.6;
  sfx('chest');
  confetti(OP.x, OP.y + 2, OP.z, 60);
  const inApp = window.parent && window.parent !== window;
  if (!inApp) {
    opCard('found-local');
    return;
  }
  OP.wait = 1;
  emit('treasure-found', { zone: earnedMax() });
  toast('💎 Checking the treasure map…', 6000);
  clearTimeout(OP.to);
  OP.to = setTimeout(() => {
    if (OP.wait) {
      OP.wait = 0;
      opCard('offline');
    }
  }, 9000);
}

function opResult(d) {
  OP.wait = 0;
  clearTimeout(OP.to);
  if (d.error || d.offline) {
    opCard(d.offline ? 'offline' : 'error', d);
    return;
  }
  OP.st = { found: true, name: d.name, at: d.at, mine: !!d.won };
  if (d.won) {
    S.treasure = { won: 1, at: d.at || new Date().toISOString(), name: d.name };
    OP.m.userData.lid.rotation.x = -1.9;
    save();
    giveSticker('x-onepiece');
    addCoins(500);
    addGems(20);
    opCard('won', d);
  } else {
    OP.m.userData.lid.rotation.x = 0;
    addCoins(30);
    opCard('lost', d);
  }
}

function opCard(kind, d) {
  const when = d && d.at ? new Date(d.at).toLocaleDateString() : '';
  const T2 = {
    won: ['You found it first!', 'You are the ONE explorer in the whole world who found the Lost Starlight Crown!', '+500 🪙  +20 💎  👑'],
    lost: [
      'Found already!',
      ((d && d.name) || 'Another explorer') + ' found it first' + (when ? ' on ' + when : '') + '. Here are 30 coins for a great search!',
      '+30 🪙',
    ],
    'found-local': ['You found it!', 'Open the 3D Journey in LahLahLearn to claim the Lost Starlight Crown.', ''],
    offline: ['Almost!', 'We could not check the treasure map right now. Come back and try again.', ''],
    error: ['Almost!', 'We could not check the treasure map right now. Come back and try again.', ''],
  }[kind] || ['', ''];
  enqueue(done => {
    showOv(
      `<div class="card reward op-card"><i class="tape"></i>${OP_SVG}<h2>${kind === 'won' ? '👑 ' : ''}${esc(T2[0])}</h2><p>${esc(T2[1])}</p>${T2[2] ? `<p><b>${T2[2]}</b></p>` : ''}<button class="btn go" data-focus id="opOk">${ICON('check', 24)}<span class="lb">OK</span></button></div>`,
    );
    if (kind === 'won') confettiCard();
    try {
      speak(T2[0] + ' ' + T2[1]);
    } catch (e) {}
    $('#opOk').onclick = () => {
      hideOv();
      if (kind !== 'won') OP.asked = 0;
      done();
    };
  });
}

export function init() {
  window.addEventListener('message', e => {
    const d = e.data;
    if (!d || d.source !== 'lahlah-app' || e.source !== window.parent) return;
    if (d.type === 'treasure-status' && !d.offline && !d.error) {
      OP.st = { found: !!d.found, name: d.name, at: d.at, mine: !!d.mine };
      if (d.mine && !(S.treasure && S.treasure.won)) {
        S.treasure = { won: 1, at: d.at, name: d.name };
        save();
        if (OP.m) OP.m.userData.lid.rotation.x = -1.9;
      }
    } else if (d.type === 'treasure-result') opResult(d);
  });
}
