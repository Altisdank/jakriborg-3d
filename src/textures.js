import * as THREE from 'three';

// Cobbles, plaster, lawn, roof tiles and leaves are generated pictures in art/textures; the rest is painted in code. Nothing is copied from anybody's photographs.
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

function picture(name, metres) {
  const t = new THREE.TextureLoader().load(`art/textures/${name}.png`);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.repeat.set(1 / metres, 1 / metres); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
// Roofs and trees get their colour from the house or tree, so these tints (wanted level / mean linear colour of the picture) take the picture's own colour out.
export const TINT = { tile: new THREE.Color(0.5 / 0.535, 0.5 / 0.122, 0.34 / 0.044), leaf: new THREE.Color(0.23 / 0.135, 0.31 / 0.256, 0.17 / 0.031) };

// Setts: rows of stones with jittered joints. Returns height 0..1 and a per-stone random number.
function sett(x, y, rows, cols) {
  const r = Math.floor(y * rows), fy = y * rows - r, off = G[(r * 37) & 4095];
  const X = x * cols + off + (noise(x, y, 16) - 0.5) * 0.25, c = Math.floor(X), fx = X - c;
  const id = G[(r * 101 + (((c % cols) + cols) % cols) * 13) & 4095];
  const e = Math.min(fx, 1 - fx) * 1.3, f = Math.min(fy, 1 - fy);
  return [Math.min(1, Math.max(0, (Math.min(e, f) - 0.05) * 6)), id];
}

export function makeTextures() {
  return {
    cobble: picture('cobble', 2), plaster: picture('plaster', 3), grass: picture('grass', 3), tile: picture('roof', 2.2), leaf: picture('leaves', 1),
    // Relief for roof.png: 8 x 6 tiles, crest in the middle of each tile, joints 0.246 of a row down, the lower end of a tile lies on the next one.
    tileB: paint(256, 2.2, (x, y) => grey((0.5 - 0.5 * Math.cos(x * 8 * Math.PI * 2)) * 0.75 + ((y * 6 + 1 - 0.246) % 1) * 0.25), false),
    plasterB: paint(512, 2.5, (x, y) => { const [h] = sett(x, y, 32, 10); return grey(0.55 + h * 0.25 + (fbm(x, y, 24) - 0.5) * 0.5); }, false),
    asphalt: paint(512, 4, (x, y) => grey(0.4 + (fbm(x, y, 6) - 0.5) * 0.12 + (noise(x, y, 200) - 0.5) * 0.16)),
    wheat: paint(512, 14, (x, y) => { const n = fbm(x, y, 6), m = noise(x, y, 190), r = 0.5 + 0.5 * Math.sin(x * Math.PI * 2 * 24); return [0.7 + n * 0.16 + m * 0.12 - r * 0.05, 0.57 + n * 0.12 + m * 0.1 - r * 0.05, 0.24 + n * 0.08 + m * 0.05]; }),
  };
}
