/* One small 3D game: a question at the top, things on a table, big buttons at the bottom. After a mistake there is a hint
   and a second try; then the answer is shown with the reason. */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { qCount } from '../../app/account/onboarding.js';
import { buddy } from '../../app/core/buddy.js';
import { lvlOf } from '../../app/core/state.js';
import { loadThree } from '../../app/world3d/loader.js';
import { JNRUN, jnStopDone } from '../../app/world3d/trail.js';
import { chime, gmAdd, go, hear, progress, recordAnswer, save, sayIfOn, today, touchDay } from '../kit/app';
import { t } from '../kit/i18n';
import '../kit/screen.css';
import { Icon } from '../kit/ui';
import type { T3 } from '../meadow/canvas';
import type { Game, Round, Said } from './games';
import './play3d.css';
import type { Level } from './rounds';
import { Stage } from './stage';

type Phase = 'load' | 'ask' | 'told' | 'end' | 'none';

export function GamePlay({ game, group }: { game: Game; group: string }) {
  const boxRef = useRef<HTMLDivElement>(null),
    slotRef = useRef<HTMLDivElement>(null),
    footRef = useRef<HTMLDivElement>(null),
    stageRef = useRef<Stage | null>(null),
    lastRef = useRef(''),
    nextRef = useRef<HTMLButtonElement>(null),
    slips = useRef(0),
    [all] = useState(() => qCount() as number),
    [marks, setMarks] = useState<boolean[]>([]),
    [round, setRound] = useState<Round | null>(null),
    [phase, setPhase] = useState<Phase>('load'),
    [note, setNote] = useState(''),
    [pic, setPic] = useState(''),
    [out, setOut] = useState<string[]>([]),
    [onTrail] = useState(() => (JNRUN as string | null) === 'explore-' + game.id),
    [trail, setTrail] = useState(false);

  const deal = useCallback(() => {
    const s = stageRef.current;
    if (!s) return;
    s.clear();
    s.quiet = false;
    const lv = lvlOf(progress()?.mastery[game.skill] ?? 20) as Level,
      r = game.make(s, lv, lastRef.current);
    lastRef.current = r.key;
    r.onPic = setPic;
    slips.current = 0;
    setPic(r.pic?.text ?? '');
    setOut([]);
    setNote('');
    setRound(r);
    setPhase('ask');
    sayIfOn(r.ask);
  }, [game]);

  useEffect(() => {
    let here = true;
    void (loadThree() as Promise<T3>)
      .then(T => {
        if (!here || !boxRef.current) return;
        stageRef.current = new Stage(boxRef.current, T);
        if (import.meta.env.DEV) (window as unknown as { __stage: Stage }).__stage = stageRef.current;
        deal();
      })
      .catch((e: unknown) => {
        console.error(e);
        if (here) setPhase('none');
      });
    return () => {
      here = false;
      stageRef.current?.dispose();
      stageRef.current = null;
    };
  }, [deal]);

  // the camera keeps the table between the card and the buttons
  useLayoutEffect(() => {
    const look = (): void => {
      const b = boxRef.current?.getBoundingClientRect(),
        a = slotRef.current?.firstElementChild?.getBoundingClientRect(),
        f = footRef.current?.getBoundingClientRect();
      if (b && b.height) stageRef.current?.room(a ? a.bottom - b.top + 6 : 90, f ? b.bottom - f.top + 6 : 90);
    };
    const ro = new ResizeObserver(look);
    if (slotRef.current) ro.observe(slotRef.current);
    if (footRef.current) ro.observe(footRef.current);
    look();
    return () => ro.disconnect();
  });

  const told = useCallback(
    (ok: boolean) => {
      const s = stageRef.current;
      if (!s || !round) return;
      s.tap = null;
      s.point(null);
      s.quiet = !ok;
      const why = round.end();
      recordAnswer(game.skill, ok, true);
      setMarks(m => {
        if (ok) chime(m.filter(Boolean).length + 1);
        return [...m, ok];
      });
      if (ok) gmAdd(10);
      setNote(why);
      setPhase('told');
      sayIfOn(why);
    },
    [game, round],
  );
  const tap = useCallback(
    (id: string) => {
      if (!round || phase !== 'ask') return;
      const said: Said = round.tap(id);
      if (said === 'no') return;
      if (said === 'step') return setNote('');
      if (said === 'right') return told(slips.current < 2);
      slips.current++;
      if (round.answers) setOut(o => [...o, id]);
      const steps = !round.answers && round.pic?.text !== undefined && game.id !== 'sound';
      if (slips.current >= 2 && !steps && game.id !== 'spell') return told(false);
      setNote(round.hint);
      sayIfOn(round.hint);
    },
    [game, phase, round, told],
  );
  useEffect(() => {
    if (stageRef.current && phase === 'ask') stageRef.current.tap = tap;
  }, [phase, tap]);
  useEffect(() => {
    if (phase === 'told') nextRef.current?.focus({ preventScroll: true });
  }, [phase]);

  const next = () => {
    if (marks.length < all) return deal();
    today().games++;
    touchDay();
    save();
    setTrail(jnStopDone('explore-' + game.id) as boolean);
    setPhase('end');
    chime(5, true);
  };
  const again = () => {
    setMarks([]);
    deal();
  };
  const good = marks.filter(Boolean).length,
    list = 'explore-sec-' + group;

  if (phase === 'none')
    return (
      <div className="wrap">
        <div className="fx-note" role="alert">
          <b>{t('3D does not work on this device.')}</b>
          <span>{t('You can still practise without it.')}</span>
          <button className="btn pri" onClick={() => go('learn-practice')}>
            {t('Practice')}
          </button>
        </div>
      </div>
    );
  return (
    <div className="p3">
      <div className="p3-box" ref={boxRef} />
      <div className="mh">
        <button className="mh-r mh-back" aria-label={t('Back')} onClick={() => go(onTrail ? 'explore-island' : list)}>
          <Icon name="arrow" size={26} />
        </button>
        <div className="mh-slot" ref={slotRef}>
          {round && phase !== 'end' && (
            <section className="mh-card p3-ask">
              {round.pic && (
                <span className="p3-pic">{round.pic.src ? <img src={round.pic.src} alt="" /> : <b aria-live="polite">{pic}</b>}</span>
              )}
              <div className="mh-say">
                <Steps marks={marks} all={all} />
                <h1>{round.ask}</h1>
                <p>{round.how}</p>
              </div>
              <button className="mh-hear" aria-label={t('Hear it')} onClick={() => hear(round.ask)}>
                <Icon name="vol" size={20} />
              </button>
            </section>
          )}
        </div>
        {phase === 'load' && (
          <div className="p3-wait" role="status">
            <img src={`assets/pip/${buddy()}-idle.webp`} alt="" width={200} height={200} />
            <span className="fx-sr">{t('Loading')}</span>
          </div>
        )}
        {round && phase === 'ask' && (
          <div className="p3-keys" role="group" aria-label={t('Things on the table')}>
            {round.things.map(x => (
              <button
                key={x.id}
                onFocus={() => stageRef.current?.point(x.id)}
                onBlur={() => stageRef.current?.point(null)}
                onClick={() => tap(x.id)}
              >
                {x.label}
              </button>
            ))}
          </div>
        )}
        {phase !== 'end' && (
          <div className="p3-foot" ref={footRef}>
            <div aria-live="polite">{note && <p className={'p3-note' + (phase === 'told' ? ' told' : '')}>{note}</p>}</div>
            {phase === 'ask' && round?.answers && (
              <div className="p3-answers">
                {round.answers.map(a => (
                  <button key={a.id} disabled={out.includes(a.id)} onClick={() => tap(a.id)}>
                    {a.label}
                  </button>
                ))}
              </div>
            )}
            {phase === 'told' && (
              <button className="mh-go p3-next" ref={nextRef} onClick={next}>
                <span>{marks.length < all ? t('Next') : t('Finish')}</span> <Icon name="arrow" size={22} />
              </button>
            )}
          </div>
        )}
        {phase === 'end' && (
          <div className="p3-end">
            <section role="status">
              <img src={`assets/pip/${buddy() === 'pip' ? 'pip-cheer' : buddy() + '-idle'}.webp`} alt="" width={180} height={180} />
              <h1>{good === all ? t('All of them right!') : t('Well played!')}</h1>
              <Steps marks={marks} all={all} big />
              <p>{good < all && t('{n} of {all} right. The others will come back another time.', { n: good, all })}</p>
              <div>
                <button className="btn lg" onClick={again}>
                  <Icon name="refresh" size={20} /> {t('Again')}
                </button>
                <button className="btn pri lg" data-autofocus onClick={() => go(trail ? 'explore-island' : list)}>
                  {trail ? t('Back to the meadow') : t('More games')} <Icon name="arrow" size={20} />
                </button>
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}

function Steps({ marks, all, big }: { marks: boolean[]; all: number; big?: boolean }) {
  return (
    <span
      className={'mh-dots' + (big ? ' big' : '')}
      role="img"
      aria-label={t('Question {n} of {all}', { n: Math.min(marks.length + 1, all), all })}
    >
      {Array.from({ length: all }, (_, k) => (
        <i key={k} className={marks[k] ? 'on' : k < marks.length ? 'did' : k === marks.length ? 'now' : ''} />
      ))}
    </span>
  );
}
