/* A picture put together from a place and the things in it. Every thing can move a little. */
import { REDUCED } from '../kit/app';
import { Pic } from '../kit/Pic';
import { Film } from '../lesson/Show';
import type { Art } from './topics';

const DRAWN = ['meadow', 'sky', 'sea', 'beach', 'night', 'space', 'room', 'street', 'forest', 'field'];
/** "🌍 50 50 56 float" */
function read(s: string) {
  const [id = '', x = '50', y = '50', w = '30', move = ''] = s.split(' ');
  return { id, x: +x, y: +y, w: +w, move };
}
function Thing({ id }: { id: string }) {
  if (id.startsWith('"')) return <b className="gw-word">{id.slice(1, -1)}</b>;
  if (!/^[a-z-]+$/.test(id)) return <Pic e={id} size={256} />;
  return (
    <img
      src={`assets/${id.includes('-') ? 'faces' : 'things'}/${id}.webp`}
      alt=""
      width={220}
      height={220}
      loading="lazy"
      decoding="async"
      draggable={false}
    />
  );
}

/** `still` is for the small pictures in a list: nothing moves and no film plays. */
export function Stage({ art, still }: { art: Art; still?: boolean }) {
  if (typeof art === 'string') {
    const film = art.startsWith('f:'),
      id = art.slice(2);
    if (film && !still) return <Film id={id} />;
    return (
      <img
        className="gw-stage"
        src={film ? `films/books/${id}.webp` : `assets/scenes/${id}.webp`}
        alt=""
        width={640}
        height={480}
        loading="lazy"
        draggable={false}
      />
    );
  }
  const [place, ...things] = art;
  return (
    <span className={'gw-stage p-' + place} style={DRAWN.includes(place) ? { backgroundImage: `url(assets/bg/${place}.webp)` } : undefined}>
      {things.map(read).map((x, i) => (
        <span
          key={i}
          className={'gw-thing' + (x.move && !still && !REDUCED ? ' ' + x.move : '') + (x.move === 'orbit' ? ' away' : '')}
          style={{
            left: x.x + '%',
            top: x.y + '%',
            width: x.w + '%',
            ['--w' as string]: x.w,
            animationDelay: i * -1.3 + 's',
          }}
        >
          <Thing id={x.id} />
        </span>
      ))}
    </span>
  );
}
