// Why Farmers Feed Their Cows Magnets (script v7). Same farm and cast as orange-freeze; cows are 2D cards (src/cow.ts).
// (header kept from orange-freeze:) (script v2, owner-approved 2026-12-01). 27 pictures on voice B, ~65 s.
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
import {drops} from './kit/water';
import {cowCard, cowFront, cowSide, DAISY, HOLSTEIN, type Coat, type CowExpr, type CowOpts} from './cow';
import words from '../../voice/words.json';

export const COW_FRAMES = TOTAL;
loadCaptionFont(staticFile('lib/fonts/LilitaOne.woff2'));
type Word = {word: string; line: string; start: number; end: number};
const W = words as Word[];
const T = (line: string, i = 0) => Math.round(tw(line, i) * FPS);
const A = (pic: number) => SHOTS.find(s => s.pic === pic)!.a;
const FONT = 'LilitaOneLocal, Arial Black, sans-serif';
const CAPTION_MID = '35%';   // LEARNINGS: captions at mid-height, clear of YouTube's title bar and buttons

const IDS = ['of/red-barn', 'of/farmhouse-porch', 'of/split-rail-fence', 'of/horizon-ring', 'of/farm-props', 'cm/pasture-ground', 'cm/old-plank-fence', 'cm/hay-and-trough', 'cm/vet-props'];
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
const model = (k: string, p: number[] = [0, 0, 0], ry = 0) => { const o = shadows(LIB[k].clone(true)); o.position.set(p[0], p[1], p[2]); o.rotation.y = ry;
  if (k === 'orange-tree') o.traverse(m => { if (/^orange_\d+$/.test(m.name)) { m.scale.setScalar(1.8); m.traverse(q => { const qm = q as THREE.Mesh; if (qm.isMesh) {
    const mt = (qm.material as THREE.MeshStandardMaterial).clone(); mt.color.copy(ORANGE_COL); mt.emissive.set('#ff6a00'); mt.emissiveIntensity = .22; qm.material = mt; } }); } });
  return o; };
/** one node of a library model, re-centred on x/z with its bottom at y = 0 */
const part = (k: string, name: string) => { const src = N(LIB[k], name)!, o = src.clone(true); o.position.set(0, 0, 0); o.updateMatrixWorld(true);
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

// ---------- the farm, pasture side: the farmer's field x < 0, the neighbour's x > 0, the split-rail fence on x = 0 ----------
type Mood = 'day' | 'night' | 'dusk';
const SKY: Record<Mood, [string, string, string]> = {day: ['#5fa8ea', '#cfe6f7', '#d9e8f0'], night: ['#03060f', '#121c33', '#0d1424'], dusk: ['#3d5a9c', '#f6a45c', '#e9a070']};
const skyDome = (s: THREE.Scene, m: Mood) => { const [top, hor] = SKY[m], t = canvasTex(8, 256, g => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, top); gr.addColorStop(.52, hor); gr.addColorStop(1, hor); g.fillStyle = gr; g.fillRect(0, 0, 8, 256); }).t;
  const d = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.MeshBasicMaterial({map: t, side: THREE.BackSide, fog: false, toneMapped: false})); d.layers.set(NOINK); s.add(d); };
type Farm = {rig: Rig; hay: THREE.Group; trough: THREE.Group; old: THREE.Group[]};
const HAY_AT = V(-1.6, 0, 3.2), TROUGH_AT = V(3.2, 0, 1.2), OLD_Z = 7.5;
const farm = (c: Ctx, m: Mood): Farm => { const s = c.scene, night = m === 'night', rig = lightRig(c.renderer, s, c.env, {night}); skyDome(s, m);
  s.background = new THREE.Color(SKY[m][1]); s.fog = new THREE.Fog(SKY[m][2], 60, 420);
  if (night) { rig.hemi.color.set('#5a6f9c'); rig.hemi.intensity = .55; const moon = new THREE.DirectionalLight('#9fb8ff', 1.2); moon.position.set(-8, 14, -6); s.add(moon, moon.target); s.environmentIntensity = .25; }
  for (const gx of [-24, 0, 24]) for (const gz of [-24, 0, 24]) s.add(model('cm/pasture-ground', [gx, 0, gz]));
  s.add(model('of/horizon-ring'));
  for (let z = -9; z <= 24; z += 3) s.add(model('of/split-rail-fence', [0, 0, z + 1.5], Math.PI / 2));
  s.add(model('of/red-barn', [-9, 0, 17]), model('of/farmhouse-porch', [14, 0, 22]));
  const old: THREE.Group[] = []; for (let i = 0; i < 4; i++) { const f = model('cm/old-plank-fence', [-10.5 + i * 3, 0, OLD_Z]); s.add(f); old.push(f); }
  const hay = part('cm/hay-and-trough', 'hay_pile'); hay.position.copy(HAY_AT); s.add(hay);
  const trough = part('cm/hay-and-trough', 'feed_trough'); trough.position.copy(TROUGH_AT); trough.rotation.y = Math.PI / 2; s.add(trough);
  return {rig, hay, trough, old}; };
/** plain warm studio set for the diagram shots (the SVG overlay draws the diagram) */
const studio = (c: Ctx) => { lightRig(c.renderer, c.scene, c.env); c.scene.background = new THREE.Color('#f3e3c4'); c.scene.fog = null; };

// ---------- cows (2D cards, src/cow.ts) ----------
type Cow = {k: Card; coat: Coat; side: boolean; cur?: CowExpr; at: number};
const cow = (c: Ctx, at: THREE.Vector3, coat: Coat, side = true, faceLeft = false): Cow => { const k = cowCard(side); k.mesh.position.copy(at); k.mesh.userData.flip = faceLeft; c.scene.add(k.mesh);
  const w: Cow = {k, coat, side, at: -9}; drawCow(w, 'content', 0); return w; };
const drawCow = (w: Cow, e: CowExpr, t: number, o: CowOpts = {}) => { w.k.draw((p: Pen) => (w.side ? cowSide : cowFront)(p, w.coat, {expr: e, time: t, blink: (t + w.coat.seed) % 3.7 < .12 ? 1 : 0, ...o})); };
/** world point of a cow-card canvas point (side canvas 1400 wide, front 800) */
const cowPoint = (c: Ctx, w: Cow, px: number, py: number) => { const m = w.k.mesh, dw = w.side ? 1400 : 800, cp = c.camera.position, yaw = Math.atan2(cp.x - m.position.x, cp.z - m.position.z) + (m.userData.flip ? Math.PI : 0);
  const lx = (px / dw - .5) * m.scale.x, ly = (.975 - py / 1000) * m.scale.y; return new THREE.Vector3(m.position.x + lx * Math.cos(yaw), m.position.y + ly, m.position.z - lx * Math.sin(yaw)); };
/** side-view mouth (cow facing screen-right, head not dropped) */
const MOUTH_SIDE: [number, number] = [1235, 540];

// ---------- cast ----------
const GROWER = refStyle({jacket: '#c8463a', pants: '#3b5b8a', boots: '#5a3b2a', hat: 'straw', cap: '#ecc565', belt: '#b5452f', buttons: '#f1e6cf'});
const NEIGHBOR = refStyle({jacket: '#2f7a55', pants: '#4a4a52', boots: '#2a2a2a', hat: 'cap', cap: '#1f4e9a', buttons: '#e8e0c8'});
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

// ---------- cast ----------
const VET = refStyle({jacket: '#f4f4f0', pants: '#3b4a63', boots: '#2a2a2a', hat: 'hair', hair: '#6b5a48', buttons: '#9aa3ad'});
const FARMER_AT = V(-1.2, 0, -2.6), DAISY_AT = V(-3.2, 0, -2.4), NB_AT = V(.75, 0, -3.4), NCOW_AT = V(3.4, 0, -1.6);

// ---------- the 17 pictures ----------
const B: Record<number, (c: Ctx) => Upd> = {
  // 1 L01 "A farmer fed his cow a magnet.": FRAME 0, close: the farmer slides a balling-gun tube into Daisy's mouth; the
  //   magnet pops out of the tube into her mouth on "magnet"; she blinks and gulps. Already moving on frame 0.
  1: c => { farm(c, 'day'); const d = cow(c, DAISY_AT, DAISY, true, true), g = actor(c, V(-1.45, 0, -2.75), 1.75, 3), gun = part('cm/vet-props', 'balling-gun'), mag = part('cm/vet-props', 'cow-magnet');
    mag.scale.setScalar(2.2); gun.scale.setScalar(1.5); c.scene.add(gun, mag); const plunger = N(gun, 'plunger')!, p0 = plunger.position.x, pop1 = T('L01', 6);
    return (f, l) => { const t = l / FPS, gulp = f > pop1 + 8; drawCow(d, gulp ? 'blink' : 'open', t, {mouth: gulp ? 0 : .7, chew: gulp ? t * 2.2 : 0});
      act(g, GROWER, t, f < pop1 ? 'determined' : 'content', {armFront: true, armPose: reach(g, -.15, 1), look: -.6});
      const hand = toCam(c, cardPoint(c, g, g.hand.x, g.hand.y), .05), mouth = toCam(c, cowPoint(c, d, MOUTH_SIDE[0], MOUTH_SIDE[1]), .05);
      const dir = mouth.clone().sub(hand).normalize(), k = smooth(clamp01((f - pop1 + 14) / 14));
      gun.position.copy(hand).addScaledVector(dir, -.05); gun.lookAt(mouth); gun.rotateY(-Math.PI / 2); plunger.position.x = p0 + .25 * k;
      mag.visible = f < pop1 + 6; mag.position.copy(hand.clone().lerp(mouth, .35 + .65 * k)); mag.lookAt(mouth); mag.rotateY(Math.PI / 2);
      c.dof = 4; cam(c, [lerp(-1.95, -2.05, t / 2), 1.25, -6.3], [-2.0, 1.0, -2.5], 40); }; },
  // 2 L02 "His neighbor stares over the fence. 'You're gonna kill that cow.'": horrified, pointing, mouth moving on the quote
  2: c => { farm(c, 'day'); const n = actor(c, NB_AT, 1.78, 7, NEIGHBOR); return (f, l) => { const t = l / FPS, sec = f / FPS;
      act(n, NEIGHBOR, t, f >= T('L02', 8) ? 'shock' : 'suspicious', {armFront: true, armPose: point, look: -.5, talk: talkAt(sec, 'L02', 6, 10)});
      c.dof = 4; cam(c, [1.15, 1.6, lerp(-6.4, -5.6, smooth(t / 2.5))], [.75, 1.4, -3.4], 40); }; },
  // 3 L03 "Then a storm rips the old barn fence apart.": night storm, lightning, planks torn off and flying
  3: c => { const F = farm(c, 'night'), rain = drops(c.scene, 420, .02); const planks = F.old.flatMap(f => ['plank_0', 'plank_1', 'plank_2'].map(n => N(f, n)!));
    planks.forEach((p, i) => { p.userData.p0 = p.position.clone(); p.userData.i = i; });
    return (f, l) => { const t = l / FPS; rain(V(-4, 9, OLD_Z + 2), V(5, -2, 2), t, .9, 1.4);
      planks.forEach(p => { const i = p.userData.i, go = clamp01((t - .3 - (i % 6) * .12) / 1.2); p.position.copy(p.userData.p0).add(V(go * (3 + i % 3), go * (1.5 + (i % 4) * .4) - go * go * 2.2, -go * 2));
        p.rotation.set(go * (2 + i % 3), go * 1.5, go * (3 + i % 2)); });
      const flash = (t > .35 && t < .45) || (t > 1.1 && t < 1.16); F.rig.hemi.intensity = flash ? 3 : .55;
      c.dof = 0; cam(c, [-.7 + .05 * Math.sin(t * 40), 1.3, OLD_Z + 5.5], [-3.0, 1.3, OLD_Z], 50); }; },
  // 4 L03 "Nails and wire scatter all through the hay.": close on the hay pile, rusty nails and wire tumble in
  4: c => { farm(c, 'day'); const bits = ['nail_0', 'nail_1', 'nail_2', 'nail_3', 'nail_4', 'nail_5', 'wire_0', 'wire_1'].map((n, i) => { const b = part('cm/vet-props', n); b.scale.setScalar(2.4); c.scene.add(b); return {b, i}; });
    return (f, l) => { const t = l / FPS; bits.forEach(({b, i}) => { const t0 = .1 + i * .17, k = clamp01((t - t0) / .45), x = HAY_AT.x - .8 + (i % 4) * .5, z = HAY_AT.z - .9 + Math.floor(i / 4) * .45;
        b.position.set(x, lerp(2.6, .62 + (i % 3) * .12, k * k), z); b.rotation.set(t * 3 * (1 - k) + i, i * .7, t * 2 * (1 - k)); });
      c.dof = 3; cam(c, [HAY_AT.x - .2, 2.3, HAY_AT.z - 2.6], [HAY_AT.x, .7, HAY_AT.z - .4], 42); }; },
  // 5 L04 "A week later, the neighbor's cow won't eat.": she turns away from a full trough
  5: c => { const F = farm(c, 'day'), w = cow(c, NCOW_AT, HOLSTEIN); F.trough.position.set(NCOW_AT.x - 1.0, 0, NCOW_AT.z - .45); F.trough.rotation.y = 0;
    return (f, l) => { const t = l / FPS; drawCow(w, 'worried', t, {look: -.8});
      c.dof = 2; cam(c, [3.0, 1.4, -8.6], [3.0, .85, -1.6], 40); }; },
  // 6 L04 "She stands with her elbows out, grunting with every breath.": front view, legs splayed, breath puffs
  6: c => { farm(c, 'day'); const w = cow(c, NCOW_AT, HOLSTEIN, false); return (f, l) => { const t = l / FPS; drawCow(w, 'sick', t, {elbows: smooth(clamp01(t / .8))});
      w.k.mesh.position.y = .01 * Math.abs(Math.sin(t * 4)); c.dof = 3; cam(c, [3.4, 1.0, -4.6], [3.4, .95, -1.6], 40); }; },
  // 7 L05 "The vet finds a nail stabbing through her stomach, inches from her heart.": SVG cutaway (overlay)
  7: c => { studio(c); return () => cam(c, [0, 1, -3], [0, 1, 0], 40); },
  // 8 L06 "Meanwhile, the cow with the magnet? Chewing away like nothing happened.": Daisy chewing hay, content
  8: c => { farm(c, 'day'); const d = cow(c, HAY_AT.clone().add(V(-.4, 0, -1.6)), DAISY); return (f, l) => { const t = l / FPS; drawCow(d, 'chew', t);
      c.dof = 3; cam(c, [HAY_AT.x - 1.0, 1.2, HAY_AT.z - 4.6], [HAY_AT.x - 1.2, 1.05, HAY_AT.z - 1.6], 40); }; },
  // 9 L07 "So the vet X-rays her too.": the vet holds the X-ray plate to Daisy's side; flash
  9: c => { farm(c, 'day'); const d = cow(c, DAISY_AT, DAISY), v = actor(c, DAISY_AT.clone().add(V(.75, 0, -.6)), 1.72, 11, VET), plate = part('cm/vet-props', 'xray-plate'); plate.scale.setScalar(1.25); c.scene.add(plate);
    return (f, l) => { const t = l / FPS; drawCow(d, t > .9 ? 'shock' : 'content', t); act(v, VET, t, 'determined', {armFront: true, armPose: reach(v, -.25, 1)});
      plate.position.copy(toCam(c, cardPoint(c, v, v.hand.x, v.hand.y), .08)).add(V(0, -.4, 0)); c.dof = 2; cam(c, [-3.15, 1.3, -8.6], [-3.15, .95, -2.4], 40); }; },
  // 10 L07 "Inside her stomach: three nails and a twist of wire, all stuck to the magnet.": the X-ray (SVG overlay)
  10: c => { studio(c); return () => cam(c, [0, 1, -3], [0, 1, 0], 40); },
  // 11-13 L08-L09: the stomach cutaway diagrams (SVG overlay)
  11: c => { studio(c); return () => cam(c, [0, 1, -3], [0, 1, 0], 40); },
  12: c => { studio(c); return () => cam(c, [0, 1, -3], [0, 1, 0], 40); },
  13: c => { studio(c); return () => cam(c, [0, 1, -3], [0, 1, 0], 40); },
  // 14 L10 "Farmers really do this.": the farmer at the fence with happy Daisy, a box of magnets on the post
  14: c => { farm(c, 'day'); const d = cow(c, V(-2.6, 0, -1.4), DAISY), g = actor(c, V(-.9, 0, -2.6), 1.75, 3), box = part('cm/vet-props', 'magnet-box'); box.scale.setScalar(2.2); box.position.set(-.05, 1.12, -2.9); c.scene.add(box);
    return (f, l) => { const t = l / FPS; drawCow(d, 'happy', t); act(g, GROWER, t, 'content', {armFront: true, armPose: armsUp(t * .2)}); c.dof = 2; cam(c, [-.9, 1.5, -6.6], [-1.4, 1.1, -2.2], 44); }; },
  // 15 L10 "more than half the cows checked had metal in their stomach": the herd chart (SVG overlay)
  15: c => { studio(c); return () => cam(c, [0, 1, -3], [0, 1, 0], 40); },
  // 16 L11 "And the neighbor finally bought magnets,": sheepish, holding a box of magnets
  16: c => { farm(c, 'day'); const n = actor(c, NB_AT, 1.78, 7, NEIGHBOR), box = part('cm/vet-props', 'magnet-box'); box.scale.setScalar(2.4); c.scene.add(box);
    return (f, l) => { const t = l / FPS; act(n, NEIGHBOR, t, 'sheepish', {armFront: true, armPose: reach(n, .55, .2)}); box.position.copy(toCam(c, cardPoint(c, n, n.hand.x, n.hand.y), .06)).add(V(0, -.05, 0));
      c.dof = 3; cam(c, [1.0, 1.55, -5.4], [.8, 1.3, -3.4], 40); }; },
  // 17 L11 "saving his cows." + tail: the fadeaway: he leans back on one leg and lobs the magnet in a high arc into his
  //   cow's open mouth. Swish. The farmer slow-claps across the fence. (A pose only: no real player named or drawn.)
  17: c => { farm(c, 'day'); const n = actor(c, V(4.0, 0, -2.6), 1.78, 7, NEIGHBOR), w = cow(c, V(1.55, 0, -2.2), HOLSTEIN, true, true), g = actor(c, V(-.9, 0, -1.4), 1.75, 3), mag = part('cm/vet-props', 'cow-magnet'); mag.scale.setScalar(4.5); c.scene.add(mag);
    const shot = T('L11', 7);
    return (f, l) => { const t = l / FPS, s = (f - shot) / FPS, fly = clamp01(s / .9), landed = fly >= 1;
      act(n, NEIGHBOR, t, landed ? 'delighted' : 'determined', {armFront: true, armPose: s < 0 ? reach(n, .95, .2) : armsUp(t), tilt: s < .9 ? -8 * smooth(clamp01((s + .4) / .4)) : 0});
      drawCow(w, landed ? 'happy' : 'open', t, {mouth: landed ? 0 : 1, chew: landed ? t * 2 : 0});
      act(g, GROWER, t, landed ? 'smug' : 'content', {armFront: true, armPose: armsUp(t * (landed ? 6 : 0))});
      const hand = toCam(c, cardPoint(c, n, n.hand.x, n.hand.y), .05), mouth = toCam(c, cowPoint(c, w, MOUTH_SIDE[0], MOUTH_SIDE[1]), .05);
      if (s < 0) mag.position.copy(hand); else { const p = hand.clone().lerp(mouth, fly); p.y += 1.6 * 4 * fly * (1 - fly); mag.position.copy(p); mag.rotation.z = s * 9; }
      mag.visible = !landed; const pan = smooth(clamp01((s - 1.3) / 1.0)); c.dof = 0; cam(c, [lerp(2.6, .7, pan), 1.6, -11.5], [lerp(2.6, .7, pan), 1.25, -2.2], 40); }; },
};
const placeholder = (c: Ctx): Upd => { farm(c, 'day'); return () => cam(c, [0, 1.6, -7], [0, 1.2, 0], 44); };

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
// ---------- diagrams (SVG, 1080 x 1920): the cutaway cow, the X-ray, the herd ----------
const qb = (a: number[], b: number[], c: number[], t: number) => [(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * b[0] + t * t * c[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * b[1] + t * t * c[1]];
const THROAT = [[1000, 820], [820, 760], [660, 925]];   /* mouth -> stomach top */
const STOM = [640, 1060], HEART = [835, 935];
const Hexes: React.FC<{cx: number; cy: number; r: number}> = ({cx, cy, r}) => { const hs: string[] = []; const s = 26;
  for (let y = cy - r; y < cy + r; y += s * 1.5) for (let x = cx - r; x < cx + r; x += s * 1.73) { const ox = (Math.round((y - cy) / (s * 1.5)) % 2) * s * .86;
    const pts = Array.from({length: 6}, (_, i) => `${x + ox + s * .8 * Math.cos(i * Math.PI / 3 + Math.PI / 6)},${y + s * .8 * Math.sin(i * Math.PI / 3 + Math.PI / 6)}`).join(' '); hs.push(pts); }
  return <g clipPath="url(#stomClip)">{hs.map((p, i) => <polygon key={i} points={p} fill="none" stroke="#b5565b" strokeWidth={4} />)}</g>; };
const Nail: React.FC<{x: number; y: number; a: number; s?: number}> = ({x, y, a, s = 1}) => <g transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`}>
  <rect x={-6} y={-38} width={12} height={70} rx={3} fill="#9a8f86" stroke="#1d1a18" strokeWidth={5} /><rect x={-16} y={-46} width={32} height={10} rx={3} fill="#7d7268" stroke="#1d1a18" strokeWidth={5} />
  <polygon points="-6,32 6,32 0,48" fill="#9a8f86" stroke="#1d1a18" strokeWidth={5} /></g>;
const Magnet: React.FC<{x: number; y: number; w?: number; glow?: boolean}> = ({x, y, w = 150, glow}) => <g transform={`translate(${x} ${y})`}>
  {glow && <rect x={-w / 2 - 14} y={-30} width={w + 28} height={60} rx={30} fill="#9fe0ff" opacity={.35} filter="url(#blur)" />}
  <rect x={-w / 2} y={-18} width={w} height={36} rx={18} fill={glow ? '#f2fbff' : '#6f747c'} stroke="#1d1a18" strokeWidth={glow ? 0 : 6} /></g>;
const CowCut: React.FC<{stage: 'nail' | 'gulp' | 'drop' | 'catch'; f: number; a: number; sc: number}> = ({stage, f, a, sc}) => {
  const t = (f - a) / FPS, beat = 1 + .07 * Math.max(0, Math.sin(t * 7)), ink = '#1d1a18';
  const lump = stage === 'gulp' ? qb(THROAT[0], THROAT[1], THROAT[2], clamp01(t / 1.6)) : null;
  const drop = stage === 'drop' ? clamp01((f - T('L08', 14)) / 22) : 0, dp = drop < 1 ? qb(THROAT[0], THROAT[1], THROAT[2], drop) : [STOM[0] + 20, STOM[1] + 40];
  const caught = stage === 'catch' ? [0, 1, 2].map(i => clamp01(((f - T('L09', 11)) / FPS + .45 - i * .45) / .4)) : [];
  return <AbsoluteFill style={{background: '#f3e3c4'}}><svg viewBox="0 0 1080 1920" width="100%" height="100%">
    <defs><clipPath id="stomClip"><circle cx={STOM[0]} cy={STOM[1]} r={150} /></clipPath><filter id="blur"><feGaussianBlur stdDeviation={10} /></filter></defs>
    <g transform="translate(500 1000) scale(.84) translate(-540 -1010)">
    {/* the cow, side view */}
    {[230, 330, 700, 800].map(x => <rect key={x} x={x - 32} y={1150} width={64} height={330} rx={20} fill="#fbf6ee" stroke={ink} strokeWidth={10} />)}
    <ellipse cx={540} cy={1010} rx={450} ry={270} fill="#fbf6ee" stroke={ink} strokeWidth={12} />
    <path d="M 930 860 Q 990 700 1040 760 L 1010 900 Z" fill="#fbf6ee" stroke={ink} strokeWidth={12} />
    <ellipse cx={1010} cy={760} rx={110} ry={130} fill="#fbf6ee" stroke={ink} strokeWidth={12} transform="rotate(-20 1010 760)" />
    <ellipse cx={1070} cy={845} rx={70} ry={50} fill="#f4a7a1" stroke={ink} strokeWidth={10} /><circle cx={1015} cy={735} r={14} fill={ink} />
    {/* cutaway window */}
    <ellipse cx={700} cy={1010} rx={300} ry={210} fill="#ffe1dc" stroke={ink} strokeWidth={8} strokeDasharray="22 14" />
    <path d={`M ${THROAT[0][0]} ${THROAT[0][1]} Q ${THROAT[1][0]} ${THROAT[1][1]} ${THROAT[2][0]} ${THROAT[2][1]}`} fill="none" stroke="#e48a8f" strokeWidth={40} strokeLinecap="round" />
    <circle cx={STOM[0]} cy={STOM[1]} r={150} fill="#f2b8b4" stroke={ink} strokeWidth={10} /><Hexes cx={STOM[0]} cy={STOM[1]} r={150} />
    <path d="M 780 830 Q 760 1010 800 1190" fill="none" stroke="#c98a6a" strokeWidth={14} />
    <g transform={`translate(${HEART[0]} ${HEART[1]}) scale(${beat})`}><path d="M 0 30 C -70 -20 -40 -80 0 -45 C 40 -80 70 -20 0 30 Z" fill="#e0353b" stroke={ink} strokeWidth={8} transform="scale(1.3)" /></g>
    {stage === 'nail' && <><Nail x={725 + 40 * clamp01(t / 1.5)} y={1000 - 25 * clamp01(t / 1.5)} a={58} /><circle cx={HEART[0]} cy={HEART[1]} r={95 + 10 * Math.sin(t * 10)} fill="none" stroke="#ff3b30" strokeWidth={8} opacity={.7} /></>}
    {lump && <ellipse cx={lump[0]} cy={lump[1]} rx={34} ry={26} fill="#e8c35a" stroke={ink} strokeWidth={6} />}
    {stage === 'drop' && <Nail x={dp[0]} y={dp[1]} a={drop < 1 ? 120 : 75} s={.9} />}
    {stage === 'catch' && <><Magnet x={STOM[0]} y={STOM[1] + 85} />{caught.map((k, i) => { const x0 = STOM[0] - 60 + i * 60, y = lerp(STOM[1] - 120, STOM[1] + 50, k * k);
      return <Nail key={i} x={k < 1 ? x0 : STOM[0] - 55 + i * 55} y={y} a={k < 1 ? 200 + i * 30 : 90 + (i - 1) * 25} s={.85} />; })}</>}
    {(stage === 'drop' || stage === 'catch') && <><text x={STOM[0] - 10} y={STOM[1] + 215} textAnchor="middle" fontFamily={FONT} fontSize={54} fill="#ffffff" stroke={ink} strokeWidth={9} paintOrder="stroke">1ST STOMACH</text>
      <text x={HEART[0] + 70} y={HEART[1] - 105} textAnchor="middle" fontFamily={FONT} fontSize={54} fill="#ff5a5f" stroke={ink} strokeWidth={9} paintOrder="stroke">HEART</text></>}
    </g>
  </svg></AbsoluteFill>; };
const XRay: React.FC<{f: number; a: number}> = ({f, a}) => { const t = (f - a) / FPS, on = clamp01(t / .25);
  return <AbsoluteFill style={{background: '#06101f'}}><svg viewBox="0 0 1080 1920" width="100%" height="100%" style={{opacity: on}}>
    <defs><filter id="blur"><feGaussianBlur stdDeviation={8} /></filter><radialGradient id="vig"><stop offset="55%" stopColor="#0d2a52" /><stop offset="100%" stopColor="#030812" /></radialGradient></defs>
    <rect x={60} y={380} width={960} height={1160} rx={30} fill="url(#vig)" stroke="#8fb6de" strokeWidth={6} />
    <path d="M 120 520 Q 540 470 980 540" fill="none" stroke="#bfe0ff" strokeWidth={22} opacity={.7} />
    {[0, 1, 2, 3, 4, 5].map(i => <path key={i} d={`M ${200 + i * 120} 530 Q ${170 + i * 125} 900 ${230 + i * 115} 1260`} fill="none" stroke="#bfe0ff" strokeWidth={14} opacity={.55} />)}
    <circle cx={560} cy={1100} r={230} fill="none" stroke="#7fb2e0" strokeWidth={6} opacity={.6} strokeDasharray="16 12" />
    <g filter="url(#blur)" opacity={.9}><rect x={430} y={1080} width={260} height={56} rx={28} fill="#e8f7ff" /></g>
    <Magnet x={560} y={1108} w={240} glow />
    {[[480, 1050, -35], [560, 1040, 10], [645, 1055, 45]].map(([x, y, r], i) => t > .4 + i * .25 && <g key={i} opacity={.95}><Nail x={x} y={y} a={r} s={1.1} /></g>)}
    {t > 1.3 && <path d="M 610 1150 q 40 30 10 60 q -40 30 0 60 q 40 30 -10 50" fill="none" stroke="#e8f7ff" strokeWidth={10} strokeLinecap="round" />}
  </svg></AbsoluteFill>; };
const Herd: React.FC<{f: number; a: number}> = ({f, a}) => { const t = (f - a) / FPS, lit = [0, 2, 3, 5, 7, 8];
  return <AbsoluteFill style={{background: '#f3e3c4'}}><svg viewBox="0 0 1080 1920" width="100%" height="100%">
    {Array.from({length: 10}, (_, i) => { const x = 140 + (i % 5) * 200, y = 820 + Math.floor(i / 5) * 360, on = lit.indexOf(i) >= 0 && t > .2 + lit.indexOf(i) * .18;
      return <g key={i} transform={`translate(${x} ${y})`}>
        <rect x={-55} y={40} width={22} height={90} fill="#fbf6ee" stroke="#1d1a18" strokeWidth={7} /><rect x={30} y={40} width={22} height={90} fill="#fbf6ee" stroke="#1d1a18" strokeWidth={7} />
        <ellipse cx={0} cy={20} rx={85} ry={58} fill="#fbf6ee" stroke="#1d1a18" strokeWidth={8} /><ellipse cx={85} cy={-30} rx={34} ry={40} fill="#fbf6ee" stroke="#1d1a18" strokeWidth={8} />
        <circle cx={0} cy={25} r={34} fill={on ? '#0d2a52' : '#efe4d4'} stroke="#1d1a18" strokeWidth={6} />
        {on && <><rect x={-18} y={30} width={36} height={12} rx={6} fill="#e8f7ff" /><rect x={-3} y={6} width={6} height={22} fill="#e8f7ff" transform="rotate(30 0 17)" /></>}
      </g>; })}
  </svg></AbsoluteFill>; };

export const CowShort: React.FC = () => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const [st, setSt] = useState<{env: THREE.DataTexture} | null>(null);
  const [handle] = useState(() => delayRender('assets'));
  useLayoutEffect(() => { const ld = new GLTFLoader();
    Promise.all([Promise.all(IDS.map(id => ld.loadAsync(staticFile(`${id}.glb`)).then(g => [id, g.scene] as const))), new RGBELoader().loadAsync(staticFile('lib/meadow_2.hdr')),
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
    {pic === 7 && <CowCut stage="nail" f={frame} a={A(7)} sc={sc} />}
    {pic === 10 && <XRay f={frame} a={A(10)} />}
    {pic === 11 && <CowCut stage="gulp" f={frame} a={A(11)} sc={sc} />}
    {pic === 12 && <CowCut stage="drop" f={frame} a={A(12)} sc={sc} />}
    {pic === 13 && <CowCut stage="catch" f={frame} a={A(13)} sc={sc} />}
    {pic === 15 && <Herd f={frame} a={A(15)} />}
    {pic === 5 && <Tag s="1 WEEK LATER" col="#ffd23a" x="50%" y="15%" sc={sc} k={pop(frame, A(5) + 3)} />}
    {pic === 10 && frame >= T('L07', 9) && <Tag s={'3 NAILS + WIRE'} col="#e8f7ff" x="50%" y="16%" sc={sc} k={pop(frame, T('L07', 9))} size={70} />}
    {pic === 15 && frame >= T('L10', 7) && <Tag s="MORE THAN HALF" col="#ff7a1a" x="50%" y="20%" sc={sc} k={pop(frame, T('L10', 7))} size={80} />}
    {pic === 17 && frame >= T('L11', 7) + 30 && <Tag s="SWISH!" col="#ffd23a" x="60%" y="22%" sc={sc} k={pop(frame, T('L11', 7) + 30)} size={100} />}
    <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: CAPTION_MID}}><div style={{transform: `scale(${sc * 1.12})`, transformOrigin: '50% 100%', display: 'flex', justifyContent: 'center', width: '100%'}}><div style={captionCss(capText)}>
      {cap.words.map((w, i) => <span key={i} style={i === cap.active ? {...captionWord, ...captionActive} : captionWord}>{w}</span>)}</div></div></AbsoluteFill>
  </AbsoluteFill>;
};
export {INK};
