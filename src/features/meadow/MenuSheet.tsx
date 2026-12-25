/* Everything that is not needed all the time: the book, the buddy, music, the sky, friends and help. */
import { useState } from 'react';
import { BUD_NEED, BUDDIES, buddy, budOpen, buddySVG, setBuddyPref } from '../../app/core/buddy.js';
import { render } from '../../app/core/router.js';
import { RW, rwHas } from '../../app/rewards/treasures.js';
import { BGM, bgmOn, bgmPlay } from '../../app/sound/music.js';
import { WTIME, wtMode } from '../../app/world3d/palette.js';
import { chime, go, lsSetPlain } from '../kit/app';
import { t } from '../kit/i18n';
import { Dialog, Icon, Tabs } from '../kit/ui';
import { book, FINDS } from './finds';
import type { Sheet } from './Hud';
import type { Moves } from './view';

function Tile({ icon, name, small, on, onClick }: { icon: string; name: string; small?: string; on?: boolean; onClick: () => void }) {
  return (
    <button className="mh-tile" aria-pressed={on} onClick={onClick}>
      <Icon name={icon} size={30} />
      <b>{name}</b>
      {small && <small>{small}</small>}
    </button>
  );
}

export function MenuSheet({ moves, open }: { moves: Moves; open: (s: Sheet) => void }) {
  const [help, setHelp] = useState(false),
    [music, setMusic] = useState(() => bgmOn() as boolean),
    [mine, setMine] = useState(() => buddy() as string);
  const close = () => open(null);
  if (help)
    return (
      <Dialog label={t('How to play')} onClose={close} className="mh-menu">
        <h2>{t('How to play')}</h2>
        <ul className="mh-help">
          {(
            [
              ['arrow', t('Press Go. Your buddy walks there by itself.')],
              ['hand', t('Tap the ground to walk to that spot.')],
              ['compass', t('The map shows all places with pictures.')],
              ['refresh', t('Drag the picture to look around.')],
              matchMedia('(pointer: coarse)').matches
                ? ['game', t('Move the round stick to walk by yourself.')]
                : ['game', t('Arrow keys to walk, space to jump, M for the map.')],
            ] as [string, string][]
          ).map(([icon, text]) => (
            <li key={icon}>
              <Icon name={icon} size={26} />
              <span>{text}</span>
            </li>
          ))}
        </ul>
        <button className="btn pri" onClick={close}>
          {t('Okay')}
        </button>
      </Dialog>
    );
  return (
    <Dialog label={t('Menu')} onClose={close} className="mh-menu">
      <h2>{t('Menu')}</h2>
      <div className="mh-tiles">
        <Tile
          icon="book"
          name={t('Explorer’s book')}
          small={`${Object.keys(book()).length} / ${FINDS.length}`}
          onClick={() => open('book')}
        />
        <Tile icon="shirt" name={t('Dress up')} onClick={() => go('wardrobe')} />
        {(RW as { id: string }[]).some(x => rwHas(x.id)) && <Tile icon="palette" name={t('My things')} onClick={() => open('things')} />}
        <Tile icon="users" name={t('Play with friends')} onClick={() => go('friends')} />
        <Tile
          icon={music ? 'vol' : 'volx'}
          name={t('Music')}
          small={music ? t('On') : t('Off')}
          on={music}
          onClick={() => {
            lsSetPlain('lala_bgm', music ? '0' : '1');
            if (music) (BGM as HTMLAudioElement | null)?.pause();
            else bgmPlay();
            setMusic(!music);
          }}
        />
        <Tile icon="info" name={t('How to play')} onClick={() => setHelp(true)} />
      </div>
      <h3>{t('Buddy')}</h3>
      <div className="mh-buds" role="radiogroup" aria-label={t('Buddy')}>
        {(BUDDIES as [string, string][]).map(([k, n]) => (
          <button
            key={k}
            role="radio"
            aria-checked={mine === k}
            disabled={!budOpen(k)}
            onClick={() => {
              setBuddyPref(k);
              moves.buddy(k);
              setMine(k);
              chime(2);
            }}
          >
            <span dangerouslySetInnerHTML={{ __html: buddySVG(k, 64) as string }} />
            <b>{n}</b>
            {!budOpen(k) && <small>{t('at {n} stars', { n: (BUD_NEED as Record<string, number>)[k] ?? 0 })}</small>}
          </button>
        ))}
      </div>
      <h3>{t('Sky')}</h3>
      <Tabs
        small
        label={t('Sky')}
        value={wtMode() as string}
        onChange={m => {
          lsSetPlain('ll.wtime', m);
          close();
          render('explore', 'island');
        }}
        options={(WTIME as [string, string][]).map(x => ({ id: x[0], label: t(x[1]) }))}
      />
    </Dialog>
  );
}
