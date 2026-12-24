/* Sign stage: a friend on the screen shows a hand sign, over and over, until the child can do it too. */
import { go } from '../kit/app';
import { t } from '../kit/i18n';
import { clipOf, learned, sign, signIds, signLang } from '../signs/library';
import { at, cards, type Island, mixed, nameSign, type Place, Stand } from './world';

export function signStage(w: Island, k: number, leave: () => void): Place & { dispose(): void } {
  const { T } = w,
    [x, z] = at(k),
    s = new Stand(w, x, z);
  const floor = s.add(new T.CylinderGeometry(6, 6.2, 0.5, 48, 1, false, Math.PI / 2, Math.PI), '#d9a06a', 0, 0.25, -2.4);
  floor.castShadow = false;
  s.add(new T.BoxGeometry(12, 0.5, 0.16), '#c4844f', 0, 0.25, -2.35);
  for (let i = 0; i < 7; i++) s.solid(-6 + i * 2, -4.4, 2.2);
  // curtains and arch
  const red = s.mat('#d9574f', { roughness: 0.85 });
  [-1, 1].forEach(d => {
    s.add(new T.CylinderGeometry(0.24, 0.28, 6.4, 14), '#fff1d6', 4.9 * d, 3.4, -4.2);
    for (let i = 0; i < 5; i++) {
      const fold = s.add(new T.CylinderGeometry(0.27, 0.36, 5.2, 12), red, (4.35 - i * 0.36) * d, 3.1, -4.45);
      fold.scale.z = 0.7;
    }
  });
  const arch = s.add(new T.TorusGeometry(4.9, 0.3, 12, 48, Math.PI), '#fff1d6', 0, 6.4, -4.2);
  arch.scale.y = 0.32;
  for (let i = 0; i < 9; i++) {
    const a = (i / 8) * Math.PI;
    const lamp = s.add(
      new T.SphereGeometry(0.17, 12, 10),
      s.mat('#ffe08a', { emissive: new T.Color('#ffc34a'), emissiveIntensity: 0.7 }),
      Math.cos(a) * 4.9,
      6.42 + Math.sin(a) * 1.57,
      -3.9,
    );
    lamp.userData = { ns: 1 };
  }
  // the screen
  const v = document.createElement('video');
  v.muted = true;
  v.loop = true;
  v.playsInline = true;
  v.preload = 'none';
  const map = new T.VideoTexture(v),
    face = new T.MeshBasicMaterial({ color: '#fff6e2' });
  map.minFilter = T.LinearFilter;
  s.add(new T.BoxGeometry(4.7, 4.7, 0.16), '#8a5a3a', 0, 3.25, -4.75);
  const screen = s.add(new T.PlaneGeometry(4.35, 4.35), face, 0, 3.25, -4.65);
  screen.userData = { ns: 1 };
  v.addEventListener('playing', () => {
    face.color.set('#ffffff');
    face.map = map;
    face.needsUpdate = true;
  });
  const name = nameSign(w, t('Sign stage'), '#d9574f');
  name.position.set(0, 9, -4.4);
  s.g.add(name);
  // three benches for friends
  [-3, 0, 3].forEach(px => {
    s.add(new T.BoxGeometry(2, 0.14, 0.62), '#c98a56', px, 0.55, 5);
    [-0.7, 0.7].forEach(d => s.add(new T.BoxGeometry(0.16, 0.5, 0.5), '#b0713f', px + d, 0.26, 5));
    s.solid(px, 5, 0.95);
  });

  const lang = signLang(),
    known = learned(lang),
    list = (() => {
      const all = mixed([...signIds('words'), ...signIds('feel')]);
      // signs the child has not learned come first
      return [...all.filter(i => !known[i]), ...all.filter(i => known[i])];
    })();
  let i = 0;
  const id = () => list[i % list.length]!;
  const play = () => {
    v.src = new URL(clipOf(lang, id()), document.baseURI).href;
    void v.play().catch(() => undefined);
  };
  const show = () => {
    const it = sign(lang, id());
    cards.set({
      title: it.word,
      say: it.steps[0] ?? '',
      buttons: [
        { label: t('Next sign'), act: () => (i++, play(), show()), icon: 'arrow' },
        {
          label: t('Practise it'),
          act: () => {
            leave();
            go('signs-' + id());
          },
          main: true,
          icon: 'hand',
        },
      ],
    });
  };
  let here = false;
  return {
    id: 'stage',
    name: t('Sign stage'),
    x,
    z,
    reach: 11,
    colour: '#d9574f',
    step(_dt, _time, near) {
      if (near === here) return;
      here = near;
      if (near) {
        play();
        show();
      } else v.pause();
    },
    dispose() {
      v.pause();
      v.removeAttribute('src');
      v.load();
      map.dispose();
    },
  };
}
