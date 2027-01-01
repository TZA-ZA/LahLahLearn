/* What happens behind the doors: lessons, shops, the bank and the jobs. */
import { rng } from '../engine/maths';
import { BOATS, CARS } from '../move/shapes';
import { PAINTS } from '../move/traffic';
import type { City } from '../play/api';
import { basket, type Bin, type Change, COINS, customers, type Good, PAY, RUBBISH, shopping, shuffled } from '../play/jobs';
import { type Lesson, LESSONS, lesson } from '../play/lessons';
import { interest, may, payFor } from '../play/save';
import { clear, h, pic, stars } from './dom';
import { PLACE_ICON } from './icons';
import type { Build, Sheet } from './sheet';
import { isWord, say3, t, type Word } from './words';

const word = (x: string): string => (isWord(x) ? t(x) : x);
const css = (c: readonly [number, number, number]): string =>
  `rgb(${c.map(x => Math.round(255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055))).join()})`;
const big = (text: string, on: () => void, o: { icon?: string; off?: boolean; k?: string; soft?: boolean } = {}): HTMLButtonElement =>
  h(
    'button',
    { class: o.soft ? 'soft' : 'main', disabled: o.off, on, 'data-k': o.k ?? text },
    o.icon ? pic(o.icon) : null,
    h('span', {}, text),
  );
const row = (icon: string, name: string, note: string, right: Node | string | null, on: () => void, k = name): HTMLButtonElement =>
  h(
    'button',
    { class: 'row', on, 'data-k': k },
    pic(icon, 26),
    h('span', {}, h('b', {}, name), note ? h('small', {}, note) : null),
    right ? h('span', { class: 'end' }, right) : null,
  );
export const listen = (c: City, text: string): HTMLButtonElement =>
  h('button', { class: 'round listen', 'aria-label': t('listen'), on: () => c.hear(text) }, pic('ear', 22));
const swatch = (n: string, col: string, on: boolean, pickIt: () => void, k: string): HTMLButtonElement =>
  h('button', { class: 'dot', style: `--c:${col}`, 'aria-label': n, 'aria-pressed': on ? 'true' : 'false', on: pickIt, 'data-k': k });

/** what a child gets at the end of something */
export function reward(c: City, title: string, text: string, n: number, star: number | null, icon = 'check'): Build {
  let first = true;
  return s => {
    if (first) {
      first = false;
      if (n) c.earn(n);
      c.sound.win();
      c.say(`${title} ${text}`);
    }
    return {
      title,
      icon,
      body: [
        star === null ? null : h('div', { class: 'big-stars' }, stars(star, t('star', { n: star }))),
        h('p', { class: 'lead' }, text),
        n ? h('p', { class: 'gain' }, pic('coin', 28), h('b', {}, '+' + n)) : null,
        big(t('ok'), () => s.close()),
      ],
    };
  };
}

// ------------------------------------------------------------------------------------------------ lessons
function teach(c: City, l: Lesson): Build {
  let page = 0;
  const show: Build = s => {
    const text = say3(l.cards[page]!);
    return {
      title: say3(l.name),
      icon: l.icon,
      body: [
        h('p', { class: 'count' }, t('card', { a: page + 1, b: 3 })),
        h('div', { class: 'card' }, h('span', { class: 'pic' }, pic(l.icon, 72)), h('p', {}, text), listen(c, text)),
        h(
          'div',
          { class: 'two' },
          page ? big(t('back'), () => (page--, s.again()), { soft: true, k: 'b' }) : null,
          big(t('next'), () => (page < 2 ? (page++, s.again(), c.say(say3(l.cards[page]!))) : s.swap(ask(c, l))), { k: 'n' }),
        ),
      ],
    };
  };
  c.say(say3(l.cards[0]));
  return show;
}
function ask(c: City, l: Lesson): Build {
  const r = rng(Date.now() & 0xffff);
  let i = 0,
    good = 0,
    tried: number[] = [],
    done = false,
    order = shuffled(r, [0, 1, 2]);
  const speak = () => {
      const q = l.ask[i]!;
      c.say(say3(q.ask) + '. ' + order.map(k => say3(k === 0 ? q.right : q.wrong[k - 1]!)).join('. '));
    },
    show: Build = s => {
      const q = l.ask[i]!,
        text = (k: number) => say3(k === 0 ? q.right : q.wrong[k - 1]!);
      return {
        title: say3(l.name),
        icon: l.icon,
        body: [
          h('p', { class: 'count' }, t('question', { a: i + 1, b: 4 })),
          h('div', { class: 'ask' }, h('p', { class: 'lead' }, say3(q.ask)), listen(c, say3(q.ask))),
          h(
            'div',
            { class: 'answers' },
            ...order.map(k =>
              h(
                'button',
                {
                  class: done && k === 0 ? 'right' : tried.includes(k) ? 'wrong' : '',
                  disabled: done || tried.includes(k),
                  'data-k': 'a' + k,
                  on: () => {
                    if (k === 0) {
                      done = true;
                      if (!tried.length) good++;
                      c.sound.right();
                      c.say(t('right') + ' ' + say3(q.why));
                    } else {
                      tried.push(k);
                      c.sound.wrong();
                      c.say(t('almost') + ' ' + say3(q.why));
                    }
                    s.again();
                  },
                },
                h('span', {}, text(k)),
                done && k === 0 ? pic('check') : tried.includes(k) ? pic('close') : null,
              ),
            ),
          ),
          // why it was wrong, and a hint for the next try
          done || tried.length
            ? h(
                'p',
                { class: 'why ' + (done ? 'yes' : 'no'), role: 'status' },
                h('b', {}, done ? t('right') : t('almost')),
                ' ',
                say3(q.why),
              )
            : null,
          done
            ? big(t('next'), () => {
                if (i < 3) {
                  i++;
                  tried = [];
                  done = false;
                  order = shuffled(r, [0, 1, 2]);
                  s.again();
                  speak();
                  return;
                }
                const star = good === 4 ? 3 : good > 1 ? 2 : 1,
                  was = c.save.lessons[l.id] ?? 0,
                  n = payFor(star, was),
                  lic = !was && ({ drive: 'lDrive', sail: 'lSail', fly: 'lFly' } as Record<string, Word>)[l.id];
                c.save.lessons[l.id] = Math.max(was, star);
                c.keep();
                c.done(l.id);
                s.swap(reward(c, t('wellDone'), lic ? t('licence', { x: t(lic) }) : t('youGot', { n }), n, star, l.icon));
              })
            : null,
        ],
      };
    };
  setTimeout(speak, 50);
  return show;
}
function lessonRow(c: City, s: Sheet, l: Lesson): HTMLElement {
  const n = c.save.lessons[l.id] ?? 0;
  return row(
    l.icon,
    say3(l.name),
    n ? t('learnt') : t('lessonPay', { n: payFor(3, 0) }),
    n ? stars(n, t('star', { n })) : pic('next'),
    () => s.go(teach(c, l)),
  );
}

// ------------------------------------------------------------------------------------------------ shops
const seatsOf: Record<string, number> = { hatch: 4, sedan: 5, suv: 5, sport: 2, van: 2, dinghy: 3, sail: 5, speed: 5 };
export function garage(c: City, what: 'car' | 'boat'): Build {
  const list = what === 'car' ? Object.entries(CARS).filter(([, x]) => x.price > 0) : Object.entries(BOATS);
  let k = list.findIndex(([id]) => !(what === 'car' ? c.save.cars.some(q => q.kind === id) : c.save.boats.includes(id))),
    paint = 4;
  if (k < 0) k = 0;
  const look = () => c.show(what === 'car' ? { what, kind: list[k]![0], paint } : { what, kind: list[k]![0] });
  look();
  return s => {
    const [id, p] = list[k]!,
      own = what === 'car' ? c.save.cars.some(q => q.kind === id) : c.save.boats.includes(id),
      left = p.price - c.save.coins,
      step = (d: number) => {
        k = (k + d + list.length) % list.length;
        look();
        s.again();
      };
    return {
      title: t(what === 'car' ? 'buyCar' : 'buyBoat'),
      icon: what,
      body: [
        h(
          'div',
          { class: 'choose' },
          h('button', { class: 'round', 'aria-label': t('back'), 'data-k': 'p', on: () => step(-1) }, pic('back')),
          h('p', { class: 'lead', role: 'status' }, word(id)),
          h('button', { class: 'round', 'aria-label': t('next'), 'data-k': 'n', on: () => step(1) }, pic('next')),
        ),
        h('p', { class: 'facts' }, h('span', {}, t('topSpeed', { n: p.top })), h('span', {}, t('seats', { n: seatsOf[id] ?? 4 }))),
        what === 'car'
          ? h(
              'div',
              { class: 'dots', role: 'group', 'aria-label': t('colour') },
              ...PAINTS.map((q, i) =>
                swatch(`${t('colour')} ${i + 1}`, css(q), i === paint, () => ((paint = i), look(), s.again()), 'c' + i),
              ),
            )
          : null,
        h('p', { class: 'price' }, pic('coin', 26), h('b', {}, p.price.toLocaleString('en'))),
        own
          ? h('p', { class: 'tag' }, pic('check'), t('yours'))
          : left > 0
            ? h('p', { class: 'why' }, t('missing', { n: left }))
            : big(t('buy', { n: p.price }), () => {
                if (!c.pay(p.price)) return;
                if (what === 'car') c.save.cars.unshift({ kind: id, paint });
                else c.save.boats.push(id);
                c.keep();
                c.bought(what, id);
                s.swap(reward(c, t('bought'), word(id), 0, null, what));
              }),
        own ? null : h('p', { class: 'small' }, t('think')),
      ],
    };
  };
}
export function homeSheet(c: City, id: string): Build {
  c.show({ what: 'home', id });
  return s => {
    const p = c.town.homes.find(q => q.id === id)!,
      own = !p.price || c.save.homes.includes(id),
      live = (c.save.home || 'family') === id,
      left = p.price - c.save.coins;
    return {
      title: word(id),
      icon: 'home',
      body: own
        ? [
            h('p', { class: 'tag' }, pic('check'), live ? t('liveHere') : t('yours')),
            live ? null : big(t('moveIn'), () => ((c.save.home = id), c.keep(), s.again()), { icon: 'home' }),
            big(
              t('sleep'),
              () => {
                c.sleep();
                s.close();
              },
              { icon: 'moon', soft: !live },
            ),
            big(t('clothes'), () => c.open('clothes'), { icon: 'shirt', soft: true }),
          ]
        : [
            h('p', { class: 'price' }, pic('coin', 26), h('b', {}, p.price.toLocaleString('en'))),
            left > 0
              ? h('p', { class: 'why' }, t('missing', { n: left }))
              : big(t('buy', { n: p.price }), () => {
                  if (!c.pay(p.price)) return;
                  c.save.homes.push(id);
                  c.save.home = id;
                  c.keep();
                  c.bought('home', id);
                  s.swap(reward(c, t('bought'), word(id), 0, null, 'home'));
                }),
            big(t('showWay'), () => (c.way('home:' + id), s.close()), { icon: 'way', soft: true }),
          ],
    };
  };
}
function bank(c: City): Build {
  const more = interest(c.save, new Date().toLocaleDateString('sv'));
  c.keep();
  return s => {
    const S = c.save,
      move = (n: number) => {
        S.coins -= n;
        S.bank += n;
        if (!S.bankDay) S.bankDay = new Date().toLocaleDateString('sv');
        c.sound.coin();
        c.keep();
        s.again();
      },
      pots = (name: Word, n: number, cls: string) =>
        h('div', { class: 'pot ' + cls }, h('small', {}, t(name)), h('b', {}, n.toLocaleString('en')));
    return {
      title: t('bank'),
      icon: 'bank',
      body: [
        h('div', { class: 'ask' }, h('p', {}, t('sBank')), listen(c, t('sBank'))),
        more ? h('p', { class: 'why yes' }, t('grew', { n: more })) : null,
        h('div', { class: 'two' }, pots('pocket', S.coins, ''), pots('inBank', S.bank, 'in')),
        h(
          'div',
          { class: 'two' },
          big(t('putIn', { n: 20 }), () => move(20), { off: S.coins < 20, k: 'i' }),
          big(t('takeOut', { n: 20 }), () => move(-20), { off: S.bank < 20, k: 'o', soft: true }),
        ),
        h(
          'div',
          { class: 'two' },
          big(t('putAll'), () => move(S.coins), { off: !S.coins, k: 'ia', soft: true }),
          big(t('takeAll'), () => move(-S.bank), { off: !S.bank, k: 'oa', soft: true }),
        ),
      ],
    };
  };
}

// ------------------------------------------------------------------------------------------------ jobs
function bakery(c: City): Build {
  const list: Change[] = customers(rng(Date.now() & 0xfffff));
  let i = 0,
    gave: number[] = [],
    first = true,
    pay = 0,
    note = '',
    ok = false;
  const speak = () => {
    const q = list[i]!;
    c.say(t('changeAsk', { x: t(q.what), a: q.price, b: q.pays }));
  };
  setTimeout(speak, 50);
  return s => {
    const q = list[i]!,
      due = q.pays - q.price,
      sum = gave.reduce((a, b) => a + b, 0),
      put = { x: t(q.what), a: q.price, b: q.pays, n: due };
    return {
      title: t('bakery'),
      icon: 'bread',
      body: [
        h('p', { class: 'count' }, `${i + 1} / ${list.length}`),
        h('div', { class: 'ask' }, h('p', { class: 'lead' }, t('changeAsk', put)), listen(c, t('changeAsk', put))),
        h(
          'p',
          { class: 'tray', role: 'status' },
          t('changeGive', { n: sum }),
          h('span', {}, ...gave.map(n => h('i', { class: 'coin c' + n }, String(n)))),
        ),
        h(
          'div',
          { class: 'coins-row' },
          ...COINS.filter(n => n < 20).map(n =>
            h(
              'button',
              {
                class: 'coin c' + n,
                disabled: ok || gave.length > 11,
                'aria-label': t('coins', { n }),
                'data-k': 'c' + n,
                on: () => (gave.push(n), (note = ''), s.again()),
              },
              String(n),
            ),
          ),
        ),
        note ? h('p', { class: 'why ' + (ok ? 'yes' : 'no'), role: 'status' }, note) : null,
        ok
          ? big(
              t('next'),
              () => {
                if (++i < list.length) {
                  gave = [];
                  first = true;
                  ok = false;
                  note = '';
                  s.again();
                  speak();
                } else {
                  c.save.jobs.bakery = (c.save.jobs.bakery ?? 0) + 1;
                  s.swap(reward(c, t('wellDone'), t('youGot', { n: pay }), pay, null, 'bread'));
                }
              },
              { k: 'g' },
            )
          : h(
              'div',
              { class: 'two' },
              big(t('clear'), () => ((gave = []), (note = ''), s.again()), { soft: true, off: !gave.length, k: 'x' }),
              big(
                t('giveIt'),
                () => {
                  ok = sum === due;
                  note = t(ok ? 'changeYes' : sum < due ? 'changeLess' : 'changeMore', put);
                  if (ok) {
                    pay += first ? PAY.change : PAY.change / 2;
                    c.sound.coin();
                  } else {
                    first = false;
                    c.sound.wrong();
                  }
                  c.say(note);
                  s.again();
                },
                { off: !gave.length, k: 'g' },
              ),
            ),
      ],
    };
  };
}
function sorting(c: City): Build {
  const list = shuffled(rng(Date.now() & 0xfffff), RUBBISH);
  let i = 0,
    pay = 0,
    wrong: Bin[] = [],
    ok = false;
  return s => {
    const [what, bin] = list[i]!;
    return {
      title: t('recycle'),
      icon: 'recycle',
      body: [
        h('p', { class: 'count' }, `${i + 1} / ${list.length}`),
        h(
          'div',
          { class: 'ask' },
          h('p', { class: 'lead' }, h('b', {}, t(what)), h('br'), t('sortAsk')),
          listen(c, `${t(what)}. ${t('sortAsk')}`),
        ),
        h(
          'div',
          { class: 'bins' },
          ...(['binPaper', 'binGlass', 'binPlastic'] as const).map(b =>
            h(
              'button',
              {
                class: `${b} ${ok && b === bin ? 'right' : wrong.includes(b) ? 'wrong' : ''}`,
                disabled: ok || wrong.includes(b),
                'data-k': b,
                on: () => {
                  if (b === bin) {
                    ok = true;
                    pay += wrong.length ? 1 : PAY.sort;
                    c.sound.right();
                  } else {
                    wrong.push(b);
                    c.sound.wrong();
                    c.say(t('almost') + ' ' + t('sortWhy', { x: t(bin) }));
                  }
                  s.again();
                },
              },
              h('i'),
              h('span', {}, t(b)),
            ),
          ),
        ),
        wrong.length && !ok ? h('p', { class: 'why no', role: 'status' }, t('almost'), ' ', t('sortWhy', { x: t(bin) })) : null,
        ok
          ? big(t('next'), () => {
              if (++i < list.length) {
                ok = false;
                wrong = [];
                s.again();
                c.say(t(list[i]![0]));
              } else {
                c.save.jobs.recycle = (c.save.jobs.recycle ?? 0) + 1;
                s.swap(reward(c, t('wellDone'), t('youGot', { n: pay }), pay, null, 'recycle'));
              }
            })
          : null,
      ],
    };
  };
}
function market(c: City): Build {
  const S = shopping(rng(Date.now() & 0xfffff)),
    chosen = new Set<Good>();
  let note = '',
    tries = 0;
  setTimeout(() => c.say(t('shopAsk', { n: S.money }) + ' ' + S.need.map(n => t(n)).join('. ')), 50);
  return s => {
    const b = basket(S, [...chosen]);
    return {
      title: t('market'),
      icon: 'basket',
      body: [
        h(
          'div',
          { class: 'ask' },
          h('p', {}, t('shopAsk', { n: S.money })),
          listen(c, t('shopAsk', { n: S.money }) + ' ' + S.need.map(n => t(n)).join('. ')),
        ),
        h(
          'ul',
          { class: 'list', 'aria-label': t('shopList') },
          ...S.need.map(n => h('li', { class: b.missing.includes(n) ? '' : 'on' }, pic('check', 18), t(n))),
        ),
        h(
          'div',
          { class: 'shelf' },
          ...S.shelf.map((g, i) =>
            h(
              'button',
              {
                'aria-pressed': chosen.has(g) ? 'true' : 'false',
                'data-k': 'g' + i,
                on: () => (chosen.has(g) ? chosen.delete(g) : chosen.add(g), (note = ''), s.again()),
              },
              h('b', {}, t(g.what)),
              h('small', {}, S.need.includes(g.what) ? t(g.size) : ' '),
              h('span', {}, pic('coin', 18), String(g.price)),
            ),
          ),
        ),
        h('p', { class: 'tray ' + (b.left < 0 ? 'bad' : ''), role: 'status' }, t('shopLeft', { n: b.left })),
        note ? h('p', { class: 'why no', role: 'status' }, note) : null,
        big(
          t('shopPay'),
          () => {
            if (b.missing.length || b.left < 0) {
              tries++;
              note = b.left < 0 ? t('shopOver') : t('shopMiss', { x: b.missing.map(x => t(x)).join(', ') });
              c.sound.wrong();
              c.say(note);
              s.again();
              return;
            }
            const n = PAY.shopping - Math.min(8, tries * 3);
            c.save.jobs.market = (c.save.jobs.market ?? 0) + 1;
            s.swap(reward(c, t('wellDone'), t('shopGood', { n: b.left }), n, null, 'basket'));
          },
          { off: !chosen.size, k: 'pay' },
        ),
      ],
    };
  };
}

// ------------------------------------------------------------------------------------------------ doors
const lic = (what: 'car' | 'boat' | 'plane'): string =>
  t('needLicence', {
    x: t(({ car: 'lDrive', boat: 'lSail', plane: 'lFly' } as const)[what]),
    y: t(({ car: 'driving', boat: 'harbour', plane: 'airport' } as const)[what]),
  });
export const needLicence = lic;
export function placeSheet(c: City, id: string): Build {
  c.show(null);
  let all = false;
  return s => {
    const intro = t(('s' + id[0]!.toUpperCase() + id.slice(1)) as Word),
      own = LESSONS.filter(l => l.at === id),
      job = (name: Word, pay: number, on: () => void) => row(PLACE_ICON[id]!, t(name), t('jobPay', { n: pay }), pic('next'), on, 'job'),
      drive = (what: 'car' | 'boat' | 'plane', course: 'drive' | 'boat' | 'fly', name: Word, pay: number) =>
        may(c.save, what)
          ? row(what, t(name), t('jobPay', { n: pay }), pic('next'), () => (s.close(), c.course(course)), 'course')
          : h('p', { class: 'locked' }, pic('lock'), lic(what));
    const body: (Node | null)[] = [h('div', { class: 'ask' }, h('p', {}, intro), listen(c, intro))];
    if (id === 'school') {
      // first what is new, so the list stays short
      const fresh = own.filter(l => !c.save.lessons[l.id]),
        list = all ? own : (fresh.length ? fresh : own).slice(0, 4);
      body.push(...list.map(l => lessonRow(c, s, l)));
      if (list.length < own.length) body.push(big(`${t('lessons')} (${own.length})`, () => ((all = true), s.again()), { soft: true }));
    } else if (id === 'library')
      body.push(
        ...LESSONS.filter(l => c.save.lessons[l.id])
          .concat(LESSONS.filter(l => !c.save.lessons[l.id]).slice(0, 3))
          .map(l => row(l.icon, say3(l.name), '', pic('next'), () => s.go(reader(c, l)))),
      );
    else body.push(...own.map(l => lessonRow(c, s, l)));
    if (id === 'driving')
      body.push(drive('car', 'drive', 'driveCourse', PAY.drive), may(c.save, 'car') ? h('p', { class: 'small' }, t('carOutside')) : null);
    if (id === 'harbour')
      body.push(
        drive('boat', 'boat', 'boatCourse', PAY.boat),
        row('boat', t('buyBoat'), '', pic('next'), () => s.go(garage(c, 'boat'))),
      );
    if (id === 'airport') body.push(drive('plane', 'fly', 'flyCourse', PAY.fly));
    if (id === 'cars') body.push(row('car', t('buyCar'), '', pic('next'), () => s.go(garage(c, 'car'))));
    if (id === 'homes')
      for (const p of c.town.homes.filter(q => q.price > 0).sort((a, b) => a.price - b.price))
        body.push(
          row(
            'home',
            word(p.id),
            c.save.homes.includes(p.id) ? t('yours') : t('coins', { n: p.price.toLocaleString('en') }),
            pic('next'),
            () => s.go(homeSheet(c, p.id)),
          ),
        );
    if (id === 'bakery') body.push(job('job', PAY.change * 5, () => s.go(bakery(c))));
    if (id === 'recycle') body.push(job('job', PAY.sort * 8, () => s.go(sorting(c))));
    if (id === 'market') body.push(job('job', PAY.shopping, () => s.go(market(c))));
    if (id === 'post') body.push(job('job', PAY.parcel * 3, () => (s.close(), c.job('post'))));
    if (id === 'park') body.push(job('job', PAY.park, () => (s.close(), c.job('park'))));
    return { title: word(id), icon: PLACE_ICON[id], body };
  };
}
function reader(c: City, l: Lesson): Build {
  return () => ({
    title: say3(l.name),
    icon: l.icon,
    body: l.cards.map(x => h('div', { class: 'ask' }, h('p', { class: 'lead' }, say3(x)), listen(c, say3(x)))),
  });
}
export const openPlace = (c: City, s: Sheet, id: string): void => s.start(id === 'bank' ? bank(c) : placeSheet(c, id));
export { big, clear, css, lesson, row, swatch, word };
