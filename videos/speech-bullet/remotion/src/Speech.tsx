// The speech that stopped a bullet (script v1, owner-approved 2026-12-08: "Go for it. More anime drama style
// opportunities"). No names. L01 night street, a man steps out of the crowd: a silent freeze, BANG (long impact frame),
// bullet-time chase into the big man's coat, freeze white. L02 a manga page (his eyes / his hand on the coat / the
// gunman tackled), DOKUN; the X-ray of his lungs, the bullet short of them. L03 he pulls the speech from his coat: the
// reveal in a spotlight, light through the hole. L04 fifty pages folded in half; the X-ray cutaway: the bullet ploughs
// through every page and the steel glasses case and stops. L05 the aides point at the car; he walks to the stage door;
// a silent page of panels (the door, his hand on the rail, the faces in the dark). L06 the low-angle hero shot under the
// stage lights, the holed speech held up; "bull moose" = the big impact frame + ROAR. L07 fifty minutes; the bullet
// stays in his chest (the X-ray ring); end on the line (K35).
// Owner rules (STYLE-LOCK 6): anime layer on lit cards + textured sets; no subject ever blurry; long impact frames;
// layered impact SFX; a silent beat before the big action; characters well lit; props never over faces; non-graphic.
import React, {useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {RGBELoader} from 'three/examples/jsm/loaders/RGBELoader.js';
import type {EffectComposer} from 'postprocessing';
import {NOINK} from '../../../../templates/bridge/ink';
import {bodyFront, type Costume, type Expr, type FrontOpts, type Outfit, type Pen} from '../../../../templates/bridge/toon';
import type {LensBlur} from '../../../../templates/bridge/lensblur';
import {Card, faceCards} from './kit/cards';
import {lightRig, loadCaptionFont, makePost, type Rig} from './kit/world';
import {AIDE1, AIDE1_C, AIDE2, AIDE2_C, EXTRA, EXTRA_C, GUNMAN, GUNMAN_C, HERO, HERO_BARE, HERO_HAT, HERO_STAGE, SPOT} from './cast';
import {CELL, loadAtlas, makeSprites, type Spr, type Sprites} from './fire';
import {CAR_FLOOR, HOLE, MUZZLE, SP_H, SP_T, makeBullet, makeCase, makeLayers, makePistol, makeSpeech} from './props';
import {CAR, HX, LECTERN, RAIL, STAGE_DOOR, STAGE_Y, VX, XRAY, buildSets, type Sets} from './sets';
import {drawFocusLines, drawImpact, drawSfx, drawSpeedLines, impactLook, impactPhase, type Impact} from './anime';
import words from '../../voice/words.json';

export const FPS = 30;
const FONT = 'LilitaOneLocal';
loadCaptionFont(staticFile('lib/fonts/LilitaOne.woff2'));
type Word = {word: string; line: string; start: number; end: number};
const W = words as Word[];
type V3 = THREE.Vector3;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => { const t = clamp01(x); return t * t * t * (t * (t * 6 - 15) + 10); };
const ss = (a: number, b: number, t: number) => smooth((t - a) / (b - a));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const rnd = (i: number, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------------- timing ----------------
const lw = (line: string) => W.filter(w => w.line === line);
const ev = (line: string, i: number, end = false) => { const ws = lw(line); const w = ws[Math.max(0, Math.min(ws.length - 1, i < 0 ? ws.length + i : i))]; return end ? w.end : w.start; };
export const END = W[W.length - 1].end + 1.8;   // = audio/music.py DUR
export const SB_FRAMES = Math.ceil(END * FPS);
export const T = {
  man: ev('L01', 1), crowd: ev('L01', 6, true), shot: ev('L01', 8), chest1: ev('L01', 12, true),
  l2: ev('L02', 0), wasnt: ev('L02', 3), so2: ev('L02', 7), lungs: ev('L02', 13),
  l3: ev('L03', 0), pulled: ev('L03', 6), speech: ev('L03', 9),
  l4: ev('L04', 0), folded: ev('L04', 2), bullet4: ev('L04', 5), punched: ev('L04', 8), caseW: ev('L04', 17), it4: ev('L04', -1, true),
  l5: ev('L05', 0), he5: ev('L05', 8), stage5: ev('L05', 12), l5e: ev('L05', -1, true),
  l6: ev('L06', 0), that6: ev('L06', 7), but6: ev('L06', 13), kill: ev('L06', 20), moose: ev('L06', 23),
  l7: ev('L07', 0), and7: ev('L07', 5), bullet7: ev('L07', 7), chest7: ev('L07', 11),
};
const BANG = T.shot;                                           // the shot: the big impact frame
const FZ0 = Math.min(T.crowd + .06, BANG - .25);              // the silent freeze: the world holds still until the bang
const BT0 = BANG + 14 / 30, BT1 = Math.max(BT0 + 1.3, T.l2 - .45);   // bullet-time chase into the coat
const HIT = BT1;                                               // the bullet meets the pages: freeze white
const PA0 = T.l2 - .05, PA1 = Math.max(PA0 + 1.2, T.wasnt - .05);    // manga page A (his eyes / his hand / the tackle)
const TP0 = T.punched - .1, TC = Math.max(T.caseW, TP0 + 1.3), TSTOP = TC + .75;   // X-ray: through the pages, the case, stop
const PAN0 = T.l5e + .1, PAN1 = T.l6 - .06;                    // the silent beat: manga page B
const panelsA = (t: number) => t >= PA0 && t < PA1, panelsB = (t: number) => t >= PAN0 && t < PAN1;
/** visual time: the crowd, the flashes and the gunman hold still through the freeze */
const tv = (t: number) => t > FZ0 && t < BANG ? FZ0 : t;

// ---------------- places ----------------
const H_CAR = V(CAR.x - .3, CAR_FLOOR, .05);                  // he stands in the back of the open car
const GUN0 = V(2.4, 0, 4.7), GUN = V(1.8, 0, 3.6);             // the gunman steps out of the crowd
const H_ST = V(-1.3, 0, 1.6);                                  // L05: on the street, beside the car
const WALK = [H_ST, V(-5.5, 0, 1.2), V(-9.4, 0, .6)];          // toward the stage door
const H_STAGE = V(HX + .8, STAGE_Y, .3);                       // beside the lectern (never hidden behind it)
const AIDE1_P = V(.1, 0, 2.3), AIDE2_P = V(-.4, 0, 3.0);
const EX_P = [V(3.1, 0, 4.6), V(.8, 0, 4.9), V(3.4, 0, 2.6)];
const HERO_H = 1.9;
/** a point on the hero's card at the fixed-height layout (for camera keys): y fraction of the card above the feet */
// measured on the card (probe): head centre 1.69 m, chest 1.21 m above the feet
const heroAt = (base: V3, fy: number, dx = 0, dz = 0) => base.clone().add(V(dx, fy * 2.27, dz));
const CHEST = heroAt(H_CAR, .46, -.12, .05);                     // his right chest (screen left from the crowd)
const G_SH = GUN.clone().add(V(0, 1.42, 0));                    // the gunman's shoulder
const DIR = CHEST.clone().sub(G_SH).normalize();
const G_HAND = G_SH.clone().addScaledVector(DIR, .55);
const MZ = G_HAND.clone().addScaledVector(DIR, MUZZLE).add(V(0, .05, 0));
const BDIR = CHEST.clone().sub(MZ).normalize();
const SIDE = (() => { const v = V(0, 1, 0).cross(DIR).normalize(); return v.z < 0 ? v.negate() : v; })();   // toward the crowd side (+z)
const bulletAt = (t: number) => { if (t < BANG) return null; if (t < BT0) return MZ.clone().addScaledVector(BDIR, .05 + .1 * (t - BANG));
  const k = clamp01((t - BT0) / (BT1 - BT0)), d = MZ.distanceTo(CHEST) - .03; return MZ.clone().addScaledVector(BDIR, .1 + (d - .1) * (1 - Math.pow(1 - k, 1.5)) * 1); };
// X-ray: n sheets along +x; the bullet slows through them, punches the case, stops
const NS = 25, GAP = .012, L0 = -.16, CASE_X = L0 + NS * GAP + .05, STOP_X = CASE_X + .085;
const XB = (x: number) => XRAY.clone().add(V(x, HOLE[1], -HOLE[0]));
const xBulletX = (t: number) => { if (t < TP0) return -.42;
  if (t < TC) { const k = (t - TP0) / (TC - TP0); return lerp(-.42, CASE_X, 1 - Math.pow(1 - k, 1.6)); }
  const k = clamp01((t - TC) / (TSTOP - TC)); return lerp(CASE_X, STOP_X, 1 - Math.pow(1 - k, 3)); };

// ---------------- cast helpers ----------------
type Actor = {k: Card; o: Outfit; c: Costume; seed: number; cur?: Expr; from?: Expr; at: number};
type P2 = [number, number];
type ArmFn = NonNullable<FrontOpts['armPose']>;
const blinkAt = (t: number) => (t % 3.4) < .12;
const act = (a: Actor, t: number, expr: Expr, opts: Partial<FrontOpts> = {}) => {
  if (a.cur !== expr) { a.from = a.cur ?? expr; a.cur = expr; a.at = t; }
  const look = (opts.look ?? 0) + .06 * Math.sin(t * 1.3 + a.seed) * Math.sin(t * .7);
  a.k.draw((p: Pen) => bodyFront(p, a.o, {mode: 'stand', seed: a.seed, expr, blink: blinkAt(t + a.seed), exprFrom: a.from, exprT: clamp01((t - a.at) / .2), time: t, costume: a.c, ...opts, look})); };
const armsDown: ArmFn = (side, S, g) => [S, [S[0] + side * 14 * g.u, S[1] + .36 * g.HH], [S[0] + side * 18 * g.u, S[1] + .72 * g.HH]];
const handsTo = (R: P2 | null, L: P2 | null): ArmFn => (side, S, g) => { const H = side === 1 ? R : L; if (!H) return armsDown(side, S, g);
  const m: P2 = [(S[0] + H[0]) / 2 + side * 16 * g.u, (S[1] + H[1]) / 2 + 8 * g.u]; return [S, m, H]; };
const wave = (t: number, side: 1 | -1): ArmFn => (s, S, g) => s === side ? [S, [S[0] + s * 34 * g.u, S[1] - .1 * g.HH], [S[0] + s * (44 + 14 * Math.sin(t * 7)) * g.u, S[1] - .5 * g.HH]] : armsDown(s, S, g);
const pointAt = (dir: 1 | -1, t: number): ArmFn => (side, S, g) => side === dir ? [S, [S[0] + side * 40 * g.u, S[1] + .1 * g.HH], [S[0] + side * 82 * g.u, S[1] + (.12 + .03 * Math.sin(t * 9)) * g.HH]] : armsDown(side, S, g);
const raiseArms = (t: number, k: number): ArmFn => (side, S, g) => [S, [S[0] + side * 30 * g.u, S[1] - (.1 * k) * g.HH], [S[0] + side * (36 + 6 * Math.sin(t * 9 + side)) * g.u, S[1] - (.45 * k - .3 * (1 - k)) * g.HH]];
const blinkFix = (t: number) => t;

// ---------------- world ----------------
type World = {scene: THREE.Scene; rig: Rig; sets: Sets; hero: Actor; gun: Actor; aide1: Actor; aide2: Actor; ex: Actor[];
  speech: ReturnType<typeof makeSpeech>; speechV: ReturnType<typeof makeSpeech>; layers: ReturnType<typeof makeLayers>; xcase: ReturnType<typeof makeCase>;
  pistol: THREE.Group; bullet: THREE.Group; xbullet: THREE.Group; flashL: THREE.PointLight; norm: Sprites; add: Sprites; face: THREE.DirectionalLight};
const buildWorld = (renderer: THREE.WebGLRenderer, env: THREE.DataTexture, atlas: THREE.Texture): World => {
  const scene = new THREE.Scene();
  const rig = lightRig(renderer, scene, env, {night: true}); scene.background = new THREE.Color('#05060c');
  scene.fog = new THREE.Fog('#0e1226', 40, 160);
  const sets = buildSets(scene, FONT);
  const speech = makeSpeech(), speechV = makeSpeech(); scene.add(speech.g, speechV.g); speechV.g.position.set(VX, 1.5, 0);
  const layers = makeLayers(NS, GAP); layers.g.position.copy(XRAY).add(V(L0, 0, 0)); scene.add(layers.g);
  const xcase = makeCase(); xcase.g.rotation.y = -Math.PI / 2; xcase.g.position.copy(XB(CASE_X + .016)).add(V(0, -.004, -.02)); scene.add(xcase.g);
  const pistol = makePistol(); scene.add(pistol); const bullet = makeBullet(); scene.add(bullet); const xbullet = makeBullet(); xbullet.scale.setScalar(1); scene.add(xbullet);
  const flashL = new THREE.PointLight('#e8f0ff', 0, 18, 1.4); scene.add(flashL);
  const norm = makeSprites(atlas, 3000, false, 5), add = makeSprites(atlas, 3000, true, 6); scene.add(norm.mesh, add.mesh);
  const mk = (p: V3, o: Outfit, c: Costume, seed: number, h: number): Actor => { const k = new Card(h, 1.2); k.light({emissive: .32}); k.mesh.position.copy(p); scene.add(k.mesh); return {k, o, c, seed, at: -9}; };
  const hero = mk(H_CAR, HERO, HERO_HAT, 7, HERO_H), gun = mk(GUN0, GUNMAN, GUNMAN_C, 13, 1.8), aide1 = mk(AIDE1_P, AIDE1, AIDE1_C, 21, 1.82), aide2 = mk(AIDE2_P, AIDE2, AIDE2_C, 29, 1.76);
  const ex = EX_P.map((p, i) => mk(p, EXTRA[i], EXTRA_C[i], 41 + i * 7, 1.78 + .05 * i));
  // the gunman is a silhouette: his card is drawn dark
  (gun.k.mesh.material as THREE.MeshBasicMaterial).color.set('#2a2a36');
  for (const a of [hero, gun, aide1, aide2, ...ex]) { act(a, 0, 'neutral'); a.cur = undefined; a.from = undefined; }
  scene.add(rig.sun.target);
  const face = new THREE.DirectionalLight('#fff4e6', 1.1); face.name = 'faceLight'; scene.add(face, face.target);
  const fixed = new Set<THREE.BufferGeometry>();
  scene.traverse(o => { const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined; const n = g?.attributes?.normal; if (!g || !n || fixed.has(g)) return; fixed.add(g);
    for (let k = 0; k < n.count; k++) { const x = n.getX(k), y = n.getY(k), z = n.getZ(k); if (!Number.isFinite(x + y + z) || x * x + y * y + z * z < 1e-8) n.setXYZ(k, 0, 1, 0); }
    n.needsUpdate = true; });
  return {scene, rig, sets, hero, gun, aide1, aide2, ex, speech, speechV, layers, xcase, pistol, bullet, xbullet, flashL, norm, add, face};
};

// ---------------- card geometry helpers ----------------
const toDesign = (m: THREE.Object3D, w: V3): P2 => { const sc = m.scale, R = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 0).normalize(), U = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 1).normalize();
  const wp = V(0, 0, 0); m.getWorldPosition(wp); const d = w.clone().sub(wp); return [300 + d.dot(R) / sc.x * 600, 975 - d.dot(U) / sc.y * 1000]; };
const viewDesign = (m: THREE.Object3D, w: V3, cam: V3): P2 => { const wp = m.getWorldPosition(V(0, 0, 0)), F = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 2).normalize();
  const d = w.clone().sub(cam), den = d.dot(F); let p = w; if (Math.abs(den) > 1e-6) { const s = wp.clone().sub(cam).dot(F) / den; if (s > 0) p = cam.clone().addScaledVector(d, s); } return toDesign(m, p); };
const cardPt = (m: THREE.Object3D, x: number, y: number, fwd = .02) => { const sc = m.scale, R = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 0).normalize(), U = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 1).normalize(), F = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 2).normalize();
  const wp = V(0, 0, 0); m.getWorldPosition(wp); return {p: wp.addScaledVector(R, (x - 300) / 600 * sc.x).addScaledVector(U, (975 - y) / 1000 * sc.y).addScaledVector(F, fwd), R, U, F}; };
const orient = (o: THREE.Object3D, fwd: V3, up = V(0, 1, 0)) => { const z = fwd.clone().normalize(), x = up.clone().cross(z).normalize(), y = z.clone().cross(x); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); };

// ---------------- light ----------------
type Loc = 'street' | 'hall' | 'void' | 'xray';
const locOf = (p: V3): Loc => p.x > 200 ? 'hall' : p.x < -200 ? (p.z < -20 ? 'xray' : 'void') : 'street';
const FLASHES_C = [.15, .55, 1.0, 1.35, 1.75, 2.3].map((d, i) => ({t: d, p: V(-6 + 12 * rnd(i, 3), 2.3, 3 + 6 * rnd(i, 4))}));
const setLook = (w: World, t: number, camP: V3, look: V3) => {
  const loc = locOf(camP), S = w.sets, R = w.rig;
  S.street.visible = loc === 'street'; S.hall.visible = loc === 'hall'; S.voidG.visible = loc === 'void'; S.xray.visible = loc === 'xray'; S.sky.visible = loc === 'street';
  w.layers.g.visible = w.xcase.g.visible = w.xbullet.visible = loc === 'xray'; w.speechV.g.visible = loc === 'void';
  S.lamps.forEach(l => { l.visible = loc === 'street'; }); S.stageSpot.visible = loc === 'hall'; S.voidSpot.visible = loc === 'void';
  S.skyU.time.value = t; S.crowdU.time.value = tv(t); S.audU.time.value = t; S.sky.position.copy(camP);
  const tgt = look.clone(); if (tgt.distanceTo(camP) > 30) tgt.copy(camP).add(look.clone().sub(camP).normalize().multiplyScalar(12));
  const moon = V(-.3, .55, -1).normalize();
  R.sun.color.set(loc === 'street' ? '#9db4ff' : loc === 'hall' ? '#ffd8a8' : '#fff4dc'); R.sun.intensity = loc === 'street' ? .7 : loc === 'hall' ? .25 : .05;
  R.fill.color.set('#6a7ab8'); R.fill.intensity = loc === 'void' ? .02 : .2;
  R.hemi.color.set(loc === 'hall' ? '#ffc890' : '#8a9ad8'); R.hemi.groundColor.set('#2a2018'); R.hemi.intensity = loc === 'street' ? .35 : loc === 'hall' ? .3 : .04;
  w.scene.environmentIntensity = loc === 'void' ? .05 : .15;
  w.scene.fog = loc === 'street' ? new THREE.Fog('#0e1226', 30, 140) : loc === 'hall' ? new THREE.Fog('#1a0e0a', 18, 60) : null;
  w.scene.background = new THREE.Color(loc === 'xray' ? '#04122a' : '#05060c');
  R.sun.target.position.copy(tgt); R.sun.position.copy(tgt).addScaledVector(moon, 30); R.sun.target.updateMatrixWorld();
  const fwd = look.clone().sub(camP).normalize();
  w.face.position.copy(camP).addScaledVector(fwd, -4).add(V(0, 2.5, 0)); w.face.target.position.copy(camP).addScaledVector(fwd, 6); w.face.target.updateMatrixWorld();
  w.face.intensity = loc === 'street' ? 1.0 : loc === 'hall' ? .7 : 0; w.face.color.set(loc === 'street' ? '#ffe8cc' : '#fff0dc');
  // camera flashes (flash powder) in the crowd before the shot; the muzzle flash on the bang
  let fl = 0, fp = V(0, 2, 4); const tt = tv(t);
  for (const f of FLASHES_C) { const k = (tt - f.t) / .18; if (k >= 0 && k < 1 && t < BANG) { fl = Math.max(fl, 22 * (1 - k)); fp = f.p; } }
  { const k = (t - BANG) / .3; if (k >= 0 && k < 1) { fl = 90 * (1 - k); fp = MZ.clone(); } }
  w.flashL.visible = loc === 'street'; w.flashL.intensity = fl; w.flashL.position.copy(fp);
  // the hall: footlights breathe, the house cheers after the moose
  S.foot.forEach((m, i) => { (m.material as THREE.MeshBasicMaterial).color.setScalar(3.4 + .5 * Math.sin(t * 3 + i)); });
  S.audU.cheer.value = ss(T.moose + .4, T.moose + .9, t) * (1 - .6 * ss(T.l7 + .5, T.l7 + 1.5, t));
  S.crowdU.cheer.value = t < FZ0 ? .5 + .3 * Math.sin(t * 2) : 0;
  (S.cone.material as THREE.ShaderMaterial).uniforms.k.value = 1;
};

// ---------------- per frame: the cast ----------------
const SPEECH_DES: P2 = [215, 520];      // where the speech rides in his coat (design coords: his right breast = screen left)
const walkPos = (t: number) => { const k = ss(T.he5 - .1, PAN0 + 2.4, t) * 2, i = Math.min(1, Math.floor(k)), f = k - i; return WALK[i].clone().lerp(WALK[Math.min(2, i + 1)], Math.min(1, f)); };
const setCast = (w: World, t: number) => {
  const {hero: h, gun: g, aide1: a1, aide2: a2, ex} = w;
  // hero: in the car (L01-L04), on the street (L05), on the stage (L06-)
  let hp = H_CAR; if (t >= T.l5 - .06) hp = walkPos(t); if (t >= T.l6 - .06) hp = H_STAGE;
  h.k.mesh.position.copy(hp); h.k.mesh.visible = true; h.c = t >= T.l6 - .06 ? HERO_BARE : HERO_HAT; h.o = t >= T.l6 - .06 ? HERO_STAGE : HERO;
  SPOT.k = t > HIT ? ss(HIT + .3, T.wasnt + .5, t) : 0;
  // the gunman steps out, then is tackled; gone by L05
  const gs = ss(T.man - .1, T.crowd, tv(t)); g.k.mesh.position.copy(GUN0.clone().lerp(GUN, gs)); g.k.mesh.visible = t < T.l5 - .06;
  // extras: crowd beside the gunman; they pile on him after the hit
  ex.forEach((e, i) => { const tk = ss(HIT + .1, HIT + .6, t), tgt = GUN.clone().add(V([.55, -.55, .35][i], 0, [.25, .3, -.45][i])); e.k.mesh.position.copy(EX_P[i].clone().lerp(tgt, tk)); e.k.mesh.visible = t < T.l5 - .06; });
  a1.k.mesh.visible = a2.k.mesh.visible = t >= T.l5 - .06 && t < T.l6 - .06; a1.k.mesh.position.copy(AIDE1_P); a2.k.mesh.position.copy(AIDE2_P);
};
const HAND: Record<string, [P2 | null, P2 | null]> = {hero: [null, null], gun: [null, null]};
const heroDraw = (w: World, t: number, cam: V3, mode: 'normal' | 'door' | 'rail' = 'normal') => {
  const h = w.hero, m = h.k.mesh, talk = (a: number, b: number) => t > a && t < b ? .45 + .45 * Math.sin(t * 15) : 0;
  if (mode === 'door') return act(h, t, 'determined', {mode: 'stroll', phase: t * 2, armPose: armsDown, look: -.3});
  if (mode === 'rail') { const rp = RAIL.clone().add(V(.6, 1.5, .62)); return act(h, t, 'determined', {armPose: handsTo(viewDesign(m, rp, cam), null), armFront: true, look: -.2}); }
  if (t < BANG) return act(h, tv(t), 'smile', {armPose: wave(tv(t), -1), look: .2});
  if (t < HIT) return act(h, t, 'shock', {armPose: armsDown, look: .3, tilt: 0});
  if (t < T.l3 - .06) { const st = t < T.wasnt ? .1 * Math.sin(Math.PI * clamp01((t - HIT) / .9)) : 0;
    return act(h, t, t < T.wasnt ? 'pained' : 'stern', {armPose: handsTo(null, toDesign(m, cardPt(m, SPEECH_DES[0], SPEECH_DES[1]).p)), armFront: true, tilt: st, look: .1}); }
  if (t < T.l5 - .06) { const out = ss(T.pulled, T.speech - .05, t), sp = w.speech.g.position;
    return act(h, t, 'stern', {armPose: handsTo(null, out > 0 ? viewDesign(m, sp, cam) : toDesign(m, cardPt(m, SPEECH_DES[0], SPEECH_DES[1]).p)), armFront: true, look: -.1}); }
  if (t < T.l6 - .06) { const walking = t > T.he5 - .1; return act(h, t, t < T.he5 ? 'stern' : 'determined', {mode: walking ? 'stroll' : 'stand', phase: t * 2.2, armPose: walking ? undefined : armsDown, look: walking ? -.5 : .4}); }
  // on stage: the speech held up in his right hand (screen left, beside the head, never over the face)
  const up = t < T.l7 - .06;
  return act(h, t, t > T.moose - .05 && t < T.l7 ? 'proud' : 'determined', {armPose: up ? handsTo(null, viewDesign(m, w.speech.g.position, cam)) : armsDown, armFront: true, look: 0, talk: talk(T.l6 - .05, T.moose + .5) + talk(T.l7 + .2, T.and7 - .2) + talk(T.and7 + .3, END - 1.2)});
};
const drawCast = (w: World, t: number, cam: V3) => {
  const {gun: g, aide1: a1, aide2: a2, ex} = w;
  heroDraw(w, t, cam);
  // the gunman: arm comes up toward the big man; recoil; tackled (falls)
  if (t < HIT + .1) { const up = ss(T.man + .3, T.crowd - .05, tv(t)); act(g, tv(t), 'stern', {armPose: up > .05 ? handsTo(viewDesign(g.k.mesh, w.pistol.position, cam), null) : armsDown, armFront: true, look: -.4}); }
  else act(g, t, 'panic', {mode: 'fall', armPose: armsDown, tilt: -.5 * ss(HIT, HIT + .7, t)});
  ex.forEach((e, i) => { if (t < HIT + .1) act(e, tv(t), i === 2 ? 'grin' : 'smile', {armPose: i === 1 ? wave(tv(t) + i, 1) : armsDown, look: -.3});
    else act(e, t, 'shock', {armPose: handsTo(viewDesign(e.k.mesh, g.k.mesh.position.clone().add(V(0, .9, 0)), cam), viewDesign(e.k.mesh, g.k.mesh.position.clone().add(V(0, .6, 0)), cam)), armFront: true}); });
  if (a1.k.mesh.visible) { act(a1, t, t < T.he5 ? 'worried' : 'panic', {armPose: pointAt(1, t), look: .5, talk: t < T.he5 - .2 ? .4 + .4 * Math.sin(t * 14) : 0});
    act(a2, t, t < T.he5 ? 'worried' : 'shock', {armPose: armsDown, look: -.3}); }
};

// ---------------- per frame: props + sprites ----------------
const setProps = (w: World, t: number, camera: THREE.PerspectiveCamera) => {
  const cam = camera.position, norm: Spr[] = [], add: Spr[] = [], hm = w.hero.k.mesh;
  // the pistol in the gunman's hand, aimed at his chest; recoil on the bang
  const up = ss(T.man + .3, T.crowd - .05, tv(t)), rec = t > BANG && t < BANG + .25 ? Math.sin(Math.PI * (t - BANG) / .25) : 0;
  const gp = GUN0.clone().lerp(GUN, ss(T.man - .1, T.crowd, tv(t))).add(V(0, 1.42, 0)), down = gp.clone().add(V(.25, -.55, .15));
  const aim = gp.clone().addScaledVector(DIR, .55);
  w.pistol.visible = t < HIT + .1 && locOf(cam) === 'street'; w.pistol.position.copy(down.lerp(aim, up)); orient(w.pistol, DIR.clone().add(V(0, .3 * rec + .8 * (1 - up), 0)).normalize());
  // the bullet (bullet time) + its wake: a cone of rippled air, sparks
  const bp = bulletAt(t); w.bullet.visible = !!bp && t < HIT + .05; if (bp) { w.bullet.position.copy(bp); orient(w.bullet, BDIR); w.bullet.scale.setScalar(t < BT0 ? 1 : 2.2); }
  if (bp && t > BT0 && t < HIT) { for (let j = 1; j < 40; j++) { const q = bp.clone().addScaledVector(BDIR, -j * .006); add.push({x: q.x, y: q.y, z: q.z, s: .004 + .0004 * j, r: 0, c: [1.4, 1.2, .9], a: .5 * (1 - j / 18), f: CELL.dot}); }
    for (let r = 0; r < 3; r++) { const ph = ((t * 1.6 + r / 3) % 1), q = bp.clone().addScaledVector(BDIR, -ph * .35); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, rr = .01 + .05 * ph;
      const ax = V(0, 1, 0).cross(BDIR).normalize(), ay = BDIR.clone().cross(ax); const p = q.clone().addScaledVector(ax, Math.cos(a) * rr).addScaledVector(ay, Math.sin(a) * rr);
      add.push({x: p.x, y: p.y, z: p.z, s: .006, r: 0, c: [.9, 1, 1.3], a: .5 * (1 - ph), f: CELL.dot}); } } }
  // the muzzle flash + smoke
  { const k = t - BANG; if (k > 0 && k < 1.6) { if (k < .12) add.push({x: MZ.x, y: MZ.y, z: MZ.z, s: .5 * (1 - k / .12), r: 0, c: [2.4, 1.8, 1], a: 1, f: CELL.dot});
    for (let i = 0; i < 16; i++) { const kk = k * (.7 + .5 * rnd(i, 3)); const p = MZ.clone().addScaledVector(DIR, .05 + .25 * kk * rnd(i, 4)).add(V((rnd(i, 5) - .5) * .3 * kk, .15 * kk, (rnd(i, 6) - .5) * .3 * kk));
      norm.push({x: p.x, y: p.y, z: p.z, s: .08 + .25 * kk, r: i, c: [.75, .75, .8], a: .45 * (1 - k / 1.6), f: CELL.blob0 + (i % 2)}); } } }
  // flash powder: a white burst + a puff of smoke rising over the crowd
  for (const f of FLASHES_C) { const k = tv(t) - f.t; if (k < 0 || k > 2.2 || t > BANG + .5) continue; if (k < .1) add.push({x: f.p.x, y: f.p.y, z: f.p.z, s: .6, r: 0, c: [2.5, 2.5, 2.6], a: 1 - k / .1, f: CELL.dot});
    for (let i = 0; i < 6; i++) norm.push({x: f.p.x + (rnd(i, 7) - .5) * .4, y: f.p.y + .2 + .5 * k, z: f.p.z, s: .35 + .3 * k, r: i, c: [.85, .85, .88], a: .35 * (1 - k / 2.2), f: CELL.blob0 + (i % 2)}); }
  // the speech: in his coat (hidden) -> pulled out (L03) -> the void spin (L03-L04) -> held up on stage (L06)
  const sp = w.speech; sp.g.visible = false; sp.setGlow(0);
  if (t >= T.pulled - .1 && t < T.speech + .3) { const k = ss(T.pulled - .1, T.speech - .05, t), a = cardPt(hm, SPEECH_DES[0], SPEECH_DES[1], -.02), b = cardPt(hm, 330, 420, .4);
    sp.g.visible = true; sp.g.position.copy(a.p.clone().lerp(b.p, k)); sp.g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(a.R, a.U, a.F)); sp.g.rotateZ(.4 * (1 - k) - .1); }
  if (t >= T.l6 - .06 && t < T.l7 - .06) { const lift = ss(T.l6 - .06, T.l6 + .5, t), a = cardPt(hm, 70, 300 + 120 * (1 - lift), .22);
    sp.g.visible = true; sp.g.position.copy(a.p).add(V(0, .015 * Math.sin(t * 6), 0)); sp.g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(a.R, a.U, a.F)); sp.g.rotateZ(.12); sp.setGlow(.6); }
  // the void: a slow spin in the spotlight, light streaming through the hole
  const sv = w.speechV; { const k = t - T.speech; sv.g.rotation.set(.15 * Math.sin(t * .7), Math.PI * .1 + k * .9, .08); sv.g.position.y = 1.5 + .01 * Math.sin(t * 2); sv.setGlow(clamp01(k * 2));
    if (locOf(cam) === 'void') { const hole = sv.g.localToWorld(V(HOLE[0], HOLE[1], 0)), back = V(0, 9, .5).add(V(VX, 0, 0)), d = hole.clone().sub(back).normalize();
      for (let j = 0; j < 160; j++) { const q = hole.clone().addScaledVector(d, j * .004); add.push({x: q.x, y: q.y, z: q.z, s: .004 + j * .00012, r: 0, c: [1.2, 1.05, .8], a: .25 * (1 - j / 160), f: CELL.dot}); }
      for (let i = 0; i < 40; i++) { const p = V(VX + (rnd(i, 1) - .5) * 1.4, 1 + 1.4 * ((rnd(i, 2) + t * .03) % 1), (rnd(i, 3) - .5) * 1.4); add.push({x: p.x, y: p.y, z: p.z, s: .006, r: 0, c: [1, .95, .8], a: .5, f: CELL.dot}); } }
    // "folded in half": the stack fans open a little and closes again
    const fan = ss(T.folded - .05, T.folded + .35, t) * (1 - ss(T.bullet4 - .5, T.bullet4 - .1, t)); sv.g.scale.set(1, 1, 1 + 2.5 * fan); }
  // the X-ray: holes appear as the bullet passes each page; paper dust; the case punched
  const xb = xBulletX(t); w.xbullet.position.copy(XB(xb)); orient(w.xbullet, V(1, 0, 0)); w.xbullet.scale.setScalar(1.6);
  w.layers.holes.forEach((h, i) => { h.visible = xb >= L0 + i * GAP; });
  w.xcase.setHit(clamp01((xb - CASE_X) / .02));
  if (locOf(cam) === 'xray') { w.layers.holes.forEach((_, i) => { const px = L0 + i * GAP, k = (xb - px) / .25; if (k < 0 || k > 1) return; const p = XB(px);
      for (let j = 0; j < 4; j++) norm.push({x: p.x + .02 * k * rnd(i * 4 + j, 1), y: p.y + (rnd(i * 4 + j, 2) - .5) * .05 * k, z: p.z + (rnd(i * 4 + j, 3) - .5) * .05 * k, s: .006, r: j, c: [.95, .92, .85], a: .9 * (1 - k), f: CELL.dot}); });
    for (let j = 1; j < 12; j++) { const p = XB(xb - j * .012); add.push({x: p.x, y: p.y, z: p.z, s: .01, r: 0, c: [.5, 1.4, 2.2], a: .5 * (1 - j / 12) * (t < TSTOP ? 1 : 0), f: CELL.dot}); }
    { const k = t - TC; if (k > 0 && k < .8) for (let i = 0; i < 24; i++) { const a = rnd(i, 5) * 6.28, r = .08 * k * (.5 + rnd(i, 6)); const p = XB(CASE_X); add.push({x: p.x - .01, y: p.y + Math.cos(a) * r, z: p.z + Math.sin(a) * r, s: .005, r: 0, c: [2.2, 1.8, 1.2], a: 1 - k / .8, f: CELL.dot}); } } }
  // the moose: the house throws hats + programme paper
  { const k = t - T.moose - .47; if (k > 0 && k < 3.5 && locOf(cam) === 'hall') for (let i = 0; i < 160; i++) { const t0 = rnd(i, 1) * 1.2, kk = k - t0; if (kk < 0) continue;
      const p = V(HX - 10 + 20 * rnd(i, 2), 1.4 + 1.5 * rnd(i, 3) + 4 * kk - 2.2 * kk * kk, 4 + 16 * rnd(i, 4)); if (p.y < .5) continue;
      norm.push({x: p.x, y: p.y, z: p.z, s: .12, r: kk * 6 + i, c: rnd(i, 5) > .5 ? [.92, .9, .82] : [.12, .1, .1], a: 1, f: CELL.dot}); } }
  w.norm.set(norm, cam); w.add.set(add, cam);
};

// ---------------- camera ----------------
type Anchor = 'bullet' | 'xb' | 'hero';
type Key = {t: number; p: number[]; l: number[]; fov: number; thru?: boolean; a?: Anchor; f?: number[]};
const K = (t: number, p: number[], l: number[], fov: number, o: Partial<Key> = {}): Key => ({t, p, l, fov, ...o});
const anchorAt = (a: Anchor | undefined, t: number) => !a ? V(0, 0, 0) : a === 'bullet' ? (bulletAt(Math.min(t, HIT)) ?? MZ.clone()) : a === 'xb' ? XB(xBulletX(t)) : walkPos(t);
type Shot = {at: number; keys: [number, number[], number[], number, Partial<Key>?][]};
const a3 = (a: V3, x: number, y: number, z: number) => [a.x + x, a.y + y, a.z + z];
const HEAD_CAR = heroAt(H_CAR, .745), HEAD_ST = heroAt(H_STAGE, .745);
const BEH = BDIR.clone().multiplyScalar(-.2).add(V(0, .045, 0)).add(V(0, 1, 0).cross(BDIR).normalize().multiplyScalar(.012));
const SHOTS: Shot[] = [
  // L01 cold open: a Dutch-angle wide over the crowd's heads at the big man waving from the open car, flashes popping
  {at: 0, keys: [[0, [3.4, 1.9, 8.4], a3(H_CAR, 0, 1.4, 0), 40, {f: HEAD_CAR.toArray()}], [1, [3.0, 1.85, 7.4], a3(H_CAR, 0, 1.45, 0), 36]]},
  // the pistol rising: a side-on close-up, the gun across the frame toward the big man; then the silent freeze (dead still)
  {at: T.crowd - .3, keys: [[0, G_HAND.clone().add(SIDE.clone().multiplyScalar(.85)).add(V(0, -.22, 0)).addScaledVector(DIR, .05).toArray(), G_HAND.clone().addScaledVector(DIR, .1).toArray(), 40, {f: G_HAND.toArray()}],
    [FZ0, G_HAND.clone().add(SIDE.clone().multiplyScalar(.7)).add(V(0, -.2, 0)).addScaledVector(DIR, .05).toArray(), G_HAND.clone().addScaledVector(DIR, .1).toArray(), 38],
    [1, G_HAND.clone().add(SIDE.clone().multiplyScalar(.7)).add(V(0, -.2, 0)).addScaledVector(DIR, .05).toArray(), G_HAND.clone().addScaledVector(DIR, .1).toArray(), 38]]},
  // BANG: side-on, the gunman's arm and the big man in one frame (the impact frames)
  {at: BANG - .02, keys: [[0, [6.4, 1.7, 1.9], [.6, 1.55, 1.8], 44, {f: MZ.toArray()}], [1, [6.2, 1.7, 1.9], [.6, 1.55, 1.8], 44]]},
  // bullet time: right behind the bullet, crawling across the gap into the coat
  {at: BT0, keys: [[0, BEH.toArray(), BDIR.clone().multiplyScalar(1).toArray(), 46, {a: 'bullet', f: [0, 0, 0]}], [1, BEH.clone().multiplyScalar(.8).toArray(), BDIR.toArray(), 42, {a: 'bullet', f: [0, 0, 0]}]]},
  // L02 (after the manga page): him, steady, hand on his coat; focus lines
  {at: PA1, keys: [[0, a3(H_CAR, .35, 1.6, 1.8), a3(H_CAR, -.05, 1.42, 0), 38, {f: HEAD_CAR.toArray()}], [1, a3(H_CAR, .3, 1.55, 1.6), a3(H_CAR, -.05, 1.42, 0), 36]]},
  // "so the bullet hadn't reached his lungs": push to the chest (the X-ray lungs)
  {at: Math.max(PA1 + .6, T.so2 - .05), keys: [[0, a3(CHEST, .15, .3, 2.2), a3(CHEST, 0, .2, 0), 40], [1, a3(CHEST, .1, .28, 1.9), a3(CHEST, 0, .2, 0), 40]]},
  // L03: his hand in the coat; the speech comes out
  {at: T.l3 - .05, keys: [[0, a3(CHEST, .3, .3, 1.9), a3(CHEST, .05, .15, 0), 40, {f: CHEST.toArray()}], [1, a3(CHEST, .25, .3, 1.6), a3(CHEST, .05, .15, 0), 40]]},
  // "his speech": the reveal: the speech spinning alone in a spotlight
  {at: T.speech - .02, keys: [[0, [VX, 1.56, .62], [VX, 1.5, 0], 34, {f: [VX, 1.5, 0]}], [1, [VX + .22, 1.6, .5], [VX, 1.5, 0], 32]]},
  {at: T.folded - .05, keys: [[0, [VX + .34, 1.53, .32], [VX, 1.5, 0], 34, {f: [VX, 1.5, 0]}], [1, [VX + .3, 1.55, .26], [VX, 1.5, 0], 32]]},
  // the X-ray: side-on, tracking the bullet through the pages
  {at: T.bullet4 - .05, keys: [[0, [.06, .07, .5], [.04, 0, 0], 40, {a: 'xb', f: [0, 0, 0]}], [1, [.04, .06, .42], [.04, 0, 0], 38, {a: 'xb', f: [0, 0, 0]}]]},
  // the case: close as it punches through and stops
  {at: TC - .25, keys: [[0, XB(CASE_X).add(V(-.05, .07, .34)).toArray(), XB(CASE_X + .04).toArray(), 36, {f: XB(CASE_X).toArray()}], [1, XB(CASE_X).add(V(-.02, .06, .28)).toArray(), XB(CASE_X + .05).toArray(), 34]]},
  // L05: the aides point at the car, he looks the other way
  {at: T.l5 - .06, keys: [[0, [-.4, 1.6, 5.6], [-.5, 1.45, 1.8], 42, {f: a3(H_ST, 0, 1.6, 0)}], [1, [-.5, 1.55, 5.1], [-.5, 1.45, 1.8], 40]]},
  // "He went to the stage instead": Dutch-angle tracking walk, coat flapping, the stage door ahead
  {at: T.he5 - .05, keys: [[0, [2.4, 1.3, 3.4], [-1.6, 1.5, -1.4], 40, {a: 'hero', f: [0, 1.6, 0]}], [1, [2.1, 1.3, 3.0], [-1.8, 1.55, -1.7], 38, {a: 'hero', f: [0, 1.6, 0]}]]},
  // L06: the low-angle hero shot under the stage lights, the holed speech held high
  {at: T.l6 - .06, keys: [[0, [HX + .7, 1.2, 3.8], a3(H_STAGE, 0, 1.35, 0), 40, {f: HEAD_ST.toArray()}], [1, [HX + .55, 1.25, 3.3], a3(H_STAGE, 0, 1.38, 0), 38]]},
  // "that I have just been shot": from the stage over his shoulder: a thousand faces, a gasp
  {at: T.that6 - .05, keys: [[0, a3(H_STAGE, -.9, 1.9, -.9), [HX + .6, 1.2, 12], 50, {f: [HX, 1.2, 8]}], [1, a3(H_STAGE, -.85, 1.85, -.8), [HX + .6, 1.2, 12], 48]]},
  // "But it takes more than that to kill a bull moose": the push-in, low
  {at: T.but6 - .05, keys: [[0, [HX + .4, 1.35, 2.6], a3(H_STAGE, 0, 1.42, 0), 38, {f: HEAD_ST.toArray()}], [1, [HX + .25, 1.55, 1.75], a3(H_STAGE, 0, 1.45, 0), 34]]},
  // MOOSE: the impact (same frame, held), then the ROAR from the back of the house
  {at: T.moose - .02, keys: [[0, [HX + .3, 1.5, 1.9], a3(H_STAGE, 0, 1.45, 0), 36, {f: HEAD_ST.toArray()}], [1, [HX + .3, 1.5, 1.9], a3(H_STAGE, 0, 1.45, 0), 36]]},
  {at: T.moose + .47, keys: [[0, [HX + 2.4, 3.4, 9.5], a3(H_STAGE, 0, 1.2, 0), 40, {f: a3(H_STAGE, 0, 1.4, 0)}], [1, [HX + 2.0, 3.2, 8.4], a3(H_STAGE, 0, 1.25, 0), 38]]},
  // L07 "He spoke for fifty minutes": the time-lapse wide
  {at: T.l7 - .05, keys: [[0, [HX - 3.2, 3.3, 9.2], a3(H_STAGE, 0, 1.2, 0), 40, {f: a3(H_STAGE, 0, 1.4, 0)}], [1, [HX - 2.4, 3.0, 8.0], a3(H_STAGE, 0, 1.2, 0), 38]]},
  // "And the bullet stayed in his chest for the rest of his life": the slow push-in; end on the line
  {at: T.and7 - .05, keys: [[0, [HX + .45, 2.3, 3.6], a3(H_STAGE, 0, 1.3, 0), 36, {f: a3(H_STAGE, 0, 1.4, 0)}], [1, [HX + .15, 2.35, 1.9], a3(H_STAGE, 0, 1.35, 0), 30]]},
];
const KEYS: Key[] = SHOTS.flatMap((sh, i) => { const nx = i + 1 < SHOTS.length ? SHOTS[i + 1].at - .002 : END + 1;
  return sh.keys.map(([t, p, l, fov, o], j) => K(j === 0 ? sh.at : t === 1 ? nx : t, p, l, fov, {...o})); });
const KICKS: [number, number, number][] = [[BANG, .5, .035], [HIT, .4, .02], [TC, .35, .015], [T.moose, .6, .03]];
const shakeAt = (t: number) => KICKS.reduce((m, [t0, d, a]) => m + (t >= t0 && t < t0 + d ? a * (1 - (t - t0) / d) : 0), 0) + (t > T.moose + .47 && t < T.l7 ? .004 : 0);
const keyWorld = (k: Key, t: number) => { const o = anchorAt(k.a, t); return {p: V(k.p[0], k.p[1], k.p[2]).add(o), l: V(k.l[0], k.l[1], k.l[2]).add(o), fov: k.fov, f: k.f ? V(k.f[0], k.f[1], k.f[2]).add(o) : null}; };
const cr = (a: V3, b: V3, c: V3, d: V3, s: number) => { const s2 = s * s, s3 = s2 * s, L = c.distanceTo(b);
  const m1 = c.clone().sub(a).multiplyScalar(L / Math.max(1e-6, L + b.distanceTo(a))), m2 = d.clone().sub(b).multiplyScalar(L / Math.max(1e-6, L + d.distanceTo(c)));
  return V(0, 0, 0).addScaledVector(b, 2 * s3 - 3 * s2 + 1).addScaledVector(m1, s3 - 2 * s2 + s).addScaledVector(c, -2 * s3 + 3 * s2).addScaledVector(m2, s3 - s2); };
export const camAt = (t: number) => {
  const keys = KEYS, runs: {a: number; b: number}[] = []; { let a = 0; for (let i = 1; i < keys.length; i++) if (!keys[i].thru) { runs.push({a, b: i}); a = i; } }
  const run = runs.find(r => t < keys[r.b].t) ?? runs[runs.length - 1];
  const ta = keys[run.a].t, tb = keys[run.b].t, tau = ta + smooth((t - ta) / (tb - ta)) * (tb - ta);
  let i = run.a; while (i < run.b - 1 && tau >= keys[i + 1].t) i++;
  const s = clamp01((tau - keys[i].t) / (keys[i + 1].t - keys[i].t));
  const g = (j: number) => keyWorld(keys[Math.max(run.a, Math.min(run.b, j))], t);
  const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
  const f = keyWorld(keys[run.a], t).f;
  return {p: cr(a.p, b.p, c.p, d.p, s), l: cr(a.l, b.l, c.l, d.l, s), fov: lerp(b.fov, c.fov, s), f}; };

// ---------------- captions (number words shown as digits) ----------------
const NUMW: Record<string, number> = {one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100, thousand: 1000};
const bare = (s: string) => s.toLowerCase().replace(/[^a-z-]/g, '');
const isNum = (s: string) => { const b = bare(s); return b.length > 0 && b.split('-').every(p => p in NUMW); };
type Tok = {text: string; start: number; end: number; line: string};
const TOKS: Tok[] = W.map(w => ({text: isNum(w.word) ? String(bare(w.word).split('-').reduce((m, p) => m + NUMW[p], 0)) : w.word.replace(/^"|[.,!?:"]+$/g, '').replace(/"/g, '').toUpperCase(), start: w.start, end: w.end, line: w.line}));
const GROUPS: Tok[][] = (() => { const gs: Tok[][] = []; let g: Tok[] = []; const flush = () => { if (g.length) gs.push(g); g = []; };
  TOKS.forEach((tk, i) => { if (i && TOKS[i - 1].line !== tk.line) flush(); g.push(tk); if (g.length === 2) flush(); }); flush(); return gs; })();
const captionAt = (t: number) => { const g = GROUPS.find((gr, i) => t >= gr[0].start - .05 && t < Math.min(gr[gr.length - 1].end + .2, GROUPS[i + 1]?.[0].start ?? 1e9)); return g ? g.map(x => x.text).join(' ') : ''; };

// ---------------- the anime overlay ----------------
const IMPACTS: Impact[] = [{t: BANG, p: MZ.clone(), big: 1}, {t: TC, p: XB(CASE_X), big: .5}, {t: T.moose, p: HEAD_ST.clone(), big: 1}];
type Label = {a: number; b: number; text: string; x: number; y: number; size: number; col: string; rot: number};
const LABELS: Label[] = [
  {a: T.l4 - .02, b: T.bullet4 - .05, text: '50 PAGES', x: .5, y: .18, size: 170, col: '#ffd23a', rot: -.05},
  {a: T.l7 + .1, b: T.and7 - .05, text: '50 MINUTES', x: .5, y: .18, size: 150, col: '#ffd23a', rot: -.05},
];
const FLASHES = [{t: HIT, d: .45}, {t: T.speech - .02, d: .2}];
type SfxW = {t: number; d: number; text: string; x: number; y: number; size: number; rot: number; col: string; p?: V3};
const SFXW: SfxW[] = [
  {t: BANG + .47, d: .9, text: 'BANG!!', x: .5, y: .24, size: 250, rot: -.12, col: '#ffffff'},
  {t: PA0 + .1, d: .6, text: 'DOKUN', x: .74, y: .2, size: 110, rot: .12, col: '#ff5a5a'},
  {t: PA0 + .75, d: .6, text: 'DOKUN', x: .26, y: .52, size: 110, rot: -.1, col: '#ff5a5a'},
  {t: TC + .02, d: .6, text: 'KRNK!', x: 0, y: -.14, size: 140, rot: .12, col: '#bfe6ff', p: XB(CASE_X)},
  {t: T.moose + .47, d: 1.3, text: 'ROAR!!', x: .5, y: .2, size: 240, rot: -.1, col: '#ffd23a'},
];
const ROLLS: [number, number, number][] = [[0, T.crowd - .3, .14], [BANG - .02, BT0, .12], [T.he5 - .05, PAN0, -.16], [T.l6 - .06, T.that6 - .05, .08]];
const rollAt = (t: number) => { for (const [a, b, r] of ROLLS) if (t >= a && t < b) return r; return 0; };
type Panel = {poly: number[][]; p: V3; l: V3; fov: number; at: number; from: number; pre?: (w: WorldR, t: number, cam: V3) => void};
const POLYS = [[[0, 0], [1, 0], [1, .29], [0, .36]], [[0, .38], [1, .31], [1, .64], [0, .71]], [[0, .73], [1, .66], [1, 1], [0, 1]]];
/** page A (L02): his eyes snapping wide / his hand pressing the coat / the gunman tackled */
const PANELS_A: Panel[] = [
  {poly: POLYS[0], p: HEAD_CAR.clone().add(V(.05, -.1, 1.05)), l: HEAD_CAR.clone().add(V(0, -.1, 0)), fov: 30, at: PA0, from: -1},
  {poly: POLYS[1], p: CHEST.clone().add(V(.25, .1, .8)), l: CHEST.clone(), fov: 36, at: PA0 + .25, from: 1},
  {poly: POLYS[2], p: GUN.clone().add(V(1.6, 1.4, 2.6)), l: GUN.clone().add(V(0, .6, 0)), fov: 40, at: PA0 + .5, from: -1}];
/** page B (the silent beat): the stage door / his hand on the rail / the faces in the dark */
const DOOR_H = STAGE_DOOR.clone().add(V(.85, 0, 1.4)), RAIL_H = RAIL.clone().add(V(.6, .55, .2));
const PANELS_B: Panel[] = [
  {poly: POLYS[0], p: STAGE_DOOR.clone().add(V(-1.7, .6, 4.4)), l: STAGE_DOOR.clone().add(V(.4, 1.7, 0)), fov: 40, at: PAN0, from: -1,
    pre: (w, t, cam) => { w.hero.k.mesh.position.copy(DOOR_H); faceCards(w.scene, w.cam!); heroDraw(w, t, cam, 'door'); }},
  {poly: POLYS[1], p: RAIL.clone().add(V(1.0, 1.75, 1.7)), l: RAIL.clone().add(V(.55, 1.45, .62)), fov: 34, at: PAN0 + .3, from: 1,
    pre: (w, t, cam) => { w.hero.k.mesh.position.copy(RAIL_H); faceCards(w.scene, w.cam!); heroDraw(w, t, cam, 'rail'); }},
  {poly: POLYS[2], p: V(HX - .3, STAGE_Y + 1.7, 1.4), l: V(HX + .4, 1.0, 10), fov: 44, at: PAN0 + .6, from: -1,
    pre: w => { w.hero.k.mesh.visible = false; }}];
const drawLabel = (g: CanvasRenderingContext2D, W: number, H: number, text: string, x: number, y: number, size: number, col: string, rot: number, pop: number) => {
  const sc = W / 1080; g.save(); g.translate(x * W, y * H); g.rotate(rot); g.scale(pop, pop);
  g.font = `${size * sc}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = 26 * sc; g.strokeStyle = '#111'; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); };
/** the X-ray lungs (L02) / the bullet still in his chest (L07): cyan line art over the chest, the bullet a hot dot */
const drawXrayChest = (g: CanvasRenderingContext2D, Wd: number, cx: number, cy: number, s: number, a: number, lungs: boolean, t: number) => {
  const sc = Wd / 1080 * s; g.save(); g.globalAlpha = a; g.translate(cx, cy);
  g.fillStyle = 'rgba(10,40,70,.55)'; g.beginPath(); g.ellipse(0, 0, 330 * sc, 380 * sc, 0, 0, 6.3); g.fill();
  g.strokeStyle = '#7fe0ff'; g.lineWidth = 6 * sc; g.shadowColor = '#7fe0ff'; g.shadowBlur = 20 * sc;
  for (let i = 0; i < 6; i++) { const y = -220 * sc + i * 70 * sc; g.beginPath(); g.ellipse(0, y + 60 * sc, 260 * sc, 70 * sc, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); }   // ribs
  g.beginPath(); g.moveTo(0, -300 * sc); g.lineTo(0, 260 * sc); g.stroke();                                               // sternum
  if (lungs) for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(sd * 120 * sc, 20 * sc, 95 * sc, 200 * sc, sd * .15, 0, 6.3); g.stroke(); }
  // the bullet: a red-hot slug in the chest wall, short of the lung
  const bx = -230 * sc, by = -120 * sc, pulse = .8 + .2 * Math.sin(t * 12);
  g.shadowColor = '#ff4030'; g.shadowBlur = 40 * sc; g.fillStyle = '#ff5a3a'; g.beginPath(); g.ellipse(bx, by, 22 * sc * pulse, 14 * sc * pulse, .4, 0, 6.3); g.fill();
  g.shadowBlur = 0; g.strokeStyle = '#ff5a3a'; g.lineWidth = 5 * sc; g.beginPath(); g.arc(bx, by, (60 + 30 * ((t * 1.5) % 1)) * sc, 0, 6.3); g.globalAlpha = a * (1 - (t * 1.5) % 1); g.stroke();
  g.restore(); };
const drawOverlay = (g: CanvasRenderingContext2D, Wd: number, Hd: number, t: number, camera: THREE.PerspectiveCamera, w: World) => {
  g.clearRect(0, 0, Wd, Hd);
  const scr = (p: V3) => { const q = p.clone().project(camera); return [(q.x * .5 + .5) * Wd, (-q.y * .5 + .5) * Hd, q.z] as const; };
  // focus lines onto the pistol rising (and held through the freeze); onto him after the hit; the stage push
  if (t > T.crowd - .3 && t < BANG) { const [x, y] = scr(G_HAND); drawFocusLines(g, Wd, Hd, x, y, .85, tv(t)); }
  if (t > PA1 && t < Math.max(PA1 + .6, T.so2 - .05)) drawFocusLines(g, Wd, Hd, Wd / 2, Hd * .38, .7, t);
  if (t > T.but6 - .05 && t < T.moose) drawFocusLines(g, Wd, Hd, Wd / 2, Hd * .36, .5 + .4 * ss(T.but6, T.moose, t), t);
  // bullet time: speed lines streaming past toward the coat
  if (t > BT0 && t < HIT) { const [x, y] = scr(CHEST); drawSpeedLines(g, Wd, Hd, x, y, .8, t * .25, '#ffffff', .25); }
  // the speech reveal: radial speed lines
  if (t > T.speech - .02 && t < T.speech + .6) drawSpeedLines(g, Wd, Hd, Wd / 2, Hd * .5, 1 - (t - T.speech) / .6, t, '#ffffff', .32);
  if (t > T.bullet4 - .05 && t < TC) { const [x, y] = scr(XB(xBulletX(t))); drawSpeedLines(g, Wd, Hd, x, y, .45, t, '#bfe6ff', .22); }
  // the X-ray page counter
  if (t > T.bullet4 && t < T.l5 - .06 && xBulletX(t) > L0) { const n = Math.min(50, Math.max(0, Math.round(50 * clamp01((xBulletX(t) - L0) / (NS * GAP))))); drawLabel(g, Wd, Hd, n >= 50 ? 'ALL 50 PAGES' : `PAGE ${n}`, .5, .17, 120, '#bfe6ff', -.04, 1); }
  if (t > TSTOP - .2 && t < T.l5 - .06) { const [x, y] = scr(XB(STOP_X)), k = ss(TSTOP - .2, TSTOP + .1, t), sc = Wd / 1080; g.save(); g.strokeStyle = '#ff5a3a'; g.lineWidth = 10 * sc; g.globalAlpha = k; g.beginPath(); g.arc(x, y, 90 * sc * (1.5 - .5 * k), 0, 6.3); g.stroke(); g.restore(); }
  // the X-ray chest: L02 (the lungs) and L07 (the bullet stays)
  { const a = (t > Math.max(PA1 + .6, T.so2 - .05) + .15 && t < T.l3 - .06) ? ss(T.so2, T.so2 + .3, t) : t > T.bullet7 - .1 ? ss(T.bullet7 - .1, T.bullet7 + .3, t) * .9 : 0;
    if (a > 0) { const c = cardPt(w.hero.k.mesh, 300, 540).p, [x, y] = scr(c), r = scr(cardPt(w.hero.k.mesh, 420, 540).p)[0] - x; drawXrayChest(g, Wd, x, y, .6 * Math.abs(r) / (300 * Wd / 1080), a, t < T.l3, t); } }
  // the time-lapse clock (L07): a dial with a sweeping hand
  if (t > T.l7 && t < T.and7 - .05) { const sc = Wd / 1080, x = Wd * .5, y = Hd * .36, k = clamp01((t - T.l7) / (T.and7 - T.l7));
    g.save(); g.fillStyle = 'rgba(250,245,230,.92)'; g.strokeStyle = '#111'; g.lineWidth = 14 * sc; g.beginPath(); g.arc(x, y, 120 * sc, 0, 6.3); g.fill(); g.stroke();
    g.fillStyle = 'rgba(255,90,58,.6)'; g.beginPath(); g.moveTo(x, y); g.arc(x, y, 110 * sc, -Math.PI / 2, -Math.PI / 2 + k * 5 / 6 * 6.283); g.closePath(); g.fill();
    g.lineWidth = 10 * sc; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(-Math.PI / 2 + k * 6.283 * 5 / 6) * 100 * sc, y + Math.sin(-Math.PI / 2 + k * 6.283 * 5 / 6) * 100 * sc); g.stroke(); g.restore(); }
  // manga sound words
  for (const S of SFXW) { const k = (t - S.t) / S.d; if (k < 0 || k > 1) continue; let x = S.x * Wd, y = S.y * Hd;
    if (S.p) { const q = scr(S.p); x = Math.min(Wd * .78, Math.max(Wd * .22, q[0] + S.x * Wd)); y = Math.min(Hd * .8, Math.max(Hd * .18, q[1] + S.y * Hd)); }
    drawSfx(g, Wd, S.text, x, y, S.size, S.rot, k, FONT, S.col, Math.floor(S.t * 7)); }
  const ip = impactPhase(t, IMPACTS); if (ip) { const [x, y] = scr(ip.im.p); drawImpact(g, Wd, Hd, x, y, ip.f, ip.im.big, Math.floor(ip.im.t * 10)); }
  for (const f of FLASHES) { const k = (t - f.t) / f.d; if (k >= 0 && k < 1) { g.save(); g.globalAlpha = k < .4 ? 1 : 1 - (k - .4) / .6; g.fillStyle = '#ffffff'; g.fillRect(0, 0, Wd, Hd); g.restore(); } }
  for (const L of LABELS) if (t >= L.a && t < L.b) { const k = (t - L.a) * 30, pop = k < 4 ? 1.8 - .8 * (k / 4) : 1 + .02 * Math.sin(t * 9); drawLabel(g, Wd, Hd, L.text, L.x, L.y, L.size, L.col, L.rot, pop); }
};

let ATLAS: THREE.Texture | null = null; void ATLAS;
export type DebugCam = {t: number; p?: number[]; l?: number[]; fov?: number; nolens?: boolean; probe?: boolean; off?: string[]};
type WorldR = World & {cam?: THREE.PerspectiveCamera};
export const SpeechShort: React.FC<{cam?: DebugCam}> = ({cam}: {cam?: DebugCam}) => {
  const canvas = useRef<HTMLCanvasElement>(null), over = useRef<HTMLCanvasElement>(null), pan = useRef<HTMLCanvasElement>(null), frame0 = useCurrentFrame(), frame = cam ? Math.round(cam.t * FPS) : frame0, {width, height} = useVideoConfig();
  const [st, setSt] = useState<{env: THREE.DataTexture; atlas: THREE.Texture} | null>(null), [handle] = useState(() => delayRender('assets', {timeoutInMilliseconds: 240000}));
  useLayoutEffect(() => { Promise.all([new RGBELoader().loadAsync(staticFile('lib/meadow_2.hdr')), loadAtlas(p => staticFile(`lib/${p}`)), document.fonts.load(`120px ${FONT}`).catch(() => null)])
      .then(([env, atlas]) => { setSt({env, atlas}); continueRender(handle); }).catch(e => { console.error(e); continueRender(handle); }); }, [handle]);
  const S = useRef<{renderer?: THREE.WebGLRenderer; w?: WorldR; camera?: THREE.PerspectiveCamera; composer?: EffectComposer; lens?: LensBlur; ao?: {enabled: boolean}}>({});
  useLayoutEffect(() => () => { S.current.composer?.dispose(); S.current.renderer?.dispose(); }, []);
  useLayoutEffect(() => {
    if (!st) return; const R = S.current, t = frame / FPS;
    if (!R.renderer) { R.renderer = new THREE.WebGLRenderer({canvas: canvas.current!, antialias: false, preserveDrawingBuffer: true}); R.renderer.setSize(width, height, false);
      R.w = buildWorld(R.renderer, st.env, st.atlas); R.camera = new THREE.PerspectiveCamera(40, width / height, .005, 2000); R.camera.layers.enable(NOINK); R.w.cam = R.camera;
      const {composer, lens, ao} = makePost(R.renderer, R.w.scene, R.camera, width, height); R.composer = composer; R.lens = lens; R.ao = ao; }
    if (R.ao) R.ao.enabled = !cam?.off?.includes('ao');
    const w = R.w!, camera = R.camera!;
    const c = cam?.p ? {p: V(cam.p[0], cam.p[1], cam.p[2]), l: V(cam.l![0], cam.l![1], cam.l![2]), fov: cam.fov ?? 40, f: null as V3 | null} : camAt(t), shake = cam?.p ? 0 : shakeAt(t);
    const dist = c.p.distanceTo(c.l); c.l.add(V(Math.sin(t * 71) * shake * dist, Math.sin(t * 53 + 1) * shake * dist, 0));
    const place = (p: V3, l: V3, fov: number, roll: number) => { camera.fov = fov; camera.position.copy(p); camera.up.set(0, 1, 0); camera.lookAt(l); if (roll) camera.rotateZ(roll);
      const d = p.distanceTo(l); camera.near = d < 1 ? .004 : .05; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); };
    const frameAt = (p: V3, l: V3, fov: number, roll: number, f: V3 | null, blurK = 1) => {
      place(p, l, fov, roll); setLook(w, t, p, l);
      setCast(w, t); w.scene.updateMatrixWorld(true); faceCards(w.scene, camera); w.scene.updateMatrixWorld(true);
      w.scene.traverse(o => { if (o.userData.shadow) (o.userData.shadow as THREE.Object3D).visible = o.visible; });
      setProps(w, t, camera); w.scene.updateMatrixWorld(true); drawCast(w, t, p); w.scene.updateMatrixWorld(true);
      const fd = f ? p.distanceTo(f) : p.distanceTo(l); R.lens!.focus = fd; R.lens!.cInf = cam?.nolens ? 0 : blurK * (fd < .8 ? 3 : 2.4 * (1 - ss(2, 8, fd))); };
    frameAt(c.p, c.l, c.fov, cam?.p ? 0 : rollAt(t), c.f);
    if (cam?.off) { const off = cam.off; w.norm.mesh.visible = !off.includes('norm'); w.add.mesh.visible = !off.includes('add'); w.scene.traverse(o => { if (o.name && off.includes(o.name)) o.visible = false; }); }
    const pageOn = !cam?.p && (panelsA(t) || panelsB(t));
    if (!pageOn) R.composer!.render();
    const pg = pan.current?.getContext('2d');
    if (pg) { pg.clearRect(0, 0, width, height);
      if (pageOn) { const PS = panelsA(t) ? PANELS_A : PANELS_B; pg.fillStyle = '#ffffff'; pg.fillRect(0, 0, width, height);
        for (const P of PS) { const k = (t - P.at) / .12; if (k < 0) continue;
          frameAt(P.p, P.l, P.fov, 0, P.l, .5); P.pre?.(w, t, P.p); w.scene.updateMatrixWorld(true); faceCards(w.scene, camera); w.scene.updateMatrixWorld(true);
          if (R.ao) R.ao.enabled = false; R.composer!.render(); if (R.ao) R.ao.enabled = true;
          const ys = P.poly.map(q => q[1] * height), y0 = Math.min(...ys), y1 = Math.max(...ys), bh = y1 - y0, dx = (1 - smooth(Math.min(1, k))) * P.from * width;
          pg.save(); pg.translate(dx, 0); pg.beginPath(); P.poly.forEach(([x, y], i) => i ? pg.lineTo(x * width, y * height) : pg.moveTo(x * width, y * height)); pg.closePath(); pg.clip();
          pg.drawImage(canvas.current!, 0, (height - bh) / 2, width, bh, 0, y0, width, bh);
          if (k < 1) { pg.fillStyle = `rgba(255,255,255,${1 - k})`; pg.fillRect(0, y0, width, bh); }
          pg.restore(); pg.save(); pg.translate(dx, 0); pg.lineWidth = 14 * width / 1080; pg.strokeStyle = '#111'; pg.lineJoin = 'miter'; pg.beginPath();
          P.poly.forEach(([x, y], i) => i ? pg.lineTo(x * width, y * height) : pg.moveTo(x * width, y * height)); pg.closePath(); pg.stroke(); pg.restore(); }
        { const P = PS[0]; pg.save(); pg.beginPath(); P.poly.forEach(([x, y], i) => i ? pg.lineTo(x * width, y * height) : pg.moveTo(x * width, y * height)); pg.closePath(); pg.clip();
          drawFocusLines(pg, width, height * .36, width / 2, height * .17, .8, t); pg.restore(); }
        frameAt(c.p, c.l, c.fov, rollAt(t), c.f); } }
    const og = over.current?.getContext('2d'); if (og) drawOverlay(og, width, height, t, camera, w);
    if (cam?.probe) { const el = document.getElementById('probe'); if (el) { const hm = w.hero.k.mesh, r = (v: V3) => v.toArray().map(x => +x.toFixed(2)); el.innerText = 'c=' + JSON.stringify({p: r(c.p), l: r(c.l), gun: r(w.gun.k.mesh.position), pis: r(w.pistol.getWorldPosition(new THREE.Vector3())), pv: w.pistol.visible, mz: r(MZ), hp: r(hm.position), sc: r(hm.scale), head: r(cardPt(hm, 300, 230).p), chest: r(cardPt(hm, 300, 440).p), feet: r(cardPt(hm, 300, 975).p)}); } }
  }, [frame, width, height, st, cam]);
  const t = frame / FPS, cap = captionAt(t), sc = width / 1080, ip = impactPhase(t, IMPACTS), L = ip ? impactLook(ip.f, ip.im.big) : null;
  const jx = L ? (rnd(ip!.f, 3) - .5) * 40 * sc * ip!.im.big : 0, jy = L ? (rnd(ip!.f, 4) - .5) * 40 * sc * ip!.im.big : 0;
  return <AbsoluteFill style={{background: '#000', overflow: 'hidden'}}>
   <AbsoluteFill style={{transform: L ? `translate(${jx}px, ${jy}px) scale(${L.zoom})` : 'none'}}>
    <canvas ref={canvas} style={{width: '100%', height: '100%', display: 'block', filter: L ? L.filter : 'none'}} />
    {L?.tint && <AbsoluteFill style={{background: L.tint, mixBlendMode: 'multiply'}} />}
    <canvas ref={pan} width={width} height={height} style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}} />
    <canvas ref={over} width={width} height={height} style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}} />
   </AbsoluteFill>
    {cam?.probe && <div id="probe" style={{position: 'absolute', top: 60, left: 20, right: 20, color: '#0f0', fontSize: 40, fontFamily: 'monospace', wordBreak: 'break-all'}} />}
    {cap && !ip && !panelsB(t) && <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: '29%'}}>
      <div style={{fontFamily: `${FONT}, Arial Black, sans-serif`, fontSize: 104 * sc, color: '#fff', WebkitTextStroke: `${14 * sc}px #111`, paintOrder: 'stroke fill',
        letterSpacing: 1 * sc, textAlign: 'center', lineHeight: 1, whiteSpace: 'nowrap', textShadow: `0 ${6 * sc}px 0 rgba(0,0,0,.35)`}}>{cap}</div></AbsoluteFill>}
  </AbsoluteFill>;
};
void SP_H; void SP_T; void blinkFix; void raiseArms;
