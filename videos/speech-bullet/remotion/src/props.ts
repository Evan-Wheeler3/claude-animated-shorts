// speech-bullet hero props, all procedural (metres, +Y up): the folded 50-page speech (typed pages, a bullet hole
// through every layer), the steel glasses case (dented, holed), a small revolver, the bullet, the 1912 open touring car,
// the lectern, gas street lamps.
import * as THREE from 'three';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const rnd = (i: number, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

export const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, color = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
export const woodTex = (base = '#8a5a32', lines = 'rgba(50,28,12,', n = 40) => canvasTex(256, 256, g => { g.fillStyle = base; g.fillRect(0, 0, 256, 256); for (let i = 0; i < n; i++) { g.strokeStyle = `${lines}${.15 + .2 * rnd(i, 1)})`; g.lineWidth = 1 + 2 * rnd(i, 2); const y = 256 * rnd(i, 3); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(80, y + 8 * (rnd(i, 4) - .5), 170, y - 8 * (rnd(i, 5) - .5), 256, y); g.stroke(); } });
const std = (color: string, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({color, roughness: .6, ...o});

// ---------------- the speech ----------------
/** folded speech: 0.14 x 0.21 m, 1 cm thick (50 sheets folded once). The hole sits at HOLE (local x, y on the face). */
export const SP_W = .14, SP_H = .21, SP_T = .012, HOLE = [.028, .035] as const;
/** a typed page (u 0..1 across, v 0..1 down); hole = draw the bullet hole (torn, scorched ring) */
export const pageTex = (seed: number, hole: boolean, font = 'serif') => canvasTex(512, 768, g => {
  g.fillStyle = '#f2ead6'; g.fillRect(0, 0, 512, 768);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(120,95,50,${.05 * rnd(i, seed)})`; g.fillRect(512 * rnd(i, seed + 1), 768 * rnd(i, seed + 2), 3, 3); }
  // a fold crease shadow along the left edge, foxing at the corners
  const gr = g.createLinearGradient(0, 0, 40, 0); gr.addColorStop(0, 'rgba(90,70,40,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 40, 768);
  g.fillStyle = '#2a2622'; g.font = `bold 30px ${font}`; g.textAlign = 'center'; if (seed === 0) g.fillText('ADDRESS', 256, 70);
  // typed lines (shapes of words, unreadable at phone size, never real text)
  for (let r = 0; r < 26; r++) { let x = 50; const y = 120 + r * 24; if (seed === 0 && r < 1) continue;
    while (x < 460) { const w = 14 + 46 * rnd(r * 31 + x, seed + 3); if (x + w > 470) break; g.fillStyle = `rgba(30,28,26,${.65 + .3 * rnd(r + x, seed)})`; g.fillRect(x, y, w, 9); x += w + 9; } }
  // pencil edits
  g.strokeStyle = 'rgba(60,60,110,.6)'; g.lineWidth = 3; for (let i = 0; i < 3; i++) { const y = 140 + 24 * Math.floor(20 * rnd(i, seed + 5)); g.beginPath(); g.moveTo(70 + 200 * rnd(i, seed + 6), y + 4); g.lineTo(200 + 220 * rnd(i, seed + 7), y + 2); g.stroke(); }
  if (hole) { const x = 256 + HOLE[0] / SP_W * 512, y = 384 - HOLE[1] / SP_H * 768;
    const sc = g.createRadialGradient(x, y, 6, x, y, 46); sc.addColorStop(0, 'rgba(40,20,8,.95)'); sc.addColorStop(.35, 'rgba(70,40,15,.6)'); sc.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sc; g.fillRect(x - 50, y - 50, 100, 100);
    g.fillStyle = '#000'; g.beginPath(); for (let i = 0; i <= 14; i++) { const a = i / 14 * 6.283, r = 11 + 5 * rnd(i, 9); i ? g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) : g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); g.fill();
    g.strokeStyle = '#e8dcc0'; g.lineWidth = 3; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + rnd(i, 4); g.beginPath(); g.moveTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12); g.lineTo(x + Math.cos(a) * 19, y + Math.sin(a) * 19); g.stroke(); } } });
/** the folded speech: a stack with page edges on the sides, the top page typed + holed. Group origin = the stack's centre. */
export const makeSpeech = () => {
  const g = new THREE.Group();
  const edge = canvasTex(64, 256, c => { c.fillStyle = '#efe6d0'; c.fillRect(0, 0, 64, 256); for (let i = 0; i < 64; i++) { c.fillStyle = `rgba(90,70,40,${.12 + .2 * rnd(i, 3)})`; c.fillRect(0, i * 4, 64, 1.2); } });
  const side = new THREE.MeshStandardMaterial({map: edge, roughness: .9}), top = new THREE.MeshStandardMaterial({map: pageTex(0, true), roughness: .85}), back = new THREE.MeshStandardMaterial({map: pageTex(7, true), roughness: .85});
  const box = new THREE.Mesh(new THREE.BoxGeometry(SP_W, SP_H, SP_T), [side, side, side, side, top, back]); box.castShadow = true; g.add(box);
  // a slight curl: a second, thinner cover sheet lifting at the free edge
  const lift = new THREE.Mesh(new THREE.PlaneGeometry(SP_W * .98, SP_H * .98), new THREE.MeshStandardMaterial({map: pageTex(0, true), roughness: .85, side: THREE.DoubleSide}));
  lift.position.z = SP_T / 2 + .0006; g.add(lift); lift.visible = false;
  // the hole goes right through: a dark tube so it reads from the edge too, + a light core (setGlow) for "light through the hole"
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(.0042, .0042, SP_T + .001, 16, 1, true), new THREE.MeshBasicMaterial({color: '#050302', side: THREE.DoubleSide}));
  tube.rotation.x = Math.PI / 2; tube.position.set(HOLE[0], HOLE[1], 0); g.add(tube);
  const glowM = new THREE.MeshBasicMaterial({color: new THREE.Color('#fff2c8').multiplyScalar(6), toneMapped: false, transparent: true, opacity: 0, side: THREE.DoubleSide});
  const glow = new THREE.Mesh(new THREE.CircleGeometry(.0034, 16), glowM); glow.position.set(HOLE[0], HOLE[1], SP_T / 2 + .0008); g.add(glow);
  const glowB = glow.clone(); glowB.position.z = -SP_T / 2 - .0008; glowB.rotation.y = Math.PI; g.add(glowB);
  return {g, setGlow: (k: number) => { glowM.opacity = k; }};
};

// ---------------- the X-ray layers ----------------
/** n exploded sheets along +x (the bullet's path), each a typed page facing +-x; punch(i) shows its hole */
export const makeLayers = (n: number, gap: number) => {
  const g = new THREE.Group(), holes: THREE.Mesh[] = [], sheets: THREE.Mesh[] = [];
  const texA = pageTex(3, false), texB = pageTex(5, false);
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(SP_W, SP_H), new THREE.MeshStandardMaterial({map: i % 2 ? texA : texB, roughness: .9, side: THREE.DoubleSide, transparent: true, opacity: .92}));
    m.rotation.y = Math.PI / 2; m.position.x = i * gap; g.add(m); sheets.push(m);
    const h = new THREE.Mesh(new THREE.CircleGeometry(.0048, 14), new THREE.MeshBasicMaterial({color: '#0a0604', side: THREE.DoubleSide})); h.rotation.y = Math.PI / 2; h.position.set(i * gap + .0004, HOLE[1], -HOLE[0]); h.visible = false; g.add(h); holes.push(h); }
  return {g, sheets, holes, gap};
};

// ---------------- the steel glasses case ----------------
/** a rounded steel case (0.16 x 0.06 x 0.03), hinged lid line, a dent + hole (setHit 0..1) */
export const makeCase = () => {
  const g = new THREE.Group();
  const geo = new THREE.CapsuleGeometry(.03, .1, 8, 24); geo.rotateZ(Math.PI / 2); geo.scale(1, 1, .5);
  const steel = new THREE.MeshPhysicalMaterial({color: '#d8dce4', metalness: .55, roughness: .3, clearcoat: .6});
  const body = new THREE.Mesh(geo, steel); body.castShadow = true; g.add(body);
  const seam = new THREE.Mesh(new THREE.TorusGeometry(.0302, .0012, 6, 40), new THREE.MeshStandardMaterial({color: '#5a5e66', metalness: 1, roughness: .4})); seam.scale.set(2.6, 1, .5); seam.rotation.x = Math.PI / 2; g.add(seam);
  const dent = new THREE.Mesh(new THREE.CircleGeometry(.009, 20), new THREE.MeshStandardMaterial({color: '#3a3c40', metalness: 1, roughness: .5, transparent: true, opacity: 0}));
  dent.position.set(.02, .004, .0152); g.add(dent);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(.0042, 14), new THREE.MeshBasicMaterial({color: '#000', transparent: true, opacity: 0})); hole.position.set(.02, .004, .0156); g.add(hole);
  return {g, setHit: (k: number) => { (dent.material as THREE.MeshStandardMaterial).opacity = Math.min(1, k * 1.5); (hole.material as THREE.MeshBasicMaterial).opacity = k > .3 ? 1 : 0; }};
};

// ---------------- the gun + the bullet ----------------
/** a short-barrelled revolver: origin at the grip, the barrel along +z (muzzle at MUZZLE) */
export const MUZZLE = .2;
export const makePistol = () => {
  const g = new THREE.Group(), blk = std('#1c1d21', {metalness: .9, roughness: .35}), wood = std('#4a2a18', {roughness: .7});
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .12, 12), blk); barrel.rotation.x = Math.PI / 2; barrel.position.set(0, .05, .14); g.add(barrel);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(.019, .019, .04, 12), blk); drum.rotation.x = Math.PI / 2; drum.position.set(0, .042, .06); g.add(drum);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(.016, .03, .08), blk); frame.position.set(0, .045, .055); g.add(frame);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(.018, .085, .03), wood); grip.position.set(0, 0, 0); grip.rotation.x = -.35; g.add(grip);
  const ham = new THREE.Mesh(new THREE.BoxGeometry(.006, .02, .012), blk); ham.position.set(0, .068, .02); ham.rotation.x = -.6; g.add(ham);
  g.traverse(o => { (o as THREE.Mesh).castShadow = true; });
  return g;
};
/** the bullet: a lead slug along +z, the round nose forward */
export const makeBullet = () => {
  const g = new THREE.Group(), m = new THREE.MeshPhysicalMaterial({color: '#9a8a7a', metalness: .9, roughness: .3, clearcoat: .5});
  const body = new THREE.Mesh(new THREE.CylinderGeometry(.0045, .0045, .012, 18), m); body.rotation.x = Math.PI / 2; g.add(body);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(.0045, 18, 10, 0, 6.3, 0, Math.PI / 2), m); nose.rotation.x = Math.PI / 2; nose.position.z = .006; g.add(nose);
  return g;
};

// ---------------- the 1912 open touring car ----------------
/** long bonnet, a tall open tub with buttoned leather seats, an upright windscreen, wire-spoke wheels, running boards,
 *  brass lamps. Along +x (the bonnet at +x), centred on the rear seat floor; floor height FLOOR. */
export const CAR_FLOOR = .62;
export const makeCar = () => {
  const g = new THREE.Group(), paint = new THREE.MeshPhysicalMaterial({color: '#1c2a22', metalness: .4, roughness: .25, clearcoat: 1, clearcoatRoughness: .08});
  const leather = std('#5a2a1a', {roughness: .55}), blk = std('#141416', {roughness: .5}), brass = new THREE.MeshStandardMaterial({color: '#d8a640', metalness: 1, roughness: .25});
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; g.add(b); return b; };
  // the tub (rear seats) + the front seats + the bonnet
  box(1.5, .5, 1.5, 0, .82, 0, paint); box(1.4, .12, 1.4, 0, CAR_FLOOR, 0, blk);
  box(.8, .5, 1.5, 1.25, .82, 0, paint); box(1.5, .45, 1.0, 2.35, .85, 0, paint);
  const rad = box(.08, .6, .9, 3.12, .92, 0, brass);
  for (let i = 0; i < 10; i++) box(.02, .5, .84, 3.17, .92, -.38 + i * .084, blk); void rad;
  // seat cushions + backs (leather, tufted lines)
  box(.5, .14, 1.3, -.42, .95, 0, leather); box(.16, .55, 1.3, -.68, 1.2, 0, leather);
  box(.45, .14, 1.3, 1.25, .95, 0, leather); box(.14, .45, 1.3, 1.02, 1.15, 0, leather);
  // windscreen (a brass frame + glass) and the steering wheel
  const glass = new THREE.MeshPhysicalMaterial({color: '#cfe2ee', transmission: .9, roughness: .05, transparent: true, opacity: .25});
  box(.03, .5, 1.3, 1.62, 1.33, 0, glass); box(.04, .04, 1.34, 1.62, 1.58, 0, brass); box(.04, .04, 1.34, 1.62, 1.08, 0, brass);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(.18, .015, 8, 24), blk); wheel.position.set(1.42, 1.22, .35); wheel.rotation.y = Math.PI / 2; wheel.rotation.x = .5; g.add(wheel);
  // fenders, running boards
  for (const s of [-1, 1]) { box(3.0, .04, .3, .9, .48, s * .9, blk);
    for (const x of [-.25, 2.45]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, .3, 20, 1, true, -Math.PI / 2, Math.PI), blk); f.rotation.z = Math.PI / 2; f.rotation.y = Math.PI / 2; f.position.set(x, .45, s * .88); g.add(f); } }
  // wire wheels: tyre + hub + spokes
  const tyre = new THREE.TorusGeometry(.4, .06, 10, 32), spokeG = new THREE.CylinderGeometry(.006, .006, .74, 4);
  for (const x of [-.25, 2.45]) for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(x, .45, s * .88);
    const t = new THREE.Mesh(tyre, std('#e8e2d2', {roughness: .8})); w.add(t);
    for (let i = 0; i < 12; i++) { const sp = new THREE.Mesh(spokeG, brass); sp.rotation.z = i / 12 * Math.PI; w.add(sp); }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .1, 12), brass); hub.rotation.x = Math.PI / 2; w.add(hub); g.add(w); }
  // brass headlamps + lit side lamps
  for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.11, .09, .16, 16), brass); l.rotation.z = Math.PI / 2; l.position.set(3.2, 1.05, s * .55); g.add(l);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(.09, 16), new THREE.MeshBasicMaterial({color: new THREE.Color('#ffe2a0').multiplyScalar(3), toneMapped: false})); lens.position.set(3.29, 1.05, s * .55); lens.rotation.y = Math.PI / 2; g.add(lens); }
  return g;
};

// ---------------- the lectern, lamps ----------------
export const makeLectern = () => {
  const g = new THREE.Group(), w = new THREE.MeshStandardMaterial({map: woodTex('#5a3420'), roughness: .45});
  const body = new THREE.Mesh(new THREE.BoxGeometry(.7, 1.0, .45), w); body.position.y = .5; g.add(body);
  const top = new THREE.Mesh(new THREE.BoxGeometry(.8, .05, .55), w); top.position.set(0, 1.08, -.02); top.rotation.x = -.25; g.add(top);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(.74, .06, .49), new THREE.MeshStandardMaterial({color: '#c8a040', metalness: 1, roughness: .3})); trim.position.y = .95; g.add(trim);
  // bunting on its front
  const flag = canvasTex(256, 192, c => { for (let i = 0; i < 7; i++) { c.fillStyle = i % 2 ? '#f2f0ea' : '#b0242a'; c.fillRect(0, 60 + i * 19, 256, 19); } c.fillStyle = '#1f3a7a'; c.fillRect(0, 0, 256, 64);
    c.fillStyle = '#fff'; for (let i = 0; i < 12; i++) { c.beginPath(); c.arc(20 + (i % 6) * 43, 18 + Math.floor(i / 6) * 26, 5, 0, 6.3); c.fill(); } });
  const f = new THREE.Mesh(new THREE.PlaneGeometry(.62, .46), new THREE.MeshStandardMaterial({map: flag, roughness: .8})); f.position.set(0, .55, .226); g.add(f);
  g.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return g;
};
/** a gas street lamp: fluted iron post, a four-sided lantern with a glowing mantle; returns the glow point */
export const makeLamp = () => {
  const g = new THREE.Group(), iron = std('#1a1c1e', {metalness: .6, roughness: .45});
  const post = new THREE.Mesh(new THREE.CylinderGeometry(.06, .11, 3.2, 10), iron); post.position.y = 1.6; g.add(post);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.18, .22, .4, 10), iron); base.position.y = .2; g.add(base);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(.5, .04, .04), iron); arm.position.y = 3.05; g.add(arm);
  const cage = new THREE.Mesh(new THREE.CylinderGeometry(.24, .15, .5, 4, 1, true), new THREE.MeshStandardMaterial({color: '#fff1c8', emissive: '#ffcf7a', emissiveIntensity: 2.2, transparent: true, opacity: .85, side: THREE.DoubleSide}));
  cage.position.y = 3.45; cage.rotation.y = Math.PI / 4; g.add(cage);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(.3, .22, 4), iron); cap.position.y = 3.82; cap.rotation.y = Math.PI / 4; g.add(cap);
  const core = new THREE.Mesh(new THREE.SphereGeometry(.09, 12, 8), new THREE.MeshBasicMaterial({color: new THREE.Color('#ffe0a0').multiplyScalar(6), toneMapped: false})); core.position.y = 3.42; g.add(core);
  post.castShadow = true;
  return {g, glow: V(0, 3.42, 0)};
};
