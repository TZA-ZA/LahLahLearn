import { init as coreIcons } from './core/icons.js';
import { init as i18nTranslate } from './i18n/translate.js';
import { init as billingPrices } from './billing/prices.js';
import { init as coreTheme } from './core/theme.js';
import { init as voicePlayback } from './voice/playback.js';
import { init as cloudClient } from './cloud/client.js';
import { init as coreProgress } from './core/progress.js';
import { init as cloudStorage } from './cloud/storage.js';
import { init as cloudCare } from './cloud/care.js';
import { init as legalPages } from './legal/pages.js';
import { init as legalCookies } from './legal/cookies.js';
import { init as cloudInvites } from './cloud/invites.js';
import { init as coreRouter } from './core/router.js';
import { init as coreStyleMenu } from './core/style-menu.js';
import { init as calmSession } from './calm/session.js';
import { init as calmBreaks } from './calm/breaks.js';
import { init as homeLanding } from './home/landing.js';
import { init as homeAbout } from './home/about.js';
import { init as accountSignIn } from './account/sign-in.js';
import { init as accountOnboarding } from './account/onboarding.js';
import { init as communityCommunity } from './community/community.js';
import { init as worldMyWorld } from './world/my-world.js';
import { init as worldJourneyBridge } from './world/journey-bridge.js';
import { init as dashboardDashboard } from './dashboard/dashboard.js';
import { init as signsData } from './signs/data.js';
import { init as signsPage } from './signs/page.js';
import { init as learnPixels } from './learn/pixels.js';
import { init as learnAsk } from './learn/ask.js';
import { init as learnTeaching } from './learn/teaching.js';
import { init as learnLearnPage } from './learn/learn-page.js';
import { init as learnStarRush } from './learn/star-rush.js';
import { init as growScenes } from './grow/scenes.js';
import { init as growGrow } from './grow/grow.js';
import { init as createActs } from './create/acts.js';
import { init as createSongs } from './create/songs.js';
import { init as createStrokes } from './create/strokes.js';
import { init as playTalk } from './play/talk.js';
import { init as playMemory } from './play/memory.js';
import { init as togetherLeaderboard } from './together/leaderboard.js';
import { init as world3dGames } from './world3d/games.js';
import { init as soundMusic } from './sound/music.js';
import { init as soundEffects } from './sound/effects.js';
import { init as world3dExplore } from './world3d/explore.js';
import { init as safetyWatch } from '../features/watch/start';
import { init as worldGoalsData } from './world/goals-data.js';
import { init as worldGoals } from './world/goals.js';
import { init as careReports } from './care/reports.js';
import { init as careAlerts } from './care/alerts.js';
import { init as careAlertSettings } from './care/alert-settings.js';
import { init as careBell } from './care/bell.js';
import { init as careOverview } from './care/overview.js';
import { init as billingPlans } from './billing/plans.js';
import { init as accountSettings } from './account/settings.js';
import { init as accountProfile } from './account/profile.js';
import { init as homeDock } from './home/dock.js';
import { init as motionPage } from './motion/page.js';
import { init as start } from './start.js';
import { addRoutes } from '../features/routes';

/* Each part starts in this order: later parts use what earlier ones set up. */
for (const run of [
  coreIcons,
  i18nTranslate,
  billingPrices,
  coreTheme,
  voicePlayback,
  cloudClient,
  cloudStorage,
  coreProgress,
  cloudCare,
  legalPages,
  legalCookies,
  cloudInvites,
  coreRouter,
  coreStyleMenu,
  calmSession,
  calmBreaks,
  homeLanding,
  homeAbout,
  accountSignIn,
  accountOnboarding,
  communityCommunity,
  worldMyWorld,
  worldJourneyBridge,
  dashboardDashboard,
  signsData,
  signsPage,
  learnPixels,
  learnAsk,
  learnTeaching,
  learnLearnPage,
  learnStarRush,
  growScenes,
  growGrow,
  createActs,
  createSongs,
  createStrokes,
  playTalk,
  playMemory,
  togetherLeaderboard,
  world3dGames,
  soundMusic,
  soundEffects,
  world3dExplore,
  safetyWatch,
  worldGoalsData,
  worldGoals,
  careReports,
  careAlerts,
  careAlertSettings,
  careBell,
  careOverview,
  billingPlans,
  accountSettings,
  accountProfile,
  homeDock,
  motionPage,
  addRoutes,
  start,
])
  run();
