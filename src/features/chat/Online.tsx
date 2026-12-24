/* Therapists who offer help through the app. A family only ever sees people our team has checked. */
import { useState } from 'react';
import { cloudContext } from '../../app/cloud/client.js';
import { firstName, go, toast } from '../kit/app';
import { friendly } from '../kit/cloud';
import { locale, t } from '../kit/i18n';
import { useLoad } from '../kit/load';
import { Dialog, Empty, Icon, Toggle } from '../kit/ui';
import * as api from './api';
import type { Service, Speaks, Therapist } from './api';

export const SERVICES: { id: Service; name: string }[] = [
  { id: 'assess', name: 'Check-ups and assessment' },
  { id: 'speech', name: 'Speech and language' },
  { id: 'ot', name: 'Everyday skills (occupational therapy)' },
  { id: 'physio', name: 'Movement (physiotherapy)' },
  { id: 'early', name: 'Early learning programme' },
  { id: 'psych', name: 'Feelings and behaviour (psychology)' },
  { id: 'learn', name: 'Reading and learning help' },
];
const SPEAKS: { id: Speaks; label: string }[] = [
  { id: 'en', label: 'English' },
  { id: 'ms', label: 'Malay' },
  { id: 'zh', label: 'Chinese' },
  { id: 'ta', label: 'Tamil' },
  { id: 'my', label: 'Burmese' },
  { id: 'sign', label: 'Sign language' },
];
export const serviceName = (id: Service): string => t(SERVICES.find(s => s.id === id)!.name);

export function Directory({ team, onBack, onChanged }: { team: api.Helper[]; onBack: () => void; onChanged: () => void }) {
  const list = useLoad(async () => ({ people: await api.therapists(), asks: await api.asks() }), 'therapists');
  const [service, setService] = useState<Service | ''>('');
  const [speaks, setSpeaks] = useState<Speaks | ''>('');
  const [who, setWho] = useState<Therapist | null>(null);
  const all = list.data?.people ?? [];
  const shown = all.filter(p => (!service || p.services.includes(service)) && (!speaks || p.languages.includes(speaks)));
  return (
    <>
      <button className="btn sm ghost fx-back" onClick={onBack}>
        <Icon name="arrow" size={15} /> {t('Messages')}
      </button>
      <section className="gu-box">
        <div className="gu-top">
          <h2>{t('Therapists online')}</h2>
          <div className="fx-row">
            <label>
              <span className="fx-sr">{t('Kind of help')}</span>
              <select className="fx-input" value={service} onChange={e => setService(e.target.value as Service | '')}>
                <option value="">{t('Any kind of help')}</option>
                {SERVICES.map(s => (
                  <option key={s.id} value={s.id}>
                    {t(s.name)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="fx-sr">{t('Language')}</span>
              <select className="fx-input" value={speaks} onChange={e => setSpeaks(e.target.value as Speaks | '')}>
                <option value="">{t('Any language')}</option>
                {SPEAKS.map(s => (
                  <option key={s.id} value={s.id}>
                    {t(s.label)}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
        {list.err && <p className="fx-err">{list.err}</p>}
        {list.data && !all.length && (
          <Empty
            title={t('No therapist has joined yet')}
            action={
              <button className="btn pri" onClick={() => go('places')}>
                <Icon name="pin" size={17} /> {t('Find a place near you')}
              </button>
            }
          >
            {t(
              'We check the registration of everyone before families can see them, and the first ones are still to come. Until then, a hospital or centre near you can help today.',
            )}
          </Empty>
        )}
        {all.length > 0 && !shown.length && (
          <Empty title={t('Nobody fits that choice')}>{t('Try another language or kind of help.')}</Empty>
        )}
        <ul className="ct-people">
          {shown.map(p => {
            const asked = list.data!.asks.find(a => a.helper === p.id);
            const mine = team.some(h => h.user_id === p.id);
            return (
              <li key={p.id}>
                <span className="ct-ini big" aria-hidden="true">
                  {p.name.slice(0, 1).toUpperCase()}
                </span>
                <div>
                  <h3>{p.name}</h3>
                  <p>
                    {p.title}
                    {p.town && ', ' + p.town}
                  </p>
                  {p.about && <p className="ct-about">{p.about}</p>}
                  <p className="fx-small">
                    {p.services.map(serviceName).join(', ')}.{' '}
                    {t('Speaks {languages}.', { languages: p.languages.map(l => t(SPEAKS.find(s => s.id === l)!.label)).join(', ') })}
                  </p>
                  <p className="fx-small">
                    <Icon name="check" size={14} />{' '}
                    {t('Registration checked by our team on {day}: {body}, {no}', {
                      day: new Date(p.checked_at).toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' }),
                      body: p.reg_body,
                      no: p.reg_no,
                    })}
                  </p>
                </div>
                {mine ? (
                  <button className="btn" onClick={onBack}>
                    {t('Write a message')}
                  </button>
                ) : asked && asked.status !== 'no' ? (
                  <span className="ct-asked">{t('Waiting for an answer')}</span>
                ) : (
                  <button className="btn pri" onClick={() => setWho(p)}>
                    {asked ? t('Ask again') : t('Ask to chat')}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </section>
      {who && (
        <AskDialog
          who={who}
          onClose={() => setWho(null)}
          onDone={async () => {
            setWho(null);
            await list.again();
            onChanged();
          }}
        />
      )}
    </>
  );
}

function AskDialog({ who, onClose, onDone }: { who: Therapist; onClose: () => void; onDone: () => Promise<void> }) {
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <Dialog label={t('Ask {name} to chat', { name: who.name })} onClose={onClose}>
      <h2>{t('Ask {name} to chat', { name: who.name })}</h2>
      <form
        className="fx-stack"
        onSubmit={async e => {
          e.preventDefault();
          setBusy(true);
          try {
            await api.ask(who.id, note.trim());
            toast(t('Sent. You will see the answer here.'));
            await onDone();
          } catch (x) {
            setErr(friendly(x));
            setBusy(false);
          }
        }}
      >
        <label className="fx-field">
          {t('What is it about?')}
          <textarea
            rows={4}
            maxLength={600}
            value={note}
            placeholder={t('My son is four and says about ten words.')}
            onChange={e => setNote(e.target.value)}
            data-autofocus
          />
        </label>
        <p className="fx-small">
          {t(
            'If {name} says yes, they join your Care Circle: they can read {child}’s progress and your shared notes, and you can write to each other. Talk about fees before you start. You can remove them at any time.',
            {
              name: who.name,
              child: firstName() || t('your child'),
            },
          )}
        </p>
        {err && (
          <p className="fx-err" role="alert">
            {err}
          </p>
        )}
        <button className="btn pri" disabled={busy || note.trim().length < 5}>
          {t('Send')}
        </button>
      </form>
    </Dialog>
  );
}

/* ---------- for therapists ---------- */

export function Requests({ onYes }: { onYes: (thread: string) => Promise<void> }) {
  const list = useLoad(api.requests, 'requests');
  const [busy, setBusy] = useState('');
  if (!list.data?.length) return null;
  const say = async (id: string, yes: boolean) => {
    setBusy(id);
    try {
      const thread = await api.answer(id, yes);
      await list.again();
      if (thread) await onYes(thread);
    } catch (e) {
      toast(friendly(e));
    }
    setBusy('');
  };
  return (
    <section className="gu-box" aria-label={t('Families who ask for you')}>
      <h2>{t('Families who ask for you')}</h2>
      <ul className="sc-notices">
        {list.data.map(r => (
          <li key={r.id}>
            <h3>{r.family}</h3>
            {r.note && <p>{r.note}</p>}
            <div className="fx-row">
              <button className="btn pri sm" disabled={!!busy} onClick={() => void say(r.id, true)}>
                {t('Yes, start the chat')}
              </button>
              <button className="btn sm ghost" disabled={!!busy} onClick={() => void say(r.id, false)}>
                {t('No, thank you')}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

const BLANK: Omit<api.Listing, 'status'> = {
  name: '',
  title: '',
  services: [],
  languages: ['en'],
  country: 'MY',
  town: '',
  about: '',
  reg_body: '',
  reg_no: '',
  taking: true,
};

export function Listing({ onBack }: { onBack: () => void }) {
  const mine = useLoad(async () => ({ listing: await api.listing() }), 'listing');
  if (mine.err) return <p className="fx-err">{mine.err}</p>;
  if (!mine.data) return null;
  if (!mine.data.listing) return <Form key="new" first={BLANK} status={null} onBack={onBack} />;
  const { status, ...rest } = mine.data.listing;
  return <Form key="old" first={rest} status={status} onBack={onBack} />;
}

function Form({ first, status, onBack }: { first: Omit<api.Listing, 'status'>; status: api.Listing['status'] | null; onBack: () => void }) {
  const [f, setF] = useState(first);
  const [now, setNow] = useState(status);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const flip = <K extends 'services' | 'languages'>(k: K, id: (typeof f)[K][number]) => {
    const list = f[k] as string[];
    setF({ ...f, [k]: list.includes(id) ? list.filter(x => x !== id) : [...list, id] });
  };
  const ok =
    f.name.trim().length > 1 &&
    f.title.trim().length > 1 &&
    f.services.length &&
    f.languages.length &&
    f.reg_body.trim().length > 1 &&
    f.reg_no.trim().length > 1;
  return (
    <>
      <button className="btn sm ghost fx-back" onClick={onBack}>
        <Icon name="arrow" size={15} /> {t('Messages')}
      </button>
      {now && (
        <div className="gu-example" role="status">
          <p>
            <b>
              {now === 'checked'
                ? t('Families can find you.')
                : now === 'waiting'
                  ? t('Our team is checking your registration.')
                  : t('We could not confirm your registration.')}
            </b>{' '}
            {now === 'waiting'
              ? t('We may write to you by email. Families see you after that.')
              : now === 'refused'
                ? t('Please check the number and send it again.')
                : ''}
          </p>
        </div>
      )}
      <form
        className="gu-box"
        onSubmit={async e => {
          e.preventDefault();
          setErr('');
          setBusy(true);
          try {
            setNow(
              await api.saveListing({
                ...f,
                name: f.name.trim(),
                title: f.title.trim(),
                reg_body: f.reg_body.trim(),
                reg_no: f.reg_no.trim(),
              }),
            );
            await cloudContext();
            toast(t('Saved'));
          } catch (x) {
            setErr(friendly(x));
          }
          setBusy(false);
        }}
      >
        <h2>{t('Offer help to families here')}</h2>
        <p className="fx-small">
          {t(
            'For registered therapists, psychologists and special needs teachers. A family asks you first and you decide. You agree on fees with them yourself.',
          )}
        </p>
        <div className="sc-pair">
          <label className="fx-field">
            {t('Your name')}
            <input value={f.name} maxLength={80} onChange={e => setF({ ...f, name: e.target.value })} />
          </label>
          <label className="fx-field">
            {t('Your profession')}
            <input
              value={f.title}
              maxLength={80}
              placeholder={t('Speech and language therapist')}
              onChange={e => setF({ ...f, title: e.target.value })}
            />
          </label>
        </div>
        <Choice
          label={t('How you help')}
          list={SERVICES.map(s => ({ id: s.id, text: t(s.name) }))}
          on={f.services}
          flip={id => flip('services', id as Service)}
        />
        <Choice
          label={t('Languages you work in')}
          list={SPEAKS.map(s => ({ id: s.id, text: t(s.label) }))}
          on={f.languages}
          flip={id => flip('languages', id as Speaks)}
        />
        <label className="fx-field">
          {t('Town')}
          <input value={f.town} maxLength={60} onChange={e => setF({ ...f, town: e.target.value })} />
        </label>
        <label className="fx-field">
          {t('About you')}
          <textarea rows={4} maxLength={600} value={f.about} onChange={e => setF({ ...f, about: e.target.value })} />
          <small>{t('Who you work with and what a first chat with you is like.')}</small>
        </label>
        <div className="sc-pair">
          <label className="fx-field">
            {t('Registered with')}
            <input
              value={f.reg_body}
              maxLength={120}
              placeholder="Allied Health Professions Council, Malaysia"
              onChange={e => setF({ ...f, reg_body: e.target.value })}
            />
          </label>
          <label className="fx-field">
            {t('Registration number')}
            <input value={f.reg_no} maxLength={40} onChange={e => setF({ ...f, reg_no: e.target.value })} />
            <small>{t('Families can see it, so they can check it too.')}</small>
          </label>
        </div>
        <Toggle on={f.taking} onChange={taking => setF({ ...f, taking })} hint={t('Switch it off when you are full. Your chats go on.')}>
          {t('I can take new families')}
        </Toggle>
        {err && (
          <p className="fx-err" role="alert">
            {err}
          </p>
        )}
        <button className="btn pri" disabled={!ok || busy}>
          {now ? t('Save') : t('Send to be checked')}
        </button>
      </form>
    </>
  );
}

function Choice({
  label,
  list,
  on,
  flip,
}: {
  label: string;
  list: { id: string; text: string }[];
  on: string[];
  flip: (id: string) => void;
}) {
  return (
    <fieldset className="sc-pick ct-pick">
      <legend>{label}</legend>
      {list.map(x => (
        <button key={x.id} type="button" aria-pressed={on.includes(x.id)} onClick={() => flip(x.id)}>
          {x.text}
        </button>
      ))}
    </fieldset>
  );
}
