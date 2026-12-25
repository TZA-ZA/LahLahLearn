#!/usr/bin/env python3
"""Records every line in a list with Kokoro (Apache 2.0), a small voice model that runs on this computer.

    VOICE_LINES=/tmp/lines.json npx vitest run tests/voice.test.ts      # writes the list
    python3 record.py /tmp/lines.json MODEL.onnx VOICES.bin CACHE [voice]

Each sentence becomes one mp3 in CACHE/<voice>/<id>.mp3. What is there already is left alone, so it can be stopped and
started at any time. pack.py puts the files together for the app."""
import json, os, re, subprocess, sys
import numpy as np
from kokoro_onnx import Kokoro
from kokoro_onnx.tokenizer import Tokenizer

# how names, Malay words and letter sounds are said (IPA). Written by ear and by the rules of Malay spelling.
SAY = {
    'aisyah': 'ˈaɪʃɑː', 'danial': 'dˈænjəl', 'kavi': 'kˈɑːvi', 'arun': 'ˈɑːɹuːn', 'mei': 'mˈeɪ', 'lin': 'lˈɪn', 'lina': 'lˈiːnə', 'mia': 'mˈiːə',
    'kuala lumpur': 'kwˈɑːlə lˈʊmpʊɹ', 'kuala': 'kwˈɑːlə', 'roti canai': 'ɹˈoʊti tʃˈɑːnaɪ', 'cicak': 'tʃˈiːtʃɑːk', 'cicaks': 'tʃˈiːtʃɑːks',
    'nasi lemak': 'nˈɑːsi ləmˈɑːk', 'nasi': 'nˈɑːsi', 'ketupat': 'kətˈuːpɑːt', 'kuih': 'kˈuːeɪ', 'hari raya': 'hˈɑːɹi ɹˈaɪə', 'raya': 'ɹˈaɪə',
    'aidilfitri': 'ˌaɪdɪlfˈiːtɹi', 'gawai': 'ɡˈɑːwaɪ', 'kaamatan': 'kɑːmˈɑːtɑːn', 'selangor': 'səlˈɑːŋɔːɹ', 'merdeka': 'mɚdˈeɪkɑː',
    'kolam': 'kˈoʊlɑːm', 'kinabalu': 'kˌɪnəbəlˈuː', 'kancil': 'kˈɑːntʃɪl', 'langkawi': 'lɑːŋkˈɑːwi', 'jalur gemilang': 'dʒˈɑːluːɹ ɡəmˈiːlɑːŋ',
    'tunku abdul rahman': 'tˈʊŋku ˈɑːbdʊl ɹˈɑːmɑːn', 'duit raya': 'dˈuːɪt ɹˈaɪə', 'maaf zahir dan batin': 'mɑːˈɑːf zˈɑːhɪɹ dɑːn bˈɑːtɪn',
    'ang pow': 'ˈɑːŋ pˈaʊ', 'ang pau': 'ˈɑːŋ pˈaʊ', 'murukku': 'mʊɹˈʊku', 'wesak': 'wˈɛsɑːk', 'thaipusam': 'tˌaɪpˈuːsəm', 'deepavali': 'dˌiːpəvˈɑːli',
    'cendol': 'tʃˈɛndɔːl', 'selamat pagi': 'səlˈɑːmɑːt pˈɑːɡi', 'selamat hari raya': 'səlˈɑːmɑːt hˈɑːɹi ɹˈaɪə', 'selamat': 'səlˈɑːmɑːt',
    'vanakkam': 'vˈʌnəkəm', 'konnichiwa': 'kˌoʊniːtʃiːwˈɑː', 'yang di-pertuan agong': 'jˈɑːŋ diː pɚtˈuːɑːn ˈɑːɡɔːŋ', 'wau': 'wˈaʊ', 'congkak': 'tʃˈɔːŋkɑːk',
    'kelulut': 'kəlˈuːlʊt', 'rajang': 'ɹˈɑːdʒɑːŋ', 'lahlahlearn': 'lˌɑːlɑːlˈɜːn', 'sunway': 'sˈʌnweɪ', 'talian kasih': 'tɑːlˈiːɑːn kˈɑːsiː',
    'bomba': 'bˈɔːmbɑː', 'sheikh muszaphar shukor': 'ʃˈeɪk mˌuːzəfˈɑːɹ ʃˈuːkɔːɹ', 'bahasa': 'bəhˈɑːsə', 'isyarat': 'ɪʃˈɑːɹɑːt', 'suku': 'sˈuːkuː',
    'separuh': 'səpˈɑːɹuː', 'putrajaya': 'pˌuːtɹədʒˈaɪə', 'kedah': 'kədˈɑː', 'batik': 'bətˈiːk', 'satay': 'sˈɑːteɪ', 'durian': 'dˈʊɹiən',
    'rambutan': 'ɹæmbˈuːtən', 'orang asli': 'ˈɔːɹɑːŋ ˈɑːsli', 'sabah': 'sˈɑːbɑː', 'sarawak': 'səɹˈɑːwɑːk', 'penang': 'pənˈæŋ', 'johor': 'dʒəhˈɔːɹ',
    'melaka': 'məlˈɑːkə', 'terengganu': 'tɚɹəŋɡˈɑːnuː', 'kelantan': 'kəlˈɑːntɑːn', 'pahang': 'pəhˈɑːŋ', 'perak': 'pˈɛɹə', 'perlis': 'pˈɜːlɪs',
    'sepak takraw': 'sˈeɪpɑːk tˈɑːkɹɔː', 'hello kitty': 'hɛlˈoʊ kˈɪɾi', 'cloud': 'klˈaʊd',
    # the short sounds of letters
    'buh': 'bə', 'kuh': 'kə', 'puh': 'pə', 'tuh': 'tə', 'duh': 'də',
    'wuh': 'wə', 'uh': 'ʌ', 'eh': 'ɛ', 'maa': 'mˈæːæː', 'chik-chak': 'tʃˈɪk tʃˈæk',
}  # fmt: skip
# the long sounds, held like a teacher holds them: cut out of the end of a word (seconds), with or without a tone
HOLD = {'sss': ('hiss', 0.17, False), 'fff': ('stuff', 0.13, False), 'mmm': ('hum', 0.15, True), 'lll': ('hill', 0.13, True), 'rrr': ('her', 0.16, True)}
KEYS = sorted(SAY, key=len, reverse=True)
FIND = re.compile(r"(?<![A-Za-z'])((?:" + '|'.join(re.escape(k) for k in KEYS) + r")(?:[’']s)?)(?![A-Za-z])", re.I)
tok = Tokenizer()


def ipa(text: str) -> str:
    """The text in phonetic signs, with our own words in place."""
    if re.fullmatch(r'([A-Z])([a-z])', text) and text[0].lower() == text[1]:
        text = text[0]  # "Aa" on a card is the letter A
    text = re.sub(r'\bRM ?(\d+)', r'\1 ringgit', text)
    out = []
    for i, part in enumerate(FIND.split(text)):
        if i % 2:
            own = re.sub(r"[’']s$", '', part.lower())
            out.append(SAY[own] + ('' if own == part.lower() else 's' if SAY[own][-1] in 'ptkf' else 'z'))
        elif part.strip():
            lead = ' ' if part[0].isspace() else ''
            tail = ' ' if part[-1].isspace() else ''
            head = re.match(r'^\s*[.,!?:;]+', part)  # punctuation right after one of our words
            if head:
                out.append(head.group().strip())
                part = part[head.end():]
                lead = ' '
            if part.strip():
                out.append(lead + tok.phonemize(part.strip(), 'en-us') + tail)
        else:
            out.append(' ')
    s = re.sub(r'\s+', ' ', ''.join(out)).strip()
    return s if re.search(r'[.!?]$', s) else s + '.'


def tidy(a: np.ndarray, rate: int) -> np.ndarray:
    """Cuts the silence off both ends and brings every line to the same loudness."""
    a = a - a.mean()
    w = rate // 100
    level = np.sqrt(np.convolve(a * a, np.ones(w) / w, 'same'))
    loud = np.flatnonzero(level > max(0.004, level.max() * 0.025))
    if len(loud):
        a = a[max(0, loud[0] - rate // 40) : loud[-1] + rate // 12]
    level = np.sqrt(np.convolve(a * a, np.ones(w) / w, 'same'))
    talk = level[level > level.max() * 0.15]
    a = a * (0.11 / max(1e-4, float(np.sqrt((talk**2).mean()))))
    top = np.abs(a).max()
    if top > 0.89:
        a = np.tanh(a / top * 1.35) / np.tanh(1.35) * 0.89
    n = min(len(a) // 4, rate // 100)
    a[:n] *= np.linspace(0, 1, n)
    a[-n:] *= np.linspace(1, 0, n)
    return a.astype(np.float32)


def held(k: Kokoro, voice: str, sound: str, seconds: float = 0.75) -> np.ndarray:
    """A sound that goes on: the steady end of a word, repeated without a seam."""
    word, take, tone = HOLD[sound]
    a, rate = k.create(tok.phonemize(word, 'en-us') + '.', voice=voice, speed=0.8, lang='en-us', is_phonemes=True)
    a = tidy(a, rate)
    end = len(a) - int(0.13 * rate)
    seg = a[end - int(take * rate) : end]
    n = int(seconds * rate)
    out = np.zeros(n + len(seg))
    if tone:  # move on by whole waves of the voice
        lags = np.arange(rate // 330, rate // 130)
        wave = int(lags[np.argmax([float((seg[:-l] * seg[l:]).sum()) / float(np.sqrt((seg[:-l] ** 2).sum() * (seg[l:] ** 2).sum())) for l in lags])])
        size = wave * max(4, int(len(seg) * 0.6) // wave)
        step = size // wave // 2 * wave
        win = np.hanning(2 * step + 1)[:-1]
        for at in range(0, n, step):
            piece = seg[: 2 * step]
            out[at : at + len(piece)] += piece * win[: len(piece)]
    else:  # a hiss has no waves: many short pieces from everywhere
        size = rate // 25
        win, rnd = np.sin(np.pi * (np.arange(size) + 0.5) / size), np.random.default_rng(7)
        for at in range(0, n, size // 2):
            j = rnd.integers(0, len(seg) - size)
            out[at : at + size] += seg[j : j + size] * win
    if tone:  # the voice sinks a little, as it does when somebody holds a sound
        t = np.arange(n) / n
        out = np.interp(np.cumsum(1.015 - 0.055 * t + 0.004 * np.sin(2 * np.pi * 4.6 * t * seconds)), np.arange(len(out)), out)
    out = out[:n]
    level = np.sqrt((out**2).mean())
    out *= {True: 0.085, False: 0.05}[tone] / level
    a, b = int(0.05 * rate), int(0.16 * rate)
    out[:a] *= np.linspace(0, 1, a)
    out[-b:] *= np.linspace(1, 0, b) ** 1.5
    return out.astype(np.float32)


def letters(k: Kokoro, voice: str, text: str) -> tuple[np.ndarray, int] | None:
    """"S says sss." and "Sss, sun." are put together from a sentence and a held sound."""
    m = re.fullmatch(r'(.*?)\b(sss|fff|mmm|lll|rrr)\b[.,]?\s*(.*)', text, re.I)
    if not m:
        return None
    rate, parts = 24000, []
    for x in (m.group(1).strip(), m.group(2).lower(), m.group(3).strip()):
        if not x:
            continue
        if x in HOLD:
            parts.append(held(k, voice, x))
        else:
            a, rate = k.create(ipa(x), voice=voice, speed=0.8, lang='en-us', is_phonemes=True)
            parts.append(tidy(a, rate))
        parts.append(np.zeros(rate // 12, np.float32))
    return np.concatenate(parts[:-1]), rate


def mp3(a: np.ndarray, rate: int, to: str) -> None:
    subprocess.run(
        ['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(rate), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '32k',
         '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3', to + '.part'],
        input=a.tobytes(), check=True)  # fmt: skip
    os.replace(to + '.part', to)


def main() -> None:
    lines, model, voices, cache = sys.argv[1:5]
    voice = sys.argv[5] if len(sys.argv) > 5 else 'af_heart'
    folder = os.path.join(cache, voice)
    os.makedirs(folder, exist_ok=True)
    k = Kokoro(model, voices)
    todo = [x for x in json.load(open(lines, encoding='utf8')) if not os.path.exists(f"{folder}/{x['id']}.mp3")]
    order = ['common', 'learn', 'story', 'look', 'life', 'world', 'play', 'moves', 'help', 'talk', 'make', 'signs', 'world3d', 'pip']
    todo.sort(key=lambda x: order.index(x['in'].split('-')[0]))
    print(len(todo), 'lines to record', flush=True)
    for i, x in enumerate(todo):
        whole = letters(k, voice, x['text'])
        if whole:
            mp3(*whole, f"{folder}/{x['id']}.mp3")
            continue
        s = ipa(x['text'])
        part = x['in'].split('-')[0]
        # single words clearly, stories slowly, talk with Pip a little livelier
        speed = 0.8 if len(x['text']) < 13 else {'story': 0.78, 'pip': 0.92}.get(part, 0.88)
        a, rate = k.create(s, voice=voice, speed=speed, lang='en-us', is_phonemes=True)
        mp3(tidy(a, rate), rate, f"{folder}/{x['id']}.mp3")
        if i % 50 == 49:
            print(i + 1, flush=True)
    print('done', flush=True)


if __name__ == '__main__':
    main()
