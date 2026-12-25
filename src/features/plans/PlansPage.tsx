/* What it costs: nothing for now, and what we expect later. One table for everybody, no advertising tricks. */
import { type FormEvent, useState } from 'react';
import { launchSignup, planSwitch } from '../../app/billing/launch.js';
import * as price from '../../app/billing/prices.js';
import { CFG } from '../../app/cloud/client.js';
import { AI_MODELS, AI_PACK_P, AI_PACKS } from '../../app/pip/credits.js';
import { child, go, lsSetPlain, signedIn } from '../kit/app';
import { friendly } from '../kit/cloud';
import { t } from '../kit/i18n';
import { mountPage } from '../kit/mount';
import { Head, Icon, Tabs } from '../kit/ui';
import './plans.css';
import './strings';

type Id = 'free' | 'learn' | 'family' | 'school';
type Has = 'yes' | 'no' | 'add';
const PLANS: { id: Id; name: string; line: string }[] = [
  { id: 'free', name: 'Free', line: 'For trying it at home.' },
  { id: 'learn', name: 'Essentials', line: 'All lessons, stories and games, plus the parts you add.' },
  { id: 'family', name: 'Family', line: 'Everything, for up to three children.' },
  { id: 'school', name: 'School or clinic', line: 'For {n} children or more.' },
];
const FOR_ALL = ['Lessons for every day', 'The talking board and hand signs', 'The calm corner', 'Learning without internet'];
/** what a plan has beyond that, in the order of PLANS */
const PARTS: [name: string, has: [Has, Has, Has, Has]][] = [
  ['Stories, games, drawing and Pip', ['no', 'yes', 'yes', 'yes']],
  ['3D World and 3D Journey', ['no', 'add', 'yes', 'yes']],
  ['Care Circle for parents, teachers and therapists', ['no', 'add', 'yes', 'yes']],
  ['A report by email every week', ['no', 'add', 'yes', 'yes']],
  ['Appointments with a therapist', ['no', 'add', 'yes', 'yes']],
  ['Pip’s AI helper, 1,000 credits a month', ['no', 'add', 'yes', 'no']],
  ['Pip’s AI helper, 300 credits for each child', ['no', 'no', 'no', 'yes']],
  ['Classes, attendance, homework and notices', ['no', 'no', 'no', 'yes']],
  ['We help you to set it up', ['no', 'no', 'no', 'yes']],
];
const EXTRAS: Record<string, string> = {
  world: '3D World and 3D Journey',
  care: 'Care Circle for parents, teachers and therapists',
  reports: 'A report by email every week',
  checkups: 'Appointments with a therapist',
  ai: 'Pip’s AI helper, 1,000 credits a month',
};
type Extra = [id: string, name: string, icon: string, text: string, price: number];
const money = (n: number): string => (price.rmTxt(n) as string).replace(/\s+/, ' ');

function Tick({ has }: { has: Has }) {
  const text = has === 'yes' ? 'Included' : has === 'add' ? 'Can be added' : 'Not included';
  return (
    <span className={'pn-has ' + has}>
      {has !== 'no' && <Icon name={has === 'yes' ? 'check' : 'plus'} size={20} />}
      <span className="fx-sr">{t(text)}</span>
    </span>
  );
}

function Tell() {
  const [note, setNote] = useState(''),
    [done, setDone] = useState(false);
  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    try {
      await launchSignup(new FormData(e.currentTarget).get('mail'), 'plans');
      setDone(true);
    } catch (x) {
      setNote(friendly(x));
    }
  };
  return (
    <section className="pn-tell">
      <h2>{t('Shall we tell you when we start?')}</h2>
      <p>{t('One email on the day LahLahLearn is finished, and nothing else.')}</p>
      {done ? (
        <p role="status">
          <Icon name="check" size={20} /> {t('You are on the list.')}
        </p>
      ) : (
        <form onSubmit={e => void send(e)} noValidate>
          <label className="fx-sr" htmlFor="pnMail">
            {t('Your email address')}
          </label>
          <input id="pnMail" name="mail" type="email" className="in" autoComplete="email" placeholder={t('Your email address')} required />
          <button className="btn">{t('Tell me')}</button>
          {note && <small role="alert">{note}</small>}
        </form>
      )}
    </section>
  );
}

function Plans({ at }: { at: string }) {
  const mine = (signedIn() ? ((child() as { plan?: Id } | null)?.plan ?? 'free') : null) as Id | null;
  const [, again] = useState(0),
    [open, setOpen] = useState<Id>(mine ?? 'family'),
    [year, setYear] = useState(false),
    [kids, setKids] = useState(1),
    [team, setTeam] = useState(price.SCH_MIN),
    [ai, setAi] = useState(true),
    [on, setOn] = useState<Record<string, boolean>>(() => ({ ...(price.essOn() as Record<string, boolean>) })),
    [busy, setBusy] = useState(false);
  const cur = price.CUR as keyof typeof price.CUR_P,
    each = ai ? (price.CUR_P[cur][1] as number) : price.CUR_SN[cur],
    cost: Record<Id, number> = {
      free: 0,
      learn: price.essAmt(kids, on) as number,
      family: (price.FAM as Record<number, number>)[kids]!,
      school: each * team,
    };
  const month = (n: number) => (year ? (n * 10) / 12 : n);
  const text = (id: Id): string => {
    const n = cost[id];
    if (!n) return money(0);
    return year ? t('{p} a month, paid as {y} a year', { p: money(month(n)), y: money(n * 10) }) : t('{p} a month', { p: money(n) });
  };
  const changed = mine === 'learn' && Object.keys(EXTRAS).some(k => !!on[k] !== !!(price.essOn() as Record<string, boolean>)[k]);
  const choose = async (id: Id) => {
    if (id === 'school') {
      const words = `Hello LahLahLearn,\n\nWe would like the plan for schools and clinics ${ai ? 'with' : 'without'} Pip's AI helper for ${team} children (${money(each * team)} a month).\n\nName of the school or clinic:\nContact person:\nPhone:\n`;
      location.href = `mailto:${(CFG as { contactEmail?: string }).contactEmail ?? 'lahlahlearn@gmail.com'}?subject=${encodeURIComponent('LahLahLearn for schools and clinics')}&body=${encodeURIComponent(words)}`;
      return;
    }
    if (!signedIn()) return go('auth-register');
    setBusy(true);
    await planSwitch(id, { kn: kids, features: Object.keys(EXTRAS).filter(k => on[k]) });
    Object.assign(price.essOn() as object, on);
    setBusy(false);
    again(n => n + 1);
  };

  const options = (id: Id) => (
    <>
      {(id === 'learn' || id === 'family') && (
        <Tabs
          label={t('Children')}
          value={String(kids)}
          onChange={k => setKids(+k)}
          options={[1, 2, 3].map(n => ({ id: String(n), label: t(n === 1 ? '{n} child' : '{n} children', { n }) }))}
        />
      )}
      {id === 'learn' && (
        <fieldset className="pn-add">
          <legend>{t('Add what you need')}</legend>
          {(price.ESS_X as Extra[]).map(([k, , , , p]) => (
            <label key={k}>
              <input type="checkbox" checked={!!on[k]} onChange={e => setOn({ ...on, [k]: e.target.checked })} />
              <span>{t(EXTRAS[k]!)}</span>
              <b>+{money(month(price.essPart(p, kids) as number))}</b>
            </label>
          ))}
          {cost.learn >= cost.family && <p>{t('The Family plan has all of this for {p}.', { p: money(month(cost.family)) })}</p>}
        </fieldset>
      )}
      {id === 'school' && (
        <div className="pn-team">
          <div className="pn-step" role="group" aria-label={t('Children')}>
            <button
              className="fx-round"
              onClick={() => setTeam(n => Math.max(price.SCH_MIN, n - 1))}
              disabled={team <= price.SCH_MIN}
              aria-label={t('One fewer')}
            >
              −
            </button>
            <output aria-live="polite">{t('{n} children', { n: team })}</output>
            <button
              className="fx-round"
              onClick={() => setTeam(n => Math.min(price.SCH_MAX, n + 1))}
              disabled={team >= price.SCH_MAX}
              aria-label={t('One more')}
            >
              +
            </button>
          </div>
          <label>
            <input type="checkbox" checked={ai} onChange={e => setAi(e.target.checked)} /> <span>{t('With Pip’s AI helper')}</span>
          </label>
          <small>{t('{p} for each child', { p: money(month(each)) })}</small>
        </div>
      )}
    </>
  );
  const button = (id: Id) => {
    const have = mine === id && !(id === 'learn' && changed);
    return (
      <button className={'btn lg' + (id === 'family' && !have ? ' pri' : '')} disabled={have || busy} onClick={() => void choose(id)}>
        {have
          ? t('You have this plan')
          : id === 'school'
            ? t('Write to us')
            : !signedIn()
              ? t('Open an account')
              : mine === id
                ? t('Save my choice')
                : t('Switch to this plan')}
      </button>
    );
  };

  return (
    <div className="wrap pn">
      <Head title={t('Free while we are building')}>
        {t(
          'A new family starts with everything switched on, and nobody has to enter a card. The prices below are what we expect to charge later. We write to you at least 30 days before.',
        )}
      </Head>
      <div className="pn-set">
        <Tabs
          label={t('Pay')}
          value={year ? 'y' : 'm'}
          onChange={v => setYear(v === 'y')}
          options={[
            { id: 'm', label: t('each month') },
            { id: 'y', label: t('each year') },
          ]}
        />
        <label>
          {t('Prices in')}{' '}
          <select
            value={cur}
            onChange={e => {
              price.setCur(e.target.value);
              lsSetPlain('ll.cur', e.target.value);
              again(n => n + 1);
            }}
          >
            {Object.keys(price.CUR_P).map(c => (
              <option key={c} value={c}>
                {c}, {(price.CUR_N as Record<string, string>)[c]}
              </option>
            ))}
          </select>
        </label>
        {year && <small>{t('A year costs as much as ten months.')}</small>}
      </div>

      <section className="pn-all" aria-labelledby="pnAll">
        <h2 id="pnAll">{t('What every child gets, on every plan')}</h2>
        <ul>
          {FOR_ALL.map(x => (
            <li key={x}>
              <Icon name="check" size={20} /> {t(x)}
            </li>
          ))}
        </ul>
      </section>

      <div className="pn-pick">
        <Tabs label={t('Plans')} value={open} onChange={setOpen} options={PLANS.map(p => ({ id: p.id, label: t(p.name) }))} />
      </div>
      <div className="pn-cols">
        {PLANS.map((p, i) => (
          <section key={p.id} className={'pn-plan' + (open === p.id ? ' open' : '')} aria-labelledby={'pn-' + p.id}>
            <h2 id={'pn-' + p.id}>{t(p.name)}</h2>
            <p className="pn-price">{text(p.id)}</p>
            <p>{t(p.line, { n: price.SCH_MIN })}</p>
            {options(p.id)}
            <ul className="pn-short">
              {PARTS.filter(x => x[1][i] === 'yes').map(x => (
                <li key={x[0]}>
                  <Icon name="check" size={20} /> {t(x[0])}
                </li>
              ))}
            </ul>
            {button(p.id)}
          </section>
        ))}
      </div>
      <table className="pn-table">
        <caption>{t('What is in each plan')}</caption>
        <thead>
          <tr>
            <td />
            {PLANS.map(p => (
              <th key={p.id} scope="col">
                {t(p.name)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {PARTS.map(([name, has]) => (
            <tr key={name}>
              <th scope="row">{t(name)}</th>
              {has.map((h, i) => (
                <td key={PLANS[i]!.id}>
                  <Tick has={h} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <section className="pn-more" id="pnCredits" ref={e => void (at === 'credits' && e?.scrollIntoView({ block: 'center' }))}>
        <h2>{t('More questions for Pip’s AI helper')}</h2>
        <p>
          {t(
            'Pip answers most questions from his own books, and that never costs anything. A question for the AI helper uses {a} to {b} credits. These packs cannot be bought yet.',
            { a: AI_MODELS[0]!.cost, b: AI_MODELS.at(-1)!.cost },
          )}
        </p>
        <dl>
          {AI_PACKS.map((k, i) => (
            <div key={k.id}>
              <dt>{t('{n} credits', { n: k.n.toLocaleString('en') })}</dt>
              <dd>{money(AI_PACK_P[cur][i]!)}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="pn-ask">
        <h2>{t('Questions')}</h2>
        {(
          [
            ['What happens to our progress if we change the plan?', 'Nothing. Every lesson, star and drawing stays.'],
            [
              'What happens when you start charging?',
              'We write to you at least 30 days before. If you do nothing, you move to the free plan. Nobody is charged without agreeing first.',
            ],
            ['Can I stop at any time?', 'Yes, on this page.'],
          ] as const
        ).map(([q, a]) => (
          <details key={q}>
            <summary>{t(q)}</summary>
            <p>{t(a)}</p>
          </details>
        ))}
      </section>
      <Tell />
    </div>
  );
}

/** A door that is not in the family's plan. A child sees a friendly picture, not a price. */
function Locked({ id }: { id: string }) {
  const x = [...(price.ESS_X as Extra[]), ...(price.PLAN_BASIC as Extra[])].find(y => y[0] === id) ?? (price.ESS_X as Extra[])[0]!;
  return (
    <div className="wrap pn-lock">
      <img src="assets/pip/pip-think.webp" alt="" width={220} height={220} draggable={false} />
      <h1>{t('{name} is not in your plan', { name: t(x[1]) })}</h1>
      <p>{t('A grown-up can add it. Everything is free at the moment.')}</p>
      <div className="fx-row">
        <button className="btn lg" onClick={() => go('dashboard')}>
          <Icon name="home" size={20} /> {t('Home')}
        </button>
        <button className="btn pri lg" onClick={() => go('pricing')}>
          {t('Ask a grown-up')}
        </button>
      </div>
    </div>
  );
}

/** "pricing", "pricing-credits", or "!world" for a door that is locked */
export const open = (arg: string): void => mountPage(arg.startsWith('!') ? <Locked id={arg.slice(1)} /> : <Plans at={arg} />);
