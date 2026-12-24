/* The school office: who is in today, teachers waiting to be let in, classes, and notices for every family. */
import { useState } from 'react';
import { go, toast } from '../kit/app';
import { friendly } from '../kit/cloud';
import { t } from '../kit/i18n';
import { useLoad } from '../kit/load';
import { Dialog, Empty, Icon, Tabs } from '../kit/ui';
import { Code, MARKS, Sure } from './bits';
import { dayKey } from './example';
import { Notices } from './Notices';
import type { Api, Klass, Person, Role, School } from './types';

type Tab = 'classes' | 'people' | 'notices';

export function Office(props: {
  api: Api;
  school: School;
  people: Person[];
  classes: Klass[];
  me: string;
  onOpen: (k: Klass) => void;
  onChanged: () => Promise<void>;
}) {
  const { api, school, people, classes, me, onOpen, onChanged } = props;
  const [tab, setTab] = useState<Tab>('classes');
  const waiting = people.filter(p => !p.approved);
  const families = useLoad(() => api.families(classes.map(c => c.id)), 'fam' + classes.map(c => c.id).join());
  const total = families.data ? Object.values(families.data).reduce((a, b) => a + b, 0) : null;
  return (
    <>
      <Tabs<Tab>
        label={t('Parts of the office')}
        value={tab}
        onChange={setTab}
        options={[
          { id: 'classes', label: t('Classes today'), icon: 'school' },
          { id: 'people', label: waiting.length ? t('Teachers ({n} waiting)', { n: waiting.length }) : t('Teachers'), icon: 'users' },
          { id: 'notices', label: t('Notices'), icon: 'bell' },
        ]}
      />
      {waiting.length > 0 && tab !== 'people' && (
        <button className="gu-example sc-wait" onClick={() => setTab('people')}>
          <Icon name="user" size={20} />
          <span>{t('{name} would like to join as a teacher.', { name: waiting[0]!.display_name })}</span>
          <Icon name="arrow" size={17} />
        </button>
      )}
      {tab === 'classes' && <Classes api={api} school={school} people={people} classes={classes} onOpen={onOpen} onChanged={onChanged} />}
      {tab === 'people' && <People api={api} school={school} people={people} onChanged={onChanged} />}
      {tab === 'notices' && <Notices api={api} school={school.id} klass={null} by={me} families={total} />}
    </>
  );
}

function Classes(props: {
  api: Api;
  school: School;
  people: Person[];
  classes: Klass[];
  onOpen: (k: Klass) => void;
  onChanged: () => Promise<void>;
}) {
  const { api, school, people, classes, onOpen, onChanged } = props;
  const open = classes.filter(c => !c.archived);
  const today = dayKey();
  const reg = useLoad(
    () =>
      api.register(
        open.map(c => c.id),
        today,
      ),
    'today' + open.map(c => c.id).join(),
  );
  const fam = useLoad(() => api.families(open.map(c => c.id)), 'count' + open.map(c => c.id).join());
  const [add, setAdd] = useState(false);
  const [f, setF] = useState({ name: '', teacher: '' });
  const [err, setErr] = useState('');
  return (
    <section className="gu-box">
      <div className="gu-top">
        <h2>{t('Classes today')}</h2>
        <button className="btn pri" onClick={() => setAdd(true)}>
          {t('New class')}
        </button>
      </div>
      {!open.length && <Empty title={t('No classes yet')}>{t('Make the first class, then give its code to the parents.')}</Empty>}
      {open.length > 0 && (
        <div className="sc-scroll" tabIndex={0} role="region" aria-label={t('Classes today')}>
          <table className="sc-table">
            <thead>
              <tr>
                <th>{t('Class')}</th>
                <th>{t('Teacher')}</th>
                <th>{t('Families')}</th>
                {MARKS.map(m => (
                  <th key={m.id}>{t(m.name)}</th>
                ))}
                <th>
                  <span className="fx-sr">{t('Open')}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {open.map(c => {
                const marks = Object.values(reg.data?.[c.id] ?? {}).map(x => x[today]);
                const done = marks.some(Boolean);
                return (
                  <tr key={c.id}>
                    <td>
                      <b>{c.name}</b>
                    </td>
                    <td>
                      {people.find(p => p.user_id === c.teacher_id)?.display_name ?? <span className="sc-private">{t('Nobody yet')}</span>}
                    </td>
                    <td className="tn">{fam.data?.[c.id] ?? '–'}</td>
                    {done ? (
                      MARKS.map(m => (
                        <td key={m.id} className="tn">
                          {marks.filter(x => x === m.id).length}
                        </td>
                      ))
                    ) : (
                      <td colSpan={4} className="sc-private">
                        {t('Register not taken yet')}
                      </td>
                    )}
                    <td>
                      <button className="btn sm" onClick={() => onOpen(c)}>
                        {t('Open')} <span className="fx-sr">{c.name}</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <div className="fx-row">
        <button className="btn" onClick={() => go('challenge-host')}>
          <Icon name="trophy" size={17} /> {t('Hold a school competition')}
        </button>
        <button className="btn" onClick={() => go('guides')}>
          <Icon name="book" size={17} /> {t('Guides for the whole team')}
        </button>
      </div>
      {add && (
        <Dialog label={t('New class')} onClose={() => setAdd(false)}>
          <h2>{t('New class')}</h2>
          <form
            className="fx-stack"
            onSubmit={async e => {
              e.preventDefault();
              setErr('');
              try {
                await api.saveClass(school.id, { id: null, name: f.name.trim(), teacher: f.teacher || null });
                await onChanged();
                setF({ name: '', teacher: '' });
                setAdd(false);
              } catch (x) {
                setErr(friendly(x));
              }
            }}
          >
            <label className="fx-field">
              {t('Class name')}
              <input value={f.name} maxLength={60} onChange={e => setF({ ...f, name: e.target.value })} data-autofocus />
            </label>
            {school.role === 'staff' && (
              <label className="fx-field">
                {t('Teacher')}
                <select value={f.teacher} onChange={e => setF({ ...f, teacher: e.target.value })}>
                  <option value="">{t('Nobody yet')}</option>
                  {people
                    .filter(p => p.approved)
                    .map(p => (
                      <option key={p.user_id} value={p.user_id}>
                        {p.display_name}
                      </option>
                    ))}
                </select>
              </label>
            )}
            {err && (
              <p className="fx-err" role="alert">
                {err}
              </p>
            )}
            <button className="btn pri" disabled={!f.name.trim()}>
              {t('Make the class')}
            </button>
          </form>
        </Dialog>
      )}
    </section>
  );
}

function People({ api, school, people, onChanged }: { api: Api; school: School; people: Person[]; onChanged: () => Promise<void> }) {
  const code = useLoad(() => api.teacherCode(school.id), 'tcode' + school.id);
  const say = async (p: Person, yes: boolean, role: Role) => {
    try {
      await api.approve(school.id, p.user_id, yes, role);
      await onChanged();
      toast(yes ? t('{name} can come in now.', { name: p.display_name }) : t('{name} was taken off the list.', { name: p.display_name }));
    } catch (e) {
      toast(friendly(e));
    }
  };
  return (
    <div className="gu-two">
      <section className="gu-box">
        <h2>{t('Teachers and staff')}</h2>
        <ul className="sc-people">
          {[...people]
            .sort((a, b) => Number(a.approved) - Number(b.approved))
            .map((p, i) => (
              <li key={p.user_id}>
                <span className="sc-ini" aria-hidden="true">
                  {p.display_name.slice(0, 1).toUpperCase()}
                </span>
                <span>
                  <b>{p.display_name}</b>
                  <small>
                    {!p.approved ? t('Wants to join. Do you know this person?') : p.role === 'staff' ? t('School office') : t('Teacher')}
                  </small>
                </span>
                {!p.approved ? (
                  <span className="fx-row">
                    <button className="btn sm pri" onClick={() => void say(p, true, 'teacher')}>
                      {t('Let in as a teacher')}
                    </button>
                    <button className="btn sm" onClick={() => void say(p, true, 'staff')}>
                      {t('As office staff')}
                    </button>
                    <button className="btn sm ghost" onClick={() => void say(p, false, 'teacher')}>
                      {t('No')}
                    </button>
                  </span>
                ) : (
                  i >= 0 &&
                  p.role === 'teacher' && (
                    <Sure ask={t('{name} loses every class here.', { name: p.display_name })} onYes={() => say(p, false, 'teacher')} danger>
                      {t('Remove')}
                    </Sure>
                  )
                )}
              </li>
            ))}
        </ul>
      </section>
      <section className="gu-box">
        <h2>{t('Teacher code')}</h2>
        <Code
          value={code.data}
          label={t('Teacher code')}
          onNew={async () => {
            await api.teacherCode(school.id, true);
            await code.again();
          }}
        />
        {code.err && <p className="fx-err">{code.err}</p>}
        <p className="fx-small">
          {t(
            'Teachers open School, choose “I am a teacher” and type this code. Nobody gets in until you say yes here. Do not give it to parents: each class has its own code for them.',
          )}
        </p>
      </section>
    </div>
  );
}
