/* The legal texts are complete in three languages, their links work, and the plain pages are made from them. */
import { describe, expect, it, vi } from 'vitest';
import { CONTACT } from '../src/features/legal/contact';
import { PRIVACY } from '../src/features/legal/privacy';
import { COOKIES, REFUNDS, TERMS } from '../src/features/legal/terms';
import { bits, type Block, isList, isRows, type T3 } from '../src/features/legal/types';
import { pages, SITE } from '../tools/pages';

const docs = [PRIVACY, TERMS, REFUNDS, COOKIES, CONTACT];
const texts = (b: Block): T3[] => (isRows(b) ? b.rows.flat() : isList(b) ? b.list : [b]);
const all = docs.flatMap(d => [d.name, d.lead, ...d.s.flatMap(s => [s.h, ...s.b.flatMap(texts)])]);

describe('legal texts', () => {
  it('say everything in three languages', () => {
    for (const x of all) {
      expect(x).toHaveLength(3);
      for (const s of x) expect(s.trim()).not.toBe('');
      // the same links in every language
      const to = x.map(s => bits(s).flatMap(b => (b.to ? [b.to] : [])));
      expect(to[1]).toEqual(to[0]);
      expect(to[2]).toEqual(to[0]);
      for (const l of to[0]!)
        expect(l).toMatch(/^(#(privacy|terms|refunds|cookies|contact)|mailto:lahlahlearn@gmail\.com|tel:\d+|https:\/\/[\w.]+)$/);
    }
  });
  it('tell what the Malaysian law wants a parent to know', () => {
    const say = (d: typeof PRIVACY, i: number): string => d.s.flatMap(s => s.b.flatMap(texts).map(x => x[i])).join(' ');
    // Personal Data Protection Act 2010 with the changes of 2024: sections 7, 12B, 30 to 43A and 129, and the breach guideline
    const wanted: [RegExp, RegExp, RegExp][] = [
      [/must give an email address/, /mesti memberi alamat e-mel/, /必须提供电邮地址/],
      [/teachers, therapists, relatives and schools you invite/, /yang anda jemput atau sertai/, /您邀请或加入的/],
      [/within 72 hours.*seven days/, /72 jam.*tujuh hari/, /72小时.*七天/],
      [/within 21 days.*14 days/, /21 hari.*14 hari/, /21天.*14天/],
      [/Take back your consent/, /Menarik balik persetujuan/, /撤回同意/],
      [/harm or distress/, /memudaratkan atau menyusahkan/, /要求停止/],
      [/straight to another service/, /terus ke perkhidmatan lain/, /直接传送到其他服务/],
      [/A program, and not a person/, /Program, bukan manusia/, /由程序而不是真人/],
      [/under 18/, /bawah 18 tahun/, /未满18岁/],
      [/Singapore/, /Singapura/, /新加坡/],
    ];
    for (const row of wanted) row.forEach((re, i) => expect(say(PRIVACY, i)).toMatch(re));
    expect(say(TERMS, 0)).toMatch(/must report it to the police.*Tribunal for Consumer Claims/);
  });
  it('cut a text into words and links', () => {
    expect(bits('Write to [us](mailto:a@b.c). Thanks')).toEqual([
      { text: 'Write to ' },
      { text: 'us', to: 'mailto:a@b.c' },
      { text: '. Thanks' },
    ]);
  });
});

describe('plain pages', () => {
  const files = pages();
  it('are all there, with one heading, a description and only the switch for light and dark as a script', () => {
    for (const f of ['about', 'team', 'contact', 'privacy', 'terms', 'refunds', 'cookies'].map(x => x + '/index.html').concat('404.html')) {
      const s = files[f]!;
      expect(s, f).toBeTruthy();
      expect(s.match(/<h1/g), f).toHaveLength(1);
      expect(/<meta name="description" content="([^"]{20,170})"/.exec(s)?.[1], f).toBeTruthy();
      expect(s.match(/<script(?![^>]*ld\+json)[^>]*>/g), f).toEqual([
        // on GitHub Pages the site lives in a folder
        expect.stringMatching(/^<script src="(\.\.|\/LahLahLearn)?\/pages\.js">$/),
      ]);
      expect(s, f).not.toMatch(/ style=|<style|onclick/);
      for (const m of s.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g))
        expect(() => JSON.parse(m[1]!) as unknown, f).not.toThrow();
      expect(s, f).not.toMatch(/undefined|\[object|\]\(/);
    }
  });
  it('link only to pages that exist, also on GitHub Pages, where the site lives in a folder', () => {
    for (const root of ['/', '/LahLahLearn/']) {
      vi.stubEnv('SITE_ROOT', root);
      let links = 0;
      for (const [f, s] of Object.entries(pages()))
        for (const m of s.matchAll(/href="(\.\.\/|\/)((?:[\w-]+\/)*)"/g)) {
          const to = (m[1] + m[2]!).replace(f === '404.html' ? root : '../', '');
          links++;
          if (to) expect(files[to + 'index.html'], `${f}: ${m[1]}${m[2]}`).toBeTruthy();
        }
      expect(links).toBeGreaterThan(30);
    }
    vi.unstubAllEnvs();
  });
  it('give search engines the list, and helpers a way to report a hole', () => {
    expect(files['sitemap.xml']!.match(/<loc>/g)).toHaveLength(8);
    expect(files['llms.txt']).toContain(SITE);
    expect(new Date(/Expires: (.*)/.exec(files['.well-known/security.txt']!)![1]!).getTime()).toBeGreaterThan(Date.now());
  });
});
