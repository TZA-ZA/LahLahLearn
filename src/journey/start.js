import { buildFish } from './animals/fish.js';
import { buildAnimals } from './animals/land.js';
import { buildSea } from './animals/open-sea.js';
import { ICON, MASCOT_ART } from './art/icons.js';
import { loadPics, watchPics } from './art/pics';
import { $, $$, todayStr } from './core/helpers.js';
import { S, SAVE_KEY, lsSet, needXP, save } from './core/save.js';
import { introPage } from './intro/pages.js';
import { welcome } from './intro/welcome';
import { setupInput } from './player/input.js';
import { setupFriends } from './player/friends.js';
import { makePlayer, rideBtn } from './player/player.js';
import { openQuests, questInit } from './quests/daily.js';
import { buildPieces, buildTreasure } from './quests/treasure.js';
import { buildButterflies, zoneGroups } from './scene/butterflies.js';
import { buildBabies, buildChests, buildCoins, buildPearls, refreshCoins } from './scene/collectibles.js';
import { buildGarden } from './scene/garden.js';
import { buildIslands } from './scene/islands.js';
import { applyMagic } from './scene/magic.js';
import { buildPath, buildTransitions } from './scene/path.js';
import { buildDecor, buildLandmarks } from './scene/plants.js';
import { seeThrough } from './three/see-through';
import { buildPlatforms } from './scene/platforms.js';
import { buildSky } from './scene/sky-dome.js';
import { buildSigns, buildStops, drawStopSign } from './scene/stops.js';
import { buildWater } from './scene/water.js';
import { openAlbum } from './shop/album.js';
import { closeShop, openShop } from './shop/shop.js';
import { auInit } from './sound/audio.js';
import {
  T,
  W,
  ambL,
  hemiL,
  renderer,
  scene,
  setAmbL,
  setCamera,
  setHemiL,
  setRenderer,
  setScene,
  setSunL,
  set_SHADER_FAIL,
  set_T,
  sunL,
} from './three/core.js';
import { firstLook, loop, setClock } from './three/loop.js';
import { reserve } from './three/paths.js';
import { applyMode, openAdjust } from './ui/adjust.js';
import { closeDrawer, cycleTod, openDrawer, todBtn } from './ui/drawer.js';
import { addCoins, addGems, hud, nextGoal } from './ui/hud.js';
import { openMap } from './ui/map.js';
import { enqueue, modalOpen, toast } from './ui/messages.js';
import { closePanel } from './ui/panels.js';
import { openSettings } from './ui/settings.js';
import { jcard } from './ui/stop-card.js';
import { N_STOPS, STOPS } from './world/stops-plan.js';
import { START, ZONES } from './world/zones.js';

const loadThree = () => import('three');

/* The film plays while the islands are built, so every part is one step and the browser gets a moment after each of them.
   Otherwise the film, its words and its voice would stand still for seconds. */
const rest = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
async function buildWorld() {
  /* colours are written as sRGB; convert them so lighting and filmic tone mapping work in linear light */
  if (!T.Color.prototype._lin) {
    const sh = T.Color.prototype.setHex,
      ss = T.Color.prototype.setStyle;
    let inS = 0;
    T.Color.prototype.setHex = function (h) {
      sh.call(this, h);
      if (!inS) this.convertSRGBToLinear();
      return this;
    };
    T.Color.prototype.setStyle = function (v) {
      inS++;
      try {
        ss.call(this, v);
      } finally {
        inS--;
      }
      return this.convertSRGBToLinear();
    };
    T.Color.prototype._lin = 1;
  }
  const ce = console.error;
  console.error = function () {
    try {
      const m = String(arguments[0] || '');
      if (/WebGLProgram|shader error|Shader Error|ERROR: 0:/i.test(m)) set_SHADER_FAIL(true);
    } catch (e) {}
    return ce.apply(console, arguments);
  };
  setRenderer(new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  $('#view').appendChild(renderer.domElement);
  setScene(new T.Scene());
  setCamera(new T.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 1100));
  setClock(new T.Clock());
  scene.fog = new T.Fog(0xcdebf4, 90, 320);
  setHemiL(new T.HemisphereLight(0xe4f4ff, 0x9fd28a, 0.62));
  setAmbL(new T.AmbientLight(0xffffff, 0.22));
  scene.add(hemiL, ambL);
  setSunL(new T.DirectionalLight(0xfff0d0, 0.95));
  sunL.castShadow = true;
  sunL.shadow.mapSize.set(1024, 1024);
  const sc = sunL.shadow.camera;
  sc.left = -26;
  sc.right = 26;
  sc.top = 26;
  sc.bottom = -26;
  sc.near = 1;
  sc.far = 140;
  sunL.shadow.bias = -0.0005;
  sunL.shadow.normalBias = 0.02;
  scene.add(sunL, sunL.target);
  const L = $('#ldmsg'),
    step = m => {
      if (L) L.textContent = m;
    };
  step('Making the sea…');
  buildSky();
  await rest();
  buildWater();
  await rest();
  buildIslands();
  await rest();
  buildPath();
  await rest();
  reserve(START[0], START[1], 3);
  step('Building the islands…');
  buildStops();
  await rest();
  buildTransitions();
  await rest();
  seeThrough(buildLandmarks);
  await rest();
  buildPlatforms();
  await rest();
  buildGarden();
  await rest();
  buildBabies();
  await rest();
  buildChests();
  await rest();
  buildPearls();
  await rest();
  buildSigns();
  await rest();
  step('Planting trees…');
  seeThrough(buildDecor);
  await rest();
  buildCoins();
  await rest();
  buildFish();
  await rest();
  try {
    buildSea();
  } catch (e) {
    console.warn('sea', e);
  }
  await rest();
  buildAnimals();
  await rest();
  buildButterflies();
  await rest();
  buildTreasure();
  await rest();
  buildPieces();
  await rest();
  zoneGroups();
  await rest();
  makePlayer();
  setupFriends();
  setupInput();
  questInit();
  await rest();
  applyMode(true);
  hud();
  jcard(true);
  applyMagic();
  rideBtn();
  todBtn();
  $('#bshop').onclick = () => {
    auInit();
    $('#shop').hidden ? openShop() : closeShop();
  };
  $('#bmap').onclick = () => {
    auInit();
    openMap();
  };
  $('#mini').onclick = () => {
    auInit();
    openMap();
  };
  $('#bset').onclick = () => {
    auInit();
    openSettings();
  };
  $('#bquest').onclick = () => {
    auInit();
    $('#panel').hidden ? openQuests() : closePanel();
  };
  $('#balbum').onclick = () => {
    auInit();
    $('#panel').hidden ? openAlbum() : closePanel();
  };
  $('#goal').onclick = () => {
    auInit();
    closeDrawer();
    const g = nextGoal();
    openShop(g ? g.cat : null);
  };
  $('#btod').onclick = () => {
    auInit();
    cycleTod();
  };
  $('#bmenu').onclick = () => {
    auInit();
    $('#drawer').hidden ? openDrawer() : closeDrawer();
  };
  $('#badj').onclick = () => {
    auInit();
    if (!modalOpen()) enqueue(d => openAdjust(d));
  };
  $('#lvl').onclick = () => toast('Level ' + S.lvl + ' · ' + S.xp + '/' + needXP(S.lvl) + ' XP to the next level');
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      const d = todayStr();
      if (S.daily.d !== d) {
        S.daily = { d, coins: {}, gift: 0, hello: {} };
        save();
        if (W.gift) W.gift.visible = true;
        W.coins.forEach(c => (c.got = false));
        refreshCoins();
        questInit();
        hud();
      }
    }
  });
  await firstLook();
  loop();
  const ld = $('#loading');
  ld.classList.add('out');
  setTimeout(() => ld.remove(), 600);
  welcome();
  window.LahLahJourney = Object.assign(window.LahLahJourney || {}, {
    getState: () => JSON.parse(JSON.stringify(S)),
    addCoins: n => addCoins(+n || 0),
    addGems: n => addGems(+n || 0),
    reset: () => {
      lsSet(SAVE_KEY, '');
      location.reload();
    },
  });
}

/* the 3D signs are painted once, so give their pictures and the font a moment to arrive first */

function fontsReady(ms) {
  const F = document.fonts;
  if (!F || !F.load) return Promise.resolve();
  const all = Promise.all([
    loadPics([...STOPS.map(s => s.i), ...ZONES.map(z => z.icon), '🔒', '🗺️', '🏡', '💭']),
    F.load('600 40px Fredoka'),
  ]).catch(() => {});
  all.then(() => {
    if (renderer && W.stops && W.stops.length) for (let i = 0; i < N_STOPS; i++) drawStopSign(i);
  });
  return Promise.race([all, new Promise(r => setTimeout(r, ms || 2000))]);
}

export function init() {
  watchPics();
  /* hand-drawn icons into the page buttons, and Pip on the loading screen */
  $$('[data-ic]').forEach(el => el.insertAdjacentHTML('afterbegin', ICON(el.dataset.ic, +el.dataset.s || 30)));
  {
    const la = $('#ldart');
    if (la) la.innerHTML = MASCOT_ART('b-pip');
  }
  (function dailyReset() {
    const d = todayStr();
    if (S.daily.d !== d) {
      S.daily = { d, coins: {}, gift: 0, hello: {} };
      save();
    }
    if (!S.daily.hello) S.daily.hello = {};
  })();
  window.LahLahJourney = window.LahLahJourney || {};
  try {
    introPage();
  } catch (e) {
    console.warn(e);
  }
  loadThree()
    .then(TH => {
      set_T(TH);
      return fontsReady(2200);
    })
    .then(() =>
      buildWorld().catch(e => {
        console.error(e);
        $('#ldmsg').textContent = 'Something went wrong: ' + e.message;
      }),
    )
    .catch(() => {
      $('#ldmsg').textContent = 'Could not load the 3D engine. Check the internet connection and refresh.';
    });
}
