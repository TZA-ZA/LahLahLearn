/* "What helps me": one page about a child, written by the people who know them. The first line and the
   pictures are what a teacher sees next to the name in the register. */
import { type ReactNode, useRef, useState } from 'react';
import { toast } from '../kit/app';
import { friendly } from '../kit/cloud';
import { t } from '../kit/i18n';
import { Pic } from '../kit/Pic';
import { Dialog, Icon } from '../kit/ui';
import { printPart } from '../grownups/print';
import type { Api, Plan } from './types';

export const TAGS: Record<string, { e: string; name: string }> = {
  signs: { e: '✋', name: 'Hand signs' },
  face: { e: '👀', name: 'Let me see your face' },
  cards: { e: '📖', name: 'Picture cards' },
  steps: { e: '🐢', name: 'One step at a time' },
  time: { e: '⏰', name: 'Extra time' },
  warn: { e: '📅', name: 'Tell me before a change' },
  move: { e: '🏃', name: 'Movement breaks' },
  quiet: { e: '🎧', name: 'Headphones or quiet' },
  seat: { e: '🪑', name: 'A seat near the front' },
  toy: { e: '🧸', name: 'Something to hold' },
  music: { e: '🎵', name: 'Music helps' },
  door: { e: '🚪', name: 'A calm place to go' },
};

type Text = 'likes' | 'hard' | 'helps' | 'tells' | 'upset';
const PARTS: { id: Text; name: string; hint: string }[] = [
  { id: 'likes', name: 'What I love', hint: 'Favourite things, people, jobs and games.' },
  { id: 'hard', name: 'What is hard for me', hint: 'Places, sounds, times of the day or kinds of work.' },
  { id: 'helps', name: 'What helps me', hint: 'What you do at home that works.' },
  { id: 'tells', name: 'How I say yes, no and stop', hint: 'Words, signs, pictures, or something people could miss.' },
  { id: 'upset', name: 'When I am upset', hint: 'What it looks like, and what to do and not to do.' },
];

export const isEmpty = (p: Plan | undefined): boolean => !p || (!p.first && !p.tags?.length && !PARTS.some(x => p[x.id]));

export function Tags({ plan, size = 28, names = false }: { plan: Plan | undefined; size?: number; names?: boolean }) {
  const list = (plan?.tags ?? []).filter(x => TAGS[x]);
  if (!list.length) return null;
  return (
    <ul className={'sc-tags' + (names ? ' named' : '')}>
      {list.map(x => (
        <li key={x} title={names ? undefined : t(TAGS[x]!.name)}>
          <Pic e={TAGS[x]!.e} size={size} label={names ? undefined : t(TAGS[x]!.name)} />
          {names && <span>{t(TAGS[x]!.name)}</span>}
        </li>
      ))}
    </ul>
  );
}

/** The finished page, for reading and for paper */
export function PlanSheet({ name, plan, picture }: { name: string; plan: Plan; picture?: ReactNode }) {
  return (
    <article className="sc-sheet">
      <header>
        {picture}
        <div>
          <h2>{t('What helps {name}', { name })}</h2>
          {plan.first && <p className="sc-first">{plan.first}</p>}
        </div>
      </header>
      <Tags plan={plan} size={34} names />
      <dl>
        {PARTS.filter(p => plan[p.id]).map(p => (
          <div key={p.id}>
            <dt>{t(p.name)}</dt>
            <dd>{plan[p.id]}</dd>
          </div>
        ))}
      </dl>
    </article>
  );
}

export function PlanDialog(props: {
  api: Api;
  child: { id: string; name: string };
  plan: Plan | undefined;
  picture?: ReactNode;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { api, child, picture, onClose, onSaved } = props;
  const [plan, setPlan] = useState<Plan>(props.plan ?? {});
  const [edit, setEdit] = useState(isEmpty(props.plan));
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const paper = useRef<HTMLDivElement>(null);
  const label = t('What helps {name}', { name: child.name });
  const save = async () => {
    setBusy(true);
    setErr('');
    try {
      const clean = Object.fromEntries(Object.entries(plan).filter(([, v]) => (Array.isArray(v) ? v.length : v?.trim()))) as Plan;
      await api.savePlan(child.id, clean);
      setPlan(clean);
      setEdit(isEmpty(clean));
      toast(t('Saved'));
      onSaved();
    } catch (e) {
      setErr(friendly(e));
    }
    setBusy(false);
  };
  if (!edit)
    return (
      <Dialog label={label} onClose={onClose} wide>
        <div ref={paper}>
          <PlanSheet name={child.name} plan={plan} picture={picture} />
        </div>
        <div className="fx-row sc-after">
          <button className="btn pri" onClick={() => setEdit(true)}>
            <Icon name="pen" size={17} /> {t('Change')}
          </button>
          <button className="btn" onClick={() => printPart(paper.current)}>
            <Icon name="file" size={17} /> {t('Print')}
          </button>
        </div>
      </Dialog>
    );
  return (
    <Dialog label={label} onClose={onClose} wide>
      <form
        className="fx-stack"
        onSubmit={e => {
          e.preventDefault();
          void save();
        }}
      >
        <div>
          <h2>{label}</h2>
          <p className="fx-small">
            {t(
              'Write it the way {name} would say it. Parents and teachers can both add to this page. A few words in each box are enough.',
              { name: child.name },
            )}
          </p>
        </div>
        <label className="fx-field">
          {t('The first thing to know')}
          <input
            value={plan.first ?? ''}
            maxLength={90}
            placeholder={t('Say what comes next, before it happens.')}
            onChange={e => setPlan({ ...plan, first: e.target.value })}
            data-autofocus
          />
          <small>{t('One line. Teachers see it next to the name every morning.')}</small>
        </label>
        <fieldset className="sc-pick">
          <legend>{t('What helps')}</legend>
          {Object.entries(TAGS).map(([id, x]) => {
            const on = !!plan.tags?.includes(id);
            return (
              <button
                key={id}
                type="button"
                aria-pressed={on}
                onClick={() => setPlan({ ...plan, tags: on ? plan.tags!.filter(y => y !== id) : [...(plan.tags ?? []), id] })}
              >
                <Pic e={x.e} size={34} />
                {t(x.name)}
              </button>
            );
          })}
        </fieldset>
        <div className="sc-parts">
          {PARTS.map(p => (
            <label className="fx-field" key={p.id}>
              {t(p.name)}
              <textarea rows={3} maxLength={500} value={plan[p.id] ?? ''} onChange={e => setPlan({ ...plan, [p.id]: e.target.value })} />
              <small>{t(p.hint)}</small>
            </label>
          ))}
        </div>
        {err && (
          <p className="fx-err" role="alert">
            {err}
          </p>
        )}
        <div className="fx-row">
          <button className="btn pri" disabled={busy || isEmpty(plan)}>
            {t('Save')}
          </button>
          {!isEmpty(props.plan) && (
            <button type="button" className="btn ghost" onClick={() => (setPlan(props.plan!), setEdit(false))}>
              {t('Cancel')}
            </button>
          )}
        </div>
      </form>
    </Dialog>
  );
}
