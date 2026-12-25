/* Draw on white paper or colour a picture. Everything is kept by itself when the child leaves. */
import { type CSSProperties, type PointerEvent as Point, type ReactElement, useEffect, useRef, useState } from 'react';
import { growG } from '../../app/grow/marks.js';
import { award, chime, go, save, sayIfOn } from '../kit/app';
import { t } from '../kit/i18n';
import { Dialog, Full, Head, Icon } from '../kit/ui';
import { lineOf } from '../kit/voice';
import { one } from '../lesson/make';
import { nameOf } from '../lesson/units/words';
import '../rooms/rooms.css';
import './draw.css';
import { loadPicture, Paper, type Tool } from './paper';
import { COLOURS, IDEAS, keep, kept, MORE, remove, SHEETS, STAMPS } from './sheets';
import './strings';

function List() {
  const [mine, setMine] = useState(kept),
    [big, setBig] = useState(-1);
  return (
    <div className="wrap rm">
      <Head title={t('Draw')} back="room-make">
        {t('Take white paper, or colour a picture.')}
      </Head>
      <div className="dw-sheets">
        <button className="blank" onClick={() => go('learn-make-draw-new')}>
          <img src="assets/things/pencil.webp" alt="" width={220} height={220} draggable={false} />
          <b>{t('White paper')}</b>
        </button>
        {SHEETS.map(([id, name]) => (
          <button
            key={id}
            onClick={() => {
              sayIfOn(lineOf(name));
              go('learn-make-draw-' + id);
            }}
            aria-label={t('Colour the {x}', { x: lineOf(name) })}
          >
            <img src={`assets/colour/${id}.webp`} alt="" loading="lazy" draggable={false} />
          </button>
        ))}
      </div>
      {mine.length > 0 && (
        <section className="dw-mine">
          <h2>{t('My drawings')}</h2>
          <div>
            {mine.map((u, i) => (
              <button key={u.length + '-' + i} onClick={() => setBig(i)} aria-label={t('Drawing {n}', { n: i + 1 })}>
                <img src={u} alt="" draggable={false} />
              </button>
            ))}
          </div>
        </section>
      )}
      {mine[big] && (
        <Dialog label={t('Drawing {n}', { n: big + 1 })} onClose={() => setBig(-1)} wide className="dw-big">
          <img src={mine[big]} alt={t('Drawing {n}', { n: big + 1 })} />
          <nav>
            <button className="btn pri" onClick={() => go('learn-make-draw-my' + big)}>
              <Icon name="pen" size={18} /> {t('Keep drawing')}
            </button>
            <a className="btn" href={mine[big]} download="my-drawing.jpg">
              <Icon name="download" size={18} /> {t('Download')}
            </a>
            <button
              className="btn ghost"
              onClick={() => {
                remove(big);
                setMine(kept());
                setBig(-1);
              }}
            >
              <Icon name="trash" size={18} /> {t('Delete')}
            </button>
          </nav>
        </Dialog>
      )}
    </div>
  );
}

const TOOLS: { id: Tool; icon: string; name: string }[] = [
  { id: 'pen', icon: 'pen', name: 'Pen' },
  { id: 'rainbow', icon: 'spark', name: 'Rainbow pen' },
  { id: 'fill', icon: 'drop', name: 'Fill' },
  { id: 'stamp', icon: 'star', name: 'Stickers' },
  { id: 'erase', icon: 'eraser', name: 'Rubber' },
];

function Studio({ sheet, from }: { sheet?: string; from?: number }) {
  const room = useRef<HTMLDivElement>(null),
    cv = useRef<HTMLCanvasElement>(null),
    over = useRef<HTMLCanvasElement>(null),
    paper = useRef<Paper | null>(null);
  const [tool, setTool] = useState<Tool>(sheet ? 'fill' : 'pen'),
    [colour, setColour] = useState(COLOURS[1]![0]),
    [size, setSize] = useState(1),
    [mirror, setMirror] = useState(false),
    [stamp, setStamp] = useState(STAMPS[0]!),
    [more, setMore] = useState(false),
    [idea, setIdea] = useState(''),
    [back, setBack] = useState(false),
    [shape, setShape] = useState(0);

  useEffect(() => {
    const r = room.current!.getBoundingClientRect();
    const p = new Paper(cv.current!, r.width / Math.max(1, r.height), () => setBack(p.canUndo));
    paper.current = p;
    setShape(p.w / p.h);
    if (sheet) void p.outlines(`assets/colour/${sheet}.webp`, over.current!).catch(() => undefined);
    const old = from === undefined ? undefined : kept()[from];
    if (old) void p.load(old).catch(() => undefined);
    // leaving keeps the drawing, so nothing is ever lost by a wrong tap
    return () => {
      if (!p.fresh) return;
      keep(p.picture(720, 'image/jpeg', 0.78), old ? from : undefined);
      const g = growG() as { drawn?: number };
      if (!g.drawn) {
        g.drawn = 1;
        award(3);
        save();
      }
    };
  }, [sheet, from]);
  useEffect(() => {
    const p = paper.current;
    if (p) Object.assign(p, { tool, colour, size, mirror });
  }, [tool, colour, size, mirror]);
  useEffect(() => {
    let on = true;
    void loadPicture(`assets/things/${stamp}.webp`).then(i => {
      if (on && paper.current) paper.current.stamp = i;
    });
    return () => {
      on = false;
    };
  }, [stamp]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey ? e.key.toLowerCase() === 'z' : e.key.toLowerCase() === 'z') {
        e.preventDefault();
        paper.current?.undo();
      }
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, []);

  const down = (e: Point) => {
    if (!e.isPrimary || (e.pointerType === 'mouse' && e.button)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIdea('');
    setMore(false);
    paper.current?.down(paper.current.at(e));
  };
  const move = (e: Point) => {
    const p = paper.current;
    if (!p || !e.isPrimary) return;
    const all = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const x of all.length ? all : [e.nativeEvent]) p.move(p.at(x));
  };
  const pick = ([c, name]: (typeof COLOURS)[number]) => {
    setColour(c);
    setMore(false);
    if (tool === 'erase' || tool === 'rainbow' || tool === 'stamp') setTool('pen');
    sayIfOn(lineOf(name));
  };
  const think = () => {
    const x = one(IDEAS.filter(y => y !== idea));
    setIdea(x);
    sayIfOn(t('Draw: {x}', { x: lineOf(nameOf(x)) }));
  };
  const paints = tool !== 'stamp';
  return (
    <Full className="dw" label={t('Draw')}>
      <header className="dw-top">
        <button className="fx-round" onClick={() => go('learn-make-draw')} aria-label={t('Back')}>
          <Icon name="arrow" size={22} className="flip" />
        </button>
        <button className="fx-round" onClick={() => paper.current?.undo()} disabled={!back} aria-label={t('Undo')}>
          <Icon name="undo" size={22} />
        </button>
        <button className="fx-round" onClick={() => paper.current?.clear()} aria-label={t('New paper')}>
          <Icon name="trash" size={22} />
        </button>
        {!sheet && (
          <button className="fx-round" onClick={think} aria-label={t('Give me an idea')}>
            <img src="assets/things/bulb.webp" alt="" width={220} height={220} />
          </button>
        )}
        <button
          className="fx-round go"
          onClick={() => {
            chime(4, true);
            go('learn-make-draw');
          }}
          aria-label={t('Done')}
        >
          <Icon name="check" size={28} />
        </button>
      </header>
      <div className="dw-room" ref={room}>
        <div className="dw-paper" style={shape ? ({ '--r': shape, aspectRatio: shape } as CSSProperties) : undefined}>
          <canvas
            ref={cv}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={() => paper.current?.up()}
            onPointerCancel={() => paper.current?.up()}
            aria-label={t('Your paper')}
          />
          <canvas ref={over} className="over" aria-hidden="true" />
          {mirror && <i className="dw-fold" />}
          {idea && (
            <p className="dw-idea" aria-live="polite">
              <img src={`assets/things/${idea}.webp`} alt="" width={220} height={220} />
              {t('Draw: {x}', { x: lineOf(nameOf(idea)) })}
            </p>
          )}
        </div>
      </div>
      <div className="dw-dock">
        <div className="dw-row" role="radiogroup" aria-label={paints ? t('Colours') : t('Stickers')}>
          {paints
            ? COLOURS.map(x => (
                <button
                  key={x[0]}
                  className="dot"
                  role="radio"
                  aria-checked={colour === x[0] && tool !== 'rainbow' && tool !== 'erase'}
                  style={{ background: x[0] }}
                  onClick={() => pick(x)}
                  aria-label={lineOf(x[1])}
                />
              ))
            : STAMPS.map(x => (
                <button key={x} role="radio" aria-checked={stamp === x} onClick={() => setStamp(x)} aria-label={lineOf(nameOf(x))}>
                  <img src={`assets/things/${x}.webp`} alt="" width={220} height={220} draggable={false} />
                </button>
              ))}
          {paints && (
            <button className="dot plus" onClick={() => setMore(!more)} aria-expanded={more} aria-label={t('More colours')}>
              <Icon name="plus" size={20} />
            </button>
          )}
          {more && (
            <div className="dw-more">
              {MORE.map(x => (
                <button
                  key={x[0]}
                  className="dot"
                  role="radio"
                  aria-checked={colour === x[0]}
                  style={{ background: x[0] }}
                  onClick={() => pick(x)}
                  aria-label={lineOf(x[1])}
                />
              ))}
            </div>
          )}
        </div>
        <div className="dw-row tools" role="toolbar" aria-label={t('Tools')}>
          {TOOLS.map(x => (
            <button
              key={x.id}
              aria-pressed={tool === x.id}
              className={x.id}
              onClick={() => {
                setTool(x.id);
                setMore(false);
                sayIfOn(t(x.name));
              }}
              aria-label={t(x.name)}
            >
              <Icon name={x.icon} size={24} />
            </button>
          ))}
          <button onClick={() => setSize((size + 1) % 3)} aria-label={t('Size: {x}', { x: t(['small', 'middle', 'big'][size]!) })}>
            <i className="dw-size" style={{ width: [9, 17, 28][size], height: [9, 17, 28][size] }} />
          </button>
          <button aria-pressed={mirror} onClick={() => setMirror(!mirror)} aria-label={t('Mirror')}>
            <Icon name="shuffle" size={22} />
          </button>
        </div>
      </div>
    </Full>
  );
}

/** id: nothing for the choice of papers, "new", the name of a colouring page, or "my" and the place of a kept drawing */
export function drawPage(id: string): ReactElement {
  const my = /^my(\d+)$/.exec(id);
  if (my) return <Studio key={id} from={+my[1]!} />;
  if (id === 'new') return <Studio key="new" />;
  return SHEETS.some(x => x[0] === id) ? <Studio key={id} sheet={id} /> : <List />;
}
