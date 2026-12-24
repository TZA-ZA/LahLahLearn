import { useMemo, useState } from 'react';
import { CLOUD, cloudContext } from '../../app/cloud/client.js';
import { child, firstName, signedIn, toast } from '../kit/app';
import { cloud, family, friendly, rpc, userId } from '../kit/cloud';
import { t } from '../kit/i18n';
import { useLoad } from '../kit/load';
import { Empty, Icon, Tabs, Toggle } from '../kit/ui';
import { begin, openGrown } from '../grownups/frame';
import { ClassRoom } from './ClassRoom';
import { exampleSchool } from './example';
import { Home } from './Home';
import { live } from './live';
import { Office } from './Office';
import type { Api, Klass, MyClass, School } from './types';
import './school.css';
import './strings';

type Hat = 'staff' | 'teacher' | 'parent';

/** The countries people pick most, then the rest by name. Short on purpose: the school page is not a census. */
const HOME_FIRST = ['MY', 'SG', 'MM', 'ID', 'TH', 'BN', 'PH', 'VN', 'GB', 'AU'];

function SchoolPage({ arg }: { arg: string }) {
  const real = !!cloud() || !!CLOUD.user;
  const [example, setExample] = useState(arg === 'example' || !real);
  if (example) return <Example onLeave={real ? () => setExample(false) : undefined} />;
  return <Mine onExample={() => setExample(true)} />;
}

/* ---------- the example school ---------- */

function Example({ onLeave }: { onLeave?: () => void }) {
  const api = useMemo(() => exampleSchool(), []);
  const [hat, setHat] = useState<Hat>('teacher');
  const [mine, setMine] = useState<MyClass | null>(null);
  const school: School = {
    id: 'example',
    name: t('Example school'),
    country: 'MY',
    town: '',
    role: hat === 'teacher' ? 'teacher' : 'staff',
    approved: true,
  };
  return (
    <>
      <div className="gu-example">
        <p>
          <b>{t('This is an example school.')}</b> {t('The people are made up and nothing is saved. Try every button.')}
        </p>
        {onLeave ? (
          <button className="btn sm" onClick={onLeave}>
            {t('Back to my school')}
          </button>
        ) : (
          CLOUD.on && (
            <button className="btn pri" onClick={() => begin('school')}>
              {t('Start with your own school')}
            </button>
          )
        )}
      </div>
      <Tabs<Hat>
        label={t('Look at it as')}
        value={hat}
        onChange={h => {
          setHat(h);
          if (h === 'parent') void api.mine().then(m => setMine(m[0]!));
        }}
        options={[
          { id: 'teacher', label: t('As a teacher'), icon: 'book' },
          { id: 'staff', label: t('As the school office'), icon: 'school' },
          { id: 'parent', label: t('As a parent'), icon: 'home' },
        ]}
      />
      {hat === 'parent' ? (
        mine && <Home api={api} mine={mine} onChanged={async () => undefined} />
      ) : (
        <Inside key={hat} api={api} school={school} meId={hat === 'staff' ? 'me' : 't1'} />
      )}
    </>
  );
}

/* ---------- one school, for the people who work there ---------- */

function Inside({ api, school, meId }: { api: Api; school: School; meId: string }) {
  const people = useLoad(() => api.people(school.id), 'people' + school.id);
  const classes = useLoad(() => api.classes(school.id), 'classes' + school.id);
  const [pick, setPick] = useState<string | null>(null);
  const again = async () => {
    await Promise.all([people.again(), classes.again()]);
  };
  const open = classes.data?.filter(c => !c.archived) ?? [];
  const staff = school.role === 'staff';
  const mine = staff ? open : open.filter(c => c.teacher_id === meId);
  const klass = open.find(c => c.id === pick) ?? (staff ? null : (mine[0] ?? null));
  const me = people.data?.find(p => p.user_id === meId)?.display_name ?? '';
  const err = people.err || classes.err;
  if (err) return <p className="fx-err">{err}</p>;
  if (!people.data || !classes.data) return <Waiting />;
  if (klass)
    return (
      <>
        {(staff || mine.length > 1) && (
          <div className="fx-row">
            {staff && (
              <button className="btn sm ghost fx-back" onClick={() => setPick(null)}>
                <Icon name="arrow" size={15} /> {t('School office')}
              </button>
            )}
            <Tabs<string>
              small
              label={t('Class')}
              value={klass.id}
              onChange={setPick}
              options={mine.map(c => ({ id: c.id, label: c.name }))}
            />
          </div>
        )}
        <ClassRoom key={klass.id} api={api} klass={klass} people={people.data} me={me} staff={staff} onChanged={again} />
      </>
    );
  if (staff)
    return (
      <Office
        api={api}
        school={school}
        people={people.data}
        classes={classes.data}
        me={me}
        onOpen={(k: Klass) => setPick(k.id)}
        onChanged={again}
      />
    );
  return <FirstClass api={api} school={school} onMade={again} />;
}

const Waiting = () => (
  <div className="fx-wait" role="status">
    <i />
    <i />
    <i />
    <span className="fx-sr">{t('Loading')}</span>
  </div>
);

function FirstClass({ api, school, onMade }: { api: Api; school: School; onMade: () => Promise<void> }) {
  const [name, setName] = useState('');
  const [err, setErr] = useState('');
  return (
    <form
      className="gu-box sc-narrow"
      onSubmit={async e => {
        e.preventDefault();
        try {
          await api.saveClass(school.id, { id: null, name: name.trim(), teacher: null });
          await onMade();
        } catch (x) {
          setErr(friendly(x));
        }
      }}
    >
      <h2>{t('Make your first class')}</h2>
      <label className="fx-field">
        {t('Class name')}
        <input value={name} maxLength={60} placeholder={t('Bright Stars')} onChange={e => setName(e.target.value)} />
      </label>
      {err && <p className="fx-err">{err}</p>}
      <button className="btn pri" disabled={!name.trim()}>
        {t('Make the class')}
      </button>
    </form>
  );
}

/* ---------- my schools and my children's classes ---------- */

interface Everything {
  schools: School[];
  mine: MyClass[];
}

function Mine({ onExample }: { onExample: () => void }) {
  const all = useLoad<Everything>(async () => {
    const ctx = (await cloudContext()) as { schools?: School[] };
    return { schools: ctx.schools ?? [], mine: await live.mine() };
  }, 'mine');
  const [at, setAt] = useState<string | null>(null);
  const [add, setAdd] = useState(false);
  if (all.err) return <p className="fx-err">{all.err}</p>;
  if (!all.data) return <Waiting />;
  const { schools, mine } = all.data;
  const hats = [
    ...schools.map(s => ({ id: 's' + s.id, label: s.name, icon: s.role === 'staff' ? 'school' : 'book' })),
    ...mine.map(m => ({ id: 'c' + m.klass.id + m.child.id, label: `${m.child.name}, ${m.klass.name}`, icon: 'home' })),
  ];
  if (!hats.length || add)
    return (
      <Start
        onExample={onExample}
        onBack={hats.length ? () => setAdd(false) : undefined}
        onDone={async () => {
          await all.again();
          setAdd(false);
        }}
      />
    );
  const now = hats.find(h => h.id === at)?.id ?? hats[0]!.id;
  const school = schools.find(s => 's' + s.id === now);
  const klass = mine.find(m => 'c' + m.klass.id + m.child.id === now);
  return (
    <>
      <div className="gu-top">
        <Tabs<string> label={t('Where')} value={now} onChange={setAt} options={hats} />
        <button className="btn sm ghost" onClick={() => setAdd(true)}>
          {t('Add a class or a school')}
        </button>
      </div>
      {school &&
        (school.approved ? (
          <Inside key={school.id} api={live} school={school} meId={userId()!} />
        ) : (
          <Empty
            title={t('Waiting for {school}', { school: school.name })}
            action={
              <button className="btn" onClick={() => void all.again()}>
                <Icon name="refresh" size={16} /> {t('Look again')}
              </button>
            }
          >
            {t('Someone in the school office has to let you in. Meanwhile you can try the example school or read the guides.')}
          </Empty>
        ))}
      {klass && <Home key={now} api={live} mine={klass} onChanged={all.again} />}
    </>
  );
}

function Start({ onExample, onBack, onDone }: { onExample: () => void; onBack?: () => void; onDone: () => Promise<void> }) {
  const kids = family()?.children ?? [];
  const now = child()?.kid;
  const [who, setWho] = useState<Hat>(CLOUD.helperOnly ? 'teacher' : 'parent');
  const [f, setF] = useState({ code: '', kid: now ?? kids[0]?.id ?? '', share: true, me: '', name: '', town: '', country: 'MY' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const run = async (e: { preventDefault: () => void }) => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      if (who === 'parent') {
        const r = await live.join(f.code, f.kid, f.share);
        if (!r.ok) throw new Error('That code is not right. Please ask the teacher again.');
        toast(t('Welcome to {class}', { class: r.class! }));
      } else if (who === 'teacher') {
        const r = await rpc<{ ok: boolean; school?: string }>('school_join', { p_code: f.code, p_me: f.me });
        if (!r.ok) throw new Error('That code is not right. Please ask the school office again.');
      } else await rpc<string>('school_create', { p_name: f.name, p_country: f.country, p_town: f.town, p_me: f.me });
      await onDone();
    } catch (x) {
      setErr(friendly(x));
    }
    setBusy(false);
  };
  const names = new Intl.DisplayNames([document.documentElement.lang || 'en'], { type: 'region' });
  return (
    <div className="gu-two">
      <form className="gu-box" onSubmit={e => void run(e)}>
        <Tabs<Hat>
          label={t('Who are you?')}
          value={who}
          onChange={h => {
            setWho(h);
            setErr('');
          }}
          options={[
            ...(kids.length ? [{ id: 'parent' as Hat, label: t('I am a parent'), icon: 'home' }] : []),
            { id: 'teacher', label: t('I am a teacher'), icon: 'book' },
            { id: 'staff', label: t('I run the school'), icon: 'school' },
          ]}
        />
        {who === 'parent' && (
          <>
            <h2>{t('Join {name}’s class', { name: firstName() || t('your child') })}</h2>
            {kids.length > 1 && (
              <label className="fx-field">
                {t('Child')}
                <select value={f.kid} onChange={e => setF({ ...f, kid: e.target.value })}>
                  {kids.map(k => (
                    <option key={k.id} value={k.id}>
                      {k.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <CodeField
              label={t('Class code')}
              hint={t('Six letters and numbers from the teacher.')}
              value={f.code}
              n={6}
              onChange={code => setF({ ...f, code })}
            />
            <Toggle on={f.share} onChange={share => setF({ ...f, share })} hint={t('You can change this at any time.')}>
              {t('The teacher can see progress and what helps')}
            </Toggle>
          </>
        )}
        {who === 'teacher' && (
          <>
            <h2>{t('Join your school')}</h2>
            <CodeField
              label={t('Teacher code')}
              hint={t('Eight letters and numbers from the school office.')}
              value={f.code}
              n={8}
              onChange={code => setF({ ...f, code })}
            />
            <Me value={f.me} onChange={me => setF({ ...f, me })} />
          </>
        )}
        {who === 'staff' && (
          <>
            <h2>{t('Set up your school')}</h2>
            <label className="fx-field">
              {t('School name')}
              <input value={f.name} maxLength={80} onChange={e => setF({ ...f, name: e.target.value })} />
            </label>
            <div className="sc-pair">
              <label className="fx-field">
                {t('Town')}
                <input value={f.town} maxLength={60} onChange={e => setF({ ...f, town: e.target.value })} />
              </label>
              <label className="fx-field">
                {t('Country')}
                <select value={f.country} onChange={e => setF({ ...f, country: e.target.value })}>
                  {HOME_FIRST.map(c => (
                    <option key={c} value={c}>
                      {names.of(c)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <Me value={f.me} onChange={me => setF({ ...f, me })} />
          </>
        )}
        {err && (
          <p className="fx-err" role="alert">
            {err}
          </p>
        )}
        <div className="fx-row">
          <button
            className="btn pri"
            disabled={
              busy ||
              (who === 'staff'
                ? f.name.trim().length < 2 || !f.me.trim()
                : who === 'teacher'
                  ? clean(f.code).length !== 8 || !f.me.trim()
                  : clean(f.code).length !== 6)
            }
          >
            {who === 'staff' ? t('Set up the school') : t('Join')}
          </button>
          {onBack && (
            <button type="button" className="btn ghost" onClick={onBack}>
              {t('Cancel')}
            </button>
          )}
        </div>
      </form>
      <section className="gu-box">
        <h2>{t('Look around first')}</h2>
        <p className="fx-small">
          {t('Open an example school and see what a teacher, the office and a parent each get. No account needed.')}
        </p>
        <button className="btn" onClick={onExample}>
          {t('Open the example school')}
        </button>
      </section>
    </div>
  );
}

const clean = (x: string) => x.replace(/[^A-Za-z0-9]/g, '');

function CodeField({
  label,
  hint,
  value,
  n,
  onChange,
}: {
  label: string;
  hint: string;
  value: string;
  n: number;
  onChange: (v: string) => void;
}) {
  return (
    <label className="fx-field">
      {label}
      <input
        className="sc-codein"
        value={value}
        maxLength={n + 2}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        onChange={e => onChange(e.target.value.toUpperCase())}
      />
      <small>{hint}</small>
    </label>
  );
}

const Me = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
  <label className="fx-field">
    {t('Your name, the way families know you')}
    <input value={value} maxLength={80} placeholder="Cikgu Farah" onChange={e => onChange(e.target.value)} />
  </label>
);

export function open(arg: string): void {
  openGrown(
    'school',
    t('School'),
    signedIn()
      ? t('Classes, homework, notices and what helps each child.')
      : t('One place for the office, teachers and parents to look after the same child.'),
    <SchoolPage arg={arg} />,
  );
}
