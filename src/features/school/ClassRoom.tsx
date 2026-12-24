/* A teacher's class: the register with what helps each child, how everyone is doing, homework and notices. */
import { useMemo, useState } from 'react';
import { SKN } from '../../app/core/state.js';
import { go, toast } from '../kit/app';
import { friendly } from '../kit/cloud';
import { locale, t } from '../kit/i18n';
import { useLoad } from '../kit/load';
import { Dialog, Empty, Icon, Tabs } from '../kit/ui';
import { Portrait } from '../wardrobe/Portrait';
import { Code, dateOf, markName, MARKS, niceDay, Sign, Sure } from './bits';
import { ago, dayKey, schoolDays } from './example';
import { Notices } from './Notices';
import { isEmpty, PlanDialog, Tags } from './Plan';
import { TASKS, taskTitle } from './tasks';
import type { Api, Klass, Mark, Person, Plan, Pupil } from './types';

type Tab = 'today' | 'children' | 'homework' | 'notices';
const SKILLS = SKN as Record<string, string>;
const GUIDE: Record<string, string> = {
  quiet: 'autism',
  warn: 'autism',
  cards: 'autism',
  move: 'adhd',
  steps: 'adhd',
  time: 'dyslexia',
  face: 'hearing',
  signs: 'hearing',
};

export function ClassRoom(props: { api: Api; klass: Klass; people: Person[]; me: string; staff: boolean; onChanged: () => Promise<void> }) {
  const { api, klass, me, staff, onChanged } = props;
  const [tab, setTab] = useState<Tab>('today');
  const [open, setOpen] = useState<Pupil | null>(null);
  const [codes, setCodes] = useState(false);
  const pupils = useLoad(() => api.pupils(klass.id), 'pupils' + klass.id);
  const ids = pupils.data?.map(p => p.id) ?? [];
  const plans = useLoad(() => api.plans(ids), 'plans' + ids.join());
  const none = pupils.data && !pupils.data.length;
  return (
    <>
      <div className="gu-top">
        <Tabs<Tab>
          label={t('Parts of the class')}
          value={tab}
          onChange={setTab}
          options={[
            { id: 'today', label: t('Register'), icon: 'check' },
            { id: 'children', label: t('Children'), icon: 'users' },
            { id: 'homework', label: t('Homework'), icon: 'book' },
            { id: 'notices', label: t('Notices'), icon: 'bell' },
          ]}
        />
        <button className="btn" onClick={() => setCodes(true)}>
          <Icon name="link" size={17} /> {t('Class code')}
        </button>
      </div>
      {pupils.err && <p className="fx-err">{pupils.err}</p>}
      {none && tab !== 'notices' ? (
        <Empty
          title={t('No children yet')}
          action={
            <button className="btn pri" onClick={() => setCodes(true)}>
              {t('See the class code')}
            </button>
          }
        >
          {t('Give the class code to the parents. When they type it in, their child appears here.')}
        </Empty>
      ) : (
        <>
          {tab === 'today' && pupils.data && (
            <Today api={api} klass={klass} pupils={pupils.data} plans={plans.data ?? {}} onOpen={setOpen} />
          )}
          {tab === 'children' && pupils.data && <Children pupils={pupils.data} plans={plans.data ?? {}} onOpen={setOpen} />}
          {tab === 'homework' && pupils.data && <Homework api={api} klass={klass} pupils={pupils.data} />}
        </>
      )}
      {tab === 'notices' && <Notices api={api} school={klass.school_id} klass={klass} by={me} families={pupils.data?.length ?? null} />}
      {open && (
        <ChildDialog
          api={api}
          klass={klass}
          pupil={open}
          plan={plans.data?.[open.id]}
          onClose={() => setOpen(null)}
          onChanged={async () => {
            await Promise.all([pupils.again(), plans.again()]);
          }}
        />
      )}
      {codes && (
        <ClassSettings api={api} klass={klass} people={props.people} staff={staff} onClose={() => setCodes(false)} onChanged={onChanged} />
      )}
    </>
  );
}

/* ---------- the register ---------- */

function Today({
  api,
  klass,
  pupils,
  plans,
  onOpen,
}: {
  api: Api;
  klass: Klass;
  pupils: Pupil[];
  plans: Record<string, Plan>;
  onOpen: (p: Pupil) => void;
}) {
  const [day, setDay] = useState(dayKey());
  const reg = useLoad(() => api.register([klass.id], ago(75)), 'reg' + klass.id);
  const [mine, setMine] = useState<Record<string, Mark>>({});
  const past = useMemo(() => schoolDays(5, dateOf(day)).reverse(), [day]);
  const all = reg.data?.[klass.id] ?? {};
  const at = (id: string, d: string): Mark | undefined => mine[d + id] ?? all[id]?.[d];
  const put = async (marks: Record<string, Mark>) => {
    const keys = Object.keys(marks);
    const before = Object.fromEntries(keys.map(k => [day + k, mine[day + k]]));
    setMine(m => ({ ...m, ...Object.fromEntries(keys.map(k => [day + k, marks[k]!])) }));
    try {
      await api.mark(klass.id, day, marks);
    } catch (e) {
      setMine(m => {
        const back = { ...m };
        for (const k in before) {
          if (before[k]) back[k] = before[k];
          else delete back[k];
        }
        return back;
      });
      toast(friendly(e));
    }
  };
  const move = (n: number) => setDay(dayKey(new Date(dateOf(day).getTime() + n * 864e5)));
  const open = pupils.filter(p => !at(p.id, day));
  const count = (m: Mark) => pupils.filter(p => at(p.id, day) === m).length;
  return (
    <section className="gu-box sc-reg" aria-label={t('Register')}>
      <div className="gu-top">
        <div className="fx-row">
          <button className="sc-step" onClick={() => move(-1)} aria-label={t('Day before')} disabled={day <= ago(59)}>
            <Icon name="arrow" size={17} className="flip" />
          </button>
          <h2 aria-live="polite">{niceDay(day, true)}</h2>
          <button className="sc-step" onClick={() => move(1)} aria-label={t('Day after')} disabled={day >= dayKey()}>
            <Icon name="arrow" size={17} />
          </button>
        </div>
        <p className="sc-count">
          {MARKS.filter(m => count(m.id)).map(m => (
            <span key={m.id} className={'m-' + m.id}>
              <b>{count(m.id)}</b> {t(m.name)}
            </span>
          ))}
          {open.length > 0 && <span>{t('{n} to mark', { n: open.length })}</span>}
        </p>
        {open.length > 0 && (
          <button className="btn pri" onClick={() => void put(Object.fromEntries(open.map(p => [p.id, 'here' as Mark])))}>
            {open.length === pupils.length ? t('Everyone is here') : t('The rest are here')}
          </button>
        )}
      </div>
      {reg.err && <p className="fx-err">{reg.err}</p>}
      <ul className="sc-rows">
        <li className="sc-cols" aria-hidden="true">
          <span>{t('Child')}</span>
          <span className="sc-past">
            {past.map(d => (
              <i key={d}>{dateOf(d).toLocaleDateString(locale(), { weekday: 'narrow' })}</i>
            ))}
          </span>
          <span>{niceDay(day)}</span>
        </li>
        {pupils.map(p => {
          const m = at(p.id, day);
          return (
            <li key={p.id}>
              <button className="sc-who" onClick={() => onOpen(p)}>
                <Portrait kind={p.buddy} wear={p.wear} size={56} />
                <span>
                  <b>{p.name}</b>
                  {plans[p.id]?.first && <small>{plans[p.id]!.first}</small>}
                  <Tags plan={plans[p.id]} size={24} />
                </span>
              </button>
              <span
                className="sc-past"
                role="img"
                aria-label={past.map(d => niceDay(d) + ': ' + (at(p.id, d) ? markName(at(p.id, d)!) : t('not marked'))).join(', ')}
              >
                {past.map(d => {
                  const x = at(p.id, d);
                  return (
                    <i key={d} className={x ? 'm-' + x : ''} title={niceDay(d) + (x ? ': ' + markName(x) : '')}>
                      {x ? <Sign mark={x} /> : '·'}
                    </i>
                  );
                })}
              </span>
              <span className="sc-marks" role="radiogroup" aria-label={p.name}>
                {MARKS.map(x => (
                  <button
                    key={x.id}
                    role="radio"
                    aria-checked={m === x.id}
                    className={'m-' + x.id}
                    onClick={() => void put({ [p.id]: x.id })}
                  >
                    <Sign mark={x.id} />
                    {t(x.name)}
                  </button>
                ))}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ---------- how everyone is doing ---------- */

const best = (p: Pupil, last = false) => {
  const l = Object.entries(p.mastery ?? {})
    .filter(([k]) => SKILLS[k])
    .sort((a, b) => b[1] - a[1]);
  return l.length ? l[last ? l.length - 1 : 0]! : null;
};

type Sort = 'name' | 'days' | 'minutes' | 'last';

function Children({ pupils, plans, onOpen }: { pupils: Pupil[]; plans: Record<string, Plan>; onOpen: (p: Pupil) => void }) {
  const [sort, setSort] = useState<Sort>('name');
  const list = [...pupils].sort((a, b) =>
    sort === 'name'
      ? a.name.localeCompare(b.name)
      : sort === 'last'
        ? (a.last ?? '').localeCompare(b.last ?? '')
        : (a[sort] ?? -1) - (b[sort] ?? -1),
  );
  const quiet = pupils.filter(p => p.share && (p.last ?? '') < ago(3));
  const head = (id: Sort, name: string) => (
    <th aria-sort={sort === id ? 'ascending' : undefined}>
      <button onClick={() => setSort(id)}>
        {name}
        {sort === id && <Icon name="chev" size={13} />}
      </button>
    </th>
  );
  return (
    <section className="gu-box">
      <div className="gu-top">
        <h2>{t('The last seven days')}</h2>
        {quiet.length > 0 && <p>{t('Not seen for a while: {names}', { names: quiet.map(p => p.name).join(', ') })}</p>}
      </div>
      <div className="sc-scroll" tabIndex={0} role="region" aria-label={t('The last seven days')}>
        <table className="sc-table">
          <thead>
            <tr>
              {head('name', t('Child'))}
              {head('days', t('Days'))}
              {head('minutes', t('Minutes'))}
              <th>{t('Going well')}</th>
              <th>{t('Needs practice')}</th>
              {head('last', t('Last here'))}
            </tr>
          </thead>
          <tbody>
            {list.map(p => (
              <tr key={p.id}>
                <td>
                  <button className="sc-who" onClick={() => onOpen(p)}>
                    <Portrait kind={p.buddy} wear={p.wear} size={44} />
                    <span>
                      <b>{p.name}</b>
                      {isEmpty(plans[p.id]) && p.share && <small>{t('No “what helps me” page yet')}</small>}
                    </span>
                  </button>
                </td>
                {p.share ? (
                  <>
                    <td>
                      <span className="sc-dots" role="img" aria-label={t('{n} of 7 days', { n: p.days ?? 0 })}>
                        {Array.from({ length: 7 }, (_, i) => (
                          <i key={i} className={i < (p.days ?? 0) ? 'on' : ''} />
                        ))}
                      </span>
                    </td>
                    <td className="tn">{p.minutes ?? 0}</td>
                    <td>{best(p) ? t(SKILLS[best(p)![0]]!) : '–'}</td>
                    <td>{best(p, true) ? t(SKILLS[best(p, true)![0]]!) : '–'}</td>
                    <td>{p.last ? niceDay(p.last) : t('Not yet')}</td>
                  </>
                ) : (
                  <td colSpan={5} className="sc-private">
                    <Icon name="lock" size={15} /> {t('The parents keep progress private.')}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function Skills({ mastery }: { mastery: Record<string, number> }) {
  const rows = Object.entries(SKILLS)
    .map(([k, n]) => ({ k, n, v: Math.round(mastery[k] ?? 0) }))
    .sort((a, b) => b.v - a.v);
  return (
    <ul className="sc-skills">
      {rows.map(r => (
        <li key={r.k}>
          <span>{t(r.n)}</span>
          <i role="meter" aria-label={t(r.n)} aria-valuemin={0} aria-valuemax={100} aria-valuenow={r.v}>
            <u style={{ width: Math.max(2, r.v) + '%' }} />
          </i>
          <b className="tn">{r.v}%</b>
        </li>
      ))}
    </ul>
  );
}

function ChildDialog(props: {
  api: Api;
  klass: Klass;
  pupil: Pupil;
  plan: Plan | undefined;
  onClose: () => void;
  onChanged: () => Promise<void>;
}) {
  const { api, klass, pupil: p, plan, onClose, onChanged } = props;
  const [page, setPage] = useState(false);
  const signs = Object.values(p.signs ?? {}).reduce((n, l) => n + Object.keys(l).length, 0);
  const guides = [...new Set((plan?.tags ?? []).map(x => GUIDE[x]).filter(Boolean))].slice(0, 2);
  if (page)
    return (
      <PlanDialog
        api={api}
        child={p}
        plan={plan}
        picture={<Portrait kind={p.buddy} wear={p.wear} size={92} />}
        onClose={() => setPage(false)}
        onSaved={() => void onChanged()}
      />
    );
  return (
    <Dialog label={p.name} onClose={onClose} wide>
      <header className="sc-child">
        <Portrait kind={p.buddy} wear={p.wear} size={112} />
        <div>
          <h2>{p.name}</h2>
          {plan?.first && <p className="sc-first">{plan.first}</p>}
          <Tags plan={plan} names />
        </div>
      </header>
      {!p.share ? (
        <Empty title={t('The parents keep progress private.')}>{t('You can still mark the register and send homework and notices.')}</Empty>
      ) : (
        <div className="gu-two">
          <section>
            <h3>{t('Skills')}</h3>
            <Skills mastery={p.mastery ?? {}} />
          </section>
          <section className="fx-stack">
            <h3>{t('This week')}</h3>
            <dl className="sc-facts">
              <div>
                <dt>{t('Minutes')}</dt>
                <dd>{p.minutes ?? 0}</dd>
              </div>
              <div>
                <dt>{t('Days')}</dt>
                <dd>{p.days ?? 0}</dd>
              </div>
              <div>
                <dt>{t('Lessons so far')}</dt>
                <dd>{p.lessons ?? 0}</dd>
              </div>
              <div>
                <dt>{t('Hand signs')}</dt>
                <dd>{signs}</dd>
              </div>
            </dl>
            <button className="btn pri" onClick={() => setPage(true)}>
              {isEmpty(plan) ? t('Write “what helps me”') : t('What helps {name}', { name: p.name })}
            </button>
            {guides.map(g => (
              <button key={g} className="btn" onClick={() => (onClose(), go('guides-' + g))}>
                <Icon name="book" size={17} /> {t('Open a guide that fits')}
              </button>
            ))}
          </section>
        </div>
      )}
      <div className="sc-after">
        <Sure
          ask={t('{name} leaves {class}.', { name: p.name, class: klass.name })}
          onYes={async () => {
            await api.dropPupil(klass.id, p.id);
            await onChanged();
            onClose();
          }}
          danger
        >
          {t('Take out of the class')}
        </Sure>
      </div>
    </Dialog>
  );
}

/* ---------- homework ---------- */

function Homework({ api, klass, pupils }: { api: Api; klass: Klass; pupils: Pupil[] }) {
  const { data, err, again } = useLoad(() => api.homework(klass.id), 'hw' + klass.id);
  const first = { route: TASKS[0]!.route, note: '', due_on: ago(-7) };
  const [f, setF] = useState(first);
  const [wrong, setWrong] = useState('');
  const [busy, setBusy] = useState(false);
  const groups = [...new Set(TASKS.map(x => x.group))];
  return (
    <div className="gu-two">
      <section className="gu-box" aria-label={t('Homework')}>
        {err && <p className="fx-err">{err}</p>}
        {data && !data.length && <Empty title={t('No homework yet')}>{t('Pick something short. Ten minutes is plenty.')}</Empty>}
        <ul className="sc-notices">
          {data?.map(h => {
            const left = pupils.filter(p => !h.done.includes(p.id));
            return (
              <li key={h.id}>
                <div className="gu-top">
                  <h3>{t(h.title)}</h3>
                  {h.due_on && <small>{t('Due: {day}', { day: niceDay(h.due_on) })}</small>}
                </div>
                {h.note && <p>{h.note}</p>}
                <div className="sc-done">
                  <i
                    role="meter"
                    aria-label={t('Done')}
                    aria-valuemin={0}
                    aria-valuemax={pupils.length}
                    aria-valuenow={pupils.length - left.length}
                  >
                    <u style={{ width: ((pupils.length - left.length) / Math.max(1, pupils.length)) * 100 + '%' }} />
                  </i>
                  <b className="tn">{t('{n} of {all}', { n: pupils.length - left.length, all: pupils.length })}</b>
                </div>
                <div className="gu-top">
                  <small>
                    {left.length ? t('Not yet: {names}', { names: left.map(p => p.name).join(', ') }) : t('Everyone has done it.')}
                  </small>
                  <Sure
                    ask={t('It disappears for the children too.')}
                    onYes={async () => {
                      await api.dropHomework(h.id);
                      await again();
                    }}
                    danger
                  >
                    {t('Remove')}
                  </Sure>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
      <form
        className="gu-box"
        onSubmit={async e => {
          e.preventDefault();
          setBusy(true);
          setWrong('');
          try {
            await api.give(klass.id, { ...f, note: f.note.trim(), title: taskTitle(f.route)!, due_on: f.due_on || null });
            setF(first);
            toast(t('Homework sent'));
            await again();
          } catch (x) {
            setWrong(friendly(x));
          }
          setBusy(false);
        }}
      >
        <h2>{t('Give homework')}</h2>
        <label className="fx-field">
          {t('What')}
          <select value={f.route} onChange={e => setF({ ...f, route: e.target.value })}>
            {groups.map(g => (
              <optgroup key={g} label={t(g)}>
                {TASKS.filter(x => x.group === g).map(x => (
                  <option key={x.route} value={x.route}>
                    {t(x.title)}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <label className="fx-field">
          {t('Until')}
          <input type="date" value={f.due_on} min={dayKey()} onChange={e => setF({ ...f, due_on: e.target.value })} />
        </label>
        <label className="fx-field">
          {t('A note for the parents')}
          <textarea rows={3} maxLength={400} value={f.note} onChange={e => setF({ ...f, note: e.target.value })} />
        </label>
        {wrong && (
          <p className="fx-err" role="alert">
            {wrong}
          </p>
        )}
        <button className="btn pri" disabled={busy}>
          {t('Send')}
        </button>
        <button type="button" className="btn ghost" onClick={() => go('challenge-host')}>
          {t('Hold a competition for the class')}
        </button>
      </form>
    </div>
  );
}

/* ---------- code, name and teacher ---------- */

function ClassSettings(props: {
  api: Api;
  klass: Klass;
  people: Person[];
  staff: boolean;
  onClose: () => void;
  onChanged: () => Promise<void>;
}) {
  const { api, klass, people, staff, onClose, onChanged } = props;
  const code = useLoad(() => api.classCode(klass.id), 'code' + klass.id);
  const [name, setName] = useState(klass.name);
  const [teacher, setTeacher] = useState(klass.teacher_id ?? '');
  const [err, setErr] = useState('');
  const save = async (archived = false) => {
    setErr('');
    try {
      await api.saveClass(klass.school_id, { id: klass.id, name: name.trim(), teacher: teacher || null, archived });
      await onChanged();
      onClose();
    } catch (e) {
      setErr(friendly(e));
    }
  };
  return (
    <Dialog label={klass.name} onClose={onClose}>
      <h2>{klass.name}</h2>
      <div className="fx-stack">
        <div className="fx-stack">
          <h3>{t('Class code for parents')}</h3>
          <Code
            value={code.data}
            label={t('Class code')}
            onNew={async () => {
              await api.classCode(klass.id, true);
              await code.again();
            }}
          />
          {code.err && <p className="fx-err">{code.err}</p>}
          <p className="fx-small">
            {t('Parents open School in their Care Circle and type this code. They choose whether you can see their child’s progress.')}
          </p>
        </div>
        <form
          className="fx-stack"
          onSubmit={e => {
            e.preventDefault();
            void save();
          }}
        >
          <label className="fx-field">
            {t('Class name')}
            <input value={name} maxLength={60} onChange={e => setName(e.target.value)} />
          </label>
          {staff && (
            <label className="fx-field">
              {t('Teacher')}
              <select value={teacher} onChange={e => setTeacher(e.target.value)}>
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
          <div className="gu-top">
            <button className="btn pri" disabled={!name.trim()}>
              {t('Save')}
            </button>
            <Sure ask={t('Families will not see this class any more.')} onYes={() => save(true)} danger>
              {t('Close this class')}
            </Sure>
          </div>
        </form>
      </div>
    </Dialog>
  );
}
