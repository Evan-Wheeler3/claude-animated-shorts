// speech-bullet sets, all procedural. Three places far apart in one scene:
//  STREET (origin): a 1912 night street outside a grand hotel. Brick + stone facades with lit sash windows, a canopy
//    entrance, gas lamps, wet cobbles, the open touring car at the kerb, a packed crowd in coats and hats (instanced,
//    can wave), and down the street a side door with a lamp: the STAGE DOOR. Night sky + moon.
//  HALL (x = HX): a packed lecture hall: a wooden stage with footlights, red velvet curtains, a gilt proscenium with
//    bunting, the lectern, a backstage stair with a brass rail; a raked floor of seated listeners (instanced).
//  VOID (x = VX): black space with one spotlight cone (the speech reveal) and the X-ray table (a blue grid).
import * as THREE from 'three';
import {NOINK} from '../../../../templates/bridge/ink';
import {canvasTex, makeCar, makeLamp, makeLectern, woodTex} from './props';

const rnd = (i: number, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export const HX = 400, VX = -400;
export const CAR = V(0, 0, 0);                          // the car's rear-seat floor centre (the bonnet toward +x)
export const FACADE_Z = -6.5, KERB_Z = -3.6;
export const STAGE_Y = 1.1, STAGE_FRONT = 2;              // hall: stage top + its front edge (z, local)
export const LECTERN = V(HX, STAGE_Y, .55);
export const STAGE_DOOR = V(-10.5, 0, FACADE_Z + .05);
export const RAIL = V(HX + 8.4, 0, -1.6);                 // backstage stair, brass rail (local stair runs up toward -x)
export const XRAY = V(VX, 1.5, -40);                      // the X-ray table centre

const NOISE = `float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++){ s += a * n(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.1; a *= .5; } return s; }`;
const SKY_VS = 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const SKY_FS = `uniform vec3 hor, zen, glow, moonDir; uniform float time; varying vec3 vP; ${NOISE}
  float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  void main(){ vec3 d = normalize(vP); float el = d.y;
    vec3 col = mix(hor, zen, pow(smoothstep(-.02, .5, el), .7));
    col += glow * exp(-max(el, 0.) * 9.) * .9;
    vec3 q = d * 260.; vec3 c = floor(q); float s = h3(c); vec3 o = vec3(h3(c + 1.3), h3(c + 2.7), h3(c + 4.1));
    float dd = length(fract(q) - o); float tw = .7 + .3 * sin(time * 3. + s * 40.);
    col += vec3(.9, .95, 1.) * smoothstep(.16, .0, dd) * step(.97, s) * smoothstep(.04, .3, el) * tw * 1.4;
    float md = max(dot(d, normalize(moonDir)), 0.);
    col += vec3(.75, .8, .95) * pow(md, 60.) * .35 + vec3(1., .98, .9) * smoothstep(.99955, .9997, md) * 3.;
    vec2 uv = d.xz / max(d.y + .12, .05) * .5 + vec2(time * .004, 0.); float cl = smoothstep(.55, .85, fbm(uv * 1.3)) * smoothstep(0., .15, el);
    col = mix(col, vec3(.16, .18, .28) + vec3(.2, .2, .25) * pow(md, 8.), cl * .6);
    gl_FragColor = vec4(col, 1.); }`;

// ---------------- textures ----------------
const brickTex = (base: string, seed: number) => canvasTex(512, 512, g => { g.fillStyle = '#3a302a'; g.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 32; r++) for (let c = -1; c < 9; c++) { const x = c * 64 + (r % 2) * 32, y = r * 16, l = rnd(r * 17 + c, seed);
    g.fillStyle = base; g.globalAlpha = 1; g.fillRect(x + 2, y + 2, 60, 12); g.fillStyle = l > .5 ? `rgba(255,220,190,${.12 * l})` : `rgba(20,8,4,${.3 * (1 - l)})`; g.fillRect(x + 2, y + 2, 60, 12); }
  for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(0,0,0,${.15 * rnd(i, seed + 1)})`; g.fillRect(512 * rnd(i, seed + 2), 512 * rnd(i, seed + 3), 2, 2); } });
const cobbleTex = () => canvasTex(1024, 1024, g => { g.fillStyle = '#1c1c20'; g.fillRect(0, 0, 1024, 1024);
  for (let r = 0; r < 40; r++) for (let c = -1; c < 30; c++) { const x = c * 36 + (r % 2) * 18 + 4 * (rnd(r * 31 + c, 1) - .5), y = r * 26, l = rnd(r * 31 + c, 2);
    const gr = g.createRadialGradient(x + 16, y + 9, 2, x + 16, y + 12, 22); const v = 70 + 50 * l; gr.addColorStop(0, `rgb(${v + 10},${v + 8},${v + 12})`); gr.addColorStop(1, `rgb(${v * .45},${v * .45},${v * .5})`);
    g.fillStyle = gr; g.beginPath(); g.ellipse(x + 17, y + 12, 16, 11, 0, 0, 6.3); g.fill(); } });
const curtainTex = () => canvasTex(1024, 256, g => { for (let x = 0; x < 1024; x++) { const f = .55 + .45 * Math.sin(x / 1024 * Math.PI * 2 * 18) * (.8 + .2 * Math.sin(x * .07));
  g.fillStyle = `rgb(${Math.round(150 * f + 20)},${Math.round(18 * f + 6)},${Math.round(26 * f + 8)})`; g.fillRect(x, 0, 1, 256); }
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(0,0,0,.35)'); gr.addColorStop(.2, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 256); });
/** a hotel/shop facade (w x h m): stone base, brick upper floors, lit sash windows; seed varies the lit pattern */
const facadeTex = (font: string, floors: number, bays: number, seed: number, sign = '') => canvasTex(2048, 1024, g => {
  const fh = 1024 / (floors + .6), bw = 2048 / bays;
  const br = brickTex('#7a3a2a', seed).image as HTMLCanvasElement; for (let x = 0; x < 2048; x += 512) for (let y = 0; y < 1024; y += 512) g.drawImage(br, x, y);
  g.fillStyle = '#8a8478'; g.fillRect(0, 1024 - fh, 2048, fh);              // stone ground floor
  for (let x = 0; x < 2048; x += 60) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, 1024 - fh, 2, fh); }
  g.fillStyle = '#b8ad98'; g.fillRect(0, 1024 - fh - 10, 2048, 14); g.fillRect(0, 0, 2048, fh * .6);      // string course + cornice band
  for (let f = 0; f < floors; f++) for (let b = 0; b < bays; b++) { const x = b * bw + bw * .28, w = bw * .44, y = fh * .6 + f * fh + fh * .2, h = fh * .6;
    if (f === floors - 1) continue;   // ground floor: shop windows drawn below
    const lit = rnd(f * 13 + b, seed) > .38; g.fillStyle = '#d8cfbc'; g.fillRect(x - 6, y - 8, w + 12, h + 14);
    const gr = g.createLinearGradient(0, y, 0, y + h); if (lit) { gr.addColorStop(0, '#ffe0a0'); gr.addColorStop(1, '#ffb050'); } else { gr.addColorStop(0, '#1a2034'); gr.addColorStop(1, '#0c0f1a'); }
    g.fillStyle = gr; g.fillRect(x, y, w, h); g.fillStyle = '#2a2420'; g.fillRect(x, y + h / 2 - 3, w, 6); g.fillRect(x + w / 2 - 3, y, 6, h);
    if (lit && rnd(f + b, seed + 3) > .5) { g.fillStyle = 'rgba(60,30,20,.55)'; g.fillRect(x + 4, y + 4, w * .3, h - 8); g.fillRect(x + w * .7 - 4, y + 4, w * .3, h - 8); } }
  for (let b = 0; b < bays; b++) { const x = b * bw + bw * .12, w = bw * .76, y = 1024 - fh * .86, h = fh * .7; const lit = rnd(b, seed + 7) > .3;
    g.fillStyle = '#2a2018'; g.fillRect(x - 8, y - 8, w + 16, h + 8); g.fillStyle = lit ? '#ffcf80' : '#151a28'; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(40,20,10,.5)'; for (let k = 1; k < 4; k++) g.fillRect(x + k * w / 4 - 2, y, 4, h); }
  if (sign) { g.fillStyle = '#1a1612'; g.fillRect(1024 - 360, 1024 - fh - 90, 720, 80); g.fillStyle = '#f0d27a'; g.font = `64px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(sign, 1024, 1024 - fh - 50); } });

export type Sets = {sky: THREE.Mesh; skyU: Record<string, THREE.IUniform>; crowdU: {time: THREE.IUniform; cheer: THREE.IUniform}; audU: {time: THREE.IUniform; cheer: THREE.IUniform};
  street: THREE.Group; hall: THREE.Group; voidG: THREE.Group; lamps: THREE.PointLight[]; stageSpot: THREE.SpotLight; voidSpot: THREE.SpotLight; xray: THREE.Group; cone: THREE.Mesh; foot: THREE.Mesh[]; crowdArm: THREE.InstancedMesh};
/** instanced figure shader: per-instance phase; cheer lifts + bobs, arms (by height) swing up */
const crowdMat = (U: {time: THREE.IUniform; cheer: THREE.IUniform}, arm: boolean, key: string) => { const m = new THREE.MeshStandardMaterial({color: '#ffffff', roughness: .85});
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float ph; uniform float time, cheer;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float bob = cheer * max(0., sin(time * (7. + 4. * ph) + ph * 40.)) * .12 + .015 * sin(time * 1.3 + ph * 20.);
        transformed.y += bob;
        ${arm ? 'float up = cheer * smoothstep(.0, 1., position.y - .9); transformed.y += up * .45; transformed.x += up * .06 * sin(time * 9. + ph * 30.);' : ''}`); };
  m.customProgramCacheKey = () => key; return m; };
const figures = (parent: THREE.Group, U: {time: THREE.IUniform; cheer: THREE.IUniform}, pts: {p: THREE.Vector3; ry: number; s: number}[], o: {sit?: boolean; key: string}) => {
  const coat = new THREE.CapsuleGeometry(.23, o.sit ? .25 : .9, 3, 8); coat.translate(0, o.sit ? .35 : .75, 0); coat.scale(1, 1, .75);
  const head = new THREE.SphereGeometry(.12, 10, 8); head.translate(0, o.sit ? .82 : 1.58, 0);
  const hat = new THREE.CylinderGeometry(.11, .12, .13, 12); hat.translate(0, o.sit ? .96 : 1.72, 0); const brim = new THREE.CylinderGeometry(.19, .19, .015, 14); brim.translate(0, o.sit ? .9 : 1.66, 0);
  const arm = new THREE.CapsuleGeometry(.055, .5, 2, 6); arm.translate(.25, o.sit ? .55 : 1.15, 0);
  const COATS = ['#1e1e24', '#2a2420', '#3a3a40', '#22283a', '#3a2a22', '#151518', '#4a4038', '#2a3a30'], SKIN = ['#b8927a', '#a07a62', '#8a6248', '#b89a84', '#9a7258'], HATS = ['#141414', '#2a2420', '#3a3430', '#e8d8a8', '#1e1e24'];
  const mk = (geo: THREE.BufferGeometry, pal: string[], arm2: boolean, k: number) => { const im = new THREE.InstancedMesh(geo, crowdMat(U, arm2, o.key + k), pts.length), ph = new Float32Array(pts.length), q = new THREE.Quaternion(), m = new THREE.Matrix4(), c = new THREE.Color();
    pts.forEach((s, i) => { q.setFromAxisAngle(V(0, 1, 0), s.ry + (arm2 && rnd(i, 61) > .5 ? Math.PI : 0)); m.compose(s.p, q, V(s.s, s.s * (.94 + .12 * rnd(i, 62)), s.s)); im.setMatrixAt(i, m);
      c.set(pal[Math.floor(rnd(i, 63 + k) * pal.length)]); im.setColorAt(i, c); ph[i] = rnd(i, 66); });
    geo.setAttribute('ph', new THREE.InstancedBufferAttribute(ph, 1)); im.frustumCulled = false; im.castShadow = !o.sit; im.receiveShadow = true; parent.add(im); return im; };
  mk(coat, COATS, false, 1); mk(head, SKIN, false, 2); mk(hat, HATS, false, 3); mk(brim, HATS, false, 3); return mk(arm, COATS, true, 4); };

export const buildSets = (scene: THREE.Scene, font: string): Sets => {
  // ---------------- sky ----------------
  const skyU: Record<string, THREE.IUniform> = {hor: {value: new THREE.Color('#1a2048')}, zen: {value: new THREE.Color('#03050e')}, glow: {value: new THREE.Color('#40304a')}, moonDir: {value: V(-.3, .45, -1).normalize()}, time: {value: 0}};
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), new THREE.ShaderMaterial({uniforms: skyU, vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, fog: false}));
  sky.renderOrder = -10; sky.layers.set(NOINK); scene.add(sky);

  // ---------------- STREET ----------------
  const street = new THREE.Group(); scene.add(street);
  const cob = cobbleTex(); cob.repeat.set(12, 12);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(80, 40), new THREE.MeshStandardMaterial({map: cob, roughness: .35, metalness: .1, color: '#c8c8d0'})); road.rotation.x = -Math.PI / 2; road.position.set(0, 0, 6); road.receiveShadow = true; street.add(road);
  const paveT = canvasTex(256, 256, g => { g.fillStyle = '#6a6660'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#3a3834'; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 256); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(256, i * 64); g.stroke(); }
    for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(0,0,0,${.2 * rnd(i, 4)})`; g.fillRect(256 * rnd(i, 5), 256 * rnd(i, 6), 2, 2); } }); paveT.repeat.set(40, 1.5);
  const walk = new THREE.Mesh(new THREE.BoxGeometry(80, .16, FACADE_Z - KERB_Z < 0 ? KERB_Z - FACADE_Z : 3), new THREE.MeshStandardMaterial({map: paveT, roughness: .7})); walk.position.set(0, .08, (KERB_Z + FACADE_Z) / 2); walk.receiveShadow = true; street.add(walk);
  // facades: the hotel (centre), neighbours, the theatre block (west, with the stage door), the far side of the street
  const fac = (x: number, w: number, h: number, floors: number, bays: number, seed: number, z: number, ry: number, sign = '') => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({map: facadeTex(font, floors, bays, seed, sign), roughness: .85, emissive: '#ffffff', emissiveIntensity: 0}));
    // the lit windows glow: an emissive map = the same texture thresholded in the shader
    (m.material as THREE.MeshStandardMaterial).onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>',
      'vec4 tx = texture2D(map, vMapUv); float lit = smoothstep(.55, .8, tx.r) * smoothstep(.3, .55, tx.g) * (1. - smoothstep(.45, .7, tx.b)); totalEmissiveRadiance = tx.rgb * lit * 1.8;'); };
    m.position.set(x, h / 2, z); m.rotation.y = ry; m.receiveShadow = true; street.add(m);
    const corn = new THREE.Mesh(new THREE.BoxGeometry(w, .5, .6), new THREE.MeshStandardMaterial({color: '#a89e8a', roughness: .8})); corn.position.set(x, h + .05, z + .3 * Math.cos(ry)); corn.rotation.y = ry; street.add(corn); return m; };
  fac(0, 22, 15, 5, 9, 1, FACADE_Z, 0, 'HOTEL'); fac(-17, 12, 12, 4, 5, 2, FACADE_Z + .4, 0); fac(17, 12, 13, 4, 5, 3, FACADE_Z + .2, 0);
  fac(-30, 14, 11, 3, 5, 4, FACADE_Z + .3, 0); fac(30, 14, 12, 4, 5, 5, FACADE_Z, 0);
  fac(0, 70, 13, 4, 28, 6, 18, Math.PI);
  // hotel entrance: a canopy on iron posts, a lit doorway
  { const iron = new THREE.MeshStandardMaterial({color: '#1a1c1e', metalness: .6, roughness: .45});
    const can = new THREE.Mesh(new THREE.BoxGeometry(4.2, .25, 2.6), new THREE.MeshStandardMaterial({color: '#5a1a1a', roughness: .7})); can.position.set(0, 3.3, FACADE_Z + 1.3); can.castShadow = true; street.add(can);
    for (const x of [-1.95, 1.95]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 3.3, 8), iron); p.position.set(x, 1.65, FACADE_Z + 2.5); street.add(p); }
    const door = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.8), new THREE.MeshBasicMaterial({color: new THREE.Color('#ffcf88').multiplyScalar(1.6), toneMapped: false})); door.position.set(0, 1.55, FACADE_Z + .02); street.add(door);
    const bulbs = new THREE.MeshBasicMaterial({color: new THREE.Color('#fff0c0').multiplyScalar(5), toneMapped: false});
    for (let i = 0; i < 14; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), bulbs); b.position.set(-2 + i * 4 / 13, 3.16, FACADE_Z + 2.6); street.add(b); } }
  // the stage door: a recessed green door with a hanging lamp and a painted sign
  { const d = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.3, .1), new THREE.MeshStandardMaterial({map: woodTex('#1f3a2a', 'rgba(0,0,0,'), roughness: .5})); d.position.copy(STAGE_DOOR).add(V(0, 1.15, .45)); street.add(d);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.6, .5), new THREE.MeshStandardMaterial({color: '#8a8478', roughness: .8})); frame.position.copy(STAGE_DOOR).add(V(0, 1.3, .2)); street.add(frame); d.position.z += .05;
    const sg = canvasTex(512, 128, g => { g.fillStyle = '#121212'; g.fillRect(0, 0, 512, 128); g.strokeStyle = '#d8b860'; g.lineWidth = 6; g.strokeRect(8, 8, 496, 112); g.fillStyle = '#f0d890'; g.font = `70px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('STAGE DOOR', 256, 68); });
    const s = new THREE.Mesh(new THREE.PlaneGeometry(1.6, .4), new THREE.MeshStandardMaterial({map: sg, emissive: '#ffffff', emissiveMap: sg, emissiveIntensity: .5})); s.position.copy(STAGE_DOOR).add(V(0, 2.95, .5)); street.add(s); }
  // gas lamps along both kerbs (point lights on the nearest four)
  const lamps: THREE.PointLight[] = [];
  [[-6.5, KERB_Z + .3], [6.5, KERB_Z + .3], [-12.5, KERB_Z + .3], [13, KERB_Z + .3], [-6, 15.5], [7, 15.5], [-19, KERB_Z + .3], [20, KERB_Z + .3]].forEach(([x, z], i) => {
    const L = makeLamp(); L.g.position.set(x, 0, z); street.add(L.g);
    if (i < 6) { const pl = new THREE.PointLight('#ffc070', 26, 16, 1.6); pl.position.set(x, 3.4, z); pl.castShadow = i < 2; pl.shadow.mapSize.set(1024, 1024); pl.shadow.bias = -.003; street.add(pl); lamps.push(pl); } });
  // the car at the kerb, a second one up the street
  const car = makeCar(); car.position.set(CAR.x - .4, 0, CAR.z); street.add(car);
  const car2 = makeCar(); car2.position.set(-9, 0, -2.2); car2.rotation.y = Math.PI; street.add(car2);
  // puddles reflect the lamps
  for (let i = 0; i < 9; i++) { const p = new THREE.Mesh(new THREE.CircleGeometry(.6 + 1.2 * rnd(i, 3), 24), new THREE.MeshPhysicalMaterial({color: '#0a0c12', roughness: .03, metalness: .2, clearcoat: 1}));
    p.rotation.x = -Math.PI / 2; p.position.set(-12 + 24 * rnd(i, 4), .006, -2 + 14 * rnd(i, 5)); p.scale.set(1.6, 1, 1); street.add(p); }
  // the crowd: a packed street in front of the hotel, clear round the car and the gunman's spot
  const crowdU = {time: {value: 0}, cheer: {value: 0}};
  const pts: {p: THREE.Vector3; ry: number; s: number}[] = [];
  for (let i = 0; i < 420; i++) { const x = -16 + 32 * rnd(i, 1), z = -2.6 + 9.8 * rnd(i, 2);
    if (Math.abs(x - CAR.x - 1) < 3.3 && Math.abs(z) < 1.7) continue; if (Math.hypot(x - 1.8, z - 3.6) < 1.3) continue; if (z < KERB_Z + .3 && Math.abs(x) < 3) continue;
    if (Math.hypot(x - STAGE_DOOR.x, z - STAGE_DOOR.z) < 4) continue;
    if (z > 4.6 && x > -3 && x < 6) continue; if (x > 1.2 && x < 5 && z > 2.0) continue; if (x > -2.5 && x < 2 && z > 1.5 && z < 4.6) continue;   // the camera zone in front, the gunman's lane, the aides' spot (L05)
    if (x < -1 && x > -10 && z > -1 && z < 2.5) continue;     // the walk to the stage door
    pts.push({p: V(x, z < KERB_Z ? .16 : 0, z), ry: Math.atan2(-x, -z) + (rnd(i, 3) - .5) * .8, s: .95 + .12 * rnd(i, 4)}); }
  const crowdArm = figures(street, crowdU, pts, {key: 'street'});

  // ---------------- HALL ----------------
  const hall = new THREE.Group(); hall.position.x = HX; scene.add(hall);
  const audU = {time: {value: 0}, cheer: {value: 0}};
  { const wood = woodTex('#7a4a28'); wood.repeat.set(8, 4);
    const stage = new THREE.Mesh(new THREE.BoxGeometry(16, STAGE_Y, 7.5), [0, 1, 2, 3, 4, 5].map(i => new THREE.MeshStandardMaterial({map: i === 2 ? wood : woodTex('#2a1a12'), roughness: i === 2 ? .35 : .7})));
    stage.position.set(0, STAGE_Y / 2, STAGE_FRONT - 3.75); stage.receiveShadow = true; hall.add(stage);
    const ct = curtainTex(); ct.repeat.set(2, 1);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(18, 9), new THREE.MeshStandardMaterial({map: ct, roughness: .9})); back.position.set(0, STAGE_Y + 4.5, -5.4); back.receiveShadow = true; hall.add(back);
    for (const s of [-1, 1]) { const side = new THREE.Mesh(new THREE.PlaneGeometry(3, 9), new THREE.MeshStandardMaterial({map: curtainTex(), roughness: .9, side: THREE.DoubleSide})); side.position.set(s * 6.6, STAGE_Y + 4.5, STAGE_FRONT - .3); hall.add(side); }
    const swag = new THREE.Mesh(new THREE.PlaneGeometry(16, 1.6), new THREE.MeshStandardMaterial({map: curtainTex(), roughness: .9})); swag.position.set(0, STAGE_Y + 7.3, STAGE_FRONT - .2); hall.add(swag);
    // gilt proscenium + bunting
    const gilt = new THREE.MeshStandardMaterial({color: '#c89a38', metalness: 1, roughness: .3});
    for (const s of [-1, 1]) { const col = new THREE.Mesh(new THREE.BoxGeometry(.8, 9.5, .6), gilt); col.position.set(s * 8.3, 4.75, STAGE_FRONT); hall.add(col); }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(17.4, .9, .6), gilt); lintel.position.set(0, 9.2, STAGE_FRONT); hall.add(lintel);
    const bunt = canvasTex(1024, 128, g => { for (let i = 0; i < 16; i++) { const x = i * 64; g.fillStyle = ['#b0242a', '#f2f0ea', '#1f3a7a'][i % 3]; g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + 32, 120, x + 64, 0); g.fill(); } }); bunt.repeat.set(1, 1);
    const bm = new THREE.Mesh(new THREE.PlaneGeometry(16, 1), new THREE.MeshStandardMaterial({map: bunt, transparent: true, alphaTest: .1, roughness: .8, side: THREE.DoubleSide})); bm.position.set(0, 8.3, STAGE_FRONT + .35); hall.add(bm);
    // the apron front: dark panels; the footlights: a row of hooded lamps with glowing lenses
    const foot: THREE.Mesh[] = [];
    for (let i = 0; i < 22; i++) { const x = -7.4 + i * 14.8 / 21; const hood = new THREE.Mesh(new THREE.BoxGeometry(.4, .14, .2), new THREE.MeshStandardMaterial({color: '#2a2018', metalness: .5, roughness: .5})); hood.position.set(x, STAGE_Y + .07, STAGE_FRONT - .2); hall.add(hood);
      const g = new THREE.Mesh(new THREE.PlaneGeometry(.34, .08), new THREE.MeshBasicMaterial({color: new THREE.Color('#ffe2a8').multiplyScalar(4), toneMapped: false})); g.position.set(x, STAGE_Y + .07, STAGE_FRONT - .31); g.rotation.y = Math.PI; hall.add(g); foot.push(g); }
    (hall.userData as {foot?: THREE.Mesh[]}).foot = foot;
    // the lectern
    const lec = makeLectern(); lec.position.set(-.35, STAGE_Y, LECTERN.z); hall.add(lec);
    // backstage: steps up to the stage wing with a brass rail
    for (let i = 0; i < 6; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(.4, (i + 1) * STAGE_Y / 6, 1.2), new THREE.MeshStandardMaterial({map: wood, roughness: .6})); st.position.set(RAIL.x - HX + 1.4 - i * .4, (i + 1) * STAGE_Y / 12, RAIL.z); hall.add(st); }
    const brass = new THREE.MeshStandardMaterial({color: '#d8a640', metalness: 1, roughness: .22});
    const r0 = V(RAIL.x - HX + 1.6, 1.0, RAIL.z + .62), r1 = V(RAIL.x - HX - .6, 1.0 + STAGE_Y, RAIL.z + .62);
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, r0.distanceTo(r1), 12), brass); rail.position.copy(r0).lerp(r1, .5); rail.quaternion.setFromUnitVectors(V(0, 1, 0), r1.clone().sub(r0).normalize()); hall.add(rail);
    for (const k of [0, .5, 1]) { const p = r0.clone().lerp(r1, k), post = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, 1.0, 8), brass); post.position.copy(p).add(V(0, -.5, 0)); hall.add(post); }
    const wing = new THREE.Mesh(new THREE.PlaneGeometry(8, 10), new THREE.MeshStandardMaterial({color: '#18120e', roughness: .9})); wing.position.set(RAIL.x - HX + 1, 5, RAIL.z - 1.4); hall.add(wing);
    // the house: a raked floor, rows of seated listeners, side walls with gas sconces, a balcony front
    const floorM = new THREE.MeshStandardMaterial({color: '#2a1a14', roughness: .8});
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(26, 34), floorM); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 19); hall.add(floor);
    for (let r = 0; r < 22; r++) { const z = 3.6 + r * .95, h = .25 + (z - 3.6) * .07; const st = new THREE.Mesh(new THREE.BoxGeometry(26, h, .95), floorM); st.position.set(0, h / 2, z); st.receiveShadow = true; hall.add(st); }   // raked risers
    const seats: {p: THREE.Vector3; ry: number; s: number}[] = [];
    for (let r = 0; r < 22; r++) for (let c = 0; c < 26; c++) { if (rnd(r * 40 + c, 7) > .93) continue; const x = -11 + c * .86 + (r % 2) * .3, z = 3.6 + r * .95; if (Math.abs(x) < .7) continue;
      seats.push({p: V(x, .25 + (z - 3.6) * .07, z), ry: Math.PI + (rnd(r * 40 + c, 8) - .5) * .25, s: .95 + .1 * rnd(r + c, 9)}); }
    figures(hall, audU, seats, {sit: true, key: 'aud'});
    const wallM = new THREE.MeshStandardMaterial({color: '#3a2420', roughness: .9});
    for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(36, 14), wallM); w.position.set(s * 13, 7, 18); w.rotation.y = -s * Math.PI / 2; hall.add(w);
      for (let i = 0; i < 5; i++) { const sc = new THREE.Mesh(new THREE.SphereGeometry(.14, 10, 8), new THREE.MeshBasicMaterial({color: new THREE.Color('#ffd090').multiplyScalar(4), toneMapped: false})); sc.position.set(s * 12.8, 4, 6 + i * 6); hall.add(sc); } }
    const backW = new THREE.Mesh(new THREE.PlaneGeometry(26, 14), wallM); backW.position.set(0, 7, 34); backW.rotation.y = Math.PI; hall.add(backW);
    const bal = new THREE.Mesh(new THREE.BoxGeometry(26, 1.1, .4), gilt); bal.position.set(0, 5.6, 24); hall.add(bal);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(26, 40), new THREE.MeshStandardMaterial({color: '#1a120e', roughness: .9})); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 12, 14); hall.add(ceil); }
  const stageSpot = new THREE.SpotLight('#fff0d8', 260, 40, .32, .5, 1.4); stageSpot.position.set(HX + 1.5, 9.5, 10); stageSpot.target.position.copy(LECTERN).add(V(0, 1.2, -.4)); stageSpot.castShadow = true; stageSpot.shadow.mapSize.set(2048, 2048); stageSpot.shadow.bias = -.0008;
  scene.add(stageSpot, stageSpot.target);
  const footL = new THREE.PointLight('#ffcf90', 40, 9, 1.4); footL.position.set(HX, STAGE_Y + .4, STAGE_FRONT + .4); scene.add(footL);
  const houseL = new THREE.PointLight('#ffb070', 30, 30, 1.2); houseL.position.set(HX, 7, 14); scene.add(houseL);

  // ---------------- VOID: the reveal spotlight + the X-ray table ----------------
  const voidG = new THREE.Group(); voidG.position.x = VX; scene.add(voidG);
  const vf = new THREE.Mesh(new THREE.CircleGeometry(6, 48), new THREE.MeshStandardMaterial({color: '#151318', roughness: .6})); vf.rotation.x = -Math.PI / 2; vf.receiveShadow = true; voidG.add(vf);
  const voidSpot = new THREE.SpotLight('#fff4dc', 120, 20, .3, .6, 1.2); voidSpot.position.set(VX, 9, .5); voidSpot.target.position.set(VX, 1.5, 0); voidSpot.castShadow = true; scene.add(voidSpot, voidSpot.target);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(2.6, 9, 40, 1, true), new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: {k: {value: 1}},
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform float k; varying vec3 vP; void main(){ float y = (vP.y + 4.5) / 9.; float r = length(vP.xz) / (2.6 * (1. - y) + .01); gl_FragColor = vec4(vec3(1., .95, .82) * .09 * k * (1. - r * r) * (.4 + .6 * (1. - y)), 1.); }'}));
  cone.position.set(0, 4.5, 0); cone.layers.set(NOINK); voidG.add(cone);
  const xray = new THREE.Group(); xray.position.copy(XRAY); scene.add(xray);
  const grid = canvasTex(512, 512, g => { g.fillStyle = '#04122a'; g.fillRect(0, 0, 512, 512); g.strokeStyle = 'rgba(80,190,255,.35)'; g.lineWidth = 2; for (let i = 0; i <= 16; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 32); g.lineTo(512, i * 32); g.stroke(); } });
  grid.repeat.set(6, 6);
  const xbg = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshBasicMaterial({map: grid, toneMapped: false})); xbg.position.set(0, 0, -1.2); xray.add(xbg);
  const xfl = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshBasicMaterial({map: grid, toneMapped: false})); xfl.rotation.x = -Math.PI / 2; xfl.position.y = -.4; xray.add(xfl);
  const xl = new THREE.PointLight('#bfe6ff', 6, 6, 1.2); xl.position.set(0, .8, 1.2); xray.add(xl);

  return {sky, skyU, crowdU, audU, street, hall, voidG, lamps, stageSpot, voidSpot, xray, cone, foot: (hall.userData as {foot: THREE.Mesh[]}).foot, crowdArm};
};
