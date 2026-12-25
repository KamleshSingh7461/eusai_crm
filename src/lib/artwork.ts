// Prepares company artwork (logo, stamp, signature) in the browser: empty margins are trimmed so it uses the
// whole space it's given, and scanned stamps and signatures lose their paper background so they can overlap.
// Used when uploading and again when drawing cards, so files added from the phone app come out the same.

const PAPER = 225; // brighter than this is paper on a scan; ink is well below it

/** Returns a tidied canvas no larger than `max` px on its longer side, or null if the image is blank. */
export function tidyArtwork(img: HTMLImageElement, { removePaper, max }: { removePaper: boolean; max: number }): HTMLCanvasElement | null {
    // work at up to 2000 px so trimming a small mark out of a large sheet still leaves enough detail to print
    const k = Math.min(1, 2000 / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * k)), h = Math.max(1, Math.round(img.naturalHeight * k));
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, w, h);
    const px = ctx.getImageData(0, 0, w, h);
    const d = px.data;

    if (removePaper) {
        for (let i = 0; i < d.length; i += 4) {
            const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
            if (lum > PAPER) d[i + 3] = 0;
            else if (lum > 170) d[i + 3] = Math.min(d[i + 3], Math.round(((PAPER - lum) / 55) * 255));
        }
        ctx.putImageData(px, 0, 0);
    }

    // the CRM always shows artwork on white, so white around the edge is margin whether it's a solid border,
    // see-through, or a white tagline from a dark-background version; white inside the artwork is kept
    const bounds = (skipWhite: boolean) => {
        let x0 = w, y0 = h, x1 = -1, y1 = -1;
        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                const i = (y * w + x) * 4;
                if (d[i + 3] < 16) continue;
                if (skipWhite && d[i] > 246 && d[i + 1] > 246 && d[i + 2] > 246) continue;
                if (x < x0) x0 = x;
                if (x > x1) x1 = x;
                if (y < y0) y0 = y;
                if (y > y1) y1 = y;
            }
        }
        return { x0, y0, x1, y1 };
    };
    let { x0, y0, x1, y1 } = bounds(true);
    if (x1 < 0) ({ x0, y0, x1, y1 } = bounds(false)); // an all-white logo: keep it as it is
    if (x1 < 0) return null;

    const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
    const s = Math.min(1, max / Math.max(cw, ch));
    const out = document.createElement('canvas');
    out.width = Math.max(1, Math.round(cw * s));
    out.height = Math.max(1, Math.round(ch * s));
    const o = out.getContext('2d')!;
    o.imageSmoothingQuality = 'high';
    o.drawImage(c, x0, y0, cw, ch, 0, 0, out.width, out.height);
    return out;
}
