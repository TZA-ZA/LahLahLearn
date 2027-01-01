#!/usr/bin/env python3
"""Puts the recorded sentences together for the app: python3 pack.py LINES.json CACHE/af_heart ../../public/audio/voice

Each pack holds up to about 400 kB of one part of the app (a lesson, a story, one of Pip's books). The first pack is
"common" and also holds "breath", the short silence between two sentences."""
import json, os, struct, subprocess, sys

MOST = 420_000


def silence(ms: int) -> bytes:
    return subprocess.run(
        ['ffmpeg', '-v', 'error', '-f', 'lavfi', '-i', 'anullsrc=r=24000:cl=mono', '-t', str(ms / 1000), '-c:a', 'libmp3lame', '-b:a', '40k',
         '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3', '-'], capture_output=True, check=True).stdout  # fmt: skip


def base36(n: int) -> str:
    d = '0123456789abcdefghijklmnopqrstuvwxyz'
    return d[n // 36] + d[n % 36]


def main() -> None:
    lines, cache, to = sys.argv[1:4]
    by: dict[str, list[tuple[str, bytes]]] = {'common': [('breath', silence(240))]}
    gone = 0
    for x in json.load(open(lines, encoding='utf8')):
        f = f"{cache}/{x['id']}.mp3"
        if not os.path.exists(f):
            gone += 1
            continue
        by.setdefault(x['in'], []).append((x['id'], open(f, 'rb').read()))
    # small parts that are used together share a file
    packs: list[tuple[str, list[tuple[str, bytes]]]] = []
    for name in sorted(by, key=lambda n: (n != 'common', n)):
        part, size, k = [], 0, 1
        for item in by[name]:
            if size + len(item[1]) > MOST and part:
                packs.append((f'{name}.{k}', part))
                part, size, k = [], 0, k + 1
            part.append(item)
            size += len(item[1])
        packs.append((f'{name}.{k}' if k > 1 else name, part))
    os.makedirs(to, exist_ok=True)
    for f in os.listdir(to):
        if f.endswith('.bin') or f == 'list.txt':
            os.remove(f'{to}/{f}')
    ids = []
    for i, (name, part) in enumerate(packs):
        head = struct.pack('>H', len(part)) + b''.join(k.encode() + len(b).to_bytes(3, 'big') for k, b in part)
        open(f'{to}/{name}.bin', 'wb').write(head + b''.join(b for _, b in part))
        ids += [k + base36(i) for k, _ in part if k != 'breath']
    open(f'{to}/list.txt', 'w').write(' '.join(n for n, _ in packs) + '\n' + ''.join(sorted(ids)))
    total = sum(len(b) for _, p in packs for _, b in p)
    print(f'{len(ids)} sentences in {len(packs)} packs, {total / 1e6:.1f} MB; {gone} not recorded yet')


if __name__ == '__main__':
    main()
