// Pencils built in code (brief: not Codex) so frame 0 can morph round -> hexagonal and tips can snap.
// A pencil lies along its local X axis, centred on its middle, its axis at local y = 0. Cartoon scale (SCALE x real),
// so it still reads in a wide shot of a 1.2 m desk.
import * as THREE from 'three';

export const SCALE = 1.8;
export const R = .0037 * SCALE;          // across-flats half width (real hex pencil ~7.4 mm across flats)
export const LEN = .175 * SCALE;          // body length incl. ferrule + eraser
const TIP = .022 * SCALE, LEAD = .006 * SCALE, FER = .012 * SCALE, ERA = .01 * SCALE;
const SEG = 48;

/** radius at angle a for a hexagon with apothem R (a flat face points straight down at a = -90 deg) */
const hexR = (a: number) => { const s = Math.PI / 3, x = ((a + Math.PI / 2) % s + s) % s - s / 2; return R / Math.cos(x); };
/** radius for the morph: k = 0 round (radius slightly over the apothem), 1 = hexagon */
const rad = (a: number, k: number) => THREE.MathUtils.lerp(R * 1.07, hexR(a), k);

export type Pencil = {g: THREE.Group; body: THREE.Mesh; tip: THREE.Group; setHex: (k: number) => void; r: () => number; k: number};

const mat = (c: string, rough = .6, metal = 0) => new THREE.MeshStandardMaterial({color: c, roughness: rough, metalness: metal, flatShading: false});

/** a prism along X from x0 to x1 whose cross-section follows rad(a, k), radii scaled by s0..s1 */
const prism = (x0: number, x1: number, s0: number, s1: number, rings = 2) => {
  const g = new THREE.BufferGeometry(), pos: number[] = [], idx: number[] = [];
  for (let i = 0; i < rings; i++) for (let j = 0; j <= SEG; j++) pos.push(0, 0, 0);
  for (let i = 0; i < rings - 1; i++) for (let j = 0; j < SEG; j++) { const a = i * (SEG + 1) + j, b = a + SEG + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const set = (k: number) => { const p = g.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < rings; i++) { const u = i / (rings - 1), x = THREE.MathUtils.lerp(x0, x1, u), s = THREE.MathUtils.lerp(s0, s1, u);
      for (let j = 0; j <= SEG; j++) { const a = j / SEG * Math.PI * 2, r = rad(a, k) * s; p.setXYZ(i * (SEG + 1) + j, x, Math.sin(a) * r, Math.cos(a) * r); } }
    p.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); };
  set(0); return {g, set};
};
/** a flat cap (fan) at x, cross-section rad(a, k) * s */
const cap = (x: number, s: number, flip: boolean) => { const g = new THREE.BufferGeometry(), pos = [x, 0, 0], idx: number[] = [];
  for (let j = 0; j <= SEG; j++) pos.push(x, 0, 0);
  for (let j = 1; j <= SEG; j++) flip ? idx.push(0, j + 1, j) : idx.push(0, j, j + 1);
  g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const set = (k: number) => { const p = g.getAttribute('position') as THREE.BufferAttribute;
    for (let j = 0; j <= SEG; j++) { const a = j / SEG * Math.PI * 2, r = rad(a, k) * s; p.setXYZ(j + 1, x, Math.sin(a) * r, Math.cos(a) * r); }
    p.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); };
  set(0); return {g, set}; };

/** paint: '#f2b705' classic yellow (hers), '#2f8f5b' green (his) */
export const pencil = (paint: string, hex = 0): Pencil => {
  const g = new THREE.Group(), x0 = -LEN / 2, xb = LEN / 2 - TIP;            // eraser end at -X, the point at +X
  const body = prism(x0 + ERA + FER, xb, 1, 1), wood = prism(xb, LEN / 2 - LEAD, 1, .3), ferr = prism(x0 + ERA, x0 + ERA + FER, 1.04, 1.04);
  const capE = cap(x0, .95, true), eraser = prism(x0, x0 + ERA, .95, .95);
  const paintM = mat(paint, .45), woodM = mat('#e9c08f', .8); paintM.flatShading = true; woodM.flatShading = true; const ferM = mat('#c9ccd2', .35, .6), eraM = mat('#f08a9a', .8), leadM = mat('#2b2b30', .5);
  const bm = new THREE.Mesh(body.g, paintM);
  const parts: [ReturnType<typeof prism>, THREE.Material][] = [[wood, woodM], [ferr, ferM], [eraser, eraM]];
  g.add(bm); for (const [p, m] of parts) g.add(new THREE.Mesh(p.g, m)); g.add(new THREE.Mesh(capE.g, eraM));
  const capB = cap(x0 + ERA + FER, 1, true); // hidden join, keeps the silhouette closed
  g.add(new THREE.Mesh(capB.g, paintM));
  // the graphite point: its own group so it can snap off
  const tip = new THREE.Group(); const lead = new THREE.Mesh(new THREE.ConeGeometry(R * .32, LEAD, 12), leadM);   // as wide as the wood cone's end (was 1.6x: read as arrowheads)
  lead.rotation.z = -Math.PI / 2; lead.position.x = LEAD / 2; tip.add(lead); tip.position.x = LEN / 2 - LEAD; g.add(tip);
  g.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  const P: Pencil = {g, body: bm, tip, k: -1, r: () => R * THREE.MathUtils.lerp(1.07, 1, P.k),
    setHex: (k: number) => { if (Math.abs(k - P.k) < 1e-4) return; P.k = k; for (const p of [body, wood, ferr, eraser, capE, capB]) p.set(k); }};
  P.setHex(hex); return P;
};

/** a broken-off graphite tip, for the floor shot */
export const brokenTip = () => { const m = new THREE.Mesh(new THREE.ConeGeometry(R * .32, LEAD, 10), mat('#2b2b30', .5)); m.castShadow = true; return m; };

/** rolling a round pencil down a slope: distance s along the slope -> roll angle (rad) */
export const rollAngle = (s: number, r = R * 1.07) => s / r;
/** the rocking of a hex pencil knocked by a jolt: angle (rad) about its downhill edge, decaying, never past the corner */
export const wobble = (t: number, amp = .32, f = 5.5, tau = .35) => t < 0 ? 0 : amp * Math.exp(-t / tau) * Math.abs(Math.sin(t * f * Math.PI));
