// sidewalk-cuts hero props, all procedural (metres, +Y up): the walk-behind concrete saw, fresh concrete textures, the
// sidewalk slabs (the worker's: grooves cut one by one; the neighbour's: smooth, then split, then one half heaved up by
// frost), a coffee mug, a paper grocery bag, simple stylised trees.
import * as THREE from 'three';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const rnd = (i: number, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

export const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, color = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
export const std = (color: string, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({color, roughness: .6, ...o});

/** fresh concrete: light warm grey, broom-finish streaks across, fine aggregate speckle, a smooth trowelled border */
export const concreteTex = (seed = 1, border = true) => canvasTex(1024, 1024, g => {
  g.fillStyle = '#b9b4ab'; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 260; i++) { const y = 1024 * rnd(i, seed); g.strokeStyle = `rgba(${rnd(i, seed + 1) > .5 ? '255,255,250' : '60,55,50'},${.05 + .06 * rnd(i, seed + 2)})`; g.lineWidth = 1 + 2 * rnd(i, seed + 3);
    g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(340, y + 6 * (rnd(i, seed + 4) - .5), 680, y - 6 * (rnd(i, seed + 5) - .5), 1024, y + 3 * (rnd(i, seed + 6) - .5)); g.stroke(); }
  for (let i = 0; i < 26000; i++) { const v = rnd(i, seed + 7); g.fillStyle = v > .5 ? `rgba(255,252,245,${.25 * (v - .5)})` : `rgba(40,36,32,${.3 * v})`; const s = 1 + 2 * rnd(i, seed + 8); g.fillRect(1024 * rnd(i, seed + 9), 1024 * rnd(i, seed + 10), s, s); }
  for (let i = 0; i < 40; i++) { const x = 1024 * rnd(i, seed + 11), y = 1024 * rnd(i, seed + 12), r = 30 + 90 * rnd(i, seed + 13); const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${rnd(i, 14) > .5 ? '90,84,76' : '230,226,218'},.12)`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  if (border) { g.strokeStyle = 'rgba(235,232,225,.55)'; g.lineWidth = 34; g.strokeRect(17, 17, 990, 990); g.strokeStyle = 'rgba(70,64,58,.5)'; g.lineWidth = 4; g.strokeRect(2, 2, 1020, 1020); } });
/** a concrete roughness map: the broom streaks catch light; the fresh slab is wet (lower roughness) */
const concreteRough = () => canvasTex(512, 512, g => { g.fillStyle = '#b0b0b0'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 200; i++) { const y = 512 * rnd(i, 31); g.fillStyle = `rgba(${rnd(i, 32) > .5 ? '255,255,255' : '0,0,0'},.15)`; g.fillRect(0, y, 512, 1 + 2 * rnd(i, 33)); } }, false);

// ---------------- the slabs ----------------
export const SLAB_W = 1.5, SLAB_T = .1;            // sidewalk width (z) + thickness
export const GROOVE_W = .012, GROOVE_D = .028;     // a cut joint: ~1/4 of the slab depth (drawn a little deeper for phone size)
/** one slab piece (x length), its top at y = SLAB_T; origin at its -x end, centre in z */
export const slabPiece = (len: number, seed: number, mat?: THREE.Material) => {
  const tex = concreteTex(seed); tex.repeat.set(len / 1.5, 1);
  const m = mat ?? new THREE.MeshStandardMaterial({map: tex, roughnessMap: concreteRough(), roughness: .8, color: '#ffffff'});
  const side = std('#9a958c', {roughness: .9});
  const b = new THREE.Mesh(new THREE.BoxGeometry(len, SLAB_T, SLAB_W), [side, side, m, side, side, side]); b.geometry.translate(len / 2, SLAB_T / 2, 0); b.castShadow = false; b.receiveShadow = true; return b; };
/** a groove (cut joint) across the slab at local x: a dark slot + light chipped lips; grows across z with k (0..1) */
export const makeGroove = () => { const g = new THREE.Group();
  const slot = new THREE.Mesh(new THREE.BoxGeometry(GROOVE_W, .004, SLAB_W), new THREE.MeshStandardMaterial({color: '#2c2a28', roughness: 1})); slot.geometry.translate(0, 0, SLAB_W / 2); g.add(slot);
  const lip = new THREE.Mesh(new THREE.BoxGeometry(GROOVE_W * 3.2, .002, SLAB_W), new THREE.MeshStandardMaterial({color: '#d8d4cc', roughness: 1})); lip.geometry.translate(0, -.0012, SLAB_W / 2); g.add(lip);
  return {g, set: (k: number) => { const s = Math.max(.0001, k); slot.scale.z = s; lip.scale.z = s; g.visible = k > .001; }}; };
/** a jagged crack line across the slab (from z = 0 to SLAB_W at around local x = 0): a ribbon that grows with k */
export const makeCrack = (seed: number, wide = .012, amp = .16) => {
  const N = 40, pts: THREE.Vector3[] = []; let x = 0; for (let i = 0; i <= N; i++) { x += (rnd(i, seed) - .5) * amp * .45; x *= .9; pts.push(V(x, 0, i / N * SLAB_W)); }
  const pos: number[] = [], idx: number[] = []; pts.forEach((p, i) => { const w = wide * (.6 + .8 * rnd(i, seed + 3)); pos.push(p.x - w, 0, p.z, p.x + w, 0, p.z); if (i) { const a = i * 2 - 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } });
  // branch hairlines
  for (let b = 0; b < 4; b++) { const i0 = 5 + Math.floor(rnd(b, seed + 5) * 30), p = pts[i0], dir = rnd(b, seed + 6) > .5 ? 1 : -1, base = pos.length / 3; let q = p.clone();
    for (let j = 0; j < 6; j++) { const w = wide * .35 * (1 - j / 6); pos.push(q.x - w, 0, q.z, q.x + w, 0, q.z); if (j) { const a = base + j * 2 - 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } q = q.clone().add(V(dir * .03, 0, (rnd(j, seed + b) - .3) * .05)); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({color: '#1a1816', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2}));
  const total = idx.length, main = N * 6;
  return {m, pts, set: (k: number) => { m.visible = k > .001; geo.setDrawRange(0, k >= 1 ? total : Math.floor(main * Math.max(0, k) / 6) * 6); }}; };

// ---------------- the saw ----------------
/** a walk-behind concrete saw (the blade at +x, the handlebars at -x): yellow-orange frame, engine block, blade guard,
 *  four wheels, a water tank. Origin on the ground under the blade; blade = the spinning disc (rotate .rotation.z). */
export const SAW_HANDLE = V(-1.05, .95, 0);
export const makeSaw = () => {
  const g = new THREE.Group(), body = new THREE.MeshPhysicalMaterial({color: '#f2a516', roughness: .35, clearcoat: .6, clearcoatRoughness: .3}), blk = std('#1c1c1e', {roughness: .55}), steel = std('#b8bcc2', {metalness: .9, roughness: .3}), grime = std('#6a6458', {roughness: .9});
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; g.add(b); return b; };
  box(.95, .08, .42, -.45, .2, 0, body);                                  // chassis
  box(.42, .3, .34, -.48, .4, 0, blk); box(.36, .06, .3, -.48, .58, 0, body); box(.12, .16, .12, -.28, .62, .1, std('#c83a2a'));   // engine + shroud + cap
  box(.3, .2, .24, -.85, .36, 0, body);                                   // water tank
  const guard = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .06, 28, 1, false, Math.PI * 1.0, Math.PI * .55), body); guard.rotation.x = Math.PI / 2; guard.position.set(.02, .2, .1); guard.castShadow = true; g.add(guard);
  const blade = new THREE.Group(); blade.position.set(.02, .2, .06); g.add(blade);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(.27, .27, .006, 36), steel); disc.rotation.x = Math.PI / 2; blade.add(disc);
  for (let i = 0; i < 16; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(.03, .02, .012), grime); const a = i / 16 * Math.PI * 2; s.position.set(Math.cos(a) * .27, Math.sin(a) * .27, 0); s.rotation.z = a; blade.add(s); }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .03, 14), blk); hub.rotation.x = Math.PI / 2; blade.add(hub);
  for (const [x, z] of [[-.15, .22], [-.15, -.22], [-.8, .22], [-.8, -.22]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .06, 16), blk); w.rotation.x = Math.PI / 2; w.position.set(x, .09, z); w.castShadow = true; g.add(w); }
  // handlebars: two tubes rising back to a grip bar
  const tube = (a: THREE.Vector3, b: THREE.Vector3, r = .018, m: THREE.Material = blk) => { const d = b.clone().sub(a), c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), m); c.position.copy(a).add(b).multiplyScalar(.5); c.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); c.castShadow = true; g.add(c); return c; };
  for (const z of [-.2, .2]) tube(V(-.85, .24, z), V(-1.05, .95, z));
  tube(V(-1.05, .95, -.24), V(-1.05, .95, .24), .022, std('#2a2a2a', {roughness: .8}));
  // a pointer arm at the front (follows the chalk line)
  tube(V(.2, .14, 0), V(.55, .03, 0), .008, steel);
  return {g, blade}; };

/** a ceramic mug (origin at the base centre), with a handle */
export const makeMug = (col = '#d9443a') => { const g = new THREE.Group(), m = new THREE.MeshPhysicalMaterial({color: col, roughness: .25, clearcoat: .8});
  const c = new THREE.Mesh(new THREE.CylinderGeometry(.045, .042, .1, 20, 1, true), m); c.position.y = .05; g.add(c);
  const b = new THREE.Mesh(new THREE.CircleGeometry(.042, 20), m); b.rotation.x = Math.PI / 2; g.add(b);
  const coffee = new THREE.Mesh(new THREE.CircleGeometry(.043, 20), std('#3a2414', {roughness: .2})); coffee.rotation.x = -Math.PI / 2; coffee.position.y = .088; g.add(coffee);
  const h = new THREE.Mesh(new THREE.TorusGeometry(.028, .008, 8, 16, Math.PI), m); h.rotation.z = -Math.PI / 2; h.position.set(.045, .05, 0); g.add(h);
  g.traverse(o => { (o as THREE.Mesh).castShadow = true; }); return g; };
/** a brown paper grocery bag with oranges + a baguette poking out (origin at the base centre) */
export const makeBag = () => { const g = new THREE.Group(), paper = std('#b88a56', {roughness: .95});
  const b = new THREE.Mesh(new THREE.BoxGeometry(.3, .38, .2), paper); b.position.y = .19; b.castShadow = true; g.add(b);
  const top = new THREE.Mesh(new THREE.BoxGeometry(.31, .03, .21), std('#a87a48', {roughness: .95})); top.position.y = .375; g.add(top);
  const or = std('#f08a1c', {roughness: .5}); for (let i = 0; i < 3; i++) { const o = new THREE.Mesh(new THREE.SphereGeometry(.045, 14, 10), or); o.position.set(-.08 + i * .07, .4, -.03 + .04 * (i % 2)); g.add(o); }
  const bread = new THREE.Mesh(new THREE.CapsuleGeometry(.03, .26, 4, 8), std('#d8a050', {roughness: .7})); bread.position.set(.09, .45, .04); bread.rotation.z = -.4; g.add(bread);
  return g; };
/** a stylised round tree (trunk + three foliage blobs); leaves = the foliage material (recoloured for winter) */
export const makeTree = (seed: number, h = 5, leaves?: THREE.MeshStandardMaterial) => { const g = new THREE.Group();
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(.13, .2, h * .55, 9), std('#5a4030', {roughness: .9})); tr.position.y = h * .27; tr.castShadow = true; g.add(tr);
  const lm = leaves ?? std('#4f8a3a', {roughness: .8});
  for (let i = 0; i < 4; i++) { const r = h * (.22 + .08 * rnd(i, seed)); const s = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), lm);
    const p = s.geometry.attributes.position; for (let k = 0; k < p.count; k++) { const v = V(p.getX(k), p.getY(k), p.getZ(k)); v.multiplyScalar(1 + .12 * Math.sin(v.x * 9 + seed) * Math.cos(v.z * 7 + v.y * 5)); p.setXYZ(k, v.x, v.y, v.z); } s.geometry.computeVertexNormals();
    s.position.set((rnd(i, seed + 1) - .5) * h * .3, h * (.62 + .14 * rnd(i, seed + 2)), (rnd(i, seed + 3) - .5) * h * .3); s.castShadow = true; s.receiveShadow = true; g.add(s); }
  return g; };
