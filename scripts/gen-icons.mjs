// Generates the PWA PNG icons, apple-touch-icon, favicon.svg and og-image.png
// with no dependencies (tiny rasterizer + PNG encoder). Run: npm run icons
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const OUT = new URL('../public/', import.meta.url);
mkdirSync(OUT, { recursive: true });

const CORAL = [255, 106, 85];
const PAPER = [242, 241, 236];
const INK = [28, 30, 33];
const WHITE = [255, 255, 255];
const PALETTE = [[255, 106, 85], [247, 169, 40], [127, 203, 59], [30, 198, 160], [47, 168, 245], [60, 99, 240], [242, 90, 168]];

// ---------- PNG encoding ----------
const CRC = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function encodePNG(w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------- shapes (signed distance, coordinates in px) ----------
const roundRect = (x, y, w, h, r) => (px, py) => {
  const qx = Math.abs(px - (x + w / 2)) - (w / 2 - r);
  const qy = Math.abs(py - (y + h / 2)) - (h / 2 - r);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
};
const segment = (ax, ay, bx, by, r) => (px, py) => {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy)) - r;
};
const union = (...fs) => (px, py) => Math.min(...fs.map((f) => f(px, py)));

function render(w, h, layers, bg = null) {
  const px = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let [r, g, b, a] = bg ? [...bg, 1] : [0, 0, 0, 0];
      for (const { shape, color } of layers) {
        const d = shape(x + 0.5, y + 0.5);
        const cov = Math.max(0, Math.min(1, 0.5 - d)); // 1px anti-aliasing
        if (cov <= 0) continue;
        const outA = cov + a * (1 - cov);
        r = (color[0] * cov + r * a * (1 - cov)) / outA;
        g = (color[1] * cov + g * a * (1 - cov)) / outA;
        b = (color[2] * cov + b * a * (1 - cov)) / outA;
        a = outA;
      }
      const i = (y * w + x) * 4;
      px[i] = Math.round(r); px[i + 1] = Math.round(g); px[i + 2] = Math.round(b); px[i + 3] = Math.round(a * 255);
    }
  }
  return encodePNG(w, h, px);
}

// The mark: a bold check inside a tile, in a 100-unit design space.
function check(s, ox = 0, oy = 0, k = 1) {
  const p = (v) => v * k * s / 100;
  return union(
    segment(ox + p(28), oy + p(52), ox + p(44), oy + p(68), p(8)),
    segment(ox + p(44), oy + p(68), ox + p(73), oy + p(36), p(8)),
  );
}
function icon(size, { maskable = false } = {}) {
  if (maskable) {
    const k = 0.7, off = (size * (1 - k)) / 2;
    return render(size, size, [{ shape: check(size, off, off, k), color: WHITE }], CORAL);
  }
  const pad = size * 0.04;
  return render(size, size, [
    { shape: roundRect(pad, pad, size - 2 * pad, size - 2 * pad, size * 0.24), color: CORAL },
    { shape: check(size), color: WHITE },
  ]);
}

writeFileSync(new URL('pwa-192.png', OUT), icon(192));
writeFileSync(new URL('pwa-512.png', OUT), icon(512));
writeFileSync(new URL('pwa-maskable-512.png', OUT), icon(512, { maskable: true }));
writeFileSync(new URL('apple-touch-icon.png', OUT), render(180, 180, [{ shape: check(180, 18, 18, 0.8), color: WHITE }], CORAL));

writeFileSync(
  new URL('favicon.svg', OUT),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect x="4" y="4" width="92" height="92" rx="24" fill="#FF6A55"/><path d="M28 52 44 68 73 36" fill="none" stroke="#fff" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/></svg>\n`,
);

// Open Graph image: the mark plus a heatmap of habit colors on paper.
{
  const W = 1200, H = 630;
  const layers = [
    { shape: roundRect(110, 175, 280, 280, 68), color: CORAL },
    { shape: check(280, 110, 175), color: WHITE },
  ];
  const cell = 40, gap = 10, x0 = 470, y0 = 140;
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let c = 0; c < 13; c++) {
    for (let r = 0; r < 7; r++) {
      const on = rnd() < 0.25 + (c / 13) * 0.65;
      const color = on ? PALETTE[r % PALETTE.length] : [226, 224, 216];
      layers.push({ shape: roundRect(x0 + c * (cell + gap), y0 + r * (cell + gap), cell, cell, 11), color });
    }
  }
  layers.push({ shape: roundRect(110, 500, 980, 8, 4), color: INK });
  writeFileSync(new URL('og-image.png', OUT), render(W, H, layers, PAPER));
}

console.log('icons written to public/');
