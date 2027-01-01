#!/usr/bin/env python3
"""Records every line in a list with Supertonic 3, a small voice model that runs on this computer.
(Code: MIT. Model: OpenRAIL-M, https://github.com/supertone-inc/supertonic)

    VOICE_LINES=/tmp/lines.json npx vitest run tests/voice.test.ts      # writes the list
    python3 record.py /tmp/lines.json MODEL_FOLDER CACHE [girl|boy]

MODEL_FOLDER is the int8 model as sherpa-onnx packs it. Pip's voice is a mixture of the model's own speakers, and the
mixture, the pace and the height follow the mood of the sentence (src/features/kit/mood.ts): soft for comfort, livelier
for a cheer. With CHECK=FOLDER (a speech recogniser, sherpa-onnx parakeet-tdt) words, short lines
and lines with Malay words are listened to, and one that is not understood is made again.

Each sentence becomes one mp3 in CACHE/<voice>/<id>.mp3. What is there already is left alone, so it can be stopped and
started at any time. PART=0/2 and PART=1/2 share the work between two of them. pack.py puts the files together for the app."""
import difflib, glob, json, os, re, subprocess, sys, unicodedata, zlib
import numpy as np
import onnxruntime as ort

F1, F2, F3, F4, F5, M1, M2, M3, M4, M5 = range(10)
RATE = 44100
# mood: (mixture of speakers, pace, loudness, smile). A smile makes the mouth smaller, so the whole voice sits a little higher
FEEL = {
    'girl': {
        'plain': ({F5: 0.68, F2: 0.32}, 0.92, 1.0, 1.035), 'ask': ({F5: 0.58, F2: 0.42}, 0.92, 1.0, 1.055),
        'cheer': ({F5: 0.48, F2: 0.52}, 0.96, 1.05, 1.08), 'wow': ({F5: 0.38, F2: 0.62}, 1.0, 1.1, 1.11),
        'tell': ({F5: 0.6, F2: 0.25, F3: 0.15}, 0.86, 0.98, 1.04), 'care': ({F5: 0.7, F1: 0.3}, 0.86, 1.0, 1.01),
        'gentle': ({F5: 0.85, F1: 0.15}, 0.84, 0.86, 1.01), 'calm': ({F5: 0.7, F3: 0.3}, 0.76, 0.7, 0.99),
    },
    'boy': {
        'plain': ({M4: 0.7, M1: 0.3}, 0.92, 1.0, 1.07), 'ask': ({M4: 0.6, M1: 0.4}, 0.92, 1.0, 1.09),
        'cheer': ({M4: 0.5, M1: 0.5}, 0.96, 1.05, 1.11), 'wow': ({M4: 0.4, M1: 0.6}, 1.0, 1.1, 1.14),
        'tell': ({M4: 0.75, M1: 0.25}, 0.86, 0.98, 1.07), 'care': ({M4: 0.8, M5: 0.2}, 0.86, 1.0, 1.05),
        'gentle': ({M4: 0.8, M5: 0.2}, 0.84, 0.86, 1.05), 'calm': ({M4: 0.6, M5: 0.4}, 0.76, 0.7, 1.03),
    },
}  # fmt: skip
# names, Malay words and letter sounds, written the way an English reader says them right
SAY = {
    'aisyah': 'Eye-sha', 'danial': 'Dan-yal', 'kavi': 'Kah-vee', 'arun': 'Aroon', 'mei': 'May', 'lin': 'Lynn', 'lina': 'Leena', 'mia': 'Mee-a',
    'roti canai': 'roti chah-nigh', 'cicak': 'chee-chuck', 'cicaks': 'chee-chucks', 'ketupat': 'keh-too-paht', 'kuih': 'kwei', 'kancil': 'kahn-chill',
    'cendol': 'chen-doll', 'wau': 'wow', 'congkak': 'chong-kahk', 'ang pow': 'ahng pow', 'ang pau': 'ahng pow', 'duit raya': 'doo-it rye-a',
    'rajang': 'rah-jahng', 'maaf zahir dan batin': 'mah-ahf zah-here dahn bah-tin', 'lahlahlearn': 'Lah Lah Learn', 'selangor': 'Seh-lahng-or',
    'terengganu': 'Trehng-gah-noo', 'perak': 'Pair-a', 'kedah': 'Keh-dah', 'suku': 'soo-koo', 'separuh': 'seh-pah-roo', 'isyarat': 'ee-sha-raht',
    'satay': 'sah-tay', 'wesak': 'Weh-sahk', 'sepak takraw': 'seh-pahk tah-kraw', 'sabah': 'Sah-bah', 'melaka': 'Meh-lah-ka', 'johor': 'Jo-hor',
    'cloudy': 'Cloudy', 'wuh': 'wuh', 'chik-chak': 'chick-chuck',
}  # fmt: skip
NAME = dict(zip('ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'A B C D E F G H I J K L M N O P Q R S T U V W X Y Z'.split()))
# the long sounds, held like a teacher holds them: cut out of the end of a word (seconds), with or without a tone
HOLD = {'sss': ('hiss', 0.17, False), 'fff': ('stuff', 0.13, False), 'mmm': ('hum', 0.15, True), 'lll': ('hill', 0.13, True), 'rrr': ('her', 0.16, True)}
KEYS = sorted(SAY, key=len, reverse=True)
FIND = re.compile(r"(?<![A-Za-z'])(" + '|'.join(re.escape(k) for k in KEYS) + r")(?=(?:[’']s)?(?![A-Za-z]))", re.I)
ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()
TENS = 'zero ten twenty thirty forty fifty sixty seventy eighty ninety'.split()
MONTH = 'January|February|March|April|May|June|July|August|September|October|November|December'
FIRST = {1: 'first', 2: 'second', 3: 'third', 5: 'fifth', 8: 'eighth', 9: 'ninth', 12: 'twelfth', 20: 'twentieth', 30: 'thirtieth'}


def number(n: int) -> str:
    if n < 20:
        return ONES[n]
    if n < 100:
        return TENS[n // 10] + ('-' + ONES[n % 10] if n % 10 else '')
    if n < 1000:
        return ONES[n // 100] + ' hundred' + (' and ' + number(n % 100) if n % 100 else '')
    return number(n // 1000) + ' thousand' + (' ' + number(n % 1000) if n % 1000 else '')


def nth(n: int) -> str:
    if n in FIRST:
        return FIRST[n]
    return ONES[n] + 'th' if n < 20 else TENS[n // 10] + '-' + FIRST.get(n % 10, ONES[n % 10] + 'th')


def words(text: str) -> str:
    """The text as it is spoken: numbers, signs and our own words written out."""
    t = text.replace('’', "'").replace('‘', "'").replace('“', '"').replace('”', '"').replace('…', '...')
    if re.fullmatch(r'([A-Z])([a-z])', t) and t[0].lower() == t[1]:
        t = t[0]  # "Aa" on a card is the letter A
    t = re.sub(r',\s*\?$', ', ...', t)  # "7, 10, 13, ?" waits for the next one
    t = re.sub(r'\bRM ?(\d+)\.(\d\d)', lambda m: f'{m[1]} ringgit' + (f' {int(m[2])} sen' if int(m[2]) else ''), t)
    t = re.sub(r'\bRM ?(\d+)', r'\1 ringgit', t)
    t = t.replace(' + ', ' plus ').replace(' = ', ' makes ').replace('km/h', 'kilometres an hour').replace('3D', 'three-D')
    t = re.sub(r'\b(999|15999|112)\b', lambda m: ' '.join(ONES[int(c)] for c in m[0]), t)
    t = re.sub(rf'\b(\d\d?) ({MONTH})\b', lambda m: f'the {nth(int(m[1]))} of {m[2]}', t)
    t = re.sub(r'\b(1[89]|20)(\d\d)\b', lambda m: number(int(m[1])) + (' ' + (number(int(m[2])) if int(m[2]) > 9 else 'oh ' + number(int(m[2]))) if int(m[2]) else ' hundred'), t)
    t = re.sub(r'\b(\d\d?):(\d\d)\b', lambda m: number(int(m[1])) + ' ' + (number(int(m[2])) if int(m[2]) > 9 else "o'clock" if m[2] == '00' else 'oh ' + number(int(m[2]))), t)
    t = re.sub(r'\d+', lambda m: number(int(m[0])), t)
    return FIND.sub(lambda m: SAY[m[1].lower()], t)


class Voice:
    def __init__(self, folder: str, threads: int = 1):
        o = ort.SessionOptions()
        o.intra_op_num_threads = threads
        self.part = {n: ort.InferenceSession(f'{folder}/{n}.int8.onnx', o, providers=['CPUExecutionProvider']) for n in ('duration_predictor', 'text_encoder', 'vector_estimator', 'vocoder')}
        f = np.frombuffer(open(f'{folder}/voice.bin', 'rb').read()[48:], np.float32)
        self.sound, self.pace = f[: 10 * 50 * 256].reshape(10, 50, 256), f[10 * 50 * 256 :].reshape(10, 8, 16)
        self.index = np.frombuffer(open(f'{folder}/unicode_indexer.bin', 'rb').read(), np.int32)

    def mix(self, parts: dict[int, float]) -> tuple[np.ndarray, np.ndarray]:
        return tuple(sum(a[k] * v for k, v in parts.items())[None].astype(np.float32) for a in (self.sound, self.pace))  # type: ignore[return-value]

    def say(self, text: str, style: tuple[np.ndarray, np.ndarray], speed: float, seed: int = 1, steps: int = 6, lang: str = 'en') -> np.ndarray:
        t = re.sub(r'\s+', ' ', unicodedata.normalize('NFKD', text)).strip()
        if not re.search(r'[.!?;:,\'")]$', t):
            t += '.'
        ids = np.array([[i for i in (int(self.index[ord(c)]) for c in f'<{lang}>{t}</{lang}>') if i >= 0]], np.int64)
        mask = np.ones((1, 1, ids.shape[1]), np.float32)
        P = {k: v.run for k, v in self.part.items()}
        secs = float(P['duration_predictor'](None, {'text_ids': ids, 'style_dp': style[1], 'text_mask': mask})[0][0]) / speed
        emb = P['text_encoder'](None, {'text_ids': ids, 'style_ttl': style[0], 'text_mask': mask})[0]
        n = int(secs * RATE)
        size = (n + 3071) // 3072
        x = np.random.default_rng(seed).standard_normal((1, 144, size)).astype(np.float32)
        for i in range(steps):
            x = P['vector_estimator'](None, {
                'noisy_latent': x, 'text_emb': emb, 'style_ttl': style[0], 'latent_mask': np.ones((1, 1, size), np.float32), 'text_mask': mask,
                'current_step': np.array([i], np.float32), 'total_step': np.array([steps], np.float32)})[0]  # fmt: skip
        return P['vocoder'](None, {'latent': x})[0][0][:n].astype(np.float32)


def loud(a: np.ndarray) -> np.ndarray:
    w = RATE // 100
    return np.sqrt(np.convolve(a * a, np.ones(w) / w, 'same'))


def tidy(a: np.ndarray) -> np.ndarray:
    """Cuts the silence off both ends and brings every line to the same loudness."""
    a = a - a.mean()
    level = loud(a)
    on = np.flatnonzero(level > max(0.004, level.max() * 0.022))
    if len(on):
        a = a[max(0, on[0] - RATE // 40) : on[-1] + RATE // 10]
    level = loud(a)
    talk = level[level > level.max() * 0.15]
    a = a * (0.11 / max(1e-4, float(np.sqrt((talk**2).mean()))))
    top = np.abs(a).max()
    if top > 0.89:
        a = np.tanh(a / top * 1.35) / np.tanh(1.35) * 0.89
    n = min(len(a) // 4, RATE // 100)
    a[:n] *= np.linspace(0, 1, n)
    a[-n:] *= np.linspace(1, 0, n)
    return a.astype(np.float32)


def last(a: np.ndarray) -> np.ndarray | None:
    """What comes after the longest pause: one word alone is said much better at the end of a sentence."""
    level = loud(a)[:: RATE // 100]
    quiet, best, start = level < level.max() * 0.03, (0, 0), None
    for i, q in enumerate(quiet):
        if q and start is None:
            start = i
        if not q and start is not None:
            if start > 60 and i - start > best[1]:
                best = (start, i - start)
            start = None
    return a[(best[0] + best[1] - 3) * (RATE // 100) :] if best[1] >= 6 else None


def held(v: Voice, style: tuple[np.ndarray, np.ndarray], sound: str, seconds: float = 0.75) -> np.ndarray:
    """A sound that goes on: the steady end of a word, repeated without a seam."""
    word, take, tone = HOLD[sound]
    a = last(v.say(f'The word is... {word}.', style, 0.8, 3))
    a = tidy(a if a is not None else v.say(word, style, 0.8, 3))
    end = len(a) - int(0.14 * RATE)
    seg = a[end - int(take * RATE) : end]
    n = int(seconds * RATE)
    out = np.zeros(n + len(seg))
    if tone:  # move on by whole waves of the voice
        lags = np.arange(RATE // 330, RATE // 90)
        wave = int(lags[np.argmax([float((seg[:-l] * seg[l:]).sum()) / float(np.sqrt((seg[:-l] ** 2).sum() * (seg[l:] ** 2).sum())) for l in lags])])
        size = wave * max(4, int(len(seg) * 0.6) // wave)
        step = size // wave // 2 * wave
        win = np.hanning(2 * step + 1)[:-1]
        for at in range(0, n, step):
            piece = seg[: 2 * step]
            out[at : at + len(piece)] += piece * win[: len(piece)]
    else:  # a hiss has no waves: many short pieces from everywhere
        size = RATE // 25
        win, rnd = np.sin(np.pi * (np.arange(size) + 0.5) / size), np.random.default_rng(7)
        for at in range(0, n, size // 2):
            j = rnd.integers(0, len(seg) - size)
            out[at : at + size] += seg[j : j + size] * win
    if tone:  # the voice sinks a little, as it does when somebody holds a sound
        t = np.arange(n) / n
        out = np.interp(np.cumsum(1.015 - 0.055 * t + 0.004 * np.sin(2 * np.pi * 4.6 * t * seconds)), np.arange(len(out)), out)
    out = out[:n]
    out *= {True: 0.085, False: 0.05}[tone] / np.sqrt((out**2).mean())
    a_, b = int(0.05 * RATE), int(0.16 * RATE)
    out[:a_] *= np.linspace(0, 1, a_)
    out[-b:] *= np.linspace(1, 0, b) ** 1.5
    return out.astype(np.float32)


class Ear:
    """Listens to a recording and says how much of the text it understood (0 to 1)."""

    def __init__(self, folder: str):
        import sherpa_onnx

        self.r = sherpa_onnx.OfflineRecognizer.from_transducer(
            encoder=f'{folder}/encoder.int8.onnx', decoder=f'{folder}/decoder.int8.onnx', joiner=f'{folder}/joiner.int8.onnx',
            tokens=f'{folder}/tokens.txt', num_threads=1, model_type='nemo_transducer')  # fmt: skip

    @staticmethod
    def plain(t: str) -> str:
        t = re.sub(r'\d+', lambda m: number(int(m[0])) if len(m[0]) < 6 else m[0], t.lower())
        return re.sub(r'[^a-z]', '', t)

    def hears(self, a: np.ndarray, text: str) -> float:
        s = self.r.create_stream()
        quiet = np.zeros(RATE // 3, np.float32)
        s.accept_waveform(RATE, np.concatenate([quiet, a, quiet]))
        self.r.decode_stream(s)
        if re.search(r'\d{5}', s.result.text):  # "7101316" is "seven, ten, thirteen, sixteen"
            return 0.95 if re.fullmatch(r'[\d ,.?-]+', s.result.text) else 0.85
        return difflib.SequenceMatcher(None, self.plain(s.result.text), self.plain(text), False).ratio()


def mp3(a: np.ndarray, to: str, smile: float = 1.0) -> None:
    subprocess.run(
        ['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(round(RATE * smile)), '-ac', '1', '-i', '-', '-ar', '24000', '-c:a', 'libmp3lame', '-b:a', '40k',
         '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3', to + '.part'],
        input=a.tobytes(), check=True)  # fmt: skip
    os.replace(to + '.part', to)


def one(v: Voice, ear: Ear | None, text: str, feel: tuple, seed: int) -> tuple[np.ndarray, float]:
    """A sentence, or a word, understood well enough."""
    parts, speed, _, smile = feel
    style, t = v.mix(parts), words(text)
    bare = re.sub(r'[^A-Za-z -]', '', t).strip()
    letter = len(bare) == 1
    short = letter or (len(bare) < 13 and bare.count(' ') < 1)
    if len(t) > 24 and not FIND.search(text):
        ear = None  # long plain sentences came out right every time, and listening takes as long as speaking
    best: tuple[float, np.ndarray] | None = None
    for k in range(4 if ear else 1):
        if short:
            lead = 'This is the letter...' if letter else 'The word is...'
            whole = v.say(f'{lead} {bare}{"?" if text.endswith("?") else "!" if text.endswith("!") else "."}', style, speed * 0.96 / smile, seed + k)
            a = last(whole)
            good = ear.hears(whole, f'{lead} {bare}') if ear else 1.0
            if a is None:
                a, good = v.say(t, style, speed * 0.94 / smile, seed + k), good - 0.5
        else:
            a = v.say(t, style, speed / smile, seed + k)
            good = ear.hears(a, t) if ear else 1.0
        if best is None or good > best[0]:
            best = (good, a)
        if good > 0.93:
            break
    assert best
    return tidy(best[1]), best[0]


def record(v: Voice, ear: Ear | None, x: dict, voice: str, to: str) -> float:
    feel = FEEL[voice][x.get('mood', 'plain')]
    seed = zlib.crc32(x['text'].encode()) % 100000
    m = re.fullmatch(r'(.*?)\b(sss|fff|mmm|lll|rrr)\b[.,]?\s*(.*)', x['text'], re.I)
    if m:  # "S says sss." and "Sss, sun." are put together from a sentence and a held sound
        parts = []
        for p in (m[1].strip(), m[2].lower(), m[3].strip()):
            if p:
                parts += [held(v, v.mix(feel[0]), p) if p in HOLD else one(v, None, p, feel, seed)[0], np.zeros(RATE // 12, np.float32)]
        mp3(np.concatenate(parts[:-1]), to)
        return 1.0
    a, good = one(v, ear, x['text'], feel, seed)
    a = a * feel[2]
    mp3(a / max(1.0, float(np.abs(a).max()) / 0.95), to, feel[3])
    return good


def main() -> None:
    lines, model, cache = sys.argv[1:4]
    voice = sys.argv[4] if len(sys.argv) > 4 else 'girl'
    folder = os.path.join(cache, voice)
    os.makedirs(folder, exist_ok=True)
    v, ear = Voice(model), Ear(os.environ['CHECK']) if os.environ.get('CHECK') else None
    todo = [x for x in json.load(open(lines, encoding='utf8')) if not os.path.exists(f"{folder}/{x['id']}.mp3")]
    order = ['common', 'city', 'pip', 'learn', 'story', 'look', 'life', 'world', 'play', 'moves', 'help', 'talk', 'make', 'signs', 'world3d']
    todo.sort(key=lambda x: order.index(x['in'].split('-')[0]))
    part, of = map(int, os.environ.get('PART', '0/1').split('/'))  # PART=0/2 and PART=1/2 share the work
    todo = todo[part::of]
    print(len(todo), 'lines to record', flush=True)
    for i, x in enumerate(todo):
        good = record(v, ear, x, voice, f"{folder}/{x['id']}.mp3")
        if good < 0.8:
            print(f"unsure {good:.2f} {x['id']} {x['text']}", flush=True)
        if i % 100 == 99:
            print(i + 1, flush=True)
    print('done', flush=True)


if __name__ == '__main__':
    main()
