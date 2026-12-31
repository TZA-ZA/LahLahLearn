/* Screens for the skills at home: the list in the phone, a question before a step, and what was learnt at the end. */
import { rng } from '../engine/maths';
import { type Ask, type Run, type Skill, SKILLS } from '../home/skills';
import type { City } from '../play/api';
import { shuffled } from '../play/jobs';
import { payFor } from '../play/save';
import { h, pic, stars } from './dom';
import { big, listen, row } from './places';
import type { Build } from './sheet';
import { say3, t } from './words';

export const skillList =
  (c: City): Build =>
  s => ({
    title: t('skills'),
    icon: 'home',
    body: [
      h('p', { class: 'small' }, t('skillsNote')),
      ...SKILLS.map(k => {
        const n = c.save.skills[k.id] ?? 0;
        return row(
          k.icon,
          say3(k.name),
          n ? t('learnt') : t('lessonPay', { n: payFor(3, 0) }),
          n ? stars(n, t('star', { n })) : pic('next'),
          () => {
            s.close();
            c.skill(k.id);
          },
          k.id,
        );
      }),
    ],
  });

/** One question before the hands start. A wrong answer explains itself and stays closed, then one tries again. */
export function askStep(c: City, k: Skill, q: Ask, at: { i: number; n: number }, wrong: () => void, right: () => void): Build {
  const order = shuffled(
      rng(Date.now() & 0xffff),
      q.a.map((_, i) => i),
    ),
    tried: number[] = [];
  let done = false;
  setTimeout(() => c.say(say3(q.q) + ' ' + order.map(i => say3(q.a[i]!)).join('. ')), 60);
  return s => ({
    title: say3(k.name),
    icon: k.icon,
    body: [
      at.n > 1 ? h('p', { class: 'count' }, t('question', { a: at.i, b: at.n })) : null,
      h('div', { class: 'ask' }, h('p', { class: 'lead' }, say3(q.q)), listen(c, say3(q.q))),
      h(
        'div',
        { class: 'answers' },
        ...order.map(i =>
          h(
            'button',
            {
              class: done && i === 0 ? 'right' : tried.includes(i) ? 'wrong' : '',
              disabled: done || tried.includes(i),
              'data-k': 'a' + i,
              on: () => {
                if (i === 0) {
                  done = true;
                  c.sound.right();
                } else {
                  if (!tried.length) wrong();
                  tried.push(i);
                  c.sound.wrong();
                }
                c.say(t(i ? 'almost' : 'right') + ' ' + say3(q.why));
                s.again();
              },
            },
            h('span', {}, say3(q.a[i]!)),
            done && i === 0 ? pic('check') : tried.includes(i) ? pic('close') : null,
          ),
        ),
      ),
      done || tried.length
        ? h('p', { class: 'why ' + (done ? 'yes' : 'no'), role: 'status' }, h('b', {}, t(done ? 'right' : 'almost')), ' ', say3(q.why))
        : null,
      done
        ? big(t('doIt'), () => {
            s.close();
            right();
          })
        : null,
    ],
  });
}

/** what went well, and what to remember */
export function learntSheet(c: City, r: Run): Build {
  const star = r.stars,
    was = c.save.skills[r.skill.id] ?? 0,
    n = payFor(star, was),
    asks = r.skill.steps.map((x, i) => ({ x, i })).filter(q => q.x.ask);
  c.save.skills[r.skill.id] = Math.max(was, star);
  c.earn(n);
  c.sound.win();
  c.done('home-' + r.skill.id);
  c.say(`${t('wellDone')} ${t('youGot', { n })}`);
  return s => ({
    title: t('wellDone'),
    icon: r.skill.icon,
    body: [
      h('div', { class: 'big-stars' }, stars(star, t('star', { n: star }))),
      h('p', { class: 'lead' }, say3(r.skill.name)),
      h('p', { class: 'gain' }, pic('coin', 28), h('b', {}, '+' + n)),
      asks.length
        ? h(
            'ul',
            { class: 'learnt' },
            ...asks.map(({ x, i }) => {
              const bad = r.wrong.has(i);
              return h(
                'li',
                { class: bad ? 'no' : 'yes' },
                pic(bad ? 'help' : 'check', 20),
                h('span', {}, h('b', {}, say3(x.ask!.a[0])), h('small', {}, say3(x.ask!.why))),
              );
            }),
          )
        : null,
      h('p', { class: 'small' }, t('tryReal')),
      big(t('ok'), () => s.close()),
    ],
  });
}
