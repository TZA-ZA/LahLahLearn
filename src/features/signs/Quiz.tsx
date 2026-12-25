/* What does this sign say? Five films in the sign language the family chose. */
import { useRef, useState } from 'react';
import { go, recordAnswer } from '../kit/app';
import { t } from '../kit/i18n';
import { Full, Icon } from '../kit/ui';
import { finishPractice } from '../lesson/classes';
import '../lesson/lesson.css';
import { End, Rest, short } from '../lesson/parts';
import { TaskView } from '../lesson/tasks';
import type { T3, Task } from '../lesson/types';
import { clipOf, friendOf, type Group, groupOf, learned, pictureOf, sign, signIds, type SignLang } from './library';
import './signs.css';
import './strings';

const ASK: Record<Group, T3> = {
  words: ['What does this sign say?', 'Apakah maksud isyarat ini?', '这个手势是什么意思？'],
  feel: ['Which feeling is this?', 'Ini perasaan yang mana?', '这是哪一种心情？'],
  letters: ['Which letter is this?', 'Ini huruf yang mana?', '这是哪个字母？'],
  numbers: ['Which number is this?', 'Ini nombor yang mana?', '这是哪个数字？'],
};
const AGAIN: T3 = ['Look at the hands again.', 'Tengok tangan itu sekali lagi.', '再看一次手。'];
/** the first words a child learns, when there is nothing learned yet */
const FIRST = ['hello', 'yes', 'no', 'thanks', 'help', 'eat', 'drink', 'stop', 'happy', 'sad', 'N-1', 'N-2', 'N-3', 'N-5'];

/** Mostly signs the child has learned. The wrong answers come from the same group. */
export function questions(lang: SignLang, total: number, random: () => number = Math.random): Task[] {
  const mix = <T,>(a: T[]): T[] =>
    a
      .map(x => ({ x, r: random() }))
      .sort((p, q) => p.r - q.r)
      .map(p => p.x);
  const known = Object.keys(learned(lang)).filter(id => signIds(groupOf(id)).includes(id));
  const pool = [...mix(known), ...mix(FIRST.filter(id => !known.includes(id)))].slice(0, total);
  const name = (id: string): string =>
    groupOf(id) === 'words' || groupOf(id) === 'feel' ? t(sign(lang, id).meaning) : sign(lang, id).word;
  return pool.map(id => {
    const word = name(id);
    const others = mix(signIds(groupOf(id)).filter(o => o !== id && name(o) !== word)).slice(0, 2);
    const same = (x: string): T3 => [x, x, x];
    return {
      k: 'pick',
      q: ASK[groupOf(id)],
      hint: AGAIN,
      show: { clip: { src: clipOf(lang, id), poster: pictureOf(lang, id), label: sign(lang, id).steps.join('. ') } },
      opts: [word, ...others.map(name)].map(x => ({ text: /^\d+$/.test(x) ? x : same(x) })),
    };
  });
}

export function Quiz({ lang }: { lang: SignLang }) {
  const total = short() ? 3 : 5;
  const [tasks, setTasks] = useState(() => questions(lang, total)),
    [at, setAt] = useState(0),
    [end, setEnd] = useState(false);
  const right = useRef(0);
  if (end)
    return (
      <Full className="le sq" label={t('Well done!')}>
        <End
          pic={friendOf(lang)}
          title={t('Well done!')}
          buttons={
            <>
              <button
                className="btn pri lg"
                onClick={() => {
                  right.current = 0;
                  setTasks(questions(lang, total));
                  setAt(0);
                  setEnd(false);
                }}
              >
                <Icon name="refresh" size={20} /> {t('Again')}
              </button>
              <button className="btn lg" onClick={() => go('signs')}>
                {t('All signs')}
              </button>
            </>
          }
        />
      </Full>
    );
  return (
    <Full className="le sq" label={t('Quiz')}>
      <header className="le-top">
        <button className="fx-round" onClick={() => go('signs')} aria-label={t('Back')}>
          <Icon name="arrow" size={22} className="flip" />
        </button>
        <p className="le-bar" role="img" aria-label={t('{n} of {m}', { n: at + 1, m: tasks.length })}>
          {tasks.map((_, i) => (
            <i key={i} className={i < at ? 'was' : i === at ? 'on' : ''} />
          ))}
        </p>
        <Rest />
      </header>
      <TaskView
        key={tasks.length + '-' + at}
        task={tasks[at]!}
        help="some"
        onDone={ok => {
          recordAnswer('talk', ok, true);
          if (ok) right.current++;
          if (at + 1 < tasks.length) return setAt(at + 1);
          finishPractice(right.current);
          setEnd(true);
        }}
      />
    </Full>
  );
}
