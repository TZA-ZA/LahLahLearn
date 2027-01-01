/* The phone in the child's pocket: map, own things, clothes, settings, how to play. */
import { anyone, CLOTHES, type Dress, HAIR_OF, HAIRS, PANTS, SKINS } from '../people/crowd';
import type { City } from '../play/api';
import { h, pic } from './dom';
import { PLACE_ICON } from './icons';
import { big, css, row, swatch, word } from './places';
import type { Build, Sheet } from './sheet';
import { skillList } from './skills';
import { SCALE, VIEW } from './townmap';
import { t, type Word } from './words';

export const phone =
  (c: City): Build =>
  s => ({
    title: t('phone'),
    icon: 'phone',
    body: [
      c.busy
        ? h(
            'div',
            { class: 'now' },
            h('b', {}, c.busy),
            big(t('stopJob'), () => (c.stop(), s.close()), { soft: true }),
          )
        : null,
      h(
        'div',
        { class: 'apps' },
        ...(
          [
            ['map', 'map', () => s.go(mapSheet(c))],
            ['hands', 'skills', () => s.go(skillList(c))],
            ['bag', 'things', () => s.go(things(c))],
            ['shirt', 'clothes', () => s.go(clothes(c))],
            ['gear', 'settings', () => s.go(settings(c))],
            ['help', 'help', () => s.go(help())],
          ] as const
        )
          .filter(([, n]) => (n !== 'clothes' && n !== 'skills') || !c.riding)
          .map(([i, n, on]) => h('button', { on, 'data-k': n }, pic(i, 34), h('span', {}, t(n)))),
      ),
      h('p', { class: 'small' }, t('realLife')),
    ],
  });

export function mapSheet(c: City): Build {
  let at: string | null = null;
  return s => {
    const me = c.me(),
      X = (x: number) => ((x - VIEW.x0) / (VIEW.x1 - VIEW.x0)) * 100,
      Z = (z: number) => ((z - VIEW.z0) / (VIEW.z1 - VIEW.z0)) * 100,
      spots = [
        ...c.town.places.map(p => ({ id: p.id, icon: PLACE_ICON[p.id]!, x: p.x, z: p.z })),
        ...c.town.homes.filter(p => !p.price || p.id === c.save.home).map(p => ({ id: 'home:' + p.id, icon: 'home', x: p.x, z: p.z })),
      ],
      name = (id: string) => word(id.replace('home:', '')),
      pics = h('canvas', { width: c.map.width, height: c.map.height, 'aria-hidden': 'true' });
    pics.getContext('2d')!.drawImage(c.map, 0, 0);
    const inner = h(
        'div',
        { class: 'inner', style: `width:${c.map.width}px;height:${c.map.height}px` },
        pics,
        ...spots.map(p =>
          h(
            'button',
            {
              class: 'pin' + (at === p.id ? ' on' : '') + (c.goalId === p.id ? ' goal' : ''),
              style: `left:${X(p.x)}%;top:${Z(p.z)}%`,
              'aria-label': name(p.id),
              'data-k': p.id,
              on: () => ((at = p.id), s.again()),
            },
            pic(p.icon, 20),
          ),
        ),
        h('span', { class: 'me', style: `left:${X(me.x)}%;top:${Z(me.z)}%`, title: t('here') }),
      ),
      box = h('div', { class: 'map', tabindex: '0', 'aria-label': t('map') }, inner),
      p = spots.find(q => q.id === at),
      paid = c.save.coins >= 2;
    requestAnimationFrame(() => {
      const f = p ?? me;
      box.scrollLeft = (f.x - VIEW.x0) * SCALE - box.clientWidth / 2;
      box.scrollTop = (f.z - VIEW.z0) * SCALE - box.clientHeight / 2;
    });
    const far = (q: { x: number; z: number }) => Math.round(Math.hypot(q.x - me.x, q.z - me.z) / 10) * 10;
    return {
      title: t('map'),
      icon: 'map',
      body: [
        box,
        p
          ? h(
              'div',
              { class: 'spot' },
              h('p', { class: 'lead' }, pic(p.icon, 26), ' ', name(p.id), ' ', h('small', {}, t('metres', { n: far(p) }))),
              h(
                'div',
                { class: 'two' },
                c.goalId === p.id
                  ? big(t('stopWay'), () => (c.way(null), s.again()), { soft: true, icon: 'way', k: 'w' })
                  : big(t('showWay'), () => (c.way(p.id), s.close()), { icon: 'way', k: 'w' }),
                big(t(paid ? 'bus' : 'busFree'), () => (s.close(), c.bus(p.id)), { icon: 'bus', soft: true, k: 'bus' }),
              ),
            )
          : h('p', { class: 'small' }, t('tapPlace')),
        h(
          'div',
          { class: 'names' },
          ...spots.map(q =>
            h(
              'button',
              { 'aria-pressed': at === q.id ? 'true' : 'false', 'data-k': 'n' + q.id, on: () => ((at = q.id), s.again()) },
              pic(q.icon, 18),
              name(q.id),
            ),
          ),
        ),
      ],
    };
  };
}
const things =
  (c: City): Build =>
  s => {
    const S = c.save,
      out: Node[] = [];
    for (const q of S.cars)
      out.push(
        row(
          'car',
          word(q.kind),
          '',
          t('bring'),
          () => {
            if (c.bring(q.kind)) s.close();
            else c.tell(t('bringNo'));
          },
          'car' + q.kind,
        ),
      );
    for (const b of S.boats) out.push(row('boat', word(b), t('atPier'), t('showWay'), () => (c.way('harbour'), s.close()), 'boat' + b));
    for (const o of ['family', ...S.homes])
      out.push(
        row(
          'home',
          word(o),
          (S.home || 'family') === o ? t('liveHere') : '',
          t('showWay'),
          () => (c.way('home:' + o), s.close()),
          'home' + o,
        ),
      );
    return { title: t('things'), icon: 'bag', body: out.length ? out : [h('p', { class: 'lead' }, t('noThings'))] };
  };

const choices = <T extends string>(name: Word, list: readonly (readonly [T, Word])[], now: T, on: (x: T) => void): HTMLElement =>
  h(
    'fieldset',
    {},
    h('legend', {}, t(name)),
    h(
      'div',
      { class: 'pills' },
      ...list.map(([k, w]) => h('button', { 'aria-pressed': k === now ? 'true' : 'false', 'data-k': name + k, on: () => on(k) }, t(w))),
    ),
  );
const toggle = (name: Word, on: boolean, set: (x: boolean) => void): HTMLElement =>
  h(
    'button',
    { class: 'switch', role: 'switch', 'aria-checked': on ? 'true' : 'false', 'data-k': name, on: () => set(!on) },
    h('span', {}, t(name)),
    h('i'),
  );
export const settings =
  (c: City): Build =>
  s => {
    const o = c.save.set,
      put = <K extends keyof typeof o>(k: K, v: (typeof o)[K]) => {
        o[k] = v;
        c.keep();
        c.set();
        s.again();
      },
      vol = h('input', { type: 'range', min: 0, max: 1, step: 0.1, value: o.sound, 'aria-label': t('sound'), 'data-k': 'vol' });
    vol.addEventListener('input', () => {
      o.sound = Number(vol.value);
      c.keep();
      c.set();
    });
    return {
      title: t('settings'),
      icon: 'gear',
      body: [
        h('fieldset', {}, h('legend', {}, t('sound')), vol),
        toggle('voice', o.voice, x => put('voice', x)),
        toggle('calm', o.calm, x => put('calm', x)),
        choices(
          'time',
          [
            ['move', 'tMove'],
            ['morning', 'tMorning'],
            ['noon', 'tNoon'],
            ['evening', 'tEvening'],
            ['night', 'tNight'],
          ] as const,
          o.day,
          x => put('day', x),
        ),
        choices(
          'weather',
          [
            ['change', 'wChange'],
            ['sun', 'wSun'],
            ['rain', 'wRain'],
          ] as const,
          o.weather,
          x => put('weather', x),
        ),
        choices(
          'picture',
          [
            ['auto', 'picAuto'],
            ['light', 'picLight'],
            ['normal', 'picNormal'],
            ['beautiful', 'picBeautiful'],
            ['cinema', 'picCinema'],
          ] as const,
          o.pic,
          x => put('pic', x),
        ),
        h('p', { class: 'small' }, t('picNote')),
        c.held() ? h('p', { class: 'small', role: 'note' }, t('saving')) : null,
      ],
    };
  };
const touch = () => matchMedia('(pointer: coarse)').matches;
const help = (): Build => () => ({
  title: t('help'),
  icon: 'help',
  body: (
    [
      ['walk', touch() ? 'hWalkT' : 'hWalk'],
      ['car', touch() ? 'hCarT' : 'hCar'],
      ['boat', touch() ? 'hCarT' : 'hBoat'],
      ['anchor', 'hSail'],
      ['plane', touch() ? 'hPlaneT' : 'hPlane'],
    ] as const
  ).map(([i, w]) => h('div', { class: 'tip' }, pic(i, 30), h('p', {}, t(w)))),
});

/** who the child is in the city */
export function clothes(c: City, first?: () => void): Build {
  c.show({ what: 'me' });
  const d: Dress = structuredClone(c.save.dress ?? { ...anyone(0.31, true), look: 'girl' as const, hair: 'pony' as const });
  c.dress(d);
  return s => {
    const set = (x: Partial<Dress>) => {
        Object.assign(d, x);
        c.dress(d);
        s.again();
      },
      dots = (name: Word, list: readonly (readonly [number, number, number])[], k: 'skin' | 'hairColor' | 'shirt' | 'trousers') =>
        h(
          'fieldset',
          {},
          h('legend', {}, t(name)),
          h(
            'div',
            { class: 'dots' },
            ...list.map((q, i) =>
              swatch(
                `${t(name)} ${i + 1}`,
                css(q),
                q.every((v, n) => Math.abs(v - d[k][n]!) < 1e-6),
                () => set({ [k]: q } as Partial<Dress>),
                k + i,
              ),
            ),
          ),
        );
    return {
      title: first ? t('whoAreYou') : t('clothes'),
      icon: 'shirt',
      body: [
        first ? h('p', { class: 'small' }, t('realLife')) : null,
        choices(
          'person',
          [
            ['girl', 'girl'],
            ['boy', 'boy'],
          ] as const,
          d.look === 'boy' ? 'boy' : 'girl',
          x => set({ look: x, hair: HAIR_OF[x][0]! }),
        ),
        h(
          'fieldset',
          {},
          h('legend', {}, t('hair')),
          h(
            'div',
            { class: 'pills' },
            ...HAIR_OF[d.look].map((q, i) =>
              h(
                'button',
                {
                  'aria-pressed': d.hair === q ? 'true' : 'false',
                  'aria-label': `${t('hair')} ${i + 1}`,
                  'data-k': 'h' + q,
                  on: () => set({ hair: q, hairColor: q === 'scarf' || q === 'cap' ? CLOTHES[5]! : HAIRS[1]! }),
                },
                String(i + 1),
              ),
            ),
          ),
        ),
        dots(
          d.hair === 'scarf' || d.hair === 'cap' ? 'colour' : 'hairColour',
          d.hair === 'scarf' || d.hair === 'cap' ? CLOTHES : HAIRS,
          'hairColor',
        ),
        dots('skin', SKINS, 'skin'),
        dots('shirt', CLOTHES, 'shirt'),
        h(
          'fieldset',
          {},
          h('legend', {}, t('print')),
          h(
            'div',
            { class: 'pills' },
            ...[0, 1, 2, 3].map(i =>
              h(
                'button',
                { 'aria-pressed': d.print === i ? 'true' : 'false', 'data-k': 'p' + i, on: () => set({ print: i }) },
                String(i + 1),
              ),
            ),
          ),
        ),
        dots('trousers', PANTS, 'trousers'),
        big(first ? t('intoTown') : t('done'), () => {
          c.save.dress = structuredClone(d);
          c.keep();
          s.close();
          first?.();
        }),
      ],
    };
  };
}
export const openPhone = (c: City, s: Sheet): void => s.start(phone(c));
