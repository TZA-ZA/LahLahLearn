/* One of the small 3D games. The list of them is in src/app/world3d/explore.js. */
import { mountPage } from '../kit/mount';
import { GAMES } from './games';
import { GamePlay } from './Game';
import './play3d.css';
import './strings';

const GROUPS: Record<string, string[]> = {
  num: ['count', 'big', 'order'],
  shapes: ['shapes', 'colour', 'shadow'],
  read: ['spell', 'sound', 'opp'],
  look: ['odd'],
};
const groupOf = (game: string): string => Object.keys(GROUPS).find(g => GROUPS[g]!.includes(game)) ?? 'num';

export function open(arg: string): void {
  const game = GAMES[arg];
  if (!game) return void location.replace('#explore');
  mountPage(<GamePlay key={arg} game={game} group={groupOf(arg)} />);
}
