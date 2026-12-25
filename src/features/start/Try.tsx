/* Three questions out of real lessons, without an account. */
import { useState } from 'react';
import { go } from '../kit/app';
import { t } from '../kit/i18n';
import { Icon } from '../kit/ui';
import '../lesson/lesson.css';
import '../lesson/strings';
import { TaskView } from '../lesson/tasks';
import { TRY } from './content';

export default function Try() {
  const [at, setAt] = useState(0),
    [round, setRound] = useState(0);
  const task = TRY[at];
  return (
    <div className="le sa-live">
      <p className="sa-live-top">
        <b>{t('Try it')}</b>
        <span className="le-bar" role="img" aria-label={t('{n} of {m}', { n: Math.min(at + 1, TRY.length), m: TRY.length })}>
          {TRY.map((_, i) => (
            <i key={i} className={i < at ? 'was' : i === at ? 'on' : ''} />
          ))}
        </span>
      </p>
      {task ? (
        <TaskView key={round + '-' + at} task={task} help="some" onDone={() => setAt(at + 1)} />
      ) : (
        <div className="sa-done">
          <img src="assets/pip/pip-cheer.webp" alt="" width={200} height={200} draggable={false} />
          <p>{t('A lesson has about ten of these, with pictures to look at first. Your child can stop at any time.')}</p>
          <button className="btn pri lg" onClick={() => go('auth-register')}>
            {t('Start free')} <Icon name="arrow" size={20} />
          </button>
          <button
            className="btn ghost"
            onClick={() => {
              setAt(0);
              setRound(round + 1);
            }}
          >
            <Icon name="refresh" size={18} /> {t('Again')}
          </button>
        </div>
      )}
    </div>
  );
}
