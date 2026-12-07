// golf-dents hero props, all procedural (metres, +Y up). The hero ball carries 336 dents baked into a second copy of
// its geometry; a uniform `count` decides how many are punched in (one vertex attribute = which dent a vertex belongs
// to), so dents appear one hammer hit at a time without rebuilding geometry.
import * as THREE from 'three';
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const BALL_R = .0214;
export const DENTS = 336;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const rnd = (i: number, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

export const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, color = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
export const woodTex = (base = '#8a5a32') => canvasTex(256, 256, g => { g.fillStyle = base; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(50,28,12,${.15 + .2 * rnd(i, 1)})`; g.lineWidth = 1 + 2 * rnd(i, 2); const y = 256 * rnd(i, 3); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(80, y + 8 * (rnd(i, 4) - .5), 170, y - 8 * (rnd(i, 5) - .5), 256, y); g.stroke(); } });

/** the hero ball. setDents(n) punches in the first n dents (in hammering order). */
export const makeDentBall = () => {
  // dent centres: a Fibonacci sphere (even cover), hammered in a random order
  const C = Array.from({length: DENTS}, (_, i) => { const y = 1 - 2 * (i + .5) / DENTS, r = Math.sqrt(1 - y * y), a = i * Math.PI * (3 - Math.sqrt(5)); return V(Math.cos(a) * r, y, Math.sin(a) * r); });
  const order = Array.from({length: DENTS}, (_, i) => i).sort((a, b) => rnd(a, 7) - rnd(b, 7));
  const rank = new Int32Array(DENTS); order.forEach((d, k) => { rank[d] = k; });
  const A = .1, DEPTH = .055;                                   // dent angular radius (rad), depth (fraction of R)
  let g = new THREE.IcosahedronGeometry(1, 48); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g);
  const p = g.attributes.position as THREE.BufferAttribute, n = p.count;
  const smooth = new Float32Array(n * 3), dent = new Float32Array(n * 3), ord = new Float32Array(n), v = V(0, 0, 0);
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i).normalize();
    let best = 9, bi = 0; for (let k = 0; k < DENTS; k++) { const d = v.angleTo(C[k]); if (d < best) { best = d; bi = k; } }
    const depth = best < A ? DEPTH * (1 - (best / A) ** 2) : 0;
    smooth.set([v.x * BALL_R, v.y * BALL_R, v.z * BALL_R], i * 3);
    dent.set([v.x * BALL_R * (1 - depth), v.y * BALL_R * (1 - depth), v.z * BALL_R * (1 - depth)], i * 3);
    ord[i] = depth > 0 ? rank[bi] : 1e4; }
  const gs = g.clone(); gs.setAttribute('position', new THREE.BufferAttribute(smooth, 3)); gs.computeVertexNormals();
  const gd = g.clone(); gd.setAttribute('position', new THREE.BufferAttribute(dent, 3)); gd.computeVertexNormals();
  const geo = gs; geo.setAttribute('posD', new THREE.BufferAttribute(dent, 3)); geo.setAttribute('nrmD', gd.attributes.normal.clone()); geo.setAttribute('dentOrd', new THREE.BufferAttribute(ord, 1));
  const count = {value: 0};
  const mat = new THREE.MeshPhysicalMaterial({color: '#f6f3ea', roughness: .32, clearcoat: .9, clearcoatRoughness: .12});
  mat.onBeforeCompile = sh => { sh.uniforms.count = count;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 posD; attribute vec3 nrmD; attribute float dentOrd; uniform float count;')
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = dentOrd < count ? nrmD : normal;\n#ifdef USE_TANGENT\nvec3 objectTangent = vec3( tangent.xyz );\n#endif')
      .replace('#include <begin_vertex>', 'vec3 transformed = dentOrd < count ? posD : position;'); };
  mat.customProgramCacheKey = () => 'dentball';
  const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = true;
  return {mesh, setDents: (k: number) => { count.value = k; }};
};
/** a plain smooth ball (the champion's and the other players') */
export const makeBall = () => { const m = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 40, 24), new THREE.MeshPhysicalMaterial({color: '#f6f3ea', roughness: .25, clearcoat: 1, clearcoatRoughness: .08})); m.castShadow = true; return m; };

/** ball-peen hammer: the pivot (hand) at the origin, handle along -x to the head; the striking face points -y at x = -L */
export const HAMMER_L = .27;
export const makeHammer = () => { const g = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(.011, .014, HAMMER_L + .04, 14), new THREE.MeshStandardMaterial({map: woodTex('#a8743e'), roughness: .5}));
  handle.rotation.z = Math.PI / 2; handle.position.x = -HAMMER_L / 2 + .02; g.add(handle);
  const steel = new THREE.MeshStandardMaterial({color: '#9aa0a8', metalness: .9, roughness: .3});
  const head = new THREE.Mesh(new THREE.CylinderGeometry(.016, .016, .07, 20), steel); head.position.set(-HAMMER_L, -.012, 0); g.add(head);
  const face = new THREE.Mesh(new THREE.CylinderGeometry(.018, .016, .012, 20), steel); face.position.set(-HAMMER_L, -.052, 0); g.add(face);
  const peen = new THREE.Mesh(new THREE.SphereGeometry(.016, 16, 10), steel); peen.position.set(-HAMMER_L, .025, 0); g.add(peen);
  g.traverse(o => { (o as THREE.Mesh).castShadow = true; }); return g; };

/** a modern driver: ribbed rubber grip (hands) at the origin, a graphite shaft down -y, a big titanium head with a gloss
 *  carbon crown and a grooved steel face. Face toward +z (the target), toe toward -x. FACE_C = the face centre (local). */
export const CLUB_L = 1.1;
export const FACE_C = new THREE.Vector3(-.058, -CLUB_L + .017, .039);
export const makeClub = () => { const g = new THREE.Group();
  const gripT = canvasTex(64, 256, c => { c.fillStyle = '#1a1a1c'; c.fillRect(0, 0, 64, 256); for (let y = 0; y < 256; y += 6) { c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(0, y, 64, 2); }
    for (let i = 0; i < 400; i++) { c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(64 * rnd(i, 1), 256 * rnd(i, 2), 2, 2); } c.fillStyle = '#c8202a'; c.fillRect(0, 0, 64, 10); });
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(.0135, .0105, .27, 20), new THREE.MeshStandardMaterial({map: gripT, roughness: .85})); grip.position.y = -.12; g.add(grip);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(.0135, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({color: '#1a1a1c', roughness: .7})); cap.position.y = .015; g.add(cap);
  const shaftT = canvasTex(64, 512, c => { c.fillStyle = '#2b2f36'; c.fillRect(0, 0, 64, 512); c.fillStyle = '#d8b02a'; c.fillRect(0, 60, 64, 40); c.fillStyle = '#e8e8ea'; c.fillRect(0, 104, 64, 8); });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.0075, .0042, CLUB_L - .28, 14), new THREE.MeshPhysicalMaterial({map: shaftT, roughness: .3, metalness: .3, clearcoat: 1, clearcoatRoughness: .1}));
  shaft.position.y = -.25 - (CLUB_L - .28) / 2; g.add(shaft);
  const ferr = new THREE.Mesh(new THREE.CylinderGeometry(.0055, .0065, .02, 14), new THREE.MeshStandardMaterial({color: '#0e0e10', roughness: .4})); ferr.position.y = -CLUB_L + .075; g.add(ferr);
  // head: pear outline in plan, extruded up with a deep bevel (a domed crown)
  const sh = new THREE.Shape(); const pts: [number, number][] = [];
  for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2; const fx = Math.cos(a), fy = Math.sin(a);
    // x: toe (-x) .. heel (0); y (= -z local): face at y = -.03, back at +.08
    const x = -.058 + .056 * fx * (fy < 0 ? 1.02 : .95), y = fy < 0 ? .025 + .055 * fy * (1 - .12 * fx * fx) : .025 + .052 * fy;
    pts.push([x, y]); }
  sh.moveTo(pts[0][0], pts[0][1]); for (const [x, y] of pts.slice(1)) sh.lineTo(x, y);
  const hg = new THREE.ExtrudeGeometry(sh, {depth: .03, bevelEnabled: true, bevelThickness: .016, bevelSize: .007, bevelSegments: 6, curveSegments: 24}); hg.rotateX(-Math.PI / 2);
  const carbon = canvasTex(256, 256, c => { c.fillStyle = '#121316'; c.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 8) for (let x = 0; x < 256; x += 8) { c.fillStyle = ((x + y) / 8) % 2 ? '#1c1e23' : '#0f1013'; c.fillRect(x, y, 8, 8); }
    c.strokeStyle = '#d8b02a'; c.lineWidth = 3; c.beginPath(); c.moveTo(118, 20); c.lineTo(138, 20); c.stroke(); });
  carbon.repeat.set(12, 12);
  const crown = new THREE.MeshPhysicalMaterial({map: carbon, color: '#ffffff', roughness: .35, metalness: .2, clearcoat: 1, clearcoatRoughness: .04});
  const skirt = new THREE.MeshStandardMaterial({color: '#6c7078', metalness: .9, roughness: .3});
  const head = new THREE.Mesh(hg, crown); head.position.y = -CLUB_L + .002; g.add(head);
  const soleG = new THREE.ShapeGeometry(sh, 24); soleG.rotateX(-Math.PI / 2); const sole = new THREE.Mesh(soleG, new THREE.MeshStandardMaterial({color: "#9a9ea6", metalness: .9, roughness: .3, side: THREE.DoubleSide})); sole.scale.set(.92, 1, .92); sole.position.set(-.004, -CLUB_L - .0145, .002); g.add(sole);
  const faceT = canvasTex(256, 128, c => { c.fillStyle = '#b8bcc4'; c.fillRect(0, 0, 256, 128); c.strokeStyle = 'rgba(40,44,52,.6)'; c.lineWidth = 2; for (let y = 22; y < 118; y += 10) { c.beginPath(); c.moveTo(30, y); c.lineTo(226, y); c.stroke(); }
    for (let i = 0; i < 2000; i++) { c.fillStyle = rnd(i, 3) > .5 ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.1)'; c.fillRect(256 * rnd(i, 4), 128 * rnd(i, 5), 1, 1); } });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(.096, .042), new THREE.MeshStandardMaterial({map: faceT, metalness: .95, roughness: .28})); face.position.set(FACE_C.x, FACE_C.y, FACE_C.z); face.rotation.y = 0; g.add(face);
  const hosel = new THREE.Mesh(new THREE.CylinderGeometry(.0065, .009, .06, 14), skirt); hosel.position.set(-.004, -CLUB_L + .055, .012); g.add(hosel);
  g.traverse(o => { (o as THREE.Mesh).castShadow = true; }); return g; };

/** silver trophy cup with two handles on a wooden plinth (~.45 m) */
export const makeTrophy = () => { const g = new THREE.Group(); const silver = new THREE.MeshPhysicalMaterial({color: '#e6e8ec', metalness: 1, roughness: .12, clearcoat: .6});
  const pts = [[0, 0], [.06, 0], [.06, .02], [.022, .04], [.016, .12], [.03, .15], [.09, .2], [.11, .3], [.115, .36], [.105, .36], [.1, .3], [0, .27]].map(([r, y]) => new THREE.Vector2(r, y));
  const cup = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), silver); cup.position.y = .08; g.add(cup);
  for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(.05, .008, 10, 24, Math.PI * 1.2), silver); h.position.set(s * .115, .38, 0); h.rotation.z = s > 0 ? -Math.PI * .6 : Math.PI * 1.6; g.add(h); }
  const base = new THREE.Mesh(new THREE.BoxGeometry(.16, .08, .16), new THREE.MeshPhysicalMaterial({map: woodTex('#4a2a16'), roughness: .3, clearcoat: .7})); base.position.y = .04; g.add(base);
  g.traverse(o => { (o as THREE.Mesh).castShadow = true; }); return g; };

/** an open leather case full of banknote bundles; handle on the lid (carried by the handle) */
export const makeCash = () => { const g = new THREE.Group();
  const leather = new THREE.MeshStandardMaterial({color: '#5a3420', roughness: .55});
  const W = .46, D = .32, H = .1;
  const box = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), leather); box.position.y = H / 2; g.add(box);
  const note = canvasTex(256, 128, c => { c.fillStyle = '#cfe0c0'; c.fillRect(0, 0, 256, 128); c.strokeStyle = '#3e6a3a'; c.lineWidth = 6; c.strokeRect(8, 8, 240, 112);
    c.fillStyle = '#3e6a3a'; c.font = 'bold 54px serif'; c.textAlign = 'center'; c.fillText('100', 128, 82); c.beginPath(); c.arc(40, 64, 18, 0, 6.3); c.arc(216, 64, 18, 0, 6.3); c.fill();
    c.fillStyle = '#f4efe2'; c.fillRect(116, 0, 24, 128); });
  const nm = new THREE.MeshStandardMaterial({map: note, roughness: .7}), side = new THREE.MeshStandardMaterial({color: '#e8eedf', roughness: .8});
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.1, .06, .085), [side, side, nm, side, side, side]);
    b.position.set(-W / 2 + .065 + i * .108, H + .005 + .01 * rnd(i * 3 + j, 2), -D / 2 + .06 + j * .1); b.rotation.y = (rnd(i * 3 + j, 3) - .5) * .1; g.add(b); }
  const lid = new THREE.Group(); lid.position.set(0, H, -D / 2); g.add(lid);
  const lp = new THREE.Mesh(new THREE.BoxGeometry(W, .03, D), leather); lp.position.set(0, 0, -D / 2); lid.add(lp); lid.rotation.x = -1.9;
  const brass = new THREE.MeshStandardMaterial({color: '#d9b25a', metalness: .9, roughness: .3});
  for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.BoxGeometry(.03, .03, .012), brass); c.position.set(s * .15, H * .7, D / 2 + .004); g.add(c); }
  g.traverse(o => { (o as THREE.Mesh).castShadow = true; }); return {g, lid}; };

/** an easel with a painted board: LONGEST DRIVE / $100,000 */
export const makeSign = (font: string) => { const g = new THREE.Group(); const wood = new THREE.MeshStandardMaterial({map: woodTex('#7a5232'), roughness: .6});
  for (const [x, rz] of [[-.32, -.08], [.32, .08]] as const) { const leg = new THREE.Mesh(new THREE.BoxGeometry(.04, 1.6, .04), wood); leg.position.set(x, .78, 0); leg.rotation.z = rz; g.add(leg); }
  const back = new THREE.Mesh(new THREE.BoxGeometry(.04, 1.5, .04), wood); back.position.set(0, .72, -.25); back.rotation.x = -.3; g.add(back);
  const tex = canvasTex(640, 480, c => { c.fillStyle = '#1f3a2a'; c.fillRect(0, 0, 640, 480); c.strokeStyle = '#d9b25a'; c.lineWidth = 14; c.strokeRect(14, 14, 612, 452);
    c.fillStyle = '#f4ead2'; c.textAlign = 'center'; c.font = `64px ${font}`; c.fillText('LONGEST DRIVE', 320, 140); c.font = `40px ${font}`; c.fillText('OVER THE LAKE WINS', 320, 210);
    c.fillStyle = '#ffd25a'; c.font = `150px ${font}`; c.fillText('$100,000', 320, 390); });
  const board = new THREE.Mesh(new THREE.BoxGeometry(.9, .68, .03), [wood, wood, wood, wood, new THREE.MeshStandardMaterial({map: tex, roughness: .7}), wood]); board.position.set(0, 1.2, .03); g.add(board);
  const ledge = new THREE.Mesh(new THREE.BoxGeometry(.95, .04, .1), wood); ledge.position.set(0, .85, .05); g.add(ledge);
  g.traverse(o => { (o as THREE.Mesh).castShadow = true; }); return g; };

/** a waving flag on a pole (pin flag or pennant): returns the group and a per-frame wave(t, wind) */
export const makeFlag = (col: string, poleH = 2.2, w = .5, h = .34, num?: {text: string; font: string}) => { const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, poleH, 10), new THREE.MeshStandardMaterial({color: '#f2efe6', roughness: .4})); pole.position.y = poleH / 2; g.add(pole);
  const geo = new THREE.PlaneGeometry(w, h, 16, 6); geo.translate(w / 2, 0, 0);
  const tex = num ? canvasTex(256, 172, c => { c.fillStyle = col; c.fillRect(0, 0, 256, 172); c.fillStyle = '#ffffff'; c.font = `110px ${num.font}`; c.textAlign = 'center'; c.fillText(num.text, 128, 128); }) : null;
  const cloth = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({color: tex ? '#ffffff' : col, map: tex, side: THREE.DoubleSide, roughness: .7})); cloth.position.y = poleH - h / 2 - .02; cloth.castShadow = true; g.add(cloth);
  const base = (geo.attributes.position.array as Float32Array).slice();
  const wave = (t: number, wind: number) => { const p = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const x = base[i * 3], y = base[i * 3 + 1], k = x / w;
      p.setZ(i, k * (.05 + .07 * wind) * Math.sin(x * 9 - t * (5 + 9 * wind) + y * 2)); p.setY(i, y - k * (.12 * (1 - wind)) * w); }
    p.needsUpdate = true; geo.computeVertexNormals(); };
  return {g, wave, cloth}; };
