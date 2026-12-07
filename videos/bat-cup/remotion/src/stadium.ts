// bat-cup set: a night ballpark, all procedural except the parked cars. Home plate at the origin, centre field toward
// -z. The field (mown checker turf, a clay infield, chalk, bases, the mound), the padded outfield wall with its yellow
// top line, a bowl of seats wrapping the park with an instanced crowd that can stand and cheer (shader), eight light
// towers (bloom), the scoreboard, the dugout. Outside the centre-field wall: the stadium's back wall, a lit parking
// lot full of cars, then the lake (night water shader), the far shore and a city skyline, a night sky with stars + moon.
import * as THREE from 'three';
import {NOINK} from '../../../../templates/bridge/ink';
import {canvasTex, scoreTex, woodTex} from './props';
import {forest, scatter, turf, turfTex} from './set';

const rnd = (i: number, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
type V2 = [number, number];

// ---------------- dimensions (metres) ----------------
export const BASE = 27.43, MOUND = V(0, 0, -18.0), RUBBER_Z = -18.44, MOUND_H = .25;
export const B1 = V(BASE / Math.SQRT2, 0, -BASE / Math.SQRT2), B2 = V(0, 0, -BASE * Math.SQRT2), B3 = V(-BASE / Math.SQRT2, 0, -BASE / Math.SQRT2);
export const WALL_H = 3.5;
/** distance to the outfield wall at angle th (rad, from the centre-field line toward +x) */
export const wallR = (th: number) => 99 + 23 * Math.cos(2 * th);
export const wallPt = (th: number, r = wallR(th)) => V(Math.sin(th) * r, 0, -Math.cos(th) * r);
export const NROWS = 26, ROW_D = .85, ROW_H = .44;
export const STANDS_D = .8 + ROW_D * NROWS;                     // the depth of the bowl
export const WATER_Y = -1.2, SHORE = -248;                     // the lake beyond the parking lot
export const DUG = V(-13.2, 0, 3.6);                           // the home dugout (third-base side)
export const DUG_ROT = Math.PI / 4 + .2;                        // its bench faces the infield

// ---------------- the stands' front edge: a closed loop round the park ----------------
const frontLoop = (): {p: V2; h: number}[] => {
  const out: {p: V2; h: number}[] = [];
  const side = 14;                                              // foul ground beside the lines
  // the outfield arc (behind the wall)
  for (let a = -45; a <= 45; a += 1) { const th = a * Math.PI / 180, q = wallPt(th, wallR(th) + .5); out.push({p: [q.x, q.z], h: WALL_H}); }
  // down the right-field side toward home, behind home, up the left side
  const sideLine = (sx: number) => { const pts: {p: V2; h: number}[] = []; for (let s = 96; s >= 24; s -= 3) pts.push({p: [sx * (.7071 * s + side * .7071), -.7071 * s + side * .7071], h: 1.3}); return pts; };
  out.push(...sideLine(1));
  const r0 = Math.hypot(.7071 * 24 + side * .7071, -.7071 * 24 + side * .7071), a0 = Math.atan2(-.7071 * 24 + side * .7071, .7071 * 24 + side * .7071);
  for (let i = 1; i < 40; i++) { const a = a0 + (Math.PI - 2 * a0) * i / 40, r = 18 + (r0 - 18) * Math.pow(Math.abs(Math.cos(a)), 1.4); out.push({p: [Math.cos(a) * r, Math.sin(a) * r], h: 1.3}); }
  out.push(...sideLine(-1).reverse());
  return out; };

// ---------------- textures ----------------
const dirtTex = () => canvasTex(512, 512, g => { g.fillStyle = '#b46a3c'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 14000; i++) { const l = rnd(i, 1); g.fillStyle = l > .6 ? `rgba(230,160,110,${.25 * rnd(i, 2)})` : l > .2 ? `rgba(90,45,22,${.22 * rnd(i, 2)})` : `rgba(250,230,200,${.3 * rnd(i, 2)})`; const s = 1 + 2.5 * rnd(i, 3); g.fillRect(512 * rnd(i, 4), 512 * rnd(i, 5), s, s); }
  for (let i = 0; i < 40; i++) { const x = 512 * rnd(i, 6), y = 512 * rnd(i, 7), r = 20 + 60 * rnd(i, 8), gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, rnd(i, 9) > .5 ? 'rgba(80,40,18,.12)' : 'rgba(230,170,120,.12)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  // cleat marks
  for (let i = 0; i < 300; i++) { g.strokeStyle = 'rgba(70,35,15,.25)'; g.lineWidth = 2; const x = 512 * rnd(i, 10), y = 512 * rnd(i, 11); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6 * (rnd(i, 12) - .5), y + 6 * (rnd(i, 13) - .5)); g.stroke(); } });
const asphaltTex = () => canvasTex(512, 512, g => { g.fillStyle = '#3a3c42'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 20000; i++) { const l = rnd(i, 1); g.fillStyle = l > .5 ? `rgba(200,200,210,${.12 * rnd(i, 2)})` : `rgba(0,0,0,${.25 * rnd(i, 2)})`; g.fillRect(512 * rnd(i, 3), 512 * rnd(i, 4), 1.5, 1.5); }
  for (let i = 0; i < 12; i++) { g.strokeStyle = 'rgba(15,15,18,.5)'; g.lineWidth = 1.5; let x = 512 * rnd(i, 5), y = 512 * rnd(i, 6); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += 30 * (rnd(i * 9 + k, 7) - .5); y += 30 * (rnd(i * 9 + k, 8) - .5); g.lineTo(x, y); } g.stroke(); } });
const concreteTex = () => canvasTex(256, 256, g => { g.fillStyle = '#8a8d94'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 5000; i++) { g.fillStyle = rnd(i, 1) > .5 ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.1)'; g.fillRect(256 * rnd(i, 2), 256 * rnd(i, 3), 2, 2); } });
/** the outfield wall: dark green padding panels, generic ads, distance numbers */
const wallTex = (font: string) => canvasTex(4096, 128, g => { g.fillStyle = '#163a2a'; g.fillRect(0, 0, 4096, 128);
  for (let x = 0; x < 4096; x += 64) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, 0, 3, 128); g.fillStyle = 'rgba(255,255,255,.04)'; g.fillRect(x + 4, 0, 10, 128); }
  const ads: [string, string, string][] = [['HOT DOGS $3', '#c0392b', '#ffd23a'], ['HOLD UP', '#ffd23a', '#111111'], ['ICE COLD SODA', '#1f5fb0', '#ffffff'], ['GO BIG', '#ffffff', '#c0202a'], ['PIZZA NIGHT', '#e67e22', '#ffffff'], ['HOME RUN CHALLENGE', '#111111', '#ffd23a']];
  ads.forEach(([t, bg, fg], i) => { const x = 140 + i * 680; g.fillStyle = bg; g.fillRect(x, 18, 520, 92); g.fillStyle = fg; g.font = `64px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x + 260, 66); });
  g.fillStyle = '#ffffff'; g.font = `96px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('400', 2048 + 0, 64); g.fillText('375', 1024 - 330, 64); g.fillText('375', 3072 + 330, 64); g.fillText('330', 60, 64); g.fillText('330', 4036, 64); });
const windowsTex = (seed: number) => canvasTex(256, 512, g => { g.fillStyle = '#0d1020'; g.fillRect(0, 0, 256, 512);
  for (let y = 8; y < 512; y += 18) for (let x = 8; x < 256; x += 16) { const r = rnd(x * 7 + y * 13, seed); if (r < .45) continue; g.fillStyle = r > .92 ? '#9fd4ff' : r > .7 ? '#ffe2a0' : '#ffc870'; g.globalAlpha = .55 + .45 * rnd(x + y, seed + 1); g.fillRect(x, y, 9, 10); }
  g.globalAlpha = 1; });

// ---------------- sky + lake shaders ----------------
const NOISE = `float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++){ s += a * n(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.1; a *= .5; } return s; }`;
const SKY_VS = 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const SKY_FS = `uniform vec3 hor, zen, glow, moonDir; uniform float time; varying vec3 vP; ${NOISE}
  float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  void main(){ vec3 d = normalize(vP); float el = d.y;
    vec3 col = mix(hor, zen, pow(smoothstep(-.02, .5, el), .7));
    col += glow * exp(-max(el, 0.) * 9.) * .9;                                   // city / stadium glow on the horizon
    // stars: a jittered cell grid on the sphere
    vec3 q = d * 260.; vec3 c = floor(q); float s = h3(c); vec3 o = vec3(h3(c + 1.3), h3(c + 2.7), h3(c + 4.1));
    float dd = length(fract(q) - o); float tw = .7 + .3 * sin(time * 3. + s * 40.);
    col += vec3(.9, .95, 1.) * smoothstep(.16, .0, dd) * step(.965, s) * smoothstep(.04, .3, el) * tw * 1.6;
    // moon + halo
    float md = max(dot(d, normalize(moonDir)), 0.);
    col += vec3(.75, .8, .95) * pow(md, 60.) * .35 + vec3(1., .98, .9) * smoothstep(.99955, .9997, md) * 3.;
    // thin clouds lit by the moon
    vec2 uv = d.xz / max(d.y + .12, .05) * .5 + vec2(time * .004, 0.); float cl = smoothstep(.55, .85, fbm(uv * 1.3)) * smoothstep(0., .15, el);
    col = mix(col, vec3(.16, .18, .28) + vec3(.2, .2, .25) * pow(md, 8.), cl * .6);
    col = mix(col, hor * .7, smoothstep(.0, -.08, el));
    gl_FragColor = vec4(col, 1.); }`;
const LAKE_VS = 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
const LAKE_FS = `uniform float time, fogN, fogF; uniform vec3 camP, moonDir, skyH, skyZ, deep, fogC, glow; varying vec3 vW; ${NOISE}
  float hgt(vec2 p){ return n(p * .3 + time * .12) * .55 + n(p * 1.2 - time * .3) * .3 + n(p * 4.1 + time * .8) * .15; }
  void main(){ vec3 V = normalize(camP - vW); float d = length(camP - vW); vec2 p = vW.xz;
    float e = .06, amp = .45 / (1. + d * .012);
    float h0 = hgt(p); vec3 N = normalize(vec3(-(hgt(p + vec2(e, 0.)) - h0) / e * amp, 1., -(hgt(p + vec2(0., e)) - h0) / e * amp));
    float fr = .03 + .97 * pow(1. - max(dot(N, V), 0.), 5.);
    vec3 R = reflect(-V, N); vec3 sk = mix(skyH, skyZ, smoothstep(0., .5, R.y)) + glow * exp(-max(R.y, 0.) * 9.) * .9;
    vec3 col = mix(deep, sk, clamp(fr * 1.1, 0., 1.));
    col += vec3(1., .97, .9) * pow(max(dot(R, normalize(moonDir)), 0.), 300.) * 3.;
    // the far skyline's lights smeared down the water in streaks
    float st = n(vec2(p.x * .35, p.y * .012 + time * .2)) * n(vec2(p.x * 1.7, p.y * .05));
    col += vec3(1., .78, .45) * smoothstep(.45, .9, st) * smoothstep(-300., -700., vW.z) * .5;
    col = mix(col, fogC, smoothstep(fogN, fogF, d));
    gl_FragColor = vec4(col, 1.); }`;

export type Stadium = {
  skyU: Record<string, THREE.IUniform>; lakeU: Record<string, THREE.IUniform>; sky: THREE.Mesh; lake: THREE.Mesh;
  crowdU: {time: THREE.IUniform; cheer: THREE.IUniform; wave: THREE.IUniform}; screen: THREE.MeshBasicMaterial; screens: Record<string, THREE.Texture>;
  wallTopY: number; lampMats: THREE.MeshBasicMaterial[]; batRack: THREE.Group; plate: THREE.Object3D;
};

export const buildStadium = (scene: THREE.Scene, LIB: Record<string, THREE.Object3D>, font: string): Stadium => {
  const add = <T extends THREE.Object3D>(o: T, name = '') => { if (name) o.name = name; scene.add(o); return o; };
  const flatG = (geo: THREE.BufferGeometry, y: number) => { geo.rotateX(-Math.PI / 2); geo.translate(0, y, 0); return geo; };
  // ---- sky ----
  const skyU: Record<string, THREE.IUniform> = {hor: {value: new THREE.Color('#1d2550')}, zen: {value: new THREE.Color('#03050e')}, glow: {value: new THREE.Color('#3a2c52')}, moonDir: {value: V(.35, .32, -1).normalize()}, time: {value: 0}};
  const sky = add(new THREE.Mesh(new THREE.SphereGeometry(1500, 48, 24), new THREE.ShaderMaterial({uniforms: skyU, vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, fog: false})), 'sky');
  sky.renderOrder = -2; sky.frustumCulled = false; sky.layers.set(NOINK);
  // ---- the lake ----
  const lakeU: Record<string, THREE.IUniform> = {time: {value: 0}, fogN: {value: 300}, fogF: {value: 1500}, camP: {value: V(0, 0, 0)}, moonDir: {value: skyU.moonDir.value}, skyH: {value: skyU.hor.value}, skyZ: {value: skyU.zen.value},
    deep: {value: new THREE.Color('#030a16')}, fogC: {value: new THREE.Color('#121a33')}, glow: {value: skyU.glow.value}};
  const lake = add(new THREE.Mesh(new THREE.PlaneGeometry(3000, 1400), new THREE.ShaderMaterial({uniforms: lakeU, vertexShader: LAKE_VS, fragmentShader: LAKE_FS})), 'lake');
  lake.rotation.x = -Math.PI / 2; lake.position.set(0, WATER_Y, SHORE - 700); lake.frustumCulled = false; lake.layers.set(NOINK);

  // ---- ground: asphalt round the park (the parking lot), the field inside ----
  const asph = new THREE.MeshStandardMaterial({map: asphaltTex(), roughness: .85}); (asph.map as THREE.Texture).repeat.set(80, 80);
  const lot = add(new THREE.Mesh(flatG(new THREE.PlaneGeometry(900, 500), -.02), asph), 'lot'); lot.position.z = SHORE + 250; lot.receiveShadow = true;
  // grass verge + a stone shore wall at the lake
  const verge = add(new THREE.Mesh(flatG(new THREE.PlaneGeometry(900, 10), .0), turf(turfTex('#2f5a22', 'rgba(120,170,80,.8)', 'rgba(20,50,15,.8)', 9), {tile: 1.5, blotch: 12})), 'verge'); verge.position.z = SHORE + 5;
  const quay = add(new THREE.Mesh(new THREE.BoxGeometry(900, 1.6, 1.2), new THREE.MeshStandardMaterial({map: concreteTex(), roughness: .9})), 'quay'); quay.position.set(0, -.8, SHORE - .6);
  ((quay.material as THREE.MeshStandardMaterial).map as THREE.Texture).repeat.set(120, 1);
  // the field: grass disc to the wall, mown checker
  const fieldShape = new THREE.Shape(); for (let a = -90; a <= 270; a += 2) { const th = a * Math.PI / 180; const r = Math.abs(a) <= 46 ? wallR(th) + .6 : a > 46 && a < 134 ? Math.max(30, 99 - (a - 46) * 1.2) : a >= 134 && a < 226 ? 26 : Math.max(30, 99 - (314 - a) * 1.2);
    const q = wallPt(th, r); a === -90 ? fieldShape.moveTo(q.x, -q.z) : fieldShape.lineTo(q.x, -q.z); }
  const grassT = turfTex('#3f8a2e', 'rgba(150,215,100,.85)', 'rgba(25,70,18,.85)', 5, 40000);
  const grass = add(new THREE.Mesh(flatG(new THREE.ShapeGeometry(fieldShape, 4), .0), turf(grassT, {tile: .8, stripe: 4.5, ang: .785, amt: .12, checker: true, blotch: 9})), 'grass'); grass.receiveShadow = true;
  // the clay: infield skin (a 29 m arc round the mound, in fair ground + 1.3 m), the warning track, the home circle, the mound
  const dirtM = new THREE.MeshStandardMaterial({map: dirtTex(), roughness: .95}); (dirtM.map as THREE.Texture).repeat.set(1, 1);
  const dirtW = turf(dirtTex(), {tile: 3, blotch: 6, amt: 0, rough: .95});
  const skin = new THREE.Shape(); { const pts: V2[] = []; const ext = 1.3;
    for (let a = -1; a <= 181; a += 2) { const th = (a - 90) * Math.PI / 180; const x = MOUND.x + Math.sin(th) * 29, z = MOUND.z - Math.cos(th) * 29; if (Math.abs(x) <= -z + ext * 1.414) pts.push([x, z]); }
    const c0 = pts[0], c1 = pts[pts.length - 1];
    skin.moveTo(c0[0], -c0[1]); pts.slice(1).forEach(([x, z]) => skin.lineTo(x, -z)); skin.lineTo(c1[0], -c1[1]); skin.lineTo(ext * 1.414, 0); skin.lineTo(0, -ext * 1.414 + 0); skin.lineTo(-ext * 1.414, 0); skin.lineTo(c0[0], -c0[1]); }
  add(new THREE.Mesh(flatG(new THREE.ShapeGeometry(skin, 6), .004), dirtW), 'skin').receiveShadow = true;
  const inGrass = new THREE.Shape(); { const d = 15.6, c = -19.4; inGrass.moveTo(0, -(c + d)); inGrass.lineTo(d, -c); inGrass.lineTo(0, -(c - d)); inGrass.lineTo(-d, -c); inGrass.closePath(); }
  add(new THREE.Mesh(flatG(new THREE.ShapeGeometry(inGrass), .007), turf(grassT, {tile: .8, stripe: 2.2, ang: 0, amt: .1, checker: true, blotch: 9})), 'infieldGrass').receiveShadow = true;
  add(new THREE.Mesh(flatG(new THREE.CircleGeometry(4.0, 48), .01), dirtW), 'homeCircle').receiveShadow = true;
  for (const b of [B1, B2, B3]) { const c = add(new THREE.Mesh(flatG(new THREE.CircleGeometry(2.6, 32), .009), dirtW)); c.position.set(b.x, 0, b.z); c.receiveShadow = true; }
  { const mp = [new THREE.Vector2(0, MOUND_H), new THREE.Vector2(.8, MOUND_H), new THREE.Vector2(1.6, MOUND_H * .7), new THREE.Vector2(2.4, MOUND_H * .2), new THREE.Vector2(2.9, 0)];
    const m = add(new THREE.Mesh(new THREE.LatheGeometry(mp, 48), dirtM), 'mound'); m.position.copy(MOUND); m.receiveShadow = true;
    const rub = add(new THREE.Mesh(new THREE.BoxGeometry(.61, .04, .15), new THREE.MeshStandardMaterial({color: '#f4f2ea', roughness: .5}))); rub.position.set(0, MOUND_H + .01, RUBBER_Z); }
  // warning track
  { const tr = new THREE.Shape(); const N = 93, o: V2[] = [], i: V2[] = [];
    for (let k = 0; k <= N; k++) { const th = (-46 + 92 * k / N) * Math.PI / 180; const a = wallPt(th, wallR(th) + .5), b = wallPt(th, wallR(th) - 4.6); o.push([a.x, -a.z]); i.push([b.x, -b.z]); }
    tr.moveTo(o[0][0], o[0][1]); o.slice(1).forEach(p => tr.lineTo(p[0], p[1])); i.reverse().forEach(p => tr.lineTo(p[0], p[1])); tr.closePath();
    add(new THREE.Mesh(flatG(new THREE.ShapeGeometry(tr, 2), .006), turf(dirtTex(), {tile: 3, blotch: 6, amt: 0, tint: '#c49a7a'})), 'track').receiveShadow = true; }
  // chalk: foul lines, batter's boxes, catcher's box, coach's boxes
  const chalk = new THREE.MeshStandardMaterial({color: '#f6f4ee', roughness: .9});
  const strip = (a: THREE.Vector3, b: THREE.Vector3, w = .08, y = .014) => { const L = a.distanceTo(b), m = add(new THREE.Mesh(flatG(new THREE.PlaneGeometry(w, L), y), chalk)); m.position.set((a.x + b.x) / 2, 0, (a.z + b.z) / 2); m.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); return m; };
  for (const s of [-1, 1]) { const end = wallPt(s * Math.PI / 4); strip(V(s * .3, 0, -.3), end); }
  const box = (cx: number, cz: number, w: number, d: number) => { strip(V(cx - w / 2, 0, cz - d / 2), V(cx + w / 2, 0, cz - d / 2)); strip(V(cx - w / 2, 0, cz + d / 2), V(cx + w / 2, 0, cz + d / 2)); strip(V(cx - w / 2, 0, cz - d / 2), V(cx - w / 2, 0, cz + d / 2)); strip(V(cx + w / 2, 0, cz - d / 2), V(cx + w / 2, 0, cz + d / 2)); };
  box(-.95, 0, 1.22, 1.83); box(.95, 0, 1.22, 1.83);
  // home plate (a white pentagon with a black edge), the bases
  const plateS = new THREE.Shape(); plateS.moveTo(-.216, .216); plateS.lineTo(.216, .216); plateS.lineTo(.216, 0); plateS.lineTo(0, -.216); plateS.lineTo(-.216, 0); plateS.closePath();
  const plate = add(new THREE.Mesh(new THREE.ExtrudeGeometry(plateS, {depth: .02, bevelEnabled: true, bevelSize: .008, bevelThickness: .006, bevelSegments: 2}), new THREE.MeshStandardMaterial({color: '#f7f6f2', roughness: .5})), 'plate');
  plate.rotation.x = -Math.PI / 2; plate.position.set(0, .004, 0); plate.receiveShadow = true;
  const bagM = new THREE.MeshStandardMaterial({color: '#f7f6f2', roughness: .6});
  for (const b of [B1, B2, B3]) { const bag = add(new THREE.Mesh(new THREE.BoxGeometry(.38, .09, .38), bagM)); bag.position.set(b.x, .045, b.z); bag.rotation.y = Math.PI / 4; bag.castShadow = true; }
  // on-deck circles
  for (const s of [-1, 1]) { const c = add(new THREE.Mesh(flatG(new THREE.RingGeometry(.7, .8, 40), .012), chalk)); c.position.set(s * 11, 0, 4); }

  // ---- the outfield wall: padded panels + a yellow top line, foul poles ----
  { const N = 184, pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let k = 0; k <= N; k++) { const th = (-46 + 92 * k / N) * Math.PI / 180, p = wallPt(th), u = k / N;
      pos.push(p.x, 0, p.z, p.x, WALL_H, p.z); uv.push(u, 0, u, 1); if (k) { const b = (k - 1) * 2; idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const wt = wallTex(font); wt.wrapS = THREE.ClampToEdgeWrapping;
    add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({map: wt, roughness: .75, side: THREE.DoubleSide})), 'wall').receiveShadow = true;
    // the top: a yellow padded cap (a thin box strip) — the line the champion's ball hits
    const capPos: number[] = [], capIdx: number[] = [];
    for (let k = 0; k <= N; k++) { const th = (-46 + 92 * k / N) * Math.PI / 180, a = wallPt(th, wallR(th) - .08), b = wallPt(th, wallR(th) + .45);
      capPos.push(a.x, WALL_H - .12, a.z, a.x, WALL_H + .06, a.z, b.x, WALL_H + .06, b.z);
      if (k) { const o = (k - 1) * 3, n = k * 3; capIdx.push(o, n, o + 1, o + 1, n, n + 1, o + 1, n + 1, o + 2, o + 2, n + 1, n + 2); } }
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(capPos, 3)); cg.setIndex(capIdx); cg.computeVertexNormals();
    add(new THREE.Mesh(cg, new THREE.MeshStandardMaterial({color: '#ffcc1e', roughness: .45, emissive: '#3a2a00', side: THREE.DoubleSide})), 'wallCap');
    for (const s of [-1, 1]) { const p = wallPt(s * Math.PI / 4), pole = add(new THREE.Mesh(new THREE.CylinderGeometry(.2, .25, 26, 12), new THREE.MeshStandardMaterial({color: '#ffcc1e', roughness: .4, emissive: '#4a3a00'}))); pole.position.set(p.x, 13, p.z); } }

  // ---- the bowl: concrete steps, seats, crowd ----
  const loop = frontLoop(), M = loop.length;
  const nrm = loop.map((_, i) => { const a = loop[(i - 1 + M) % M].p, b = loop[(i + 1) % M].p; let nx = b[1] - a[1], nz = -(b[0] - a[0]); const L = Math.hypot(nx, nz) || 1; nx /= L; nz /= L;
    const c = loop[i].p; if (nx * c[0] + nz * (c[1] + 40) < 0) { nx = -nx; nz = -nz; } return [nx, nz] as V2; });
  const off = (i: number, d: number): V2 => [loop[i].p[0] + nrm[i][0] * d, loop[i].p[1] + nrm[i][1] * d];
  const rowY = (i: number, r: number) => loop[i].h + .25 + r * ROW_H;
  { const pos: number[] = [], idx: number[] = [], col: number[] = []; let v = 0;
    const quad = (a: number[], b: number[], c: number[], d: number[], shade: number) => { pos.push(...a, ...b, ...c, ...d); for (let k = 0; k < 4; k++) col.push(shade, shade, shade); idx.push(v, v + 1, v + 2, v, v + 2, v + 3); v += 4; };
    for (let i = 0; i < M; i++) { const j = (i + 1) % M; if (i === M - 1) break;
      // front wall (infield sides; the outfield wall is separate)
      if (loop[i].h < 2) { const a = loop[i].p, b = loop[j].p; quad([a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], loop[j].h, b[1]], [a[0], loop[i].h, a[1]], .55); }
      // the first tread from the wall to row 0
      { const a0 = loop[i].p, b0 = loop[j].p, a1 = off(i, .8), b1 = off(j, .8); quad([a0[0], loop[i].h, a0[1]], [b0[0], loop[j].h, b0[1]], [b1[0], loop[j].h, b1[1]], [a1[0], loop[i].h, a1[1]], .8); }
      for (let r = 0; r < NROWS; r++) { const d0 = .8 + r * ROW_D, d1 = d0 + ROW_D, yA = rowY(i, r), yB = rowY(j, r), yA0 = r ? rowY(i, r - 1) : loop[i].h, yB0 = r ? rowY(j, r - 1) : loop[j].h;
        const a0 = off(i, d0), b0 = off(j, d0), a1 = off(i, d1), b1 = off(j, d1);
        quad([a0[0], yA0, a0[1]], [b0[0], yB0, b0[1]], [b0[0], yB, b0[1]], [a0[0], yA, a0[1]], .5);                       // riser
        quad([a0[0], yA, a0[1]], [b0[0], yB, b0[1]], [b1[0], yB, b1[1]], [a1[0], yA, a1[1]], .78 + .06 * (r % 2)); }       // tread
      // the back wall of the bowl: up 3 m, then straight down to the ground outside
      { const d = STANDS_D, a = off(i, d), b = off(j, d), yA = rowY(i, NROWS - 1), yB = rowY(j, NROWS - 1);
        quad([a[0], yA, a[1]], [b[0], yB, b[1]], [b[0], yB + 3, b[1]], [a[0], yA + 3, a[1]], .62);
        const a2 = off(i, d + .5), b2 = off(j, d + .5); quad([a[0], yA + 3, a[1]], [b[0], yB + 3, b[1]], [b2[0], yB + 3, b2[1]], [a2[0], yA + 3, a2[1]], .7);
        quad([a2[0], yA + 3, a2[1]], [b2[0], yB + 3, b2[1]], [b2[0], 0, b2[1]], [a2[0], 0, a2[1]], .45); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const cm = new THREE.MeshStandardMaterial({map: concreteTex(), vertexColors: true, roughness: .9, side: THREE.DoubleSide});
    // world-space uv for the concrete (planar by xz + y)
    cm.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv = vec2(position.x + position.z, position.y) * .25;\n#endif'); };
    const bowl = add(new THREE.Mesh(g, cm), 'bowl'); bowl.receiveShadow = true; }
  // seats + people
  const seats: {p: THREE.Vector3; ry: number; sec: number}[] = [];
  for (let i = 0; i < M - 1; i++) { const j = i + 1;
    for (let r = 0; r < NROWS; r++) { const d = .8 + r * ROW_D + .45, a = off(i, d), b = off(j, d), L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / .56));
      for (let k = 0; k < n; k++) { const f = (k + .5) / n, x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f, y = rowY(i, r) + (rowY(j, r) - rowY(i, r)) * f;
        seats.push({p: V(x, y, z), ry: Math.atan2(-nrm[i][0], -nrm[i][1]), sec: Math.floor(i / 9)}); } } }
  const seatG = new THREE.BoxGeometry(.44, .42, .4); seatG.translate(0, .21, 0);
  const seatM = new THREE.InstancedMesh(seatG, new THREE.MeshStandardMaterial({color: '#ffffff', roughness: .5}), seats.length);
  const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  seats.forEach((s, i) => { q.setFromAxisAngle(V(0, 1, 0), s.ry); mtx.compose(s.p, q, V(1, 1, 1)); seatM.setMatrixAt(i, mtx); c.set(s.sec % 5 === 2 ? '#a8242c' : '#1f4fa8'); seatM.setColorAt(i, c); });
  seatM.receiveShadow = true; seatM.frustumCulled = false; add(seatM, 'seats');
  // the crowd: a body + a head per filled seat; per-instance phase; the shader stands them up + bobs them when cheering
  const crowdU = {time: {value: 0}, cheer: {value: 0}, wave: {value: 0}};
  const fans = seats.filter((_, i) => rnd(i, 51) < .86);
  const bodyG = new THREE.CapsuleGeometry(.2, .32, 2, 7); bodyG.translate(0, .5, .05);
  const headG = new THREE.SphereGeometry(.13, 8, 6); headG.translate(0, .98, .05);
  const armG = new THREE.CapsuleGeometry(.055, .42, 2, 5); armG.translate(.2, 1.05, .05);
  const SHIRTS = ['#c0392b', '#1f4fa8', '#f4f2ec', '#1d2c5a', '#ffd23a', '#2a6a3a', '#e67e22', '#8e44ad', '#ecf0f1', '#16a085', '#c0202a', '#34495e'];
  const SKIN = ['#f1c9a5', '#e0ac85', '#c68a5e', '#8d5a3b', '#5c3a24', '#f5d6bd'];
  const crowdMat = (col: boolean, arm = false) => { const m = new THREE.MeshStandardMaterial({color: '#ffffff', roughness: .8});
    m.onBeforeCompile = sh => { Object.assign(sh.uniforms, crowdU);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float ph; uniform float time, cheer, wave;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float up = cheer * (.5 + .5 * ph);
          float bob = cheer * max(0., sin(time * (7. + 4. * ph) + ph * 40.)) * .16;
          float wv = wave * smoothstep(.0, .3, sin(time * 2.2 - ph * 3.)) * .5;
          transformed.y += .32 * clamp(up + wv, 0., 1.) + bob;
          ${arm ? 'transformed.y += (cheer + wave * .5) * .35 * smoothstep(.75, 1.2, position.y); transformed.x += -(cheer) * .08 * smoothstep(.75, 1.2, position.y);' : ''}`); };
    m.customProgramCacheKey = () => 'crowd' + col + arm; return m; };
  const crowdMesh = (geo: THREE.BufferGeometry, pal: string[], arm = false, name = '') => { const im = new THREE.InstancedMesh(geo, crowdMat(true, arm), fans.length), ph = new Float32Array(fans.length);
    fans.forEach((s, i) => { q.setFromAxisAngle(V(0, 1, 0), s.ry + (arm ? (rnd(i, 61) > .5 ? 0 : Math.PI) : 0)); mtx.compose(s.p.clone().add(V(0, -.05, 0)), q, V(1, .9 + .2 * rnd(i, 62), 1)); im.setMatrixAt(i, mtx);
      c.set(pal[Math.floor(rnd(i, arm ? 63 : pal === SKIN ? 64 : 65) * pal.length)]); im.setColorAt(i, c); ph[i] = rnd(i, 66); });
    geo.setAttribute('ph', new THREE.InstancedBufferAttribute(ph, 1)); im.frustumCulled = false; im.receiveShadow = true; return add(im, name); };
  crowdMesh(bodyG, SHIRTS, false, 'crowdB'); crowdMesh(headG, SKIN, false, 'crowdH'); crowdMesh(armG, SKIN, true, 'crowdA');

  // wall-pack lights along the outside of the bowl (the lot side reads at night)
  { const wpM = new THREE.MeshBasicMaterial({color: new THREE.Color('#ffe2b0').multiplyScalar(5), toneMapped: false}), geo = new THREE.BoxGeometry(1.2, .35, .3); const ps: THREE.Vector3[] = [];
    for (let i = 0; i < M - 1; i += 2) { const p = off(i, STANDS_D + .7); for (const y of [6, 14]) ps.push(V(p[0], y, p[1])); }
    const im = new THREE.InstancedMesh(geo, wpM, ps.length); ps.forEach((p, i) => { mtx.makeTranslation(p.x, p.y, p.z); im.setMatrixAt(i, mtx); }); im.layers.set(NOINK); im.frustumCulled = false; add(im, 'wallpacks');
    const sign = canvasTex(1024, 160, g => { g.fillStyle = '#0d1430'; g.fillRect(0, 0, 1024, 160); g.font = `120px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffd23a'; g.fillText('BALLPARK', 512, 84); });
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(36, 5.6), new THREE.MeshBasicMaterial({map: sign, toneMapped: false, color: new THREE.Color(1.8, 1.8, 1.8)})); const p = off(Math.floor(45), STANDS_D + .8);
    sm.position.set(p[0], 10, p[1]); sm.rotation.y = Math.PI; sm.layers.set(NOINK); add(sm, 'parkSign'); }
  // ---- light towers on the rim: a mast, a frame, a grid of blazing lamps (bloom) ----
  const lampMats: THREE.MeshBasicMaterial[] = [];
  const lampM = new THREE.MeshBasicMaterial({color: new THREE.Color('#fff6e8').multiplyScalar(9), toneMapped: false}); lampMats.push(lampM);
  const steel = new THREE.MeshStandardMaterial({color: '#4a4f58', metalness: .7, roughness: .4});
  const towerAt = (i: number) => { const p = off(i, STANDS_D + 1.5), y0 = rowY(i, NROWS - 1) + 3; const g = new THREE.Group(); g.position.set(p[0], 0, p[1]);
    const H = 44, mast = new THREE.Mesh(new THREE.CylinderGeometry(.5, .8, H, 10), steel); mast.position.y = H / 2; g.add(mast);
    const head = new THREE.Group(); head.position.y = H + 3; g.add(head);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(11, 6.5, .5), steel); head.add(frame);
    const lg = new THREE.CircleGeometry(.42, 14);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 7; k++) { const l = new THREE.Mesh(lg, lampM); l.position.set(-4.5 + k * 1.5, -2.25 + r * 1.5, .3); l.layers.set(NOINK); head.add(l); }
    head.lookAt(new THREE.Vector3(0, 0, -45).sub(g.position).add(V(0, -H, 0)).add(g.position).add(V(0, H + 3, 0)));
    head.rotation.set(0, 0, 0); const look = V(0, -H * .8, 0).add(V(-p[0], 0, -45 - p[1])).normalize(); head.quaternion.setFromUnitVectors(V(0, 0, 1), look);
    void y0; return add(g, 'tower'); };
  // 8 towers spread round the loop
  [.03, .16, .3, .44, .56, .7, .84, .97].forEach(f => towerAt(Math.floor(f * (M - 1))));
  // ---- the scoreboard over the right-centre bleachers ----
  const screens = {challenge: scoreTex(font, 'challenge'), winner: scoreTex(font, 'winner'), miss: scoreTex(font, 'miss')};
  const screen = new THREE.MeshBasicMaterial({map: screens.challenge, toneMapped: false, color: new THREE.Color(1.6, 1.6, 1.6)}); lampMats.push(screen);
  { const th = .42, p = wallPt(th, wallR(th) + STANDS_D + 2), g = new THREE.Group(); g.position.set(p.x, 0, p.z); g.rotation.y = -th + Math.PI;
    const legs = new THREE.Mesh(new THREE.BoxGeometry(14, 24, 2), steel); legs.position.y = 12; g.add(legs);
    const box2 = new THREE.Mesh(new THREE.BoxGeometry(34, 18, 2.4), new THREE.MeshStandardMaterial({color: '#15181e', roughness: .6})); box2.position.y = 33; g.add(box2);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(32, 16), screen); scr.position.set(0, 33, -1.25); scr.rotation.y = Math.PI; scr.layers.set(NOINK); g.add(scr);
    add(g, 'scoreboard'); }
  // ---- the home dugout: a sunken bench under a roof, rail, bat rack, helmets ----
  const batRack = new THREE.Group();
  { const g = new THREE.Group(); g.position.copy(DUG); g.rotation.y = DUG_ROT; add(g, 'dugout');
    const wood = new THREE.MeshStandardMaterial({map: woodTex('#6a4a30'), roughness: .6}), navy = new THREE.MeshStandardMaterial({color: '#1d2c5a', roughness: .5}), pad = new THREE.MeshStandardMaterial({color: '#16304a', roughness: .7});
    const back = new THREE.Mesh(new THREE.BoxGeometry(9, 2.6, .25), pad); back.position.set(0, 1.3, -1.25); g.add(back);
    for (const s of [-1, 1]) { const side = new THREE.Mesh(new THREE.BoxGeometry(.25, 2.6, 2.6), pad); side.position.set(s * 4.5, 1.3, 0); g.add(side); }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(9.3, .25, 2.9), navy); roof.position.set(0, 2.65, 0); g.add(roof);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(7.5, .08, .45), wood); bench.position.set(0, .45, -.85); g.add(bench);
    for (let x = -3.5; x <= 3.5; x += 1.75) { const l = new THREE.Mesh(new THREE.BoxGeometry(.08, .45, .4), wood); l.position.set(x, .225, -.85); g.add(l); }
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, 9, 10), steel); rail.rotation.z = Math.PI / 2; rail.position.set(0, 1.05, 1.25); g.add(rail);
    for (let x = -4; x <= 4; x += 2) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, 1.05, 8), steel); p.position.set(x, .52, 1.25); g.add(p); }
    // the rack (bats stand in it, barrels up; filled in by the caller)
    batRack.position.set(3.2, 0, -1.0); g.add(batRack);
    const rk = new THREE.Mesh(new THREE.BoxGeometry(1.1, .08, .22), wood); rk.position.set(0, .7, 0); batRack.add(rk);
    // helmets on a shelf + a cooler
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(2, .05, .3), wood); shelf.position.set(-2.5, 1.7, -1.05); g.add(shelf);
    for (let k = 0; k < 4; k++) { const h = new THREE.Mesh(new THREE.SphereGeometry(.14, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({color: '#1d2c5a', roughness: .2, clearcoat: 1})); h.position.set(-3.2 + k * .45, 1.72, -1.05); g.add(h); }
    const cooler = new THREE.Mesh(new THREE.CylinderGeometry(.25, .25, .55, 20), new THREE.MeshStandardMaterial({color: '#e67e22', roughness: .4})); cooler.position.set(-3.8, .275, -.7); g.add(cooler);
    // a bare bulb under the roof
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(.06, 12, 8), lampM); bulb.position.set(-1, 2.45, 0); bulb.layers.set(NOINK); g.add(bulb);
    g.traverse(o => { const me = o as THREE.Mesh; if (me.isMesh && !me.layers.isEnabled(NOINK)) { me.castShadow = me.receiveShadow = true; } }); }
  // the backstop net behind home
  { const net = canvasTex(64, 64, g => { g.clearRect(0, 0, 64, 64); g.strokeStyle = 'rgba(30,30,30,.9)'; g.lineWidth = 2; g.strokeRect(0, 0, 64, 64); }); net.repeat.set(120, 12);
    const arc = new THREE.Mesh(new THREE.CylinderGeometry(18.3, 18.3, 9, 48, 1, true, -Math.PI * .28, Math.PI * .56), new THREE.MeshBasicMaterial({map: net, transparent: true, alphaTest: .3, side: THREE.DoubleSide, color: '#444'}));
    arc.position.set(0, 1.3 + 4.5, 0); add(arc, 'net'); }

  // ---- outside: parking lot lines, cars, lamps; the far shore + skyline ----
  { const lineM = new THREE.MeshBasicMaterial({color: '#d8d8d0'}), N = 900, im = new THREE.InstancedMesh(new THREE.PlaneGeometry(.12, 5).rotateX(-Math.PI / 2), lineM, N); let k = 0;
    const stalls: [number, number, number][] = [];
    for (let row = 0; row < 7; row++) { const z = -166 - row * 11.5, side = row % 2 ? 1 : -1;
      for (let x = -150; x <= 150; x += 2.8) { const p = V(x, -.005, z + side * 2.5); if (p.distanceTo(V(0, 0, -20)) < wallR(Math.atan2(x, -z)) + STANDS_D + 8) continue;
        if (k < N) { mtx.makeTranslation(p.x, p.y, p.z); im.setMatrixAt(k++, mtx); } stalls.push([x + 1.4, z + side * 2.5, side]); } }
    im.count = k; add(im, 'stallLines');
    const CARS = ['kenney-car-kit/sedan', 'kenney-car-kit/suv', 'kenney-car-kit/taxi', 'kenney-car-kit/van', 'kenney-car-kit/hatchback-sports', 'kenney-car-kit/sedan-sports', 'kenney-car-kit/suv-luxury', 'kenney-car-kit/police', 'kenney-car-kit/delivery'];
    const take = stalls.filter((_, i) => rnd(i, 71) < .78);
    CARS.forEach((id, ci) => { const src = LIB[id]; if (!src) return; const b = new THREE.Box3().setFromObject(src), sz = b.getSize(V(0, 0, 0)), s = 4.4 / Math.max(sz.x, sz.z), along = sz.x > sz.z;
      const mine = take.filter((_, i) => Math.floor(rnd(i, 72) * CARS.length) === ci).map(([x, z, side]) => [x, z, (along ? Math.PI / 2 : 0) + (side > 0 ? 0 : Math.PI) + (rnd(x, 73) - .5) * .08, s] as [number, number, number, number]);
      if (mine.length) add(forest(src, mine, false), 'cars'); });
    // lamps: a mast, a head, a glowing lens + a pool of light on the asphalt
    const poolT = canvasTex(128, 128, g => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,220,160,.55)'); gr.addColorStop(.5, 'rgba(255,200,130,.18)'); gr.addColorStop(1, 'rgba(255,200,130,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
    const poolM = new THREE.MeshBasicMaterial({map: poolT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false});
    const bulbM = new THREE.MeshBasicMaterial({color: new THREE.Color('#ffd9a0').multiplyScalar(6), toneMapped: false}); lampMats.push(bulbM);
    for (let row = 0; row < 4; row++) for (let x = -140; x <= 140; x += 22) { const z = -172 - row * 23; if (V(x, 0, z).length() < wallR(Math.atan2(x, -z)) + STANDS_D + 10) continue;
      const g = new THREE.Group(); g.position.set(x, 0, z); const m = new THREE.Mesh(new THREE.CylinderGeometry(.12, .16, 9, 8), steel); m.position.y = 4.5; g.add(m);
      const hd = new THREE.Mesh(new THREE.BoxGeometry(1.4, .25, .5), steel); hd.position.set(0, 9, 0); g.add(hd);
      const lens = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .35).rotateX(Math.PI / 2), bulbM); lens.position.set(0, 8.86, 0); lens.layers.set(NOINK); g.add(lens);
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(16, 16).rotateX(-Math.PI / 2), poolM); pool.position.y = .03; pool.layers.set(NOINK); g.add(pool); add(g, 'lamp'); }
    // shore trees (dark silhouettes against the water glow)
    const TREE = ['nature/pine-1', 'nature/pine-2', 'nature/commontree-1', 'nature/commontree-3'];
    TREE.forEach((id, k) => { const src = LIB[id]; if (!src) return; add(forest(src, scatter(24, -200, 200, SHORE + 6, SHORE + 2, 80 + k, (x) => Math.abs(x) < 30, 1.2, 1.9).filter((_, i) => i % 1 === 0), false), 'shoreTrees'); });
    // the far shore + city skyline, 700 m across the water
    const farM = new THREE.MeshStandardMaterial({color: '#0b1410', roughness: 1}); const far = add(new THREE.Mesh(new THREE.BoxGeometry(2400, 6, 60), farM), 'farShore'); far.position.set(0, WATER_Y - 2, SHORE - 760);
    const texs = [windowsTex(1), windowsTex(2), windowsTex(3)];
    for (let i = 0; i < 70; i++) { const w = 18 + 30 * rnd(i, 81), h = 20 + 140 * Math.pow(rnd(i, 82), 1.6) * (1 - Math.abs(i - 35) / 50), x = -720 + i * 21 + 8 * rnd(i, 83), z = SHORE - 780 - 60 * rnd(i, 84);
      const t = texs[i % 3].clone(); t.needsUpdate = true; t.repeat.set(w / 30, h / 60);
      const m = new THREE.MeshBasicMaterial({map: t, color: new THREE.Color(1.3, 1.3, 1.3), toneMapped: false, fog: true});
      const b = add(new THREE.Mesh(new THREE.BoxGeometry(w, h, 20), m), 'city'); b.position.set(x, WATER_Y + h / 2 + 1, z); b.layers.set(NOINK);
      if (rnd(i, 85) > .8) { const tip = add(new THREE.Mesh(new THREE.SphereGeometry(.9, 8, 6), new THREE.MeshBasicMaterial({color: new THREE.Color('#ff3a2a').multiplyScalar(5), toneMapped: false}))); tip.position.set(x, WATER_Y + h + 2, z); tip.layers.set(NOINK); } } }
  return {skyU, lakeU, sky, lake, crowdU, screen, screens, wallTopY: WALL_H, lampMats, batRack, plate};
};
