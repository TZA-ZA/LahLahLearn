/* Helpers that a grown-up switched on come back by themselves the next time, and never open the browser's question in front of a child. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { comeBack, remember, remembered } from '../src/features/watch/remember';

type Name = 'camera' | 'microphone';
const allow = (state: Partial<Record<Name, PermissionState>>) =>
  vi.stubGlobal('navigator', {
    permissions: {
      query: ({ name }: { name: Name }) =>
        state[name] ? Promise.resolve({ state: state[name] }) : Promise.reject(new TypeError('not known here')),
    },
  });

describe('helpers', () => {
  beforeEach(() => localStorage.clear());
  it('are remembered for each child on this device', () => {
    remember('kAisha', 'microphone', true);
    remember('kAisha', 'camera', true);
    remember('kBen', 'camera', true);
    expect(remembered('kAisha').sort()).toEqual(['camera', 'microphone']);
    remember('kAisha', 'camera', false);
    expect(remembered('kAisha')).toEqual(['microphone']);
    expect(remembered('kBen')).toEqual(['camera']);
    expect(remembered('kChris')).toEqual([]);
  });
  it('come back only when the browser does not have to ask again', async () => {
    remember('kAisha', 'microphone', true);
    remember('kAisha', 'camera', true);
    allow({ microphone: 'granted', camera: 'prompt' });
    expect(await comeBack('kAisha')).toEqual(['microphone']);
    allow({ microphone: 'denied' });
    expect(await comeBack('kAisha')).toEqual([]);
    vi.stubGlobal('navigator', {});
    expect(await comeBack('kAisha')).toEqual([]);
  });
});
