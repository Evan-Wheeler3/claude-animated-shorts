// Cartoon ice shell around a whole orange tree (owner 2026-12-01: "more of a shell around the entire tree, almost cartoony").
// The canopy mesh is merged, smoothed and inflated into one glossy see-through blob that keeps the canopy's lumpy outline,
// with a dark inverted-hull outline, chunky icicles hanging from its lower rim and two white cartoon shine streaks.
import * as THREE from 'three';
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const ICE = () => new THREE.MeshStandardMaterial({color: '#e6f8ff', transparent: true, opacity: .16, roughness: .06, metalness: 0,
  emissive: '#7cc8f0', emissiveIntensity: .05, envMapIntensity: .7, depthWrite: false, side: THREE.FrontSide});

/** collect the canopy (and optionally trunk) meshes of a tree into one world-space geometry */
const gather = (tree: THREE.Object3D, names: string[]) => {
  tree.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(tree.matrixWorld).invert();
  const pos: number[] = [];
  tree.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh) return; let p: THREE.Object3D | null = m, hit = false;
    while (p && p !== tree) { if (names.includes(p.name)) hit = true; p = p.parent; } if (!hit) return;
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); const mat = new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld);
    g.applyMatrix4(mat); const a = g.attributes.position; for (let i = 0; i < a.count; i++) pos.push(a.getX(i), a.getY(i), a.getZ(i)); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); return g;
};

/** smooth blob hull: a subdivided sphere shrink-wrapped onto the canopy's radial profile, then pushed out by `pad` */
const hull = (src: THREE.BufferGeometry, pad: number) => {
  src.computeBoundingBox(); const bb = src.boundingBox!, c = bb.getCenter(new THREE.Vector3());
  const a = src.attributes.position, pts: THREE.Vector3[] = []; for (let i = 0; i < a.count; i += 1) pts.push(new THREE.Vector3(a.getX(i), a.getY(i), a.getZ(i)).sub(c));
  const s = new THREE.IcosahedronGeometry(1, 5), sp = s.attributes.position, d = new THREE.Vector3();
  const r = new Float32Array(sp.count);
  for (let i = 0; i < sp.count; i++) { d.set(sp.getX(i), sp.getY(i), sp.getZ(i)).normalize(); let best = 0;
    for (const p of pts) { const l = p.length(); if (l < 1e-6) continue; const cos = p.dot(d) / l; if (cos > .93) best = Math.max(best, l * cos); }
    r[i] = best; }
  /* fill holes and smooth the radius field over neighbours (cartoon = soft lumps, no spikes) */
  const merged = mergeVertices(s); const mp = merged.attributes.position, idx = merged.index!;
  const map = new Int32Array(sp.count); const key = (x: number, y: number, z: number) => `${x.toFixed(4)},${y.toFixed(4)},${z.toFixed(4)}`; const k2i = new Map<string, number>();
  for (let i = 0; i < mp.count; i++) k2i.set(key(mp.getX(i), mp.getY(i), mp.getZ(i)), i);
  const rr = new Float32Array(mp.count); for (let i = 0; i < sp.count; i++) { map[i] = k2i.get(key(sp.getX(i), sp.getY(i), sp.getZ(i)))!; rr[map[i]] = Math.max(rr[map[i]], r[i]); }
  const nb: number[][] = Array.from({length: mp.count}, () => []); for (let t = 0; t < idx.count; t += 3) { const v = [idx.getX(t), idx.getX(t + 1), idx.getX(t + 2)];
    for (let j = 0; j < 3; j++) nb[v[j]].push(v[(j + 1) % 3], v[(j + 2) % 3]); }
  const mean = rr.reduce((x, y) => x + y, 0) / rr.length; for (let i = 0; i < rr.length; i++) if (rr[i] < mean * .5) rr[i] = mean * .8;
  for (let it = 0; it < 6; it++) { const nx = new Float32Array(rr); for (let i = 0; i < rr.length; i++) { let sum = rr[i] * 2, n = 2; for (const j of nb[i]) { sum += rr[j]; n++; } nx[i] = sum / n; } rr.set(nx); }
  for (let i = 0; i < mp.count; i++) { d.set(mp.getX(i), mp.getY(i), mp.getZ(i)).normalize().multiplyScalar(rr[i] + pad).add(c); mp.setXYZ(i, d.x, d.y, d.z); }
  merged.computeVertexNormals(); return merged;
};

const HULL: Record<string, THREE.BufferGeometry> = {};   // every orange-tree shares one hull: build it once
export type IceShell = {group: THREE.Group; set: (k: number) => void};
/** k = 0..1 grows the shell (0 = none, 1 = full ice) */
export const iceShell = (tree: THREE.Object3D, opts: {pad?: number; seed?: number; trunk?: boolean} = {}): IceShell => {
  const pad = opts.pad ?? .12, key = `${pad}-${!!opts.trunk}`, grp = new THREE.Group();
  const g = HULL[key] ??= hull(gather(tree, opts.trunk ? ['canopy', 'trunk'] : ['canopy']), pad);
  const shell = new THREE.Mesh(g, ICE()); shell.renderOrder = 5; grp.add(shell);
  const back = new THREE.Mesh(g, Object.assign(ICE(), {side: THREE.BackSide, opacity: .1})); back.renderOrder = 4; grp.add(back);
  const line = new THREE.Mesh(g, new THREE.MeshBasicMaterial({color: '#1f4b6e', side: THREE.BackSide})); line.scale.setScalar(1.025); line.renderOrder = 3;
  g.computeBoundingBox(); const bb = g.boundingBox!, c = bb.getCenter(new THREE.Vector3()); line.position.copy(c.clone().multiplyScalar(-.025)); grp.add(line);
  /* icicles: chunky cones around the lower rim, pointing down */
  const icMat = Object.assign(ICE(), {opacity: .55, depthWrite: true, envMapIntensity: 1.4}), rng = (i: number) => { const x = Math.sin(i * 91.7 + (opts.seed ?? 1) * 13.1) * 43758.5; return x - Math.floor(x); };
  const ray = new THREE.Raycaster(), tmp = new THREE.Mesh(g, new THREE.MeshBasicMaterial({side: THREE.DoubleSide}));
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2 + rng(i) * .2, dir = new THREE.Vector3(Math.cos(a), -.45, Math.sin(a)).normalize();
    ray.set(c, dir); const hit = ray.intersectObject(tmp)[0]; if (!hit) continue;
    if (rng(i + 7) < .3) continue; const L = .1 + Math.pow(rng(i + 50), 2) * .38, w = .03 + rng(i + 90) * .035, ic = new THREE.Mesh(new THREE.ConeGeometry(w, L, 7), icMat);
    ic.position.copy(hit.point).add(new THREE.Vector3(0, -L / 2 + .02, 0)); ic.rotation.x = Math.PI; grp.add(ic); }
  /* cartoon shine streaks: two white curved strips on the upper-left of the shell */
  const shine = new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: .85, depthWrite: false, toneMapped: false});
  const R = Math.min(bb.max.x - bb.min.x, bb.max.y - bb.min.y) / 2;
  for (const [ang, len, rad] of [[1.85, .9, .78], [1.75, .4, .66]] as const) {
    const s = new THREE.Mesh(new THREE.TorusGeometry(R * rad, .028, 6, 32, len), shine);
    s.position.copy(c).add(new THREE.Vector3(0, 0, bb.min.z - c.z + R * (1 - rad) * .5)); s.rotation.set(0, 0, ang); s.renderOrder = 6; grp.add(s); }
  return {group: grp, set: (k: number) => { grp.visible = k > .001; const s = .85 + .15 * k; grp.scale.set(s, s, s); grp.position.copy(c.clone().multiplyScalar(1 - s));
    (shell.material as THREE.MeshStandardMaterial).opacity = .16 * k; (back.material as THREE.MeshStandardMaterial).opacity = .1 * k; }};
};
