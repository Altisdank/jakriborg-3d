import * as THREE from 'three';
import { rng } from './textures.js';

const PITCH = Math.tan(THREE.MathUtils.degToRad(57));
const PALETTE = [0xf1ece0, 0xeadfc6, 0xe0cb9c, 0xd9b466, 0xa35a4a, 0x8f4a42, 0xe3cb94, 0xa9b8bd, 0xb8c4ad, 0xd9b089, 0xf3efe6, 0xcdbb95];
const ORANGE = [0xc9562b, 0xd0602f, 0xbd4d28], BROWN = [0x5e3129, 0x6b3428, 0x7c3a2a];
export const pick = (a, r) => a[Math.floor(r() * a.length)];

// Collects quads and triangles for one material.
export class Geo {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; }
  tri(pts, n, uv, col) {
    const [a, b, c] = pts, x = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), y = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), z = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const o = x * n[0] + y * n[1] + z * n[2] < 0 ? [0, 2, 1] : [0, 1, 2]; // wind the face towards its normal
    for (const i of o) { this.p.push(...pts[i]); this.n.push(...n); this.u.push(...uv[i]); this.c.push(col.r, col.g, col.b); }
  }
  quad(a, b, c, d, n, uv, col) { this.tri([a, b, c], n, [uv[0], uv[1], uv[2]], col); this.tri([a, c, d], n, [uv[0], uv[2], uv[3]], col); }
  // Box with centre (x,y,z), half sizes along the unit axes a (ax,az), up, and b = a turned 90 degrees.
  box(x, y, z, ax, az, ha, hy, hb, col) {
    const bx = -az, bz = ax, P = (s, t, v) => [x + ax * s * ha + bx * v * hb, y + t * hy, z + az * s * ha + bz * v * hb];
    const f = (a, b, c, d, n, w, h) => this.quad(a, b, c, d, n, [[0, 0], [w, 0], [w, h], [0, h]], col);
    for (const s of [-1, 1]) {
      f(P(s, -1, -1), P(s, -1, 1), P(s, 1, 1), P(s, 1, -1), [ax * s, 0, az * s], 2 * hb, 2 * hy);
      f(P(-1, -1, s), P(1, -1, s), P(1, 1, s), P(-1, 1, s), [bx * s, 0, bz * s], 2 * ha, 2 * hy);
      f(P(-1, s, -1), P(1, s, -1), P(1, s, 1), P(-1, s, 1), [0, s, 0], 2 * ha, 2 * hb);
    }
  }
  mesh(mat, shadow = true) {
    const g = new THREE.BufferGeometry();
    for (const [k, v, s] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, s));
    const m = new THREE.Mesh(g, mat); m.castShadow = shadow; m.receiveShadow = true; return m;
  }
}

export class Builder {
  constructor() { this.wall = new Geo(); this.roof = new Geo(); this.trim = new Geo(); this.windows = {}; this.solid = []; this.lamps = []; this.houses = 0; }

  win(kind, x, y, z, nx, nz, w, h) { (this.windows[kind] ??= []).push([x, y, z, nx, nz, w, h]); }

  // One gabled house. (rx,rz) = ridge direction, w = gable width, d = depth along the ridge, h = eaves height.
  house(o) {
    const { x, z, rx, rz, w, d, h, base = 0, wall, roof, frame = 'white', shop = false, seed = 1, small = false, open = [], over = 0.28, tan: TAN = PITCH, face } = o;
    const r = rng(seed), ax = -rz, az = rx, W = w / 2, D = d / 2, top = base + h + W * TAN, C = new THREE.Color(wall), T = new THREE.Color(roof);
    const P = (s, y, t) => [x + ax * s + rx * t, y, z + az * s + rz * t];
    const plinth = new THREE.Color(0x85827b), band = C.clone().lerp(new THREE.Color(0xffffff), 0.35), barge = new THREE.Color(small ? 0x3b3a35 : 0x7a3527), edge = new THREE.Color(face?.edge ?? barge);
    for (const s of [-1, 1]) {
      this.wall.quad(P(-W, base, D * s), P(W, base, D * s), P(W, base + h, D * s), P(-W, base + h, D * s), [rx * s, 0, rz * s], [[0, base], [w, base], [w, base + h], [0, base + h]], C);
      this.wall.tri([P(-W, base + h, D * s), P(W, base + h, D * s), P(0, top, D * s)], [rx * s, 0, rz * s], [[0, base + h], [w, base + h], [W, top]], C);
      this.wall.quad(P(W * s, base, -D), P(W * s, base, D), P(W * s, base + h, D), P(W * s, base + h, -D), [ax * s, 0, az * s], [[0, base], [d, base], [d, base + h], [0, base + h]], C);
      // Roof slope with a small overhang, plus the board along the gable edge.
      const e = over, E = D + (small ? 0.12 : 0.16), sl = Math.hypot(W + e, (W + e) * TAN), c = 1 / Math.hypot(1, TAN), n = [ax * s * TAN * c, c, az * s * TAN * c], lift = 0.12;
      this.roof.quad(P((W + e) * s, base + h - e * TAN + lift, -E), P((W + e) * s, base + h - e * TAN + lift, E), P(0, top + lift, E), P(0, top + lift, -E), n, [[0, 0], [2 * E, 0], [2 * E, sl], [0, sl]], T);
      this.roof.quad(P((W + e) * s, base + h - e * TAN - 0.02, -E), P((W + e) * s, base + h - e * TAN - 0.02, E), P(0, top - 0.02, E), P(0, top - 0.02, -E), n.map(v => -v), [[0, 0], [2 * E, 0], [2 * E, sl], [0, sl]], barge);
      for (const g of [-1, 1]) this.trim.quad(P((W + e) * s, base + h - e * TAN + lift, E * g), P((W + e) * s, base + h - e * TAN - 0.12, E * g), P(0, top - 0.12, E * g), P(0, top + lift, E * g), [rx * g, 0, rz * g], [[0, 0], [0, .2], [sl, .2], [sl, 0]], edge);
      if (!small) { // gutter and downpipes
        this.trim.box(...P((W + e + 0.05) * s, base + h - e * TAN + 0.08, 0), rx, rz, D, 0.06, 0.07, barge);
        for (const g of [-1, 1]) if (base === 0) this.trim.box(...P((W + 0.07) * s, h / 2, (D - 0.14) * g), rx, rz, 0.05, h / 2, 0.05, barge);
      }
    }
    if (base === 0) { this.houses++; this.solid.push({ x, z, rx, rz, W, D }); }
    if (small) return;
    if (base === 0) { const y = (face?.plinth ?? 0.5) / 2; this.trim.box(x, y, z, ax, az, W + 0.05, y, D + 0.05, face ? new THREE.Color(0x5b5e61) : plinth); }
    for (const s of [-1, 1]) if (!face) this.trim.box(...P(0, base + h, D * s), ax, az, W + 0.02, 0.09, 0.07, band); // string course at the eaves
    // Windows. Storeys are 3 m; the gable carries on upwards until it gets too narrow.
    const arch = r() < 0.55, W1 = 1.0, H1 = 1.55, side = D * 2 > 3;
    const F = 3.05, wallF = Math.max(1, Math.round(h / F));
    if (face) for (const s of [-1, 1]) { // a front copied from a photograph: rows of [kind, height, width, height, positions]
      for (const [kind, y, ww, hh, us] of face.rows) for (const u of us) { const q = P(-u, y, (D + (y < face.plinth ? 0.085 : 0.035)) * s); this.win(kind, q[0], q[1], q[2], rx * s, rz * s, ww, hh); }
      for (const y of face.bands) this.trim.box(...P(0, y, D * s), ax, az, y < base + h ? W : (top - y) / TAN, 0.09, 0.07, new THREE.Color(face.band));
      if (face.edge) for (const g of [-1, 1]) this.trim.box(...P((W - 0.2) * g, (h + face.plinth) / 2, D * s), ax, az, 0.2, (h - face.plinth) / 2, 0.05, new THREE.Color(face.edge));
      if (face.steps !== undefined && s === 1) {
        const n = 9, q = P(-face.steps, 0, D + 1.6);
        for (let i = 0; i < n; i++) { const deep = 0.7 + (n - i) * 0.28; this.trim.box(...P(-face.steps, face.plinth * (i + 0.5) / n, D + deep / 2), ax, az, 1.3, face.plinth / n / 2, deep / 2, plinth); }
        this.solid.push({ x: q[0], z: q[2], rx, rz, W: 1.3, D: 1.6 });
      }
    }
    for (const s of face ? [] : [-1, 1]) {
      const at = (kind, u, y, ww, hh) => { const q = P(u, y, (D + 0.035) * s); this.win(kind, q[0], q[1], q[2], rx * s, rz * s, ww, hh); };
      const half = y => (y < base + h ? W : (top - y) / TAN);
      for (let f = 0; base + f * F + 2.4 < top; f++) {
        const y = base + f * F + 1.85, room = half(y + H1 / 2 + 0.25) - 0.55;
        if (f === 0 && base === 0) {
          const n = Math.max(1, Math.floor((w - 1) / (shop ? 2.6 : 2.1))), dw = shop ? 1.75 : W1, step = (w - 0.8) / n, door = Math.floor(r() * n);
          for (let i = 0; i < n; i++) {
            const u = (i - (n - 1) / 2) * step;
            if (i === door) at('door_' + pick(['green', 'red', 'brown'], r), u, 1.32, 1.12, 2.35);
            else at((shop ? 'shop_' : arch ? 'arch_' : 'rect_') + frame, u, shop ? 1.75 : 1.75, dw, shop ? 2.2 : H1);
          }
          if (shop && r() < 0.7) this.lamps.push([...P((r() < 0.5 ? -1 : 1) * (W - 0.35), 3.1, D * s), rx * s, rz * s]);
          continue;
        }
        if (room < 0.4) { if (half(y) > 0.75) at('rect_' + frame, 0, y - 0.2, 0.55, 0.8); break; }
        const n = Math.max(1, Math.min(6, Math.floor((2 * room) / 1.85) + (room > 0.95 ? 1 : 0))), gap = n > 1 ? Math.min(2.2, (2 * room - W1) / (n - 1)) : 0;
        if (gap && gap < 1.25) { at((arch ? 'arch_' : 'rect_') + frame, 0, y, W1, H1); continue; }
        for (let i = 0; i < n; i++) at((arch ? 'arch_' : 'rect_') + frame, (i - (n - 1) / 2) * gap, y, W1, H1);
      }
      if (!side || !(open.includes(s) || o.eaves)) continue;
      const n = Math.floor((d - 1.2) / 2.6), door = o.eaves ? Math.floor(r() * n) : -1;
      for (let f = 0; f < wallF; f++) for (let i = 0; i < n; i++) {
        const q = P((W + 0.035) * s, f === 0 && i === door ? 1.32 : base + f * F + 1.8, (i - (n - 1) / 2) * 2.6);
        if (f === 0 && i === door) this.win('door_red', ...q, ax * s, az * s, 1.12, 2.35);
        else this.win((arch ? 'arch_' : 'rect_') + frame, ...q, ax * s, az * s, W1, Math.min(H1, h - 1));
      }
    }
    // Chimney near the ridge, and dormers on the low houses.
    const t = (r() - 0.5) * d * 0.6, k = 0.8 * (r() < 0.5 ? -1 : 1);
    this.trim.box(...P(k, top + 0.1, t), rx, rz, 0.45, 1.05, 0.32, new THREE.Color(0x9a4a35));
    this.trim.box(...P(k, top + 1.2, t), rx, rz, 0.53, 0.07, 0.4, new THREE.Color(0x4a4643));
    if (o.eaves) for (const s of [-1, 1]) for (let q = -D + 2; q < D - 1.4; q += 3.4) {
      const run = 2.3, c = P((W - run / 2 - 0.25) * s, 0, q);
      this.house({ x: c[0], z: c[2], rx: ax, rz: az, w: 1.75, d: run, base: base + h, h: 1.75, wall, roof, small: true, over: 0.14 });
      const f = P((W - 0.25 + 0.035) * s, base + h + 1.0, q); this.win('rect_' + frame, ...f, ax * s, az * s, 1.0, 1.25);
    }
  }

  // Turn one map outline into houses. Wide blocks become a row of gables, as in the real town.
  // `street` is the direction of the main street outside, when there is one: the gables turn towards it.
  footprint(b, special = {}, street = null) {
    const p = b.p, r = rng(b.id & 0xffffff);
    let best = 0, ux = 1, uz = 0;
    for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length], dx = q[0] - p[i][0], dz = q[1] - p[i][1], l = Math.hypot(dx, dz); if (special.facesSouth && Math.abs(dz) > Math.abs(dx)) continue; if (l > best) { best = l; ux = dx / l; uz = dz / l; } }
    if (street && Math.abs(ux * street[0] + uz * street[1]) < 0.7) [ux, uz] = [-uz, ux];
    if (ux < 0) { ux = -ux; uz = -uz; } // left to right as seen from the south
    const vx = -uz, vz = ux, U = p.map(q => q[0] * ux + q[1] * uz), V = p.map(q => q[0] * vx + q[1] * vz);
    const u0 = Math.min(...U), u1 = Math.max(...U), v0 = Math.min(...V), v1 = Math.max(...V), L = u1 - u0, S = v1 - v0;
    let area = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; area += p[i][0] * q[1] - q[0] * p[i][1]; } area = Math.abs(area) / 2;
    const put = (u, v, o) => this.house({ x: ux * u + vx * v, z: uz * u + vz * v, seed: b.id % 99991 + Math.round(u * 7), ...o });
    const mu = (u0 + u1) / 2, mv = (v0 + v1) / 2, base = b.layer > 0 ? 3.3 : 0;
    const roof = pick(special.roof ?? (mu * ux + mv * vx < -40 || r() < 0.45 ? ORANGE : BROWN), r);
    if (S < 1.2) return;
    if (area < 45 && !b.no) return put(mu, mv, { rx: ux, rz: uz, w: S, d: L, base, h: base ? 2.6 : 2.3, wall: base ? pick([0xf1ece0, 0xb0483a, 0xe0ae45], r) : pick([0x39403a, 0x8f3a2e, 0x4a4038], r), roof, small: !base });
    if (area < 45) return put(mu, mv, { rx: ux, rz: uz, w: S, d: L, h: 3, wall: pick(PALETTE, r), roof, open: [-1, 1] });
    if ((b.st && area < 260) || (area < 190 && !special.widths)) {
      const low = b.st === 'Södra Tvärvägen' || b.st === 'Södra Murvägen', col = low ? pick([0xdcb566, 0xdfbf78, 0xeadfc6], r) : b.colour === 'yellow' ? 0xdcb566 : pick(PALETTE, r);
      const frame = low ? 'red' : pick(['white', 'white', 'green', 'red'], r);
      if (low) return put(mu, mv, { rx: L > S * 1.25 ? vx : ux, rz: L > S * 1.25 ? vz : uz, w: L > S * 1.25 ? L : S, d: L > S * 1.25 ? S : L, h: 3.1, wall: col, roof: pick(ORANGE, r), frame, eaves: true });
      return put(mu, mv, { rx: ux, rz: uz, w: S, d: L, h: 5.4 + Math.floor(r() * 2) * 0.7, wall: col, roof, frame, open: [-1, 1] });
    }
    // Row of gables: cut the block across its length and measure how deep the outline is in each slice.
    const depth = u => { const hit = []; for (let i = 0; i < p.length; i++) { const j = (i + 1) % p.length; if ((U[i] <= u) !== (U[j] <= u)) hit.push(V[i] + (u - U[i]) / (U[j] - U[i]) * (V[j] - V[i])); } return [Math.min(...hit), Math.max(...hit)]; };
    let widths = special.widths;
    if (!widths) { widths = []; let left = L; while (left > 13.5) { const w = 7.8 + r() * 4.4; widths.push(w); left -= w; } widths.push(left); }
    const k = L / widths.reduce((a, c) => a + c, 0); let u = u0, prev = -1;
    widths.forEach((w0, i) => {
      const w = w0 * k, a = [0.2, 0.5, 0.8].map(f => depth(u + w * f)), f = Math.max(...a.map(q => q[0])), g = Math.min(...a.map(q => q[1]));
      let c; do c = Math.floor(r() * PALETTE.length); while (c === prev); prev = c;
      if (g - f > 2) put(u + w / 2, (f + g) / 2, { rx: vx, rz: vz, w, d: g - f, base, h: special.h?.[i] ?? pick([6.4, 7.2, 9.3, 9.6, 8.6], r), wall: b.colour && b.colour[0] === '#' ? 0x9c4a52 : special.colours?.[i] ?? pick(special.palette ?? [PALETTE[c]], r), roof: pick(special.roof ?? (r() < 0.5 ? ORANGE : BROWN), r), frame: r() < 0.6 ? 'white' : 'green', shop: true, face: special.faces?.[i], tan: special.tan?.[i], open: [i === 0 ? 1 : 0, i === widths.length - 1 ? -1 : 0] });
      u += w;
    });
  }
}

// Window and door pictures: colour plus a map that makes only the panes shiny.
export function openingMaterials() {
  const frames = { white: '#f2efe6', green: '#24473b', red: '#8e2a22', brown: '#5a3524', maroon: '#5b2a2c', grey: '#4a5257' }, out = {};
  const make = (kind, col) => {
    const N = 256, c = document.createElement('canvas'), m = document.createElement('canvas'); c.width = c.height = m.width = m.height = N;
    const x = c.getContext('2d'), y = m.getContext('2d'), arched = kind === 'arch' || kind === 'shop' || kind === 'door', rise = kind === 'shop' ? 60 : 26;
    const shape = (g, i) => { g.beginPath(); if (kind === 'round') return g.arc(N / 2, N / 2, N / 2 - i, 0, 7); g.moveTo(i, N - i); g.lineTo(i, arched ? rise + i * 0.4 : i); if (arched) g.quadraticCurveTo(N / 2, -rise + i * 1.7, N - i, rise + i * 0.4); else g.lineTo(N - i, i); g.lineTo(N - i, N - i); g.closePath(); };
    shape(x, 0); x.fillStyle = kind === 'door' ? '#cfc6b4' : '#d9d2c2'; x.fill(); // reveal
    shape(x, 13); x.fillStyle = '#4b463f'; x.fill(); // shadow in the reveal
    shape(x, 19); x.fillStyle = col; x.fill();
    y.fillStyle = 'rgb(0,200,0)'; y.fillRect(0, 0, N, N);
    const pane = (a, b, w, h) => {
      x.save(); y.save(); shape(x, 30); x.clip(); shape(y, 30); y.clip();
      const g = x.createLinearGradient(0, b, 0, b + h); g.addColorStop(0, '#41505a'); g.addColorStop(1, '#181d20'); x.fillStyle = g; x.fillRect(a, b, w, h);
      y.fillStyle = 'rgb(0,22,130)'; y.fillRect(a, b, w, h); x.restore(); y.restore();
    };
    if (kind === 'door') {
      pane(40, 30, 80, 60); pane(136, 30, 80, 60);
      x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 4; for (const a of [44, 140]) for (const b of [108, 176]) x.strokeRect(a, b, 72, 54);
      x.fillStyle = '#c9a552'; x.beginPath(); x.arc(133, 168, 5, 0, 7); x.fill();
    } else { const cols = kind === 'shop' || kind === 'tall' ? 4 : 2, rows = kind === 'shop' || kind === 'tall' ? 4 : 3, a = 30, s = (N - 60) / cols, t = (N - 60) / rows; for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) pane(a + i * s + 4, a + j * t + 4, s - 8, t - 8); }
    const map = new THREE.CanvasTexture(c), rm = new THREE.CanvasTexture(m); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = rm.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map, roughnessMap: rm, metalnessMap: rm, roughness: 1, metalness: 1, alphaTest: 0.5 });
  };
  return name => { const [kind, f] = name.split('_'); return out[name] ??= make(kind, frames[f]); };
}
