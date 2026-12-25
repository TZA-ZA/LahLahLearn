/* About: why this exists, how a lesson goes, who makes it, and what is still missing. */
import { useEffect } from 'react';
import { go, signedIn } from '../kit/app';
import { t } from '../kit/i18n';
import { mountPage } from '../kit/mount';
import { Icon } from '../kit/ui';
import { lineOf } from '../kit/voice';
import { NEXT, TEAM } from './content';
import { Begin, Languages, Questions } from './StartPage';
import './start.css';
import './strings';

const STEPS: [pic: string, name: string, text: string][] = [
  ['rooms/calm', 'Warm up', 'One question from an earlier lesson.'],
  ['rooms/look', 'Look', 'Two to four pictures or short films, read aloud.'],
  ['rooms/practice', 'Together', 'The child counts, sorts and builds. Help comes after one wrong try.'],
  ['rooms/lessons', 'Your turn', 'Five questions. One that went wrong comes back at the end.'],
  ['scenes/tidy', 'At home', 'One small thing to do away from the screen.'],
];

function About({ team }: { team: boolean }) {
  useEffect(() => {
    if (team) document.getElementById('team')?.scrollIntoView({ block: 'start' });
  }, [team]);
  return (
    <div className="sa about">
      <div className="wrap">
        {!signedIn() && <Languages />}
        <header className="sa-why">
          <h1>{t('Why we made LahLahLearn')}</h1>
          <p>
            {t(
              'A sudden sound can end a lesson. Some children say what they want with pictures, some with their hands, and some need a short lesson and a long break. We are three students in Malaysia, two of us have taught children, and we are building an app that starts from there.',
            )}
          </p>
          <img
            src="assets/start/friends.webp"
            alt={t('Six friends in a meadow. One builds a tower, one reads, one signs, one wears headphones because it is loud.')}
            width={1920}
            height={600}
            draggable={false}
          />
        </header>
        <section aria-labelledby="saSteps">
          <h2 id="saSteps">{t('How a lesson goes')}</h2>
          <p>{t('Every lesson has the same five parts, so a child always knows what comes next. It takes about ten minutes.')}</p>
          <ol className="sa-steps">
            {STEPS.map(([pic, name, text]) => (
              <li key={name}>
                <img src={`assets/${pic}.webp`} alt="" width={640} height={480} loading="lazy" draggable={false} />
                <b>{t(name)}</b>
                <p>{t(text)}</p>
              </li>
            ))}
          </ol>
          <button className="btn" onClick={() => go('learn-plan')}>
            {t('What each lesson teaches')} <Icon name="arrow" size={18} />
          </button>
        </section>
        <section id="team" aria-labelledby="saTeam">
          <h2 id="saTeam">{t('Our team')}</h2>
          <ul className="sa-team">
            {TEAM.map(p => (
              <li key={p.id}>
                <img src={`assets/team/${p.id}.webp`} alt="" width={300} height={300} loading="lazy" draggable={false} />
                <div>
                  <h3>{p.full}</h3>
                  <small>
                    {lineOf(p.role)}
                    <br />
                    {p.study}
                  </small>
                  <p>{lineOf(p.text)}</p>
                  <nav aria-label={p.full}>
                    <a href={`https://www.instagram.com/${p.ig}/`} target="_blank" rel="noopener noreferrer">
                      Instagram
                    </a>
                    <a href={`https://www.linkedin.com/in/${p.li}/`} target="_blank" rel="noopener noreferrer">
                      LinkedIn
                    </a>
                  </nav>
                </div>
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="saNext">
          <h2 id="saNext">{t('What is still missing')}</h2>
          <ul className="sa-next">
            {NEXT.map(x => (
              <li key={x[0]}>{lineOf(x)}</li>
            ))}
          </ul>
          <p>
            {t('Would you like to help with one of these? Write to')} <a href="mailto:lahlahlearn@gmail.com">lahlahlearn@gmail.com</a>.
          </p>
        </section>
        <Questions />
        {!signedIn() && (
          <section className="sa-end">
            <img src="assets/pip/pip-cheer.webp" alt="" width={220} height={220} loading="lazy" draggable={false} />
            <h2>{t('Try it with your child today')}</h2>
            <Begin />
          </section>
        )}
      </div>
    </div>
  );
}

export function open(arg: string): void {
  mountPage(<About team={arg === 'team'} />);
}
