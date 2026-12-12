// jet-glider hero props, all procedural (metres, +Y up, the jet's nose toward local +Z):
//  - the jet: a wide-body twin (767-class: 48.5 m long, 47.6 m span) in an invented livery (white top, navy
//    cheatline, a navy tail with a white goose: no real airline's marks). Moving parts: fans (spin), the nose gear
//    (collapses back), the main gear, the ram-air turbine (drops out of the belly fairing).
//  - the cockpit interior (two seats, yokes, the glass panel whose six screens go black, the overhead panel, windows).
//  - the measuring stick, a clipboard, a hot dog, a fire extinguisher, a fuel truck, a sailplane, campers, bikes.
//  - the cut-away wing tank (the reveal): a glass tank, the fuel inside, the stick through its floor.
import * as THREE from 'three';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const rnd = (i: number, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
export const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, color = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
export const std = (color: string, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({color, roughness: .6, ...o});
const shadowAll = (g: THREE.Object3D) => g.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
export const tube = (parent: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material, seg = 10) => { const d = b.clone().sub(a), c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), seg), m);
  c.position.copy(a).add(b).multiplyScalar(.5); c.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); c.castShadow = true; parent.add(c); return c; };
const box = (parent: THREE.Object3D, w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; parent.add(b); return b; };

// ---------------- the jet ----------------
export const JET = {len: 48.5, span: 47.6, R: 2.5, yc: 4.4, nose: 24.5, tail: -24, wingY: 2.8, eng: 7.8, engY: 2.0, engR: 1.4, mainZ: -1.2, mainX: 4.7, noseGearZ: 18.2, noseCockpitZ: 21.8};
const NAVY = '#1d3566', GOLD = '#d8a640';
/** fuselage centre height + radius along z (local, the gear-down ground frame) */
export const fuse = (z: number) => { const {R, yc} = JET; let r = R, c = yc;
  if (z > 17) { const k = (z - 17) / (JET.nose - 17); r = R * Math.pow(Math.max(0, 1 - k * k), .5) * (1 - .1 * k); c = yc - .55 * k * k; }
  if (z < -11) { const k = (-11 - z) / (-11 - JET.tail); r = R * (1 - .8 * Math.pow(k, 1.25)); c = yc + 1.55 * Math.pow(k, 1.6); }
  return {r: Math.max(.02, r), c}; };
const liveryTex = () => canvasTex(2048, 1024, g => {
  // canvas x = along the body (0 = tail, 2048 = nose), canvas y = round the body (0 = top, .25 = +x side, .5 = belly, .75 = -x side)
  const X = (z: number) => (z - JET.tail) / JET.len * 2048, Y = (a: number) => a * 1024;
  g.fillStyle = '#f6f6f3'; g.fillRect(0, 0, 2048, 1024);
  g.fillStyle = '#c9ccd2'; g.fillRect(0, Y(.33), 2048, Y(.34));                       // the grey belly
  for (const s of [0, 1]) { const a = (v: number) => s ? 1 - v : v;
    g.fillStyle = NAVY; g.fillRect(0, Y(Math.min(a(.255), a(.3))), 2048, Y(.045));      // cheatline under the windows
    g.fillStyle = GOLD; g.fillRect(0, Y(Math.min(a(.303), a(.312))), 2048, Y(.009));
    // the cabin windows (one row), the doors
    for (let z = -16.5; z < 17.6; z += .53) { if (Math.abs(z - 9.5) < .7 || Math.abs(z + 2) < .5) continue; g.fillStyle = '#1a2230'; const x = X(z);
      g.beginPath(); g.ellipse(x, Y(a(.215)), 5, 9, 0, 0, 6.3); g.fill(); }
    g.strokeStyle = 'rgba(60,70,90,.7)'; g.lineWidth = 3;
    for (const z of [18.0, 9.5, -14.5]) { const x = X(z); g.strokeRect(x - 9, Y(Math.min(a(.13), a(.27))), 18, Y(.14)); }
    // the cockpit windows: a dark band wrapping the nose, with frames
    g.fillStyle = '#141a24'; const x0 = X(21.6), x1 = X(22.7); g.beginPath(); g.moveTo(x0, Y(a(.205))); g.lineTo(x1 + 6, Y(a(.16))); g.lineTo(x1 + 16, Y(a(.07))); g.lineTo(x0 + 22, Y(a(.075))); g.closePath(); g.fill();
    g.strokeStyle = '#e8e8e6'; g.lineWidth = 4; for (const f of [.4, .72]) { g.beginPath(); g.moveTo(x0 + (x1 - x0) * f, Y(a(.2))); g.lineTo(x0 + (x1 - x0) * f + 10, Y(a(.075))); g.stroke(); } }
  g.fillStyle = '#141a24'; g.fillRect(X(22.75), Y(.0) , X(23.15) - X(22.75), Y(.075)); g.fillRect(X(22.75), Y(.925), X(23.15) - X(22.75), Y(.075));
  // panel lines + grime
  g.strokeStyle = 'rgba(120,125,135,.35)'; g.lineWidth = 1.5; for (let z = -22; z < 22; z += 2.2) { g.beginPath(); g.moveTo(X(z), 0); g.lineTo(X(z), 1024); g.stroke(); }
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(90,90,100,${.03 * rnd(i, 3)})`; g.fillRect(2048 * rnd(i, 4), 1024 * rnd(i, 5), 30 + 80 * rnd(i, 6), 6); }
  g.fillStyle = '#2a2a2e'; g.fillRect(X(JET.nose - .5), 0, 2048, 1024);                       // the radome tip
});
const tailTex = () => canvasTex(1024, 1024, g => { g.fillStyle = NAVY; g.fillRect(0, 0, 1024, 1024);
  // a white goose in flight (an invented mark): body, neck, two wings
  g.save(); g.translate(560, 470); g.rotate(-.35); g.fillStyle = '#ffffff';
  g.beginPath(); g.ellipse(0, 0, 150, 52, 0, 0, 6.3); g.fill();
  g.beginPath(); g.moveTo(120, -20); g.quadraticCurveTo(230, -60, 300, -50); g.lineTo(310, -30); g.quadraticCurveTo(230, -25, 130, 20); g.fill();
  g.beginPath(); g.moveTo(-40, -30); g.quadraticCurveTo(-60, -230, 60, -330); g.quadraticCurveTo(10, -170, 50, -30); g.fill();
  g.beginPath(); g.moveTo(-20, 30); g.quadraticCurveTo(-120, 200, 0, 300); g.quadraticCurveTo(-30, 150, 60, 30); g.fill();
  g.restore(); g.fillStyle = GOLD; g.fillRect(0, 960, 1024, 24); });

export type Jet = {g: THREE.Group; body: THREE.Group; fans: THREE.Object3D[]; noseGear: THREE.Group; mainGear: THREE.Group[]; rat: THREE.Group; ratProp: THREE.Object3D; gear: (down: boolean) => void;
  beacon: THREE.Mesh[]; exhaust: THREE.Vector3[]; noseTip: THREE.Vector3; noseBottom: THREE.Vector3};
export const makeJet = (): Jet => {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const white = new THREE.MeshPhysicalMaterial({color: '#f4f4f2', roughness: .35, clearcoat: .6, clearcoatRoughness: .25}), grey = std('#b8bcc4', {roughness: .4, metalness: .5}),
    dark = std('#1c1d22', {roughness: .5}), navy = new THREE.MeshPhysicalMaterial({color: NAVY, roughness: .35, clearcoat: .5}), tyre = std('#141416', {roughness: .85}), chrome = std('#c8ccd2', {metalness: 1, roughness: .25});
  // fuselage: rings along z with UVs into the livery
  { const NZ = 120, NA = 48, pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= NZ; i++) { const z = JET.tail + (JET.nose - JET.tail) * (i / NZ), {r, c} = fuse(z);
      for (let j = 0; j <= NA; j++) { const a = j / NA * Math.PI * 2; pos.push(Math.sin(a) * r, c + Math.cos(a) * r * 1.04, z); uv.push(i / NZ, j / NA); } }
    for (let i = 0; i < NZ; i++) for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, b = a + NA + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const t = liveryTex(); t.flipY = false; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({map: t, roughness: .32, clearcoat: .7, clearcoatRoughness: .2, side: THREE.DoubleSide})); m.name = 'fuselage'; body.add(m); }
  // wings (low, swept, 6 deg dihedral) + the belly fairing
  const planform = (pts: [number, number][], thick: number, m: THREE.Material) => { const s = new THREE.Shape(); pts.forEach(([x, z], i) => i ? s.lineTo(x, z) : s.moveTo(x, z));
    const geo = new THREE.ExtrudeGeometry(s, {depth: thick, bevelEnabled: true, bevelThickness: thick * .35, bevelSize: thick * .35, bevelSegments: 3}); geo.rotateX(Math.PI / 2); geo.translate(0, thick / 2, 0); return new THREE.Mesh(geo, m); };
  const wingPts: [number, number][] = [[1.5, 5.4], [23.8, -8.2], [23.8, -10.4], [9.2, -5.4], [1.5, -5.6]];
  for (const s of [1, -1]) { const w = planform(wingPts.map(([x, z]) => [x * s, z] as [number, number]).reverse(), .42, white); w.rotation.z = s * .105; w.position.set(0, JET.wingY, 0); w.name = 'wing'; body.add(w);
    // a navy wingtip + grey flap track fairings under the wing
    const tip = box(w, .5, .5, 2.3, s * 23.7, .05, -9.3, navy); void tip;
    for (const x of [5.5, 10, 14.5, 18]) { const f = new THREE.Mesh(new THREE.CapsuleGeometry(.16, 1.6, 4, 8), grey); f.rotation.x = Math.PI / 2; f.position.set(s * x, -.2, -5.3 - (x - 5) * .32); w.add(f); }
    // the engine: nacelle (lathe), fan (spins), spinner, exhaust cone, pylon
    const eng = new THREE.Group(); eng.position.set(s * JET.eng, JET.engY, 5.6); body.add(eng);
    const prof: THREE.Vector2[] = []; for (let i = 0; i <= 20; i++) { const k = i / 20; prof.push(new THREE.Vector2(JET.engR * (.92 + .12 * Math.sin(Math.PI * Math.min(1, k * 1.4)) - .25 * Math.pow(Math.max(0, k - .6) / .4, 2)), -k * 5.2)); }
    const nac = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), white); nac.rotation.x = -Math.PI / 2; nac.material = new THREE.MeshPhysicalMaterial({color: '#f4f4f2', roughness: .3, clearcoat: .6, side: THREE.DoubleSide}); eng.add(nac);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(JET.engR * .93, .09, 10, 40), chrome); eng.add(lip);
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(JET.engR * .88, JET.engR * .88, 1.0, 32, 1, true), dark); inner.rotation.x = Math.PI / 2; inner.position.z = -.5; inner.material = std('#1c1d22', {side: THREE.BackSide}); eng.add(inner);
    const fan = new THREE.Group(); fan.position.z = -.6; eng.add(fan);
    const ft = canvasTex(512, 512, q => { q.fillStyle = '#26282e'; q.fillRect(0, 0, 512, 512); q.translate(256, 256); for (let i = 0; i < 34; i++) { q.rotate(Math.PI * 2 / 34); q.fillStyle = i % 2 ? '#8a8e96' : '#6a6e76';
      q.beginPath(); q.moveTo(20, -4); q.quadraticCurveTo(140, -30, 250, -16); q.lineTo(250, 8); q.quadraticCurveTo(140, 6, 20, 6); q.fill(); } });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(JET.engR * .88, 40), std('#ffffff', {map: ft, roughness: .4, metalness: .6})); fan.add(disc);
    const spin = new THREE.Mesh(new THREE.ConeGeometry(.42, .9, 24), std('#d8dade', {metalness: .8, roughness: .25})); spin.rotation.x = Math.PI / 2; spin.position.z = .4; fan.add(spin);
    // a white swirl on the spinner so the spin reads
    const sw = new THREE.Mesh(new THREE.PlaneGeometry(.08, .5), new THREE.MeshBasicMaterial({color: '#202020', side: THREE.DoubleSide})); sw.position.set(.12, .1, .45); sw.rotation.set(-.6, 0, .4); fan.add(sw);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(.6, 1.6, 24), grey); cone.rotation.x = -Math.PI / 2; cone.position.z = -5.6; eng.add(cone);
    const nz = new THREE.Mesh(new THREE.CylinderGeometry(JET.engR * .72, JET.engR * .8, .8, 32, 1, true), std('#5a5c62', {metalness: .7, roughness: .45, side: THREE.DoubleSide})); nz.rotation.x = Math.PI / 2; nz.position.z = -5.1; eng.add(nz);
    const py = box(eng, .45, 1.2, 4.8, 0, JET.engR + .35, -2.6, white); py.rotation.x = -.05;
    fan.name = 'fan'; (g.userData.fans ??= []).push(fan); (g.userData.exh ??= []).push(V(s * JET.eng, JET.engY, 5.6 - 5.9)); }
  { const f = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.MeshPhysicalMaterial({color: '#e8e9ea', roughness: .4, clearcoat: .4})); f.scale.set(2.9, 1.0, 9.5); f.position.set(0, JET.yc - 2.0, .4); body.add(f); }
  // fin + horizontal stabilisers
  { const s = new THREE.Shape(); s.moveTo(-14.2, 0); s.lineTo(-20.2, 9.4); s.lineTo(-23.4, 9.4); s.lineTo(-23.6, 0); s.lineTo(-14.2, 0);
    const geo = new THREE.ExtrudeGeometry(s, {depth: .42, bevelEnabled: true, bevelThickness: .12, bevelSize: .12, bevelSegments: 2}); geo.translate(0, 0, -.21);
    const t = tailTex(); t.repeat.set(1 / 10, 1 / 9.6); t.offset.set(23.8 / 10, 0); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    const fin = new THREE.Mesh(geo, [new THREE.MeshPhysicalMaterial({map: t, roughness: .35, clearcoat: .6}), navy]); fin.rotation.y = -Math.PI / 2; fin.position.set(0, JET.yc + 1.1, 0); fin.name = 'fin'; body.add(fin); }   // shape x -> world z
  for (const s of [1, -1]) { const st = planform(([[.3, -17.2], [9.3, -22.4], [9.3, -24.0], [.3, -23.2]] as [number, number][]).map(([x, z]) => [x * s, z] as [number, number]).reverse(), .26, white);
    st.position.set(0, JET.yc + .55, 0); st.rotation.z = s * .12; body.add(st); }
  // beacons: red on the belly + the fin top
  const beacon = [V(0, JET.yc - 2.5, 2), V(0, JET.yc + 1.2 + 9.5, -22.5)].map(p => { const b = new THREE.Mesh(new THREE.SphereGeometry(.14, 10, 8), new THREE.MeshBasicMaterial({color: '#ff2a1a'})); b.position.copy(p); body.add(b); return b; });
  // landing gear: two main bogies (4 wheels) + the nose gear (2 wheels; pivots at its top to fold back)
  const mainGear = [1, -1].map(s => { const gg = new THREE.Group(); gg.position.set(s * JET.mainX, 0, JET.mainZ); body.add(gg);
    tube(gg, V(0, .7, 0), V(0, JET.wingY + .2, 0), .2, chrome); tube(gg, V(0, .8, .9), V(0, .8, -.9), .12, chrome);
    for (const z of [.75, -.75]) for (const x of [.45, -.45]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.62, .62, .42, 24), tyre); w.rotation.z = Math.PI / 2; w.position.set(x, .62, z); gg.add(w);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .44, 16), grey); hub.rotation.z = Math.PI / 2; hub.position.copy(w.position); gg.add(hub); }
    return gg; });
  const noseGear = new THREE.Group(); { const top = fuse(JET.noseGearZ).c - fuse(JET.noseGearZ).r + .1; noseGear.position.set(0, top, JET.noseGearZ); body.add(noseGear);
    tube(noseGear, V(0, 0, 0), V(0, -top + .45, 0), .14, chrome); tube(noseGear, V(0, -.3, 0), V(0, -top * .55, -1.1), .07, grey);
    for (const x of [.3, -.3]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.45, .45, .3, 20), tyre); w.rotation.z = Math.PI / 2; w.position.set(x, -top + .45, 0); noseGear.add(w); } }
  // the ram-air turbine: an arm hinged in the right belly fairing (+x side), a two-blade prop on its end
  const rat = new THREE.Group(); rat.position.set(1.6, JET.yc - 2.7, 3.2); body.add(rat);
  tube(rat, V(0, 0, 0), V(0, -1.3, 0), .07, grey); const ratProp = new THREE.Group(); ratProp.position.set(0, -1.3, .25); rat.add(ratProp);
  for (const a of [0, Math.PI]) { const b = new THREE.Mesh(new THREE.BoxGeometry(.12, .85, .03), std('#2a2a2e')); b.geometry.translate(0, .42, 0); b.rotation.z = a; ratProp.add(b); }
  const hub2 = new THREE.Mesh(new THREE.SphereGeometry(.1, 10, 8), std('#e8c020')); ratProp.add(hub2);
  shadowAll(g);
  const fans = g.userData.fans as THREE.Object3D[];
  const gear = (down: boolean) => { noseGear.visible = down; mainGear.forEach(m => { m.visible = down; }); };
  return {g, body, fans, noseGear, mainGear, rat, ratProp, gear, beacon, exhaust: g.userData.exh as THREE.Vector3[], noseTip: V(0, JET.yc - .55, JET.nose), noseBottom: V(0, fuse(20).c - fuse(20).r, 20)};
};

// ---------------- the cockpit ----------------
/** cockpit interior (local: pilots face +z; captain = left seat = +x; co-pilot = -x). Screens: 6 planes on the panel. */
export const CP = {seatX: .58, seatZ: 0, panelZ: 1.05, eye: 1.22, w: 3.0};
const screenTex = (kind: 'pfd' | 'nd' | 'eicas' | 'eicas2', alert = false) => canvasTex(512, 512, g => { g.fillStyle = '#05070a'; g.fillRect(0, 0, 512, 512);
  if (kind === 'pfd') { g.save(); g.beginPath(); g.arc(256, 250, 170, 0, 6.3); g.clip(); g.fillStyle = '#2a7ad8'; g.fillRect(0, 0, 512, 250); g.fillStyle = '#8a5a2a'; g.fillRect(0, 250, 512, 262);
      g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 250); g.lineTo(512, 250); g.stroke(); for (let i = -3; i <= 3; i++) if (i) { g.beginPath(); g.moveTo(216, 250 - i * 28); g.lineTo(296, 250 - i * 28); g.stroke(); } g.restore();
      g.strokeStyle = '#ffd23a'; g.lineWidth = 8; g.beginPath(); g.moveTo(170, 250); g.lineTo(230, 250); g.lineTo(240, 265); g.moveTo(342, 250); g.lineTo(282, 250); g.lineTo(272, 265); g.stroke();
      g.fillStyle = '#3a3c44'; g.fillRect(20, 80, 60, 340); g.fillRect(432, 80, 60, 340); g.fillStyle = '#fff'; g.font = '24px monospace'; g.fillText('280', 24, 258); g.fillText('410', 436, 258); }
  if (kind === 'nd') { g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(256, 430, 330, Math.PI * 1.2, Math.PI * 1.8); g.stroke();
      g.strokeStyle = '#ff4ae0'; g.lineWidth = 4; g.beginPath(); g.moveTo(256, 430); g.lineTo(290, 260); g.lineTo(250, 90); g.stroke(); g.fillStyle = '#3aff6a'; g.font = '22px monospace'; g.fillText('YWG', 262, 90);
      g.strokeStyle = '#3aff6a'; g.beginPath(); g.moveTo(246, 440); g.lineTo(266, 440); g.lineTo(256, 410); g.closePath(); g.stroke(); }
  if (kind === 'eicas' || kind === 'eicas2') { for (const [x, y] of [[150, 130], [362, 130], [150, 330], [362, 330]]) { g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 70, Math.PI * .8, Math.PI * 2.1); g.stroke();
      g.strokeStyle = '#3aff6a'; g.lineWidth = 6; g.beginPath(); g.moveTo(x, y); const a = Math.PI * (kind === 'eicas' ? 1.7 : 1.1); g.lineTo(x + Math.cos(a) * 62, y + Math.sin(a) * 62); g.stroke(); }
    if (kind === 'eicas2') { g.fillStyle = '#fff'; g.font = 'bold 30px monospace'; g.fillText('FUEL', 210, 470); }
    if (alert) { g.fillStyle = '#ffb21a'; g.font = 'bold 34px monospace'; g.fillText('FUEL PRESS L', 120, 470); } } });
export type Cockpit = {g: THREE.Group; screens: THREE.Mesh[]; alert: THREE.Mesh; caution: THREE.Mesh[]; setPower: (k: number) => void; setAlert: (on: boolean, blink: boolean) => void};
export const makeCockpit = (): Cockpit => {
  const g = new THREE.Group(), W = CP.w, wall = std('#5c6068', {roughness: .75}), trim = std('#3a3d44', {roughness: .6}), fabric = std('#2a2c34', {roughness: .95}), sheep = std('#d8cdb8', {roughness: 1});
  box(g, W, .05, 3.4, 0, 0, -.2, std('#2e3036', {roughness: .9}));                                         // floor
  box(g, W, .05, 2.6, 0, 2.15, -.6, wall);                                                                 // ceiling
  // the overhead panel, sloping down to the windshield
  const ot = canvasTex(512, 512, q => { q.fillStyle = '#4a4e56'; q.fillRect(0, 0, 512, 512); for (let i = 0; i < 18; i++) for (let j = 0; j < 14; j++) { const x = 16 + j * 35, y = 14 + i * 28;
    q.fillStyle = '#1a1c20'; q.fillRect(x, y, 22, 16); q.fillStyle = rnd(i * 14 + j, 3) > .85 ? '#ffd23a' : rnd(i * 14 + j, 4) > .9 ? '#4ae0ff' : '#c8ccd4'; q.fillRect(x + 8, y + 4, 6, 8); } });
  const ov = box(g, W * .55, .06, 1.3, 0, 2.02, .5, std('#ffffff', {map: ot, roughness: .6})); ov.rotation.x = .38;
  // side walls with a side window each; back wall + door
  for (const s of [1, -1]) { const sw = box(g, .06, 2.2, 3.4, s * W / 2, 1.08, -.2, wall); void sw;
    const win = new THREE.Mesh(new THREE.PlaneGeometry(.9, .55), new THREE.MeshPhysicalMaterial({color: '#bcd4ee', roughness: .02, transmission: .9, transparent: true, opacity: .15})); win.position.set(s * (W / 2 - .04), 1.55, .55); win.rotation.y = -s * Math.PI / 2; g.add(win); }
  box(g, W, 2.2, .06, 0, 1.08, -1.9, wall); box(g, .8, 1.9, .03, 0, .97, -1.86, trim);
  // the windshield frame: a front wall above the glareshield with four window openings (the sky shows through)
  { const s = new THREE.Shape(); s.moveTo(-W / 2, 0); s.lineTo(W / 2, 0); s.lineTo(W / 2, .85); s.lineTo(-W / 2, .85); s.lineTo(-W / 2, 0);
    for (const [x0, x1] of [[-1.3, -.72], [-.66, -.04], [.04, .66], [.72, 1.3]]) { const h = new THREE.Path(); h.moveTo(x0, .1); h.lineTo(x1, .1); h.lineTo(x1 - .04, .7); h.lineTo(x0 + .04, .7); h.lineTo(x0, .1); s.holes.push(h); }
    const fw = new THREE.Mesh(new THREE.ShapeGeometry(s), std('#4a4e56', {side: THREE.DoubleSide})); fw.position.set(0, 1.36, CP.panelZ + .45); fw.rotation.x = -.35; g.add(fw); }
  // the glareshield + the main panel (faces the pilots, -z) + the pedestal between the seats
  box(g, W * .9, .12, .55, 0, 1.36, CP.panelZ + .2, std('#1e2024', {roughness: .9}));
  const panel = box(g, W * .9, .62, .1, 0, 1.0, CP.panelZ, trim); void panel;
  const ped = box(g, .5, .7, 1.1, 0, .45, .35, trim); ped.rotation.x = -.2;
  for (let i = 0; i < 2; i++) { const th = box(g, .05, .22, .05, -.06 + i * .12, .88, .6, chrome0()); th.rotation.x = -.4; }
  // the master caution lights on the glareshield (amber; blink in L03)
  const caution = [1, -1].map(s => { const c = new THREE.Mesh(new THREE.BoxGeometry(.08, .05, .02), new THREE.MeshBasicMaterial({color: '#3a2a10'})); c.position.set(s * .9, 1.36, CP.panelZ - .07); g.add(c); return c; });
  // six screens
  const kinds: ['pfd' | 'nd' | 'eicas' | 'eicas2', number, number][] = [['pfd', .95, 1.06], ['nd', .55, 1.06], ['eicas', 0, 1.13], ['eicas2', 0, .86], ['nd', -.55, 1.06], ['pfd', -.95, 1.06]];
  const screens = kinds.map(([k, x, y]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.3, .28), new THREE.MeshBasicMaterial({map: screenTex(k), toneMapped: false, color: new THREE.Color(1.15, 1.15, 1.15)})); m.position.set(x, y, CP.panelZ - .052); m.rotation.y = Math.PI; m.userData.k = k; g.add(m); return m; });
  const alert = new THREE.Mesh(new THREE.PlaneGeometry(.3, .28), new THREE.MeshBasicMaterial({map: screenTex('eicas', true), toneMapped: false})); alert.position.copy(screens[2].position).add(V(0, 0, -.002)); alert.rotation.y = Math.PI; alert.visible = false; g.add(alert);
  // seats (sheepskin covers) + yokes
  for (const s of [1, -1]) { const x = s * CP.seatX; box(g, .55, .12, .55, x, .5, CP.seatZ, fabric); const back = box(g, .55, .8, .14, x, .95, CP.seatZ - .3, sheep); back.rotation.x = -.12;
    box(g, .3, .2, .1, x, 1.45, CP.seatZ - .36, sheep); box(g, .12, .45, .12, x, .22, CP.seatZ, trim);
    for (const a of [1, -1]) box(g, .06, .05, .45, x + a * .3, .72, CP.seatZ, trim);
    const col = tube(g, V(x, .1, CP.seatZ + .75), V(x, .72, CP.seatZ + .62), .035, trim); void col;
    const yk = new THREE.Mesh(new THREE.TorusGeometry(.13, .02, 8, 20, Math.PI), std('#2a2c30')); yk.position.set(x, .76, CP.seatZ + .6); yk.rotation.set(-.2, 0, Math.PI); g.add(yk); }
  shadowAll(g); screens.forEach(s => { s.castShadow = false; });
  const setPower = (k: number) => screens.forEach(s => { (s.material as THREE.MeshBasicMaterial).color.setScalar(1.15 * k); });
  const setAlert = (on: boolean, blink: boolean) => { alert.visible = on; caution.forEach(c => (c.material as THREE.MeshBasicMaterial).color.set(on && blink ? '#ffb21a' : '#3a2a10')); };
  return {g, screens, alert, caution, setPower, setAlert};
};
function chrome0() { return std('#c8ccd2', {metalness: 1, roughness: .3}); }

// ---------------- small props ----------------
/** the measuring stick (a tall rod with black marks every 5 cm, a red tip); origin at the bottom */
export const makeStick = (len = 1.6) => { const g = new THREE.Group();
  const t = canvasTex(64, 1024, q => { q.fillStyle = '#e8c87a'; q.fillRect(0, 0, 64, 1024); q.fillStyle = '#1a1612'; for (let i = 0; i < 32; i++) q.fillRect(0, i * 32, i % 2 ? 26 : 50, 5); q.fillStyle = '#c8282a'; q.fillRect(0, 0, 64, 60); });
  const r = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, len, 10), new THREE.MeshStandardMaterial({map: t, roughness: .6})); r.position.y = len / 2; r.castShadow = true; g.add(r); return g; };
export const makeClipboard = () => { const g = new THREE.Group();
  box(g, .24, .32, .012, 0, 0, 0, std('#8a5a30', {roughness: .7}));
  const pt = canvasTex(256, 320, q => { q.fillStyle = '#fbfaf4'; q.fillRect(0, 0, 256, 320); q.strokeStyle = '#3a4a7a'; q.lineWidth = 3; for (let i = 0; i < 9; i++) { q.beginPath(); q.moveTo(20, 50 + i * 28); q.lineTo(60 + 170 * rnd(i, 3), 50 + i * 28); q.stroke(); }
    q.fillStyle = '#1a1a1a'; q.font = 'bold 40px sans-serif'; q.fillText('x 1.77', 40, 300); });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(.21, .27), new THREE.MeshStandardMaterial({map: pt, roughness: .9})); p.position.set(0, -.015, .007); g.add(p);
  box(g, .1, .03, .02, 0, .15, .01, std('#c8ccd2', {metalness: 1, roughness: .3})); return g; };
export const makeHotDog = () => { const g = new THREE.Group();
  const bun = new THREE.Mesh(new THREE.CapsuleGeometry(.035, .13, 4, 10), std('#d8a050', {roughness: .8})); bun.rotation.z = Math.PI / 2; bun.scale.set(1, 1, .8); g.add(bun);
  const dog = new THREE.Mesh(new THREE.CapsuleGeometry(.018, .17, 4, 8), std('#b8442a', {roughness: .4})); dog.rotation.z = Math.PI / 2; dog.position.y = .03; g.add(dog);
  const must = new THREE.Mesh(new THREE.TorusGeometry(.06, .006, 6, 20, Math.PI * 2), std('#f2c81a', {roughness: .3})); must.scale.set(1.3, .15, .2); must.position.y = .05; g.add(must); return g; };
export const makeExtinguisher = () => { const g = new THREE.Group(), red = new THREE.MeshPhysicalMaterial({color: '#d4201a', roughness: .3, clearcoat: .8});
  const c = new THREE.Mesh(new THREE.CapsuleGeometry(.08, .36, 6, 14), red); c.position.y = .26; g.add(c);
  box(g, .05, .08, .05, 0, .5, 0, std('#2a2a2e')); const lever = box(g, .03, .02, .16, 0, .55, .05, std('#c8ccd2', {metalness: 1, roughness: .3})); void lever;
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(.1, .12), std('#f4f2ea')); lab.position.set(0, .28, .082); g.add(lab);
  tube(g, V(.03, .5, 0), V(.12, .3, .12), .012, std('#1a1a1a')); const nz = new THREE.Mesh(new THREE.ConeGeometry(.03, .1, 10), std('#1a1a1a')); nz.position.set(.12, .26, .14); nz.rotation.x = Math.PI; g.add(nz);
  shadowAll(g); return g; };
export const makeFuelTruck = () => { const g = new THREE.Group(), body = new THREE.MeshPhysicalMaterial({color: '#e8e4d8', roughness: .35, clearcoat: .5});
  box(g, 2.4, 1.9, 2.0, 0, 1.6, 3.2, body); box(g, 2.3, .8, .1, 0, 2.05, 4.22, std('#1a2230', {roughness: .1}));
  const tank = new THREE.Mesh(new THREE.CapsuleGeometry(1.1, 4.2, 6, 20), body); tank.rotation.x = Math.PI / 2; tank.position.set(0, 1.8, -.6); g.add(tank);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, .35, 24), std('#d8282a')); band.rotation.x = Math.PI / 2; band.position.set(0, 1.8, -.6); g.add(band);
  box(g, 2.5, .3, 7.6, 0, .55, .4, std('#2a2a2e'));
  for (const z of [3.2, -1.2, -2.6]) for (const x of [1.1, -1.1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, .35, 18), std('#141416', {roughness: .9})); w.rotation.z = Math.PI / 2; w.position.set(x, .5, z); g.add(w); }
  shadowAll(g); return g; };
/** a sailplane (long thin wings, T-tail, bubble canopy); nose +z; origin at the cockpit seat */
export const makeGlider = () => { const g = new THREE.Group(), w = new THREE.MeshPhysicalMaterial({color: '#fbfbf8', roughness: .25, clearcoat: 1});
  const f = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14), w); f.scale.set(.36, .42, 3.6); f.position.set(0, -.1, -1.4); g.add(f);
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(.08, .2, 4.5, 14), w); boom.rotation.x = Math.PI / 2; boom.position.set(0, .05, -5.6); g.add(boom);
  box(g, 15, .06, .8, 0, .05, -1.0, w); for (const s of [1, -1]) box(g, .4, .06, .6, s * 7.6, .08, -1.1, std('#d8282a'));
  box(g, .06, 1.3, .8, 0, .65, -7.6, w); box(g, 2.4, .05, .5, 0, 1.3, -7.7, w); box(g, .07, .3, .5, 0, 1.15, -7.6, std('#d8282a'));
  const can = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({color: '#cfe4ff', roughness: .02, transparent: true, opacity: .18})); can.scale.set(.34, .4, 1.1); can.position.set(0, .2, .1); g.add(can);
  shadowAll(g); return g; };
export const makeCamper = (col: string, seed: number) => { const g = new THREE.Group(), body = new THREE.MeshPhysicalMaterial({color: '#f2efe6', roughness: .4, clearcoat: .4});
  const L = 6 + 2 * rnd(seed, 1); const b = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.6, L, 1, 1, 1), body); b.position.set(0, 1.7, 0); g.add(b);
  box(g, 2.42, .35, L * .98, 0, 1.2, 0, std(col, {roughness: .4})); box(g, 2.42, .1, L * .98, 0, 2.2, 0, std(col, {roughness: .4}));
  for (let i = 0; i < 3; i++) box(g, 2.44, .5, .9, 0, 2.0, -L / 2 + 1.2 + i * 1.8, std('#1a2230', {roughness: .1}));
  box(g, 2.3, .4, 1.6, 0, 3.1, -.5, std('#d8d4cc')); box(g, .1, .1, 3, 1.3, 2.7, 0, std('#3a3a3e'));
  // an awning out the side + folding chairs
  const aw = new THREE.Mesh(new THREE.BoxGeometry(2.2, .04, L * .6), std(col, {roughness: .8})); aw.position.set(2.3, 2.75, 0); aw.rotation.z = -.12; g.add(aw);
  for (const z of [-1.2, 1.2]) tube(g, V(3.35, 0, z), V(3.35, 2.6, z), .025, std('#c8ccd2', {metalness: 1}));
  for (const w of [-1, 1]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .3, 16), std('#141416')); wh.rotation.z = Math.PI / 2; wh.position.set(w * 1.15, .42, -L * .25); g.add(wh); }
  shadowAll(g); return g; };
export const makeBike = (col: string) => { const g = new THREE.Group(), fr = std(col, {roughness: .35, metalness: .4}), blk = std('#141416');
  for (const z of [.42, -.42]) { const w = new THREE.Mesh(new THREE.TorusGeometry(.26, .025, 6, 20), blk); w.rotation.y = Math.PI / 2; w.position.set(0, .28, z); g.add(w); }
  tube(g, V(0, .28, -.42), V(0, .55, -.05), .02, fr); tube(g, V(0, .55, -.05), V(0, .28, .42), .02, fr); tube(g, V(0, .55, -.05), V(0, .62, .3), .02, fr); tube(g, V(0, .62, .3), V(0, .28, .42), .02, fr);
  tube(g, V(-.22, .78, .32), V(.22, .78, .32), .015, blk); tube(g, V(0, .62, .3), V(0, .78, .32), .015, fr); box(g, .1, .04, .2, 0, .62, -.1, blk); shadowAll(g); return g; };
export const makeTent = (col: string) => { const g = new THREE.Group(); const c = new THREE.Mesh(new THREE.ConeGeometry(1.6, 1.8, 4), std(col, {roughness: .85})); c.position.y = .9; c.rotation.y = Math.PI / 4; g.add(c); shadowAll(g); return g; };
/** a drag-strip start tree: a pole with stacked amber + green + red lamps (lamps = the returned meshes, set colour) */
export const makeTree = () => { const g = new THREE.Group(); tube(g, V(0, 0, 0), V(0, 3.2, 0), .08, std('#2a2a2e')); box(g, .5, 2.1, .2, 0, 3.4, 0, std('#1a1a1c'));
  const lamps = [0, 1, 2, 3, 4].map(i => { const l = new THREE.Mesh(new THREE.CircleGeometry(.09, 14), new THREE.MeshBasicMaterial({color: '#302010'})); for (const s of [-1, 1]) { void s; } l.position.set(0, 4.2 - i * .38, .105); g.add(l); return l; }); shadowAll(g); return {g, lamps}; };

// ---------------- the cut-away wing tank (L12) ----------------
export type Tank = {g: THREE.Group; fuel: THREE.Mesh; stick: THREE.Group; setFuel: (k: number) => void};
export const TANK = {w: 3.6, h: 1.1, d: 1.4};
export const makeTank = (): Tank => { const g = new THREE.Group();
  const glass = new THREE.Mesh(new THREE.BoxGeometry(TANK.w, TANK.h, TANK.d), new THREE.MeshPhysicalMaterial({color: '#dfeeff', roughness: .05, transparent: true, opacity: .14, side: THREE.DoubleSide, depthWrite: false})); glass.position.y = TANK.h / 2; g.add(glass);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(TANK.w, TANK.h, TANK.d)), new THREE.LineBasicMaterial({color: '#cfe6ff'})); edges.position.y = TANK.h / 2; g.add(edges);
  // ribs (the wing's inner structure)
  for (let i = -2; i <= 2; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(.04, TANK.h * .98, TANK.d * .98), new THREE.MeshPhysicalMaterial({color: '#9fb8d8', transparent: true, opacity: .25, depthWrite: false})); r.position.set(i * TANK.w / 5.2, TANK.h / 2, 0); g.add(r); }
  const fuel = new THREE.Mesh(new THREE.BoxGeometry(TANK.w * .985, 1, TANK.d * .985), new THREE.MeshPhysicalMaterial({color: '#f0b43a', roughness: .1, transmission: .2, emissive: '#7a4a08', emissiveIntensity: .35, transparent: true, opacity: .9}));
  fuel.geometry.translate(0, .5, 0); g.add(fuel);
  const stick = makeStick(1.5); stick.position.set(.6, -.7, 0); g.add(stick);
  const setFuel = (k: number) => { fuel.scale.y = Math.max(.001, k * TANK.h * .98); fuel.position.y = .01; };
  setFuel(.4); return {g, fuel, stick, setFuel}; };
