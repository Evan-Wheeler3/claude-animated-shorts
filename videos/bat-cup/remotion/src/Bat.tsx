// Bat cup (script v3, owner-approved 2026-12-07). ONE place: a night ballpark. L01 he drills a cup into the end of his
// new bat in the dugout; crane out to the stadium. L02 nobody has ever hit one out, not even the champion; $50,000 on the
// scoreboard. L03 the champion mocks the bat. L04 the champion's heavy bat: crushed, but it bangs off the top of the
// wall. L05 his turn; one pitch; SILENCE + manga panels. L06 the swing: a long impact frame on the crack (14 frames on
// twos), a slow-motion hit-stop with the ball squashed on the cupped end. L07 the ball rips over the wall, out of the
// stadium, over the parking lot and into the lake. L08 $50,000 (cheque, fireworks). L09-L10 why: two bats spinning round
// the hands, the heavy tip drags, the hollow tip whips faster, a faster bat sends the ball farther. L11 real cupped ends.
// Owner rules (STYLE-LOCK 6): anime layer on our lit cards + textured sets; NO subject ever blurry (the lens focuses on
// each shot's subject; blur stays mild); longer impact frames; layered impact SFX; a silent beat before the big action.
import React, {useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {RGBELoader} from 'three/examples/jsm/loaders/RGBELoader.js';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import type {EffectComposer} from 'postprocessing';
import {NOINK} from '../../../../templates/bridge/ink';
import {bodyFront, type Costume, type Expr, type FrontOpts, type Outfit, type Pen} from '../../../../templates/bridge/toon';
import type {LensBlur} from '../../../../templates/bridge/lensblur';
import {Card, faceCards} from './kit/cards';
import {lightRig, loadCaptionFont, makePost, type Rig} from './kit/world';
import {CHAMP, CHAMP_BAT, CHAMP_C, HERO, HERO_C, HERO_CAP, PITCH, PITCH_C} from './cast';
import {CELL, loadAtlas, makeSprites, type Spr, type Sprites} from './fire';
import {BALL_R, BAT_END, SWEET, curlGeo, makeBaseball, makeBat, makeCheque, makeDrill} from './props';
import {B1, DUG, DUG_ROT, MOUND, MOUND_H, SHORE, STANDS_D, WALL_H, WATER_Y, buildStadium, wallPt, wallR, type Stadium} from './stadium';
import {drawFocusLines, drawImpact, drawSfx, drawSmear, drawSpeedLines, impactLook, impactPhase, type Impact} from './anime';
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
export const BC_FRAMES = Math.ceil(END * FPS);
export const T = {
  his1: ev('L01', 8), because: ev('L01', 11), stadium1: ev('L01', 22),
  l2: ev('L02', 0), champ2: ev('L02', 6), hit2: ev('L02', 10), money: ev('L02', 20),
  l3: ev('L03', 0), you: ev('L03', 5), now3: ev('L03', 12), light3: ev('L03', 15),
  l4: ev('L04', 0), big4: ev('L04', 6), he4: ev('L04', 9), crushes: ev('L04', 10), bangs: ev('L04', 14), wall4: ev('L04', 20),
  l5: ev('L05', 0), one5: ev('L05', 4), pitch5: ev('L05', -1, true),
  l6: ev('L06', 0), swings: ev('L06', 1), swingsE: ev('L06', 1, true),
  l7: ev('L07', 0), wall7: ev('L07', 5), stadium7: ev('L07', 9), parking: ev('L07', 12), splashes: ev('L07', 15), lake7: ev('L07', 18),
  l8: ev('L08', 0), dollars8: ev('L08', 2),
  l9: ev('L09', 0), bat9: ev('L09', 2), heavy9: ev('L09', 10), drags: ev('L09', 16),
  l10: ev('L10', 0), whip: ev('L10', 5), and10: ev('L10', 11), farther: ev('L10', 18),
  l11: ev('L11', 0), lot11: ev('L11', 8), cup11: ev('L11', 15),
};
// ---- the hits ----
const PT = .42;                                               // pitch flight (s)
const IC = T.crushes + .06;                                   // the champion's contact
const TW = Math.max(IC + 1.8, T.bangs + .04);                 // his ball bangs off the top of the wall
const IH = T.swingsE + .02;                                   // the hero's contact (as the word ends)
const FRZ = 1.15;                                             // slow-motion hit-stop: the world crawls, the camera moves
const T0 = IH + FRZ;                                          // the ball leaves
const TS = Math.max(T0 + 3.2, T.splashes + .12);              // it splashes into the lake
const PAN0 = T.pitch5 + .12, PAN1 = T.l6 - .06;               // the silent beat: manga panels
const panelsOn = (t: number) => t >= PAN0 && t < PAN1;

// ---------------- places ----------------
const LX = V(Math.cos(DUG_ROT), 0, -Math.sin(DUG_ROT)), LZ = V(Math.sin(DUG_ROT), 0, Math.cos(DUG_ROT));   // the dugout's axes (LZ -> the field)
const dug = (x: number, y: number, z: number) => DUG.clone().addScaledVector(LX, x).add(V(0, y, 0)).addScaledVector(LZ, z);
const G_SIT = dug(.3, 0, -.62);                                // he sits on the bench
const LAP = dug(.3, .52, -.36);                                // the bat across his lap
const C_TAUNT = dug(-1.15, 0, 1.9);                            // the champion leans over the rail
const STANCE = V(-.98, 0, .05), BAT_C = STANCE.clone().add(V(0, 1.28, 0));   // batter's box (right-handed, third-base side)
const ON_DECK = V(-11, 0, 4), C_DECK = V(11, 0, 4), C_WATCH = V(5.2, 0, 5.6), C_SHOCK = V(1.5, 0, 1.6);
const PITCHER = V(.15, MOUND_H, -18.15), REL = V(-.2, 1.95, -17.3);
const HOME_W = V(-.6, 0, .9);                                  // L08: him with the cheque
const RIG_C = V(0, 1.4, -9), RIG_L = V(-.9, 1.4, -9), RIG_R = V(.9, 1.4, -9);   // L09-L10: the bats spinning in the air
const HOL_D = V(0, .55, .7).normalize(), HOL_H = RIG_C.clone().add(V(0, -.3, -.2)), HOL_E = HOL_H.clone().addScaledVector(HOL_D, .79);
const RACE = [{d: 112, apex: 22, th: -.08, col: '#ff6a52', dur: 2.2, wall: true}, {d: 150, apex: 30, th: .06, col: '#ffd24a', dur: 2.6, wall: false}];

// ---------------- the swing ----------------
const dirOf = (psi: number, phi: number) => V(Math.cos(phi) * Math.cos(psi), Math.sin(phi), -Math.cos(phi) * Math.sin(psi));
// keys over s (0 cocked, 1 contact, 2 finish): hand offset from the shoulders, bat yaw psi (0 = across the plate), pitch phi
const SK: {s: number; h: number[]; psi: number; phi: number}[] = [
  {s: -.1, h: [.06, .05, .26], psi: -2.1, phi: 1.15}, {s: 0, h: [.1, .02, .22], psi: -1.95, phi: 1.05}, {s: .6, h: [.25, -.22, .12], psi: -.9, phi: .35},
  {s: 1, h: [.34, -.3, -.12], psi: 0, phi: -.12}, {s: 1.5, h: [.18, -.12, -.32], psi: 1.4, phi: .1}, {s: 2, h: [-.02, .06, -.26], psi: 2.6, phi: .75}];
const crS = (a: number, b: number, c: number, d: number, u: number) => .5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (-a + 3 * b - 3 * c + d) * u * u * u);
const swingPose = (s: number, base = BAT_C) => { s = Math.max(-.1, Math.min(2, s)); let i = 0; while (i < SK.length - 2 && s > SK[i + 1].s) i++;
  const u = (s - SK[i].s) / (SK[i + 1].s - SK[i].s), k = (j: number) => SK[Math.max(0, Math.min(SK.length - 1, j))];
  const f = (g: (q: typeof SK[0]) => number) => crS(g(k(i - 1)), g(k(i)), g(k(i + 1)), g(k(i + 2)), u);
  const hand = base.clone().add(V(f(q => q.h[0]), f(q => q.h[1]), f(q => q.h[2]))), dir = dirOf(f(q => q.psi), f(q => q.phi));
  return {hand, dir}; };
const CP = (() => { const p = swingPose(1); return p.hand.clone().addScaledVector(p.dir, SWEET); })();   // the contact point
/** the ball's centre at contact: on the barrel's pitcher-facing side (barrel radius + ball radius), never inside the bat */
const CPB = (() => { const d = swingPose(1).dir, n = V(0, 0, -1).addScaledVector(d, d.z).normalize(); return CP.clone().addScaledVector(n, .0325 + BALL_R); })();
/** swing parameter by time from contact; frz = the hit-stop length */
const swingS = (tau: number, frz: number) => {
  if (tau < -.95) return .04 * Math.sin(tau * 6) * ss(-3, -2.4, tau);
  if (tau < -.28) return -.1 * smooth((tau + .95) / .5);
  if (tau < 0) { const k = (tau + .28) / .28; return -.1 + 1.1 * k * k; }
  if (tau < frz) return 1 + .04 * (tau / frz);
  return 1.04 + .96 * (1 - Math.pow(1 - clamp01((tau - frz) / .42), 2)); };
const batterAt = (t: number): {who: 'hero' | 'champ'; tau: number; frz: number} | null => {
  if (t >= T.l4 - .06 && t < T.l5 - .06) return {who: 'champ', tau: t - IC, frz: .1};
  if (t >= T.l5 - .06 && t < T.l8 - .06) return {who: 'hero', tau: t - IH, frz: FRZ};
  return null; };

// ---------------- the balls ----------------
const pitchAt = (t: number, imp: number) => { const k = (t - (imp - PT)) / PT; if (k < 0 || k > 1) return null; const p = REL.clone().lerp(imp === IH ? CPB : CP, k); p.y += .35 * Math.sin(Math.PI * k) * .3; return p; };
const CW = wallPt(-.2, wallR(-.2) - .05).add(V(0, WALL_H + BALL_R, 0));   // where the champion's ball hits the wall top
const champBall = (t: number): {p: V3; vis: boolean; spin: number} => {
  if (t < IC - PT || t > TW + 1.6 || t < T.l4 - .06 || t >= T.l5 - .06) return {p: CP.clone(), vis: false, spin: 0};
  if (t < IC) return {p: pitchAt(t, IC)!, vis: true, spin: t * 30};
  if (t < TW) { const u = (t - IC) / (TW - IC), p = CP.clone().lerp(CW, u); p.y = lerp(CP.y, CW.y, u) + 4 * 13 * u * (1 - u); return {p, vis: true, spin: t * 50}; }
  const k = t - TW, back = CW.clone().sub(V(0, CW.y, 0)).normalize().multiplyScalar(-1);   // ricochet: up off the pad, back onto the track
  const p = CW.clone().addScaledVector(back, 7 * k); p.y = Math.max(BALL_R, CW.y + 3.2 * k - 4.9 * k * k * 1.6); return {p, vis: true, spin: t * 20}; };
// the hero's flight: z keyed to the words (wall, stadium, parking lot, lake), y a high line drive, x drifting right-centre
const ZK: [number, number][] = [[T0, CP.z - .2], [Math.max(T0 + .7, T.wall7 + .1), -124], [Math.max(T0 + 1.3, T.stadium7 + .15), -152], [Math.max(T0 + 2.0, T.parking + .2), -198], [TS, SHORE - 42]];
const pchip = (xs: number[], ys: number[]) => { const n = xs.length, d = xs.slice(1).map((x, i) => (ys[i + 1] - ys[i]) / (x - xs[i])), m = xs.map((_, i) => i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]));
  return (x: number) => { let i = 0; while (i < n - 2 && x > xs[i + 1]) i++; const h = xs[i + 1] - xs[i], u = clamp01((x - xs[i]) / h), u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * ys[i] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * ys[i + 1] + (u3 - u2) * h * m[i + 1]; }; };
const zOf = pchip(ZK.map(k => k[0]), ZK.map(k => k[1]));
const SPL = V(9, WATER_Y, SHORE - 42);
const flightP = (z: number) => { const u = clamp01((CP.z - z) / (CP.z - SPL.z)); return V(CP.x + (SPL.x - CP.x) * Math.pow(u, 1.2), CP.y + (SPL.y - CP.y) * u + 4 * 27 * u * (1 - u) * (1 - .25 * u), z); };
const heroBall = (t: number): {p: V3; vis: boolean; sq: number; spin: number} => {
  if (t < IH - PT || t < T.l5 - .06 || t > TS + .05) return {p: CP.clone(), vis: false, sq: 0, spin: 0};
  if (t < IH) return {p: pitchAt(t, IH)!, vis: true, sq: 0, spin: t * 40};
  if (t < T0) { const k = (t - IH) / FRZ; return {p: CPB.clone().add(V(.01 * k, .004 * k, -.05 * k * k)), vis: true, sq: .42 * Math.sin(Math.PI * Math.min(1, k * 1.25 + .08)), spin: k * 2}; }
  return {p: flightP(zOf(t)), vis: true, sq: 0, spin: t * 60}; };
const raceBall = (i: number, t: number) => { const r = RACE[i], k = clamp01((t - T.and10 - .3) / r.dur); const d = r.d * (1 - Math.pow(1 - k, 1.4));
  return V(Math.sin(r.th) * d, .9 + r.apex * Math.sin(Math.PI * Math.pow(k, .85)) - .9 * Math.pow(k, 4), -Math.cos(r.th) * d); };

// ---------------- cast helpers ----------------
type Actor = {k: Card; o: Outfit; c: Costume; seed: number; cur?: Expr; from?: Expr; at: number};
type P2 = [number, number];
type ArmFn = NonNullable<FrontOpts['armPose']>;
const blinkAt = (t: number) => (t % 3.4) < .12;
const act = (a: Actor, t: number, expr: Expr, opts: Partial<FrontOpts> = {}) => {
  if (a.cur !== expr) { a.from = a.cur ?? expr; a.cur = expr; a.at = t; }
  const look = (opts.look ?? 0) + .06 * Math.sin(t * 1.3 + a.seed) * Math.sin(t * .7);
  a.k.draw((p: Pen) => bodyFront(p, a.o, {mode: 'stand', seed: a.seed, expr, blink: blinkAt(t + a.seed), exprFrom: a.from, exprT: clamp01((t - a.at) / .2), time: t, costume: a.c, ...opts, look})); };
const hipsOn: ArmFn = (side, S, g) => [S, [S[0] + side * 34 * g.u, S[1] + .3 * g.HH], [g.tcx + side * 30 * g.u, g.torsoBot - 6 * g.u]];
const crossed: ArmFn = (side, S, g) => [S, [S[0] + side * 22 * g.u, S[1] + .3 * g.HH], [g.tcx - side * 24 * g.u, S[1] + .26 * g.HH]];
const laughArms = (t: number): ArmFn => (side, S, g) => side === -1 ? [S, [S[0] - 26 * g.u, S[1] + .32 * g.HH], [g.tcx - 8 * g.u, g.torsoBot - (10 + 6 * Math.sin(t * 14)) * g.u]]
  : [S, [S[0] + 30 * g.u, S[1] + .1 * g.HH], [S[0] + 42 * g.u, S[1] - (.12 + .04 * Math.sin(t * 14)) * g.HH]];
const pointAt = (dir: 1 | -1, t: number): ArmFn => (side, S, g) => side === dir ? [S, [S[0] + side * 40 * g.u, S[1] + .1 * g.HH], [S[0] + side * 82 * g.u, S[1] + (.2 + .03 * Math.sin(t * 12)) * g.HH]] : [S, [S[0] + side * 24 * g.u, S[1] + .34 * g.HH], [g.tcx + side * 14 * g.u, g.torsoBot - 4 * g.u]];
const cheer = (t: number, both = true): ArmFn => (side, S, g) => (both || side === 1) ? [S, [S[0] + side * 30 * g.u, S[1] - (.12 + .05 * Math.sin(t * 13 + side)) * g.HH], [S[0] + side * 40 * g.u, S[1] - (.5 + .06 * Math.sin(t * 13 + side)) * g.HH]]
  : [S, [S[0] + side * 24 * g.u, S[1] + .34 * g.HH], [g.tcx + side * 14 * g.u, g.torsoBot - 4 * g.u]];
const armsDown: ArmFn = (side, S, g) => [S, [S[0] + side * 14 * g.u, S[1] + .36 * g.HH], [S[0] + side * 18 * g.u, S[1] + .72 * g.HH]];
const handsTo = (R: P2 | null, L: P2 | null): ArmFn => (side, S, g) => { const H = side === 1 ? R : L; if (!H) return armsDown(side, S, g);
  const m: P2 = [(S[0] + H[0]) / 2 + side * 16 * g.u, (S[1] + H[1]) / 2 + 8 * g.u]; return [S, m, H]; };
/** the pitcher: set (glove at the chest) -> arm back -> throw -> follow through, by time from release */
const pitchArms = (tau: number): ArmFn => (side, S, g) => {
  const chest: P2 = [g.tcx + 4 * g.u, S[1] + .3 * g.HH];
  if (tau < -1.0) return [S, [S[0] + side * 26 * g.u, S[1] + .32 * g.HH], chest];
  if (side === -1) return tau < 0 ? [S, [S[0] - 40 * g.u, S[1] + .05 * g.HH], [S[0] - 70 * g.u, S[1] + .02 * g.HH]] : [S, [S[0] - 20 * g.u, S[1] + .3 * g.HH], [g.tcx - 20 * g.u, S[1] + .4 * g.HH]];
  if (tau < -.25) { const k = smooth((tau + 1) / .75); return [S, [S[0] + 30 * g.u, S[1] - .1 * k * g.HH], [S[0] + (30 + 40 * k) * g.u, S[1] - (.1 + .45 * k) * g.HH]]; }
  if (tau < .1) { const k = smooth((tau + .25) / .35); return [S, [S[0] + lerp(30, 10, k) * g.u, S[1] - lerp(.1, -.1, k) * g.HH], [S[0] + lerp(70, -40, k) * g.u, S[1] - lerp(.55, -.35, k) * g.HH]]; }
  return [S, [S[0] - 6 * g.u, S[1] + .2 * g.HH], [g.tcx - 40 * g.u, g.torsoBot + 20 * g.u]]; };

// ---------------- world ----------------
type Spin = {g: THREE.Group; setCup: (k: number) => void};
type World = {scene: THREE.Scene; rig: Rig; st: Stadium; hero: Actor; champ: Actor; pitch: Actor;
  heroBat: Spin; champBat: Spin; rigH: Spin; rigC: Spin; rack: Spin[]; drill: ReturnType<typeof makeDrill>; curls: THREE.InstancedMesh;
  ball: THREE.Group; cball: THREE.Group; raceT: {m: THREE.Mesh; n: number}[]; cheque: THREE.Group; norm: Sprites; add: Sprites};
const buildWorld = (renderer: THREE.WebGLRenderer, env: THREE.DataTexture, LIB: Record<string, THREE.Object3D>, atlas: THREE.Texture): World => {
  const scene = new THREE.Scene();
  const rig = lightRig(renderer, scene, env, {night: true}); scene.background = null;
  scene.fog = new THREE.Fog('#121a33', 260, 1500);
  const st = buildStadium(scene, LIB, FONT);
  // bats: his (cupped), the champion's (heavy), the two explainer bats, the rack (L11)
  const heroBat = makeBat({cup: true}), champBat = makeBat({heavy: true}), rigH = makeBat({heavy: true}), rigC = makeBat({cup: true});
  scene.add(heroBat.g, champBat.g, rigH.g, rigC.g);
  const rack = Array.from({length: 6}, (_, i) => { const b = makeBat({cup: i !== 4, heavy: i === 1}); b.g.position.set(-.45 + i * .18, .08, 0); b.g.rotation.set((rnd(i, 1) - .5) * .03, rnd(i, 2) * 6, (rnd(i, 3) - .5) * .03); st.batRack.add(b.g); return b; });
  const drill = makeDrill(); scene.add(drill.g);
  const curls = new THREE.InstancedMesh(curlGeo(), new THREE.MeshStandardMaterial({color: '#f0d9a8', roughness: .7}), 40); curls.frustumCulled = false; curls.castShadow = true; scene.add(curls);
  const ball = makeBaseball(), cball = makeBaseball(); scene.add(ball, cball);
  const raceT = RACE.map(r => { const pts = Array.from({length: 121}, (_, i) => { const k = i / 120, d = r.d * (1 - Math.pow(1 - k, 1.4)); return V(Math.sin(r.th) * d, .9 + r.apex * Math.sin(Math.PI * Math.pow(k, .85)) - .9 * Math.pow(k, 4), -Math.cos(r.th) * d); });
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 240, .4, 8, false);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({color: new THREE.Color(r.col).multiplyScalar(2.4), toneMapped: false})); m.layers.set(NOINK); m.frustumCulled = false; scene.add(m); return {m, n: 240 * 8 * 6}; });
  const cheque = makeCheque(FONT); scene.add(cheque);
  const norm = makeSprites(atlas, 3000, false, 5), add = makeSprites(atlas, 3000, true, 6); scene.add(norm.mesh, add.mesh);
  const mk = (p: V3, o: Outfit, c: Costume, seed: number, h: number): Actor => { const k = new Card(h, 1.2); k.light({emissive: .32}); k.mesh.position.copy(p); scene.add(k.mesh); return {k, o, c, seed, at: -9}; };
  const hero = mk(G_SIT, HERO, HERO_CAP, 7, 1.8), champ = mk(C_DECK, CHAMP, CHAMP_C, 13, 2.0), pitch = mk(PITCHER, PITCH, PITCH_C, 21, 1.86);
  for (const a of [hero, champ, pitch]) { act(a, 0, 'neutral'); a.cur = undefined; a.from = undefined; }
  scene.add(rig.sun.target);
  const face = new THREE.DirectionalLight('#fff4e6', 1.1); face.name = 'faceLight'; scene.add(face, face.target);
  // degenerate normals -> NaN pixels -> the blur passes black out the frame
  const fixed = new Set<THREE.BufferGeometry>();
  scene.traverse(o => { const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined; const n = g?.attributes?.normal; if (!g || !n || fixed.has(g)) return; fixed.add(g);
    for (let k = 0; k < n.count; k++) { const x = n.getX(k), y = n.getY(k), z = n.getZ(k); if (!Number.isFinite(x + y + z) || x * x + y * y + z * z < 1e-8) n.setXYZ(k, 0, 1, 0); }
    n.needsUpdate = true; });
  return {scene, rig, st, hero, champ, pitch, heroBat, champBat, rigH, rigC, rack, drill, curls, ball, cball, raceT, cheque, norm, add};
};

// ---------------- per frame ----------------
const toDesign = (m: THREE.Object3D, w: V3): P2 => { const sc = m.scale, R = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 0).normalize(), U = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 1).normalize();
  const wp = V(0, 0, 0); m.getWorldPosition(wp); const d = w.clone().sub(wp); return [300 + d.dot(R) / sc.x * 600, 975 - d.dot(U) / sc.y * 1000]; };
const viewDesign = (m: THREE.Object3D, w: V3, cam: V3): P2 => { const wp = m.getWorldPosition(V(0, 0, 0)), F = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 2).normalize();
  const d = w.clone().sub(cam), den = d.dot(F); let p = w; if (Math.abs(den) > 1e-6) { const s = wp.clone().sub(cam).dot(F) / den; if (s > 0) p = cam.clone().addScaledVector(d, s); } return toDesign(m, p); };
const cardPt = (m: THREE.Object3D, x: number, y: number, fwd = .02) => { const sc = m.scale, R = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 0).normalize(), U = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 1).normalize(), F = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 2).normalize();
  const wp = V(0, 0, 0); m.getWorldPosition(wp); return {p: wp.addScaledVector(R, (x - 300) / 600 * sc.x).addScaledVector(U, (975 - y) / 1000 * sc.y).addScaledVector(F, fwd), R, U, F}; };
/** a bat's world frame: hands at `hand`, barrel along `dir` */
const placeBat = (b: THREE.Group, hand: V3, dir: V3, roll = 0) => { const y = dir.clone().normalize(), ref = Math.abs(y.y) > .9 ? V(1, 0, 0) : V(0, 1, 0), x = ref.clone().cross(y).normalize(), z = x.clone().cross(y).normalize();
  b.position.copy(hand); b.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); if (roll) b.rotateY(roll); };
const HAND: Record<'hero' | 'champ' | 'pitch', [P2 | null, P2 | null]> = {hero: [null, null], champ: [null, null], pitch: [null, null]};
const DRILL_END = T.because - .12;
/** the drill's push into the bat end (m) and whether it runs */
const drillAt = (t: number) => { if (t > DRILL_END) return {d: -.06, on: false}; const k = (t * 1.6) % 1; return {d: .012 + .012 * Math.sin(k * Math.PI * 2) + .01 * Math.min(1, t / 2), on: true}; };
const BAT_AXIS = LX.clone().add(V(0, .04, 0)).normalize();     // the bat across his lap, the end to his left (screen right from the field)

const setCast = (w: World, t: number) => {
  const {hero: h, champ: c, pitch: p} = w, bt = batterAt(t);
  // hero
  let hp = G_SIT; if (t >= T.l4 - .06) hp = ON_DECK; if (t >= T.l5 - .06) hp = STANCE; if (t >= T.l8 - .06) hp = HOME_W;
  h.k.mesh.position.copy(hp); h.k.mesh.visible = t < T.l9 - .06;
  h.c = t >= T.l4 - .06 && t < T.l8 - .06 ? HERO_C : HERO_CAP;
  // champion
  let cp = C_DECK; if (t >= T.l3 - .06) cp = C_TAUNT; if (t >= T.l4 - .06) cp = STANCE; if (t >= T.l5 - .06) cp = C_WATCH; if (t >= T.l8 - .06) cp = C_SHOCK;
  c.k.mesh.position.copy(cp); c.k.mesh.visible = t < T.l9 - .06; c.c = bt?.who === 'champ' ? CHAMP_BAT : CHAMP_C;
  p.k.mesh.position.copy(PITCHER); p.k.mesh.visible = t < T.l9 - .06;
  void bt; };
const drawCast = (w: World, t: number) => {
  const {hero: h, champ: c, pitch: p} = w, bt = batterAt(t);
  // ---- hero ----
  if (t < T.l4 - .06) act(h, t, t < T.l3 ? 'determined' : t < T.now3 ? 'content' : 'smile_closed', {mode: 'sit', armPose: handsTo(HAND.hero[0], HAND.hero[1]), armFront: true, look: t > T.l3 && t < T.light3 + .6 ? -.55 : .15});
  else if (t < T.l5 - .06) act(h, t, t > TW ? 'smile_closed' : 'content', {armPose: handsTo(HAND.hero[0], HAND.hero[0]), armFront: true, look: .5});
  else if (bt?.who === 'hero') act(h, t, bt.tau < .5 ? 'determined' : 'proud', {armPose: handsTo(HAND.hero[0], HAND.hero[0]), armFront: true, look: bt.tau < 0 ? -.5 : -.2});
  else act(h, t, 'delighted', {armPose: handsTo(HAND.hero[0], HAND.hero[1]), armFront: true, look: .3, talk: .3 + .3 * Math.sin(t * 15)});
  // ---- champion ----
  if (t < T.l3 - .06) act(c, t, 'smug', {armPose: handsTo(HAND.champ[0], null), armFront: true, look: -.3});
  else if (t < T.l4 - .06) act(c, t, t < T.you ? 'laugh' : 'mock', {armPose: t < T.you ? laughArms(t) : pointAt(-1, t), armFront: false, look: -.55, talk: t > T.you - .05 && t < T.l4 - .2 ? .5 + .5 * Math.sin(t * 16) : 0});
  else if (bt?.who === 'champ') act(c, t, t > TW - .1 ? 'shock' : bt.tau < .3 ? 'determined' : 'smug', {armPose: handsTo(HAND.champ[0], HAND.champ[0]), armFront: true, look: bt.tau < 0 ? -.5 : -.2});
  else if (t < T.l8 - .06) act(c, t, t < IH + .3 ? 'smug' : t < TS ? 'shock' : 'worried', {armPose: t < IH + .3 ? crossed : armsDown, look: t < IH ? -.4 : -.1});
  else act(c, t, 'shock', {armPose: armsDown, look: -.6});
  // ---- pitcher ----
  const rel = bt ? (bt.who === 'hero' ? IH : IC) - PT : -99, tauP = t - rel;
  act(p, t, tauP > -1.2 && tauP < .3 ? 'determined' : t > TS && t < T.l9 ? 'shock' : 'neutral', {armPose: pitchArms(tauP), look: .1, tilt: tauP > -.25 && tauP < .3 ? .12 * Math.sin(Math.PI * clamp01((tauP + .25) / .55)) : 0});
};

/** splash: a crown of drops, a central jet, a ring; scale s (m), slow-motion factor sl */
const splash = (norm: Spr[], add: Spr[], p: V3, t0: number, t: number, s: number, sl = 1, seed = 0) => {
  const k = (t - t0) * sl; if (k < 0 || k > 2.6) return;
  for (let i = 0; i < 90; i++) { const a = rnd(i, seed) * 6.283, vr = (.8 + 1.6 * rnd(i, seed + 1)) * s, vy = (2.8 + 3.2 * rnd(i, seed + 2)) * Math.sqrt(s), tt = k * (.8 + .4 * rnd(i, seed + 3));
    const y = vy * tt - 4.9 * tt * tt; if (y < -.05 && tt > .2) continue;
    norm.push({x: p.x + Math.cos(a) * (.15 * s + vr * tt), y: p.y + Math.max(0, y), z: p.z + Math.sin(a) * (.15 * s + vr * tt), s: (.05 + .08 * rnd(i, seed + 4)) * s, r: a, c: [.7, .8, 1], a: .95 * (1 - k / 2.6), f: CELL.dot}); }
  const jet = 1.8 * s * Math.sin(Math.PI * clamp01(k / 1.6));
  for (let i = 0; i < 18; i++) { const f = i / 17; norm.push({x: p.x + .05 * s * (rnd(i, seed + 5) - .5), y: p.y + jet * f, z: p.z, s: (.38 - .2 * f) * s * (k < 1.6 ? 1 : 0), r: rnd(i, 6) * 6, c: [.75, .85, 1], a: .85, f: CELL.blob0 + (i % 2)}); }
  for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283, r = s * (.35 + 1.7 * k); norm.push({x: p.x + Math.cos(a) * r, y: p.y + .04, z: p.z + Math.sin(a) * r, s: .3 * s, r: a, c: [.8, .9, 1], a: .55 * (1 - k / 2.6), f: CELL.blob0 + (i % 2), st: .35}); }
  if (k < .3) add.push({x: p.x, y: p.y + .3 * s, z: p.z, s: 1.8 * s, r: 0, c: [.6, .8, 1], a: 1 - k / .3, f: CELL.dot}); };
const tracer = (add: Spr[], at: (tt: number) => V3, t: number, t0: number, cam: V3, col: number[], n = 18, dt = .025) => {
  for (let j = 0; j < n; j++) { const tt = t - j * dt; if (tt < t0) break; const p = at(tt), d = p.distanceTo(cam);
    add.push({x: p.x, y: p.y, z: p.z, s: Math.max(.04, d * .006) * (1 - j / n * .5), r: 0, c: col, a: .8 * (1 - j / n), f: CELL.dot}); } };
/** fireworks: a shell rises, bursts into a sphere of sparks that fall and fade */
const firework = (add: Spr[], t: number, t0: number, at: V3, col: number[], seed: number) => { const k = t - t0; if (k < 0 || k > 2.6) return;
  if (k < .5) { const p = at.clone().add(V(0, -30 * (1 - k / .5), 0)); add.push({x: p.x, y: p.y, z: p.z, s: 1.2, r: 0, c: [1.5, 1.2, .8], a: 1, f: CELL.dot}); return; }
  const e = k - .5; for (let i = 0; i < 70; i++) { const u = rnd(i, seed) * 2 - 1, a = rnd(i, seed + 1) * 6.283, r = Math.sqrt(1 - u * u), v = 22 * (.8 + .3 * rnd(i, seed + 2));
    const d = v * (1 - Math.exp(-e * 2.2)) / 2.2; for (let j = 0; j < 3; j++) { const ee = Math.max(0, e - j * .05), dd = v * (1 - Math.exp(-ee * 2.2)) / 2.2;
      add.push({x: at.x + r * Math.cos(a) * dd, y: at.y + u * dd - 2.5 * ee * ee, z: at.z + r * Math.sin(a) * dd, s: 1.1 * (1 - j * .25), r: 0, c: col, a: Math.max(0, 1 - e / 2.1) * (1 - j * .3) * (e < .08 ? 1.5 : 1), f: CELL.dot}); } void d; }
  if (e < .25) add.push({x: at.x, y: at.y, z: at.z, s: 26, r: 0, c: col.map(x => x * .6), a: 1 - e / .25, f: CELL.dot}); };
const FIREWORKS = [0, .35, .7, 1.1, 1.5, 1.9].map((d, i) => ({t: T.l8 - .5 + d, p: V([-40, 30, -10, 55, -60, 15][i], [70, 85, 95, 75, 80, 100][i], [-150, -160, -175, -140, -135, -185][i]), col: [[2.2, .8, .6], [2.2, 1.9, .6], [.7, 1.4, 2.4], [2.2, .8, 1.8], [.9, 2.2, .9], [2.4, 2.4, 2.2]][i]}));

const setProps = (w: World, t: number, camera: THREE.PerspectiveCamera) => {
  const cam = camera.position, norm: Spr[] = [], add: Spr[] = [];
  // ---- the hero's bat: on his lap (drilling), on deck, at the plate, under his arm (L08), the rack (L11) ----
  const bt = batterAt(t), hb = w.heroBat.g; hb.visible = t < T.l9 - .06;
  if (t < T.l4 - .06) { const end = LAP.clone().addScaledVector(BAT_AXIS, .22), hand = end.clone().addScaledVector(BAT_AXIS, -BAT_END);
    placeBat(hb, hand, BAT_AXIS); w.heroBat.setCup(t < DRILL_END ? .25 + .75 * clamp01(t / DRILL_END) : 1);
    // the drill: bit tip at the end of the bat, pushing in
    const dr = drillAt(t), dg = w.drill.g; dg.visible = t < T.l3 - .06;
    const tip = end.clone().addScaledVector(BAT_AXIS, -dr.d); placeBat(dg, tip, BAT_AXIS.clone().negate(), 0);
    dg.rotateY(Math.PI / 2); w.drill.spin.rotation.y = dr.on ? t * 90 : 0;
    const gm = w.hero.k.mesh; HAND.hero = [viewDesign(gm, tip.clone().addScaledVector(BAT_AXIS, .16).add(V(0, -.06, 0)), cam), viewDesign(gm, hand.clone().addScaledVector(BAT_AXIS, .1), cam)];
    // wood curls + dust spraying from the bit
    w.curls.visible = dr.on; if (dr.on) { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
      for (let i = 0; i < 40; i++) { const per = .55 + .3 * rnd(i, 1), ph = (t / per + rnd(i, 2)) % 1, cyc = Math.floor(t / per + rnd(i, 2));
        const a = rnd(i * 7 + cyc, 3) * 6.283, sp = .5 + .9 * rnd(i * 7 + cyc, 4), k = ph * per;
        const out = V(0, Math.cos(a), Math.sin(a)); const dirW = V(0, 0, 0).addScaledVector(BAT_AXIS, .6 + .4 * rnd(i, 5)).addScaledVector(LZ, out.z).add(V(0, out.y * .5 + .4, 0)).normalize();
        const p = end.clone().addScaledVector(dirW, sp * k).add(V(0, -2.2 * k * k, 0)); if (p.y < .02) p.y = .02;
        e.set(t * 9 + i, t * 7 + i * 2, i); q.setFromEuler(e); m.compose(p, q, V(1, 1, 1).multiplyScalar(.8 + .7 * rnd(i, 6))); w.curls.setMatrixAt(i, m); }
      w.curls.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < 26; i++) { const ph = (t * 2.4 + rnd(i, 7)) % 1; const p = end.clone().addScaledVector(BAT_AXIS, .02 * ph).add(V((rnd(i, 8) - .5) * .12 * ph, .06 * ph, (rnd(i, 9) - .5) * .12 * ph));
        norm.push({x: p.x, y: p.y, z: p.z, s: .006 + .01 * ph, r: i, c: [1, .9, .7], a: .6 * (1 - ph), f: CELL.blob0 + (i % 2)}); } } }
  else { w.drill.g.visible = false; w.curls.visible = false; w.heroBat.setCup(1); }
  if (t >= T.l4 - .06 && t < T.l5 - .06) { // on deck: the bat held upright in both hands, cup up
    const hand = ON_DECK.clone().add(V(.22, 1.05, .12)); placeBat(hb, hand, V(.1, 1, .05)); HAND.hero = [viewDesign(w.hero.k.mesh, hand, cam), null]; }
  if (bt?.who === 'hero') { const sp = swingPose(swingS(bt.tau, bt.frz)); placeBat(hb, sp.hand, sp.dir); HAND.hero = [viewDesign(w.hero.k.mesh, sp.hand, cam), null]; }
  if (t >= T.l8 - .06 && t < T.l9 - .06) { hb.visible = false; }
  // ---- the champion's bat: on his shoulder, at the plate ----
  const cb = w.champBat.g; cb.visible = t < T.l3 - .06 || (t >= T.l4 - .06 && t < T.l5 - .06);   // L03: leaned on the rail (his hands are busy laughing)
  if (t < T.l4 - .06) { const cm = w.champ.k.mesh, f = cardPt(cm, 430, 600, .06), hand = f.p; placeBat(cb, hand, V(0, 0, 0).addScaledVector(f.U, .8).addScaledVector(f.R, .55).addScaledVector(f.F, -.45).normalize()); HAND.champ = [viewDesign(cm, hand, cam), null]; }
  if (bt?.who === 'champ') { const sp = swingPose(swingS(bt.tau, bt.frz)); placeBat(cb, sp.hand, sp.dir); HAND.champ = [viewDesign(w.champ.k.mesh, sp.hand, cam), null]; }
  // ---- the balls ----
  const hball = heroBall(t); w.ball.visible = hball.vis; w.ball.position.copy(hball.p); w.ball.rotation.set(-hball.spin, .4, .2); w.ball.scale.set(1, 1, 1);
  if (hball.sq > 0) { const fl = V(.02, .03, -1).normalize(); w.ball.scale.set(1 + hball.sq * .3, 1 + hball.sq * .3, 1 - hball.sq); w.ball.quaternion.setFromUnitVectors(V(0, 0, 1), fl); w.ball.position.addScaledVector(fl, -hball.sq * BALL_R * .4); }
  if (t > T.l8 - .06 && t < T.l9) w.ball.visible = false;
  const cbl = champBall(t); w.cball.visible = cbl.vis; w.cball.position.copy(cbl.p); w.cball.rotation.set(-cbl.spin, .3, 0);
  // the pitcher holds the ball before the release
  if (bt && !w.ball.visible && bt.who === 'hero' && t < IH - PT) { w.ball.visible = true; w.ball.position.copy(cardPt(w.pitch.k.mesh, 330, 520, .08).p); }
  if (cbl.vis === false && bt?.who === 'champ' && t < IC - PT) { w.cball.visible = true; w.cball.position.copy(cardPt(w.pitch.k.mesh, 330, 520, .08).p); }
  // tracers + impacts
  if (t > IC && t < TW) tracer(add, tt => champBall(tt).p, t, IC, cam, [1.6, 1.5, 1.3]);
  if (t > T0 && t < TS) tracer(add, tt => heroBall(tt).p, t, T0, cam, [2.2, 1.7, .8], 26, .02);
  if (t > IH - PT && t < IH) tracer(add, tt => heroBall(tt).p, t, IH - PT, cam, [1.4, 1.4, 1.5], 8, .012);
  // the wall hit: a burst of dust + bits of padding
  { const k = t - TW; if (k > 0 && k < .8) for (let i = 0; i < 30; i++) { const a = rnd(i, 3) * 6.28, r = 1.4 * k * (.4 + rnd(i, 4));
    norm.push({x: CW.x + Math.cos(a) * r, y: CW.y + .2 + 1.2 * k * rnd(i, 5) - 2 * k * k, z: CW.z + Math.sin(a) * r * .5, s: .12 + .2 * k, r: a, c: [.9, .85, .6], a: .7 * (1 - k / .8), f: CELL.blob0 + (i % 2)}); } }
  // the contact: sparks of white + wood dust in the hit-stop (slow)
  { const k = t - IH; if (k > 0 && k < FRZ + .3) { const sl = k < FRZ ? k * .25 : FRZ * .25 + (k - FRZ) * 2;
    for (let i = 0; i < 36; i++) { const a = rnd(i, 13) * 6.28, u = rnd(i, 14) * 2 - 1, r = Math.sqrt(1 - u * u), v = .8 + 1.6 * rnd(i, 15);
      add.push({x: CP.x + r * Math.cos(a) * v * sl, y: CP.y + u * v * sl * .7, z: CP.z + r * Math.sin(a) * v * sl - .02, s: .006 + .004 * rnd(i, 16), r: 0, c: [2, 1.8, 1.3], a: 1 - clamp01(sl / .6), f: CELL.dot}); } } }
  splash(norm, add, SPL, TS, t, 4.5, .55, 3);
  // ---- L08: the cheque in his hands, the fireworks ----
  w.cheque.visible = t >= T.l8 - .06 && t < T.l9 - .06;
  if (w.cheque.visible) { const hm = w.hero.k.mesh, a = cardPt(hm, 300, 120, .25); w.cheque.position.copy(a.p).add(V(0, .05 * Math.sin(t * 8), 0)); w.cheque.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(a.R, a.U, a.F)); w.cheque.rotateZ(.06 * Math.sin(t * 5));
    HAND.hero = [viewDesign(hm, w.cheque.position.clone().addScaledVector(a.R, .5).addScaledVector(a.U, -.1), cam), viewDesign(hm, w.cheque.position.clone().addScaledVector(a.R, -.5).addScaledVector(a.U, -.1), cam)]; }
  for (const f of FIREWORKS) firework(add, t, f.t, f.p, f.col, Math.floor(f.t * 13));
  // ---- L09-L10: the explainer bats spinning round the hands ----
  const ex = t >= T.l9 - .06 && t < T.and10 - .06; w.rigH.g.visible = w.rigC.g.visible = false;
  if (ex) { const both = t >= T.whip - .06, solo = !both && t >= T.l10 - .06;
    const spinH = (tt: number) => -tt * 5.2, spinC = (tt: number) => -tt * 7.6;
    const D = (a: number) => V(Math.cos(a), -.05, Math.sin(a)).normalize();
    if (!solo) { w.rigH.g.visible = true; placeBat(w.rigH.g, both ? RIG_L : RIG_C, D(spinH(t))); }
    if (solo || both) { w.rigC.g.visible = true; if (solo) placeBat(w.rigC.g, HOL_H, HOL_D, t * 1.5);
      else placeBat(w.rigC.g, RIG_R, D(spinC(t))); }
    // glows: the hands (pivots), the heavy tip
    const pivs = both ? [RIG_L, RIG_R] : solo ? [] : [RIG_C];
    for (const pv of pivs) add.push({x: pv.x, y: pv.y, z: pv.z, s: .18, r: 0, c: [.9, 1.3, 2.2], a: .9, f: CELL.dot});
    if (!solo && t >= T.heavy9 - .1) { const tip = (both ? RIG_L : RIG_C).clone().addScaledVector(D(spinH(t)), .7); add.push({x: tip.x, y: tip.y, z: tip.z, s: .32, r: 0, c: [2.4, .5, .3], a: .85 + .15 * Math.sin(t * 20), f: CELL.dot}); }
    if (both) { const tip = RIG_R.clone().addScaledVector(D(spinC(t)), .7); add.push({x: tip.x, y: tip.y, z: tip.z, s: .22, r: 0, c: [2.2, 2, .6], a: .8, f: CELL.dot}); } }
  // ---- the race (L10): two tracers out of the park ----
  const race = t >= T.and10 - .06 && t < T.l11 - .06; w.raceT.forEach((r, i) => { r.m.visible = race; if (race) { const k = clamp01((t - T.and10 - .3) / RACE[i].dur); r.m.geometry.setDrawRange(0, Math.floor(k * 240) * 8 * 6); } });
  // ---- the crowd + scoreboard ----
  const cu = w.st.crowdU; cu.time.value = t;
  cu.cheer.value = t > TS - .2 && t < T.l9 ? 1 : t > TW - .1 && t < TW + 1.2 ? .45 * (1 - (t - TW) / 1.2) : t > IC && t < TW ? .4 : t > T.because && t < T.l3 ? .25 : 0;
  cu.wave.value = 0;
  w.st.screen.map = t > TS - .1 ? w.st.screens.winner : t > TW && t < T.l5 + .5 ? w.st.screens.miss : w.st.screens.challenge;
  w.norm.set(norm, cam); w.add.set(add, cam);
};

const NIGHT = {key: '#eef1ff', keyI: 3.2, dir: V(-.32, 1, .62), fill: '#7d8ed8', fillI: .55, hemiS: '#3a4a86', hemiG: '#2a2618', hemiI: .5};
const setLook = (w: World, t: number, camP: V3, look: V3) => {
  const outside = camP.z < -146 && Math.abs(camP.x) < 200;      // past the centre-field stands: the lot is lit by its own lamps
  const dir = NIGHT.dir.clone().normalize();
  w.rig.sun.color.set(outside ? '#ffd9a8' : NIGHT.key); w.rig.sun.intensity = outside ? .9 : NIGHT.keyI;
  w.rig.fill.color.set(NIGHT.fill); w.rig.fill.intensity = NIGHT.fillI;
  w.rig.hemi.color.set(NIGHT.hemiS); w.rig.hemi.groundColor.set(NIGHT.hemiG); w.rig.hemi.intensity = NIGHT.hemiI;
  w.scene.environmentIntensity = .22;
  w.st.skyU.time.value = t; w.st.lakeU.time.value = t; w.st.lakeU.camP.value.copy(camP);
  const tgt = look.clone(); if (tgt.distanceTo(camP) > 30) tgt.copy(camP).add(look.clone().sub(camP).normalize().multiplyScalar(12));
  w.rig.sun.target.position.copy(tgt); w.rig.sun.position.copy(tgt).addScaledVector(dir, 30); w.rig.sun.target.updateMatrixWorld();
  // a soft key from the camera side so faces never go dark (owner 2026-12-07: "make sure characters are well lit")
  const fl = w.scene.getObjectByName('faceLight') as THREE.DirectionalLight, fwd = look.clone().sub(camP).normalize();
  fl.position.copy(camP).addScaledVector(fwd, -4).add(V(0, 2.5, 0)); fl.target.position.copy(camP).addScaledVector(fwd, 6); fl.target.updateMatrixWorld(); fl.intensity = outside ? .5 : 1.1;
  w.st.sky.position.copy(camP); };

// ---------------- camera ----------------
type Anchor = 'ball' | 'cball' | 'cp';
/** f = the subject point (the lens focuses there; owner: never a blurry subject). default = the look point */
type Key = {t: number; p: number[]; l: number[]; fov: number; thru?: boolean; a?: Anchor; f?: number[]};
const K = (t: number, p: number[], l: number[], fov: number, o: Partial<Key> = {}): Key => ({t, p, l, fov, ...o});
const anchorAt = (a: Anchor | undefined, t: number) => !a ? V(0, 0, 0) : a === 'ball' ? heroBall(t).p : a === 'cball' ? champBall(t).p : CP.clone();
type Shot = {at: number; keys: [number, number[], number[], number, Partial<Key>?][]};
const a3 = (a: V3, x: number, y: number, z: number) => [a.x + x, a.y + y, a.z + z];
const d3 = (x: number, y: number, z: number) => dug(x, y, z).toArray();
const BAT_E = LAP.clone().addScaledVector(BAT_AXIS, .22);
const WALL7 = wallPt(.035, wallR(.035) + STANDS_D * .7);
const SHOTS: Shot[] = [
  // L01: frame-0 macro: the drill bit biting into the end of the glossy new bat, curls spraying
  {at: 0, keys: [[0, BAT_E.clone().addScaledVector(LZ, .34).addScaledVector(BAT_AXIS, .1).add(V(0, .17, 0)).toArray(), BAT_E.clone().addScaledVector(BAT_AXIS, .04).toArray(), 40],
    [1, BAT_E.clone().addScaledVector(LZ, .29).addScaledVector(BAT_AXIS, .08).add(V(0, .14, 0)).toArray(), BAT_E.clone().addScaledVector(BAT_AXIS, .04).toArray(), 38]]},
  // "...his brand-new bat": him on the dugout bench, drilling
  {at: T.his1 - .05, keys: [[0, d3(.5, .95, 1.05), d3(.25, .72, -.5), 46], [1, d3(.45, .93, .95), d3(.25, .72, -.5), 44]]},
  // "because tonight he has to hit a ball out of this stadium": crane up out of the dugout to the lit stadium
  {at: T.because - .05, keys: [[0, d3(.4, 1.25, 1.05), d3(.2, .8, -.5), 46], [T.because + 1.2, d3(3, 6, 8), [-2, 8, -60], 52, {thru: true}], [1, d3(5, 12, 12), [0, 14, -110], 56]]},
  // L02: skim low over the outfield to the wall, up to the bleachers
  {at: T.l2 - .05, keys: [[0, [3, 1.6, -40], [0, 2.5, -120], 50], [1, [1, 2.2, -100], [0, 7, -140], 52]]},
  // "Not even the champion": low on the champion, the heavy bat on his shoulder
  {at: T.champ2 - .05, keys: [[0, a3(C_DECK, -.6, .45, 2.4), a3(C_DECK, 0, 1.45, 0), 40, {f: a3(C_DECK, 0, 1.3, 0)}], [1, a3(C_DECK, -.5, .42, 2.1), a3(C_DECK, 0, 1.45, 0), 38]]},
  // "Hit one out of the park tonight": high behind home, the whole field to the wall
  {at: T.hit2 - .05, keys: [[0, [0, 9, 16], [0, 0, -70], 50], [1, [0, 11, 12], [0, 2, -85], 50]]},
  // "$50,000": smash zoom into the scoreboard
  {at: T.money - .05, keys: [[0, [0, 14, -30], [40, 33, -150], 40], [T.money + .28, [22, 31, -95], [42, 33, -146], 28, {thru: true}], [1, [24, 32, -101], [42, 33, -146], 26]]},
  // L03: low from the field: the champion laughs over the rail at him
  {at: T.l3 - .05, keys: [[0, d3(-.1, 1.05, 7.4), d3(-.45, 1.05, .9), 42, {f: C_TAUNT.clone().add(V(0, 1.3, 0)).toArray()}], [1, d3(-.1, 1.03, 7.0), d3(-.45, 1.05, .9), 41]]},
  // "You put a hole in your bat!": close on the sneer
  {at: T.you - .05, keys: [[0, C_TAUNT.clone().addScaledVector(LZ, 1.5).add(V(0, 1.62, 0)).addScaledVector(LX, -.2).toArray(), C_TAUNT.clone().add(V(0, 1.68, 0)).toArray(), 34], [1, C_TAUNT.clone().addScaledVector(LZ, 1.35).add(V(0, 1.62, 0)).addScaledVector(LX, -.18).toArray(), C_TAUNT.clone().add(V(0, 1.68, 0)).toArray(), 31]]},
  // "Now it's too light...": him, calm, the cupped bat across his lap
  {at: T.now3 - .05, keys: [[0, d3(.55, .92, 1.05), d3(.3, .75, -.5), 40], [1, d3(.5, .9, .95), d3(.3, .75, -.5), 38]]},
  // L04: the champion steps in: from the first-base side
  {at: T.l4 - .06, keys: [[0, [3.2, 1.3, -2.4], [-.8, 1.1, .1], 46], [1, [2.9, 1.25, -2.1], [-.8, 1.1, .1], 44]]},
  // "his big, heavy bat": close on the heavy bat cocked
  {at: T.big4 - .05, keys: [[0, a3(BAT_C, 1.35, .3, 1.15), a3(BAT_C, -.05, .5, .3), 42], [1, a3(BAT_C, 1.25, .28, 1.05), a3(BAT_C, -.05, .5, .3), 40]]},
  // "He crushes it": face-on swing
  {at: T.he4 - .05, keys: [[0, [2.3, 1.15, -2.7], [-.5, 1.0, -.1], 44], [1, [2.1, 1.1, -2.5], [-.5, 1.0, -.1], 42]]},
  // ride beside the ball
  {at: IC + .25, keys: [[0, [.3, .1, .4], [0, 0, -2], 54, {a: 'cball'}], [1, [.35, .14, .5], [0, -.1, -2], 56, {a: 'cball'}]]},
  // "bangs off the top of the wall": on the warning track, looking up as it slams the yellow pad
  {at: Math.min(TW - .55, T.bangs - .2), keys: [[0, a3(CW, 4.5, -2.1, 9), a3(CW, 0, -.4, 0), 44], [1, a3(CW, 4, -2.0, 8), a3(CW, 0, -.6, 0), 42]]},
  {at: TW - .03, keys: [[0, a3(CW, 1.8, -.9, 3.4), a3(CW, 0, -.1, 0), 40, {f: CW.toArray()}], [1, a3(CW, 1.7, -.85, 3.2), a3(CW, 0, -.1, 0), 40]]},
  // L05: "Then it's his turn": he steps in, from the front
  {at: T.l5 - .05, keys: [[0, [2.6, 1.4, -3.0], [-.8, 1.15, .1], 42], [1, [2.3, 1.35, -2.7], [-.8, 1.15, .1], 40]]},
  // "One pitch": over his shoulder to the pitcher
  {at: T.one5 - .05, keys: [[0, [-1.6, 1.75, 2.0], [0, 1.6, -18], 26, {f: PITCHER.clone().add(V(0, 1.2, 0)).toArray()}], [1, [-1.5, 1.72, 1.8], [0, 1.6, -18], 24]]},
  // L06: "He swings": face-on, the bat whips round
  {at: T.l6 - .06, keys: [[0, [2.2, 1.15, -2.6], [-.5, 1.0, -.1], 46], [1, [2.0, 1.1, -2.4], [-.5, 1.0, -.1], 44]]},
  // the crack: macro on the cupped end crushing the ball; orbit in the slow-motion hit-stop
  // the impact frames: from the pitcher's side, square to the bat: him, the bat across the frame, the ball facing the lens
  {at: IH - .02, keys: [[0, [-.6, 1.05, -4.3], [-.62, .95, 0], 42, {f: CPB.toArray()}], [1, [-.6, 1.05, -4.2], [-.62, .95, 0], 42]]},
  {at: IH + .46, keys: [[0, [.5, .12, -.42], [0, 0, -.02], 34, {a: 'cp'}], [IH + .75, [.36, .1, -.55], [0, 0, -.03], 33, {a: 'cp', thru: true}], [1, [.12, .07, -.62], [0, 0, -.05], 34, {a: 'cp'}]]},
  // L07: chase cam right behind the ball
  {at: T0, keys: [[0, [0, .12, .7], [0, -.05, -3], 64, {a: 'ball'}], [1, [.1, .25, .9], [0, -.2, -3], 66, {a: 'ball'}]]},
  // "over the wall": from the top of the bleachers looking back, it rips overhead
  {at: Math.max(T0 + .3, T.wall7 - .55), keys: [[0, [WALL7.x - 3, 21, WALL7.z + 2], [0, 18, -60], 60, {f: [0, 20, -100]}], [1, [WALL7.x - 3.2, 21, WALL7.z + 2.3], [0, 26, -110], 62]]},
  // "out of the stadium": the lot, looking up at the back of the stands as it clears the rim
  {at: Math.max(T0 + 1.0, T.stadium7 - .3), keys: [[0, [16, 2.2, -196], [3, 13, -150], 62, {f: [3, 22, -152]}], [1, [14, 2.2, -194], [5, 15, -165], 64]]},
  // "over the parking lot": chase high over the cars
  {at: Math.max(T0 + 1.6, T.parking - .2), keys: [[0, [-1.2, .8, 1.6], [0, -.6, -4], 62, {a: 'ball'}], [1, [-1.4, 1.0, 1.9], [0, -.8, -4], 64, {a: 'ball'}]]},
  // "and splashes into the lake": from the quay, the splash under the moon
  {at: Math.max(TS - .7, T.splashes - .35), keys: [[0, [-6, 1.2, SHORE + 6], a3(SPL, 0, 2.5, 0), 40, {f: SPL.toArray()}], [1, [-5.5, 1.1, SHORE + 4], a3(SPL, 0, 3, 0), 38]]},
  {at: TS - .02, keys: [[0, a3(SPL, -2.5, 1.3, 11), a3(SPL, 0, 2.2, 0), 44, {f: SPL.toArray()}], [1, a3(SPL, -2.4, 1.3, 10.6), a3(SPL, 0, 2.4, 0), 44]]},
  {at: TS + .3, keys: [[0, [-5.8, 1.15, SHORE + 5], a3(SPL, 0, 2.8, 0), 39, {f: SPL.toArray()}], [1, [-5.5, 1.1, SHORE + 4], a3(SPL, 0, 3, 0), 38]]},
  // L08: "Fifty thousand dollars": him with the cheque at the plate, the champion stunned, fireworks
  {at: T.l8 - .06, keys: [[0, [1.8, 1.25, 5.2], [-.4, 1.5, .4], 52, {f: HOME_W.clone().add(V(0, 1.3, 0)).toArray()}], [1, [1.6, 1.2, 4.7], [-.4, 1.55, .4], 50]]},
  // L09: "Here's why. A bat swings around the hands": one bat spinning in the air
  {at: T.l9 - .05, keys: [[0, a3(RIG_C, 0, 2.3, 1.5), a3(RIG_C, 0, 0, -.12), 54], [1, a3(RIG_C, 0, 2.2, 1.35), a3(RIG_C, 0, 0, -.12), 54]]},
  // "the heavy tip ... drags behind"
  {at: T.heavy9 - .05, keys: [[0, a3(RIG_C, .6, 1.25, 2.4), a3(RIG_C, 0, -.05, 0), 60], [1, a3(RIG_C, .5, 1.2, 2.25), a3(RIG_C, 0, -.05, 0), 60]]},
  // L10: "Hollow out the tip": the cupped end
  {at: T.l10 - .05, keys: [[0, HOL_E.clone().addScaledVector(HOL_D, .32).add(V(.08, .04, 0)).toArray(), HOL_E.toArray(), 34], [1, HOL_E.clone().addScaledVector(HOL_D, .26).add(V(.06, .03, 0)).toArray(), HOL_E.toArray(), 32]]},
  // "and he can whip the bat faster": both, side by side
  {at: T.whip - .05, keys: [[0, a3(RIG_C, 0, 4.4, 2.6), a3(RIG_C, 0, 0, -.2), 60], [1, a3(RIG_C, 0, 4.3, 2.45), a3(RIG_C, 0, 0, -.2), 60]]},
  // "And a faster bat sends the ball farther": high over the park, two tracers
  {at: T.and10 - .05, keys: [[0, [0, 58, 70], [0, 10, -85], 50], [1, [0, 55, 64], [0, 10, -95], 50]]},
  // L11: the ends of the bats in the rack
  {at: T.l11 - .05, keys: [[0, rackPt(-.35, 1.3, .5), rackPt(-.1, .86, 0), 40], [1, rackPt(.15, 1.3, .48), rackPt(.12, .86, 0), 38]]},
  // "a little cup drilled right into it": closer, one cup
  {at: T.lot11 - .05, keys: [[0, rackPt(.1, 1.12, .2), rackPt(.09, .87, 0), 32], [1, rackPt(.1, 1.08, .16), rackPt(.09, .87, 0), 28]]},
];
function rackPt(x: number, y: number, z: number) { return dug(3.2 + x, y, -1.0 + z).toArray(); }
const KEYS: Key[] = SHOTS.flatMap((sh, i) => { const nx = i + 1 < SHOTS.length ? SHOTS[i + 1].at - .002 : END + 1;
  return sh.keys.map(([t, p, l, fov, o], j) => K(j === 0 ? sh.at : t === 1 ? nx : t, p, l, fov, {...o})); });
const KICKS: [number, number, number][] = [[IC, .35, .014], [TW, .45, .03], [IH, .3, .02], [T0, .5, .035], [TS, .6, .03], [T.money + .26, .3, .015]];
const shakeAt = (t: number) => { let s = KICKS.reduce((m, [t0, d, a]) => m + (t >= t0 && t < t0 + d ? a * (1 - (t - t0) / d) : 0), 0);
  if (t < DRILL_END) s += .0025; if (t > T0 && t < TS) s += .004; return s; };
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

// ---------------- captions (spoken numbers shown as digits) ----------------
const NUMW: Record<string, number> = {one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100, thousand: 1000};
const bare = (s: string) => s.toLowerCase().replace(/[^a-z-]/g, '');
const isNum = (s: string) => { const b = bare(s); return b.length > 0 && b.split('-').every(p => p in NUMW); };
type Tok = {text: string; start: number; end: number; line: string; num?: boolean};
const TOKS: Tok[] = (() => { const out: Tok[] = [];
  for (let i = 0; i < W.length;) { const w = W[i];
    if (isNum(w.word)) { let j = i; while (j < W.length && W[j].line === w.line && isNum(W[j].word)) j++;
      const parts = W.slice(i, j).flatMap(x => bare(x.word).split('-')); if (j - i >= 2 || parts.some(p => p === 'hundred' || p === 'thousand')) {
        let tot = 0, cur = 0; for (const p of parts) { const v = NUMW[p]; if (v === 100) cur = (cur || 1) * 100; else if (v === 1000) { tot += (cur || 1) * 1000; cur = 0; } else cur += v; }
        let text = (tot + cur).toLocaleString('en-US'), end = W[j - 1].end; if (j < W.length && bare(W[j].word) === 'dollars') { text = '$' + text; end = W[j].end; j++; }
        out.push({text, start: w.start, end, line: w.line, num: true}); i = j; continue; } }
    out.push({text: w.word.replace(/^"|[.,!?:"]+$/g, '').replace(/"/g, '').toUpperCase(), start: w.start, end: w.end, line: w.line}); i++; }
  return out; })();
const GROUPS: Tok[][] = (() => { const gs: Tok[][] = []; let g: Tok[] = [];
  const flush = () => { if (g.length) gs.push(g); g = []; };
  TOKS.forEach((tk, i) => { if (i && TOKS[i - 1].line !== tk.line) flush(); if (tk.num) { flush(); gs.push([tk]); return; } g.push(tk); if (g.length === 2) flush(); }); flush(); return gs; })();
const captionAt = (t: number) => { const g = GROUPS.find((gr, i) => t >= gr[0].start - .05 && t < Math.min(gr[gr.length - 1].end + .2, GROUPS[i + 1]?.[0].start ?? 1e9)); return g ? g.map(x => x.text).join(' ') : ''; };

// ---------------- the anime overlay ----------------
const IMPACTS: Impact[] = [{t: IC, p: CP.clone(), big: .5}, {t: TW, p: CW.clone(), big: .7}, {t: IH, p: CPB.clone(), big: 1}, {t: TS, p: SPL.clone(), big: .85}];
type Label = {a: number; b: number; text: string; x: number; y: number; size: number; col: string; rot: number};
const LABELS: Label[] = [
  {a: T.money - .02, b: T.l3 - .05, text: '$50,000', x: .5, y: .2, size: 190, col: '#ffd23a', rot: -.06},
  {a: T.light3 - .05, b: T.l4 - .06, text: 'TOO LIGHT?', x: .5, y: .2, size: 130, col: '#ff8a6a', rot: .05},
  {a: T.big4 + .1, b: T.he4 - .05, text: 'HEAVY', x: .5, y: .2, size: 160, col: '#ff6a52', rot: -.05},
  {a: Math.max(T0 + 1.0, T.stadium7 - .3) + .1, b: Math.max(T0 + 1.6, T.parking - .2) - .02, text: 'OUT OF THE PARK!', x: .5, y: .17, size: 112, col: '#ffd23a', rot: -.05},
  {a: T.l8 - .02, b: T.l9 - .06, text: '$50,000', x: .5, y: .17, size: 210, col: '#7dff8a', rot: -.05},
  {a: T.l10 + .25, b: T.whip - .06, text: 'HOLLOW', x: .5, y: .2, size: 150, col: '#ffd23a', rot: -.05},
];
const FLASHES = [T.l9 - .05, T.and10 - .05];
type SfxW = {t: number; d: number; text: string; x: number; y: number; size: number; rot: number; col: string; p?: V3};
const SFXW: SfxW[] = [
  {t: 0, d: Math.min(1.1, T.his1 - .1), text: 'BRRRRRR!', x: .5, y: .3, size: 150, rot: -.12, col: '#ffd23a'},
  {t: IC + .02, d: .5, text: 'CRACK!', x: .22, y: -.13, size: 130, rot: -.2, col: '#ffffff', p: CP},
  {t: TW + .02, d: .7, text: 'BONK!!', x: 0, y: -.12, size: 170, rot: .14, col: '#ffffff', p: CW},
  {t: IH + .47, d: FRZ - .3, text: 'CRACK!!', x: .5, y: .2, size: 230, rot: -.14, col: '#ffd23a'},
  {t: TS, d: .8, text: 'SPLOOSH!', x: 0, y: -.16, size: 160, rot: .1, col: '#9fe0ff', p: SPL},
  {t: T.money, d: .55, text: 'KA-CHING!', x: .5, y: .72, size: 130, rot: .1, col: '#9cf07a'},
];
const ROLLS: [number, number, number][] = [[T.champ2 - .05, T.hit2 - .05, .12], [T.l3 - .05, T.you - .05, .14], [T.you - .05, T.now3 - .05, -.12], [IC + .25, Math.min(TW - .55, T.bangs - .2), .16],
  [Math.min(TW - .55, T.bangs - .2), T.l5 - .05, -.12], [IH - .02, T0, -.18], [Math.max(T0 + .3, T.wall7 - .55), Math.max(T0 + 1.0, T.stadium7 - .3), .12], [T.l8 - .06, T.l9 - .05, -.06]];
const rollAt = (t: number) => { for (const [a, b, r] of ROLLS) if (t >= a && t < b) return r; return 0; };
/** the silent beat as a manga page: his eyes, his grip with the cupped end cocked high, the pitcher's wind-up */
const PANELS = () => { const sp = swingPose(-.1), hand = sp.hand, end = hand.clone().addScaledVector(sp.dir, BAT_END);
  return [
    {poly: [[0, 0], [1, 0], [1, .29], [0, .36]], p: V(STANCE.x + .66, 1.5, -.8), l: V(STANCE.x, 1.47, 0), fov: 30, at: PAN0, from: -1},
    {poly: [[0, .38], [1, .31], [1, .64], [0, .71]], p: end.clone().add(V(.3, .32, -.22)), l: end.clone().add(V(0, -.04, 0)), fov: 40, at: PAN0 + .2, from: 1},
    {poly: [[0, .73], [1, .66], [1, 1], [0, 1]], p: PITCHER.clone().add(V(-.6, 1.5, 2.8)), l: PITCHER.clone().add(V(0, 1.35, 0)), fov: 32, at: PAN0 + .4, from: -1}]; };
const drawLabel = (g: CanvasRenderingContext2D, W: number, H: number, text: string, x: number, y: number, size: number, col: string, rot: number, pop: number) => {
  const sc = W / 1080; g.save(); g.translate(x * W, y * H); g.rotate(rot); g.scale(pop, pop);
  g.font = `${size * sc}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = 26 * sc; g.strokeStyle = '#111'; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); };
const meter = (g: CanvasRenderingContext2D, Wd: number, x: number, y: number, v: number, col: string, text: string) => { const sc = Wd / 1080, w = 300 * sc, h = 44 * sc;
  g.save(); g.fillStyle = '#111'; g.fillRect(x - w / 2 - 8 * sc, y - h / 2 - 8 * sc, w + 16 * sc, h + 16 * sc); g.fillStyle = '#2a2a33'; g.fillRect(x - w / 2, y - h / 2, w, h);
  g.fillStyle = col; g.fillRect(x - w / 2, y - h / 2, w * v, h); g.restore(); drawLabel(g, Wd, 1, text, x / Wd, (y - 60 * sc), 64, col, 0, 1); };
const drawOverlay = (g: CanvasRenderingContext2D, Wd: number, Hd: number, t: number, camera: THREE.PerspectiveCamera, w: World) => {
  g.clearRect(0, 0, Wd, Hd);
  const scr = (p: V3) => { const q = p.clone().project(camera); return [(q.x * .5 + .5) * Wd, (-q.y * .5 + .5) * Hd, q.z] as const; };
  // speed lines: the smash zoom, the hit-stop, the chases
  if (t > T.money - .05 && t < T.money + .45) drawSpeedLines(g, Wd, Hd, Wd / 2, Hd * .5, 1 - (t - T.money) / .5, t);
  if (t > IH + .47 && t < T0) { const [x, y] = scr(CP); drawSpeedLines(g, Wd, Hd, x, y, .9, t, '#ffffff', .22); }
  if (t > T0 && t < Math.max(T0 + .3, T.wall7 - .55)) { const [x, y] = scr(heroBall(t).p); drawSpeedLines(g, Wd, Hd, x, y, .85, t); }
  if (t > Math.max(T0 + 1.6, T.parking - .2) && t < Math.max(TS - .7, T.splashes - .35)) { const [x, y] = scr(heroBall(t).p); drawSpeedLines(g, Wd, Hd, x, y, .7, t); }
  if (t > IC + .25 && t < Math.min(TW - .55, T.bangs - .2)) { const [x, y] = scr(champBall(t).p); drawSpeedLines(g, Wd, Hd, x, y, .5, t); }
  // focus lines: the champion's intro, the sneer, the stare-down at the pitcher
  if (t > T.champ2 - .05 && t < T.hit2 - .05) drawFocusLines(g, Wd, Hd, Wd / 2, Hd * .38, .7, t);
  if (t > T.you - .05 && t < T.now3 - .05) drawFocusLines(g, Wd, Hd, Wd / 2, Hd * .42, .9, t);
  if (t > T.one5 - .05 && t < PAN0) drawFocusLines(g, Wd, Hd, Wd / 2, Hd * .45, .6, t);
  // the shock rings of the crack (in the slow motion)
  if (t > IH + .4 && t < T0 + .2) { const [x, y] = scr(CP), k = (t - IH - .4) / (FRZ - .2), sc = Wd / 1080;
    g.save(); g.strokeStyle = '#ffffff'; for (let r = 0; r < 3; r++) { const kk = clamp01(k - r * .22); if (kk <= 0) continue; g.globalAlpha = .9 * (1 - kk); g.lineWidth = (20 - 16 * kk) * sc; g.beginPath(); g.ellipse(x, y, (80 + 900 * kk) * sc, (50 + 520 * kk) * sc, -.35, 0, 6.3); g.stroke(); } g.restore(); }
  // sakuga smears of the barrel through the swings (held through the hit-stop)
  // (no smear over the big-hit drawings: the bat itself reads)
  { const bt = batterAt(t), hitImp = !!impactPhase(t, IMPACTS.filter(m => m.big >= .95)); if (bt && !hitImp && bt.tau > -.28 && bt.tau < bt.frz + .14) { const pts: [number, number][] = [], tau = Math.min(bt.tau, .0001);
      for (let j = 14; j >= 0; j--) { const tt = Math.max(-.28, tau - j * .016), sp = swingPose(swingS(tt, bt.frz)), [x, y, z] = scr(sp.hand.clone().addScaledVector(sp.dir, BAT_END - .05)); if (z < 1) pts.push([x, y]); }
      const fade = bt.tau < 0 ? 1 : bt.tau < bt.frz ? 1 - .4 * bt.tau / bt.frz : .6 * (1 - (bt.tau - bt.frz) / .14);
      drawSmear(g, pts, (bt.who === 'hero' ? 140 : 90) * Wd / 1080, fade); } }
  // explainer trails: the tips' paths (heavy = short, red; cupped = long, gold) + speed meters
  if (t > T.l9 - .06 && t < T.and10 - .06 && !(t >= T.l10 - .06 && t < T.whip - .06)) { const both = t >= T.whip - .06;
    const trail = (piv: V3, rate: number, col: string, len: number) => { const pts: [number, number][] = []; for (let j = 18; j >= 0; j--) { const tt = t - j * len / 18, a = -tt * rate; const p = piv.clone().addScaledVector(V(Math.cos(a), -.05, Math.sin(a)).normalize(), .72); const [x, y, z] = scr(p); if (z < 1) pts.push([x, y]); }
      drawSmear(g, pts, 70 * Wd / 1080, .85, col); };
    trail(both ? RIG_L : RIG_C, 5.2, '#ff9a8a', .3); if (both) trail(RIG_R, 7.6, '#fff0a0', .3);
    if (t > T.heavy9 - .1) { const tip = (both ? RIG_L : RIG_C).clone().addScaledVector(V(Math.cos(-t * 5.2), -.05, Math.sin(-t * 5.2)).normalize(), .72), [x, y] = scr(tip.clone().add(V(0, .3, 0)));
      drawLabel(g, Wd, Hd, both ? 'HEAVY' : 'HEAVY TIP', Math.max(.2, Math.min(.8, x / Wd)), Math.max(.12, y / Hd - .04), 76, '#ff6a52', 0, 1); }
    if (both) { const k = ss(T.whip, T.whip + .6, t), sc = Wd / 1080; meter(g, Wd, Wd * .28, Hd * .78, .55 * k, '#ff6a52', 'SLOWER'); meter(g, Wd, Wd * .72, Hd * .78, .92 * k, '#ffd23a', 'FASTER'); void sc;
      const [rx, ry] = scr(RIG_R.clone().add(V(0, .9, 0))); drawLabel(g, Wd, Hd, 'HOLLOW TIP', Math.max(.2, Math.min(.8, rx / Wd)), ry / Hd, 66, '#ffd23a', 0, 1); } }
  // manga sound words
  for (const S of SFXW) { const k = (t - S.t) / S.d; if (k < 0 || k > 1) continue; let x = S.x * Wd, y = S.y * Hd;
    if (S.p) { const q = scr(S.p); x = Math.min(Wd * .78, Math.max(Wd * .22, q[0] + S.x * Wd)); y = Math.min(Hd * .8, Math.max(Hd * .18, q[1] + S.y * Hd)); }
    drawSfx(g, Wd, S.text, x, y, S.size, S.rot, k, FONT, S.col, Math.floor(S.t * 7)); }
  // impact frames
  const ip = impactPhase(t, IMPACTS); if (ip) { const [x, y] = scr(ip.im.p); drawImpact(g, Wd, Hd, x, y, ip.f, ip.im.big, Math.floor(ip.im.t * 10)); }
  for (const f of FLASHES) { const k = (t - f) / .22; if (k >= 0 && k < 1) { g.save(); g.globalAlpha = 1 - k; g.fillStyle = '#ffffff'; g.fillRect(0, 0, Wd, Hd); g.restore(); } }
  // slammed labels
  for (const L of LABELS) if (t >= L.a && t < L.b) { const k = (t - L.a) * 30, pop = k < 4 ? 1.8 - .8 * (k / 4) : 1 + .02 * Math.sin(t * 9); drawLabel(g, Wd, Hd, L.text, L.x, L.y, L.size, L.col, L.rot, pop); }
  // race tags
  if (t > T.and10 + .3 && t < T.l11 - .06) { RACE.forEach((r, i) => { const k = clamp01((t - T.and10 - .3) / r.dur), p = raceBall(i, T.and10 + .3 + k * r.dur), [x, y] = scr(p.clone().add(V(0, 9, 0)));
    drawLabel(g, Wd, Hd, i ? 'CUPPED BAT' : 'HEAVY BAT', Math.max(.2, Math.min(.8, x / Wd)), Math.max(.1, y / Hd), 62, i ? '#ffd23a' : '#ff8a6a', 0, 1); }); }
  // the cup callout (L11)
  if (t > T.cup11 - .05) { const c = rackPt(.09, .87, 0), [x, y] = scr(V(c[0], c[1], c[2])), k = smooth((t - T.cup11 + .05) / .25), sc = Wd / 1080;
    g.save(); g.strokeStyle = '#ffd23a'; g.lineWidth = 12 * sc; g.globalAlpha = k; g.beginPath(); g.arc(x, y, 150 * sc * (1.6 - .6 * k), 0, 6.3); g.stroke(); g.restore();
    drawLabel(g, Wd, Hd, 'THE CUP', .5, Math.max(.12, y / Hd - .17), 120, '#ffd23a', -.05, 1 + .6 * (1 - k)); }
};

/** which faces have a bat crossing them in front (screen space, from the camera) */
const faceHits = (w: World, camera: THREE.PerspectiveCamera) => { const out: string[] = [];
  const scr = (p: V3) => { const q = p.clone().project(camera); return V(q.x, q.y / camera.aspect, q.z); };   // equal x/y units
  for (const [id, a] of [['hero', w.hero], ['champ', w.champ], ['pitch', w.pitch]] as const) { if (!a.k.mesh.visible) continue;
    const hc = cardPt(a.k.mesh, 300, 230).p, rim = cardPt(a.k.mesh, 390, 230).p, c = scr(hc), r = scr(rim).distanceTo(c) * .85, dc = hc.distanceTo(camera.position);
    if (c.z > 1 || Math.abs(c.x) > 1.02 || Math.abs(c.y * camera.aspect) > 1.02) continue;   // only faces in frame
    for (const b of [w.heroBat.g, w.champBat.g]) { if (!b.visible) continue; const y = V(0, 1, 0).applyQuaternion(b.quaternion);
      for (let k = 0; k <= 20; k++) { const p = b.position.clone().addScaledVector(y, -.07 + (BAT_END + .07) * k / 20), q = scr(p);
        if (q.z < 1 && Math.hypot(q.x - c.x, q.y - c.y) < r && p.distanceTo(camera.position) < dc - .02) { out.push(id); break; } } } }
  return out; };
const IDS: [string, string][] = [
  ...['commontree-1', 'commontree-3', 'pine-1', 'pine-2'].map(n => [`nature/${n}`, `stylized-nature-megakit/${n}`] as [string, string]),
  ...['sedan', 'suv', 'taxi', 'van', 'hatchback-sports', 'sedan-sports', 'suv-luxury', 'police', 'delivery'].map(n => [`kenney-car-kit/${n}`, `kenney-car-kit/${n}`] as [string, string])];
let LIB: Record<string, THREE.Object3D> = {};
export type DebugCam = {t: number; p?: number[]; l?: number[]; fov?: number; nolens?: boolean; probe?: boolean; off?: string[]; check?: boolean};
export const BatShort: React.FC<{cam?: DebugCam}> = ({cam}: {cam?: DebugCam}) => {
  const canvas = useRef<HTMLCanvasElement>(null), over = useRef<HTMLCanvasElement>(null), pan = useRef<HTMLCanvasElement>(null), frame0 = useCurrentFrame(), frame = cam ? Math.round(cam.t * FPS) : frame0, {width, height} = useVideoConfig();
  const [st, setSt] = useState<{env: THREE.DataTexture; atlas: THREE.Texture} | null>(null), [handle] = useState(() => delayRender('assets', {timeoutInMilliseconds: 240000}));
  useLayoutEffect(() => { const ld = new GLTFLoader();
    Promise.all([Promise.all(IDS.map(([id, p]) => ld.loadAsync(staticFile(`lib/${p}.glb`)).then(g => [id, g.scene] as const).catch(() => [id, null] as const))),
      new RGBELoader().loadAsync(staticFile('lib/meadow_2.hdr')), loadAtlas(p => staticFile(`lib/${p}`)), document.fonts.load(`120px ${FONT}`).catch(() => null)])
      .then(([lib, env, atlas]) => { LIB = Object.fromEntries(lib.filter(([, g]) => g)) as Record<string, THREE.Object3D>; setSt({env, atlas}); continueRender(handle); }).catch(e => { console.error(e); continueRender(handle); }); }, [handle]);
  const S = useRef<{renderer?: THREE.WebGLRenderer; w?: World; camera?: THREE.PerspectiveCamera; composer?: EffectComposer; lens?: LensBlur; ao?: {enabled: boolean}}>({});
  useLayoutEffect(() => () => { S.current.composer?.dispose(); S.current.renderer?.dispose(); }, []);
  useLayoutEffect(() => {
    if (!st) return; const R = S.current, t = frame / FPS;
    if (!R.renderer) { R.renderer = new THREE.WebGLRenderer({canvas: canvas.current!, antialias: false, preserveDrawingBuffer: true}); R.renderer.setSize(width, height, false);
      R.w = buildWorld(R.renderer, st.env, LIB, st.atlas); R.camera = new THREE.PerspectiveCamera(40, width / height, .005, 2500); R.camera.layers.enable(NOINK);
      const {composer, lens, ao} = makePost(R.renderer, R.w.scene, R.camera, width, height); R.composer = composer; R.lens = lens; R.ao = ao; }
    if (R.ao) R.ao.enabled = !cam?.off?.includes('ao');
    const w = R.w!, camera = R.camera!;
    const c = cam?.p ? {p: V(cam.p[0], cam.p[1], cam.p[2]), l: V(cam.l![0], cam.l![1], cam.l![2]), fov: cam.fov ?? 40, f: null as V3 | null} : camAt(t), shake = cam?.p ? 0 : shakeAt(t);
    const dist = c.p.distanceTo(c.l); c.l.add(V(Math.sin(t * 71) * shake * dist, Math.sin(t * 53 + 1) * shake * dist, 0));
    camera.fov = c.fov; camera.position.copy(c.p); camera.up.set(0, 1, 0); camera.lookAt(c.l); if (!cam?.p) camera.rotateZ(rollAt(t)); camera.near = dist < 1 ? .004 : c.p.y > 8 ? 1 : .05; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    setLook(w, t, c.p, c.l);
    setCast(w, t); w.scene.updateMatrixWorld(true); faceCards(w.scene, camera); w.scene.updateMatrixWorld(true);
    w.scene.traverse(o => { if (o.userData.shadow) (o.userData.shadow as THREE.Object3D).visible = o.visible; });
    setProps(w, t, camera); w.scene.updateMatrixWorld(true);
    drawCast(w, t); w.scene.updateMatrixWorld(true);
    if (cam?.off) { const off = cam.off; w.norm.mesh.visible = !off.includes('norm'); w.add.mesh.visible = !off.includes('add'); w.st.sky.visible = !off.includes('sky'); w.st.lake.visible = !off.includes('lake');
      w.scene.traverse(o => { if (o.userData.card) o.visible = !off.includes('cards'); });
      w.scene.traverse(o => { if (o.name && off.includes(o.name)) o.visible = false; if ((o as THREE.InstancedMesh).isInstancedMesh && off.includes('inst')) o.visible = false; }); }
    // the lens focuses on the shot's subject (owner: never a blurry subject); blur stays mild
    const fd = c.f ? c.p.distanceTo(c.f) : dist;
    R.lens!.focus = fd; R.lens!.cInf = cam?.nolens ? 0 : fd < .8 ? 3 : 2.4 * (1 - ss(2, 8, fd));
    if (panelsOn(t) && !cam?.p) { /* the manga page covers the view */ } else if (cam?.off?.includes('post')) { R.renderer!.setRenderTarget(null); R.renderer!.render(w.scene, camera); } else R.composer!.render();
    if (cam?.probe) { const gl = R.renderer!.getContext(); const px = new Uint8Array(4); gl.readPixels(width / 2, height / 2, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const el = document.getElementById('probe'); if (el) el.innerText = 'px=' + px.join(',') + ' HAND=' + JSON.stringify(HAND) + ' c=' + JSON.stringify(c); }
    const pg = pan.current?.getContext('2d');
    if (pg) { pg.clearRect(0, 0, width, height);
      if (panelsOn(t) && !cam?.p) { pg.fillStyle = '#ffffff'; pg.fillRect(0, 0, width, height);
        for (const P of PANELS()) { const k = (t - P.at) / .12; if (k < 0) continue;
          camera.position.copy(P.p); camera.fov = P.fov; camera.up.set(0, 1, 0); camera.lookAt(P.l); camera.near = .01; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
          R.lens!.focus = P.p.distanceTo(P.l); R.lens!.cInf = 1.2; if (R.ao) R.ao.enabled = false; R.composer!.render(); if (R.ao) R.ao.enabled = true;
          const ys = P.poly.map(q => q[1] * height), y0 = Math.min(...ys), y1 = Math.max(...ys), bh = y1 - y0, dx = (1 - smooth(Math.min(1, k))) * P.from * width;
          pg.save(); pg.translate(dx, 0); pg.beginPath(); P.poly.forEach(([x, y], i) => i ? pg.lineTo(x * width, y * height) : pg.moveTo(x * width, y * height)); pg.closePath(); pg.clip();
          pg.drawImage(canvas.current!, 0, (height - bh) / 2, width, bh, 0, y0, width, bh);
          if (k < 1) { pg.fillStyle = `rgba(255,255,255,${1 - k})`; pg.fillRect(0, y0, width, bh); }
          pg.restore(); pg.save(); pg.translate(dx, 0); pg.lineWidth = 14 * width / 1080; pg.strokeStyle = '#111'; pg.lineJoin = 'miter'; pg.beginPath();
          P.poly.forEach(([x, y], i) => i ? pg.lineTo(x * width, y * height) : pg.moveTo(x * width, y * height)); pg.closePath(); pg.stroke(); pg.restore(); }
        { const P = PANELS()[0]; pg.save(); pg.beginPath(); P.poly.forEach(([x, y], i) => i ? pg.lineTo(x * width, y * height) : pg.moveTo(x * width, y * height)); pg.closePath(); pg.clip();
          drawFocusLines(pg, width, height * .36, width / 2, height * .17, .8, t); pg.restore(); }
        camera.position.copy(c.p); camera.fov = c.fov; camera.up.set(0, 1, 0); camera.lookAt(c.l); camera.rotateZ(rollAt(t)); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); } }
    const og = over.current?.getContext('2d'); if (og) drawOverlay(og, width, height, t, camera, w);
    if (og && cam?.check) { const hits = faceHits(w, camera); og.save(); og.font = 'bold 70px monospace'; og.fillStyle = hits.length ? '#ff2020' : '#20ff40'; og.fillText(hits.length ? 'FACE HIT ' + hits.join(',') : 'OK', 40, 120); og.restore(); }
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
    {cap && !ip && !panelsOn(t) && <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: '29%'}}>
      <div style={{fontFamily: `${FONT}, Arial Black, sans-serif`, fontSize: 104 * sc, color: '#fff', WebkitTextStroke: `${14 * sc}px #111`, paintOrder: 'stroke fill',
        letterSpacing: 1 * sc, textAlign: 'center', lineHeight: 1, whiteSpace: 'nowrap', textShadow: `0 ${6 * sc}px 0 rgba(0,0,0,.35)`}}>{cap}</div></AbsoluteFill>}
  </AbsoluteFill>;
};
