import { readdirSync, readFileSync } from 'node:fs';
import { it } from 'vitest';
import { BodyWatch } from '../src/features/watch/body';
it('replays', () => {
  const dir = process.env.DIR || '/tmp/dollframes', only = process.env.ONLY || '';
  for (const f of readdirSync(dir).sort()) {
    const d = JSON.parse(readFileSync(dir + '/' + f, 'utf8'));
    if (!d.name.includes(only)) continue;
    const w = new BodyWatch((process.env.CARE || 'normal') as 'normal');
    const said: string[] = [], line: string[] = [];
    for (const [t, L, W] of d.frames) {
      const x = w.step({ t, dots: L && L.map((p: number[]) => ({ x: p[0], y: p[1], visibility: p[2] })), world: W && W.map((p: number[]) => ({ x: p[0], y: p[1], z: p[2], visibility: p[3] })), aspect: 4 / 3, stir: 0 });
      if (x.danger) said.push(x.danger + '@' + (t / 1000).toFixed(1));
      if (process.env.TRACE) line.push([(t / 1000).toFixed(1), x.pose, x.view, x.points, x.tilt, x.score.toFixed(2), 'still ' + x.still.toFixed(1), 'motion ' + ((w as any).lastMotion ?? NaN).toFixed(3), x.danger ?? ''].join(' '));
    }
    const good = d.want ? said.length > 0 : !said.length;
    console.log((good ? 'ok   ' : 'WRONG') + ' ' + f.slice(0, 4) + ' ' + d.name.padEnd(40) + (d.want ?? '-') + ' said ' + (said.join(',') || 'nothing'));
    if (process.env.TRACE) console.log(line.filter((_, i) => i % +(process.env.EVERY || 1) === 0).join('\n'));
  }
});
