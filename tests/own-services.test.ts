/* A family can connect its own AI or voice account. The browser only talks to the services on one list, and that list is in the policy. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AI_OWN } from '../src/app/pip/config.js';
import { OTHER_AI, OWN_SERVICES, ownAllowed } from '../src/app/pip/services.js';
import { appPolicy } from '../tools/headers';

const rule = /connect-src ([^;]+)/.exec(appPolicy({ header: true }))![1]!.split(' ');

describe('a family’s own AI or voice account', () => {
  it('can be reached under the policy of the site', () => {
    for (const s of OWN_SERVICES) expect(rule).toContain(s);
    for (const [, , url] of AI_OWN as [string, string, string][]) if (url) expect(rule).toContain(new URL(url).origin);
    const voices = readFileSync('src/app/voice/engines.js', 'utf8').match(/https:\/\/[\w.-]+/g)!;
    // w3.org is only a name inside the text that Azure gets, nothing is fetched from there
    for (const v of voices) if (v.length > 'https://'.length && v !== 'https://www.w3.org') expect(rule).toContain(v);
  });
  it('is never a service that is not on the list', () => {
    expect(ownAllowed('https://api.groq.com/openai/v1/chat/completions')).toBe(true);
    for (const bad of [
      'http://api.groq.com/x',
      'https://api.groq.com.evil.test/x',
      'https://evil.test/?u=https://api.groq.com',
      'nonsense',
      '',
    ])
      expect(ownAllowed(bad), bad).toBe(false);
    expect(OTHER_AI.length).toBeGreaterThan(2);
    expect(rule).not.toContain('https:');
    expect(rule).not.toContain('*');
  });
});
