import '../app/frame-guard.ts';
import '../shared/older.ts';
import '../styles/journey/index.css';
import { init as coreLanguage } from './core/language.js';
import { init as coreHelpers } from './core/helpers.js';
import { init as worldStopsPlan } from './world/stops-plan.js';
import { init as shopStickers } from './shop/stickers.js';
import { init as coreSave } from './core/save.js';
import { init as coreHold } from './core/hold.js';
import { init as threeCore } from './three/core.js';
import { init as animalsLand } from './animals/land.js';
import { init as sceneDayNight } from './scene/day-night.js';
import { init as ridesCar } from './rides/car.js';
import { init as uiDrawer } from './ui/drawer.js';
import { init as introFilmSound } from './intro/film-sound.js';
import { init as questsTreasure } from './quests/treasure.js';
import { init as introFilmShots } from './intro/film-shots.js';
import { init as start } from './start.js';

/* Each part starts in this order: later parts use what earlier ones set up. */
for (const run of [
  coreLanguage,
  coreHelpers,
  worldStopsPlan,
  shopStickers,
  coreSave,
  coreHold,
  threeCore,
  animalsLand,
  sceneDayNight,
  ridesCar,
  uiDrawer,
  introFilmSound,
  questsTreasure,
  introFilmShots,
  start,
])
  run();
