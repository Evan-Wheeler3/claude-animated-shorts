// How does a Tesla steer itself? (script v1, owner-approved 2026-11-29). 17 pictures on the voice-B narration, ~37 s.
// Opening = the pringles-can experiment: frame 0 = an extreme close-up of the windshield camera, with "HOW DOES A TESLA SEE?" in
// big type from frame 0; voice on frame 0; the last shot pushes back into the same lenses so the replay loops.
// The car is a CC0 Quaternius sedan painted white (no Tesla logo). It always faces +z and stays at the origin: the road scrolls
// toward -z (road.move), so it can only ever read as driving forward.
import React, {useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {RGBELoader} from 'three/examples/jsm/loaders/RGBELoader.js';
import type {EffectComposer} from 'postprocessing';
import {NOINK} from '../../../../templates/bridge/ink';
import {bodyFront, INK, type Costume, type Expr, type Outfit, type Pen} from '../../../../templates/bridge/toon';
import type {LensBlur} from '../../../../templates/bridge/lensblur';
import {Card, faceCards} from './kit/cards';
import {CAPTION_BOTTOM, captionActive, captionCss, captionWord, grassField, lightRig, loadCaptionFont, makePost, place, refStyle} from './kit/world';
import {type P} from './kit/acting';
import {FPS, SHOTS, TOTAL, kick, lerp, shotAt, smooth, tw} from './story';
import words from '../../voice/words.json';

export const TESLA_FRAMES = TOTAL;
loadCaptionFont(staticFile('fonts/LilitaOne.woff2'));
type Word = {word: string; line: string; start: number; end: number};
const W = words as Word[];
const T = (line: string, i = 0) => Math.round(tw(line, i) * FPS);
const A = (pic: number) => SHOTS.find(s => s.pic === pic)!.a;
const FONT = 'LilitaOneLocal, Arial Black, sans-serif';

const IDS = ['cars/normalcar1', 'cars/normalcar2', 'cars/suv', 'cars/taxi', 'stylized-nature-megakit/pine-1', 'stylized-nature-megakit/pine-2', 'stylized-nature-megakit/pine-3', 'stylized-nature-megakit/pine-4'];
type Lib = Record<string, THREE.Group>;
type Ctx = {L: Lib; scene: THREE.Scene; camera: THREE.PerspectiveCamera; env: THREE.DataTexture; renderer: THREE.WebGLRenderer; look: number[]; dof: number};
type Upd = (f: number, l: number, u: number) => void;
const cam = (c: Ctx, p: number[], t: number[], fov = 40) => { c.look = t; c.camera.fov = fov; c.camera.updateProjectionMatrix(); c.camera.position.set(p[0], p[1], p[2]); c.camera.lookAt(t[0], t[1], t[2]); };
const pop = (f: number, f0: number) => f < f0 ? 0 : 1 + .35 * Math.exp(-6 * (f - f0) / FPS) * Math.cos(18 * (f - f0) / FPS) - Math.exp(-14 * (f - f0) / FPS);
const std = (c: string, rough = .75, metal = 0) => new THREE.MeshStandardMaterial({color: c, roughness: rough, metalness: metal});
const shadows = <O extends THREE.Object3D>(o: O) => { o.traverse(x => { const m = x as THREE.Mesh; if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return o; };
const box = (w: number, h: number, d: number, m: THREE.Material | THREE.Material[], p: number[] = [0, 0, 0]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(p[0], p[1], p[2]); b.castShadow = b.receiveShadow = true; return b; };
const rnd = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };


// ---------- printed / drawn things ----------
const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d')!; draw(g); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return {t, g, cv}; };
/** a drawn sheet, lying flat (y up) or standing (stand = true); redraw() repaints it */
const sheet = (wM: number, hM: number, px: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, stand = false) => {
  const w = Math.round(px), h = Math.round(px * hM / wM), ct = canvasTex(w, h, g => draw(g, w, h));
  const m = new THREE.Mesh(new THREE.PlaneGeometry(wM, hM), new THREE.MeshStandardMaterial({map: ct.t, roughness: .85, transparent: true, alphaTest: .05, side: THREE.DoubleSide}));
  if (!stand) m.rotation.x = -Math.PI / 2; m.castShadow = true; m.receiveShadow = true;
  return Object.assign(m, {redraw: (fn: (g: CanvasRenderingContext2D, w: number, h: number) => void) => { ct.g.clearRect(0, 0, w, h); fn(ct.g, w, h); ct.t.needsUpdate = true; }});
};
const text = (g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, col: string, stroke = 0) => {
  g.font = `${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (stroke) { g.lineWidth = stroke; g.strokeStyle = '#1a1a1a'; g.lineJoin = 'round'; g.strokeText(s, x, y); } g.fillStyle = col; g.fillText(s, x, y); };


// ---------- the car: Quaternius "NormalCar1" (CC0) repainted white, glass see-through; faces +z, origin on the ground ----------
const CAR_K = 1.15, WHITE = '#eef0f2';
const PAINTS = ['Blue', 'LightBlue', 'White', 'Yellow', 'Orange', 'DarkOrange'];
const car = (c: Ctx, id = 'cars/normalcar1', paint: string | null = WHITE, glass = .88) => { const g = place(c.L, id, 0, 0, 0, 0, CAR_K); const linings: [THREE.Object3D, THREE.Mesh][] = [];
  g.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh) return;
    const fix = (mt: THREE.Material) => { const n = (mt as THREE.MeshStandardMaterial).clone(); n.side = n.name === 'Windows' ? THREE.DoubleSide : THREE.FrontSide; if (paint && PAINTS.includes(n.name)) n.color.set(paint);
      if (n.name === 'Windows') { n.transparent = true; n.opacity = glass; n.roughness = .05; n.metalness = .4; n.depthWrite = false; } return n; };
    m.material = Array.isArray(m.material) ? m.material.map(fix) : fix(m.material);
    // the inside of the body: a dark lining (back faces only), so through the glass the cabin reads as an interior, not see-through
    const lining = new THREE.Mesh(m.geometry, new THREE.MeshStandardMaterial({color: '#232428', roughness: .9, side: THREE.BackSide})); lining.position.copy(m.position); lining.quaternion.copy(m.quaternion); lining.scale.copy(m.scale);
    if (!/Wheel/i.test(m.name) && !/Wheel/i.test(m.parent?.name ?? '')) linings.push([m.parent!, lining]); });
  linings.forEach(([p, l]) => p.add(l));
  const w = new THREE.Group(); w.add(g); return w; };
/** where things sit on the white car (CAR_K scale) */
const WIND = [0, 1.22, .27];                // the 3-camera module just inside the top of the windshield (glass: y .885 @ z .99 -> y 1.31 @ z .25)
const SEAT = [.38, .36, -.35];               // driver's seat (left-hand drive: the driver sits at +x when the car faces +z)
const WHEEL = [.38, .64, .05];
/** the forward camera module: black housing + three lenses looking +z */
const camModule = () => { const g = new THREE.Group(); g.add(box(.2, .06, .07, std('#151618', .4)));
  const lenses = [-.055, 0, .055].map(x => { const l = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .012, 24), new THREE.MeshStandardMaterial({color: '#0c1830', roughness: .05, metalness: .6, emissive: '#1a4a9a', emissiveIntensity: .2}));
    l.rotation.x = Math.PI / 2; l.position.set(x, 0, .04); g.add(l); return l; });
  return Object.assign(g, {lenses}); };
/** a seat + a steering wheel inside the car */
const interior = (cr: THREE.Group) => { const seat = new THREE.Group(), dark = std('#2a2c30', .8);
  seat.add(box(.5, .12, .5, dark, [0, .38, 0]), box(.5, .62, .12, dark, [0, .72, -.25])); seat.position.set(SEAT[0], 0, SEAT[2]); cr.add(seat);
  const pass = seat.clone(); pass.position.x = -SEAT[0]; cr.add(pass); cr.add(box(1.5, .12, .5, dark, [0, .38, -1.15]), box(1.5, .55, .12, dark, [0, .68, -1.4]), box(1.7, .05, 2.6, std('#1a1b1e', .9), [0, .3, -.3]));
  const wh = new THREE.Mesh(new THREE.TorusGeometry(.17, .025, 10, 32), std('#1a1a1c', .5)); wh.position.set(WHEEL[0], WHEEL[1], WHEEL[2]); wh.rotation.x = -1.3; cr.add(wh);
  const col = box(.05, .05, .3, dark, [WHEEL[0], WHEEL[1] - .08, WHEEL[2] + .15]); col.rotation.x = -1.3; cr.add(col);
  const dash = box(1.6, .14, .3, std('#1e2024', .7), [0, .7, .6]); cr.add(dash); return wh; };

// ---------- the highway (heads +z). Our car stays at the origin in the right lane; the world scrolls toward -z. ----------
const LANE = 3.6;
type Road = {move: (d: number) => void; lines: THREE.MeshStandardMaterial; sign: THREE.Group};
const highway = (c: Ctx, o: {lanes?: number} = {}): Road => { lightRig(c.renderer, c.scene, c.env); const s = c.scene, n = o.lanes ?? 2;
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), std('#5b7a32', 1)); gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; s.add(gr);
  const x0 = -LANE / 2, x1 = -LANE / 2 + n * LANE;   // road edges: right (-x: looking down +z, +x is on the LEFT) and left; extra lanes are to our left
  const asph = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 + 1.6, 400), std('#3a3c40', .9)); asph.rotation.x = -Math.PI / 2; asph.position.set((x0 + x1) / 2, .005, 60); asph.receiveShadow = true; s.add(asph);
  const lines = new THREE.MeshStandardMaterial({color: '#f4f4f0', roughness: .6, emissive: '#3aa0ff', emissiveIntensity: 0});
  for (const x of [x0 + .15, x1 - .15]) s.add(box(.14, .012, 400, lines, [x, .012, 60]));
  const moving: {m: THREE.Object3D; z0: number; P: number; zmin: number}[] = [];
  for (let k = 1; k < n; k++) for (let i = 0; i < 18; i++) { const d = box(.14, .012, 3, lines, [x0 + k * LANE, .012, 0]); s.add(d); moving.push({m: d, z0: -40 + i * 12, P: 216, zmin: -40}); }
  s.add(grassField(50000, x0 - 9, x0 - .9, -25, 45)); s.add(grassField(30000, x1 + .9, x1 + 9, -25, 45));
  for (let i = 0; i < 16; i++) { const right = i % 2 === 0, x = right ? x0 - 6 - rnd(i, 1) * 10 : x1 + 6 + rnd(i, 1) * 10;
    const t = place(c.L, `stylized-nature-megakit/pine-${1 + (i % 4)}`, 0, 0, 0, rnd(i, 2) * 6, 1.2 + rnd(i, 3) * .6); t.position.x += x; s.add(t); moving.push({m: t, z0: -40 + i * 15, P: 240, zmin: -40}); }
  for (let i = 0; i < 12; i++) { const p = box(.1, .9, .1, std('#e8e8e8', .6), [x0 - 1.0, .45, 0]); const r = box(.1, .08, .02, std('#f2a020', .3), [0, .38, .06]); p.add(r); s.add(p); moving.push({m: p, z0: -40 + i * 20, P: 240, zmin: -40}); }
  const sign = new THREE.Group(); sign.add(box(.08, 2.2, .08, std('#9aa0a8', .4, .6), [0, 1.1, 0]));
  const face = sheet(.75, .95, 400, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 16; g.strokeRect(14, 14, w - 28, h - 28);
    text(g, 'SPEED', w / 2, h * .2, w * .2, '#111'); text(g, 'LIMIT', w / 2, h * .38, w * .2, '#111'); text(g, '65', w / 2, h * .7, w * .46, '#111'); }, true);
  face.position.set(0, 2.2, -.05); face.rotation.y = Math.PI; sign.add(face); sign.position.x = x0 - 1.2;   /* faces the oncoming traffic (-z) */ s.add(shadows(sign)); moving.push({m: sign, z0: 60, P: 240, zmin: -40});
  const move = (d: number) => moving.forEach(({m, z0, P, zmin}) => { m.position.z = zmin + ((((z0 - d - zmin) % P) + P) % P); });
  move(0); return {move, lines, sign};
};
const SPEED = 26;   // m/s, ~60 mph
/** traffic: other cars driving the same way (+z), a little slower than us, so they drift back slowly */
const traffic = (c: Ctx, list: [string, string | null, number, number][]) => list.map(([id, paint, x, z]) => { const g = car(c, id, paint, .5); g.position.set(x, 0, z); c.scene.add(g); return {g, z}; });

// ---------- overlays drawn in the world ----------
/** a bounding-box frame (4 bars) in the XY plane, facing +z/-z; centre at its middle */
const frame = (w: number, h: number, col: string, t = .06) => { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({color: col});
  g.add(box(w, t, t, m, [0, h / 2, 0]), box(w, t, t, m, [0, -h / 2, 0]), box(t, h, t, m, [-w / 2, 0, 0]), box(t, h, t, m, [w / 2, 0, 0]));
  g.traverse(o => { o.layers.set(NOINK); (o as THREE.Mesh).castShadow = false; }); return g; };
const tag = (s: string, col: string, wM = .9) => { const t = sheet(wM, wM * .28, 400, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); text(g, s, w / 2, h / 2 + 3, h * .62, '#ffffff'); }, true);
  (t.material as THREE.MeshStandardMaterial).emissive = new THREE.Color('#ffffff'); (t.material as THREE.MeshStandardMaterial).emissiveMap = (t.material as THREE.MeshStandardMaterial).map; (t.material as THREE.MeshStandardMaterial).emissiveIntensity = .6; return t; };
/** a dotted sight line from a to b; marching dots */
const sight = (c: Ctx, col: string, n = 14) => { const ds = Array.from({length: n}, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(.03, 8, 6), new THREE.MeshBasicMaterial({color: col})); m.layers.set(NOINK); c.scene.add(m); return m; });
  return (a: number[], b: number[], t: number, on: number) => ds.forEach((m, i) => { const k = ((i + t * 3) % n) / n; m.visible = on > k; m.position.set(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)); }); };

// ---------- cast ----------
const DRIVER = refStyle({jacket: '#3a6ab0', pants: '#2a2a34', boots: '#1a1a1a', hat: 'hair', hair: '#3a2a1e', buttons: '#2a4a80'});
const ROBOT = refStyle({jacket: '#a8b0b8', pants: '#7a828a', boots: '#4a5058', hat: 'hair', hair: '#8a9098', buttons: '#f2c94a'});
const antenna: Costume = {head: k => { const u = k.u; k.p.stroke([[300, k.crown + 4 * u], [300, k.crown - 26 * u]], 4 * u); k.p.ell(300, k.crown - 30 * u, 7 * u, 7 * u, '#e8402a', 3 * u); }};
const WORKERS = ['#7a5a3a', '#5a6a3a', '#8a3a2a', '#3a4a6a', '#6a3a5a', '#4a6a7a'].map((j, i) => refStyle({jacket: j, pants: '#33333a', boots: '#1a1a1a', hat: 'hair', hair: ['#2a1e16', '#6a4a2a', '#1a1a1a', '#b08a5a'][i % 4], buttons: '#888888'}));
const SIT = (h: number) => h * (1.2 + 1.1) / (1 + 1.1 + 1.4);
/** hands on the wheel (seated card): both hands forward at chest height */
const onWheel = (side: -1 | 1, S: P, g: {u: number; HH: number; chin: number}) => [S, [S[0] + side * 26 * g.u, S[1] + .45 * g.HH], [300 + side * 34 * g.u, g.chin + .62 * g.HH]] as P[];
const blinkAt = (t: number) => (t % 3.1) < .12;
type Actor = {k: Card; draw: (o: Outfit, opts: Parameters<typeof bodyFront>[2]) => void};
const actor = (c: Ctx, at: number[], h = 1.75, seed = 1, o: Outfit = DRIVER): Actor => { const k = new Card(h, 1.2); k.mesh.position.set(at[0], at[1], at[2]); c.scene.add(k.mesh);
  const a = {k, draw: (oo: Outfit, opts: Parameters<typeof bodyFront>[2]) => { k.draw((p: Pen) => bodyFront(p, oo, {mode: 'stand', seed, ...opts})); }}; a.draw(o, {}); return a; };
const act = (a: Actor, o: Outfit, t: number, expr: Expr, opts: Partial<Parameters<typeof bodyFront>[2]> = {}) => a.draw(o, {expr, blink: blinkAt(t + (a.k.mesh.position.x * 3)), ...opts});
const closeUp = (c: Ctx, a: Actor, push: number, dist = 1.9, y = 1.55) => { const p = a.k.mesh.position; c.dof = 4; cam(c, [p.x, y + .05, p.z + dist - .25 * push], [p.x, y - .02, p.z], 40); };
/** both hands together in front of the chest at height k (0 = waist, 1 = chin) */
const hold = (k = .5, spread = 26) => (side: -1 | 1, S: P, g: {u: number; HH: number; chin: number}) =>
  [S, [S[0] + side * 30 * g.u, S[1] + .4 * g.HH], [300 + side * spread * g.u, g.chin + lerp(.95, .15, k) * g.HH]] as P[];



// ---------- the 17 pictures ----------
/** the white car driving in the right lane: road scrolls back at SPEED; returns the car + road */
const drive = (c: Ctx, o: {lanes?: number; glass?: number} = {}) => { const road = highway(c, o); const cr = car(c, 'cars/normalcar1', WHITE, o.glass ?? .88); c.scene.add(cr);
  const mod = camModule(); mod.position.set(WIND[0], WIND[1], WIND[2]); cr.add(mod); return {road, cr, mod}; };
const B: Record<number, (c: Ctx) => Upd> = {
  // 1 L01 "How does a Tesla steer itself down the highway?": frame 0 = extreme close-up of the windshield camera's three lenses (the
  //   hook text is the HTML overlay); the camera pulls back to reveal the white car cruising down the highway by "highway".
  1: c => { const {road, cr, mod} = drive(c, {glass: .3}); void cr;
    return (f, l, u) => { const t = l / FPS; road.move(t * SPEED); mod.lenses.forEach((ln, i) => { (ln.material as THREE.MeshStandardMaterial).emissiveIntensity = .25 + .35 * Math.max(0, Math.sin(t * 5 - i)); });
      const k = smooth(Math.min(1, u * 1.15)), p = [lerp(WIND[0] + .02, 2.4, k), lerp(WIND[1] + .03, 2.3, k), lerp(WIND[2] + .32, 8.5, k)], tg = [0, lerp(WIND[1], .8, k), lerp(WIND[2], 0, k)];
      c.dof = lerp(8, 1, k); cam(c, p, tg, 40); }; },
  // 2 L02 "There's no robot in the driver's seat": through the windshield, a robot sits at the wheel; on "no" it poofs away and
  //   there's the human driver behind it, who gives a little wave.
  2: c => { const {road, cr} = drive(c, {glass: .18}); interior(cr); const h = SIT(1.45);
    const d = actor(c, [SEAT[0], SEAT[1], SEAT[2]], h, 4, DRIVER), r = actor(c, [SEAT[0], SEAT[1] + .02, SEAT[2] + .12], h, 9, ROBOT); const no = T('L02', 1) + 3;
    const puff = Array.from({length: 10}, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(.08, 10, 8), new THREE.MeshStandardMaterial({color: '#f2f2f2', transparent: true})); m.layers.set(NOINK); c.scene.add(m); return {m, i}; });
    return (f, l, u) => { const t = l / FPS; road.move(t * SPEED); const gone = f >= no;
      r.k.mesh.visible = !gone; if (!gone) act(r, ROBOT, t, 'proud', {mode: 'sit', costume: antenna, armFront: true, armPose: onWheel});
      act(d, DRIVER, t, gone ? 'smile' : 'neutral', {mode: 'sit', armFront: true, armPose: (side, S, g) => side > 0 && gone ? [S, [S[0] + 40 * g.u, S[1] - .1 * g.HH], [S[0] + 36 * g.u, S[1] - (.55 + .08 * Math.sin(t * 14)) * g.HH]] as P[] : onWheel(side, S, g)});
      const e = (f - no) / FPS; puff.forEach(({m, i}) => { m.visible = e > 0 && e < .5; const a = i * .63; m.position.set(SEAT[0] + Math.cos(a) * .5 * e, 1.0 + Math.sin(a) * .4 * e, SEAT[2] + .3); (m.material as THREE.MeshStandardMaterial).opacity = 1 - e / .5; m.scale.setScalar(1 + 2 * e); });
      c.dof = 3; cam(c, [SEAT[0] - .05, 1.3, 2.1 - .15 * u], [SEAT[0], 1.08, SEAT[2]], 40); }; },
  // 3 L02 "...Just eight cameras, all the way around the car": top-down; the eight cameras light up one by one (three at the windshield,
  //   two in the side pillars, two in the front fenders, one at the back), each throwing its view cone, until they cover 360 degrees.
  3: c => { const {road, cr} = drive(c); void cr; const e8 = T('L02', 8), end = T('L02', 15);
    const CAMS: [number[], number, number, number][] = [[[0, 1.25, .5], 0, .35, 22], [[0, 1.25, .5], 0, 1.1, 9], [[0, 1.25, .5], 0, .6, 14],
      [[.95, 1.0, -.25], 1.2, 1.4, 9], [[-.95, 1.0, -.25], -1.2, 1.4, 9], [[1.0, .7, 1.35], 2.3, 1.2, 9], [[-1.0, .7, 1.35], -2.3, 1.2, 9], [[0, .8, -2.4], Math.PI, 1.6, 10]];
    const cones = CAMS.map(([p, dir, spread, len], i) => { const m = new THREE.Mesh(new THREE.CircleGeometry(len, 32, Math.PI / 2 - dir - spread / 2, spread),
      new THREE.MeshBasicMaterial({color: ['#3ad0ff', '#7ae0ff', '#5ab8ff'][i % 3], transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide}));
      m.rotation.x = -Math.PI / 2; m.position.set(p[0], .06 + i * .002, p[2]); m.layers.set(NOINK); c.scene.add(m);
      const dot = new THREE.Mesh(new THREE.SphereGeometry(.12, 12, 8), new THREE.MeshBasicMaterial({color: '#ffe04a'})); dot.position.set(p[0], 1.45, p[2]); dot.layers.set(NOINK); c.scene.add(dot); return {m, dot}; });
    const big = sheet(1.6, 1.6, 400, (g, w, h) => { text(g, '8', w / 2, h / 2 + 10, h * .9, '#ffd23a', 26); }); big.position.set(0, 1.6, 5.6); big.rotation.z = Math.PI; c.scene.add(big);
    return (f, l, u) => { const t = l / FPS; road.move(t * SPEED); const step = Math.max(2, (end - e8) / 8);
      cones.forEach(({m, dot}, i) => { const on = smooth((f - e8 - i * step) / 4); (m.material as THREE.MeshBasicMaterial).opacity = .32 * on; dot.visible = on > .01; dot.scale.setScalar(Math.max(.01, pop(f, e8 + i * step))); });
      big.visible = f >= e8; big.scale.setScalar(Math.max(.01, Math.min(1.2, pop(f, e8))));
      c.dof = 0; cam(c, [0, 17 - 1.5 * u, -1.5], [0, 0, .5], 40); }; },
  // 4 L03 "Newer ones don't even use radar": the front bumper close-up, a grey RADAR box sending out waves; on "radar" a red X slaps
  //   over it and it drops off the car.
  4: c => { const {road, cr} = drive(c); const rad = new THREE.Group(); rad.add(box(.34, .2, .08, std('#7a8088', .5, .3)));
    const lab = sheet(.3, .09, 300, (g, w, h) => { text(g, 'RADAR', w / 2, h / 2 + 2, h * .8, '#ffffff', 8); }, true); lab.position.z = .045; rad.add(lab); rad.position.set(0, .42, 2.5); cr.add(rad);
    const waves = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(.3, .015, 6, 32, Math.PI * .6), new THREE.MeshBasicMaterial({color: '#7ae0ff', transparent: true})); m.layers.set(NOINK); m.rotation.z = Math.PI * .2; cr.add(m); return m; });
    const x = sheet(.5, .5, 300, (g, w, h) => { g.strokeStyle = '#e8202a'; g.lineCap = 'round'; g.lineWidth = w * .16; g.beginPath(); g.moveTo(w * .15, h * .15); g.lineTo(w * .85, h * .85); g.moveTo(w * .85, h * .15); g.lineTo(w * .15, h * .85); g.stroke(); }, true);
    x.layers.set(NOINK); cr.add(x); const hit = T('L03', 5);
    return (f, l, u) => { const t = l / FPS; road.move(t * SPEED); const e = (f - hit - 10) / FPS;
      waves.forEach((m, i) => { const k = ((t * 1.4 + i / 3) % 1); m.visible = f < hit; m.position.set(0, .42, 2.6 + k * 1.2); m.scale.setScalar(.6 + k * 1.6); (m.material as THREE.MeshBasicMaterial).opacity = 1 - k; });
      x.visible = f >= hit; x.scale.setScalar(Math.max(.01, pop(f, hit))); x.position.set(0, .42, 2.6); x.visible = x.visible && e < .05;
      { const fall = e > 0 ? Math.min(.32, 4.9 * e * e) : 0; rad.position.set(0, .42 - fall, 2.5 - (e > 0 ? SPEED * .6 * e * e : 0)); rad.rotation.x = e > 0 ? Math.min(1.57, e * 6) : 0; }
      c.dof = 3; cam(c, [.5, .75, 4.4 - .15 * u], [0, .5, 2.4], 40); }; },
  // 5 L03 "Only cameras, like your eyes": the driver through the windshield, eyes darting left, right, then ahead.
  5: c => { const {road, cr} = drive(c, {glass: .15}); interior(cr); const d = actor(c, [SEAT[0], SEAT[1], SEAT[2]], SIT(1.45), 4, DRIVER);
    return (f, l, u) => { const t = l / FPS; road.move(t * SPEED); const lk = u < .3 ? -1 : u < .6 ? 1 : 0;
      act(d, DRIVER, t, 'neutral', {mode: 'sit', look: lk, armFront: true, armPose: onWheel}); c.dof = 3; cam(c, [SEAT[0], 1.3, 2.0 - .15 * u], [SEAT[0], 1.12, SEAT[2]], 40); }; },
  // 6 L04 "Every picture goes into a computer brain": camera pictures of the road fly in from all sides into a glowing chip, which
  //   brightens with each one.
  6: c => { const {chip, glow} = board(c); const pics = Array.from({length: 10}, (_, i) => { const p = roadPic(i); c.scene.add(p); return {p, i}; });
    return (f, l, u) => { const t = l / FPS; let n = 0; pics.forEach(({p, i}) => { const e = (t - i * .18) / .5, a = i * 2.4; p.visible = e > 0 && e < 1; if (e >= 1) n++;
        const k = smooth(Math.max(0, Math.min(1, e))); p.position.set(Math.cos(a) * 1.4 * (1 - k), .3 + .9 * (1 - k) + .05, Math.sin(a) * .9 * (1 - k)); p.scale.setScalar(1 - .85 * k); p.rotation.set(-Math.PI / 2, 0, a); });
      (glow.material as THREE.MeshBasicMaterial).opacity = .25 + .07 * n; chip.rotation.y = .05 * Math.sin(t);
      c.dof = 1; cam(c, [0, 1.6 - .1 * u, 1.5], [0, .1, 0], 40); }; },
  // 7 L04 "...called a neural network": above the chip, a network of dots and lines lights up left to right.
  7: c => { board(c); const net = sheet(1.2, .9, 900, () => {}, true); net.position.set(0, .75, 0); c.scene.add(net); const a0 = T('L04', 7), a1 = T('L04', 10) + 6;
    return (f, l, u) => { const k = Math.max(0, Math.min(1, (f - a0 + 6) / (a1 - a0))); net.redraw((g, w, h) => drawNet(g, w, h, k, l / FPS));
      c.dof = 1; cam(c, [0, .85, 1.75 - .1 * u], [0, .7, 0], 40); }; },
  // 8 L05 "It spots the lane lines, the signs, and the other cars": the car's own view down the road; the lane lines glow blue on "lane",
  //   a green box snaps round the speed sign on "signs", orange boxes round the cars ahead on "cars".
  8: c => { const road = highway(c); const cars = traffic(c, [['cars/normalcar2', null, 0, 26], ['cars/suv', null, LANE, 16], ['cars/taxi', null, LANE, 40]]);
    const fr = cars.map(({g}) => { const b = frame(2.3, 1.8, '#ff9a1a', .08); c.scene.add(b); const tg = tag('CAR', '#ff9a1a', 1.0); tg.rotation.y = Math.PI; c.scene.add(tg); return {g, b, tg}; });
    const sf = frame(1.0, 1.25, '#3ad06a', .07), stg = tag('SIGN', '#2aa04a', 1.0); stg.rotation.y = Math.PI; c.scene.add(sf, stg);
    const ln = T('L05', 3), sg = T('L05', 6), cs = T('L05', 10);
    return (f, l, u) => { const t = l / FPS, d = t * 11 + 19; road.move(d);   /* slower here so the speed sign stays in view */ { const k = f >= ln ? smooth((f - ln) / 4) : 0; road.lines.emissiveIntensity = 1.2 * k; road.lines.color.set('#f4f4f0').lerp(new THREE.Color('#3aa0ff'), k); }
      cars.forEach(({g, z}, i) => { g.position.z = z - t * 1.2 * (i + 1) * .5; });
      fr.forEach(({g, b, tg}) => { const on = f >= cs; b.visible = tg.visible = on; const s = Math.max(.01, Math.min(1.2, pop(f, cs))); b.position.set(g.position.x, .95, g.position.z - 2.2); b.scale.setScalar(s); tg.position.set(g.position.x + .65, 2.05, g.position.z - 2.2); tg.scale.setScalar(s); });
      const sp = road.sign.position; sf.visible = stg.visible = f >= sg; sf.position.set(sp.x, 2.2, sp.z + .1); stg.position.set(sp.x, 2.95, sp.z + .1); const ss = Math.max(.01, Math.min(1.2, pop(f, sg))); sf.scale.setScalar(ss); stg.scale.setScalar(ss);
      c.dof = 0; cam(c, [0, 1.3, 1.0], [-1.2, 1.2, 30], 50); }; },
  // 9 L05 "...and steers to stay in its lane": chase view; the car drifts toward the line, the line flashes, and on "steers" it eases back
  //   to the middle of its lane along a glowing blue path.
  9: c => { const {road, cr} = drive(c); const path = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 60), new THREE.MeshBasicMaterial({color: '#3aa0ff', transparent: true, opacity: .35, depthWrite: false}));
    path.rotation.x = -Math.PI / 2; path.position.set(0, .02, 30); path.layers.set(NOINK); c.scene.add(path); const st = T('L05', 12);
    return (f, l, u) => { const t = l / FPS; road.move(t * SPEED); const drift = f < st ? .75 * smooth((f - A(9)) / (st - A(9))) : .75 * (1 - smooth((f - st) / 14));
      const steer = f < st ? .06 : -.12 * Math.sin(Math.PI * Math.min(1, (f - st) / 14)); cr.position.x = drift; cr.rotation.y = steer;
      { const k = f < st && drift > .5 ? 1 : 0; road.lines.emissiveIntensity = 1.2 * k; road.lines.color.set(k ? '#ff5a3a' : '#f4f4f0'); } c.dof = 1; cam(c, [.3, 2.6, -7.5], [0, 1.0, 6], 40); void u; }; },
  // 10 L06 "And how did it learn?": the car rolls by and a big question mark pops up over it.
  10: c => { const {road} = drive(c); const q = sheet(1.4, 1.8, 400, (g, w, h) => { text(g, '?', w / 2, h / 2 + 10, h * .9, '#ffd23a', 24); }, true); q.position.set(0, 3.0, 0); c.scene.add(q); const at = A(10) + 5;
    return (f, l, u) => { const t = l / FPS; road.move(t * SPEED); q.visible = f >= at; q.scale.setScalar(Math.max(.01, pop(f, at))); q.rotation.z = .1 * Math.sin(t * 5);
      c.dof = 1; cam(c, [5.5, 2.2, 3.5 - .3 * u], [0, 1.4, 0], 40); }; },
  // 11 L06 "Hundreds of workers watched video clips": an office packed with workers at screens, all staring at road clips.
  11: c => { office(c); const ws: {a: Actor; o: Outfit}[] = []; for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { const o = WORKERS[(r * 4 + i) % WORKERS.length];
      const x = -2.1 + i * 1.4 + (r % 2) * .3, z = -r * 1.7; ws.push({a: actor(c, [x, 0, z], SIT(1.7), 40 + r * 4 + i, o), o}); const m = monitor(c, false); m.scale.setScalar(.7); m.position.set(x + .55, .62, z + .35); m.rotation.y = Math.PI - .7; }
    return (f, l, u) => { const t = l / FPS; ws.forEach(({a, o}, i) => act(a, o, t, i % 3 ? 'neutral' : 'dazed', {mode: 'sit', armFront: true, armPose: onWheel, headTilt: 3 * Math.sin(t * 2 + i)}));
      c.dof = 1; cam(c, [0, 2.9, 5.6 - .3 * u], [0, .7, -1.6], 40); }; },
  // 12 L06 "...and labeled every sign and car, by hand": one screen up close: the clip freezes; a cursor drags a green box round the stop
  //   sign on "sign", an orange box round the car on "car", and a hand-shaped cursor clicks on "hand".
  12: c => { office(c); const m = monitor(c, true); m.position.set(0, .9, 0); const sg = T('L06', 14), cr = T('L06', 16), hd = T('L06', 18);
    return (f, l, u) => { m.screen!.redraw((g, w, h) => drawLabel(g, w, h, f, sg, cr, hd)); c.dof = 2; cam(c, [0, .9, 1.45 - .08 * u], [0, .9, 0], 40); }; },
  // 13 L07 "Now it's trained on billions of miles from real Tesla drivers": high above a four-lane highway full of white cars; glowing
  //   data dots rise from every car; an odometer rolls up its digits.
  13: c => { const road = highway(c, {lanes: 4}); const cs = Array.from({length: 16}, (_, i) => { const lane = i % 4, k = Math.floor(i / 4), g = car(c, 'cars/normalcar1', WHITE); const z = -70 + k * 45 + lane * 11; g.position.set(lane * LANE, 0, z); c.scene.add(g); return {g, z, i: lane}; });
    const dots = Array.from({length: 60}, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(.18, 8, 6), new THREE.MeshBasicMaterial({color: '#7ae0ff'})); m.layers.set(NOINK); c.scene.add(m); return {m, i}; });
    const odo = sheet(9, 2.2, 1200, () => {}); odo.position.set(LANE * 1.5, 14, 6); odo.rotation.z = Math.PI; c.scene.add(odo);
    return (f, l, u) => { const t = l / FPS; road.move(t * SPEED); cs.forEach(({g, z, i}) => { g.position.z = ((((z + 70 - t * i * .9) % 180) + 180) % 180) - 70; });   // lane i drifts back at .9*i m/s; whole lane moves together
      dots.forEach(({m, i}) => { const src = cs[i % cs.length].g.position, e = (t * .9 + i / 60) % 1; m.position.set(src.x, 1.5 + e * 12, src.z); m.scale.setScalar(1 - e * .7); });
      odo.redraw((g, w, h) => drawOdo(g, w, h, Math.min(1, u * 1.3))); c.dof = 0; cam(c, [LANE * 1.5, 34 - 3 * u, -14], [LANE * 1.5, 0, 8], 40); }; },
  // 14 L08 "But you still have to watch the road": the driver through the windshield, both hands on the wheel, eyes on the road.
  14: c => { const {road, cr} = drive(c, {glass: .15}); interior(cr); const d = actor(c, [SEAT[0], SEAT[1], SEAT[2]], SIT(1.45), 4, DRIVER); const w = T('L08', 5);
    return (f, l, u) => { const t = l / FPS; road.move(t * SPEED); act(d, DRIVER, t, f < w ? 'neutral' : 'stern', {mode: 'sit', armFront: true, armPose: onWheel});
      c.dof = 3; cam(c, [SEAT[0] - .05, 1.3, 2.3 - .25 * u], [SEAT[0], 1.08, SEAT[2]], 40); }; },
  // 15 L08 "And a camera inside watches you, to make sure": what the cabin camera sees: the driver, lit by the cabin light; a red
  //   tracking box locks onto his face on "watches" with a blinking REC; on "you" he glances nervously into the lens.
  15: c => { const {road, cr} = drive(c, {glass: .15}); interior(cr); const d = actor(c, [SEAT[0], SEAT[1], SEAT[2]], SIT(1.45), 4, DRIVER);
    const lamp = new THREE.PointLight('#fff2dc', 5, 3, 1.2); lamp.position.set(0, 1.3, -.1); cr.add(lamp);
    const box3 = frame(.3, .28, '#ff2a2a', .012), rec = tag('REC', '#d81e1e', .16); c.scene.add(box3, rec); const wa = T('L08', 12), yu = T('L08', 13);
    return (f, l, u) => { const t = l / FPS; road.move(t * SPEED); const on = f >= wa, k = Math.max(.01, Math.min(1.15, pop(f, wa)));
      box3.visible = on; box3.position.set(SEAT[0], .88, SEAT[2] + .03); box3.scale.setScalar(on ? 1.6 - .6 * Math.min(1, k) : 1); box3.lookAt(0, 1.2, .18);
      rec.visible = on && Math.floor(l / 8) % 2 === 0; rec.position.set(SEAT[0] - .08, 1.06, SEAT[2] + .03); rec.lookAt(0, 1.2, .18);
      act(d, DRIVER, t, f < yu ? 'neutral' : 'nervous', {mode: 'sit', look: f >= yu ? -.7 : 0, armFront: true, armPose: onWheel});
      c.dof = 1; cam(c, [.0, 1.18, .22], [SEAT[0], .95, SEAT[2]], 62); void u; }; },
  // 16 L09 "So really, it's a car that watches you": in front of the car: dotted sight lines: the car's cameras watch the road, the
  //   driver watches the road, and the cabin camera watches the driver (red).
  16: c => { const {road, cr} = drive(c, {glass: .15}); interior(cr); const d = actor(c, [SEAT[0], SEAT[1], SEAT[2]], SIT(1.45), 4, DRIVER);
    const s1 = sight(c, '#3ad0ff'), s2 = sight(c, '#ffd23a'), s3 = sight(c, '#ff3a3a', 8);
    return (f, l, u) => { const t = l / FPS; road.move(t * SPEED); act(d, DRIVER, t, 'nervous', {mode: 'sit', look: -.4, armFront: true, armPose: onWheel});
      s1([WIND[0], WIND[1], WIND[2] + .1], [-.4, .2, 9], t, smooth(u * 3)); s2([SEAT[0], 1.15, SEAT[2] + .1], [.6, .2, 9], t, smooth(u * 3 - .3)); s3([0, 1.2, .18], [SEAT[0], 1.15, SEAT[2] + .1], t, smooth(u * 3 - .9));
      c.dof = 1; cam(c, [1.2, 2.5, 5.4 - .3 * u], [.15, 1.0, .2], 40); }; },
  // 17 L09 "...you watch it drive": the camera pushes back into the windshield camera's lenses: the same picture as frame 0 (loop).
  17: c => { const {road, mod} = drive(c, {glass: .3});
    return (f, l, u) => { const t = l / FPS; road.move(t * SPEED); mod.lenses.forEach((ln, i) => { (ln.material as THREE.MeshStandardMaterial).emissiveIntensity = .25 + .35 * Math.max(0, Math.sin(t * 5 - i)); });
      const k = 1 - smooth(Math.min(1, u * 1.1)), p = [lerp(WIND[0] + .02, 2.4, k), lerp(WIND[1] + .03, 2.3, k), lerp(WIND[2] + .32, 8.5, k)], tg = [0, lerp(WIND[1], .8, k), lerp(WIND[2], 0, k)];
      c.dof = lerp(8, 1, k); cam(c, p, tg, 40); }; },
};

// ---------- props for the brain / office pictures ----------
/** a dark circuit board with a big chip in the middle (glow = its light halo) */
const board = (c: Ctx) => { lightRig(c.renderer, c.scene, c.env, {night: true}); const s = c.scene; s.background = new THREE.Color('#0e1216');
  const pcb = sheet(4, 4, 1024, (g, w, h) => { g.fillStyle = '#0f3a2a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9a24a'; g.lineWidth = 4;
    for (let i = 0; i < 60; i++) { const x = rnd(i, 1) * w, y = rnd(i, 2) * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd(i, 3) > .5 ? 1 : 0) * 120, y + (rnd(i, 3) > .5 ? 0 : 1) * 120); g.stroke(); g.beginPath(); g.arc(x, y, 6, 0, 7); g.fillStyle = '#c9a24a'; g.fill(); } });
  s.add(pcb); const chip = box(.5, .06, .5, std('#1a1c20', .4, .2), [0, .03, 0]); s.add(chip);
  for (let i = 0; i < 8; i++) for (const sd of [-1, 1]) { s.add(box(.03, .01, .08, std('#d8b860', .3, .8), [-.21 + i * .06, .005, sd * .29])); s.add(box(.08, .01, .03, std('#d8b860', .3, .8), [sd * .29, .005, -.21 + i * .06])); }
  const top = sheet(.4, .4, 400, (g, w, h) => { g.fillStyle = '#22252a'; g.fillRect(0, 0, w, h); text(g, 'AI', w / 2, h / 2 + 6, h * .45, '#7ae0ff'); }); top.position.y = .062; s.add(top);
  const glow = new THREE.Mesh(new THREE.CircleGeometry(.9, 40), new THREE.MeshBasicMaterial({color: '#3aa0ff', transparent: true, opacity: .3, depthWrite: false})); glow.rotation.x = -Math.PI / 2; glow.position.y = .01; glow.layers.set(NOINK); s.add(glow);
  const key = new THREE.PointLight('#9fd0ff', 6, 6); key.position.set(0, 1.5, 1); s.add(key); return {chip, glow}; };
/** a small photo of the road (a camera frame) */
const roadPic = (i: number) => sheet(.42, .3, 300, (g, w, h) => { g.fillStyle = ['#9fc4e8', '#b9d3e8', '#f2c48a'][i % 3]; g.fillRect(0, 0, w, h * .5); g.fillStyle = '#5b7a32'; g.fillRect(0, h * .5, w, h * .5);
  g.fillStyle = '#3a3c40'; g.beginPath(); g.moveTo(w * .42, h * .5); g.lineTo(w * .58, h * .5); g.lineTo(w * .95, h); g.lineTo(w * .05, h); g.fill(); g.fillStyle = '#f4f4f0'; g.fillRect(w * .495, h * .6, w * .01, h * .1); g.fillRect(w * .49, h * .8, w * .02, h * .12);
  if (i % 2) { g.fillStyle = '#c8202a'; g.fillRect(w * .52, h * .66, w * .1, h * .1); } g.strokeStyle = '#ffffff'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10); });
/** neural network diagram: 4 columns of nodes, lit up to fraction k from the left */
const drawNet = (g: CanvasRenderingContext2D, w: number, h: number, k: number, t: number) => { const cols = [4, 6, 6, 3], X = (i: number) => w * (.12 + i * .25), Y = (i: number, n: number) => h * (.5 + (i - (n - 1) / 2) * .14);
  for (let a = 0; a < 3; a++) for (let i = 0; i < cols[a]; i++) for (let j = 0; j < cols[a + 1]; j++) { const lit = k * 4 > a + .5; g.strokeStyle = lit ? `rgba(122,224,255,${.35 + .3 * Math.sin(t * 6 + i + j)})` : 'rgba(255,255,255,.12)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(X(a), Y(i, cols[a])); g.lineTo(X(a + 1), Y(j, cols[a + 1])); g.stroke(); }
  cols.forEach((n, a) => { for (let i = 0; i < n; i++) { const lit = k * 4 > a; g.beginPath(); g.arc(X(a), Y(i, n), 22, 0, 7); g.fillStyle = lit ? '#7ae0ff' : '#3a4048'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#0e1216'; g.stroke(); } }); };
/** an office: plain floor, cream wall */
const office = (c: Ctx) => { lightRig(c.renderer, c.scene, c.env); const s = c.scene; s.background = new THREE.Color('#2a2224'); s.fog = null;
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), std('#8a8c90', .9)); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; s.add(fl);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(30, 8), std('#e8dcc0', .9)); wall.position.set(0, 4, -5); wall.receiveShadow = true; s.add(wall);
  const sunIn = new THREE.DirectionalLight('#fff4e0', 1.6); sunIn.position.set(-2, 6, 6); sunIn.castShadow = true; s.add(sunIn); };
/** a desk monitor; front = true faces the camera (+z) with a drawable screen, else its back faces the camera */
const monitor = (c: Ctx, front: boolean) => { const g = new THREE.Group(); g.add(box(.62, .4, .04, std('#1a1c20', .5)), box(.06, .2, .06, std('#2a2c30', .5), [0, -.28, 0]), box(.9, .04, .5, std('#b08a5a', .7), [0, -.4, .1]));
  let screen: ReturnType<typeof sheet> | null = null; if (front) { screen = sheet(.56, .34, 900, () => {}, true); screen.position.z = .022; (screen as THREE.Mesh).material = new THREE.MeshBasicMaterial({map: (screen.material as THREE.MeshStandardMaterial).map}); screen.layers.set(NOINK); g.add(screen); } else g.rotation.y = Math.PI;
  c.scene.add(shadows(g)); return Object.assign(g, {screen}); };
/** the labelling screen: a road frame; boxes drawn round the stop sign (sign) and the car (car); a hand cursor clicks (hand) */
const drawLabel = (g: CanvasRenderingContext2D, w: number, h: number, f: number, sg: number, cr: number, hd: number) => {
  g.fillStyle = '#9fc4e8'; g.fillRect(0, 0, w, h * .48); g.fillStyle = '#5b7a32'; g.fillRect(0, h * .48, w, h * .52);
  g.fillStyle = '#3a3c40'; g.beginPath(); g.moveTo(w * .44, h * .48); g.lineTo(w * .56, h * .48); g.lineTo(w * .9, h); g.lineTo(w * .1, h); g.fill();
  g.fillStyle = '#f4f4f0'; for (const y of [.55, .66, .8]) g.fillRect(w * .496, h * y, w * .008 * (1 + y), h * .06);
  // stop sign (octagon) on a post at the right
  g.fillStyle = '#9aa0a8'; g.fillRect(w * .79, h * .38, w * .01, h * .3); g.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; g.lineTo(w * .795 + Math.cos(a) * h * .085, h * .33 + Math.sin(a) * h * .085); }
  g.closePath(); g.fillStyle = '#c8202a'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#ffffff'; g.stroke(); text(g, 'STOP', w * .795, h * .335, h * .05, '#ffffff');
  // a car ahead
  g.fillStyle = '#4a6aa8'; g.fillRect(w * .4, h * .62, w * .14, h * .1); g.fillRect(w * .42, h * .56, w * .1, h * .07); g.fillStyle = '#c8202a'; g.fillRect(w * .405, h * .65, w * .02, h * .02); g.fillRect(w * .515, h * .65, w * .02, h * .02);
  g.fillStyle = '#111'; g.fillRect(w * .41, h * .72, w * .03, h * .03); g.fillRect(w * .5, h * .72, w * .03, h * .03);
  const bx = (x0: number, y0: number, x1: number, y1: number, k: number, col: string, lab: string) => { if (k <= 0) return; g.strokeStyle = col; g.lineWidth = 8;
    g.strokeRect(x0, y0, (x1 - x0) * k, (y1 - y0) * k); if (k >= 1) { g.fillStyle = col; g.fillRect(x0, y0 - h * .07, w * .16, h * .065); text(g, lab, x0 + w * .08, y0 - h * .037, h * .05, '#ffffff'); } };
  const ks = Math.min(1, Math.max(0, (f - sg + 4) / 6)), kc = Math.min(1, Math.max(0, (f - cr + 4) / 6));
  bx(w * .7, h * .22, w * .89, h * .45, ks, '#2aa04a', 'SIGN'); bx(w * .38, h * .52, w * .56, h * .77, kc, '#ff8a1a', 'CAR');
  // cursor: an arrow while drawing, then a pointing hand that clicks
  const cx = f < cr - 4 ? lerp(w * .7, w * .89, ks) : f < hd - 4 ? lerp(w * .38, w * .56, kc) : w * .6, cy = f < cr - 4 ? lerp(h * .22, h * .45, ks) : f < hd - 4 ? lerp(h * .52, h * .77, kc) : h * .82;
  g.save(); g.translate(cx, cy); if (f < hd - 4) { g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 46); g.lineTo(12, 36); g.lineTo(22, 58); g.lineTo(30, 54); g.lineTo(20, 33); g.lineTo(36, 33); g.closePath(); g.fillStyle = '#ffffff'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#111'; g.stroke(); }
  else { const pr = f >= hd && f < hd + 5 ? .85 : 1; g.scale(pr * 1.6, pr * 1.6); g.fillStyle = '#ffffff'; g.strokeStyle = '#111'; g.lineWidth = 3; g.beginPath(); g.roundRect(-4, 0, 9, 30, 4); g.fill(); g.stroke();
    g.beginPath(); g.roundRect(-6, 18, 34, 30, 8); g.fill(); g.stroke(); for (const x of [7, 15, 23]) { g.beginPath(); g.moveTo(x, 20); g.lineTo(x, 30); g.stroke(); }
    if (f >= hd) { g.strokeStyle = '#ffd23a'; g.lineWidth = 3; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * .5; g.beginPath(); g.moveTo(Math.cos(a) * 12, Math.sin(a) * 12 - 4); g.lineTo(Math.cos(a) * 24, Math.sin(a) * 24 - 4); g.stroke(); } } }
  g.restore(); g.strokeStyle = '#111'; g.lineWidth = 14; g.strokeRect(0, 0, w, h); };
/** an odometer: "BILLIONS OF MILES" + a digit row rolling up with k */
const drawOdo = (g: CanvasRenderingContext2D, w: number, h: number, k: number) => { g.fillStyle = '#111317'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9a24a'; g.lineWidth = 16; g.strokeRect(8, 8, w - 16, h - 16);
  const v = Math.floor(lerp(1, 9.99e9, k * k)).toString().padStart(10, '0'); const cw = w * .07;
  for (let i = 0; i < 10; i++) { const x = w * .5 + (i - 4.5) * cw * 1.08; g.fillStyle = i < 1 ? '#e8e2d0' : '#f4f0e4'; g.fillRect(x - cw / 2, h * .1, cw, h * .48); text(g, v[i], x, h * .35, h * .38, '#111'); }
  text(g, 'BILLIONS OF MILES', w / 2, h * .8, h * .22, '#ffd23a'); };
const placeholder = (c: Ctx): Upd => { drive(c); return () => cam(c, [3, 2, 6], [0, 1, 0], 40); };

const captionAt = (t: number) => { // groups of <= 3 words within a line, shown while spoken; active = the word being said
  const idx = W.findIndex(w => t >= w.start - .05 && t < w.end + .25); if (idx < 0) return {words: [] as string[], active: -1};
  const first = W.findIndex(w => w.line === W[idx].line), g = first + Math.floor((idx - first) / 3) * 3;
  const grp = W.slice(g, g + 3).filter(w => w.line === W[idx].line);
  const active = grp.findIndex(w => t >= w.start - .03 && t < w.end + .08);
  return {words: grp.map(w => w.word.replace(/\.\.\.|[.,!?:]/g, '')), active};
};

export const TeslaShort: React.FC = () => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const [st, setSt] = useState<{lib: Lib; env: THREE.DataTexture} | null>(null);
  const [handle] = useState(() => delayRender('assets'));
  useLayoutEffect(() => { const ld = new GLTFLoader();
    Promise.all([Promise.all(IDS.map(id => ld.loadAsync(staticFile(`${id}.glb`)).then(g => [id, g.scene] as const))), new RGBELoader().loadAsync(staticFile('meadow_2.hdr')),
      document.fonts.load('120px LilitaOneLocal').catch(() => null)])
      .then(([a, env]) => { setSt({lib: Object.fromEntries(a), env}); continueRender(handle); }).catch(e => { console.error(e); continueRender(handle); }); }, [handle]);
  const S = useRef<{renderer?: THREE.WebGLRenderer; pic?: number; scene?: THREE.Scene; camera?: THREE.PerspectiveCamera; composer?: EffectComposer; lens?: LensBlur; upd?: Upd; ctx?: Ctx}>({});
  useLayoutEffect(() => () => { S.current.composer?.dispose(); S.current.renderer?.dispose(); }, []);
  useLayoutEffect(() => {
    if (!st) return; const R = S.current;
    if (!R.renderer) { R.renderer = new THREE.WebGLRenderer({canvas: canvas.current!, antialias: false, preserveDrawingBuffer: true}); R.renderer.setSize(width, height, false); }
    const shot = shotAt(frame);
    if (R.pic !== shot.pic) {
      R.composer?.dispose();
      const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, width / height, .01, 3000); camera.layers.enable(NOINK);
      const ctx: Ctx = {L: st.lib, scene, camera, env: st.env, renderer: R.renderer, look: [0, 0, 0], dof: 0};
      R.upd = (B[shot.pic] ?? placeholder)(ctx);
      const {composer, lens} = makePost(R.renderer, scene, camera, width, height);
      Object.assign(R, {pic: shot.pic, scene, camera, composer, lens, ctx});
    }
    const local = frame - shot.a;
    R.upd!(frame, local, local / Math.max(1, shot.b - shot.a - 1));
    R.lens!.focus = R.camera!.position.distanceTo(new THREE.Vector3(...R.ctx!.look)); R.lens!.cInf = R.ctx!.dof;
    R.camera!.updateMatrixWorld(); R.scene!.updateMatrixWorld(true); faceCards(R.scene!, R.camera!);
    R.composer!.render();
  }, [frame, width, height, st]);
  const cap = captionAt(frame / FPS), capText = cap.words.join(' ');
  const hook = frame < A(2);   // the on-screen question: full size from frame 0 (no fade-in), gone when picture 2 starts
  return <AbsoluteFill>
    <canvas ref={canvas} style={{width: '100%', height: '100%', display: 'block'}} />
    {hook && <AbsoluteFill style={{alignItems: 'center', paddingTop: '12%'}}><div style={{transform: `scale(${width / 1080 * (1 + .025 * Math.sin(frame * .3))})`, transformOrigin: '50% 0',
      fontFamily: FONT, fontSize: 108, lineHeight: 1.02, color: '#ffffff', WebkitTextStroke: '15px #111', paintOrder: 'stroke fill', textAlign: 'center', textShadow: '0 9px 0 rgba(0,0,0,.35)'}}>
      HOW DOES A<br /><span style={{color: '#ffd23a'}}>TESLA SEE?</span></div></AbsoluteFill>}
    <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: CAPTION_BOTTOM}}><div style={{transform: `scale(${width / 1080})`, transformOrigin: '50% 100%', display: 'flex', justifyContent: 'center', width: '100%'}}><div style={captionCss(capText)}>
      {cap.words.map((w, i) => <span key={i} style={i === cap.active ? {...captionWord, ...captionActive} : captionWord}>{w}</span>)}</div></div></AbsoluteFill>
  </AbsoluteFill>;
};
export {INK};
