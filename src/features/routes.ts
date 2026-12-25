/* Every newer screen, fetched the first time it is opened. */
import { R, teardowns } from '../app/core/routes.js';
import { go, PAGE_TITLE } from '../app/core/router.js';
import { cloud } from './kit/cloud';
import { lazyPage } from './kit/lazy';
import { open as make } from './make';
import { startOffline } from './offline/start';

const pages = R as Record<string, (arg: string) => void>;
const titles = PAGE_TITLE as Record<string, string>;

export function addRoutes(): void {
  startOffline();

  pages.onboard = lazyPage(() => import('./hello/HelloPage'));
  const rooms = lazyPage(() => import('./rooms/Rooms'));
  pages.room = rooms;
  titles.room = 'LahLahLearn';
  pages.dashboard = () => rooms('home');

  // "learn", "learn-cu-…", "learn-exam" and "learn-plan" come through the learn page
  pages.class = lazyPage(() => import('./lesson/ClassPage'));
  pages.lesson = lazyPage(() => import('./lesson/LessonPage'));
  pages.plan = lazyPage(() => import('./lesson/PlanPage'));
  pages.practice = lazyPage(() => import('./lesson/PracticePage'));

  pages.study = lazyPage(() => import('./pip/PipPage'));
  pages.together = lazyPage(() => import('./fame/FamePage'));
  titles.together = 'Hall of Fame - LahLahLearn';

  pages.who = lazyPage(() => import('./who/WhoPage'));
  pages.profile = lazyPage(() => import('./settings/SettingsPage'));
  pages.helpers = () => go('profile-helpers');

  pages.wardrobe = lazyPage(() => import('./wardrobe/WardrobePage'));
  titles.wardrobe = 'Dress up - LahLahLearn';
  pages.play = lazyPage(() => import('./pairs/PairsPage'));
  pages.talk = lazyPage(() => import('./talk/BoardPage'));
  pages.signs = lazyPage(() => import('./signs/SignsPage'));
  titles.signs = 'Hand signs - LahLahLearn';
  // "learn-discover-…" and "learn-make-…" come through the learn page
  pages.look = lazyPage(() => import('./look/LookPage'));
  pages.make = make;
  // "learn-grow-life", "learn-grow-talk" and "learn-grow-int" come through the learn page
  pages.grow = lazyPage(() => import('./life/open'));
  pages.world = lazyPage(() => import('./ourworld/WorldPage'));
  titles.world = 'Our world - LahLahLearn';
  // "learn-quest" comes through the learn page
  pages.quest = lazyPage(() => import('./quest/QuestPage'));
  pages.challenge = lazyPage(() => import('./challenge/ChallengePage'));
  titles.challenge = 'World challenge - LahLahLearn';
  pages.friends = lazyPage(() => import('./together/TogetherPage'));
  titles.friends = 'Play together - LahLahLearn';
  pages.clips = lazyPage(() => import('./clips/ClipsPage'));
  titles.clips = 'Clips - LahLahLearn';
  pages.school = lazyPage(() => import('./school/SchoolPage'));
  titles.school = 'School - LahLahLearn';

  pages.guides = lazyPage(() => import('./guides/GuidesPage'));
  titles.guides = 'Guides for parents, teachers and staff - LahLahLearn';

  pages.care = lazyPage(() => import('../app/care/overview.js'));
  pages.chat = lazyPage(() => import('./chat/ChatPage'));
  titles.chat = 'Messages - LahLahLearn';

  pages.places = lazyPage(() => import('./places/PlacesPage'));
  titles.places = 'Find a therapist or centre near you - LahLahLearn';

  // unread messages, next to "Messages" in the Care Circle
  addEventListener('care:frame', () => {
    if (cloud()) void import('./chat/unread').then(m => m.showUnread()).catch(() => undefined);
  });

  const about = lazyPage(() => import('./start/AboutPage'));
  pages.welcome = lazyPage(() => import('./start/StartPage'));
  pages.home = about;
  pages.team = () => about('team');
  pages.community = lazyPage(() => import('./community/CommunityPage'));
  const plans = lazyPage(() => import('./plans/PlansPage'));
  pages.pricing = plans;
  pages.locked = arg => plans('!' + arg);
  const legal = lazyPage(() => import('./legal/LegalPage'));
  for (const id of ['privacy', 'terms', 'refunds', 'cookies', 'contact']) pages[id] = () => legal(id);

  // homework from a class, on the child's own page
  addEventListener('dash:ready', () => {
    const list = teardowns as (() => void)[];
    if (cloud()) void import('./school/strip').then(m => m.strip(document.getElementById('hwStrip'), list)).catch(() => undefined);
  });
}
