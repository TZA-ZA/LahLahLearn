/* Talk with pictures: a board for children who find speaking hard. Tap pictures to build a sentence, then the device says it.
   Twelve pictures at a time, always in the same place. */
import { type CSSProperties, useEffect, useRef, useState } from 'react';
import { clamp } from '../../app/core/dom.js';
import { chime, go, icon, language, progress, save, toast, touchDay } from '../kit/app';
import { t } from '../kit/i18n';
import { mountPage } from '../kit/mount';
import { Pic } from '../kit/Pic';
import { Dialog, Full, Icon } from '../kit/ui';
import { lineOf, stopSay } from '../kit/voice';
import { allowSay, say } from '../../app/voice/say.js';
import './board.css';
import './strings';
import { WhereHurts } from '../hurt/WhereHurts';
import { type Page, PAGES, type Word, wordOf } from './words';

const MOST = 6;
const Picture = ({ x }: { x: Word }) =>
  /^\w+\//.test(x[1]) ? (
    <img className={x[1].split('/')[0]} src={`assets/${x[1]}.webp`} alt="" draggable={false} decoding="async" />
  ) : (
    <Pic e={x[1]} size={96} />
  );
/** Talking is the point of this page, so it speaks even when other sounds are off. */
function speak(text: string): boolean {
  stopSay();
  allowSay(2500 + text.length * 150);
  return !!say(text);
}
const sentence = (ids: string[]): string => {
  const s = ids.map(id => lineOf(wordOf(id).x[2])).join(language() === 'zh' ? '' : ' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
};
function counted(): void {
  const g = progress();
  if (!g) return;
  g.speaks = ((g.speaks as number | undefined) ?? 0) + 1;
  g.mastery.talk = clamp((g.mastery.talk ?? 0) + 0.5, 5, 99) as number;
  touchDay();
  save();
}

function Board({ first }: { first: Page }) {
  const [page, setPage] = useState(first);
  const [row, setRow] = useState<string[]>([]);
  const [show, setShow] = useState(false);
  const [where, setWhere] = useState(false);
  // "it hurts" or "sick" is in the row: the child can show where, and tell the family
  const hurts = row.some(id => id === 'hurt' || id === 'sick');
  const [lit, setLit] = useState('');
  const off = useRef(0);
  useEffect(
    () => () => {
      window.clearTimeout(off.current);
      stopSay();
    },
    [],
  );
  const flash = (id: string) => {
    setLit(id);
    window.clearTimeout(off.current);
    off.current = window.setTimeout(() => setLit(''), 900);
  };
  const tap = (x: Word) => {
    flash(x[0]);
    if (page.whole) {
      setRow([x[0]]);
      if (!speak(lineOf(x[2]))) toast(t('This device cannot read out loud here. Tap the row to show it.'));
      return counted();
    }
    // a sentence from "Say to a friend" makes room for the next words
    const now = row.some(id => PAGES.some(p => p.whole && p.words.some(y => y[0] === id))) ? [] : row;
    if (now.length >= MOST) return chime(1);
    setRow([...now, x[0]]);
    speak(lineOf(x[2]));
  };
  const all = () => {
    if (!row.length) return;
    if (!speak(sentence(row))) setShow(true);
    counted();
  };
  return (
    <Full className="tk" label={t('Talk with pictures')}>
      <header className="tk-top">
        <button className="fx-round" onClick={() => go('room-calm')} aria-label={t('Back')}>
          <Icon name="arrow" size={22} className="flip" />
        </button>
        <button className="tk-row" onClick={() => row.length && setShow(true)} aria-label={row.length ? sentence(row) : t('Tap a picture')}>
          {row.length ? (
            row.map((id, i) => (
              <span key={i}>
                <Picture x={wordOf(id).x} />
                {lineOf(wordOf(id).x[2])}
              </span>
            ))
          ) : (
            <em>{t('Tap a picture')}</em>
          )}
        </button>
        {row.length > 0 && (
          <button className="fx-round tk-back" onClick={() => setRow(row.slice(0, -1))} aria-label={t('Take away the last picture')}>
            <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: icon('x', 22) }} />
          </button>
        )}
        <button className="fx-round tk-say" onClick={all} disabled={!row.length} aria-label={t('Say it')}>
          <Icon name="vol" size={28} />
        </button>
      </header>
      {hurts ? (
        <button className="tk-where" onClick={() => setWhere(true)}>
          <img src="assets/faces/tiger-hurt.webp" alt="" width={44} height={44} />
          {t('Where does it hurt?')}
        </button>
      ) : (
        <h1>{lineOf(page.name)}</h1>
      )}
      <div className={'tk-grid' + (page.whole ? ' whole' : '')} style={{ '--hue': page.hue } as CSSProperties}>
        {page.words.map(x => (
          <button key={x[0]} className={lit === x[0] ? 'on' : ''} onClick={() => tap(x)}>
            <span>
              <Picture x={x} />
            </span>
            <b>{lineOf(x[2])}</b>
          </button>
        ))}
      </div>
      <nav className="tk-tabs" aria-label={t('Groups of words')}>
        {PAGES.map(p => (
          <button
            key={p.id}
            aria-current={p === page ? 'page' : undefined}
            style={{ '--hue': p.hue } as CSSProperties}
            onClick={() => {
              chime(1);
              setPage(p);
            }}
            aria-label={lineOf(p.name)}
          >
            <Picture x={[p.id, p.pic, p.name]} />
            <b>{lineOf(p.name)}</b>
          </button>
        ))}
      </nav>
      {where && (
        <Dialog label={t('Where does it hurt?')} onClose={() => setWhere(false)}>
          <WhereHurts />
        </Dialog>
      )}
      {show && (
        <Dialog label={sentence(row)} onClose={() => setShow(false)} wide className="tk-show">
          <div>
            {row.map((id, i) => (
              <Picture key={i} x={wordOf(id).x} />
            ))}
          </div>
          <p>{sentence(row)}</p>
          <button className="btn pri lg" onClick={() => speak(sentence(row))}>
            <Icon name="vol" size={22} /> {t('Say it')}
          </button>
        </Dialog>
      )}
    </Full>
  );
}

/** arg: the id of a page of words, such as "chat" */
export function open(arg: string): void {
  mountPage(<Board key={arg} first={PAGES.find(p => p.id === arg) ?? PAGES[0]!} />);
}
