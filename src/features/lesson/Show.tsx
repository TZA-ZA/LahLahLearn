/* Pictures, colours, shapes, clocks and money, drawn from the same small description everywhere in a lesson. */
import { Fragment } from 'react';
import { REDUCED } from '../kit/app';
import { Pic } from '../kit/Pic';
import { lineOf } from '../kit/voice';
import type { Look } from './types';

export const thingUrl = (id: string): string => `assets/things/${id}.webp`;

function Thing({ id, className, size = 1 }: { id: string; className?: string; size?: number }) {
  return (
    <img
      src={thingUrl(id)}
      alt=""
      width={220}
      height={220}
      className={'le-thing' + (className ? ' ' + className : '')}
      style={size === 1 ? undefined : { scale: String(size) }}
      draggable={false}
    />
  );
}

const SHAPE: Record<NonNullable<Look['shape']>, string> = {
  circle: 'M50 8a42 42 0 1 1 0 84a42 42 0 1 1 0-84z',
  square: 'M12 12h76v76H12z',
  triangle: 'M50 10l44 78H6z',
  rectangle: 'M4 26h92v48H4z',
  star: 'M50 6l13 28 31 4-23 21 6 31-27-15-27 15 6-31L6 38l31-4z',
  heart: 'M50 88C20 66 8 50 8 33 8 19 18 10 30 10c9 0 16 5 20 13 4-8 11-13 20-13 12 0 22 9 22 23 0 17-12 33-42 55z',
};
export function Shape({ is, col = '#3f86d8' }: { is: NonNullable<Look['shape']>; col?: string }) {
  return (
    <svg className="le-shape" viewBox="0 0 100 100" aria-hidden="true">
      <path d={SHAPE[is]} fill={col} stroke={col} strokeWidth="5" strokeLinejoin="round" />
    </svg>
  );
}

const at = (turn: number, r: number): [number, number] => [100 + r * Math.sin(turn * Math.PI * 2), 100 - r * Math.cos(turn * Math.PI * 2)];
/** A big plain clock. The hour hand is short and dark, the minute hand is long and red. */
export function Clock({
  h,
  half,
  onHour,
  glow,
}: {
  h: number;
  half?: boolean;
  onHour?: (h: number) => void;
  /** light up this hour */ glow?: number;
}) {
  const hour = at(((h % 12) + (half ? 0.5 : 0)) / 12, 44),
    minute = at(half ? 0.5 : 0, 68);
  return (
    <svg className="le-clock" viewBox="0 0 200 200" aria-hidden={onHour ? undefined : true} role={onHour ? 'group' : undefined}>
      <circle cx="100" cy="100" r="96" fill="#fff" stroke="#2f7fc4" strokeWidth="7" />
      {Array.from({ length: 12 }, (_, i) => {
        const n = i + 1,
          [x, y] = at(n / 12, 76);
        const text = (
          <text x={x} y={y} textAnchor="middle" dominantBaseline="central" className={n === h ? 'on' : ''}>
            {n}
          </text>
        );
        if (!onHour) return <Fragment key={n}>{text}</Fragment>;
        return (
          <g
            key={n}
            className={'le-hour' + (n === glow ? ' glow' : '')}
            role="button"
            tabIndex={0}
            aria-label={String(n)}
            aria-pressed={n === h}
            onClick={() => onHour(n)}
            onKeyDown={e => {
              if (e.key !== 'Enter' && e.key !== ' ') return;
              e.preventDefault();
              onHour(n);
            }}
          >
            <circle cx={x} cy={y} r="17" />
            {text}
          </g>
        );
      })}
      <line x1="100" y1="100" x2={minute[0]} y2={minute[1]} stroke="#e0483f" strokeWidth="6" strokeLinecap="round" />
      <line x1="100" y1="100" x2={hour[0]} y2={hour[1]} stroke="#20312a" strokeWidth="10" strokeLinecap="round" />
      <circle cx="100" cy="100" r="8" fill="#20312a" />
    </svg>
  );
}

/* our own simple money, in the colours of the real notes */
export const NOTES: Record<number, string> = { 1000: '#d8605a', 500: '#4f9f6b', 100: '#4a86c5' };
export const COINS: Record<number, [string, number]> = {
  50: ['#d9b34a', 62],
  20: ['#d9b34a', 52],
  10: ['#c3c9cf', 46],
  5: ['#c3c9cf', 40],
};
export const COINS_AND_NOTES = [1000, 500, 100, 50, 20, 10];
export const moneyName = (sen: number): string => (sen >= 100 ? `RM${sen / 100}` : `${sen} sen`);
export function Cash({ sen }: { sen: number }) {
  if (sen >= 100)
    return (
      <span className="le-note" style={{ background: NOTES[sen] }}>
        <i>RM</i>
        {sen / 100}
      </span>
    );
  const [col, w] = COINS[sen]!;
  return (
    <span className="le-coin" style={{ background: col, ['--w' as string]: w + 'px' }}>
      {sen}
      <i>sen</i>
    </span>
  );
}
/** The fewest notes and coins for an amount, biggest first. */
export function split(sen: number): number[] {
  const out: number[] = [];
  for (const v of COINS_AND_NOTES)
    while (sen >= v) {
      out.push(v);
      sen -= v;
    }
  return out;
}

export function Film({ id }: { id: string }) {
  return (
    <video
      key={id}
      className="le-film"
      src={`films/books/${id}.mp4`}
      poster={`films/books/${id}.webp`}
      width={768}
      height={500}
      autoPlay={!REDUCED}
      muted
      loop
      playsInline
      aria-hidden="true"
    />
  );
}

/** Words with a gap in them: ___ becomes an empty box. */
export function Words({ text }: { text: string }) {
  const parts = text.split('___');
  return (
    <>
      {parts.map((x, i) => (
        <Fragment key={i}>
          {i > 0 && <span className="le-gap" role="img" aria-label="…" />}
          {x}
        </Fragment>
      ))}
    </>
  );
}

/** Many of one thing. `out` crosses the last ones out, `per` puts them in groups. */
export function Many({ pic, n, out = 0, per }: { pic: string; n: number; out?: number; per?: number }) {
  const size = per ?? n,
    sets = Math.ceil(n / size);
  return (
    <span className={'le-many' + (per ? ' sets' : '') + (n > 10 ? ' lots' : n > 5 ? ' some' : '')}>
      {Array.from({ length: sets }, (_, s) => (
        <span key={s} className="le-set">
          {Array.from({ length: Math.min(size, n - s * size) }, (_, i) => (
            <span key={i} className={'le-one' + (s * size + i >= n - out ? ' out' : '')}>
              <Thing id={pic} />
            </span>
          ))}
        </span>
      ))}
    </span>
  );
}

/** One thing to look at. */
export function Show({ o, words = true }: { o: Look; words?: boolean }) {
  const text = o.text === undefined ? '' : lineOf(o.text);
  if (o.pic === 'row')
    return (
      <span className="le-row">
        {text.split(' ').map((x, i) => (
          <Thing key={i} id={x} />
        ))}
        <span className="le-gap tall" />
      </span>
    );
  return (
    <>
      {o.film && <Film id={o.film} />}
      {o.clip && (
        <video
          key={o.clip.src}
          className="le-clip"
          src={o.clip.src}
          poster={o.clip.poster}
          width={480}
          height={480}
          autoPlay
          muted
          loop
          playsInline
          role="img"
          aria-label={o.clip.label}
        />
      )}
      {o.scene && <img src={`assets/scenes/${o.scene}.webp`} alt="" width={640} height={480} className="le-scene" draggable={false} />}
      {o.pic && (o.n ? <Many pic={o.pic} n={o.n} out={o.out} per={o.size} /> : <Thing id={o.pic} size={o.size} />)}
      {o.emo && <Pic e={o.emo} size={220} className="le-thing" />}
      {o.face && <img src={`assets/faces/${o.face}.webp`} alt="" width={256} height={256} className="le-face" draggable={false} />}
      {o.shape && <Shape is={o.shape} col={o.col} />}
      {o.col && !o.shape && <span className="le-col" style={{ background: o.col }} />}
      {o.clock && <Clock h={o.clock.h} half={o.clock.half} />}
      {o.money !== undefined && (
        <span className="le-cash">
          {split(o.money).map((v, i) => (
            <Cash key={i} sen={v} />
          ))}
        </span>
      )}
      {words && text && (
        <span className="le-words">
          <Words text={text} />
        </span>
      )}
    </>
  );
}
/** Is there something to see, besides words? */
export const seen = (o: Look): boolean =>
  !!(o.film || o.clip || o.scene || o.pic || o.emo || o.face || o.shape || o.col || o.clock || o.money !== undefined);
