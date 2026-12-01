// Why Farmers Spray Water Before A Freeze (script v2, owner-approved 2026-12-01). 27 pictures on voice B, ~65 s.
// Story engine K13 (LEARNINGS.md): strange action on frame 0 -> "You see," stakes -> the neighbour mocks -> escalation ->
// the grower is proved right, the neighbour pays -> the mechanism last via a hand warmer. Voice from frame 0, no loop.
// Models: Codex (../assets, served at of/...). Ice: one cartoon shell around each whole tree (owner note), src/ice.ts.
import React, {useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {RGBELoader} from 'three/examples/jsm/loaders/RGBELoader.js';
import type {EffectComposer} from 'postprocessing';
import {NOINK} from '../../../../templates/bridge/ink';
import {bodyFront, INK, type Expr, type Outfit, type Pen} from '../../../../templates/bridge/toon';
import type {LensBlur} from '../../../../templates/bridge/lensblur';
import {Card, faceCards} from './kit/cards';
import {captionActive, captionCss, captionWord, lightRig, loadCaptionFont, makePost, refStyle, type Rig} from './kit/world';
import {type P} from './kit/acting';
import {FPS, SHOTS, TOTAL, clamp01, kick, lerp, shotAt, smooth, tw} from './story';
import {iceShell} from './ice';
import words from '../../voice/words.json';

export const ORANGE_FRAMES = TOTAL;
loadCaptionFont(staticFile('lib/fonts/LilitaOne.woff2'));
type Word = {word: string; line: string; start: number; end: number};
const W = words as Word[];
const T = (line: string, i = 0) => Math.round(tw(line, i) * FPS);
const A = (pic: number) => SHOTS.find(s => s.pic === pic)!.a;
const FONT = 'LilitaOneLocal, Arial Black, sans-serif';
const CAPTION_MID = '35%';   // LEARNINGS: captions at mid-height, clear of YouTube's title bar and buttons

const IDS = ['orange-tree', 'sprinkler-riser', 'grove-ground', 'horizon-ring', 'split-rail-fence', 'farmhouse-porch', 'red-barn', 'farm-props'];
type Lib = Record<string, THREE.Group>;
type Ctx = {scene: THREE.Scene; camera: THREE.PerspectiveCamera; env: THREE.DataTexture; renderer: THREE.WebGLRenderer; look: number[]; dof: number};
type Upd = (f: number, l: number, u: number) => void;
const cam = (c: Ctx, p: number[], t: number[], fov = 40) => { c.look = t; c.camera.fov = fov; c.camera.updateProjectionMatrix(); c.camera.position.set(p[0], p[1], p[2]); c.camera.lookAt(t[0], t[1], t[2]); };
const pop = (f: number, f0: number) => f < f0 ? 0 : 1 + .35 * Math.exp(-6 * (f - f0) / FPS) * Math.cos(18 * (f - f0) / FPS) - Math.exp(-14 * (f - f0) / FPS);
const std = (c: string, rough = .75, metal = 0) => new THREE.MeshStandardMaterial({color: c, roughness: rough, metalness: metal});
const shadows = <O extends THREE.Object3D>(o: O) => { o.traverse(x => { const m = x as THREE.Mesh; if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return o; };
const rnd = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const N = (o: THREE.Object3D, name: string) => o.getObjectByName(name);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const L3 = (a: number[], b: number[], t: number) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d')!; draw(g); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return {t, g, cv}; };
const text = (g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, col: string) => { g.font = `${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, x, y); };

// ---------- models ----------
let LIB: Lib = {};
const ORANGE_COL = new THREE.Color('#ff8a1c'), FROST_COL = new THREE.Color('#e6f0ff');
/** a library model; trees get bigger, brighter fruit (Codex built them at real size, which vanishes at tree scale) */
const model = (k: string, p: number[] = [0, 0, 0], ry = 0) => { const o = shadows(LIB[`of/${k}`].clone(true)); o.position.set(p[0], p[1], p[2]); o.rotation.y = ry;
  if (k === 'orange-tree') o.traverse(m => { if (/^orange_\d+$/.test(m.name)) { m.scale.setScalar(1.8); m.traverse(q => { const qm = q as THREE.Mesh; if (qm.isMesh) {
    const mt = (qm.material as THREE.MeshStandardMaterial).clone(); mt.color.copy(ORANGE_COL); mt.emissive.set('#ff6a00'); mt.emissiveIntensity = .22; qm.material = mt; } }); } });
  return o; };
/** one node of a library model, re-centred on x/z with its bottom at y = 0 */
const part = (k: string, name: string) => { const src = N(LIB[`of/${k}`], name)!, o = src.clone(true); o.position.set(0, 0, 0); o.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(o); o.position.set(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2); const g = new THREE.Group(); g.add(o); return shadows(g); };
/** frost the fruit of a tree: k 0 = bright orange, 1 = frozen white */
const frost = (tree: THREE.Object3D, k: number) => tree.traverse(m => { if (!/^orange_\d+$/.test(m.name)) return; m.traverse(q => { const qm = q as THREE.Mesh; if (!qm.isMesh) return;
  const mt = qm.material as THREE.MeshStandardMaterial; mt.color.copy(ORANGE_COL).lerp(FROST_COL, k); mt.emissiveIntensity = .22 * (1 - k); mt.roughness = lerp(.6, .9, k); }); });
/** the fruit facing the camera side (-Z) most, ranked: k = 0 the frontmost */
const frontFruit = (tree: THREE.Object3D, k = 0) => { tree.updateMatrixWorld(true); const all: THREE.Vector3[] = [];
  tree.traverse(m => { if (/^orange_\d+$/.test(m.name)) all.push(m.getWorldPosition(new THREE.Vector3())); }); all.sort((a, b) => a.z - b.z); return all.filter(p => p.y > 1.1 && p.y < 1.8)[k] ?? all[k]; };
/** a camera d metres out from a fruit, along the line from the canopy centre through it (always outside the leaves) */
const macro = (tree: THREE.Object3D, o: THREE.Vector3, d: number, side = 0, up = .04) => { const c0 = V(tree.position.x, 1.55, tree.position.z), dir = o.clone().sub(c0); dir.y *= .3; dir.normalize();
  const sd = V(-dir.z, 0, dir.x); return o.clone().addScaledVector(dir, d).addScaledVector(sd, side).add(V(0, up, 0)); };
const fruitAt = (tree: THREE.Object3D, i: number) => { tree.updateMatrixWorld(true); return N(tree, `orange_${String(i).padStart(2, '0')}`)!.getWorldPosition(new THREE.Vector3()); };

// ---------- the farm: our grove x < 0, the neighbour's x > 0, the fence on x = 0 ----------
const XS = [3, 7.5, 12, 16.5], ZS = [-9, -4.5, 0, 4.5, 9, 13.5];
const HERO = V(-3, 0, -9), NHERO = V(3, 0, -9);
type Mood = 'dusk' | 'night' | 'dawn' | 'day';
const SKY: Record<Mood, [string, string, string]> = {dusk: ['#3d5a9c', '#f6a45c', '#e9a070'], night: ['#050b22', '#1c3566', '#14284e'], dawn: ['#7fb0e0', '#ffc98a', '#f2c592'], day: ['#5fa8ea', '#cfe6f7', '#d9e8f0']};
const skyDome = (s: THREE.Scene, m: Mood) => { const [top, hor] = SKY[m], t = canvasTex(8, 256, g => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, top); gr.addColorStop(.52, hor); gr.addColorStop(1, hor); g.fillStyle = gr; g.fillRect(0, 0, 8, 256); }).t;
  const d = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.MeshBasicMaterial({map: t, side: THREE.BackSide, fog: false, toneMapped: false})); d.layers.set(NOINK); s.add(d); };
type Farm = {rig: Rig; ours: THREE.Group[]; theirs: THREE.Group[]; hero: THREE.Group; nhero: THREE.Group; shells: ReturnType<typeof iceShell>[]; heads: THREE.Object3D[]; barn: THREE.Group; tap: THREE.Group};
const farm = (c: Ctx, m: Mood, iced = 0): Farm => { const s = c.scene, night = m === 'night', rig = lightRig(c.renderer, s, c.env, {night}); skyDome(s, m);
  s.background = new THREE.Color(SKY[m][1]); s.fog = new THREE.Fog(SKY[m][2], 60, 420);
  if (m === 'dusk') { rig.sun.color.set('#ffb070'); rig.sun.intensity = 3.4; rig.sun.position.set(-14, 4, -8); rig.hemi.color.set('#a9b8ff'); rig.hemi.intensity = .55; }
  if (m === 'dawn') { rig.sun.color.set('#ffc27a'); rig.sun.intensity = 3.8; rig.sun.position.set(14, 3.5, -10); }
  if (m === 'night') { rig.hemi.color.set('#6f8fd8'); rig.hemi.groundColor.set('#1a2236'); rig.hemi.intensity = .9; const moon = new THREE.DirectionalLight('#b8d0ff', 2.4); moon.position.set(-8, 14, -6); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048);
    Object.assign(moon.shadow.camera, {left: -20, right: 20, top: 20, bottom: -20}); s.add(moon, moon.target); s.environmentIntensity = .35; }
  for (const gx of [-24, 0, 24]) for (const gz of [-24, 0, 24]) s.add(model('grove-ground', [gx, 0, gz]));
  s.add(model('horizon-ring'));
  for (let z = -11; z <= 24; z += 3) s.add(model('split-rail-fence', [0, 0, z + 1.5], Math.PI / 2));
  s.add(model('farmhouse-porch', [-11, 0, 25]));
  const barn = model('red-barn', [12, 0, 29]); s.add(barn);
  const ours: THREE.Group[] = [], theirs: THREE.Group[] = [], shells: ReturnType<typeof iceShell>[] = [], heads: THREE.Object3D[] = [];
  for (const x of XS) for (const z of ZS) { const front = x === 3 && z === -9, a = model('orange-tree', [-x, 0, z], front ? 0 : rnd(x, z) * 6), b = model('orange-tree', [x, 0, z], front ? 0 : rnd(z, x) * 6); s.add(a, b); ours.push(a); theirs.push(b); }
  if (iced > 0) for (const t of ours) { const sh = iceShell(t, {seed: t.position.x + t.position.z}), g = new THREE.Group(); g.position.copy(t.position); g.rotation.y = t.rotation.y; g.add(sh.group); s.add(g); sh.set(iced); shells.push(sh); }
  for (const z of ZS) { const r = model('sprinkler-riser', [-5.25, 0, z]); s.add(r); heads.push(N(r, 'head')!); }
  const tap = part('farm-props', 'garden-tap'); tap.position.set(1.3, 0, -12.2); s.add(tap);
  const hero = ours.find(t => t.position.distanceTo(HERO) < .1)!, nhero = theirs.find(t => t.position.distanceTo(NHERO) < .1)!;
  return {rig, ours, theirs, hero, nhero, shells, heads, barn, tap}; };

// ---------- water: droplets on parabolic arcs (hose, sprinklers, trickle) ----------
// Owner 2026-12-01: "the water should look more like water and not orbs ... tint them blue". Drops are blue streaks stretched
// along their velocity; the hose throws a continuous blue jet (a tube along its arc) with streaks breaking off its end.
const WATER = () => new THREE.MeshStandardMaterial({color: '#2f9bff', roughness: .05, transparent: true, opacity: .72, emissive: '#7fc6ff', emissiveIntensity: .35, depthWrite: false});
const DROP = new THREE.CapsuleGeometry(.5, 1, 3, 8);
const drops = (c: Ctx, n: number, _col = '', size = .02) => { const m = new THREE.InstancedMesh(DROP, WATER(), n);
  m.layers.set(NOINK); c.scene.add(m); const M = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), up = V(0, 1, 0);
  /** spray from p0 along v (m/s) for `life` s; t = seconds (continuous) */
  return (p0: THREE.Vector3, v: THREE.Vector3, t: number, life = .8, spread = .12, on = 1) => { for (let i = 0; i < n; i++) { const a = ((t + i * life / n) % life), k = on > rnd(i, 9) ? 1 : 0;
    const v0 = v.clone().add(V((rnd(i, 1) - .5) * spread, (rnd(i, 2) - .5) * spread, (rnd(i, 3) - .5) * spread).multiplyScalar(v.length()));
    const p = p0.clone().addScaledVector(v0, a).add(V(0, -4.9 * a * a, 0)), vel = v0.clone().add(V(0, -9.8 * a, 0));
    q.setFromUnitVectors(up, vel.clone().normalize()); const w = size * k * (1 - .3 * a / life); sc.set(w, w * (2.5 + .06 * vel.length() / Math.max(size, .004) * .02), w);
    M.compose(p, q, sc); m.setMatrixAt(i, M); } m.instanceMatrix.needsUpdate = true; }; };
/** a continuous water jet: a blue tube along the arc from p0 with velocity v, `len` seconds of flight long */
const stream = (c: Ctx, r = .012) => { const mesh = new THREE.Mesh(new THREE.BufferGeometry(), WATER()); mesh.layers.set(NOINK); c.scene.add(mesh);
  const core = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({color: '#dff2ff', transparent: true, opacity: .55, depthWrite: false})); core.layers.set(NOINK); c.scene.add(core);
  return (p0: THREE.Vector3, v: THREE.Vector3, len = .35, t = 0, on = 1) => { mesh.visible = core.visible = on > 0; if (!on) return;
    const pts = Array.from({length: 24}, (_, i) => { const a = i / 23 * len, wob = .006 * Math.sin(t * 30 + i); return p0.clone().addScaledVector(v, a).add(V(wob, -4.9 * a * a, 0)); });
    const curve = new THREE.CatmullRomCurve3(pts); mesh.geometry.dispose(); mesh.geometry = new THREE.TubeGeometry(curve, 40, r * on, 8, false);
    core.geometry.dispose(); core.geometry = new THREE.TubeGeometry(curve, 40, r * .35 * on, 6, false); return pts[pts.length - 1]; }; };
/** a green garden hose from a coil on the ground up to the hand, with a brass nozzle pointing along `dir` */
const hose = (c: Ctx) => { const mat = std('#2f8f3a', .55), tube = new THREE.Mesh(new THREE.BufferGeometry(), mat); tube.castShadow = true; c.scene.add(tube);
  const coil = part('farm-props', 'hose-coil'); c.scene.add(coil); const noz = new THREE.Mesh(new THREE.CylinderGeometry(.012, .02, .14, 12), std('#c9a23a', .35, .8)); noz.castShadow = true; c.scene.add(noz);
  return (feet: THREE.Vector3, hand: THREE.Vector3, dir: THREE.Vector3) => { coil.position.copy(feet).add(V(-.45, 0, .25));
    const tip = hand.clone(), back = tip.clone().addScaledVector(dir.clone().normalize(), -.25);
    const curve = new THREE.CatmullRomCurve3([coil.position.clone().add(V(.25, .03, 0)), feet.clone().add(V(-.15, .02, -.1)), feet.clone().add(V(.1, .35, -.12)), back.clone().add(V(0, -.25, 0)), back, tip]);
    tube.geometry.dispose(); tube.geometry = new THREE.TubeGeometry(curve, 48, .016, 8, false);
    noz.position.copy(tip).addScaledVector(dir.clone().normalize(), .06); noz.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().normalize());
    return noz.position.clone().addScaledVector(dir.clone().normalize(), .07); }; };
/** sprinkler rain over our trees: every riser head throws an arc that sweeps round */
const sprinklers = (c: Ctx, F: Farm, n = 120) => { const ds = F.heads.map(() => drops(c, n, '#d4efff', .018));
  return (t: number, on = 1) => F.heads.forEach((h, i) => { const p = h.getWorldPosition(new THREE.Vector3()).add(V(0, .15, 0)), a = t * 1.3 + i;
    h.rotation.y = a; ds[i](p, V(Math.cos(a) * 3.2, 2.2, Math.sin(a) * 3.2), t, .9, .35, on); }); };

// ---------- dials (Codex's dial faces are plain; we paint 0-100 °F with a red band at 28 and below) ----------
const dialTex = (big: boolean) => canvasTex(512, 512, g => { g.fillStyle = '#fbf7ec'; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill();
  const ang = (F: number) => (-135 + 2.7 * F - 90) * Math.PI / 180;
  g.strokeStyle = '#e0352b'; g.lineWidth = 46; g.beginPath(); g.arc(256, 256, 200, ang(0), ang(28)); g.stroke();
  for (let F = 0; F <= 100; F += 10) { const a = ang(F); g.strokeStyle = '#222'; g.lineWidth = F % 20 ? 6 : 12; g.beginPath(); g.moveTo(256 + Math.cos(a) * 178, 256 + Math.sin(a) * 178); g.lineTo(256 + Math.cos(a) * 222, 256 + Math.sin(a) * 222); g.stroke();
    if (big && F % 20 === 0) text(g, String(F), 256 + Math.cos(a) * 135, 256 + Math.sin(a) * 135, 52, '#222'); }
  text(g, '°F', 256, 370, 60, '#222'); g.strokeStyle = '#222'; g.lineWidth = 14; g.beginPath(); g.arc(256, 256, 246, 0, 7); g.stroke(); }).t;
/** needle angle for a temperature (rest pose of Codex needles = pointing up = 50 °F) */
const needleZ = (F: number) => -(F - 50) * 2.7 * Math.PI / 180;
const barnDial = (barn: THREE.Group) => { barn.updateMatrixWorld(true); const n = N(barn, 'therm_needle')!, p = n.getWorldPosition(new THREE.Vector3());
  const face = new THREE.Mesh(new THREE.CircleGeometry(.6, 48), new THREE.MeshStandardMaterial({map: dialTex(true), roughness: .6})); face.position.copy(p).add(V(0, 0, .008)); face.rotation.y = Math.PI; barn.parent!.add(face);
  return (F: number) => { n.rotation.z = -needleZ(F); }; };

// ---------- cast ----------
const GROWER = refStyle({jacket: '#c8463a', pants: '#3b5b8a', boots: '#5a3b2a', hat: 'straw', cap: '#ecc565', belt: '#b5452f', buttons: '#f1e6cf'});
const NEIGHBOR = refStyle({jacket: '#2f7a55', pants: '#4a4a52', boots: '#2a2a2a', hat: 'cap', cap: '#1f4e9a', buttons: '#e8e0c8'});
const ROBE = refStyle({jacket: '#8fb6de', pants: '#8fb6de', boots: '#c9a0a0', hat: 'hair', hair: '#3a2a1c', buttons: '#6f94bd'});
const blinkAt = (t: number) => (t % 3.1) < .12;
type Hand = {x: number; y: number};
type Actor = {k: Card; hand: Hand; draw: (o: Outfit, opts: Parameters<typeof bodyFront>[2]) => void; cur?: Expr; from?: Expr; at: number};
const actor = (c: Ctx, at: THREE.Vector3, h = 1.75, seed = 1, o: Outfit = GROWER): Actor => { const k = new Card(h, 1.2); k.mesh.position.copy(at); c.scene.add(k.mesh);
  const hand = {x: 300, y: 500}; const a: Actor = {k, hand, at: -9, draw: (oo: Outfit, opts: Parameters<typeof bodyFront>[2]) => { k.draw((p: Pen) => bodyFront(p, oo, {mode: 'stand', seed, ...opts})); }}; a.draw(o, {}); return a; };
/** draw a character; expression changes blend over ~0.2 s (brows glide, a soft blink, the mouth squashes through);
 *  the eyes drift a little so nobody stares like a statue (owner 2026-12-01: "more fluid, less generic") */
const act = (a: Actor, o: Outfit, t: number, expr: Expr, opts: Partial<Parameters<typeof bodyFront>[2]> = {}) => {
  if (a.cur !== expr) { a.from = a.cur ?? expr; a.cur = expr; a.at = t; }
  const look = (opts.look ?? 0) + .18 * Math.sin(t * 1.3 + a.k.mesh.position.x) * Math.sin(t * .7);
  a.draw(o, {expr, blink: blinkAt(t + a.k.mesh.position.x * 3), exprFrom: a.from, exprT: clamp01((t - a.at) / .2), time: t, ...opts, look}); };
/** speech: mouth opening 0..1 while one of the quoted words is spoken */
const talkAt = (sec: number, line: string, w0: number, w1: number) => { const ws = W.filter(w => w.line === line).slice(w0, w1 + 1);
  return ws.some(w => sec >= w.start - .03 && sec <= w.end) ? .35 + .65 * Math.abs(Math.sin(sec * 17)) : 0; };
type Arm = NonNullable<Parameters<typeof bodyFront>[2]['armPose']>;
/** right arm (screen-right) out and up, holding something (hose nozzle, an orange); k = how high. Stores the hand point. */
const reach = (a: Actor, k = .5, out = 1): Arm => (side, S, g) => { if (side < 0) return null; const hand: P = [S[0] + lerp(30, 46, out) * g.u, S[1] + lerp(.4, -.7, k) * g.HH];
  a.hand.x = hand[0]; a.hand.y = hand[1]; return [S, [S[0] + 22 * g.u, S[1] + lerp(.35, -.2, k) * g.HH], hand] as P[]; };
const point: Arm = (side, S, g) => side < 0 ? [S, [S[0] - 40 * g.u, S[1] - .05 * g.HH], [S[0] - 80 * g.u, S[1] - .15 * g.HH]] as P[] : null;
const armsUp = (t: number): Arm => (side, S, g) => [S, [S[0] + side * 30 * g.u, S[1] - .35 * g.HH], [S[0] + side * (44 + 6 * Math.sin(t * 2 + side)) * g.u, S[1] - .95 * g.HH]] as P[];
const mugSip = (a: Actor, k: number): Arm => (side, S, g) => { if (side < 0) return null; const hand: P = [300 + lerp(30, 14, k) * g.u, lerp(g.chin + .62 * g.HH, g.chin + .12 * g.HH, k)];
  a.hand.x = hand[0]; a.hand.y = hand[1]; return [S, [S[0] + 16 * g.u, S[1] + .55 * g.HH], hand] as P[]; };
const both = (a: Actor): Arm => (side, S, g) => { const hand: P = [300 + side * 18 * g.u, g.chin + .7 * g.HH]; if (side > 0) { a.hand.x = 300; a.hand.y = hand[1]; } return [S, [S[0] + side * 10 * g.u, S[1] + .5 * g.HH], hand] as P[]; };
/** world position of a card-canvas point (x 0..600, y 0..1000 down; soles at 975), facing the camera */
const cardPoint = (c: Ctx, a: Actor, px: number, py: number) => { const m = a.k.mesh, cp = c.camera.position, yaw = Math.atan2(cp.x - m.position.x, cp.z - m.position.z);
  const lx = (px / 600 - .5) * m.scale.x, ly = (.975 - py / 1000) * m.scale.y; return new THREE.Vector3(m.position.x + lx * Math.cos(yaw), m.position.y + ly, m.position.z - lx * Math.sin(yaw)); };
const toCam = (c: Ctx, p: THREE.Vector3, d: number) => p.clone().add(c.camera.position.clone().sub(p).normalize().multiplyScalar(d));

// ---------- the table set for the science (shots 19-25): warm cream backdrop, one prop ----------
const table = (c: Ctx) => { const s = c.scene, rig = lightRig(c.renderer, s, c.env); s.background = new THREE.Color('#f3e3c4'); s.fog = null;
  rig.sun.position.set(-3, 6, -4); rig.sun.intensity = 3.2; rig.sun.target.position.set(0, 0, 0);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), std('#e9d2a6', .85)); top.rotation.x = -Math.PI / 2; top.receiveShadow = true; s.add(top);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), std('#f6e8cc', .95)); back.position.set(0, 4, 2.2); back.receiveShadow = true; s.add(back); return rig; };
/** the hand warmer as clear blue liquid in a clear pouch; crystals white */
const POUCH = new THREE.MeshStandardMaterial({color: '#8fd0ff', roughness: .06, emissive: '#ff7a1a', emissiveIntensity: 0});
const pouch = (hw: THREE.Object3D) => hw.traverse(q => { const m = q as THREE.Mesh; if (!m.isMesh) return; const nm = (m.material as THREE.Material).name;
  if (nm !== 'metal') m.material = POUCH; });
/** k 0 = clear blue liquid, 1 = white crystals glowing warm */
const crystallise = (k: number, hot: number) => { POUCH.color.set('#8fd0ff').lerp(new THREE.Color('#fbfaf5'), k); POUCH.roughness = lerp(.06, .7, k); POUCH.emissiveIntensity = .55 * hot; };
const arrowMat = new THREE.MeshBasicMaterial({color: '#ff7a1a', toneMapped: false});
const heatArrow = () => { const g = new THREE.Group(), sh = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .05, 8), arrowMat), hd = new THREE.Mesh(new THREE.ConeGeometry(.016, .03, 10), arrowMat);
  sh.position.y = .025; hd.position.y = -.008; hd.rotation.x = Math.PI; g.add(sh, hd); g.layers.set(NOINK); g.traverse(o => o.layers.set(NOINK)); return g; };

// ---------- the 27 pictures ----------
const Z0 = -9, GROWER_AT = V(-3.4, 0, -1.85 + Z0), NB_AT = V(.75, 0, -1.9 + Z0);
const B: Record<number, (c: Ctx) => Upd> = {
  // 1 L01 "He sprayed his orange trees with water": FRAME 0, dusk; the grower sprays a hose up into a glowing tree, breath steaming
  1: c => { const F = farm(c, 'dusk'), g = actor(c, GROWER_AT, 1.75, 3), w = drops(c, 140, '', .012), jet = stream(c), hs = hose(c); void F; return (f, l) => { const t = l / FPS;
      act(g, GROWER, t, t < .9 ? 'determined' : 'content', {armFront: true, armPose: reach(g, .75, .6), look: .3}); const h = cardPoint(c, g, g.hand.x, g.hand.y);
      const v = V(.3, 3.1, 1.05), tip = hs(GROWER_AT, toCam(c, h, .04), v), end = jet(tip, v, .42, t)!; w(end, v.clone().multiplyScalar(.45), t, .55, .5); const k = smooth(t / 1.7); c.dof = 3;
      cam(c, L3([-4.75, .75, -4.0 + Z0], [-4.45, .85, -3.55 + Z0], k), [-3.15, 1.55, -.4 + Z0], 50); }; },
  // 2 "...the night before a freeze.": close on the fruit, water beading and running off
  2: c => { const F = farm(c, 'dusk'), w = drops(c, 90, '#e6f6ff', .0055), o = frontFruit(F.hero, 1); return (f, l) => { const t = l / FPS;
      w(o.clone().add(V(0, .5, -.1)), V(0, -.3, -.05), t, .6, .6); c.dof = 7; cam(c, macro(F.hero, o, .55 + .1 * (1 - smooth(t / 1.5)), .1).toArray(), [o.x, o.y + .02, o.z], 40); }; },
  // 3 L02 "tonight it's dropping to twenty-five degrees.": the barn's big thermometer, needle sliding down
  3: c => { const F = farm(c, 'dusk'), set = barnDial(F.barn), d = N(F.barn, 'therm_needle')!.getWorldPosition(new THREE.Vector3());
    return (f, l) => { set(lerp(50, 25, smooth((f - A(3) - 6) / (T('L02', 7) - A(3))))); c.dof = 2; cam(c, [d.x + .25, d.y + .1, d.z - 2.2], [d.x, d.y, d.z], 40); }; },
  // 4 "If his oranges sit below twenty-eight for four hours, they freeze solid.": one orange frosting over beside a spinning clock
  4: c => { const F = farm(c, 'dusk'), o = frontFruit(F.hero, 0), clock = part('farm-props', 'clock-dial'); clock.scale.setScalar(.55);
    clock.position.copy(o).add(V(.17, -.09, -.04)); c.scene.add(clock); const hh = N(clock, 'hand_hour')!, hm = N(clock, 'hand_min')!;
    return (f, l) => { const t = l / FPS, k = smooth((f - T('L02', 14)) / (T('L02', 19) - T('L02', 14) + 6)); hm.rotation.z = -t * 14; hh.rotation.z = -t * 14 / 12 * 4;
      frost(F.hero, k); c.dof = 6; cam(c, macro(F.hero, o, .62, .16).toArray(), [o.x + .08, o.y - .02, o.z], 40); }; },
  // 5 "His whole year's crop, gone in one night.": crane up over the grove; a cash box on a crate slams shut
  5: c => { const F = farm(c, 'dusk'), crate = part('farm-props', 'crate'), box = part('farm-props', 'cash-box'); crate.position.set(-3.2, 0, -5.2 + Z0); box.position.set(-3.2, .43, -5.2 + Z0); box.scale.setScalar(2.2); c.scene.add(crate, box);
    const lid = N(box, 'lid')!, slam = T('L02', 26); return (f, l, u) => { lid.rotation.x = f < slam ? -1.2 * (1 - smooth((f - slam + 5) / 5)) : 0; if (f < slam - 5) lid.rotation.x = -1.2;
      const k = smooth(u); c.dof = 0; cam(c, L3([-3.2, 1.3, -7.4 + Z0], [-1.5, 9, -14 + Z0], k), L3([-3.2, .7, -5.2 + Z0], [-4, 0, 4], k), 46); }; },
  // 6 L03 "His neighbor leans on the fence and laughs.": the neighbour at the rail, pointing at the grower spraying behind
  6: c => { const F = farm(c, 'dusk'), n = actor(c, NB_AT, 1.78, 7, NEIGHBOR), g = actor(c, GROWER_AT, 1.75, 3), w = drops(c, 120, '', .012), jet = stream(c), hs = hose(c); void F;
    return (f, l) => { const t = l / FPS; act(n, NEIGHBOR, t, f >= T('L03', 6) ? 'mock' : 'suspicious', {armFront: true, armPose: point, look: -.4});
      act(g, GROWER, t, 'determined', {armFront: true, armPose: reach(g, .75, .6), look: .3}); { const v = V(.3, 3.1, 1.05), tip = hs(GROWER_AT, toCam(c, cardPoint(c, g, g.hand.x, g.hand.y), .04), v), end = jet(tip, v, .42, t)!; w(end, v.clone().multiplyScalar(.45), t, .55, .5); }
      c.dof = 3; cam(c, [2.1, 1.5, -5.0 + Z0], [.3, 1.3, -1.6 + Z0], 42); }; },
  // 7 "You're watering them? You're gonna make orange popsicles.": the neighbour close up, mocking, an imaginary popsicle up
  7: c => { farm(c, 'dusk'); const n = actor(c, NB_AT, 1.78, 7, NEIGHBOR); return (f, l) => { const t = l / FPS, pops = f >= T('L03', 11);
      act(n, NEIGHBOR, t, pops ? 'mock' : 'smug', {armFront: true, armPose: pops ? reach(n, .95, .3) : point, look: -.2, talk: talkAt(f / FPS, 'L03', 8, 15)}); c.dof = 4;
      cam(c, [1.15, 1.6, -3.35 + Z0 + .1 * Math.sin(t)], [.8, 1.45, -1.9 + Z0], 40); }; },
  // 8 L04 "By midnight, his whole grove is glass.": night, dolly along the iced row, sprinklers still raining
  8: c => { const F = farm(c, 'night', 1), sp = sprinklers(c, F); return (f, l, u) => { sp(l / FPS); c.dof = 0;
      cam(c, [-5.25 + .4, 1.7, lerp(-14, -9.5, smooth(u))], [-5.25, 1.3, 6], 44); }; },
  // 9 "Every orange is locked inside a shell of ice.": hero macro through the shell, slow orbit
  9: c => { const F = farm(c, 'night', 1), o = frontFruit(F.hero, 0); return (f, l, u) => { c.dof = 4; cam(c, macro(F.hero, o, 1.35, lerp(-.35, .25, u), -.35).toArray(), [o.x, o.y - .12, o.z], 38); }; },
  // 10 L05 "Next door, the neighbor's oranges hang there dry in the freezing air.": the same framing on his tree, frost creeping
  10: c => { const F = farm(c, 'night', 1), o = frontFruit(F.nhero, 0); return (f, l, u) => { frost(F.nhero, .15 + .55 * smooth(u)); c.dof = 6;
      cam(c, macro(F.nhero, o, .62, .2, .08).toArray(), [o.x, o.y, o.z], 38); }; },
  // 11 "At three in the morning, he panics, and grabs a garden hose too.": bathrobe, slippers, a feeble trickle
  11: c => { const F = farm(c, 'night', 1), n = actor(c, V(1.6, 0, -2.4 + Z0), 1.78, 7, ROBE), w = drops(c, 40, '', .008), jet = stream(c, .006), hs = hose(c); void F;
    return (f, l) => { const t = l / FPS, on = f >= T('L05', 22) ? 1 : 0; act(n, ROBE, t, f >= T('L05', 18) ? 'shiver' : 'worried', {armFront: true, armPose: reach(n, .3, .8), look: .4});
      const v = V(.45, .1, .6), tip = hs(n.k.mesh.position, toCam(c, cardPoint(c, n, n.hand.x, n.hand.y), .04), v), end = jet(tip, v, .32, t, on); if (end) w(end, v.clone().multiplyScalar(.3), t, .4, .4, on * .7); c.dof = 3;
      cam(c, [3.4 + .03 * kick(l % 9, 1), 1.4, -5.3 + Z0], [1.9, 1.15, -1.8 + Z0], 42); }; },
  // 12 L06 "But when the sun comes up,": dawn over both groves, our ice blazing
  12: c => { const F = farm(c, 'dawn', 1), sp = sprinklers(c, F); return (f, l, u) => { sp(l / FPS); c.dof = 0; cam(c, [lerp(-1, 0, u), 4.2, -17], [-2, 1.2, 4], 46); }; },
  // 13 "he shuts it off to let his trees warm up.": he twists the tap shut, then stretches in the sun, smug
  13: c => { const F = farm(c, 'dawn', 1), n = actor(c, V(1.6, 0, -2.4 + Z0), 1.78, 7, ROBE), h = N(F.tap, 'tap_handle')!, off = T('L06', 8);
    return (f, l) => { const t = l / FPS; h.rotation.y = -Math.PI * 1.5 * smooth((f - off + 8) / 10); const str = f > off + 10;
      act(n, ROBE, t, str ? 'content' : 'smug', {armFront: true, armPose: str ? armsUp(t) : reach(n, .1, .4)}); c.dof = 3; cam(c, [2.2, 1.3, -4.6 + Z0], [1.3, 1.05, -2.6 + Z0], 42); }; },
  // 14 L07 "Big mistake. The wind dries his wet oranges, and drying steals heat.": wind streaks, vapour, a branch thermometer
  14: c => { const F = farm(c, 'dawn', 1), o = frontFruit(F.nhero, 0), th = part('farm-props', 'branch-thermometer'); th.scale.setScalar(1.0); th.position.copy(o).add(V(-.2, -.06, -.1)); c.scene.add(th);
    const nd = N(th, 'needle')!, face = new THREE.Mesh(new THREE.CircleGeometry(.096, 40), new THREE.MeshBasicMaterial({map: dialTex(false)})); th.updateMatrixWorld(true); face.position.copy(nd.getWorldPosition(new THREE.Vector3())).add(V(0, 0, .004)); face.scale.setScalar(.62); face.rotation.y = Math.PI; c.scene.add(face);
    const streaks = Array.from({length: 14}, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.5 + rnd(i, 1) * .5, .012), new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: .7, depthWrite: false})); m.layers.set(NOINK); c.scene.add(m); return m; });
    return (f, l, u) => { const t = l / FPS; streaks.forEach((m, i) => { const k = (t * 1.8 + rnd(i, 2)) % 1; m.position.set(o.x - .8 + k * 1.6, o.y - .3 + rnd(i, 3) * .6, o.z - .25 - rnd(i, 4) * .2); (m.material as THREE.MeshBasicMaterial).opacity = .7 * Math.sin(Math.PI * k); });
      nd.rotation.z = -needleZ(lerp(31, 27, smooth(u))); frost(F.nhero, lerp(.4, .7, u)); c.dof = 6; cam(c, macro(F.nhero, o, .78, -.1).toArray(), [o.x - .1, o.y - .04, o.z], 40); }; },
  // 15 "Now they're colder than if he'd never sprayed at all.": the needle dives below the red line, the fruit turn white
  15: c => { const F = farm(c, 'dawn', 1), o = frontFruit(F.nhero, 0), th = part('farm-props', 'branch-thermometer'); th.scale.setScalar(1.0); th.position.copy(o).add(V(-.2, -.06, -.1)); c.scene.add(th);
    const nd = N(th, 'needle')!, face = new THREE.Mesh(new THREE.CircleGeometry(.096, 40), new THREE.MeshBasicMaterial({map: dialTex(false)})); th.updateMatrixWorld(true); face.position.copy(nd.getWorldPosition(new THREE.Vector3())).add(V(0, 0, .004)); face.scale.setScalar(.62); face.rotation.y = Math.PI; c.scene.add(face);
    return (f, l, u) => { nd.rotation.z = -needleZ(lerp(27, 21, smooth(u * 1.4))); frost(F.nhero, lerp(.7, 1, smooth(u))); c.dof = 5;
      cam(c, macro(F.nhero, o, .55, -.17, -.02).toArray(), [o.x - .17, o.y - .06, o.z], 40); }; },
  // 16 L08 "Meanwhile, he keeps spraying until the ice melts on its own.": coffee on the porch, sprinklers on, the ice going
  16: c => { const F = farm(c, 'day', 1), sp = sprinklers(c, F), g = actor(c, V(-11, .6, 17.6), 1.75, 3), mug = part('farm-props', 'mug'); mug.scale.setScalar(1.3); c.scene.add(mug);
    return (f, l, u) => { const t = l / FPS; sp(t); F.shells.forEach(s => s.set(lerp(1, .35, u))); const sip = smooth(clamp01((t - .8) / .5)) * (1 - smooth(clamp01((t - 2) / .5))) * .85;
      act(g, GROWER, t, sip > .3 ? 'sip' : 'content', {armFront: true, armPose: mugSip(g, sip)}); mug.position.copy(toCam(c, cardPoint(c, g, g.hand.x, g.hand.y), .06)).add(V(0, -.06, 0)); c.dof = 2;
      cam(c, [-9.2, 1.9, 12.8], [-10.8, 1.6, 17.6], 40); }; },
  // 17 "By noon, he's peeling a perfect orange.": close-up, juice spraying, big satisfied face
  17: c => { farm(c, 'day'); const g = actor(c, V(-3.4, 0, -2.2 + Z0), 1.75, 3), pe = part('farm-props', 'orange-peeled'), juice = drops(c, 30, '#ffb347', .008); pe.scale.setScalar(1.6); c.scene.add(pe);
    return (f, l) => { const t = l / FPS; act(g, GROWER, t, f >= T('L08', 16) ? 'delighted' : 'content', {armFront: true, armPose: reach(g, .55, .25)});
      const h = toCam(c, cardPoint(c, g, g.hand.x, g.hand.y), .08); pe.position.copy(h).add(V(0, -.06, 0)); pe.rotation.y = t * .6; juice(h.clone().add(V(0, .05, 0)), V(.3, .8, -.4), t, .35, .8, f >= T('L08', 14) ? 1 : 0);
      c.dof = 4; cam(c, [-3.05, 1.42, -4.1 + Z0], [-3.3, 1.25, -2.2 + Z0], 42); }; },
  // 18 "The neighbor's orange splits open, full of ice.": it cracks open in his hands, ice inside; he stares
  18: c => { farm(c, 'day'); const n = actor(c, V(.9, 0, -2.2 + Z0), 1.78, 7, NEIGHBOR), sp = part('farm-props', 'orange-split-iced'); sp.scale.setScalar(1.8); c.scene.add(sp);
    const hl = N(sp, 'half_l')!, hr = N(sp, 'half_r')!, split = T('L08', 21), hl0 = hl.position.x, hr0 = hr.position.x;
    return (f, l) => { const t = l / FPS, k = smooth((f - split) / 6); act(n, NEIGHBOR, t, f >= split + 4 ? 'shock' : 'suspicious', {armFront: true, armPose: reach(n, .55, .25)});
      const h = toCam(c, cardPoint(c, n, n.hand.x, n.hand.y), .08); sp.position.copy(h).add(V(0, -.05, 0)); hl.position.x = hl0 - .025 * k; hr.position.x = hr0 + .025 * k; hl.rotation.z = .5 * k; hr.rotation.z = -.5 * k;
      c.dof = 4; cam(c, [1.2, 1.42, -4.05 + Z0], [.95, 1.25, -2.2 + Z0], 42); }; },
  // 19 L09 "So how does ice keep an orange warm?": one orange alone on the table
  19: c => { table(c); const o = part('farm-props', 'orange-whole'); o.scale.setScalar(2.4); c.scene.add(o); return (f, l, u) => { o.rotation.y = u * .6; c.dof = 3; cam(c, [0, .36, -.95 + .1 * u], [0, .11, 0], 34); }; },
  // 20 "Click one of those reusable hand warmers.": the pouch; the disc clicks
  20: c => { table(c); const hw = part('farm-props', 'hand-warmer'); hw.scale.setScalar(3); hw.rotation.x = -.9; hw.position.y = .14; c.scene.add(hw); N(hw, 'crystal')!.visible = false; pouch(hw); crystallise(0, 0);
    return (f, l) => { const ck = T('L09', 8), k = f >= ck ? kick(f - ck, .02) : 0; hw.position.x = k; c.dof = 3; cam(c, [0, .55, -1.05], [0, .12, 0], 36); }; },
  // 21 "The liquid turns solid, and it gets hot.": white crystals spread through it and it glows warm
  21: c => { table(c); const hw = part('farm-props', 'hand-warmer'); hw.scale.setScalar(3); hw.rotation.x = -.9; hw.position.y = .14; c.scene.add(hw); pouch(hw);
    const cr = N(hw, 'crystal')!, glow = new THREE.PointLight('#ff8a2a', 0, 1.5, 1.6); glow.position.set(0, .25, -.2); c.scene.add(glow);
        return (f, l, u) => { const k = smooth(u * 1.6); cr.visible = false; glow.intensity = 6 * smooth((f - T('L09', 21)) / 8); crystallise(k, smooth((f - T('L09', 19)) / 10)); c.dof = 3; cam(c, [0, .55, -1.05], [0, .12, 0], 36); }; },
  // 22 L10 "Freezing water does the same thing.": the big cutaway orange; drops land on it and turn to ice
  22: c => { table(c); const o = part('farm-props', 'orange-cutaway'); o.scale.setScalar(2.2); c.scene.add(o); const w = drops(c, 40, '#cdeeff', .012);
    return (f, l, u) => { w(V(0, 1.0, -.05), V(0, -1.2, 0), l / FPS, .5, .3); c.dof = 2; cam(c, [0, .5, -2.1 + .15 * u], [0, .3, 0], 36); }; },
  // 23 "As long as fresh water keeps freezing on the orange,": an ice skin grows over the peel
  23: c => { table(c); const o = part('farm-props', 'orange-cutaway'); o.scale.setScalar(2.2); c.scene.add(o); o.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(o), r = (bb.max.x - bb.min.x) / 2, ice = new THREE.Mesh(new THREE.SphereGeometry(r * 1.05, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({color: '#e6f8ff', transparent: true, opacity: .35, roughness: .05, side: THREE.DoubleSide, depthWrite: false}));
    ice.position.set(0, bb.min.y + r, 0); c.scene.add(ice); const w = drops(c, 40, '#cdeeff', .012);
    return (f, l, u) => { w(V(0, 1.0, -.05), V(0, -1.2, 0), l / FPS, .5, .3); ice.scale.setScalar(.9 + .1 * smooth(u)); (ice.material as THREE.MeshStandardMaterial).opacity = .1 + .3 * smooth(u); c.dof = 2; cam(c, [0, .5, -1.95], [0, .3, 0], 36); }; },
  // 24 "it keeps giving off heat, and the orange stays right around thirty-two degrees.": heat arrows point INTO the fruit
  24: c => { table(c); const o = part('farm-props', 'orange-cutaway'); o.scale.setScalar(2.2); c.scene.add(o); o.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(o), r = (bb.max.x - bb.min.x) / 2, cy = bb.min.y + r, ice = new THREE.Mesh(new THREE.SphereGeometry(r * 1.05, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({color: '#e6f8ff', transparent: true, opacity: .4, roughness: .05, side: THREE.DoubleSide, depthWrite: false}));
    ice.position.set(0, cy, 0); c.scene.add(ice); const arrows = Array.from({length: 7}, (_, i) => { const a = heatArrow(), th = -Math.PI / 2 + (i + .5) / 7 * Math.PI, p = V(Math.sin(th) * r * 1.12, cy + Math.cos(th) * r * 1.12, -.03);
      a.position.copy(p); a.lookAt(V(0, cy, -.03)); a.rotateX(-Math.PI / 2); a.scale.setScalar(2.2); c.scene.add(a); return {a, p, th}; });
    return (f, l) => { const t = l / FPS; arrows.forEach(({a, p, th}, i) => { const k = (t * 1.2 + i * .14) % 1; a.position.copy(p).add(V(-Math.sin(th), -Math.cos(th), 0).multiplyScalar(r * .25 * k)); a.visible = f >= T('L10', 17); });
      c.dof = 2; cam(c, [0, .5, -1.95], [0, .3, 0], 36); }; },
  // 25 "Four degrees too warm to freeze.": the cutaway, held; the gauge does the talking (overlay)
  25: c => { table(c); const o = part('farm-props', 'orange-cutaway'); o.scale.setScalar(2.2); c.scene.add(o); return (f, l, u) => { c.dof = 3; cam(c, [0, .45, -2.3 + .2 * u], [0, .3, 0], 36); }; },
  // 26 L11 "Farmers really do this.": crane down over the grove at dawn, ice and sprinklers glittering
  26: c => { const F = farm(c, 'dawn', 1), sp = sprinklers(c, F); return (f, l, u) => { sp(l / FPS); c.dof = 0; cam(c, L3([-8, 12, -20], [-7, 3.5, -13], smooth(u)), [-6, 1, 2], 46); }; },
  // 27 "The neighbor just started too late, and stopped too soon.": at the fence the grower hands him a peeled orange; he holds his frozen one
  27: c => { farm(c, 'day'); const g = actor(c, V(-.62, 0, -2.4 + Z0), 1.75, 3), n = actor(c, V(.62, 0, -2.4 + Z0), 1.78, 7, NEIGHBOR), pe = part('farm-props', 'orange-peeled'), fr = part('farm-props', 'orange-whole');
    pe.scale.setScalar(1.6); fr.scale.setScalar(1.6); c.scene.add(pe, fr); fr.traverse(q => { const m = q as THREE.Mesh; if (m.isMesh) m.material = std('#e6f0ff', .9); });
    return (f, l) => { const t = l / FPS, give = smooth((f - T('L11', 6)) / 12); act(g, GROWER, t, f >= T('L11', 8) ? 'smug' : 'content', {armFront: true, armPose: reach(g, .2, give)});
      act(n, NEIGHBOR, t, f >= T('L11', 11) ? 'sheepish' : 'worried', {armFront: true, armPose: both(n)});
      pe.position.copy(toCam(c, cardPoint(c, g, g.hand.x, g.hand.y), .06)).add(V(0, -.05, 0)); fr.position.copy(toCam(c, cardPoint(c, n, n.hand.x, n.hand.y), .06)).add(V(0, -.05, 0));
      c.dof = 3; cam(c, [-.2, 1.5, -6.6 + Z0], [0, 1.1, -2.4 + Z0], 42); }; },
};
const placeholder = (c: Ctx): Upd => { farm(c, 'dusk'); return () => cam(c, [-3, 1.6, -6], [-3, 1.3, 0], 44); };

// ---------- overlays ----------
const captionAt = (t: number) => { // groups of <= 3 words within a line, shown while spoken; active = the word being said
  const idx = W.findIndex(w => t >= w.start - .05 && t < w.end + .25); if (idx < 0) return {words: [] as string[], active: -1};
  const first = W.findIndex(w => w.line === W[idx].line), g = first + Math.floor((idx - first) / 3) * 3;
  const grp = W.slice(g, g + 3).filter(w => w.line === W[idx].line);
  const active = grp.findIndex(w => t >= w.start - .03 && t < w.end + .08);
  return {words: grp.map(w => w.word.replace(/\.\.\.|[.,!?:"]/g, '').replace('twenty-five', '25').replace('twenty-eight', '28').replace('thirty-two', '32')), active};
};
const Tag: React.FC<{s: string; col: string; x: string; y: string; sc: number; k: number; size?: number}> = ({s, col, x, y, sc, k, size = 76}) => <div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${sc * k})`,
  fontFamily: FONT, fontSize: size, color: col, WebkitTextStroke: '10px #111', paintOrder: 'stroke fill', whiteSpace: 'pre', textAlign: 'center', lineHeight: 1.05}}>{s}</div>;
const Gauge: React.FC<{sc: number; k: number}> = ({sc, k}) => { const ang = (F: number) => (-120 + 240 * (F - 20) / 20 - 90) * Math.PI / 180, R = 150, pt = (F: number, r: number) => [200 + Math.cos(ang(F)) * r, 220 + Math.sin(ang(F)) * r];
  const arc = (a: number, b: number, r: number) => { const [x0, y0] = pt(a, r), [x1, y1] = pt(b, r); return `M${x0},${y0} A${r},${r} 0 ${b - a > 10 ? 1 : 0} 1 ${x1},${y1}`; };
  const needle = 32, [nx, ny] = pt(needle, 128);
  return <AbsoluteFill style={{alignItems: 'center', paddingTop: '14%'}}><div style={{transform: `scale(${sc * k * 1.6})`, transformOrigin: '50% 0'}}><svg width={400} height={330} viewBox="0 0 400 330">
    <path d={arc(20, 40, R)} stroke="#2b2b2b" strokeWidth={46} fill="none" /><path d={arc(20, 28, R)} stroke="#e0352b" strokeWidth={36} fill="none" /><path d={arc(30, 34, R)} stroke="#2fae5a" strokeWidth={36} fill="none" />
    {[20, 24, 28, 32, 36, 40].map(F => { const [x, y] = pt(F, 104); return <text key={F} x={x} y={y + 10} fill="#fff" stroke="#111" strokeWidth={4} paintOrder="stroke" fontFamily={FONT} fontSize={30} textAnchor="middle">{F}</text>; })}
    <line x1={200} y1={220} x2={nx} y2={ny} stroke="#ffd23a" strokeWidth={12} strokeLinecap="round" /><circle cx={200} cy={220} r={16} fill="#ffd23a" stroke="#111" strokeWidth={5} />
    <text x={200} y={310} fill="#2fae5a" stroke="#111" strokeWidth={6} paintOrder="stroke" fontFamily={FONT} fontSize={64} textAnchor="middle">+4°F SAFE</text></svg></div></AbsoluteFill>; };

export const OrangeShort: React.FC = () => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const [st, setSt] = useState<{env: THREE.DataTexture} | null>(null);
  const [handle] = useState(() => delayRender('assets'));
  useLayoutEffect(() => { const ld = new GLTFLoader();
    Promise.all([Promise.all(IDS.map(id => ld.loadAsync(staticFile(`of/${id}.glb`)).then(g => [`of/${id}`, g.scene] as const))), new RGBELoader().loadAsync(staticFile('lib/meadow_2.hdr')),
      document.fonts.load('120px LilitaOneLocal').catch(() => null)])
      .then(([a, env]) => { LIB = Object.fromEntries(a); setSt({env}); continueRender(handle); }).catch(e => { console.error(e); continueRender(handle); }); }, [handle]);
  const S = useRef<{renderer?: THREE.WebGLRenderer; pic?: number; scene?: THREE.Scene; camera?: THREE.PerspectiveCamera; composer?: EffectComposer; lens?: LensBlur; upd?: Upd; ctx?: Ctx}>({});
  useLayoutEffect(() => () => { S.current.composer?.dispose(); S.current.renderer?.dispose(); }, []);
  useLayoutEffect(() => {
    if (!st) return; const R = S.current;
    if (!R.renderer) { R.renderer = new THREE.WebGLRenderer({canvas: canvas.current!, antialias: false, preserveDrawingBuffer: true}); R.renderer.setSize(width, height, false); }
    const shot = shotAt(frame);
    if (R.pic !== shot.pic) {
      R.composer?.dispose();
      const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, width / height, .02, 2500); camera.layers.enable(NOINK);
      const ctx: Ctx = {scene, camera, env: st.env, renderer: R.renderer, look: [0, 0, 0], dof: 0};
      R.upd = (B[shot.pic] ?? placeholder)(ctx);
      const {composer, lens} = makePost(R.renderer, scene, camera, width, height);
      Object.assign(R, {pic: shot.pic, scene, camera, composer, lens, ctx});
    }
    const local = frame - shot.a;
    R.upd!(frame, local, local / Math.max(1, shot.b - shot.a - 1)); R.camera!.updateMatrixWorld();
    R.upd!(frame, local, local / Math.max(1, shot.b - shot.a - 1)); R.camera!.updateProjectionMatrix();
    R.lens!.focus = R.camera!.position.distanceTo(new THREE.Vector3(...R.ctx!.look)); R.lens!.cInf = R.ctx!.dof;
    R.camera!.updateMatrixWorld(); R.scene!.updateMatrixWorld(true); faceCards(R.scene!, R.camera!);
    R.composer!.render();
  }, [frame, width, height, st]);
  const cap = captionAt(frame / FPS), capText = cap.words.join(' '), sc = width / 1080, pic = shotAt(frame).pic;
  return <AbsoluteFill style={{background: '#000'}}>
    <canvas ref={canvas} style={{width: '100%', height: '100%', display: 'block'}} />
    {pic === 3 && frame >= T('L02', 6) && <Tag s="25°F TONIGHT" col="#8fd3ff" x="50%" y="15%" sc={sc} k={pop(frame, T('L02', 6))} />}
    {pic === 4 && <Tag s={frame >= T('L02', 18) ? 'FROZEN SOLID' : '28°F × 4 HRS'} col={frame >= T('L02', 18) ? '#cfeeff' : '#ffd23a'} x="50%" y="15%" sc={sc} k={pop(frame, frame >= T('L02', 18) ? T('L02', 18) : A(4) + 4)} />}
    {pic === 5 && <Tag s="1 YEAR OF CROP" col="#ffb347" x="50%" y="15%" sc={sc} k={pop(frame, T('L02', 21))} />}
    {pic === 8 && <Tag s="12:00 AM" col="#cfeeff" x="50%" y="15%" sc={sc} k={pop(frame, A(8) + 4)} />}
    {pic === 11 && <Tag s="3:00 AM" col="#cfeeff" x="50%" y="15%" sc={sc} k={pop(frame, T('L05', 12))} />}
    {pic === 14 && frame >= T('L07', 9) && <Tag s="DRYING = COOLING" col="#cfeeff" x="50%" y="15%" sc={sc} k={pop(frame, T('L07', 9))} />}
    {pic === 15 && <Tag s="COLDER" col="#8fd3ff" x="50%" y="15%" sc={sc} k={pop(frame, T('L07', 14))} size={96} />}
    {pic === 17 && <Tag s="12:00 PM" col="#ffd23a" x="50%" y="15%" sc={sc} k={pop(frame, T('L08', 12))} />}
    {pic === 19 && <Tag s="?" col="#ffd23a" x="50%" y="22%" sc={sc} k={pop(frame, A(19) + 3)} size={220} />}
    {pic === 21 && frame >= T('L09', 21) && <Tag s="HOT!" col="#ff7a1a" x="50%" y="18%" sc={sc} k={pop(frame, T('L09', 21))} size={110} />}
    {pic === 24 && frame >= T('L10', 22) && <><Tag s={'OUTSIDE\n25°F'} col="#8fd3ff" x="24%" y="17%" sc={sc} k={pop(frame, T('L10', 22))} size={62} /><Tag s={'ORANGE\n32°F'} col="#ffb347" x="76%" y="17%" sc={sc} k={pop(frame, T('L10', 27))} size={62} /></>}
    {pic === 25 && <Gauge sc={sc} k={pop(frame, A(25) + 2)} />}
    <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: CAPTION_MID}}><div style={{transform: `scale(${sc * 1.12})`, transformOrigin: '50% 100%', display: 'flex', justifyContent: 'center', width: '100%'}}><div style={captionCss(capText)}>
      {cap.words.map((w, i) => <span key={i} style={i === cap.active ? {...captionWord, ...captionActive} : captionWord}>{w}</span>)}</div></div></AbsoluteFill>
  </AbsoluteFill>;
};
export {INK};
