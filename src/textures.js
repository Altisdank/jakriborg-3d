import * as THREE from 'three';

// Every texture is painted in code, so nothing is copied from anybody's photographs.
export function rng(seed) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const R = rng(7);
const G = Array.from({ length: 4096 }, R);
// Tileable value noise with `n` cells per side.
function noise(x, y, n) {
  const X = x * n, Y = y * n, i = Math.floor(X), j = Math.floor(Y), s = t => t * t * (3 - 2 * t), u = s(X - i), v = s(Y - j);
  const g = (a, b) => G[((((a % n) + n) % n) * 57 + (((b % n) + n) % n) * 131 + n * 17) & 4095];
  return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v;
}
const fbm = (x, y, n) => noise(x, y, n) * 0.5 + noise(x, y, n * 2) * 0.27 + noise(x, y, n * 4) * 0.15 + noise(x, y, n * 8) * 0.08;

function paint(size, metres, fn, colour = true) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const ctx = c.getContext('2d'), im = ctx.createImageData(size, size);
  for (let y = 0, k = 0; y < size; y++) for (let x = 0; x < size; x++, k += 4) {
    const v = fn(x / size, y / size); im.data[k] = v[0] * 255; im.data[k + 1] = v[1] * 255; im.data[k + 2] = v[2] * 255; im.data[k + 3] = 255;
  }
  ctx.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.repeat.set(1 / metres, 1 / metres);
  if (colour) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const grey = v => [v, v, v];

// Setts: rows of stones with jittered joints. Returns height 0..1 and a per-stone random number.
function sett(x, y, rows, cols) {
  const r = Math.floor(y * rows), fy = y * rows - r, off = G[(r * 37) & 4095];
  const X = x * cols + off + (noise(x, y, 16) - 0.5) * 0.25, c = Math.floor(X), fx = X - c;
  const id = G[(r * 101 + (((c % cols) + cols) % cols) * 13) & 4095];
  const e = Math.min(fx, 1 - fx) * 1.3, f = Math.min(fy, 1 - fy);
  return [Math.min(1, Math.max(0, (Math.min(e, f) - 0.05) * 6)), id];
}

export function makeTextures() {
  const cob = (x, y) => { const [h, id] = sett(x, y, 16, 12), n = fbm(x, y, 8); const b = 0.3 + h * (0.24 + id * 0.17) + (n - 0.5) * 0.16; return [b * (1.02 + id * 0.1), b * 0.97, b * (0.94 - id * 0.06)]; };
  const tileH = (x, y) => { const fx = (x * 8) % 1, fy = (y * 6) % 1; return [0.5 + 0.5 * Math.sin(fx * Math.PI * 2), fy]; };
  return {
    cobble: paint(1024, 2.4, cob), cobbleB: paint(512, 2.4, (x, y) => grey(sett(x, y, 16, 12)[0]), false),
    tile: paint(512, 2.2, (x, y) => {
      const [s, fy] = tileH(x, y), id = G[(Math.floor(x * 8) * 31 + Math.floor(y * 6) * 87) & 4095];
      return grey((0.62 + s * 0.3) * (fy < 0.1 ? 0.55 : 1) * (0.86 + id * 0.2) * (0.86 + fbm(x, y, 4) * 0.28));
    }),
    tileB: paint(256, 2.2, (x, y) => { const [s, fy] = tileH(x, y); return grey(s * 0.75 + (1 - fy) * 0.25); }, false),
    plaster: paint(512, 5, (x, y) => grey(0.86 + (fbm(x, y, 4) - 0.5) * 0.2 + (fbm(x, y, 32) - 0.5) * 0.1)),
    plasterB: paint(512, 2.5, (x, y) => { const [h] = sett(x, y, 32, 10); return grey(0.55 + h * 0.25 + (fbm(x, y, 24) - 0.5) * 0.5); }, false),
    asphalt: paint(512, 4, (x, y) => grey(0.4 + (fbm(x, y, 6) - 0.5) * 0.12 + (noise(x, y, 200) - 0.5) * 0.16)),
    grass: paint(512, 7, (x, y) => { const n = fbm(x, y, 5), m = noise(x, y, 160); return [0.27 + n * 0.12 + m * 0.07, 0.39 + n * 0.12 + m * 0.1, 0.14 + n * 0.05 + m * 0.04]; }),
    wheat: paint(512, 14, (x, y) => { const n = fbm(x, y, 6), m = noise(x, y, 190), r = 0.5 + 0.5 * Math.sin(x * Math.PI * 2 * 24); return [0.7 + n * 0.16 + m * 0.12 - r * 0.05, 0.57 + n * 0.12 + m * 0.1 - r * 0.05, 0.24 + n * 0.08 + m * 0.05]; }),
  };
}

export function leafTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), r = rng(3);
  for (let i = 0; i < 90; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * 52, l = 55 + r() * 40;
    x.fillStyle = `hsl(0 0% ${l}%)`; x.save(); x.translate(64 + Math.cos(a) * d, 64 + Math.sin(a) * d); x.rotate(r() * 6.283);
    x.beginPath(); x.ellipse(0, 0, 9, 4.5, 0, 0, 6.283); x.fill(); x.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
