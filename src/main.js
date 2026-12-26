import * as THREE from 'three';
import map from './map.js';
import { makeTextures, TINT, rng } from './textures.js';
import { Builder, Geo, openingMaterials } from './houses.js';

const canvas = document.querySelector('canvas'), $ = s => document.querySelector(s);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.02;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, 0.18, 1800);
scene.fog = new THREE.Fog(0xbfd6e8, 220, 1300);
const T = makeTextures(), std = o => new THREE.MeshStandardMaterial({ roughness: 0.92, ...o });

// Sky, also used for the light in shadows and the reflections in the windows.
const SUN = new THREE.Vector3(-0.52, 0.62, 0.6).normalize();
const sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 20), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { sun: { value: SUN } },
  vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `varying vec3 d; uniform vec3 sun;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
    float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
    float fb(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+7.; a*=.5; } return s; }
    void main(){ vec3 v=normalize(d); float y=max(v.y,0.);
      vec3 c=mix(vec3(.52,.68,.82), vec3(.055,.17,.46), pow(y,.5));
      if(v.y>.01){ vec2 p=v.xz/(v.y+.12)*1.5; float k=smoothstep(.52,.82,fb(p*vec2(1.,1.7)))*smoothstep(.02,.22,v.y); c=mix(c, vec3(.96,.97,.99), k*.8); }
      float s=max(dot(v,sun),0.); c+=vec3(1.,.9,.7)*(pow(s,900.)*4.+pow(s,14.)*.16);
      if(v.y<0.) c=mix(c, vec3(.42,.42,.32), smoothstep(.06,.35,-v.y));
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
}));
const envScene = new THREE.Scene(); envScene.add(sky);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(envScene, 0, 1, 1600).texture; scene.environmentIntensity = 1.25;
scene.add(sky);
const sun = new THREE.DirectionalLight(0xfff0d6, 3.6); sun.castShadow = true; sun.shadow.mapSize.set(3072, 3072); sun.shadow.normalBias = 0.06; sun.shadow.bias = -0.0003;
Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 1, far: 330 });
scene.add(sun, sun.target);

// Houses
const WARM = [0xe6d2a4, 0xd9b466, 0xd9b089, 0xa35a4a, 0xf1ece0, 0xe0cb9c, 0xeadfc6]; // the row towards the field
const B = new Builder();
// The red, cream and white houses on the square. Widths come from the map outline, everything else is measured in a photograph.
const SPECIAL = { 53067418: {
  facesSouth: true, widths: [15.2, 12.2, 6.8], colours: [0xa85a47, 0xe6d6ab, 0xefece2], h: [9.6, 9.9, 8.7], tan: [1.6, 1.8, 1.65], roof: [0x6b3024],
  faces: [
    { plinth: 1.8, edge: 0xeeeae0, band: 0xeeeae0, bands: [9.6, 12.6, 15.5, 18.4], steps: 5.5, rows: [
      ['rect_grey', 0.75, 1.1, 0.8, [-5.6, -2.9, -0.6, 1.6]], ['shop_white', 3.9, 3, 2.5, [-5.35, -1.95, 1.4]], ['door_white', 3.2, 1.9, 2.8, [5.5]],
      ['arch_white', 7.1, 1.1, 1.95, [-6.1, -4.45, -1.3, 0.5, 2.4, 4.3, 6.1]], ['rect_white', 10.9, 1.05, 1.5, [-4.3, -1.2, 0.6, 2.4, 4.3]], ['rect_white', 13.9, 1.05, 1.5, [-2.5, -0.95, 0.75, 2.5]], ['rect_white', 16.8, 1.05, 1.45, [-0.85, 0.85]]] },
    { plinth: 2.0, band: 0xf0e6c6, bands: [5.8, 9.6, 12.8, 16.3], rows: [
      ['rect_grey', 0.8, 1, 0.7, [-4.6, -1.6, 1.4, 4.4]], ['tall_maroon', 3.75, 2, 2.7, [-4.25, -1.45, 1.35, 4.15]], ['rect_maroon', 7.6, 0.95, 1.75, [-4.8, -3.2, -1.6, 0, 1.6, 3.2, 4.8]],
      ['rect_maroon', 11, 0.95, 1.7, [-2.4, -0.8, 0.8, 2.4]], ['rect_maroon', 14.4, 0.95, 1.7, [-0.8, 0.8]], ['rect_maroon', 17.8, 0.55, 1.3, [0]]] },
    { plinth: 1.8, band: 0xf7f5ee, bands: [5.3, 8.7], rows: [
      ['rect_grey', 0.75, 0.9, 0.7, [-1.6, 1.6]], ['arch_grey', 3.5, 0.75, 1.9, [-2.3, -1.15, 0, 1.15, 2.3]], ['arch_grey', 6.8, 0.75, 1.6, [-2.3, -1.15, 0, 1.15, 2.3]], ['arch_grey', 9.9, 0.75, 1.6, [-1.15, 0, 1.15]], ['round_grey', 12.2, 0.6, 0.6, [0]]] }] }, 53066241: { palette: WARM } };
const mainStreet = map.roads.filter(r => r.name === 'Köpmannagatan' && r.kind === 'living_street').flatMap(r => r.p.slice(1).map((q, i) => [r.p[i], q]));
function streetAt(b) { // direction of the main street if it passes within 26 m of the middle of the block
  const x = b.p.reduce((a, q) => a + q[0], 0) / b.p.length, z = b.p.reduce((a, q) => a + q[1], 0) / b.p.length; let best = 26, dir = null;
  for (const [a, c] of mainStreet) { const vx = c[0] - a[0], vz = c[1] - a[1], l = Math.hypot(vx, vz), t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (z - a[1]) * vz) / (l * l))), d = Math.hypot(a[0] + vx * t - x, a[1] + vz * t - z); if (d < best) { best = d; dir = [vx / l, vz / l]; } }
  return dir;
}
for (const b of map.buildings) B.footprint(b, SPECIAL[b.id], SPECIAL[b.id]?.facesSouth ? null : streetAt(b));
for (const [geo, mat] of [
  [B.wall, std({ map: T.plaster, bumpMap: T.plasterB, bumpScale: 1.2, vertexColors: true })],
  [B.roof, std({ map: T.tile, color: TINT.tile, bumpMap: T.tileB, bumpScale: 5, vertexColors: true, roughness: 0.78 })],
  [B.trim, std({ vertexColors: true })]]) scene.add(geo.mesh(mat));
const openings = openingMaterials(), plane = new THREE.PlaneGeometry(1, 1), M = new THREE.Matrix4();
for (const [kind, list] of Object.entries(B.windows)) {
  const im = new THREE.InstancedMesh(plane, openings(kind), list.length); im.receiveShadow = true;
  list.forEach(([x, y, z, nx, nz, w, h], i) => im.setMatrixAt(i, M.makeBasis(new THREE.Vector3(nz * w, 0, -nx * w), new THREE.Vector3(0, h, 0), new THREE.Vector3(nx, 0, nz)).setPosition(x, y, z)));
  scene.add(im);
}

// Ground: one flat layer per surface, a few centimetres apart.
const white = new THREE.Color(1, 1, 1);
class Ground extends Geo {
  poly(pts, y) { const v = pts.map(q => new THREE.Vector2(q[0], q[1])); for (const f of THREE.ShapeUtils.triangulateShape(v, [])) { const q = f.map(i => pts[i]); this.tri(q.map(a => [a[0], y, a[1]]), [0, 1, 0], q, white); } }
  line(pts, w, y) {
    for (const q of pts) this.poly(Array.from({ length: 10 }, (_, i) => [q[0] + Math.cos(i * .6283) * w / 2, q[1] + Math.sin(i * .6283) * w / 2]), y); // round joints
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / l * w / 2, dz = (b[1] - a[1]) / l * w / 2;
      this.poly([[a[0] - dz - dx * .5, a[1] + dx - dz * .5], [a[0] + dz - dx * .5, a[1] - dx - dz * .5], [b[0] + dz + dx * .5, b[1] - dx + dz * .5], [b[0] - dz + dx * .5, b[1] + dx + dz * .5]], y);
    }
  }
}
const field = new Ground(), lawn = new Ground(), road = new Ground(), stone = new Ground(), S = 1400;
field.poly([[-S, -S], [S, -S], [S, S], [-S, S]], -0.05);
lawn.poly([[-118, -160], [5, -160], [14, -108], [165, -30], [118, 0], [-20, 138], [-190, 105], [-185, 60]], 0);
const WIDTH = { living_street: 11, footway: 3, cycleway: 3, service: 5, tertiary: 7, residential: 6.5, unclassified: 6, path: 2 };
for (const r of map.roads) { const cobbled = ['living_street', 'footway'].includes(r.kind); (cobbled ? stone : road).line(r.p, WIDTH[r.kind] ?? 3, cobbled ? 0.09 : 0.05); }
for (const s of B.solid) if (s.D > 4) { const g = 3.4, ax = -s.rz, az = s.rx; stone.poly([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [s.x + ax * i * (s.W + g) + s.rx * j * (s.D + g), s.z + az * i * (s.W + g) + s.rz * j * (s.D + g)]), 0.09); }
for (const a of map.areas) if (a.kind === 'square') stone.poly(a.p, 0.09);
scene.add(field.mesh(std({ map: T.wheat, color: 0xe4dcc8, roughness: 1 }), false), lawn.mesh(std({ map: T.grass, roughness: 1 }), false), road.mesh(std({ map: T.asphalt }), false), stone.mesh(std({ map: T.cobble, bumpMap: T.cobble, bumpScale: 4, roughness: 0.85 }), false));

// Town wall, railway, street furniture, trees
const prop = new Geo(), col = h => new THREE.Color(h);
const seg = (pts, f) => { for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > 0.1) f((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (b[0] - a[0]) / l, (b[1] - a[1]) / l, l); } };
for (const w of map.walls) seg(w.p, (x, z, rx, rz, l) => B.solid.push((prop.box(x, 1.25, z, rx, rz, l / 2, 1.25, 0.22, col(0xc9bfae)), prop.box(x, 2.56, z, rx, rz, l / 2 + 0.05, 0.1, 0.34, col(0xb5532f)), { x, z, rx, rz, W: 0.25, D: l / 2 })));
const ballast = new Ground();
for (const r of map.rails) { ballast.line(r, 3.6, 0.12); seg(r, (x, z, rx, rz, l) => { for (const s of [-0.72, 0.72]) prop.box(x - rz * s, 0.24, z + rx * s, rx, rz, l / 2, 0.08, 0.04, col(0x7d6a5e)); }); }
scene.add(ballast.mesh(std({ map: T.asphalt, color: 0xb9a999 }), false));
const glow = new Geo(), iron = col(0x1d2b26);
const lantern = (x, y, z) => { prop.box(x, y - 0.26, z, 1, 0, 0.13, 0.04, 0.13, iron); glow.box(x, y, z, 1, 0, 0.13, 0.22, 0.13, col(0xfff1cf)); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) prop.box(x + a * .14, y, z + b * .14, 1, 0, 0.015, 0.24, 0.015, iron); prop.box(x, y + 0.27, z, 1, 0, 0.2, 0.05, 0.2, iron); prop.box(x, y + 0.38, z, 1, 0, 0.09, 0.07, 0.09, iron); };
for (const [x, y, z, nx, nz] of B.lamps) { prop.box(x + nx * 0.3, y - 0.34, z + nz * 0.3, nx, nz, 0.3, 0.03, 0.03, iron); lantern(x + nx * 0.6, y, z + nz * 0.6); }
const post = (x, z) => { prop.box(x, 0.3, z, 1, 0, 0.13, 0.3, 0.13, iron); prop.box(x, 1.9, z, 1, 0, 0.055, 1.7, 0.055, iron); lantern(x, 3.9, z); B.solid.push({ x, z, rx: 1, rz: 0, W: 0.15, D: 0.15 }); };
for (const p of [[2, 6], [-15, -8], [20, 9], [-12, 18], [-19, 58], [-16, -46]]) post(...p);
const bench = (x, z, a) => { const rx = Math.cos(a), rz = Math.sin(a); for (let i = 0; i < 4; i++) prop.box(x - rz * (i * .13 - .2), 0.48, z + rx * (i * .13 - .2), rx, rz, 0.9, 0.025, 0.05, col(0x4b3a2a)); for (let i = 0; i < 3; i++) prop.box(x - rz * -.28, 0.64 + i * .14, z + rx * -.28, rx, rz, 0.9, 0.05, 0.02, col(0x4b3a2a)); for (const s of [-.75, .75]) prop.box(x + rx * s, 0.24, z + rz * s, rx, rz, 0.03, 0.24, 0.24, iron); B.solid.push({ x, z, rx, rz, W: 0.35, D: 0.9 }); };
bench(5, 7.5, 0.1); bench(9, 7.9, 0.1); bench(-15, 4, 1.4);
scene.add(prop.mesh(std({ vertexColors: true, roughness: 0.7 })), glow.mesh(std({ vertexColors: true, emissive: 0x554a33 }), false));

const inHouse = (x, z, g) => B.solid.some(s => { const dx = x - s.x, dz = z - s.z; return Math.abs(dx * s.rx + dz * s.rz) < s.D + g && Math.abs(-dx * s.rz + dz * s.rx) < s.W + g; });
const onPath = (x, z) => map.roads.some(r => r.p.some((b, i) => { if (!i) return false; const a = r.p[i - 1], vx = b[0] - a[0], vz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (z - a[1]) * vz) / (vx * vx + vz * vz || 1))); return Math.hypot(a[0] + vx * t - x, a[1] + vz * t - z) < (r.kind === 'living_street' ? 8 : 3.5); }));
const R = rng(11), trees = [];
for (let i = 0; i < 4000 && trees.length < 70; i++) { const x = -165 + R() * 270, z = -110 + R() * 215; if (x + z < 85 && !(x > -5 && z < -70 + x * 0.5) && z < 105 + x * -0.15 && !inHouse(x, z, 3.2) && !onPath(x, z) && Math.hypot(x, z) > 32 && !trees.some(t => Math.hypot(t[0] - x, t[1] - z) < 8)) trees.push([x, z, 0.75 + R() * 0.5]); }
const leaf = new THREE.MeshStandardMaterial({ map: T.leaf, color: TINT.leaf, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.9 }), per = 130;
const leaves = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.25, 1.25), leaf, trees.length * per), trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.17, 1, 7), std({ color: 0x5a4a3a }), trees.length * 5);
const Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), V2 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), C = new THREE.Color();
trees.forEach(([x, z, s], i) => {
  trunks.setMatrixAt(i * 5, M.compose(V.set(x, 1.7 * s, z), Q.identity(), V2.set(1, 3.4 * s, 1)));
  for (let k = 1; k < 5; k++) { const a = k * 1.57 + R(); V2.set(Math.cos(a) * .75, 1, Math.sin(a) * .75).normalize(); Q.setFromUnitVectors(UP, V2); trunks.setMatrixAt(i * 5 + k, M.compose(V.set(x, 3.2 * s, z).addScaledVector(V2, 1.0 * s), Q, new THREE.Vector3(.55, 2.2 * s, .55))); }
  const g = 0.24 + R() * 0.05;
  for (let k = 0; k < per; k++) {
    const a = R() * 6.283, u = R() * 2 - 1, d = Math.cbrt(R()) * 2.1 * s, q = Math.sqrt(1 - u * u);
    leaves.setMatrixAt(i * per + k, M.compose(V.set(x + Math.cos(a) * q * d, 5 * s + u * d * 1.15, z + Math.sin(a) * q * d), Q.setFromEuler(E.set(R() * 6, R() * 6, R() * 6)), V2.setScalar(0.7 + R() * 0.5)));
    leaves.setColorAt(i * per + k, C.setHSL(g, 0.42, 0.24 + (u + 1) * 0.07 + R() * 0.06));
  }
  B.solid.push({ x, z, rx: 1, rz: 0, W: 0.2, D: 0.2 });
});
leaves.castShadow = trunks.castShadow = leaves.receiveShadow = true; scene.add(leaves, trunks);

// Walking and looking
const VIEWS = { // x, z, height above ground, yaw, pitch (degrees; yaw 0 looks north, 90 looks west)
  square: [-5, 19, 1.7, -22, 8], street: [9, -71, 1.7, 157, 8], south: [-16.5, 44, 1.7, 2, 7], field: [120, -165, 2.4, 152, 3], above: [-95, 120, 62, -40, -27],
};
const cam = { x: 0, z: 0, y: 1.7, yaw: 0, pitch: 0, fly: false }, keys = new Set();
function go(name) { const [x, z, y, yaw, pitch] = VIEWS[name]; Object.assign(cam, { x, z, y, yaw: yaw * Math.PI / 180, pitch: pitch * Math.PI / 180, fly: name === 'above' }); document.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === name)); }
document.querySelectorAll('nav button').forEach(b => b.onclick = () => { go(b.dataset.view); b.blur(); });
const MOVE = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], KeyD: [1, 0] }, TURN = { ArrowLeft: 1, ArrowRight: -1 };
function land() { // back to the ground at the nearest free spot
  cam.y = 1.7; for (let r = 0; r < 60; r += 0.5) for (let a = 0; a < 6.28; a += 0.4) { const x = cam.x + Math.cos(a) * r, z = cam.z + Math.sin(a) * r; if (!inHouse(x, z, 0.4)) { cam.x = x; cam.z = z; return; } }
}
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey) return; if (MOVE[e.code] || TURN[e.code]) { e.preventDefault(); $('#help').classList.add('done'); } if (e.code === 'KeyF' && !e.repeat) { cam.fly = !cam.fly; if (!cam.fly) land(); document.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-pressed', false)); } keys.add(e.code); });
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
const walk = $('#walk'); walk.onpointerdown = () => keys.add('KeyW'); walk.onpointerup = walk.onpointercancel = walk.onpointerleave = () => keys.delete('KeyW'); walk.oncontextmenu = e => e.preventDefault();
canvas.addEventListener('pointerdown', e => canvas.setPointerCapture(e.pointerId));
canvas.addEventListener('pointermove', e => { if (!canvas.hasPointerCapture(e.pointerId)) return; cam.yaw += e.movementX * 0.0035; cam.pitch = Math.max(-1.4, Math.min(1.4, cam.pitch + e.movementY * 0.0035)); });
function step(dt) {
  let mx = 0, mz = 0; for (const k of keys) if (TURN[k]) cam.yaw += TURN[k] * 1.6 * dt; else if (MOVE[k]) { mx += MOVE[k][0]; mz += MOVE[k][1]; }
  const sp = (cam.fly ? 22 : 3.6) * (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 2.6 : 1) * dt, l = Math.hypot(mx, mz) || 1, s = Math.sin(cam.yaw), c = Math.cos(cam.yaw);
  const dx = (mx * c - mz * s) / l * sp, dz = (-mx * s - mz * c) / l * sp;
  if (cam.fly) { cam.x += dx; cam.z += dz; cam.y = Math.min(300, Math.max(1.7, cam.y + mz / l * Math.sin(cam.pitch) * sp + ((keys.has('KeyE') ? 1 : 0) - (keys.has('KeyQ') ? 1 : 0)) * sp)); }
  else { if (!inHouse(cam.x + dx, cam.z, 0.35)) cam.x += dx; if (!inHouse(cam.x, cam.z + dz, 0.35)) cam.z += dz; } // slide along walls
  cam.x = Math.max(-420, Math.min(320, cam.x)); cam.z = Math.max(-320, Math.min(320, cam.z));
}
function frame() {
  const w = innerWidth, h = innerHeight; if (camera.aspect !== w / h || canvas.clientWidth !== w || frame.w !== w) { frame.w = w; camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h); }
  camera.position.set(cam.x, cam.y, cam.z); camera.rotation.set(cam.pitch, cam.yaw, 0, 'YXZ'); sky.position.copy(camera.position);
  // The shadow area follows the camera in whole steps so that shadow edges do not crawl.
  const k = cam.y > 20 ? 170 : 75, g = 6, fx = Math.round((cam.x - Math.sin(cam.yaw) * k * .6) / g) * g, fz = Math.round((cam.z - Math.cos(cam.yaw) * k * .6) / g) * g;
  if (sun.shadow.camera.right !== k) { Object.assign(sun.shadow.camera, { left: -k, right: k, top: k, bottom: -k }); sun.shadow.camera.updateProjectionMatrix(); }
  sun.target.position.set(fx, 0, fz); sun.position.copy(sun.target.position).addScaledVector(SUN, 170);
  renderer.render(scene, camera);
}
go(Object.hasOwn(VIEWS, location.hash.slice(1)) ? location.hash.slice(1) : 'square');
const timer = new THREE.Timer(); timer.connect(document);
renderer.setAnimationLoop(() => { timer.update(); step(Math.min(Math.max(timer.getDelta(), 0), 0.1)); frame(); });
document.body.classList.add('ready');
window.jakriborg = { T, B, cam, go, land, step, frame, keys, renderer, scene, trees, inHouse, VIEWS }; // used by test.html
