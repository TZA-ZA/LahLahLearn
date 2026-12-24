import { dolphinMesh } from '../animals/fish.js';
import { TOUCH, rand } from '../core/helpers.js';
import { S } from '../core/save.js';
import { onResize } from '../player/input.js';
import { buildAurora, buildBalloons, buildBirds, buildFlies, buildRain, buildRays, buildShoot, buildSparkle } from './air-life.js';
import { buildButterflies } from './butterflies.js';
import { buildGrass, grassClear, grassOn } from './grass.js';
import { flowers } from './plants.js';
import { farMagic } from '../far/sky';
import { W, renderer, scene, sunL, waterMat } from '../three/core.js';

/* ================= World Magic: the world gets richer as the journey goes on ================= */
export const MAGIC = [
  null,
  ['Wildflowers everywhere!', '🌼', 'Wildflowers and more butterflies'],
  ['Birds and fireflies are back!', '🐦', 'Birds, fireflies and falling leaves'],
  ['The sea is sparkling!', '🐬', 'Sparkling water and dolphins'],
  ['Sunbeams under the sea!', '🎐', 'Sunbeams and glowing jellyfish'],
  ['Night lights!', '🌠', 'Glowing flowers and shooting stars at night'],
  ['Rain and rainbows!', '🌈', 'Rain showers and rainbows'],
  ['Balloons and sky lights!', '🎈', 'Hot-air balloons and northern lights'],
  ['Super sparkle world!', '✨', 'Sparkles everywhere and sharper shadows'],
  ['Kites in the sky!', '🪁', 'Moon kites over every island'],
  ['Lanterns on the water!', '🏮', 'Little lantern boats that glow at night'],
  ['Planets at night!', '🪐', 'Big planets in the night sky'],
  ['The comet is here!', '☄️', 'A comet that crosses the sky'],
];

export const GFX = () => {
  const g = S.settings.gfx;
  return g === 'auto' ? (TOUCH ? 'med' : 'high') : g;
};

export const FX = {
  grass: null,
  birds: null,
  flies: null,
  leaves: null,
  rays: null,
  rain: null,
  snow: null,
  rainbow: null,
  aurora: null,
  balloons: null,
  sparkle: null,
};

export function applyMagic() {
  const m = S.magic;
  if (!FX.grass && grassOn()) buildGrass();
  else if (FX.grass && !grassOn()) grassClear();
  if (m >= 1 && !FX.wild) {
    FX.wild = 1;
    flowers([
      [0, 56],
      [1, 25],
      [6, 25],
      [7, 25],
      [4, 14],
      [8, 34],
      [9, 22],
    ]);
    buildButterflies(18);
  }
  if (m >= 2 && !FX.birds) buildBirds();
  if (m >= 2 && !FX.flies) buildFlies();
  if (m >= 3 && !W.dolphins) {
    W.dolphins = [0, 1].map(() => {
      const g = dolphinMesh();
      g.visible = false;
      scene.add(g);
      return { g, t: 3, wait: rand(3, 8), x: 0, z: 0, dx: 0, dz: 0 };
    });
  }
  if (waterMat && waterMat.uniforms) waterMat.uniforms.uSparkle.value = m >= 3 ? 1 : 0;
  if (m >= 4 && !FX.rays) buildRays();
  if (m >= 6 && !FX.rain) buildRain();
  if (m >= 5 && !FX.shoot) buildShoot();
  if (m >= 7 && !FX.balloons) buildBalloons();
  if (m >= 7 && !FX.aurora) buildAurora();
  if (m >= 8 && !FX.sparkle) buildSparkle();
  farMagic(m);
  setQuality();
}

function setQuality() {
  if (!renderer) return;
  const q = GFX(),
    dpr = devicePixelRatio || 1;
  renderer.setPixelRatio(q === 'low' ? 1 : q === 'med' ? Math.min(dpr, 1.5) : Math.min(dpr, 2));
  renderer.shadowMap.enabled = q !== 'low';
  const ms = q === 'high' ? 2048 : 1024;
  if (sunL.shadow.mapSize.x !== ms) {
    sunL.shadow.mapSize.set(ms, ms);
    if (sunL.shadow.map) {
      sunL.shadow.map.dispose();
      sunL.shadow.map = null;
    }
  }
  const on = renderer.shadowMap.enabled;
  if (W._shOn !== undefined && W._shOn !== on)
    scene.traverse(o => {
      if (!o.isMesh || !o.material) return;
      (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
        if (!m.isShaderMaterial) m.needsUpdate = true;
      });
    });
  W._shOn = on;
  onResize();
}
