/* "Study with Pip": the focus timer and the talk with Pip on one card. How Pip finds his answers is in session.ts. */
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { sp } from '../../app/core/buddy.js';
import { fmt } from '../../app/core/dom.js';
import { starTxt } from '../../app/family/stars.js';
import { pipTalk, setStudyRefresh, STUDY } from '../../app/pip/config.js';
import { aiBal, aiModel } from '../../app/pip/credits.js';
import { studyBegin, studyReset, studyTotal, studyUI } from '../../app/pip/focus.js';
import { mountPipMascot } from '../../app/pip/mascot-3d.js';
import { memBind, memPanelHTML } from '../../app/pip/memory.js';
import { tpModelBind, tpModelIn } from '../../app/pip/model-settings.js';
import { voiceRec } from '../../app/pip/voice-input.js';
import { feel, startCalm } from '../calm/bridge';
import { HELP, QUIET } from '../hurt/matter';
import { HelpNumbers } from '../hurt/Numbers';
import { WhereHurts } from '../hurt/WhereHurts';
import { child, chime, go } from '../kit/app';
import { locale, t } from '../kit/i18n';
import { mountPage } from '../kit/mount';
import { Dialog, Icon } from '../kit/ui';
import { pipTell, stopSay } from '../kit/voice';
import { hasEars } from './ears';
import { memory } from './memory';
import { answer, begin, forget, secret, send, setTask, showHelp, tellAbout, type Turn, useTalk } from './session';
import './pip.css';
import './strings';
import { type Chip, CHIPS, run } from './tasks';

const POKES = ['Hee hee!', 'That tickles!', 'Hello there!', 'Yes?', 'Ready when you are.'];
const THINK = ['Pip is thinking', 'Finding simple words', 'Almost ready'];
const TOLD = {
  sent: 'I have told your family.',
  again: 'I have told your family.',
  later: 'I will tell your family when the internet is back.',
  here: 'I have left a note for your family.',
} as const;
const none = (): void => undefined;
const aloud = (): boolean => !!child()?.prefs?.voice;

/** The timer: one for the whole app, so the top bar shows it on every page. */
function Timer() {
  const [, again] = useState(0),
    // after "Reset" the button rests for five seconds
    [wait, setWait] = useState(0),
    R = 2 * Math.PI * 36;
  useEffect(() => {
    setStudyRefresh(() => again(n => n + 1));
    const id = window.setInterval(() => setWait(Math.max(0, Math.ceil((STUDY.coolUntil - Date.now()) / 1000))), 250);
    return () => {
      window.clearInterval(id);
      setStudyRefresh(null);
    };
  }, []);
  const total = STUDY.total || (studyTotal() as number),
    left = STUDY.run || STUDY.done ? STUDY.left : total;
  return (
    <>
      <div className="tp-timer">
        <div className="ring" style={{ width: 84, height: 84 }}>
          <svg width="84" height="84">
            <circle cx="42" cy="42" r="36" fill="none" stroke="var(--surf)" strokeWidth="8" />
            <circle
              cx="42"
              cy="42"
              r="36"
              fill="none"
              stroke="var(--brand2)"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={R}
              strokeDashoffset={R * (1 - left / total)}
            />
          </svg>
          <b className="tn" style={{ fontSize: '1rem' }}>
            {fmt(left)}
          </b>
        </div>
        <div className="tp-timerbtns">
          {!STUDY.run && (
            <button className="btn pri sm" onClick={() => studyBegin()}>
              {STUDY.done ? (
                t('Start another')
              ) : (
                <>
                  <Icon name="clock" size={16} /> {t('Start focus timer')}
                </>
              )}
            </button>
          )}
          {STUDY.run && (
            <button
              className="btn ghost sm"
              onClick={() => {
                STUDY.pause = !STUDY.pause;
                studyUI();
              }}
            >
              {STUDY.pause ? t('I am ready again') : t('I need a stretch')}
            </button>
          )}
          <button className="btn ghost sm" disabled={wait > 0} onClick={() => studyReset()}>
            {t('Reset')}
            {wait > 0 && ` (${wait})`}
          </button>
        </div>
      </div>
      {STUDY.done && (
        <p className="tp-done" role="status">
          <b>{t('Well done!')}</b> {starTxt()}
        </p>
      )}
    </>
  );
}

/** The 3D Pip. A tap makes him hop and say something. */
function Mascot() {
  const box = useRef<HTMLDivElement>(null),
    [talks, setTalks] = useState(false);
  useEffect(() => {
    const id = window.setInterval(() => setTalks(!!pipTalk), 150),
      off = mountPipMascot(box.current, { onPoke: () => void pipTell(t(POKES[Math.floor(Math.random() * POKES.length)]!), none, true) });
    return () => {
      window.clearInterval(id);
      off();
    };
  }, []);
  return (
    <span className={'pip-talk' + (talks ? ' on' : '')}>
      <div className="pip3d" ref={box} />
    </span>
  );
}

/** The helper marks the words that matter with two stars. */
const Words = ({ text }: { text: string }) =>
  text.split('\n').map((p, i) => <p key={i}>{p.split(/\*\*(.+?)\*\*/).map((x, j) => (j % 2 ? <b key={j}>{x}</b> : x))}</p>);

function Thinking() {
  const [i, set] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => set(n => (n + 1) % THINK.length), 1500);
    return () => window.clearInterval(id);
  }, []);
  return (
    <div className="tpb pip tpload" role="status">
      <span className="ai-orb" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <span className="ai-shim sw" key={i}>
        {t(THINK[i]!)}
      </span>
    </div>
  );
}

function StudyPage() {
  const { turns, busy, task } = useTalk(),
    [text, setText] = useState(''),
    [mem, setMem] = useState(false),
    [where, setWhere] = useState(false),
    [rec, setRec] = useState(false),
    talkBox = useRef<HTMLDivElement>(null),
    memBox = useRef<HTMLElement>(null),
    card = useRef<HTMLDivElement>(null),
    vrBox = useRef<HTMLDivElement>(null),
    vr = useRef<{ toggle(): Promise<string>; mode(): string; stop(): void } | null>(null),
    last = turns.at(-1),
    helps = !!last?.matter && HELP.has(last.matter);

  useEffect(() => {
    begin();
    // what is for the child only does not wait on the screen for somebody else
    return () => {
      stopSay();
      if (secret()) forget();
    };
  }, []);

  const say = useCallback((words: string, shown?: string) => void send(words, shown), []);

  // Pip's model, chosen in the talk itself
  useEffect(() => tpModelBind(card.current), []);
  const [, again] = useState(0);
  // the voice bar: speak, look at the words, then send
  useEffect(() => {
    vr.current = voiceRec(vrBox.current!, { onSend: (x: string) => say(x) });
    const id = window.setInterval(() => setRec(vr.current?.mode() === 'rec'), 300);
    return () => {
      window.clearInterval(id);
      vr.current?.stop();
    };
  }, [say]);
  // what Pip remembers, beside the talk
  useEffect(() => {
    if (!mem || !memBox.current) return;
    memBox.current.innerHTML = memPanelHTML();
    memBind(memBox.current, () => again(n => n + 1));
  }, [mem, turns.length]);

  // the newest words are in view, and Pip reads them when reading aloud is on
  const seen = useRef(last?.id ?? 0);
  useEffect(() => {
    const b = talkBox.current;
    if (b) b.scrollTop = b.scrollHeight;
    if (!last || last.id === seen.current || last.r !== 'pip') return;
    seen.current = last.id;
    if (last.glad) chime(3);
    if (aloud() && !(last.matter && QUIET.has(last.matter))) void pipTell(last.t, none);
  }, [last, busy]);

  /* writing and deleting again and again can be frustrating. It counts a little */
  const keys = useRef<{ at: number; del: boolean }[]>([]);
  const typed = (del: boolean) => {
    const at = performance.now();
    keys.current = [...keys.current.filter(x => at - x.at < 30_000), { at, del }];
    if (keys.current.length >= 8 && keys.current.filter(x => x.del).length / keys.current.length > 0.45) feel('keys', 0.1);
  };
  const chip = (c: Chip) => {
    if (busy) return;
    const off = task === c.id;
    setTask(off ? null : c.id);
    if (!off) void run(c.id, say);
  };

  const b = aiBal() as { left: number },
    m = aiModel() as { cost: number; d: string },
    n = memory().items.length,
    extra = (x: Turn): ReactNode =>
      x !== last || busy ? null : (
        <>
          {x.nowhere && (
            <button className="tp-cb" onClick={() => setWhere(true)}>
              <Icon name="hand" size={16} />
              {t('Where does it hurt?')}
            </button>
          )}
          {x.offer === 'help' && (
            <button className="tp-cb" onClick={showHelp}>
              <Icon name="heart" size={16} />
              {t('Who can help me?')}
            </button>
          )}
          {x.offer && x.offer !== 'help' && (
            <button className="tp-cb" onClick={() => void tellAbout(x.offer as Exclude<Turn['offer'], 'help' | undefined>)}>
              <Icon name="bell" size={16} />
              {t('Tell my family')}
            </button>
          )}
          {(x.kind === 'calm' || (x.kind === 'worry' && !helps)) && (
            <button className="tp-cb" onClick={startCalm}>
              <Icon name="heart" size={16} />
              {t('Calm break')}
            </button>
          )}
          {!x.choices &&
            x.next?.slice(0, 3).map(q => (
              <button className="tp-cb tp-nx" key={q} onClick={() => say(q)}>
                {q}
              </button>
            ))}
        </>
      );

  return (
    <div className="wrap stack" style={{ gap: 20, maxWidth: 820 }}>
      <h2 dangerouslySetInnerHTML={{ __html: sp(t('Study with Pip')) }} />
      <div className="card tpcard stack" style={{ gap: 16 }} ref={card}>
        <div className="tp-stage">
          <Mascot />
          <Timer />
        </div>
        <div className="tp-bar">
          <span className="tp-mw">
            <button
              className="tp-model"
              id="tpModel"
              aria-haspopup="true"
              aria-expanded="false"
              aria-controls="tpMp"
              title={t(m.d)}
              dangerouslySetInnerHTML={{ __html: tpModelIn() }}
            />
            <div className="tp-mp" id="tpMp" role="radiogroup" aria-label={t("Pip's thinking helper")} hidden />
          </span>
          <span className={'tp-cr tn' + (b.left < m.cost * 5 ? ' low' : '')}>
            {t('{n} credits', { n: b.left.toLocaleString(locale()) })}
          </span>
          <button className="tp-memb" aria-expanded={mem} aria-controls="tpMm" onClick={() => setMem(!mem)}>
            <Icon name="bookmark" size={15} />
            <span>{t('Pip remembers')}</span>
            <b className="tn">{n}</b>
          </button>
        </div>
        <div className={'tp-split' + (mem ? ' open' : '')}>
          <div className="tpchat-wrap">
            <div className="tpchat" ref={talkBox} aria-live="polite">
              {!turns.length && (
                <div className="tpb pip">
                  {t("Hi! I'm Pip. Type to me, press the microphone, or start the timer and I'll sit with you while you work.")}
                  <small className="tp-cost">{t('I am a computer program. I can be wrong.')}</small>
                </div>
              )}
              {turns.map(x => (
                <div className={'tpb ' + x.r} key={x.id}>
                  <Words text={x.t} />
                  {x.choices && (
                    <span className="tp-ch">
                      {x.choices.map((c, j) => (
                        <button
                          className="tp-cb"
                          key={j + c.text}
                          disabled={x !== last || busy}
                          onClick={() => (c.act ? void answer(c.act, c.text) : c.go ? go(c.go) : say(c.say ?? c.text, c.text))}
                        >
                          {c.img || c.pic ? (
                            <img src={c.img ?? `assets/things/${c.pic}.webp`} alt="" width={40} height={40} />
                          ) : c.dot ? (
                            <i className="tp-dot" style={{ background: c.dot }} />
                          ) : (
                            <b>{j + 1}</b>
                          )}
                          {c.text}
                        </button>
                      ))}
                    </span>
                  )}
                  {x === last && helps && <HelpNumbers />}
                  {extra(x) && <span className="tp-ch">{extra(x)}</span>}
                  {x.kept && (
                    <button className="tp-memc" onClick={() => setMem(true)}>
                      <Icon name="bookmark" size={12} />
                      <span>
                        {t('Saved to memory')}
                        <small> · {x.kept}</small>
                      </span>
                    </button>
                  )}
                  {x.told && (
                    <small className="tp-cost">
                      <Icon name="check" size={14} /> {t(TOLD[x.told])}
                    </small>
                  )}
                  {!!x.cost && (
                    <small className="tp-cost">
                      {x.cost === 1 ? t('Used 1 credit') : t('Used {n} credits', { n: x.cost })} · {x.model}
                    </small>
                  )}
                </div>
              ))}
              {busy && <Thinking />}
            </div>
          </div>
          <aside className="mm tp-mm" id="tpMm" hidden={!mem} aria-label={t('What Pip remembers')} ref={memBox} />
        </div>
        {helps ? (
          <button className="btn ghost sm" style={{ alignSelf: 'flex-start' }} onClick={forget}>
            {t('Hide this talk')}
          </button>
        ) : (
          <div className="tp-tasks" role="group" aria-label={t('Things Pip can do')}>
            {CHIPS.map(c => (
              <button key={c.id} className={'tp-task' + (task === c.id ? ' on' : '')} aria-pressed={task === c.id} onClick={() => chip(c)}>
                <Icon name={c.icon} size={15} />
                <span>{t(c.name)}</span>
              </button>
            ))}
          </div>
        )}
        <div className="tp-vr" ref={vrBox} hidden />
        <form
          className="row"
          style={{ gap: 8, flexWrap: 'nowrap' }}
          onSubmit={e => {
            e.preventDefault();
            if (!text.trim() || busy) return;
            say(text);
            setText('');
          }}
        >
          <input
            className="in"
            value={text}
            onChange={e => setText(e.target.value)}
            onKeyDown={e => typed(e.key === 'Backspace' || e.key === 'Delete')}
            placeholder={t('Talk to Pip...')}
            aria-label={t('Message to Pip')}
            maxLength={400}
            autoComplete="off"
            enterKeyHint="send"
          />
          <button
            type="button"
            className={'btn micbtn ' + (hasEars() ? 'sun' : 'ghost') + (rec ? ' on' : '')}
            disabled={!hasEars()}
            title={hasEars() ? undefined : t('Voice not supported here')}
            aria-label={rec ? t('Stop recording') : t('Speak to Pip')}
            onClick={() => void vr.current?.toggle().then(() => setRec(vr.current?.mode() === 'rec'))}
          >
            {rec ? <span className="tp-stop" aria-hidden="true" /> : <Icon name="mic" size={22} />}
          </button>
          <button className="btn pri" aria-label={t('Send')}>
            <Icon name="arrow" size={20} />
          </button>
        </form>
      </div>
      {where && (
        <Dialog label={t('Where does it hurt?')} onClose={() => setWhere(false)}>
          <WhereHurts />
        </Dialog>
      )}
    </div>
  );
}

export function open(): void {
  mountPage(<StudyPage />);
}
