// sand-rails yard dressing (scene code, on top of Codex's rail-yard.glb):
// - endless snow terrain to the horizon (drifts banked against the ballast, rolling dunes, rounded ridges): replaces the
//   GLB's flat 30x60 m snow plane, its oval mounds and its faceted cone hills, so no ground edge is ever on camera
// - the tracks repeated end to end so they run to the horizon both ways
// - pine forest: clumps near the yard, dense bands behind, all with snow on the upward-facing needles
// - sandSpill: a dumped-sand heightfield over the whole track bed that rails and sleepers poke through, plus grains
import * as THREE from 'three';
import {NOINK} from '../../../../templates/bridge/ink';

export const TRACK_X = [-2.25, 2.25], RAIL_TOP = .35, SLEEPER_TOP = .2, SLEEPER_PITCH = .7, GAUGE_C = .7595;
const SEG = 60.2;   // 86 sleepers at .7 m: repeating the 60 m track every 60.2 m keeps the sleeper rhythm

// ---------- deterministic noise ----------
const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const vnoise = (x: number, y: number) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return THREE.MathUtils.lerp(THREE.MathUtils.lerp(hash(xi, yi), hash(xi + 1, yi), u), THREE.MathUtils.lerp(hash(xi, yi + 1), hash(xi + 1, yi + 1), u), v) * 2 - 1; };
const fbm = (x: number, y: number, o = 4) => { let a = 0, f = 1, w = .5; for (let i = 0; i < o; i++) { a += w * vnoise(x * f + i * 17.3, y * f - i * 9.1); f *= 2.03; w *= .5; } return a; };
export const rng = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const smooth = (a: number, b: number, x: number) => { const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/** distance (m) from the nearer track centre line */
const trackD = (x: number) => Math.min(...TRACK_X.map(t => Math.abs(x - t)));

/** snow surface height. Flat ballast corridor; drifts banked up the ballast shoulder; dunes; ridges far out. */
export const snowH = (x: number, z: number) => {
  const d = trackD(x), between = Math.abs(x) < 1.1;   // the strip between the two tracks
  const shoulder = .02 + .2 * smooth(1.35, 2.2, d);                                   // tucks under the ballast toe (.07)
  const drift = (.25 + .2 * fbm(z * .05, x * .08)) * smooth(1.6, 4.5, d) * (between ? 0 : 1);
  const dune = (.9 * fbm(x * .03, z * .03, 5) + .45) * smooth(4, 18, d);
  const r = Math.hypot(x, z * .55), ridge = smooth(70, 260, r) * (26 + 22 * fbm(x * .006 + 3, z * .006, 4)) * smooth(10, 40, d);
  const ripple = .025 * Math.sin(x * 2.1 + z * .7 + 2 * fbm(x * .4, z * .4, 2)) * smooth(2, 6, d);
  return shoulder + drift + Math.max(0, dune) + ridge + ripple + (between ? .02 : 0);
};

const snowMat = () => new THREE.MeshStandardMaterial({vertexColors: true, roughness: .85, metalness: 0});

/** the ground: a polar-ish grid, fine near the camera area, coarse far out, out to 1.2 km (fog hides the rim) */
const terrain = () => {
  const xs: number[] = [], zs: number[] = [];
  const axis = (out: number[], fine: number, far: number) => { const a: number[] = []; let s = 0; for (let v = 0; v <= far;) { a.push(v); s = v < 8 ? .12 : v < 30 ? fine : v < 120 ? 1.6 : 8; v += s; }
    for (let i = a.length - 1; i > 0; i--) out.push(-a[i]); out.push(...a); };
  axis(xs, .4, 1200); axis(zs, .5, 1200);
  const geo = new THREE.BufferGeometry(), pos: number[] = [], col: number[] = [], idx: number[] = [];
  const cHollow = new THREE.Color('#cfdaf0'), cCrest = new THREE.Color('#fbf8f3'), c = new THREE.Color();
  for (const z of zs) for (const x of xs) {
    const y = snowH(x, z); pos.push(x, y, z);
    const curv = (snowH(x + 1, z) + snowH(x - 1, z) + snowH(x, z + 1) + snowH(x, z - 1)) / 4 - y;   // >0 in hollows
    c.copy(cCrest).lerp(cHollow, THREE.MathUtils.clamp(.5 + curv * 6 + .15 * fbm(x * .3, z * .3, 2), 0, 1)); col.push(c.r, c.g, c.b);
  }
  const W = xs.length; for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < W - 1; i++) { const a = j * W + i; idx.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, snowMat()); m.receiveShadow = true; m.name = 'snow-terrain'; return m;
};

/** snow dusting on whatever faces up (pines): white where the normal points up */
const snowTop = (mat: THREE.Material, amount = .55) => { const m = (mat as THREE.MeshStandardMaterial).clone();
  m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vUp;').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvUp = normalize(mat3(modelMatrix) * objectNormal).y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vUp;').replace('#include <color_fragment>', `#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(.95,.96,1.), smoothstep(${(1 - amount).toFixed(2)}, ${(1.15 - amount).toFixed(2)}, vUp));`); };
  return m; };

/** instanced pines from the library models: one InstancedMesh per sub-mesh per model */
const forest = (pines: THREE.Group[], spots: {x: number; z: number; s: number; r: number; k: number}[], far: boolean) => {
  const g = new THREE.Group(), d = new THREE.Object3D();
  pines.forEach((p, k) => { const mine = spots.filter(s => s.k === k); if (!mine.length) return; p.updateMatrixWorld(true);
    const bx = new THREE.Box3().setFromObject(p), unit = 1 / (bx.max.y - bx.min.y);   // s is the tree height in metres
    p.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh) return; const mat = /wood|trunk|bark/i.test((m.material as THREE.Material).name) ? m.material as THREE.Material : snowTop(m.material as THREE.Material, .5);
      const im = new THREE.InstancedMesh(m.geometry, mat, mine.length);
      mine.forEach((s, i) => { d.position.set(s.x, snowH(s.x, s.z) - .03 * s.s - bx.min.y * unit * s.s, s.z); d.rotation.set(0, s.r, 0); d.scale.setScalar(s.s * unit); d.updateMatrix(); im.setMatrixAt(i, d.matrix.clone().multiply(m.matrixWorld)); });
      im.castShadow = !far; im.receiveShadow = true; if (far) im.layers.set(NOINK); g.add(im); }); });
  return g;
};

export type YardOpts = {seed?: number};
/** dress Codex's rail yard. Returns the group to add to the scene. */
export const dressYard = (yard: THREE.Group, pines: THREE.Group[], o: YardOpts = {}) => {
  const g = new THREE.Group(), r = rng(o.seed ?? 11);
  // 1. keep Codex's buildings, roof snow, fence, pines and track; drop its ground snow (plane + oval mounds) and cone hills
  const kept = yard.clone(true), trackParts: THREE.Mesh[] = [];
  kept.traverse(x => { const m = x as THREE.Mesh; if (!m.isMesh) return; const name = (m.material as THREE.Material).name;
    if (name === 'hills') m.visible = false;
    if (name === 'pine') m.material = snowTop(m.material as THREE.Material, .5);
    if (name === 'snow') { const geo = m.geometry.toNonIndexed(), p = geo.attributes.position, keep: number[] = [];
      for (let t = 0; t < p.count; t += 3) if (Math.max(p.getY(t), p.getY(t + 1), p.getY(t + 2)) > 1.6) for (let v = 0; v < 3; v++) keep.push(p.getX(t + v), p.getY(t + v), p.getZ(t + v));
      const ng = new THREE.BufferGeometry(); ng.setAttribute('position', new THREE.Float32BufferAttribute(keep, 3)); ng.computeVertexNormals(); m.geometry = ng; }
    if (['ballast', 'sleeper_wood', 'rail_steel'].includes(name)) trackParts.push(m); m.castShadow = m.receiveShadow = true; });
  g.add(kept);
  // 2. tracks to the horizon
  for (let k = -12; k <= 12; k++) if (k) for (const m of trackParts) { const c = m.clone(); c.position.z += k * SEG; c.castShadow = Math.abs(k) < 2; c.receiveShadow = true; c.updateMatrix(); kept.add(c); }
  // 3. ground
  g.add(terrain());
  // 4. pines: clumps around the yard (skip the tracks, the depot and the camera corridors), dense bands behind
  const near: {x: number; z: number; s: number; r: number; k: number}[] = [], far: typeof near = [];
  const clear = (x: number, z: number) => trackD(x) < 9 || (Math.abs(x) < 26 && z > -50 && z < 40);
  for (let c = 0; c < 46; c++) { const side = r() < .5 ? -1 : 1, cx = side * (16 + 45 * r() ** 1.3), cz = -160 + 320 * r(), n = 3 + Math.floor(7 * r());
    for (let i = 0; i < n; i++) { const x = cx + (r() - .5) * 12, z = cz + (r() - .5) * 12; if (clear(x, z)) continue; near.push({x, z, s: 5 + 6 * r(), r: r() * 6.28, k: Math.floor(r() * pines.length)}); } }
  for (let i = 0; i < 2600; i++) { const a = r() * Math.PI * 2, d = 55 + 420 * r() ** .7, x = Math.cos(a) * d * 1.3, z = Math.sin(a) * d;
    if (trackD(x) < 25 || (Math.abs(x) < 60 && z > -70 && z < 60) || fbm(x * .012, z * .012, 2) < -.15) continue; far.push({x, z, s: 8 + 8 * r(), r: r() * 6.28, k: Math.floor(r() * pines.length)}); }
  g.add(forest(pines, near, false), forest(pines, far, true));
  return g;
};

// ---------- sand ----------
/** grainy normal map for the sand surface (tiles every .5 m) */
let grainTex: THREE.CanvasTexture | null = null;
const grainNormals = () => { if (grainTex) return grainTex; const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const ctx = cv.getContext('2d')!, img = ctx.createImageData(N, N), h = new Float32Array(N * N), rr = rng(5);
  for (let i = 0; i < N * N; i++) h[i] = rr(); for (let pass = 0; pass < 1; pass++) for (let i = 0; i < N * N; i++) h[i] = (h[i] * 2 + h[(i + 1) % (N * N)] + h[(i + N) % (N * N)]) / 4;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, dx = h[y * N + (x + 1) % N] - h[i], dy = h[((y + 1) % N) * N + x] - h[i];
    img.data[i * 4] = 128 - dx * 300; img.data[i * 4 + 1] = 128 - dy * 300; img.data[i * 4 + 2] = 255; img.data[i * 4 + 3] = 255; }
  ctx.putImageData(img, 0, 0); grainTex = new THREE.CanvasTexture(cv); grainTex.wrapS = grainTex.wrapT = THREE.RepeatWrapping; return grainTex; };

/** under-the-sand structure height (track bed) at (x,z) for a track centred at tx */
const bedH = (x: number, z: number, tx: number) => { const u = Math.abs(x - tx);
  if (u < 1.245) { const zz = ((z % SEG) + SEG * 1.5) % SEG - SEG / 2, ph = ((zz + 29.75) % SLEEPER_PITCH + SLEEPER_PITCH) % SLEEPER_PITCH; if (ph < .13 || ph > .57) return SLEEPER_TOP; }
  return u < 1.15 ? .14 : Math.max(snowH(x, z), .14 - (u - 1.15) * .18); };
const onRail = (x: number, tx: number) => Math.abs(Math.abs(x - tx) - GAUGE_C) < .036;

/** sand height above the bed: piles where sacks were tipped, a long spill along both rails, fading ragged edges */
export const sandDepth = (x: number, z: number, tx: number, z0: number, z1: number, piles: number[][]) => {
  const u = x - tx, along = smooth(z0 - .8, z0 + 1.2, z) * smooth(z1 + .8, z1 - 1.2, z);
  const edge = .5 + .5 * fbm(z * .9 + tx, u * 1.3, 3);                         // ragged spill edge
  let h = (.07 + .04 * fbm(z * .7, tx, 2)) * along * smooth(1.9 * (.7 + .5 * edge), .25, Math.abs(u));   // a sheet burying most of the sleepers
  for (const s of [-1, 1]) { const bank = .11 + .09 * fbm(z * .45 + s * 7, tx * 3, 3);                       // windrows heaped over each rail
    h += bank * along * Math.max(0, 1 - Math.abs(u - s * GAUGE_C) / (.38 + .14 * edge)) ** 1.5; }
  for (const [px, pz, ph, pr] of piles) { const d = Math.hypot(x - px, (z - pz) * .8) / pr; h += ph * Math.max(0, 1 - d) ** 1.6 * (1 + .25 * fbm(x * 3, z * 3, 2)); }
  const v = h * (.8 + .4 * fbm(x * 2.2, z * 2.2, 3)) - .012; return v <= 0 ? 0 : v + .005 * fbm(x * 28, z * 28, 2) * smooth(0, .02, v);   // + grain-scale lumps
};

/** sand dumped over a stretch of track. Smooth piles that rails and sleepers poke through, plus loose grains on top. */
export const sandSpill = (tx: number, z0: number, z1: number, seed = 3) => {
  const g = new THREE.Group(), r = rng(seed), piles: number[][] = [];
  for (let z = z0 + .5; z < z1 - .3; z += .7 + .9 * r()) { const s = r() < .5 ? -1 : 1; piles.push([tx + s * (GAUGE_C - .35 + .7 * r()), z, .12 + .18 * r(), .4 + .5 * r()]); }
  const W = 4.6, nx = 230, nz = Math.round((z1 - z0 + 4) * 45), pos: number[] = [], col: number[] = [], uv: number[] = [], idx: number[] = [];
  const cDry = new THREE.Color('#e2bf86'), cDeep = new THREE.Color('#c99a5c'), cThin = new THREE.Color('#d8b88c'), c = new THREE.Color();
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = tx - W / 2 + W * i / nx, z = z0 - 2 + (z1 - z0 + 4) * j / nz, d = sandDepth(x, z, tx, z0, z1, piles), b = bedH(x, z, tx);
    // the sand surface: bed level smoothed (sand fills the gaps between sleepers) plus depth; hidden under the bed where there is none
    const uu = Math.abs(x - tx), base = uu < 1.15 ? .155 : Math.max(snowH(x, z), .155 - (uu - 1.15) * .2);
    pos.push(x, d > 0 ? base - .025 + d + .025 * smooth(0, .035, d) : b - .03, z);   // feathered edge: tapers under the bed, no lip uv.push(x * 2, z * 2);
    c.copy(cThin).lerp(cDry, smooth(0, .06, d)).lerp(cDeep, .35 * smooth(.5, 1, fbm(x * 1.7, z * 1.7, 2) + .5)); col.push(c.r, c.g, c.b);
  }
  const Wn = nx + 1; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * Wn + i; idx.push(a, a + Wn, a + 1, a + 1, a + Wn, a + Wn + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({vertexColors: true, roughness: 1, normalMap: grainNormals(), normalScale: new THREE.Vector2(.6, .6)});
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = m.castShadow = true; m.layers.set(NOINK); g.add(m);   // no ink on sand: it would scribble
  // loose grains: on sleeper tops, on the rail heads, on the snow beyond the spill
  const n = 14000, im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({color: '#d9b57c', roughness: 1}), n), d = new THREE.Object3D(); let k = 0;
  for (let t = 0; t < n * 3 && k < n; t++) { const x = tx + (r() - .5) * 3.2 * (.6 + .4 * r()), z = z0 - .5 + (z1 - z0 + 1) * r(), dep = sandDepth(x, z, tx, z0, z1, piles);
    if (dep > .01 && r() < .85) continue;   // grains show where the sheet is thin or absent
    if (r() > smooth(-.6, 1.2, Math.abs(x - tx) < 1.9 ? 1 : 0) + .1) continue;
    const y = onRail(x, tx) ? RAIL_TOP : bedH(x, z, tx), w = .003 + .008 * r() ** 2;
    d.position.set(x, y + w * .5, z); d.rotation.set(r() * 6, r() * 6, r() * 6); d.scale.set(w, w * .7, w); d.updateMatrix(); im.setMatrixAt(k++, d.matrix); }
  im.count = k; im.layers.set(NOINK); im.receiveShadow = true; g.add(im);
  return g;
};
