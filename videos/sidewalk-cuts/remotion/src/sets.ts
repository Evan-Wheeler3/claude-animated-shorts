// sidewalk-cuts sets, all procedural. Two places far apart in one scene:
//  STREET (origin): a suburban street on a cool, bright morning. The new sidewalk runs along x at z = 0: the
//    NEIGHBOUR's smooth uncut slab (x < 0) and the WORKER's slab (x > 0) that gets cut into squares. Lawns, two
//    clapboard houses with porches behind (z > 9), a verge with trees, a kerb and the road in front (z < 0), houses
//    across the road. setWinter(k) frosts the lawns, bares the trees and greys the sky (L05-L07).
//  XRAY (x = VX): a blueprint cut-away: one big section of slab on its gravel bed, the grooves + cracks inside it.
import * as THREE from 'three';
import {NOINK} from '../../../../templates/bridge/ink';
import {SLAB_T, SLAB_W, canvasTex, concreteTex, makeCrack, makeGroove, makeTree, rnd, slabPiece, std} from './props';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const VX = -400;
export const XRAY = V(VX, 0, 0);
/** the neighbour's slab: one smooth 7.4 m panel, split by the crack at NB_CRACK_X; the worker's: grooves every 1.5 m */
export const NB0 = -7.45, NB1 = -.05, NB_CRACK_X = -3.4, WK0 = .05, WK1 = 7.55;
export const GROOVES_X = [1.55, 3.05, 4.55, 6.05];
export const HOUSE_Z = 11;

const NOISE = `float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++){ s += a * n(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.1; a *= .5; } return s; }`;
const SKY_VS = 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const SKY_FS = `uniform vec3 hor, zen, sunDir; uniform float time, grey; varying vec3 vP; ${NOISE}
  void main(){ vec3 d = normalize(vP); float el = d.y;
    vec3 col = mix(hor, zen, pow(smoothstep(-.05, .6, el), .8));
    float sd = max(dot(d, normalize(sunDir)), 0.); col += vec3(1., .9, .7) * (pow(sd, 8.) * .25 + pow(sd, 200.) * 1.5) * (1. - grey);
    vec2 uv = d.xz / max(d.y + .15, .05) * .6 + vec2(time * .006, 0.); float cl = smoothstep(.45, .8, fbm(uv * 1.1)) * smoothstep(0., .2, el);
    vec3 cc = mix(vec3(1., .99, .97), vec3(.78, .8, .84), grey) - vec3(.12) * smoothstep(.6, .9, fbm(uv * 2.3 + 3.));
    col = mix(col, cc, cl * (.85 + .1 * grey)); col = mix(col, vec3(.74, .77, .82), grey * .45 * smoothstep(.0, .5, 1. - el));
    gl_FragColor = vec4(col, 1.); }`;

// ---------------- textures ----------------
/** clapboard siding: horizontal boards with a shadow line under each, faint grain */
const sidingTex = (base: string, seed: number) => canvasTex(512, 512, g => { g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 16; r++) { const y = r * 32; const gr = g.createLinearGradient(0, y, 0, y + 32); gr.addColorStop(0, 'rgba(255,255,255,.12)'); gr.addColorStop(.85, 'rgba(0,0,0,.04)'); gr.addColorStop(1, 'rgba(0,0,0,.32)');
    g.fillStyle = gr; g.fillRect(0, y, 512, 32); for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(0,0,0,${.03 * rnd(r * 30 + i, seed)})`; g.fillRect(512 * rnd(i, r + seed), y + 4 + 22 * rnd(i, r + seed + 1), 60 + 120 * rnd(i, seed + 2), 1); } } });
const shingleTex = (base: string, seed: number) => canvasTex(512, 512, g => { g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 20; r++) for (let c = -1; c < 13; c++) { const x = c * 42 + (r % 2) * 21, y = r * 26, l = rnd(r * 17 + c, seed); g.fillStyle = `rgba(${l > .5 ? '255,255,255' : '0,0,0'},${.12 * Math.abs(l - .5) * 2})`; g.fillRect(x + 1, y + 1, 40, 24);
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, y + 23, 42, 3); } });
const grassTex = (seed: number) => canvasTex(1024, 1024, g => { g.fillStyle = '#5d8f3a'; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 60; i++) { const x = 1024 * rnd(i, seed), y = 1024 * rnd(i, seed + 1), r = 60 + 160 * rnd(i, seed + 2); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, rnd(i, 3) > .5 ? 'rgba(130,170,70,.35)' : 'rgba(40,80,30,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  for (let i = 0; i < 40000; i++) { const x = 1024 * rnd(i, seed + 4), y = 1024 * rnd(i, seed + 5), l = rnd(i, seed + 6); g.strokeStyle = l > .6 ? `rgba(170,210,100,${.5 * l})` : `rgba(30,60,20,${.5 * (1 - l)})`; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3 * (rnd(i, 7) - .5), y - 6 - 6 * l); g.stroke(); } });
const asphaltTex = () => canvasTex(1024, 1024, g => { g.fillStyle = '#4a4a4e'; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 60000; i++) { const v = rnd(i, 41); g.fillStyle = v > .5 ? `rgba(220,220,225,${.22 * (v - .5)})` : `rgba(10,10,12,${.35 * v})`; const s = 1 + 2 * rnd(i, 42); g.fillRect(1024 * rnd(i, 43), 1024 * rnd(i, 44), s, s); }
  for (let i = 0; i < 12; i++) { g.strokeStyle = 'rgba(15,15,18,.6)'; g.lineWidth = 2; g.beginPath(); let x = 1024 * rnd(i, 45), y = 1024 * rnd(i, 46); g.moveTo(x, y); for (let j = 0; j < 8; j++) { x += 40 * (rnd(j, i + 47) - .5); y += 30 * rnd(j, i + 48); g.lineTo(x, y); } g.stroke(); } });
/** blueprint grid for the cut-away backdrop */
const gridTex = () => canvasTex(1024, 1024, g => { g.fillStyle = '#0d2a52'; g.fillRect(0, 0, 1024, 1024); g.strokeStyle = 'rgba(120,190,255,.25)'; g.lineWidth = 1;
  for (let i = 0; i <= 64; i++) { g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16, 1024); g.stroke(); g.beginPath(); g.moveTo(0, i * 16); g.lineTo(1024, i * 16); g.stroke(); }
  g.strokeStyle = 'rgba(150,210,255,.5)'; g.lineWidth = 2; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 1024); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(1024, i * 128); g.stroke(); } });
/** a section through concrete: grey paste with aggregate stones cut through */
const sectionTex = () => canvasTex(1024, 256, g => { g.fillStyle = '#a9a49a'; g.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 900; i++) { const x = 1024 * rnd(i, 51), y = 256 * rnd(i, 52), r = 2 + 9 * Math.pow(rnd(i, 53), 2); const l = 90 + 80 * rnd(i, 54);
    g.fillStyle = `rgb(${l},${l - 6},${l - 14})`; g.beginPath(); g.ellipse(x, y, r * (1 + .5 * rnd(i, 55)), r, rnd(i, 56) * 3, 0, 6.3); g.fill(); g.strokeStyle = 'rgba(40,36,30,.35)'; g.lineWidth = 1; g.stroke(); }
  for (let i = 0; i < 8000; i++) { g.fillStyle = `rgba(0,0,0,${.15 * rnd(i, 57)})`; g.fillRect(1024 * rnd(i, 58), 256 * rnd(i, 59), 2, 2); } });
const gravelTex = () => canvasTex(512, 256, g => { g.fillStyle = '#6a5a48'; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 1400; i++) { const x = 512 * rnd(i, 61), y = 256 * rnd(i, 62), r = 2 + 6 * rnd(i, 63), l = 70 + 70 * rnd(i, 64); g.fillStyle = `rgb(${l},${l - 8},${l - 18})`; g.beginPath(); g.ellipse(x, y, r, r * .7, rnd(i, 65) * 3, 0, 6.3); g.fill(); } });

export type Sets = {sky: THREE.Mesh; skyU: Record<string, THREE.IUniform>; street: THREE.Group; xray: THREE.Group;
  nbA: THREE.Mesh; nbB: THREE.Group; nbCrack: ReturnType<typeof makeCrack>; frost: THREE.Mesh; iceCrack: THREE.Mesh;
  grooves: ReturnType<typeof makeGroove>[]; joints: ReturnType<typeof makeCrack>[];
  secCrackA: ReturnType<typeof makeCrack>; secCrackB: ReturnType<typeof makeCrack>[]; secGrooves: THREE.Group; secSlab: THREE.Mesh;
  setWinter: (k: number) => void};

export const buildSets = (scene: THREE.Scene): Sets => {
  // ---------------- sky ----------------
  const skyU: Record<string, THREE.IUniform> = {hor: {value: new THREE.Color('#cfe2f2')}, zen: {value: new THREE.Color('#4f8ed0')}, sunDir: {value: V(.6, .35, .8).normalize()}, time: {value: 0}, grey: {value: 0}};
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), new THREE.ShaderMaterial({uniforms: skyU, vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, fog: false}));
  sky.renderOrder = -10; sky.layers.set(NOINK); scene.add(sky);

  // ---------------- STREET ----------------
  const street = new THREE.Group(); scene.add(street);
  const grassM: THREE.MeshStandardMaterial[] = [], leafM: THREE.MeshStandardMaterial[] = [];
  const lawn = (x: number, z: number, w: number, d: number, seed: number) => { const t = grassTex(seed); t.repeat.set(w / 4, d / 4); const m = new THREE.MeshStandardMaterial({map: t, roughness: .95, color: '#ffffff'}); grassM.push(m);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); p.rotation.x = -Math.PI / 2; p.position.set(x, .005, z); p.receiveShadow = true; street.add(p); return p; };
  lawn(0, 6.2, 60, 11, 1);                          // the front lawns
  lawn(0, -1.25, 60, 1.0, 2);                       // the verge between the sidewalk and the kerb
  lawn(0, -14.6, 60, 4, 3);                         // across the road
  const at = asphaltTex(); at.repeat.set(10, 2);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(60, 10.4), new THREE.MeshStandardMaterial({map: at, roughness: .85})); road.rotation.x = -Math.PI / 2; road.position.set(0, -.12, -7.15); road.receiveShadow = true; street.add(road);
  const kerbM = std('#a8a49c', {roughness: .85});
  for (const z of [-1.9, -12.4]) { const k = new THREE.Mesh(new THREE.BoxGeometry(60, .16, .18), kerbM); k.position.set(0, -.04, z); k.receiveShadow = k.castShadow = true; street.add(k); }
  const line = new THREE.Mesh(new THREE.PlaneGeometry(60, .12), new THREE.MeshBasicMaterial({color: '#e8c840'})); line.rotation.x = -Math.PI / 2; line.position.set(0, -.115, -7.15); street.add(line);
  // the sidewalk: old weathered squares either side, the two new slabs in the middle
  const oldM = (s: number) => { const t = canvasTex(512, 512, g => { const c = document.createElement('canvas'); void c; g.fillStyle = '#8f8a82'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 9000; i++) { const v = rnd(i, s); g.fillStyle = v > .5 ? `rgba(230,225,215,${.2 * (v - .5)})` : `rgba(30,28,24,${.3 * v})`; g.fillRect(512 * rnd(i, s + 1), 512 * rnd(i, s + 2), 2, 2); }
    for (let i = 0; i < 6; i++) { const x = 512 * rnd(i, s + 3), y = 512 * rnd(i, s + 4), r = 40 + 80 * rnd(i, s + 5); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(60,70,40,.18)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    g.strokeStyle = 'rgba(40,36,32,.7)'; g.lineWidth = 6; g.strokeRect(0, 0, 512, 512); }); return new THREE.MeshStandardMaterial({map: t, roughness: .9}); };
  for (let i = 0; i < 16; i++) { for (const sgn of [-1, 1]) { const x0 = sgn < 0 ? NB0 - 1.5 * (i + 1) - .03 : WK1 + .03 + 1.5 * i; const s = slabPiece(1.47, 10 + i, oldM(20 + i * 2 + (sgn > 0 ? 1 : 0))); s.position.set(x0, 0, 0); street.add(s); } }
  // the worker's new slab (fresh, a touch darker = still damp) + its grooves
  const wk = slabPiece(WK1 - WK0, 3); wk.position.set(WK0, 0, 0); street.add(wk); (wk.material as THREE.Material[])[2] && (((wk.material as THREE.MeshStandardMaterial[])[2]).color.set('#e6e2da'));
  const grooves = GROOVES_X.map(x => { const gr = makeGroove(); gr.g.position.set(x, SLAB_T + .0015, -SLAB_W / 2); street.add(gr.g); gr.set(0); return gr; });
  // the hairline cracks that form in the bottom of each groove (L08-L09: "only under the line")
  const joints = GROOVES_X.map((x, i) => { const c = makeCrack(70 + i, .0016, .01); c.m.position.set(x, SLAB_T + .0028, -SLAB_W / 2); street.add(c.m); c.set(0); return c; });
  // the neighbour's slab: two pieces under one smooth face; the crack ribbon over the join; piece B heaves (pivot = its far edge)
  const nbA = slabPiece(NB_CRACK_X - NB0, 5); nbA.position.set(NB0, 0, 0); street.add(nbA);
  const nbB = new THREE.Group(); nbB.position.set(NB1, 0, 0); street.add(nbB); const nbBm = slabPiece(NB1 - NB_CRACK_X, 6); nbBm.position.set(-(NB1 - NB_CRACK_X), 0, 0); nbB.add(nbBm);
  const nbCrack = makeCrack(7, .014, .3); nbCrack.m.position.set(NB_CRACK_X, SLAB_T + .002, -SLAB_W / 2); street.add(nbCrack.m); nbCrack.set(0);
  // frost: a pale, sparkly layer over everything near the ground (fades in with winter)
  const frostT = canvasTex(512, 512, g => { g.clearRect(0, 0, 512, 512); for (let i = 0; i < 14000; i++) { const v = rnd(i, 81); g.fillStyle = `rgba(240,248,255,${.15 + .5 * v})`; const s = 1 + 2.5 * rnd(i, 82); g.fillRect(512 * rnd(i, 83), 512 * rnd(i, 84), s, s); }
    for (let i = 0; i < 300; i++) { g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1; const x = 512 * rnd(i, 85), y = 512 * rnd(i, 86); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283 + rnd(i, 87); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 7, y + Math.sin(a) * 7); g.stroke(); } } }); frostT.repeat.set(12, 6);
  const frost = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.MeshStandardMaterial({map: frostT, transparent: true, opacity: 0, roughness: .4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4}));
  frost.rotation.x = -Math.PI / 2; frost.position.set(0, .02, 3); street.add(frost);
  // the ice in the crack: a thin bright sliver along the crack (shows in winter)
  const iceCrack = new THREE.Mesh(new THREE.BoxGeometry(.035, .01, SLAB_W * .96), new THREE.MeshPhysicalMaterial({color: '#dff2ff', roughness: .05, transmission: .3, emissive: '#9fd8ff', emissiveIntensity: .25})); iceCrack.position.set(NB_CRACK_X, SLAB_T + .004, 0); iceCrack.visible = false; street.add(iceCrack);

  // ---------------- houses ----------------
  const house = (cx: number, z: number, w: number, d: number, h: number, wall: string, trim: string, roofC: string, seed: number, ry = 0) => {
    const g = new THREE.Group(); g.position.set(cx, 0, z); g.rotation.y = ry; street.add(g);
    const st = sidingTex(wall, seed); st.repeat.set(w / 3, h / 3); const wallM = new THREE.MeshStandardMaterial({map: st, roughness: .75});
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallM); body.position.set(0, h / 2 + .3, d / 2); body.castShadow = body.receiveShadow = true; g.add(body);
    const found = new THREE.Mesh(new THREE.BoxGeometry(w + .1, .35, d + .1), std('#8a8478', {roughness: .9})); found.position.set(0, .17, d / 2); g.add(found);
    // gable roof (ridge along x)
    const rt = shingleTex(roofC, seed); rt.repeat.set(w / 2, 2); const roofM = new THREE.MeshStandardMaterial({map: rt, roughness: .85});
    const rh = h * .55, over = .45; const shape = new THREE.Shape(); shape.moveTo(-d / 2 - over, 0); shape.lineTo(0, rh); shape.lineTo(d / 2 + over, 0); shape.lineTo(-d / 2 - over, 0);
    const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, {depth: w + .6, bevelEnabled: false}), [roofM, roofM]); roof.rotation.y = Math.PI / 2; roof.position.set(-(w + .6) / 2, h + .3, d / 2); roof.castShadow = roof.receiveShadow = true; g.add(roof);
    const gable = new THREE.Shape(); gable.moveTo(-d / 2, 0); gable.lineTo(0, rh * .92); gable.lineTo(d / 2, 0); gable.lineTo(-d / 2, 0);
    for (const s of [-1, 1]) { const gm = new THREE.Mesh(new THREE.ShapeGeometry(gable), wallM); gm.rotation.y = s * Math.PI / 2; gm.position.set(s * w / 2 * .999, h + .3, d / 2); g.add(gm); }
    const trimM = std(trim, {roughness: .5}), glass = new THREE.MeshPhysicalMaterial({color: '#2a3a4a', roughness: .05, metalness: .1, clearcoat: 1}), warm = new THREE.MeshBasicMaterial({color: new THREE.Color('#ffd9a0').multiplyScalar(.9)});
    const win = (x: number, y: number, ww: number, wh: number) => { const f = new THREE.Mesh(new THREE.BoxGeometry(ww + .16, wh + .16, .08), trimM); f.position.set(x, y, -.02); g.add(f);
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), rnd(x * 7 + y, seed) > .55 ? warm : glass); gl.position.set(x, y, -.065); gl.rotation.y = Math.PI; g.add(gl);
      const mu = new THREE.Mesh(new THREE.BoxGeometry(.04, wh, .03), trimM); mu.position.set(x, y, -.08); g.add(mu); const mh = new THREE.Mesh(new THREE.BoxGeometry(ww, .04, .03), trimM); mh.position.set(x, y, -.08); g.add(mh);
      for (const s of [-1, 1]) { const sh = new THREE.Mesh(new THREE.BoxGeometry(ww * .42, wh + .1, .04), std(roofC, {roughness: .6})); sh.position.set(x + s * (ww / 2 + ww * .25 + .1), y, -.05); g.add(sh); } };
    win(-w * .3, 1.75, 1.1, 1.3); win(w * .3, 1.75, 1.1, 1.3); if (h > 3.6) { win(-w * .3, h - .5, .9, 1.0); win(w * .3, h - .5, .9, 1.0); }
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.1, .08), std(seed % 2 ? '#8a2a24' : '#2a4a6a', {roughness: .4})); door.position.set(0, 1.4, -.03); g.add(door);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(.04, 8, 6), new THREE.MeshStandardMaterial({color: '#d8b050', metalness: 1, roughness: .3})); knob.position.set(.36, 1.35, -.09); g.add(knob);
    // the porch: a deck, two columns, a little roof, steps down to the lawn
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.8, .12, 1.6), std('#9a8a76', {roughness: .8})); deck.position.set(0, .56, -.8); deck.castShadow = deck.receiveShadow = true; g.add(deck);
    for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.07, .08, 2.2, 10), trimM); c.position.set(s * 1.25, 1.7, -1.5); c.castShadow = true; g.add(c); }
    const pr = new THREE.Mesh(new THREE.BoxGeometry(3.1, .14, 1.9), roofM); pr.position.set(0, 2.85, -.85); pr.rotation.x = -.12; pr.castShadow = true; g.add(pr);
    for (let i = 0; i < 3; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(1.4, .17, .32), std('#a89a88', {roughness: .85})); sp.position.set(0, .42 - i * .15, -1.75 - i * .3); sp.receiveShadow = true; g.add(sp); }
    // the path to the sidewalk + bushes either side of the porch
    const plen = ry ? 1.4 : Math.max(.5, z - .75 - 2.6), path = new THREE.Mesh(new THREE.PlaneGeometry(1.1, plen), std('#a8a39a', {roughness: .9})); path.rotation.x = -Math.PI / 2; path.position.set(0, .008, -2.6 - plen / 2); g.add(path);
    const bm = std('#3f7a34', {roughness: .85}); leafM.push(bm);
    for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(.45 + .2 * rnd(i, seed), 1), bm); b.position.set((i < 3 ? -1 : 1) * (1.8 + .7 * (i % 3)), .35, -.4); b.castShadow = true; g.add(b); }
    return g; };
  house(-6.2, HOUSE_Z, 7, 6, 4.4, '#9cc0d8', '#f4f2ec', '#4a4e58', 1);                // the neighbour's (pale blue)
  house(6.4, HOUSE_Z, 7.4, 6, 4.4, '#f0d890', '#ffffff', '#5a4a40', 2);                // the worker's job (butter yellow)
  house(-18.5, HOUSE_Z + .5, 7, 6, 3.4, '#d8a8a0', '#f4f2ec', '#3a3a40', 3); house(18.5, HOUSE_Z + .3, 7, 6, 4.4, '#b8c8a0', '#ffffff', '#4a3a30', 4);
  for (let i = 0; i < 5; i++) house(-24 + i * 12, -16.6, 7, 6, i % 2 ? 4.4 : 3.4, ['#e8e0cc', '#a8c0d0', '#d0b8a0', '#c8d8b8', '#e0c8c8'][i], '#ffffff', ['#4a4e58', '#5a4a40', '#3a3a40'][i % 3], 10 + i, Math.PI);
  // trees on the verge + in the yards, a hydrant, two mailboxes, a low fence between the yards
  const leafTree = std('#4f8a3a', {roughness: .8}); leafM.push(leafTree);
  [[-10.5, -1.25, 5.5], [10.8, -1.25, 6], [-1.6, 8.8, 4.2], [13.5, 7, 5], [-14, 6.5, 5.5], [-22, -1.25, 6], [22, -1.25, 5.5], [-6, -14.6, 5], [8, -14.6, 6]].forEach(([x, z, h], i) => { const t = makeTree(i + 3, h, leafTree); t.position.set(x, 0, z); street.add(t); });
  { const red = std('#c8282a', {roughness: .4}); const hy = new THREE.Mesh(new THREE.CylinderGeometry(.11, .13, .6, 12), red); hy.position.set(-8.8, .3, -1.3); hy.castShadow = true; street.add(hy);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(.12, 12, 8, 0, 6.3, 0, 1.6), red); cap.position.set(-8.8, .6, -1.3); street.add(cap); }
  for (const [x, c] of [[-5.3, '#2a2a30'], [4.2, '#3a5a8a']] as [number, string][]) { const post = new THREE.Mesh(new THREE.BoxGeometry(.08, 1.05, .08), std('#5a4030')); post.position.set(x, .52, 1.05); street.add(post);
    const box = new THREE.Mesh(new THREE.CapsuleGeometry(.12, .3, 4, 10), std(c, {roughness: .35, metalness: .3})); box.rotation.x = Math.PI / 2; box.position.set(x, 1.12, 1.05); box.castShadow = true; street.add(box); }
  { const fm = std('#f2f0ea', {roughness: .6}); for (let i = 0; i < 26; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(.07, .8, .03), fm); p.position.set(.1, .4, 1.3 + i * .32); p.castShadow = true; street.add(p); }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(.04, .06, 8.3), fm); rail.position.set(.1, .6, 5.45); street.add(rail); }
  // a parked car across the road (simple), a recycling bin by the neighbour's path
  { const body = new THREE.MeshPhysicalMaterial({color: '#c84a3a', roughness: .3, clearcoat: 1}); const c = new THREE.Group(); c.position.set(9, -.12, -10.6); street.add(c);
    const lo = new THREE.Mesh(new THREE.BoxGeometry(4.2, .7, 1.8), body); lo.position.y = .6; lo.castShadow = true; c.add(lo); const up = new THREE.Mesh(new THREE.BoxGeometry(2.2, .6, 1.6), new THREE.MeshPhysicalMaterial({color: '#203040', roughness: .1, clearcoat: 1})); up.position.set(-.2, 1.2, 0); c.add(up);
    for (const [x, z] of [[-1.3, .9], [1.3, .9], [-1.3, -.9], [1.3, -.9]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.33, .33, .22, 16), std('#18181a')); w.rotation.x = Math.PI / 2; w.position.set(x, .33, z); c.add(w); } }
  { const bin = new THREE.Mesh(new THREE.BoxGeometry(.6, 1.0, .7), std('#2a6a3a', {roughness: .5})); bin.position.set(-8.2, .5, 1.6); bin.castShadow = true; street.add(bin); }

  // ---------------- XRAY: the blueprint cut-away ----------------
  const xray = new THREE.Group(); xray.position.copy(XRAY); scene.add(xray);
  const gt = gridTex(); gt.repeat.set(3, 3);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(14, 9), new THREE.MeshBasicMaterial({map: gt})); back.position.set(0, 1, -1.2); xray.add(back);
  const floorG = gridTex(); floorG.repeat.set(3, 2); const fl = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), new THREE.MeshBasicMaterial({map: floorG})); fl.rotation.x = -Math.PI / 2; fl.position.set(0, -.62, 1.5); xray.add(fl);
  // the section: 3.6 m of slab drawn 4x thick (0.4 m) for phone size, on a gravel bed
  const sec = sectionTex(); sec.repeat.set(2, 1);
  const secSlab = new THREE.Mesh(new THREE.BoxGeometry(3.6, .4, .6), [std('#9a958c'), std('#9a958c'), new THREE.MeshStandardMaterial({map: concreteTex(9, false), roughness: .8}), std('#9a958c'), new THREE.MeshStandardMaterial({map: sec, roughness: .9}), std('#9a958c')]);
  secSlab.position.set(0, .2, 0); secSlab.castShadow = true; xray.add(secSlab);
  const gv = new THREE.Mesh(new THREE.BoxGeometry(4.4, .6, .62), [std('#5a4a38'), std('#5a4a38'), std('#6a5a48'), std('#5a4a38'), new THREE.MeshStandardMaterial({map: gravelTex(), roughness: 1}), std('#5a4a38')]); gv.position.set(0, -.3, -.005); xray.add(gv);
  // grooves in the section (shown in L08): V-notches 1/4 deep at x = -0.9 and +0.9
  const secGrooves = new THREE.Group(); xray.add(secGrooves);
  for (const x of [-.9, .9]) { const n = new THREE.Mesh(new THREE.BoxGeometry(.05, .1, .61), std('#16304e', {roughness: 1})); n.position.set(x, .355, 0); secGrooves.add(n); }
  // cracks in the section face: A = a jagged tear through the middle (the uncut slab); B = a straight hairline under each groove
  const secCrackA = makeCrack(91, .012, .5); secCrackA.m.rotation.x = -Math.PI / 2; secCrackA.m.rotation.z = Math.PI / 2; secCrackA.m.scale.set(1, 1, .4 / SLAB_W); secCrackA.m.position.set(.05, .4, .305); xray.add(secCrackA.m); secCrackA.set(0);
  const secCrackB = [-.9, .9].map((x, i) => { const c = makeCrack(95 + i, .016, .08); c.m.rotation.x = Math.PI / 2; c.m.scale.set(1, 1, .305 / SLAB_W); c.m.position.set(x, .305, .306);   // grows down from the groove bottom, facing the camera xray.add(c.m); c.set(0); return c; });
  const xl = new THREE.PointLight('#cfe6ff', 6, 12, 1.2); xl.position.set(1, 2.5, 3); xray.add(xl);

  // ---------------- winter ----------------
  const g0 = new THREE.Color('#ffffff'), gW = new THREE.Color('#d8e4ee'), l0 = leafM.map(m => m.color.clone()), lW = new THREE.Color('#8a7a5a');
  const setWinter = (k: number) => { grassM.forEach(m => m.color.copy(g0).lerp(gW, k * .85)); leafM.forEach((m, i) => m.color.copy(l0[i]).lerp(lW, k * .8));
    (frost.material as THREE.MeshStandardMaterial).opacity = k * .9; skyU.grey.value = k; (skyU.hor.value as THREE.Color).set('#cfe2f2').lerp(new THREE.Color('#dde4ea'), k); (skyU.zen.value as THREE.Color).set('#4f8ed0').lerp(new THREE.Color('#8aa4c0'), k); };
  setWinter(0);
  return {sky, skyU, street, xray, nbA, nbB, nbCrack, frost, iceCrack, grooves, joints, secCrackA, secCrackB, secGrooves, secSlab, setWinter};
};
