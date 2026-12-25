/* The small 3D games: the list, one group of it, or one game. */
import { go } from '../kit/app';
import { t } from '../kit/i18n';
import { mountPage } from '../kit/mount';
import { Back } from '../kit/ui';
import { GAMES } from './games';
import { GamePlay } from './Game';
import './play3d.css';
import './strings';

interface Entry {
  name: string;
  route: string;
  img: string;
}
const small = (id: string): Entry => ({ name: GAMES[id]!.name, route: 'explore-' + id, img: `assets/world/g-${id}.webp` });
const GROUPS: { id: string; name: string; list: Entry[] }[] = [
  { id: 'num', name: 'Numbers and sizes', list: ['count', 'big', 'order'].map(small) },
  { id: 'shapes', name: 'Shapes and colours', list: ['shapes', 'colour', 'shadow'].map(small) },
  { id: 'read', name: 'Letters and words', list: ['spell', 'sound', 'opp'].map(small) },
  { id: 'look', name: 'Look and remember', list: [small('odd'), { name: 'Memory', route: 'play', img: 'assets/world/g-pairs.webp' }] },
];
const groupOf = (game: string): string => GROUPS.find(g => g.list.some(e => e.route === 'explore-' + game))?.id ?? 'num';

function List({ only }: { only?: string }) {
  const show = only ? GROUPS.filter(g => g.id === only) : GROUPS;
  return (
    <div className="wrap p3-list">
      <header className="fx-head">
        <Back to={only ? 'explore-island' : 'room-play'} />
        <h1>{t(only ? show[0]!.name : '3D games')}</h1>
      </header>
      {show.map(g => (
        <section key={g.id} aria-label={t(g.name)}>
          {!only && <h2>{t(g.name)}</h2>}
          <ul className="p3-tiles">
            {g.list.map(e => (
              <li key={e.route}>
                <button className="p3-tile" onClick={() => go(e.route)}>
                  <img src={e.img} alt="" width={480} height={360} loading="lazy" />
                  <b>{t(e.name)}</b>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function open(arg: string): void {
  const game = GAMES[arg],
    sec = arg.startsWith('sec-') ? arg.slice(4) : '';
  if (game) return mountPage(<GamePlay key={arg} game={game} group={groupOf(arg)} />);
  // an old or mistyped address: the list, without the look of a game
  if (arg && !sec) return void location.replace('#explore');
  mountPage(<List only={GROUPS.some(g => g.id === sec) ? sec : undefined} />);
}
