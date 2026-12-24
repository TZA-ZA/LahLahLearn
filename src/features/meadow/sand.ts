/* Letter sand: dig in the little hills, find the letters and build the word on the board. */
import { pixOf } from '../../app/learn/pixels.js';
import { language, sayIfOn, say } from '../kit/app';
import { t } from '../kit/i18n';
import { at, cards, drawn, ease, fitText, type Island, mixed, nameSign, nope, note, type Place, Stand, won } from './world';

type Word = [word: string, pic: string];
const EN: Record<1 | 2 | 3, Word[]> = {
  1: [
    ['cat', '🐱'],
    ['dog', '🐶'],
    ['sun', '☀️'],
    ['bee', '🐝'],
    ['car', '🚗'],
    ['hen', '🐔'],
    ['bus', '🚌'],
    ['egg', '🥚'],
    ['cow', '🐮'],
    ['hat', '🎩'],
  ],
  2: [
    ['fish', '🐟'],
    ['milk', '🥛'],
    ['bird', '🐦'],
    ['frog', '🐸'],
    ['star', '⭐'],
    ['tree', '🌳'],
    ['duck', '🦆'],
    ['ball', '⚽'],
    ['moon', '🌙'],
    ['book', '📖'],
  ],
  3: [
    ['house', '🏠'],
    ['apple', '🍎'],
    ['train', '🚂'],
    ['horse', '🐴'],
    ['snake', '🐍'],
    ['chair', '🪑'],
    ['sheep', '🐑'],
    ['rocket', '🚀'],
    ['flower', '🌼'],
    ['turtle', '🐢'],
  ],
};
const MS: Record<1 | 2 | 3, Word[]> = {
  1: [
    ['ikan', '🐟'],
    ['ayam', '🐔'],
    ['buku', '📖'],
    ['susu', '🥛'],
    ['bola', '⚽'],
    ['topi', '🎩'],
    ['epal', '🍎'],
    ['kuda', '🐴'],
  ],
  2: [
    ['lembu', '🐮'],
    ['bulan', '🌙'],
    ['rumah', '🏠'],
    ['pokok', '🌳'],
    ['kucing', '🐱'],
    ['burung', '🐦'],
    ['katak', '🐸'],
    ['bunga', '🌼'],
  ],
  3: [
    ['bintang', '⭐'],
    ['gajah', '🐘'],
    ['kerusi', '🪑'],
    ['roket', '🚀'],
    ['telur', '🥚'],
    ['lebah', '🐝'],
    ['penyu', '🐢'],
    ['matahari', '☀️'],
  ],
};
const HILLS: [x: number, z: number][] = [
  [-4.6, 1.8],
  [-1.7, 3.6],
  [1.7, 3.6],
  [4.6, 1.8],
  [-3.3, -0.9],
  [0, 0.6],
  [3.3, -0.9],
];

export const LETTER_WORDS = [EN, MS];

export function letterSand(w: Island, k: number, level: 1 | 2 | 3): Place {
  const { T } = w,
    [x, z] = at(k),
    s = new Stand(w, x, z),
    sand = w.p.dark ? '#a58f6e' : '#efd59b';
  const pit = s.flat(new T.CircleGeometry(7.1, 48), s.mat(w.p.dark ? '#93805f' : '#f6e3b4', { roughness: 0.95 }), 0, 0.8);
  pit.rotation.x = -Math.PI / 2;
  const rim = s.add(new T.TorusGeometry(7.1, 0.2, 8, 60), w.p.dark ? '#7b6a55' : '#dcb878', 0, 0.06, 0.8);
  rim.rotation.x = Math.PI / 2;

  // the board with the picture and the empty places
  const wood = s.mat(w.p.trunk);
  [-2.9, 2.9].forEach(px => {
    s.add(new T.CylinderGeometry(0.13, 0.15, 3.9, 10), wood, px, 1.95, -5.2);
    s.solid(px, -5.2, 0.6);
  });
  s.solid(0, -5.2, 1.6);
  s.add(new T.BoxGeometry(6.5, 2.9, 0.18), '#fff6e2', 0, 2.55, -5.2);
  const face = new T.MeshBasicMaterial({ color: 0xffffff }),
    board = s.add(new T.PlaneGeometry(6.2, 2.62), face, 0, 2.55, -5.09);
  board.userData = { ns: 1 };
  const sign = nameSign(w, t('Letter sand'), '#d99a3a');
  sign.position.set(0, 4.8, -5.2);
  s.g.add(sign);

  const hillGeo = new T.SphereGeometry(1.15, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    boxGeo = new T.BoxGeometry(0.95, 0.95, 0.95);
  const COL = ['#ef7f6b', '#f0a63c', '#6cbf7f', '#5fb0dc', '#b08be0', '#ee8fb4', '#46b5a8'];
  const hills = HILLS.map(([px, pz], i) => {
    const m = s.add(hillGeo, s.mat(sand, { roughness: 0.95 }), px, 0, pz + 0.6);
    m.scale.y = 0.62;
    const mat = s.mat('#ffffff', { roughness: 0.5 }),
      box = s.add(boxGeo, mat, px, -0.8, pz + 0.6);
    box.visible = false;
    return { m, mat, box, x: px, z: pz + 0.6, ch: '', open: false, up: 0, hide: false, colour: COL[i]!, puff: 0 };
  });
  // sand that flies while digging
  const grains = Array.from({ length: 16 }, () => {
    const m = s.add(new T.SphereGeometry(0.09, 6, 5), sand, 0, -1, 0);
    m.visible = false;
    return { m, v: new T.Vector3(), age: 9 };
  });

  const lang = language() === 'ms' ? MS : EN;
  let bag: Word[] = [],
    word: Word = ['cat', '🐱'],
    has: boolean[] = [],
    done = false,
    star = false;
  const pics = new Map<string, HTMLImageElement>();
  const paint = () => {
    const src = pixOf(word[1]) as string;
    let im = pics.get(src);
    if (src && !im) {
      im = new Image();
      im.onload = paint;
      im.src = src;
      pics.set(src, im);
    }
    face.map?.dispose();
    face.map = drawn(T, 992, 420, (c, W, H) => {
      c.fillStyle = '#fffdf6';
      c.fillRect(0, 0, W, H);
      if (im?.complete && im.naturalWidth) c.drawImage(im, 40, 70, 280, 280);
      const n = word[0].length,
        room = W - 380,
        b = Math.min(150, room / n - 14);
      [...word[0]].forEach((ch, i) => {
        const bx = 360 + (room - n * (b + 14)) / 2 + i * (b + 14);
        c.fillStyle = has[i] ? '#ffe08a' : '#f0e8d4';
        c.beginPath();
        c.roundRect(bx, H / 2 - b * 0.62, b, b * 1.24, 20);
        c.fill();
        if (has[i]) {
          c.fillStyle = '#24332c';
          fitText(c, ch, bx + b / 2, H / 2, b * 0.9, b * 0.95, 700);
        }
      });
    });
    face.needsUpdate = true;
  };
  const letterFace = (ch: string, colour: string) =>
    drawn(T, 128, 128, (c, W, H) => {
      c.fillStyle = colour;
      c.fillRect(0, 0, W, H);
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.roundRect(12, 12, W - 24, H - 24, 18);
      c.fill();
      c.fillStyle = '#24332c';
      fitText(c, ch, W / 2, H / 2 - 4, W, 92, 700);
    });
  const fill = () => {
    // the letters that are still missing, and a few that do not belong
    const need = [...word[0]].filter((_, i) => !has[i]);
    const other = mixed([...'abdefghiklmnoprstu'].filter(c => !word[0].includes(c)));
    const all = mixed([...need, ...other].slice(0, Math.max(HILLS.length - 1, need.length)).slice(0, HILLS.length));
    hills.forEach((h, i) => {
      h.ch = all[i] ?? '';
      h.open = false;
      h.up = 0;
      h.hide = false;
      h.m.visible = !!h.ch;
      h.box.visible = false;
      if (h.ch) {
        h.mat.map?.dispose();
        h.mat.map = letterFace(h.ch, h.colour);
        h.mat.needsUpdate = true;
      }
    });
  };
  const begin = () => {
    if (!bag.length) bag = mixed(lang[level]);
    word = bag.pop()!;
    has = [...word[0]].map(() => false);
    done = false;
    paint();
    fill();
  };
  begin();
  const show = () => {
    if (done)
      cards.set({
        title: star ? `${word[0]}! ${t('+1 star')}` : `${word[0]}!`,
        say: t('You dug up the whole word.'),
        pic: word[1],
        buttons: [{ label: t('Another word'), act: () => (begin(), show()), main: true, icon: 'play' }],
      });
    else
      cards.set({
        title: t('Letter sand'),
        say: t('Dig in the sand and find the letters of the word.'),
        pic: word[1],
        marks: [...word[0]].map((ch, i) => ({ text: has[i] ? ch : '', on: has[i]! })),
        buttons: [{ label: t('Hear the word'), act: () => say(word[0]), icon: 'vol' }],
      });
  };
  const dig = (h: (typeof hills)[number]) => {
    h.open = true;
    h.box.visible = true;
    note(150, 0.12, 0.1);
    note(120, 0.14, 0.1, 0.1);
    grains.forEach(g => {
      const a = Math.random() * 6.283,
        v = 1 + Math.random() * 1.6;
      g.m.position.set(h.x, 0.5, h.z);
      g.v.set(Math.cos(a) * v, 2.6 + Math.random() * 2.4, Math.sin(a) * v);
      g.age = 0;
      g.m.visible = true;
    });
    const i = [...word[0]].findIndex((ch, q) => ch === h.ch && !has[q]);
    setTimeout(() => {
      if (i >= 0 && !has[i]) {
        has[i] = true;
        note(523.25 * 2 ** ((has.filter(Boolean).length - 1) / 6), 0.8, 0.2);
        sayIfOn(h.ch);
        paint();
        if (has.every(Boolean)) {
          done = true;
          star = won('sand');
          setTimeout(() => say(word[0]), 900);
        }
        show();
        h.hide = true;
      } else {
        nope();
        h.hide = true;
        cards.set({ ...cards.get()!, say: t('There is no {letter} in this word.', { letter: h.ch }) });
      }
    }, 900);
  };

  let here = false;
  return {
    id: 'sand',
    name: t('Letter sand'),
    x,
    z,
    reach: 11,
    colour: '#d99a3a',
    step(dt, time, near) {
      if (near !== here) {
        here = near;
        if (near) show();
      }
      if (near && !done) {
        const [lx, lz] = s.local();
        for (const h of hills) if (h.ch && !h.open && Math.hypot(h.x - lx, h.z - lz) < 1.25) dig(h);
      }
      hills.forEach(h => {
        if (!h.ch) return;
        h.m.scale.y = ease(h.m.scale.y, h.open ? 0.1 : 0.62, dt, 5);
        h.up = ease(h.up, h.open ? (h.hide ? -1.2 : 2.5) : -0.8, dt, h.hide ? 3 : 5);
        h.box.position.y = h.up;
        h.box.rotation.y = time * 1.5;
        if (h.hide && h.up < -0.75) h.box.visible = false;
      });
      grains.forEach(g => {
        if (!g.m.visible) return;
        g.age += dt;
        g.v.y -= 9.8 * dt;
        g.m.position.addScaledVector(g.v, dt);
        if (g.m.position.y < 0) g.m.visible = false;
      });
    },
  };
}
