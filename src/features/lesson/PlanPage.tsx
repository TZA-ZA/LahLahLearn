/* The curriculum for grown-ups: every lesson, what the child can do afterwards, and something to do at home. */
import { useState } from 'react';
import { t } from '../kit/i18n';
import { mountPage } from '../kit/mount';
import { signedIn } from '../kit/app';
import { Head, Icon, Tabs } from '../kit/ui';
import { lineOf } from '../kit/voice';
import { AREAS, CLASSES, course, isDone, markOf } from './classes';
import './lesson.css';
import { picOf } from './parts';
import './strings';
import type { Area } from './types';

const PARTS: [string, string, string][] = [
  ['sun', 'Warm up', 'One question from an earlier lesson, chosen from the ones that were hardest.'],
  ['eye', 'Look', 'Two to four pictures or short films, read aloud.'],
  ['hand', 'Together', 'Hands-on tasks with help. After one wrong try, the right answer lights up.'],
  ['star', 'Your turn', 'Five questions. A kind of question that went wrong comes back once at the end.'],
  ['home', 'At home', 'One small thing to do away from the screen.'],
];

function Plan() {
  const signed = signedIn(),
    [lv, setLv] = useState(signed ? course().lv : 0);
  const [area, setArea] = useState<Area | 'all'>('all');
  const cls = CLASSES[lv]!;
  const all = CLASSES.flatMap(c => c.units);
  const list = cls.units.filter(u => area === 'all' || u.area === area);
  return (
    <div className="wrap pl">
      <Head title={t('What each lesson teaches')} back={signed ? 'learn' : 'welcome'}>
        {t('{n} lessons in three classes. A lesson takes about ten minutes, and it stops and waits whenever your child needs a break.', {
          n: all.length,
        })}
      </Head>
      <section>
        <h2>{t('Every lesson has the same five parts')}</h2>
        <ol className="pl-parts">
          {PARTS.map(([icon, name, text]) => (
            <li key={name}>
              <Icon name={icon} size={22} />
              <b>{t(name)}</b>
              <p>{t(text)}</p>
            </li>
          ))}
        </ol>
      </section>
      <section className="pl-list">
        <Tabs
          label={t('Class')}
          value={cls.id}
          onChange={id => setLv(CLASSES.findIndex(x => x.id === id))}
          options={CLASSES.map(x => ({ id: x.id, label: lineOf(x.name) }))}
        />
        <label className="fx-field pl-area">
          {t('Learning area')}
          <select value={area} onChange={e => setArea(e.target.value as Area | 'all')}>
            <option value="all">{t('All areas')}</option>
            {(Object.keys(AREAS) as Area[])
              .filter(a => all.some(u => u.area === a))
              .map(a => (
                <option key={a} value={a}>
                  {lineOf(AREAS[a])} ({cls.units.filter(u => u.area === a).length})
                </option>
              ))}
          </select>
        </label>
        <ol className="pl-units">
          {list.map(u => {
            const m = signed ? markOf(u.id) : undefined;
            return (
              <li key={u.id}>
                <img src={picOf(u)} alt="" width={640} height={480} loading="lazy" />
                <div>
                  <h3>
                    {cls.units.indexOf(u) + 1}. {lineOf(u.name)}
                  </h3>
                  <p>{lineOf(u.goal)}</p>
                  <p className="pl-home">
                    <Icon name="home" size={17} /> {lineOf(u.real)}
                  </p>
                  <small>
                    {lineOf(AREAS[u.area])}
                    {signed && isDone(u.id) && ' · ' + t('Done')}
                    {m && ' · ' + t('{n} of {m} right on the first try', { n: m[0], m: m[1] })}
                  </small>
                </div>
              </li>
            );
          })}
          {!list.length && <li className="none">{t('No lesson in this class belongs to that area.')}</li>}
        </ol>
      </section>
      <p className="fx-note">
        {t(
          'We wrote these lessons ourselves and sorted them by the six learning areas of Malaysia’s Preschool Curriculum 2026, so that teachers can compare. The Ministry of Education has not reviewed them. The sixth area, creativity, is in the Make room: drawing, dancing, music and pretend play.',
        )}
      </p>
    </div>
  );
}
export const open = (): void => mountPage(<Plan />);
