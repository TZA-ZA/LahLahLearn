/* Daily life: routines in pictures. A grown-up can print a routine for the wall. */
import type { ReactElement } from 'react';
import { growDone, growMark } from '../../app/grow/marks.js';
import { go, kidMode, sayIfOn } from '../kit/app';
import { t } from '../kit/i18n';
import { Head, Icon } from '../kit/ui';
import { lineOf } from '../kit/voice';
import '../rooms/rooms.css';
import { type Routine, routine, ROUTINES } from './data';
import './life.css';
import { printSteps } from './print';
import { Steps } from './Steps';
import './strings';

export function Tile({ pic, name, done, onClick }: { pic: string; name: string; done?: boolean; onClick: () => void }) {
  return (
    <button
      className="rm-door"
      onClick={() => {
        sayIfOn(name);
        onClick();
      }}
      aria-label={name + (done ? '. ' + t('Done') : '')}
    >
      <img src={`assets/${pic}.webp`} alt="" width={640} height={480} loading="lazy" draggable={false} />
      <b>{name}</b>
      {done && (
        <span className="fx-tick">
          <Icon name="check" size={18} />
        </span>
      )}
    </button>
  );
}

function List() {
  return (
    <div className="wrap rm">
      <Head title={t('Daily life')} back="room-calm">
        {t('Pick one. We do it step by step.')}
      </Head>
      {ROUTINES.map(g => (
        <section key={g.name[0]} className="lf-group">
          <h2>{lineOf(g.name)}</h2>
          <div className="rm-doors four">
            {g.list.map(r => (
              <div key={r.id} className="lf-one">
                <Tile
                  pic={'scenes/' + r.pic}
                  name={lineOf(r.name)}
                  done={growDone('life', r.id) as boolean}
                  onClick={() => go('learn-grow-life-' + r.id)}
                />
                {!kidMode() && (
                  <button className="btn sm ghost" onClick={() => printSteps(r)}>
                    <Icon name="file" size={16} /> {t('Print')}
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

const Play = ({ r }: { r: Routine }) => (
  <Steps r={r} back="learn-grow-life" more={t('More routines')} onEnd={() => void growMark('life', r.id, 3)} />
);

export function lifePage(id: string): ReactElement {
  const r = routine(id);
  return r ? <Play key={id} r={r} /> : <List />;
}
