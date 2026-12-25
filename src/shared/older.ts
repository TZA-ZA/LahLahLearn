/* iPads from 2014 and 2015 are still in many families and schools. They stay on iPadOS 15, so what their browser lacks is
   filled in here. The build does the rest: older syntax (vite.config.ts) and colours worked out (tools/plain-colours.ts). */
type Draw = CanvasRenderingContext2D & { roundRect?: unknown };
const pen = globalThis.CanvasRenderingContext2D?.prototype as Draw | undefined;
if (pen && !pen.roundRect)
  pen.roundRect = function (this: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
    const k = Math.max(0, Math.min(r, w / 2, h / 2));
    this.moveTo(x + k, y);
    this.arcTo(x + w, y, x + w, y + h, k);
    this.arcTo(x + w, y + h, x, y + h, k);
    this.arcTo(x, y + h, x, y, k);
    this.arcTo(x, y, x + w, y, k);
    this.closePath();
  };

/** This browser cannot mix colours, so it always gets the light look, whose colours the build has worked out. */
export const LIGHT_ONLY = typeof CSS !== 'undefined' && !CSS.supports?.('color', 'color-mix(in srgb, red, red)');
if (LIGHT_ONLY && typeof document !== 'undefined') document.documentElement.dataset.theme = 'light';
