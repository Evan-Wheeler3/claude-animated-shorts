// Can you survive a falling elevator by jumping? (script v1, owner-approved 2026-12-01). 18 pictures on voice B, ~47 s.
// OPENING EXPERIMENT: the first ~1.5 s has no voice, no hook text and no caption: one moving picture (a man sips his coffee,
// the cable snaps, the car drops, his coffee floats up out of the cup) under piano only. Everything else = penny-drop.
// Loop: the last shot ends on the man calmly holding his coffee in the car = frame 0.
// Models: Codex delivery in ../assets (served at ej/...). Until it lands, every model falls back to a stand-in built here
// with the SAME node names as the brief (wall_front, safety_l, governor_wheel, ...), so the shots work either way.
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
import {CAPTION_BOTTOM, captionActive, captionCss, captionWord, lightRig, loadCaptionFont, makePost, refStyle} from './kit/world';
import {type P} from './kit/acting';
import {loadFx, type Fx} from './kit/fx';
import {FPS, SHOTS, TOTAL, clamp01, kick, lerp, shotAt, smooth, tw} from './story';
import words from '../../voice/words.json';

export const ELEVATOR_FRAMES = TOTAL;
loadCaptionFont(staticFile('lib/fonts/LilitaOne.woff2'));
type Word = {word: string; line: string; start: number; end: number};
const W = words as Word[];
const T = (line: string, i = 0) => Math.round(tw(line, i) * FPS);
const A = (pic: number) => SHOTS.find(s => s.pic === pic)!.a;
const FONT = 'LilitaOneLocal, Arial Black, sans-serif';
const SNAP = Math.round(.45 * FPS);   // the cable snaps (piano cluster at 0.45 s in audio/music.py)

const EJ = ['elevator-car', 'elevator-shaft', 'shaft-pit', 'machine-room', 'coffee-cup', 'otis-platform-1854'];
type Lib = Record<string, THREE.Group>;
type Ctx = {L: Lib; fx: Fx; scene: THREE.Scene; camera: THREE.PerspectiveCamera; env: THREE.DataTexture; renderer: THREE.WebGLRenderer; look: number[]; dof: number};
type Upd = (f: number, l: number, u: number) => void;
const cam = (c: Ctx, p: number[], t: number[], fov = 40) => { c.look = t; c.camera.fov = fov; c.camera.updateProjectionMatrix(); c.camera.position.set(p[0], p[1], p[2]); c.camera.lookAt(t[0], t[1], t[2]); };
const pop = (f: number, f0: number) => f < f0 ? 0 : 1 + .35 * Math.exp(-6 * (f - f0) / FPS) * Math.cos(18 * (f - f0) / FPS) - Math.exp(-14 * (f - f0) / FPS);
const std = (c: string, rough = .75, metal = 0) => new THREE.MeshStandardMaterial({color: c, roughness: rough, metalness: metal});
const shadows = <O extends THREE.Object3D>(o: O) => { o.traverse(x => { const m = x as THREE.Mesh; if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return o; };
const box = (w: number, h: number, d: number, m: THREE.Material, p: number[] = [0, 0, 0], name = '') => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(p[0], p[1], p[2]); b.name = name; return shadows(b); };
const cyl = (r0: number, r1: number, h: number, m: THREE.Material, p: number[] = [0, 0, 0], seg = 24) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); c.position.set(p[0], p[1], p[2]); return shadows(c); };
const grp = (name: string, ...kids: THREE.Object3D[]) => { const g = new THREE.Group(); g.name = name; kids.forEach(k => g.add(k)); return g; };
const rnd = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const N = (o: THREE.Object3D, name: string) => o.getObjectByName(name);
const show = (o: THREE.Object3D, names: string[], on: boolean) => names.forEach(n => { const x = N(o, n); if (x) x.visible = on; });

const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d')!; draw(g); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return {t, g, cv}; };
const text = (g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, col: string, stroke = 0) => {
  g.font = `${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (stroke) { g.lineWidth = stroke; g.strokeStyle = '#1a1a1a'; g.lineJoin = 'round'; g.strokeText(s, x, y); } g.fillStyle = col; g.fillText(s, x, y); };
/** a flat printed panel (floor numbers, the car's display) with redraw() */
const panel = (wM: number, hM: number, px: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) => {
  const w = Math.round(px), h = Math.round(px * hM / wM), ct = canvasTex(w, h, g => draw(g, w, h));
  const m = new THREE.Mesh(new THREE.PlaneGeometry(wM, hM), new THREE.MeshBasicMaterial({map: ct.t, toneMapped: false}));
  return Object.assign(m, {redraw: (fn: (g: CanvasRenderingContext2D, w: number, h: number) => void) => { fn(ct.g, w, h); ct.t.needsUpdate = true; }});
};

// ---------- models: Codex (ej/...) or the stand-in with the same node names ----------
let LIB: Lib = {};
const STEEL = std('#b9bec4', .38, .75), DARK = std('#3b3f46', .6, .4), YEL = std('#f2c230', .5, .1), CONC = std('#9a958c', .95), WOOD = std('#8a5a32', .8), IRON = std('#2e2c2a', .55, .6);
const standIn: Record<string, () => THREE.Group> = {
  /** car 1.9 x 3.2 x 1.9 with sling; cabin 1.6 W x 2.4 H x 1.5 D, cabin floor at y = .35, doors on -Z */
  'elevator-car': () => { const y0 = .35, H = 2.4, w = 1.6, d = 1.5, wall = std('#c7ccd2', .35, .7), trim = std('#6d4a2a', .6);
    const front = grp('wall_front', box(.3, H, .05, wall, [-.65, y0 + H / 2, -d / 2]), box(.3, H, .05, wall, [.65, y0 + H / 2, -d / 2]), box(1.0, .3, .05, wall, [0, y0 + H - .15, -d / 2]),
      box(.5, H - .3, .04, STEEL, [-.25, y0 + (H - .3) / 2, -d / 2 - .01], 'door_l'), box(.5, H - .3, .04, STEEL, [.25, y0 + (H - .3) / 2, -d / 2 - .01], 'door_r'));
    const back = grp('wall_back', box(w, H, .05, wall, [0, y0 + H / 2, d / 2]), box(w - .2, .05, .06, std('#d9b26a', .3, .8), [0, y0 + .9, d / 2 - .07]));
    const left = grp('wall_left', box(.05, H, d, wall, [-w / 2, y0 + H / 2, 0]));
    const right = grp('wall_right', box(.05, H, d, wall, [w / 2, y0 + H / 2, 0]), box(.02, .5, .22, DARK, [w / 2 - .03, y0 + 1.2, -d / 2 + .3]));
    for (let i = 0; i < 6; i++) right.add(cyl(.028, .028, .02, std('#f4f4f4', .3), [w / 2 - .045, y0 + 1.04 + (i % 3) * .14, -d / 2 + .25 + Math.floor(i / 3) * .1], 16).rotateZ(Math.PI / 2));
    const ceil = grp('ceiling', box(w, .06, d, wall, [0, y0 + H, 0]), box(1.1, .02, .9, new THREE.MeshBasicMaterial({color: '#fff8e8'}), [0, y0 + H - .04, 0], 'light'));
    const disp = panel(.36, .16, 256, g => { g.fillStyle = '#111'; g.fillRect(0, 0, 999, 999); }); disp.name = 'display'; disp.position.set(0, y0 + H + .12, -d / 2 - .03); disp.rotation.y = Math.PI;
    const sling = grp('sling', box(.12, 3.2, .16, DARK, [-.89, 1.6, 0]), box(.12, 3.2, .16, DARK, [.89, 1.6, 0]), box(1.9, .18, .2, DARK, [0, 3.11, 0]), box(1.9, .25, .3, DARK, [0, .12, 0]),
      box(.3, .06, .3, STEEL, [0, 3.23, 0], 'hitch'));
    const safL = box(.2, .3, .3, YEL, [-.86, .2, 0], 'safety_l'), safR = box(.2, .3, .3, YEL, [.86, .2, 0], 'safety_r');
    return grp('car', box(w, .1, d, trim, [0, y0 - .05, 0], 'floor'), front, back, left, right, ceil, disp, sling, safL, safR); },
  /** one 3 m storey, open on -Z; rails at x = +-1.0 */
  'elevator-shaft': () => { const g = grp('shaft', box(2.6, 3, .2, CONC, [0, 1.5, 1.2]), box(.2, 3, 2.6, CONC, [-1.2, 1.5, 0]), box(.2, 3, 2.6, CONC, [1.2, 1.5, 0]));
    for (const s of [-1, 1]) g.add(box(.05, 3, .14, STEEL, [s * 1.02, 1.5, 0], s < 0 ? 'rail_l' : 'rail_r'), box(.12, 3, .03, STEEL, [s * 1.08, 1.5, 0]));
    g.add(box(1.0, 2.1, .04, std('#8f969e', .4, .6), [0, 1.05, 1.08], 'landing_door'));
    const num = panel(.5, .5, 128, (c, w) => { c.fillStyle = '#e8d24a'; c.fillRect(0, 0, w, w); }); num.name = 'floor_number'; num.position.set(.8, 1.9, 1.09); num.rotation.y = Math.PI; g.add(num); return g; },
  'shaft-pit': () => grp('pit', box(2.6, .1, 2.6, CONC, [0, -.05, 0]), cyl(.15, .15, .6, YEL, [-.5, .3, 0]), cyl(.15, .15, .6, YEL, [.5, .3, 0])),
  /** machine room floor at y = 0; sheave axle along X at y = 1.2; governor wheel at x = 1.3 */
  'machine-room': () => { const sheave = grp('sheave', cyl(.45, .45, .4, STEEL, [0, 0, 0], 32)); sheave.children[0].rotation.z = Math.PI / 2; sheave.position.set(0, 1.2, 0);
    for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(.45, .018, 8, 32), DARK); r.rotation.y = Math.PI / 2; r.position.x = -.15 + i * .06; sheave.add(r); }
    const gov = grp('governor_wheel', cyl(.3, .3, .06, std('#d8322a', .45, .2), [0, 0, 0], 32), box(.5, .08, .08, DARK, [0, 0, 0]), box(.08, .5, .08, DARK, [0, 0, 0]));
    gov.children.forEach(k => k.rotateZ(Math.PI / 2)); gov.position.set(1.3, 1.0, .6);
    return grp('machine', box(4, .2, 3.5, CONC, [0, -.1, 0]), box(1.2, .8, .8, std('#3e6d8a', .6, .3), [-.9, .6, 0]), sheave, gov, box(.1, 1, .1, DARK, [1.3, .5, .6]), cyl(.25, .25, .3, YEL, [-.35, 1.2, 0])); },
  'coffee-cup': () => { const cup = cyl(.045, .033, .15, std('#f4f1ea', .6), [0, .075, 0]); cup.name = 'cup';
    return grp('cupg', cup, cyl(.047, .044, .05, std('#9a6a3a', .8), [0, .085, 0]), grp('lid', cyl(.047, .047, .015, std('#2a2a2a', .5), [0, .157, 0])), grp('coffee', cyl(.042, .042, .004, std('#4a2a14', .3), [0, .14, 0]))); },
  'otis-platform-1854': () => { const g = grp('otis');
    for (const s of [-1, 1]) { g.add(box(.3, 12, .3, WOOD, [s * 1.45, 6, 0])); for (let i = 0; i < 30; i++) g.add(box(.08, .1, .2, IRON, [s * 1.27, .6 + i * .36, 0])); }
    g.add(box(3.4, .35, .4, WOOD, [0, 12.1, 0]));
    const plat = grp('platform', box(2.4, .12, 2.0, WOOD, [0, .06, 0]), box(.1, 1.0, 2.0, WOOD, [-1.15, .5, 0]), box(2.4, .1, .1, WOOD, [0, 1.0, .95]),
      box(.6, .5, .6, std('#b07a40', .8), [.5, .37, .3]), cyl(.25, .25, .55, std('#7a4a26', .8), [-.4, .4, -.4]));
    const spring = new THREE.Mesh(new THREE.TorusGeometry(1.2, .05, 8, 24, Math.PI * .5), IRON); spring.rotation.z = Math.PI / 4; spring.position.set(0, 1.3, 0); plat.add(shadows(spring));
    const dl = box(.25, .08, .12, IRON, [-1.1, 1.75, 0], 'dog_l'), dr = box(.25, .08, .12, IRON, [1.1, 1.75, 0], 'dog_r'); plat.add(dl, dr); g.add(plat); return g; },
};
const model = (k: string, p: number[] = [0, 0, 0], ry = 0) => { const src = LIB[`ej/${k}`]; const o = shadows(src ? src.clone(true) : standIn[k]()); o.position.set(p[0], p[1], p[2]); o.rotation.y = ry; return o; };

// ---------- the building: shaft storeys 0..11 (3 m each), pit below y = 0, machine room on top ----------
const FLOOR = 3, TOP = 12 * FLOOR, PIT = -1.5, CAR10 = 10 * FLOOR;
const shaft = (c: Ctx, from = 0, to = 12) => { const s = c.scene;
  for (let i = from; i < to; i++) { const st = model('elevator-shaft', [0, i * FLOOR, 0]); s.add(st);
    const num = N(st, 'floor_number') as (THREE.Mesh & {redraw?: (fn: (g: CanvasRenderingContext2D, w: number, h: number) => void) => void}) | undefined;
    if (num) { const t = canvasTex(256, 256, g => { g.fillStyle = '#e8d24a'; g.fillRect(0, 0, 256, 256); text(g, String(i + 1), 128, 136, 170, '#1a1a1a'); }).t;
      num.material = new THREE.MeshBasicMaterial({map: t, toneMapped: false}); } }
  if (from === 0) s.add(model('shaft-pit', [0, PIT, 0]), box(2.6, .2, 2.6, CONC, [0, PIT - .1, 0]));
  if (to >= 12) s.add(model('machine-room', [0, TOP, 0])); };
/** hoist ropes from the car's hitch up to the sheave; set(carTop, n visible, glow index) */
const ropes = (c: Ctx, n = 6) => { const ms = Array.from({length: n}, (_, i) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, 1, 8), std('#2a2c30', .5, .6)); m.position.set(-.15 + i * .06, 0, .15); c.scene.add(m); return m; });
  return (carTop: number, show = n, glow = -1, cut = 0) => ms.forEach((m, i) => { const y0 = carTop + cut, y1 = TOP + 1.2; m.visible = i < show; m.scale.y = Math.max(.01, y1 - y0); m.position.y = (y0 + y1) / 2;
    (m.material as THREE.MeshStandardMaterial).emissive.set(i === glow ? '#ffb400' : '#000000'); (m.material as THREE.MeshStandardMaterial).emissiveIntensity = i === glow ? 1.4 : 0; }); };

// ---------- light ----------
/** inside the car: dim outdoor rig + the ceiling panel light; flicker 0..1 dims it */
const carLight = (c: Ctx) => { const rig = lightRig(c.renderer, c.scene, c.env, {night: true}); c.scene.background = new THREE.Color('#1b1d22'); c.scene.fog = null;
  const l = new THREE.PointLight('#fff1dc', 9, 6, 1.4); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -.002; c.scene.add(l);
  const fill = new THREE.HemisphereLight('#e8eefc', '#5a4a3a', .9); c.scene.add(fill); return {rig, l, fill}; };
const shaftLight = (c: Ctx) => { const rig = lightRig(c.renderer, c.scene, c.env, {night: true}); c.scene.background = new THREE.Color('#17181c'); c.scene.fog = new THREE.Fog('#17181c', 18, 60);
  const fill = new THREE.HemisphereLight('#dfe6f5', '#4a4038', 1.1); c.scene.add(fill); const key = new THREE.DirectionalLight('#ffe9cf', 2.2); key.position.set(-4, 6, -8); c.scene.add(key, key.target);
  return {rig, key}; };

// ---------- cast ----------
const MAN = refStyle({jacket: '#3b4250', pants: '#2c313b', boots: '#1d1d1d', hat: 'hair', hair: '#3a2a1c', buttons: '#1e2128'});
const OTIS = refStyle({jacket: '#2a2420', pants: '#3a332c', boots: '#1d1a16', hat: 'hair', hair: '#5a5048', buttons: '#b0903a'});
const blinkAt = (t: number) => (t % 3.1) < .12;
type Hand = {x: number; y: number};
type Actor = {k: Card; hand: Hand; draw: (o: Outfit, opts: Parameters<typeof bodyFront>[2]) => void};
const actor = (c: Ctx, at: number[], h = 1.75, seed = 1, o: Outfit = MAN): Actor => { const k = new Card(h, 1.2); k.mesh.position.set(at[0], at[1], at[2]); c.scene.add(k.mesh);
  const hand = {x: 300, y: 500}; const a = {k, hand, draw: (oo: Outfit, opts: Parameters<typeof bodyFront>[2]) => { k.draw((p: Pen) => bodyFront(p, oo, {mode: 'stand', seed, ...opts})); }}; a.draw(o, {}); return a; };
const act = (a: Actor, o: Outfit, t: number, expr: Expr, opts: Partial<Parameters<typeof bodyFront>[2]> = {}) => a.draw(o, {expr, blink: blinkAt(t + (a.k.mesh.position.x * 3)), ...opts});
type Arm = NonNullable<Parameters<typeof bodyFront>[2]['armPose']>;
/** right hand (screen-right) holds the cup at chest height; k = 1 raises it to the mouth (a sip). Stores the hand point. */
const holdCup = (a: Actor, k = 0): Arm => (side, S, g) => { if (side < 0) return null; const hand: P = [300 + lerp(30, 14, k) * g.u, lerp(g.chin + .62 * g.HH, g.chin + .12 * g.HH, k)];
  a.hand.x = hand[0]; a.hand.y = hand[1]; return [S, [S[0] + 16 * g.u, S[1] + .55 * g.HH], hand] as P[]; };
/** both arms flung up (weightless panic) */
const flail = (t: number): Arm => (side, S, g) => [S, [S[0] + side * 30 * g.u, S[1] - .3 * g.HH], [S[0] + side * (46 + 8 * Math.sin(t * 11 + side)) * g.u, S[1] - .9 * g.HH]] as P[];
/** world position of a card-canvas point (x 0..600, y 0..1000 down; soles at 975), facing the camera */
const cardPoint = (c: Ctx, a: Actor, px: number, py: number) => { const m = a.k.mesh, cp = c.camera.position, yaw = Math.atan2(cp.x - m.position.x, cp.z - m.position.z);
  const lx = (px / 600 - .5) * m.scale.x, ly = (.975 - py / 1000) * m.scale.y; return new THREE.Vector3(m.position.x + lx * Math.cos(yaw), m.position.y + ly, m.position.z - lx * Math.sin(yaw)); };

// ---------- the car interior set (camera inside, front wall hidden) ----------
const CABIN_Y = .35;
/** the car at the origin with the man and his coffee; returns update helpers */
const cabin = (c: Ctx) => { const L = carLight(c), car = model('elevator-car'); c.scene.add(car); show(car, ['wall_front', 'door_l', 'door_r'], false);
  /* landing doors / shaft wall glimpsed nowhere: the camera sits where the front wall was */
  const man = actor(c, [.12, CABIN_Y, .2], 1.75, 3, MAN), cup = model('coffee-cup'); c.scene.add(cup);
  const blob = new THREE.Mesh(new THREE.SphereGeometry(.045, 20, 14), std('#4a2810', .25)); c.scene.add(shadows(blob));
  const drops = Array.from({length: 7}, (_, i) => { const d = new THREE.Mesh(new THREE.SphereGeometry(.012 + .008 * rnd(i, 1), 10, 8), std('#4a2810', .25)); c.scene.add(d); return d; });
  const display = N(car, 'display') as THREE.Mesh | undefined, dispTex = canvasTex(256, 112, () => undefined);
  if (display) display.material = new THREE.MeshBasicMaterial({map: dispTex.t, toneMapped: false});
  const setFloor = (n: number) => { const g = dispTex.g; g.fillStyle = '#0d0d0d'; g.fillRect(0, 0, 256, 112); text(g, String(n), 128, 60, 92, '#ff4a2a'); dispTex.t.needsUpdate = true; };
  setFloor(10);
  /** float: 0 = coffee in the cup, 1 = blob hovering above it; drift = how high it has risen */
  const coffee = (float: number, t: number, drift = .28) => { const h = cardPoint(c, man, man.hand.x, man.hand.y), lid = N(cup, 'lid'), cf = N(cup, 'coffee');
    cup.position.set(h.x, h.y - .06, h.z - .07); if (lid) lid.visible = float < .05; if (cf) cf.visible = float < .05;
    blob.visible = float > .02; const ry = .13 + drift * float; blob.position.set(cup.position.x + .03 * Math.sin(t * 2.3) * float, cup.position.y + ry, cup.position.z + .02 * Math.cos(t * 1.7) * float);
    blob.scale.set(1 + .18 * Math.sin(t * 7), 1 - .15 * Math.sin(t * 7 + 1), 1 + .1 * Math.cos(t * 5)).multiplyScalar(Math.min(1, float * 1.6));
    drops.forEach((d, i) => { d.visible = float > .3; const a = i * .9 + t * (.6 + .2 * rnd(i, 2)); d.position.set(blob.position.x + Math.cos(a) * (.09 + .05 * rnd(i, 3)), blob.position.y + .05 * Math.sin(a * 1.3) + .04 * rnd(i, 4), blob.position.z + Math.sin(a) * .06); }); };
  return {L, car, man, cup, coffee, setFloor}; };
/** camera inside the car, at the missing front wall, looking at the man */
const inCam = (c: Ctx, p: number[], t: number[], fov = 46, shake = 0, f = 0) => { const s = shake * .02; cam(c, [p[0] + s * Math.sin(f * 2.1), p[1] + s * Math.cos(f * 1.7), p[2]], t, fov); };

// ---------- sparks (additive dots) ----------
const sparkTex = canvasTex(64, 64, g => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,250,220,1)'); gr.addColorStop(.3, 'rgba(255,190,80,.85)'); gr.addColorStop(1, 'rgba(255,120,20,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }).t;
const sparks = (c: Ctx, n = 40) => { const ss = Array.from({length: n}, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: sparkTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false})); s.layers.set(NOINK); c.scene.add(s); return s; });
  return (P: THREE.Vector3, e: number, k = 1) => ss.forEach((s, i) => { const age = (e - .03 * (i % 10)) % .5; s.visible = e >= 0 && age >= 0 && e < 1.2 * k + .4; if (!s.visible) return;
    const d = new THREE.Vector3(rnd(i, 1) - .5, rnd(i, 2) * .8 - .1, rnd(i, 3) - .7).normalize(), v = 2.4 * (.5 + rnd(i, 4));
    s.position.set(P.x + d.x * v * age, P.y + d.y * v * age - 4.9 * age * age, P.z + d.z * v * age); s.scale.setScalar(.035 * (1 - age / .5) + .004); }); };

/** 1854: a big exhibition hall (iron-and-glass arches) behind the hoist, sepia in post */
const hall = (c: Ctx) => { c.scene.background = new THREE.Color('#efe4cc'); const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), std('#b9a888', .95)); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; c.scene.add(floor);
  const glass = std('#d9e4e6', .2, .1), iron = std('#3a3a38', .6, .5);
  for (let i = -6; i <= 6; i++) { c.scene.add(box(.4, 16, .4, iron, [i * 5, 8, 22]), box(4.6, 14, .1, glass, [i * 5 + 2.5, 8, 22.1])); }
  c.scene.add(box(70, .6, .6, iron, [0, 16, 22]), box(70, .4, .4, iron, [0, 4, 21.8]), box(70, .4, .4, iron, [0, 9, 21.8]));
};

// ---------- the 18 pictures ----------
const B: Record<number, (c: Ctx) => Upd> = {
  // 1 SILENT 0-1.5 s, then L01 "The elevator cable just snapped,": in the car, a calm sip; SNAP: lights flicker, a jolt, the car drops,
  //   the coffee lifts out of the cup and floats; the man's eyes go wide and his free arm flies up. The camera is already pushing in.
  1: c => { const S = cabin(c); return (f, l) => { const t = l / FPS, drop = f >= SNAP, k = clamp01((f - SNAP - 4) / 18);
      const sip = drop ? 0 : smooth(clamp01(t / .35)) * .85; act(S.man, MAN, t, drop ? (f > SNAP + 6 ? 'shock' : 'nervous') : 'smile_closed', {armFront: true, armPose: holdCup(S.man, sip), look: drop ? .15 : 0});
      S.man.k.mesh.position.y = CABIN_Y + (drop ? .05 * smooth(k) : 0); S.coffee(drop ? smooth(k) : 0, t, .3);
      S.L.l.intensity = f >= SNAP && f < SNAP + 8 ? (f % 2 ? 1.5 : 9) : 9; S.setFloor(drop ? Math.max(1, 10 - Math.floor((f - SNAP) / 9)) : 10);
      const push = smooth(t / 3); c.dof = 3; inCam(c, [lerp(-.05, .02, push), CABIN_Y + 1.38, lerp(-2.0, -1.5, push)], [.12, CABIN_Y + 1.15, .2], 46, f >= SNAP ? kick(f - SNAP, 3) + (f > SNAP + 8 ? .5 : 0) : 0, f); }; },
  // 2 L01 "ten floors up.": cutaway of the shaft from the side: the car drops past floor 10, 9, 8 (no cables above it)
  2: c => { shaftLight(c); shaft(c, 0, 12); const car = model('elevator-car'); c.scene.add(car);
    return (f, l) => { const t = (f - SNAP) / FPS, y = CAR10 - 4.9 * t * t; car.position.y = y; c.dof = 0; cam(c, [0, y + 2.2 + 1.2 * (l / 35), -9], [0, y + 1.0, 0], 42); }; },
  // 3 L01 "Quick, you know the trick! Jump right before it hits the bottom!": the man, floating, crouches into a jump stance, eyes on the floor
  3: c => { const S = cabin(c); return (f, l) => { const t = l / FPS + 1, fl = .5 + .5 * Math.sin(t * 2.1);
      act(S.man, MAN, t, f >= T('L01', 13) ? 'strain' : 'nervous', {armFront: true, armPose: holdCup(S.man, 0), look: -.3, mode: f >= T('L01', 13) ? 'sit' : 'stand'});
      S.man.k.mesh.position.y = CABIN_Y + .06 + .03 * fl; S.coffee(1, t, .34); S.setFloor(Math.max(1, 7 - Math.floor(l / 25))); c.dof = 3;
      inCam(c, [-.35, CABIN_Y + 1.1, -1.25], [.1, CABIN_Y + .85, .2], 50, .35, f); }; },
  // 4 L02 "But, you're falling just as fast as the elevator.": he and the coffee hang in mid-air, the car around them; the floor counter races
  4: c => { const S = cabin(c); return (f, l) => { const t = l / FPS + 2; act(S.man, MAN, t, 'dazed', {mode: 'fall', look: .2});
      S.man.k.mesh.position.y = CABIN_Y + .32 + .04 * Math.sin(t * 1.6); S.man.k.mesh.rotation.z = .08 * Math.sin(t * 1.2);
      S.cup.visible = true; S.coffee(1, t, .4); S.cup.position.set(-.35, CABIN_Y + 1.55 + .05 * Math.sin(t * 1.4), .05); S.cup.rotation.set(.6 * t, 0, .4 * t);
      S.setFloor(Math.max(1, 6 - Math.floor(l / 20))); c.dof = 2; inCam(c, [0, CABIN_Y + 1.3, -1.7], [0, CABIN_Y + 1.2, .2], 52, .25, f); }; },
  // 5 L02 "So your feet can barely push off the floor.": low, at floor level: his shoes paddle 30 cm above the floor
  5: c => { const S = cabin(c); return (f, l) => { const t = l / FPS + 3; act(S.man, MAN, t, 'strain', {mode: 'march', phase: (t * 2.2) % 1, look: -.4, armFront: true, armPose: flail(t)});
      S.man.k.mesh.position.y = CABIN_Y + .3 + .03 * Math.sin(t * 2); S.coffee(1, t, .5); S.setFloor(Math.max(1, 4 - Math.floor(l / 30))); c.dof = 4;
      inCam(c, [-.25, CABIN_Y + .25, -1.15], [.1, CABIN_Y + .45, .2], 50, .2, f); }; },
  // 6 L03 "the elevator hits at about fifty-four miles an hour.": from the pit looking up: the car rushes down at the camera (speedometer)
  6: c => { shaftLight(c); shaft(c, 0, 12); const car = model('elevator-car'); c.scene.add(car);
    return (f, l, u) => { const y = lerp(14, 2.4, smooth(u * .95)); car.position.y = y; c.dof = 0; cam(c, [.6, PIT + .5, -1.6], [0, 8, .2], 64); }; },
  // 7 L03 "Your best jump only takes off about seven. So you still land at forty-seven.": he jumps (a little hop up from the floor),
  //   the hop arrow; on "forty-seven" the car hits: white flash and a hard jolt
  7: c => { const S = cabin(c); const hit = T('L03', 27); return (f, l) => { const t = l / FPS + 4, jump = f >= T('L03', 16), hk = smooth(clamp01((f - T('L03', 16)) / 8));
      act(S.man, MAN, t, f >= hit ? 'pained' : jump ? 'strain' : 'nervous', {mode: jump ? 'stand' : 'sit', armFront: true, armPose: f >= hit ? flail(t) : holdCup(S.man, 0), look: .1});
      S.man.k.mesh.position.y = CABIN_Y + .02 + .12 * hk * (f < hit ? 1 : 0); S.coffee(1, t, .3); S.setFloor(f >= hit ? 1 : 2); c.dof = 3;
      inCam(c, [0, CABIN_Y + 1.25, -2.1], [.1, CABIN_Y + 1.05, .2], 50, f >= hit ? kick(f - hit, 6) : .2, f); S.L.l.intensity = f >= hit && f < hit + 3 ? 40 : 9; }; },
  // 8 L04 "Okay, so you lie flat on the floor instead. That spreads the hit over your whole body": top-down through the open ceiling,
  //   he lies spread-eagle on the floor; the coffee still floats above him
  8: c => { const S = cabin(c); show(S.car, ['ceiling', 'light', 'sling', 'hitch'], false); show(S.car, ['wall_front', 'door_l', 'door_r'], true); const th = Math.atan2(1.5, 1.6); S.man.k.mesh.userData.fixed = true; S.man.k.mesh.rotation.set(-Math.PI / 2, 0, th);   /* flat, lying corner to corner (1.75 m in a 1.6 x 1.5 m car) */
    S.man.k.mesh.position.set(.86 * Math.sin(th), CABIN_Y + .03, .86 * Math.cos(th));
    return (f, l) => { const t = l / FPS + 5; act(S.man, MAN, t, f >= T('L04', 10) ? 'nervous' : 'stern', {mode: 'fall', look: 0});
      S.cup.position.set(.3, CABIN_Y + .9, .2); S.coffee(1, t, .2); S.cup.position.set(.3, CABIN_Y + .9, .2); S.L.l.position.set(0, CABIN_Y + 2.3, 0);
      c.dof = 0; cam(c, [0, CABIN_Y + 3.0 - .3 * smooth(l / 120), .01], [0, CABIN_Y, 0], 62); c.camera.up.set(0, 0, -1); c.camera.lookAt(0, CABIN_Y, 0); c.camera.up.set(0, 1, 0); }; },
  // 9 L04 "but at fifty-four miles an hour, it's still a really bad day.": (imagined) the car slams the pit buffers: dust, jolt, the frame tints red
  9: c => { shaftLight(c); shaft(c, 0, 4); const car = model('elevator-car'); c.scene.add(car); const sp = sparks(c, 30), hit = T('L04', 27);
    return (f, l) => { const t = (f - hit) / FPS, y = f < hit ? lerp(5, PIT + .76, smooth(clamp01(1 - (hit - f) / 12))) : PIT + .76 - .15 * Math.exp(-t * 8); car.position.y = y;
      sp(new THREE.Vector3(0, PIT + .8, -.9), t); c.dof = 0; const k = f >= hit ? kick(f - hit, .25) : 0; cam(c, [3.4 + k, PIT + 1.6 + k, -6], [0, PIT + 1.4, 0], 40); }; },
  // 10 L05 "But wait. Would the elevator even fall?": REWIND: the car shoots back up the shaft; the camera tilts up to the cables
  10: c => { shaftLight(c); shaft(c, 0, 12); const car = model('elevator-car'); c.scene.add(car); const r = ropes(c);
    return (f, l, u) => { const y = lerp(PIT + .76, CAR10, smooth(clamp01(u * 1.4))); car.position.y = y; r(y + 3.23, 6, -1, 0);
      c.dof = 0; cam(c, [2.2, lerp(y + 1, CAR10 + 4, u), -7.5], [0, lerp(y + 1.5, CAR10 + 5, u), 0], 46); }; },
  // 11 L06 "It hangs from four to eight steel cables,": up the shaft to the machine room: six ropes run from the car over the big wheel
  11: c => { shaftLight(c); shaft(c, 8, 12); const car = model('elevator-car', [0, CAR10, 0]); c.scene.add(car); const r = ropes(c); r(CAR10 + 3.23);
    const sheave = N(c.scene, 'sheave');
    return (f, l, u) => { if (sheave) sheave.rotation.x = l * .01; c.dof = 0; cam(c, [1.8, lerp(CAR10 + 3.5, TOP + 1.6, smooth(u)), -4.2], [0, lerp(CAR10 + 3.6, TOP + 1.1, smooth(u)), 0], 50); }; },
  // 12 L06 "and any one of them could hold the whole car by itself.": the ropes fade away one by one; the last one glows and the car still hangs
  12: c => { shaftLight(c); shaft(c, 7, 12); const car = model('elevator-car', [0, CAR10, 0]); c.scene.add(car); const r = ropes(c);
    return (f, l) => { const t0 = T('L06', 9), n = f < t0 ? 6 : Math.max(1, 6 - Math.floor((f - t0) / 5)); r(CAR10 + 3.23, n, n === 1 ? 0 : -1);
      car.position.y = CAR10 + .02 * Math.sin(l * .12) * (n === 1 ? 1 : 0); c.dof = 0; cam(c, [2.6, CAR10 + 4.5, -6], [0, CAR10 + 4.2, 0], 52); }; },
  // 13 L07 "And if every cable snaps,": all ropes snap at once (they whip up out of frame) and the car starts to drop
  13: c => { shaftLight(c); shaft(c, 6, 12); const car = model('elevator-car', [0, CAR10, 0]); c.scene.add(car); const r = ropes(c), snap = T('L07', 4);
    return (f, l) => { const t = Math.max(0, (f - snap) / FPS), y = CAR10 - 4.9 * t * t; car.position.y = y; r(y + 3.23, 6, -1, f >= snap ? 1 + 40 * t : 0);
      c.dof = 0; cam(c, [2.0, CAR10 + 3.4 + (f >= snap ? kick(f - snap, .2) : 0), -5], [0, CAR10 + 3.4, 0], 50); }; },
  // 14 L07 "a little wheel up top spins too fast,": the red governor wheel in the machine room spins up to a blur
  14: c => { shaftLight(c); c.scene.add(model('machine-room', [0, TOP, 0])); const gov = N(c.scene, 'governor_wheel');
    return (f, l) => { const t = l / FPS; if (gov) gov.rotation.x = -(t * 3 + t * t * 9); c.dof = 4; cam(c, [1.4 - 1.0, TOP + 1.15, -.69 - 1.3], [1.4, TOP + .83, -.69], 40); }; },
  // 15 L07 "and brakes clamp onto the rails.": close on the yellow safety block beside the rail: it bites, sparks fly, the car stops
  15: c => { shaftLight(c); shaft(c, 4, 9); c.scene.traverse(o => { if (o.name === 'concrete_shell' || o.name === 'landing_doors') o.visible = false; }); const car = model('elevator-car'); c.scene.add(car); const sp = sparks(c, 50), bite = T('L07', 15), saf = N(car, 'safety_r');
    return (f, l) => { const t = (f - bite) / FPS, y = f < bite ? 18 - (f - A(15)) * .25 : 18 - (bite - A(15)) * .25 - .25 * (1 - Math.exp(-t * 6)); car.position.y = y;
      const jf = N(car, 'jaw_r_front'), jb = N(car, 'jaw_r_back'), sq = f >= bite ? .035 * smooth(t * 10) : 0;
      if (jf) jf.position.z = (jf.userData.z0 ??= jf.position.z) + sq; if (jb) jb.position.z = (jb.userData.z0 ??= jb.position.z) - sq; void saf;
      sp(new THREE.Vector3(.98, y + .14, -.16), f >= bite ? t : -1, 1);
      c.dof = 3; const k = f >= bite ? kick(f - bite, .03) : 0; cam(c, [1.75 + k, y + .45, -1.35], [.86, y + .12, 0], 34); }; },
  // 16 L08 "Elevators have had brakes like that since 1854, when Elisha Otis rode one up high": sepia; a wooden hoist in a big
  //   glass hall; Otis rides the platform up and doffs his hat to the crowd
  16: c => { const rig = lightRig(c.renderer, c.scene, c.env); c.scene.fog = new THREE.Fog('#d8c8a8', 30, 140); const o = model('otis-platform-1854'); c.scene.add(o);
    hall(c); void rig;
    const plat = N(o, 'platform')!, man = actor(c, [0, 0, 0], 1.75, 9, OTIS);
    return (f, l, u) => { const t = l / FPS, y = lerp(.2, 7.5, smooth(u * 1.2)); plat.position.y = y; man.k.mesh.position.set(-.3, y + .12, -.2);
      act(man, OTIS, t, f >= T('L08', 11) ? 'proud' : 'smile', {armFront: true, wave: f >= T('L08', 11) ? 1 : undefined});
      c.dof = 0; cam(c, [4, 2.2 + y * .6, -13], [0, y + .5, 0], 46); }; },
  // 17 L08 "and had the rope cut on purpose.": the rope parts (snaps away), the platform drops a few inches, the iron teeth catch it; Otis smiles
  17: c => { const rig = lightRig(c.renderer, c.scene, c.env); c.scene.fog = new THREE.Fog('#d8c8a8', 30, 140); void rig; const o = model('otis-platform-1854'); c.scene.add(o);
    hall(c);
    const plat = N(o, 'platform')!, man = actor(c, [0, 0, 0], 1.75, 9, OTIS), cut = T('L08', 19), rope = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1, 8), std('#c8a870', .9)); c.scene.add(rope);
    const dl = N(o, 'dog_l'), dr = N(o, 'dog_r');
    return (f, l) => { const t = (f - cut) / FPS, Y = 7.5, drop = f < cut ? 0 : .15 * (1 - Math.exp(-t * 18)); plat.position.y = Y - drop; man.k.mesh.position.set(-.3, Y - drop + .12, -.2);
      const top = 12, ry = f < cut ? Y + 1.4 : lerp(Y + 1.4, top, smooth(t * 3)); rope.scale.y = top - ry; rope.position.set(0, (top + ry) / 2, 0);
      for (const [d, s] of [[dl, -1], [dr, 1]] as const) if (d) d.rotation.z = f >= cut ? s * .35 * smooth(t * 8) : 0;
      act(man, OTIS, l / FPS, f >= cut + 10 ? 'proud' : f >= cut ? 'shock' : 'smile', {armFront: true});
      c.dof = 2; const k = f >= cut ? kick(f - cut - 3, .06) : 0; cam(c, [2.6 + k, Y + 1.6, -5.5], [0, Y + .9, 0], 44); }; },
  // 18 L09 "So don't jump. Just... finish your coffee.": back in the car, stopped; the coffee blob drops back into the cup on
  //   "coffee", he smiles and sips; the last frames match frame 0 (the loop)
  18: c => { const S = cabin(c); const land = T('L09', 6); return (f, l, u) => { const t = l / FPS, k = f < land ? 1 - smooth(clamp01((f - (land - 14)) / 14)) : 0;
      const sip = f > land + 10 ? smooth(clamp01((f - land - 10) / 12)) * .85 : 0;
      act(S.man, MAN, t, f >= land ? 'smile_closed' : 'relief', {armFront: true, armPose: holdCup(S.man, sip)}); S.man.k.mesh.position.y = CABIN_Y;
      S.coffee(k, t, .3); S.setFloor(10); c.dof = 3; const push = smooth(u); inCam(c, [lerp(-.1, -.05, push), CABIN_Y + 1.38, lerp(-2.2, -2.0, push)], [.12, CABIN_Y + 1.15, .2], 46, 0, f); }; },
};
const placeholder = (c: Ctx): Upd => { const S = cabin(c); return () => { S.coffee(0, 0); inCam(c, [0, CABIN_Y + 1.4, -1.6], [.1, CABIN_Y + 1.2, .2]); }; };

// ---------- overlays ----------
const captionAt = (t: number) => { // groups of <= 3 words within a line, shown while spoken; active = the word being said
  const idx = W.findIndex(w => t >= w.start - .05 && t < w.end + .25); if (idx < 0) return {words: [] as string[], active: -1};
  const first = W.findIndex(w => w.line === W[idx].line), g = first + Math.floor((idx - first) / 3) * 3;
  const grp = W.slice(g, g + 3).filter(w => w.line === W[idx].line);
  const active = grp.findIndex(w => t >= w.start - .03 && t < w.end + .08);
  return {words: grp.map(w => w.word.replace(/\.\.\.|[.,!?:"]/g, '').replace('eighteen-fifty-four', '1854')), active};
};
const Label: React.FC<{s: string; bg: string; k: number; sc: number}> = ({s, bg, k, sc}) => <AbsoluteFill style={{alignItems: 'center', paddingTop: '13%'}}>
  <div style={{transform: `scale(${sc * k}) rotate(-3deg)`, transformOrigin: '50% 50%', fontFamily: FONT, fontSize: 92, color: '#fff', background: bg, padding: '6px 34px 12px', borderRadius: 18,
    WebkitTextStroke: '8px #111', paintOrder: 'stroke fill', border: '7px solid #111', boxShadow: '0 10px 0 rgba(0,0,0,.35)'}}>{s}</div></AbsoluteFill>;
const Speedo: React.FC<{v: number; label: string; hot: boolean; sc: number; right?: boolean}> = ({v, label, hot, sc, right}) => { const a = -120 + 240 * Math.min(v, 80) / 80;
  const tick = (x: number) => { const r = (-120 + 240 * x / 80 - 90) * Math.PI / 180; return [200 + Math.cos(r) * 150, 200 + Math.sin(r) * 150, 200 + Math.cos(r) * 172, 200 + Math.sin(r) * 172]; };
  return <AbsoluteFill style={{alignItems: right ? 'flex-end' : 'center', paddingTop: '9%', paddingRight: right ? '5%' : 0}}><div style={{transform: `scale(${sc})`, transformOrigin: right ? '100% 0' : '50% 0'}}><svg width={400} height={400} viewBox="0 0 400 400">
    <circle cx={200} cy={200} r={185} fill="#151820" stroke="#111" strokeWidth={10} /><circle cx={200} cy={200} r={176} fill="none" stroke="#f2f2f2" strokeWidth={4} />
    {[0, 10, 20, 30, 40, 50, 60, 70, 80].map(x => { const [x1, y1, x2, y2] = tick(x); return <line key={x} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#f2f2f2" strokeWidth={x % 20 ? 4 : 8} />; })}
    {[20, 40, 60].map(x => { const r = (-120 + 240 * x / 80 - 90) * Math.PI / 180; return <text key={x} x={200 + Math.cos(r) * 122} y={210 + Math.sin(r) * 122} fill="#f2f2f2" fontFamily={FONT} fontSize={30} textAnchor="middle">{x}</text>; })}
    <g transform={`rotate(${a} 200 200)`}><polygon points="194,200 206,200 201,52 199,52" fill="#ff4a2a" /></g><circle cx={200} cy={200} r={16} fill="#ff4a2a" stroke="#111" strokeWidth={4} />
    <text x={200} y={280} fill={hot ? '#ffd23a' : '#f2f2f2'} fontFamily={FONT} fontSize={58} textAnchor="middle" stroke="#111" strokeWidth={3}>{label}</text>
  </svg></div></AbsoluteFill>; };
const Tag: React.FC<{s: string; col: string; x: string; y: string; sc: number; k: number}> = ({s, col, x, y, sc, k}) => <div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${sc * k})`,
  fontFamily: FONT, fontSize: 70, color: col, WebkitTextStroke: '9px #111', paintOrder: 'stroke fill', whiteSpace: 'nowrap'}}>{s}</div>;

export const ElevatorShort: React.FC = () => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const [st, setSt] = useState<{lib: Lib; env: THREE.DataTexture; fx: Fx} | null>(null);
  const [handle] = useState(() => delayRender('assets'));
  useLayoutEffect(() => { const ld = new GLTFLoader();
    /* Codex models are optional: a missing GLB falls back to its stand-in */
    const one = (id: string) => ld.loadAsync(staticFile(`ej/${id}.glb`)).then(g => [`ej/${id}`, g.scene] as const).catch(() => null);
    Promise.all([Promise.all(EJ.map(one)), new RGBELoader().loadAsync(staticFile('lib/meadow_2.hdr')), loadFx(p => staticFile(`lib/${p}`)), document.fonts.load('120px LilitaOneLocal').catch(() => null)])
      .then(([a, env, fx]) => { LIB = {}; for (const x of a) if (x) LIB[x[0]] = x[1]; setSt({lib: LIB, env, fx}); continueRender(handle); })
      .catch(e => { console.error(e); continueRender(handle); }); }, [handle]);
  const S = useRef<{renderer?: THREE.WebGLRenderer; pic?: number; scene?: THREE.Scene; camera?: THREE.PerspectiveCamera; composer?: EffectComposer; lens?: LensBlur; upd?: Upd; ctx?: Ctx}>({});
  useLayoutEffect(() => () => { S.current.composer?.dispose(); S.current.renderer?.dispose(); }, []);
  useLayoutEffect(() => {
    if (!st) return; const R = S.current;
    if (!R.renderer) { R.renderer = new THREE.WebGLRenderer({canvas: canvas.current!, antialias: false, preserveDrawingBuffer: true}); R.renderer.setSize(width, height, false); }
    const shot = shotAt(frame);
    if (R.pic !== shot.pic) {
      R.composer?.dispose();
      const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, width / height, .02, 500); camera.layers.enable(NOINK);
      const ctx: Ctx = {L: st.lib, fx: st.fx, scene, camera, env: st.env, renderer: R.renderer, look: [0, 0, 0], dof: 0};
      R.upd = (B[shot.pic] ?? placeholder)(ctx);
      const {composer, lens} = makePost(R.renderer, scene, camera, width, height);
      Object.assign(R, {pic: shot.pic, scene, camera, composer, lens, ctx});
    }
    const local = frame - shot.a;
    R.upd!(frame, local, local / Math.max(1, shot.b - shot.a - 1)); R.camera!.updateProjectionMatrix();
    R.lens!.focus = R.camera!.position.distanceTo(new THREE.Vector3(...R.ctx!.look)); R.lens!.cInf = R.ctx!.dof;
    R.camera!.updateMatrixWorld(); R.scene!.updateMatrixWorld(true); faceCards(R.scene!, R.camera!);
    R.composer!.render();
  }, [frame, width, height, st]);
  const cap = captionAt(frame / FPS), capText = cap.words.join(' '), sc = width / 1080, pic = shotAt(frame).pic;
  const crash = pic === 9 || (pic === 7 && frame >= T('L03', 27)), rewind = pic === 10, sepia = pic === 16 || pic === 17;
  const filt = crash ? 'sepia(.55) saturate(1.7) hue-rotate(-28deg) contrast(1.08)' : rewind ? 'saturate(.4) contrast(1.2) brightness(1.05)' : sepia ? 'sepia(.85) contrast(1.05) brightness(1.03)' : 'none';
  const v54 = 54 * (1 - Math.exp(-Math.max(0, frame - A(6)) / FPS * 3.2 * 30 / Math.max(10, T('L03', 10) - A(6))));
  const v7 = frame >= T('L03', 27) ? 47 : 54;
  return <AbsoluteFill style={{background: '#000'}}>
    <canvas ref={canvas} style={{width: '100%', height: '100%', display: 'block', filter: filt}} />
    {crash && <AbsoluteFill style={{boxShadow: 'inset 0 0 260px 60px rgba(200,30,20,.55)'}} />}
    {pic === 7 && frame >= T('L03', 27) && frame < T('L03', 27) + 3 && <AbsoluteFill style={{background: 'rgba(255,255,255,.85)'}} />}
    {rewind && <AbsoluteFill style={{background: 'repeating-linear-gradient(0deg, rgba(255,255,255,.07) 0 3px, transparent 3px 9px)'}}><div style={{position: 'absolute', left: '8%', top: '7%', fontFamily: FONT, fontSize: 96 * sc, color: '#fff', WebkitTextStroke: `${9 * sc}px #111`, paintOrder: 'stroke fill'}}>◀◀ REWIND</div></AbsoluteFill>}
    {pic === 2 && <Tag s="10 FLOORS UP" col="#ffd23a" x="50%" y="16%" sc={sc} k={pop(frame, A(2) + 3)} />}
    {pic === 6 && <Speedo v={v54} label={`${Math.round(v54)} MPH`} hot={frame >= T('L03', 10)} sc={sc} />}
    {pic === 7 && <><Speedo v={v7} label={`${v7} MPH`} hot={v7 === 47} sc={sc * .62} right />{frame >= T('L03', 21) && <Tag s="JUMP: −7" col="#5fd0ff" x="28%" y="58%" sc={sc} k={pop(frame, T('L03', 21))} />}</>}
    {pic === 8 && <Label s="PLAN B" bg="#2f6fd0" k={pop(frame, A(8))} sc={sc} />}
    {pic === 9 && <Label s="STILL 54 MPH" bg="#e8402a" k={pop(frame, T('L04', 19))} sc={sc} />}
    {pic === 11 && frame >= T('L06', 3) && <Tag s="4–8 CABLES" col="#ffd23a" x="50%" y="16%" sc={sc} k={pop(frame, T('L06', 3))} />}
    {pic === 12 && frame >= T('L06', 10) && <Tag s="JUST 1 = ENOUGH" col="#ffd23a" x="50%" y="16%" sc={sc} k={pop(frame, T('L06', 10))} />}
    {pic === 14 && <Tag s="TOO FAST!" col="#ff6a4a" x="50%" y="16%" sc={sc} k={pop(frame, T('L07', 10))} />}
    {pic === 15 && frame >= T('L07', 15) && <Label s="SAFETY BRAKE" bg="#2fae5a" k={pop(frame, T('L07', 15))} sc={sc} />}
    {pic === 16 && <Tag s="1854" col="#fff2c8" x="50%" y="16%" sc={sc} k={pop(frame, T('L08', 7))} />}
    <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: CAPTION_BOTTOM}}><div style={{transform: `scale(${sc})`, transformOrigin: '50% 100%', display: 'flex', justifyContent: 'center', width: '100%'}}><div style={captionCss(capText)}>
      {cap.words.map((w, i) => <span key={i} style={i === cap.active ? {...captionWord, ...captionActive} : captionWord}>{w}</span>)}</div></div></AbsoluteFill>
  </AbsoluteFill>;
};
export {INK};
