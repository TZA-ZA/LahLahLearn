import { afterEach, describe, expect, it, vi } from 'vitest';
import { mendMeasures, shrink, spotIn } from '../src/shared/mouse';

/* jsdom has no zoom, so a browser is played here: `real` is what the box really covers on the screen. */
const root = document.documentElement,
  measure = Element.prototype.getBoundingClientRect;
const plays = (out: (el: Element) => [number, number, number, number]) =>
  (Element.prototype.getBoundingClientRect = function (this: Element) {
    return new DOMRect(...out(this));
  });
if (!('DOMRect' in globalThis))
  vi.stubGlobal(
    'DOMRect',
    class {
      constructor(
        public x = 0,
        public y = 0,
        public width = 0,
        public height = 0,
      ) {}
      get left() {
        return this.x;
      }
      get top() {
        return this.y;
      }
    },
  );
if (!('getClientRects' in Element.prototype)) Object.assign(Element.prototype, { getClientRects: () => [] });
if (!('getBoundingClientRect' in Range.prototype)) Object.assign(Range.prototype, { getBoundingClientRect: () => new DOMRect() });

afterEach(() => {
  Element.prototype.getBoundingClientRect = measure;
  root.style.removeProperty('--z');
});

describe('the mouse and what follows it', () => {
  it('knows how much smaller the page is shown', () => {
    expect(shrink()).toBe(1);
    root.style.setProperty('--z', '0.9');
    expect(shrink()).toBe(0.9);
  });
  it('gives a place inside a box in the pixels of the styles', () => {
    root.style.setProperty('--z', '0.9');
    // 90 real pixels from the edge of the box are 100 in a style
    expect(spotIn({ clientX: 140, clientY: 95 }, { left: 50, top: 50 })).toEqual({ x: 100, y: 50 });
  });
  it('leaves a browser alone that measures what is on the screen', () => {
    root.style.setProperty('--z', '0.9');
    plays(el => (el.tagName === 'I' ? [0, 0, 45, 0.45] : [9, 9, 90, 90]));
    mendMeasures();
    expect(document.body.getBoundingClientRect().width).toBe(90);
  });
  it('mends a browser that leaves the zoom out, but not the map, which has none', () => {
    root.style.setProperty('--z', '0.9');
    plays(el => (el.tagName === 'I' ? [0, 0, 100, 1] : [10, 20, 100, 100]));
    mendMeasures();
    const r = document.body.getBoundingClientRect();
    expect([r.left, r.top, r.width]).toEqual([9, 18, 90]);
    document.body.innerHTML = '<div class="pl-map"><b></b></div>';
    expect(document.querySelector('b')!.getBoundingClientRect().width).toBe(100);
  });
});
