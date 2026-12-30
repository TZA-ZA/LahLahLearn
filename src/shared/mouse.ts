/* On laptops the whole app is shown a little smaller (html { zoom: 0.9 }). The mouse is reported in real pixels, but a length
   written into a style is made smaller with the rest. Whatever follows the mouse has to be told so, or it lags behind. */

/** Firefox before 2024 does not know `zoom`, so there nothing is made smaller. */
const ZOOMS = !globalThis.CSS?.supports || CSS.supports('zoom', '0.9');
/** How much smaller everything is shown: 0.9 on a laptop, 1 on a phone. */
export function shrink(): number {
  if (!ZOOMS) return 1;
  return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--z')) || 1;
}

/** Where the mouse or a finger is inside an element, in the pixels that styles use. */
export function spotIn(e: { clientX: number; clientY: number }, box: { left: number; top: number }): { x: number; y: number } {
  const z = shrink();
  return { x: (e.clientX - box.left) / z, y: (e.clientY - box.top) / z };
}

/* Safari and older Chrome measure a box as if the page were not made smaller. Then a line is drawn beside the pen and a press
   lands next to the finger. This asks the browser once, and gives the measures in the pixels of the mouse if they are not. */
const own = (el: Element): number => (el.closest('.pl-map') ? 1 : shrink());
const grown = (r: DOMRect, z: number): DOMRect => (z === 1 ? r : new DOMRect(r.x * z, r.y * z, r.width * z, r.height * z));

/** True when the browser leaves the zoom out. */
export function measuresWithoutZoom(): boolean {
  if (!ZOOMS) return false;
  const half = document.createElement('div'),
    i = document.createElement('i');
  half.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;zoom:0.5';
  i.style.cssText = 'display:block;width:100px;height:1px';
  half.append(i);
  document.documentElement.append(half);
  const w = i.getBoundingClientRect().width;
  half.remove();
  // 50 (or 45 on a laptop) is what is on the screen, 100 is the size in the styles
  return w > 75;
}
let mended = false;
export function mendMeasures(): void {
  if (mended || !measuresWithoutZoom()) return;
  mended = true;
  const one = Element.prototype.getBoundingClientRect,
    many = Element.prototype.getClientRects,
    text = Range.prototype.getBoundingClientRect;
  Element.prototype.getBoundingClientRect = function (this: Element) {
    return grown(one.call(this), own(this));
  };
  Element.prototype.getClientRects = function (this: Element) {
    const z = own(this);
    return Array.from(many.call(this), r => grown(r, z)) as unknown as DOMRectList;
  };
  Range.prototype.getBoundingClientRect = function (this: Range) {
    return grown(text.call(this), shrink());
  };
}

/** The mouse becomes the tip of the pen: a round spot, as big as the line and in its colour, with its middle where the line starts. */
export function penCursor(size: number, colour: string): string {
  const r = Math.min(44, Math.max(3, size / 2)),
    d = 2 * Math.ceil(r + 2) + 1,
    cv = document.createElement('canvas'),
    g = cv.getContext('2d');
  cv.width = cv.height = d;
  if (!g) return 'crosshair';
  for (const [radius, paint, width] of [
    [r, colour, 0],
    [r + 0.6, '#1d2a3a', 1.2],
    [r - 0.6, '#ffffff', 1],
  ] as const) {
    g.beginPath();
    g.arc(d / 2, d / 2, Math.max(1, radius), 0, 7);
    if (width) {
      g.lineWidth = width;
      g.strokeStyle = paint;
      g.stroke();
    } else {
      g.fillStyle = paint;
      g.fill();
    }
  }
  const middle = Math.floor(d / 2);
  return `url("${cv.toDataURL()}") ${middle} ${middle}, crosshair`;
}
