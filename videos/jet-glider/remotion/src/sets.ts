// jet-glider sets, procedural + a few CC0 library cars (Quaternius Cars, Kenney Car Kit). Places far apart in one scene:
//  GATE (origin): an airport apron in warm evening light: the jet parked nose +z, a terminal + jet bridge behind,
//    taxi lines, a fuel truck, cones, baggage carts, light masts.
//  STRIP (x = SX): the old air-force runway turned drag strip, golden hour: a wide worn runway along z (landing
//    toward -z), drag lanes + a start tree, campers, tents, families, race cars, old hangars + a dead control tower,
//    prairie fields.
//  SKY (x = KX): nothing but the sky dome (cloud sea below at cruise; summer day for the sailplane).
//  COCKPIT (x = CX): the interior (props.ts makeCockpit) placed here; the sky shows through its windows.
//  XRAY (x = XX): a blueprint room with the cut-away wing tank (L12).
import * as THREE from 'three';
import {NOINK} from '../../../../templates/bridge/ink';
import {canvasTex, makeCamper, makeCockpit, makeFuelTruck, makeTank, makeTent, makeTree, rnd, std, type Cockpit, type Tank} from './props';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const SX = 3000, KX = -3000, CX = -400, XX = 600;
export const STRIP = V(SX, 0, 0), COCKPIT = V(CX, 0, 0), XRAY = V(XX, 0, 0), SKYP = V(KX, 0, 0);
/** the runway: centre x = 0 (strip local), 60 m wide, along z; the drag lanes on the -x half near the crowd */
export const RW = {w: 60, z0: -60, z1: 1800, stopZ: 32};

const NOISE = `float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 6; i++){ s += a * n(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.1; a *= .5; } return s; }`;
const SKY_VS = 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
// sea = 1: a sea of cloud tops below the horizon (cruise); else a hazy horizon colour (the ground meshes cover it)
const SKY_FS = `uniform vec3 hor, zen, sunDir, sunCol, below; uniform float time, sea, clouds, drift; varying vec3 vP; ${NOISE}
  void main(){ vec3 d = normalize(vP); float el = d.y; vec3 sd3 = normalize(sunDir);
    vec3 col = mix(hor, zen, pow(smoothstep(-.02, .55, el), .7));
    float sd = max(dot(d, sd3), 0.); col += sunCol * (pow(sd, 6.) * .35 + pow(sd, 400.) * 3.);
    vec2 uv = d.xz / max(d.y + .12, .04) * .55 + vec2(time * .004, 0.); float cl = smoothstep(.5, .85, fbm(uv * 1.2)) * smoothstep(0., .18, el) * clouds;
    vec3 cc = mix(vec3(1.), sunCol, .35) * (.85 + .2 * fbm(uv * 3.));
    col = mix(col, cc, cl * .8);
    if (el < 0.) {
      if (sea > .5) { vec2 q = d.xz / max(-d.y, .015) * .8 + vec2(drift, 0.); float c = fbm(q * .6), c2 = fbm(q * 2.1 + 4.);
        float lit = clamp(.55 + (fbm(q * .6 + sd3.xz * .08) - c) * 6., 0., 1.);
        vec3 top = mix(vec3(.62, .62, .72), vec3(1.0, .96, .9), lit) * mix(vec3(1.), sunCol, .45);
        vec3 cs = top * (.8 + .25 * c2); float hz = smoothstep(-.18, 0., el); col = mix(cs, hor * 1.02, hz * hz); }
      else col = mix(below, hor, smoothstep(-.08, 0., el)); }
    gl_FragColor = vec4(col, 1.); }`;

// ---------------- textures ----------------
export const asphaltTex = (base = '#4a4a4e', seed = 41, cracks = 12) => canvasTex(1024, 1024, g => { g.fillStyle = base; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 60000; i++) { const v = rnd(i, seed); g.fillStyle = v > .5 ? `rgba(220,220,225,${.22 * (v - .5)})` : `rgba(10,10,12,${.35 * v})`; const s = 1 + 2 * rnd(i, seed + 1); g.fillRect(1024 * rnd(i, seed + 2), 1024 * rnd(i, seed + 3), s, s); }
  for (let i = 0; i < 40; i++) { const x = 1024 * rnd(i, seed + 9), y = 1024 * rnd(i, seed + 10), r = 40 + 120 * rnd(i, seed + 11); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${rnd(i, 3) > .5 ? '20,20,22' : '120,118,112'},.18)`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  for (let i = 0; i < cracks; i++) { g.strokeStyle = 'rgba(15,15,18,.6)'; g.lineWidth = 2; g.beginPath(); let x = 1024 * rnd(i, seed + 5), y = 1024 * rnd(i, seed + 6); g.moveTo(x, y); for (let j = 0; j < 8; j++) { x += 40 * (rnd(j, i + seed + 7) - .5); y += 30 * rnd(j, i + seed + 8); g.lineTo(x, y); } g.stroke(); } });
const concreteTex = (seed = 1) => canvasTex(1024, 1024, g => { g.fillStyle = '#a8a49c'; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 40000; i++) { const v = rnd(i, seed); g.fillStyle = v > .5 ? `rgba(240,236,226,${.2 * (v - .5)})` : `rgba(30,28,24,${.25 * v})`; g.fillRect(1024 * rnd(i, seed + 1), 1024 * rnd(i, seed + 2), 2, 2); }
  for (let i = 0; i < 30; i++) { const x = 1024 * rnd(i, seed + 3), y = 1024 * rnd(i, seed + 4), r = 30 + 100 * rnd(i, seed + 5); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(40,36,30,.16)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  g.strokeStyle = 'rgba(40,36,32,.55)'; g.lineWidth = 4; g.strokeRect(0, 0, 1024, 1024); g.beginPath(); g.moveTo(512, 0); g.lineTo(512, 1024); g.moveTo(0, 512); g.lineTo(1024, 512); g.stroke(); });
const grassTex = (seed: number, dry = 0) => canvasTex(1024, 1024, g => { g.fillStyle = dry ? '#9a9a4a' : '#6a9a3a'; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 60; i++) { const x = 1024 * rnd(i, seed), y = 1024 * rnd(i, seed + 1), r = 60 + 160 * rnd(i, seed + 2); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, rnd(i, 3) > .5 ? 'rgba(200,190,90,.35)' : 'rgba(50,80,30,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  for (let i = 0; i < 40000; i++) { const x = 1024 * rnd(i, seed + 4), y = 1024 * rnd(i, seed + 5), l = rnd(i, seed + 6); g.strokeStyle = l > .6 ? `rgba(220,220,120,${.5 * l})` : `rgba(40,60,20,${.5 * (1 - l)})`; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3 * (rnd(i, 7) - .5), y - 6 - 6 * l); g.stroke(); } });
const gridTex = () => canvasTex(1024, 1024, g => { g.fillStyle = '#0d2a52'; g.fillRect(0, 0, 1024, 1024); g.strokeStyle = 'rgba(120,190,255,.25)'; g.lineWidth = 1;
  for (let i = 0; i <= 64; i++) { g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16, 1024); g.stroke(); g.beginPath(); g.moveTo(0, i * 16); g.lineTo(1024, i * 16); g.stroke(); }
  g.strokeStyle = 'rgba(150,210,255,.5)'; g.lineWidth = 2; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 1024); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(1024, i * 128); g.stroke(); } });
const glassFacade = () => canvasTex(1024, 512, g => { g.fillStyle = '#2a3a4c'; g.fillRect(0, 0, 1024, 512); for (let i = 0; i < 32; i++) { const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#6a8aa8'); gr.addColorStop(1, '#22303e'); g.fillStyle = gr; g.fillRect(i * 32 + 2, 4, 28, 504); }
  g.fillStyle = 'rgba(255,214,150,.7)'; for (let i = 0; i < 40; i++) g.fillRect(32 * Math.floor(32 * rnd(i, 3)) + 4, 300 + 180 * rnd(i, 4), 24, 30); g.fillStyle = '#c8ccd2'; g.fillRect(0, 0, 1024, 8); g.fillRect(0, 250, 1024, 6); });
const corrugated = (col: string, seed: number) => canvasTex(512, 512, g => { g.fillStyle = col; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 64; i++) { g.fillStyle = i % 2 ? 'rgba(0,0,0,.14)' : 'rgba(255,255,255,.08)'; g.fillRect(i * 8, 0, 4, 512); }
  for (let i = 0; i < 30; i++) { const x = 512 * rnd(i, seed), y = 512 * rnd(i, seed + 1), r = 20 + 60 * rnd(i, seed + 2); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(120,60,20,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); } });

export type Lib = Record<string, THREE.Object3D>;
export type Sets = {sky: THREE.Mesh; skyU: Record<string, THREE.IUniform>; gate: THREE.Group; strip: THREE.Group; xray: THREE.Group; cockpitG: THREE.Group; cockpit: Cockpit; tank: Tank;
  tree: ReturnType<typeof makeTree>; racers: THREE.Object3D[]; flags: THREE.Mesh[]};
const clone = (lib: Lib, id: string, s = 1) => { const o = lib[id]?.clone(true) ?? new THREE.Group(); o.scale.setScalar(s); o.traverse(q => { const m = q as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };

export const buildSets = (scene: THREE.Scene, lib: Lib): Sets => {
  const skyU: Record<string, THREE.IUniform> = {hor: {value: new THREE.Color('#f2c8a0')}, zen: {value: new THREE.Color('#3a6ab0')}, sunDir: {value: V(-.6, .15, .8).normalize()}, sunCol: {value: new THREE.Color('#ffb070')},
    below: {value: new THREE.Color('#8a9a7a')}, time: {value: 0}, sea: {value: 0}, clouds: {value: 1}, drift: {value: 0}};
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1800, 64, 32), new THREE.ShaderMaterial({uniforms: skyU, vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, fog: false}));
  sky.renderOrder = -10; sky.layers.set(NOINK); scene.add(sky);

  // ---------------- GATE ----------------
  const gate = new THREE.Group(); scene.add(gate);
  { const ct = concreteTex(3); ct.repeat.set(30, 30); const ap = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshStandardMaterial({map: ct, roughness: .85})); ap.rotation.x = -Math.PI / 2; ap.receiveShadow = true; gate.add(ap);
    const yl = new THREE.MeshBasicMaterial({color: '#e8c030'}); const lead = new THREE.Mesh(new THREE.PlaneGeometry(.3, 120), yl); lead.rotation.x = -Math.PI / 2; lead.position.set(0, .01, -20); gate.add(lead);
    const stop = new THREE.Mesh(new THREE.PlaneGeometry(6, .3), yl); stop.rotation.x = -Math.PI / 2; stop.position.set(0, .01, 20.4); gate.add(stop);
    for (const x of [-30, 30]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(.2, 200), new THREE.MeshBasicMaterial({color: '#e8e4dc'})); l.rotation.x = -Math.PI / 2; l.position.set(x, .01, 0); gate.add(l); }
    // the terminal: a long glass box ahead of the nose, a jet bridge reaching to the forward door
    const ft = glassFacade(); ft.repeat.set(6, 1); const term = new THREE.Mesh(new THREE.BoxGeometry(160, 12, 20), [std('#c8c4bc'), std('#c8c4bc'), std('#a8a49c'), std('#a8a49c'), new THREE.MeshStandardMaterial({map: ft, roughness: .15, metalness: .3}), std('#c8c4bc')]);
    term.position.set(0, 6, 46); term.rotation.y = Math.PI; gate.add(term);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(164, .8, 24), std('#8a8e96', {metalness: .6, roughness: .4})); roof.position.set(0, 12.4, 46); gate.add(roof);
    const br = new THREE.Group(); br.position.set(-6, 0, 36); gate.add(br);
    const tunnel = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 16), std('#d8d8d4', {roughness: .5})); tunnel.position.set(0, 5.4, -6); tunnel.rotation.x = -.06; tunnel.rotation.y = .32; br.add(tunnel);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, 4, 10), std('#6a6e76')); leg.position.set(-3.5, 2, -11); br.add(leg);
    // fuel truck under the right wing, cones round the nose + wingtips, baggage carts, light masts
    const ftk = makeFuelTruck(); ftk.position.set(12, 0, 8); ftk.rotation.y = -.15; gate.add(ftk);
    for (const p of [[0, 26], [-25, -8], [25, -8], [-4, -26], [5, 22]]) { const c = clone(lib, 'kenney-car-kit/cone', 1.1); c.position.set(p[0], 0, p[1]); gate.add(c); }
    for (let i = 0; i < 4; i++) { const cart = new THREE.Group(); cart.position.set(-16 - i * 3.2, 0, 14); gate.add(cart);
      const b = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.1, 2.4), std('#3a5aa8', {roughness: .5})); b.position.y = 1.0; cart.add(b); const top = new THREE.Mesh(new THREE.BoxGeometry(1.7, .1, 2.5), std('#d8d4cc')); top.position.y = 1.9; cart.add(top);
      for (const [x, z] of [[.7, .9], [-.7, .9], [.7, -.9], [-.7, -.9]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, .15, 12), std('#141416')); w.rotation.z = Math.PI / 2; w.position.set(x, .22, z); cart.add(w); } }
    for (const [x, z] of [[-40, 10], [40, 10], [-40, -60], [40, -60]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.3, .45, 26, 10), std('#8a8e96', {metalness: .6})); m.position.set(x, 13, z); gate.add(m);
      const hd = new THREE.Mesh(new THREE.BoxGeometry(3.5, 1, 1), new THREE.MeshStandardMaterial({color: '#f4f0e0', emissive: '#ffe8b0', emissiveIntensity: 1.2})); hd.position.set(x, 26, z); gate.add(hd); }
    // other jets parked far off + a hangar
    const hg = new THREE.Mesh(new THREE.BoxGeometry(70, 22, 50), new THREE.MeshStandardMaterial({map: corrugated('#c8ccd2', 3), roughness: .6, metalness: .3})); hg.position.set(-110, 11, -60); gate.add(hg); }

  // ---------------- STRIP ----------------
  const strip = new THREE.Group(); strip.position.copy(STRIP); scene.add(strip);
  const racers: THREE.Object3D[] = [], flags: THREE.Mesh[] = [];
  const tree = makeTree();
  { // prairie: a huge field, worn runway, the infield grass
    const gt = grassTex(5, 1); gt.repeat.set(660, 660); const fld = new THREE.Mesh(new THREE.PlaneGeometry(20000, 20000), new THREE.MeshStandardMaterial({map: gt, roughness: 1})); fld.rotation.x = -Math.PI / 2; fld.position.y = -.05; fld.receiveShadow = true; strip.add(fld);
    const at = asphaltTex('#56565a', 77, 40); at.repeat.set(6, 120); const rw = new THREE.Mesh(new THREE.PlaneGeometry(RW.w, RW.z1 - RW.z0), new THREE.MeshStandardMaterial({map: at, roughness: .9})); rw.rotation.x = -Math.PI / 2; rw.position.set(0, .01, (RW.z0 + RW.z1) / 2); rw.receiveShadow = true; strip.add(rw);
    // faded runway paint: the centreline dashes + threshold bars (old air-force paint), plus fresh drag-strip lanes near the crowd
    const faded = new THREE.MeshBasicMaterial({color: '#d8d4c8', transparent: true, opacity: .55});
    for (let z = 20; z < RW.z1 - 60; z += 60) { const d = new THREE.Mesh(new THREE.PlaneGeometry(.9, 30), faded); d.rotation.x = -Math.PI / 2; d.position.set(0, .02, z); strip.add(d); }
    for (let i = 0; i < 12; i++) { const b = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 45), faded); b.rotation.x = -Math.PI / 2; b.position.set(-26 + i * 4.7 + (i > 5 ? 2.5 : 0), .02, RW.z1 - 80); strip.add(b); }
    const white = new THREE.MeshBasicMaterial({color: '#f4f2ea'});
    for (const x of [-24, -18, -12]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(.25, 400), white); l.rotation.x = -Math.PI / 2; l.position.set(x, .025, 190); strip.add(l); }
    const sl = new THREE.Mesh(new THREE.PlaneGeometry(12, .5), white); sl.rotation.x = -Math.PI / 2; sl.position.set(-18, .025, -8); strip.add(sl);
    // dark burnout marks behind the start line
    const bm = new THREE.MeshBasicMaterial({color: '#141416', transparent: true, opacity: .55}); for (const x of [-21, -15]) for (const dx of [-.8, .8]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.35, 60), bm); m.rotation.x = -Math.PI / 2; m.position.set(x + dx, .028, 22); strip.add(m); }
    // the guardrail down the middle of the old runway (the drag strip's divider)
    const rail = std('#c8ccd2', {metalness: .8, roughness: .35}); const gr = new THREE.Mesh(new THREE.BoxGeometry(.08, .35, 600), rail); gr.position.set(-6, .55, 260); strip.add(gr);
    for (let z = -35; z < 560; z += 4) { const p = new THREE.Mesh(new THREE.BoxGeometry(.12, .7, .12), std('#7a7e86')); p.position.set(-6, .35, z); strip.add(p); }
    tree.g.position.set(-18, 0, -12); strip.add(tree.g);
    // the race cars: two in the lanes at the start, more in the pits
    const rc: [string, number, number, number, number][] = [['kenney-car-kit/race', -21, -6, Math.PI, 1.7], ['kenney-car-kit/race-future', -15, -6, Math.PI, 1.7], ['kenney-car-kit/race', -38, -14, Math.PI * .6, 1.7], ['kenney-car-kit/sedan-sports', -40, -4, Math.PI * .5, 1.7], ['cars/sportscar', -44, 6, Math.PI * .45, 1], ['cars/sportscar2', -36, 14, Math.PI * .55, 1], ['kenney-car-kit/van', -48, -10, Math.PI * .5, 1.8], ['kenney-car-kit/truck', -50, 2, Math.PI * .5, 1.8]];
    for (const [id, x, z, ry, s] of rc) { const c = clone(lib, id, s); c.position.set(x, 0, z); c.rotation.y = ry; strip.add(c); racers.push(c); }
    // campers, tents, cars parked along the -x edge of the runway + across its end (the crowd zone, z -40..30)
    const cols = ['#d8282a', '#2a6aa8', '#2a8a4a', '#e8a020', '#8a3aa8', '#2a2a30'];
    for (let i = 0; i < 9; i++) { const c = makeCamper(cols[i % 6], i); c.position.set(-62 - 6 * rnd(i, 2), 0, -36 + i * 9.5); c.rotation.y = Math.PI / 2 + (rnd(i, 3) - .5) * .2; strip.add(c); }
    for (let i = 0; i < 7; i++) { const c = makeCamper(cols[(i + 2) % 6], i + 20); c.position.set(-30 + i * 11, 0, -52 - 4 * rnd(i, 4)); c.rotation.y = (rnd(i, 5) - .5) * .3; strip.add(c); }
    for (let i = 0; i < 10; i++) { const t = makeTent(cols[(i + 3) % 6]); t.position.set(-54 + 12 * rnd(i, 6), 0, -30 + 6.5 * i); strip.add(t); }
    for (let i = 0; i < 14; i++) { const ids = ['cars/normalcar1', 'cars/normalcar2', 'cars/suv', 'cars/taxi']; const c = clone(lib, ids[i % 4], 1); c.position.set(-78 - 5 * (i % 2), 0, -40 + i * 5); c.rotation.y = Math.PI / 2; strip.add(c); }
    // bunting flags on lines between poles along the crowd edge
    for (let i = 0; i < 6; i++) { const z0 = -34 + i * 11, pole = (z: number) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 4.5, 8), std('#d8d4cc')); p.position.set(-31, 2.25, z); strip.add(p); };
      pole(z0); for (let k = 0; k < 10; k++) { const f = new THREE.Mesh(new THREE.ConeGeometry(.22, .5, 3), std(cols[k % 6], {side: THREE.DoubleSide})); f.rotation.x = Math.PI; f.position.set(-31, 4.1 - .5 * Math.sin(Math.PI * (k + .5) / 10), z0 + (k + .5) * 1.1); strip.add(f); flags.push(f); } }
    // a timing booth + a PA stand + hay bales at the start
    const bth = new THREE.Mesh(new THREE.BoxGeometry(4, 3, 3), std('#e8e4dc')); bth.position.set(-29, 1.5, -18); strip.add(bth); const bw = new THREE.Mesh(new THREE.BoxGeometry(4.02, .9, 2), std('#1a2230', {roughness: .1})); bw.position.set(-29, 2.2, -18); strip.add(bw);
    for (let i = 0; i < 8; i++) { const hb = new THREE.Mesh(new THREE.BoxGeometry(1.2, .6, .8), std('#d8b860', {roughness: 1})); hb.position.set(-27.5, .3, -40 + i * 1.3 + (i > 3 ? 30 : 0)); hb.rotation.y = Math.PI / 2; strip.add(hb); }
    // old base: hangars + a derelict control tower to the +x side, a tree line on the horizon
    for (let i = 0; i < 4; i++) { const h = new THREE.Group(); h.position.set(120 + i * 70, 0, 120 + 40 * i); h.rotation.y = -Math.PI / 2; strip.add(h);
      const shp = new THREE.Shape(); shp.moveTo(-25, 0); shp.absarc(0, 0, 25, Math.PI, 0, true); shp.lineTo(-25, 0);
      const hm = new THREE.Mesh(new THREE.ExtrudeGeometry(shp, {depth: 60, bevelEnabled: false}), new THREE.MeshStandardMaterial({map: corrugated(i % 2 ? '#8a8a84' : '#9a8a7a', i), roughness: .8, metalness: .2})); hm.scale.y = .55; h.add(hm);
      const door = new THREE.Mesh(new THREE.PlaneGeometry(36, 11), std('#3a3a3e')); door.position.set(0, 5.5, 60.05); h.add(door); }
    const tw = new THREE.Group(); tw.position.set(95, 0, 40); strip.add(tw); const tb = new THREE.Mesh(new THREE.BoxGeometry(5, 16, 5), std('#c8c0b0', {roughness: .9})); tb.position.y = 8; tw.add(tb);
    const cab = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4, 3.4, 8), std('#2a3038', {roughness: .2})); cab.position.y = 17.7; tw.add(cab); const ct2 = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.2, .5, 8), std('#c8c0b0')); ct2.position.y = 19.6; tw.add(ct2);
    const treeM = std('#3a5a2a', {roughness: .9}); for (let i = 0; i < 160; i++) { const a = rnd(i, 7) * Math.PI * 2, r = 900 + 300 * rnd(i, 8); if (Math.abs(Math.cos(a) * r) < 120) continue; const t = new THREE.Mesh(new THREE.IcosahedronGeometry(14 + 12 * rnd(i, 9), 0), treeM); t.position.set(Math.cos(a) * r, 8, Math.sin(a) * r); t.scale.y = .8; strip.add(t); }
    // the lake glinting beyond the far end (the town by the lake)
    const lake = new THREE.Mesh(new THREE.PlaneGeometry(4000, 1200), new THREE.MeshPhysicalMaterial({color: '#4a7aa8', roughness: .08, metalness: .1})); lake.rotation.x = -Math.PI / 2; lake.position.set(0, -.03, -1400); strip.add(lake); }

  // ---------------- COCKPIT + XRAY ----------------
  const cockpitG = new THREE.Group(); cockpitG.position.copy(COCKPIT); scene.add(cockpitG); const cockpit = makeCockpit(); cockpitG.add(cockpit.g);
  const xray = new THREE.Group(); xray.position.copy(XRAY); scene.add(xray);
  { const gt = gridTex(); gt.repeat.set(3, 3); const back = new THREE.Mesh(new THREE.PlaneGeometry(14, 9), new THREE.MeshBasicMaterial({map: gt})); back.position.set(0, 1.5, -1.6); xray.add(back);
    const fg = gridTex(); fg.repeat.set(3, 2); const fl = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), new THREE.MeshBasicMaterial({map: fg})); fl.rotation.x = -Math.PI / 2; fl.position.set(0, -.75, 1.4); xray.add(fl);
    const xl = new THREE.PointLight('#cfe6ff', 8, 14, 1.2); xl.position.set(1, 3, 3); xray.add(xl); }
  const tank = makeTank(); tank.g.position.set(0, 0, 0); xray.add(tank.g);
  return {sky, skyU, gate, strip, xray, cockpitG, cockpit, tank, tree, racers, flags};
};
