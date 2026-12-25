/* One word, four sign languages. */
import { useState } from 'react';
import { language, REDUCED } from '../kit/app';
import { t } from '../kit/i18n';
import { clipOf, friendOf, pictureOf, sign, SIGN_LANGS, type SignLang } from '../signs/library';
import '../signs/strings';

const WORDS = ['hello', 'thanks', 'help', 'eat', 'toilet', 'friend'];
export default function Signs() {
  const [lang, setLang] = useState<SignLang>(language()),
    [id, setId] = useState('hello');
  const s = sign(lang, id),
    l = SIGN_LANGS.find(x => x.id === lang)!;
  return (
    <section className="sa-signs" aria-labelledby="saSigns">
      <div>
        <h2 id="saSigns">{t('Hand signs in four languages')}</h2>
        <p>{t('71 signs for words, feelings, letters and numbers. A child can watch each one slowly and try it with the camera.')}</p>
        <div className="sa-who" role="radiogroup" aria-label={t('Sign language')}>
          {SIGN_LANGS.map(x => (
            <button key={x.id} role="radio" aria-checked={x.id === lang} onClick={() => setLang(x.id)}>
              <img src={friendOf(x.id)} alt="" width={480} height={480} loading="lazy" draggable={false} />
              <b lang={x.id}>{x.name}</b>
            </button>
          ))}
        </div>
        <div className="sa-words" role="radiogroup" aria-label={t('Words')}>
          {WORDS.map(w => (
            <button key={w} role="radio" aria-checked={w === id} onClick={() => setId(w)}>
              {t(sign(lang, w).meaning)}
            </button>
          ))}
        </div>
      </div>
      <figure>
        <video
          key={lang + id}
          src={clipOf(lang, id)}
          poster={pictureOf(lang, id)}
          width={480}
          height={480}
          autoPlay={!REDUCED}
          controls={REDUCED}
          muted
          loop
          playsInline
          preload="metadata"
          aria-label={s.steps.join('. ')}
        />
        <figcaption>
          <b lang={lang}>{lang === language() ? t(s.meaning) : s.word}</b> {t(l.full)}
        </figcaption>
      </figure>
    </section>
  );
}
