// Golf dents (script v3, owner-approved 2026-12-07). ONE place: a tee box on the near shore of a 250-yard lake, the far
// green and its flag across the water. L01-L03 at dusk (he hammers 336 dents into a new ball on a stump; the prize; the
// champion laughs). L04-L07 next morning in a hard wind (the champion's ball wobbles into the lake, every other ball
// splashes short, his dented ball rips over and drops for a hole in one). L08-L09 the same world in slow motion: the air
// around each ball drawn as glowing streamlines (smooth: a big wake like a parachute; dented: the air hugs it). L10: he
// walks off with the cash; a modern ball's dimples; the hammer.
// Anime layer (owner: "cool anime framing and editing and effects but keep our animation style and asset style"): hard
// cuts, smash zooms, chase cams, a hit-stop freeze, impact frames, speed / focus lines, slammed labels (anime.ts). The
// look stays STYLE-LOCK (lit cards, textured sets, post v3). Every event hangs off a word in voice/words.json.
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
import {grassField, lightRig, loadCaptionFont, makePost, place, type Rig} from './kit/world';
import {CHAMP, CHAMP_C, CROWD, CROWD_C, GOLFER, GOLFER_C} from './cast';
import {CELL, loadAtlas, makeSprites, type Spr, type Sprites} from './fire';
import {BALL_R, CLUB_L, DENTS, FACE_C, HAMMER_L, canvasTex, makeBall, makeCash, makeClub, makeDentBall, makeFlag, makeHammer, makeSign, makeTrophy, woodTex} from './props';
import {blades, forest, horizon, reeds, scatter, turf, turfTex} from './set';
import {drawFocusLines, drawImpact, drawSfx, drawSmear, drawSpeedLines, impactLook, impactPhase, makeFlow, type Impact} from './anime';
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
export const GD_FRAMES = Math.ceil(END * FPS);
export const T = {
  dents1: ev('L01', 5), because: ev('L01', 11), lake1: ev('L01', 20),
  l2: ev('L02', 0), yards: ev('L02', 3), no: ev('L02', 9), champ2: ev('L02', 16), and2: ev('L02', 20), wins: ev('L02', 26), money: ev('L02', 27),
  l3: ev('L03', 0), you: ev('L03', 5), every3: ev('L03', 9),
  l4: ev('L04', 0), champSw: ev('L04', 9), first: ev('L04', 12), his4: ev('L04', 13), drops4: ev('L04', 19), lake4: ev('L04', 22),
  l5: ev('L05', 0), by5: ev('L05', 1), other5: ev('L05', 4), short5: ev('L05', 7),
  l6: ev('L06', 0), ball6: ev('L06', 6), he6: ev('L06', 7), swings: ev('L06', 8),
  l7: ev('L07', 0), straight: ev('L07', 5), lands: ev('L07', 10), rolls: ev('L07', 14), drops7: ev('L07', 16), hole7: ev('L07', 19), aHole: ev('L07', 20),
  l8: ev('L08', 0), dents8: ev('L08', 4), here: ev('L08', 6), his8: ev('L08', 12), pocket: ev('L08', 18), para: ev('L08', 26),
  l9: ev('L09', 0), surface: ev('L09', 8), hugs: ev('L09', 9), shrinks: ev('L09', 18), a9: ev('L09', 19), nearly: ev('L09', 24),
  l10: ev('L10', 0), today: ev('L10', 9), three10: ev('L10', 15), every10: ev('L10', 21), hammer: ev('L10', 28),
};
/** morning (wind) from the L04 cut on */
const DAY = (t: number) => t >= T.l4 - .06;
const windAt = (t: number) => DAY(t) ? 1 : .08;
// the hits
const HAM0 = .1, HAM_HZ = 4;                                  // L01 hammering: first blow at frame 3, 4 blows a second
const NHITS = Math.max(1, Math.floor((T.because - .15 - HAM0) * HAM_HZ) + 1);
const IC = T.first + .04;                                     // the champion's impact
const TCS = Math.max(IC + 2.2, T.drops4 + .45);               // his ball hits the lake
const IH = T.swings + .1;                                      // the hero's impact
const FRZ = .45;                                               // hit-stop: the world holds, the camera moves
const TL = Math.max(IH + FRZ + 1.6, T.lands + .05);           // the hero ball lands on the green
const TD = Math.max(TL + 1.4, T.drops7 + .25);                // reaches the lip
const TIN = TD + .3;                                           // drops in
const HAM_END = T.hammer + .05;                                // the last blow (L10)
const IMPACTS: Impact[] = [];                                  // filled once the world exists (needs points)

// ---------------- places ----------------
const TEE_H = .025;
const B0 = V(0, TEE_H + BALL_R, 0);                            // the ball on the tee; the target is -z
const STANCE = V(-.62, 0, 0);
const STANCE_SW = V(-.88, 0, 0);                                // the card stands back while swinging: the hands pass x = -.78 at the top
const SW_C = V(-.58, 1.28, 0), SW_A = V(-.38, .84, .02);   // swing centre, hands at address, head offset from the ball
const G_SIT = V(2.0, 0, 1.0), STUMP = V(2.0, 0, 1.42), STUMP_H = .46;
const BS = V(STUMP.x, STUMP_H + BALL_R, STUMP.z);              // the ball on the stump
const C_EVE = V(1.15, 0, 1.55), C_TBL = V(-2.35, 0, 3.75), C_WAIT = V(-2.5, 0, 1.9), G_WAIT = V(-1.7, 0, 2.6);
const TABLE = V(-3.2, 0, 3.4), TABLE_H = .78, SIGN = V(-4.3, 0, 3.0);
const CROWD_P = [V(-3.3, 0, -1.6), V(-3.55, 0, -.4), V(-3.25, 0, .8)];
const WALK0 = V(-1.0, 0, .8), WALK1 = V(1.5, 0, 3.6);
const WATER_Y = -.32, SHORE_N = -7, SHORE_F = -232;
const HOLE = V(0, 0, -248), CUP_R = .054, IN_X = .03;          // the ball drops in beside the pin
IMPACTS.push({t: HAM0, p: BS.clone(), big: .5}, {t: IC, p: B0.clone(), big: .45}, {t: IH, p: B0.clone(), big: 1}, {t: TIN + .04, p: V(IN_X, 0, HOLE.z), big: .9}, {t: HAM_END, p: BS.clone(), big: .8});   // the impact frames (module level: the JSX reads them on the first render)
const CS = V(1.6, WATER_Y, -148);                              // where the champion's ball goes in
const OTHERS = [{t: T.by5 + .15, x: -4, d: 128, apex: 26}, {t: T.other5 + .1, x: 3, d: 176, apex: 30}, {t: T.short5 + .25, x: -1.5, d: 207, apex: 33}];
const FLOW0 = V(0, 18, -70);
const RACE_S = {d: 126, apex: 24, dur: 2.0}, RACE_D = {d: 241, apex: 36, dur: 2.9};

// ---------------- flights ----------------
/** a drive from the tee: u 0..1 -> position; ends at y = endY (the lake or the green) */
const drive = (u: number, d: number, apex: number, x1: number, endY: number, wob = 0) => {
  const z = -d * (1 - Math.pow(1 - u, 1.3)), y = B0.y + apex * Math.sin(Math.PI * Math.pow(u, .82)) + (endY - B0.y) * Math.pow(u, 4);
  return V(x1 * u * u + wob * Math.sin(u * 15) * Math.pow(u, 1.4), y, z); };
const P_L = V(.75, BALL_R, -238.6), P_B = V(.42, BALL_R, -241.4), P_LIP = V(IN_X, BALL_R, HOLE.z + CUP_R + .004);
/** the hero ball (world time t; during the hit-stop it barely moves) */
const heroTau = (t: number) => t < IH ? t - IH : t < IH + FRZ ? 0 : t - IH - FRZ;
const heroBall = (t: number): {p: V3; vis: boolean; sq: number; spin: number} => {
  if (t < T.l4 - .06) return {p: BS.clone(), vis: true, sq: 0, spin: 0};
  if (t < T.l6 - .06) return {p: B0.clone(), vis: false, sq: 0, spin: 0};
  if (t < IH) { const k = smooth((t - T.l6 + .06) / .9); return {p: B0.clone().add(V(0, .22 * (1 - k) + .012 * Math.sin(Math.PI * clamp01((k - .85) / .15)), 0)), vis: true, sq: 0, spin: (1 - k) * 2}; }
  if (t < IH + FRZ) return {p: B0.clone().add(V(0, 0, -.004 * (t - IH) / FRZ)), vis: true, sq: .28 * Math.sin(Math.PI * Math.min(1, (t - IH) / FRZ * .8 + .2)), spin: 0};
  const t0 = IH + FRZ;
  if (t < TL) { const u = (t - t0) / (TL - t0); return {p: drive(u, -P_L.z, 38, P_L.x, P_L.y), vis: true, sq: 0, spin: (t - t0) * 40}; }
  if (t < TL + .5) { const k = (t - TL) / .5; const p = P_L.clone().lerp(P_B, k); p.y += .38 * Math.sin(Math.PI * k); return {p, vis: true, sq: 0, spin: 40 * (TL - t0) + k * 6}; }
  if (t < TD) { const k = 1 - Math.pow(1 - (t - TL - .5) / (TD - TL - .5), 1.8); const p = P_B.clone().lerp(P_LIP, k); p.x += .06 * Math.sin(Math.PI * k); return {p, vis: true, sq: 0, spin: 40 * (TL - t0) + 6 + k * 180}; }
  if (t < TIN) { const k = (t - TD) / (TIN - TD); const p = P_LIP.clone().add(V(.004 * Math.sin(k * 20), 0, -.012 * k)); return {p, vis: true, sq: 0, spin: 999 + k * 2}; }
  if (t < TIN + .18) { const k = (t - TIN) / .18; const p = V(IN_X, BALL_R - .085 * k * k, HOLE.z + .012 * (1 - k)); return {p, vis: true, sq: 0, spin: 1000}; }
  return {p: V(IN_X, BALL_R - .085, HOLE.z), vis: true, sq: 0, spin: 1000}; };
const champBall = (t: number): {p: V3; vis: boolean} => {
  if (t < T.l4 - .06 || t > TCS + .05) return {p: B0.clone(), vis: false};
  if (t < IC) return {p: B0.clone(), vis: true};
  return {p: drive((t - IC) / (TCS - IC), -CS.z, 30, CS.x, WATER_Y, 2.6), vis: true}; };
const OTHER_DUR = 2.3;
const otherBall = (i: number, t: number) => { const o = OTHERS[i], k = (t - (o.t - OTHER_DUR)) / OTHER_DUR; return {p: drive(clamp01(k), o.d, o.apex, o.x, WATER_Y, .8), vis: k > 0 && k < 1}; };
const raceBall = (r: typeof RACE_S, t: number, endY: number) => { const k = clamp01((t - T.a9 - .35) / r.dur); return drive(k, r.d, r.apex, 0, endY); };

// ---------------- the swing ----------------
const SW_N = SW_A.clone().sub(SW_C).cross(V(0, 0, 1)).normalize();
/** swing angle (hands round the swing centre) and wrist hinge, by time from impact */
const swingAt = (tau: number) => {
  if (tau < -1.3) return {th: .04 * Math.sin(tau * 7) * ss(-2.4, -1.9, tau), h: 0};
  if (tau < -.34) { const k = smooth((tau + 1.3) / .96); return {th: 2.25 * k, h: 1.2 * k}; }
  if (tau < -.2) return {th: 2.25, h: 1.2};
  if (tau < 0) { const k = (tau + .2) / .2, e = k * k; return {th: 2.25 * (1 - e), h: 1.2 * (1 - smooth((k - .5) / .5))}; }
  const k = 1 - Math.pow(1 - clamp01(tau / .5), 2); return {th: -2.45 * k, h: -1.05 * k}; };
const ROT = new THREE.Quaternion();
/** the club's frame for a shaft direction (local -y up the shaft... +z = the face) */
const clubBasis = (dir: V3) => { const yl = dir.clone().negate(), zl = dir.clone().cross(SW_N).normalize(), xl = yl.clone().cross(zl).normalize(); return {xl, yl, zl}; };
/** solve the address: the shaft direction + scale that put the face centre on the back of the ball */
const ADDR = (() => { const target = B0.clone().add(V(0, 0, BALL_R + .001)); let dir = target.clone().sub(SW_A).normalize(), s = 1;
  for (let k = 0; k < 12; k++) { const {xl, yl, zl} = clubBasis(dir); const face = SW_A.clone().addScaledVector(xl, FACE_C.x * s).addScaledVector(yl, FACE_C.y * s).addScaledVector(zl, FACE_C.z * s);
    const err = target.clone().sub(face); s *= target.clone().sub(SW_A).dot(dir) / Math.max(1e-6, face.clone().sub(SW_A).dot(dir));
    dir = SW_A.clone().addScaledVector(dir, CLUB_L * s).add(err.clone().sub(dir.clone().multiplyScalar(err.dot(dir)))).sub(SW_A).normalize(); }
  return {dir, s}; })();
/** hands + club for a swing angle (world, the stance at the tee) */
const swingPose = (th: number, h: number) => {
  const hand = SW_A.clone().sub(SW_C).applyQuaternion(ROT.setFromAxisAngle(SW_N, th)).add(SW_C);
  const dir = ADDR.dir.clone().applyQuaternion(ROT.setFromAxisAngle(SW_N, th + h));
  return {hand, dir, L: CLUB_L * ADDR.s}; };
const headAt = (sp: ReturnType<typeof swingPose>) => { const {xl, yl, zl} = clubBasis(sp.dir), s = ADDR.s; return sp.hand.clone().addScaledVector(xl, FACE_C.x * s).addScaledVector(yl, FACE_C.y * s).addScaledVector(zl, FACE_C.z * s); };

// ---------------- textures ----------------
const grassTex = (kind: 'col' | 'bump', stripes = true, base = '#5f9a3a') => canvasTex(512, 512, g => {
  g.fillStyle = kind === 'col' ? base : '#808080'; g.fillRect(0, 0, 512, 512);
  if (stripes && kind === 'col') { g.fillStyle = 'rgba(255,255,220,.07)'; g.fillRect(0, 0, 256, 512); }
  for (let i = 0; i < 9000; i++) { const x = 512 * rnd(i, 1), y = 512 * rnd(i, 2), l = rnd(i, 3);
    g.fillStyle = kind === 'col' ? (l > .5 ? `rgba(200,230,120,${.12 * rnd(i, 4)})` : `rgba(20,50,10,${.16 * rnd(i, 4)})`) : (l > .5 ? 'rgba(255,255,255,.25)' : 'rgba(0,0,0,.25)');
    g.fillRect(x, y, 1.5, 3 + 3 * rnd(i, 5)); } }, kind === 'col');
const sandTex = () => canvasTex(256, 256, g => { g.fillStyle = '#e3cf9c'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 4000; i++) { g.fillStyle = rnd(i, 1) > .5 ? 'rgba(255,250,230,.25)' : 'rgba(120,90,50,.18)'; g.fillRect(256 * rnd(i, 2), 256 * rnd(i, 3), 2, 2); } });
const barkTex = () => canvasTex(256, 256, g => { g.fillStyle = '#5a3e28'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(20,10,4,${.3 + .3 * rnd(i, 1)})`; g.lineWidth = 2 + 4 * rnd(i, 2); const x = 256 * rnd(i, 3);
  g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 10 * (rnd(i, 4) - .5), 90, x - 10 * (rnd(i, 5) - .5), 170, x, 256); g.stroke(); } });
const ringTex = () => canvasTex(256, 256, g => { g.fillStyle = '#c9a272'; g.fillRect(0, 0, 256, 256); for (let r = 6; r < 128; r += 5 + 4 * rnd(r, 1)) { g.strokeStyle = `rgba(110,70,35,${.3 + .3 * rnd(r, 2)})`; g.lineWidth = 1.5; g.beginPath(); g.arc(128, 128, r, 0, 6.3); g.stroke(); }
  g.strokeStyle = 'rgba(60,35,15,.5)'; g.lineWidth = 3; for (let i = 0; i < 5; i++) { const a = rnd(i, 3) * 6.3; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 120 * Math.cos(a), 128 + 120 * Math.sin(a)); g.stroke(); } });

// ---------------- sky + lake ----------------
const SKY_VS = 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const NOISE = `float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++){ s += a * n(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.1; a *= .5; } return s; }`;
const SKY_FS = `uniform vec3 hor, zen, sunDir, sunC, cloudC; uniform float time, wind; varying vec3 vP; ${NOISE}
  void main(){ vec3 d = normalize(vP); float el = d.y;
    vec3 col = mix(hor, zen, pow(smoothstep(-.02, .6, el), .75));
    float sd = max(dot(d, normalize(sunDir)), 0.);
    col += sunC * (pow(sd, 5.) * .45 + pow(sd, 900.) * 8.);
    vec2 uv = d.xz / max(d.y + .14, .05) * .55 + vec2(time * (.003 + .035 * wind), time * .004);
    float c = smoothstep(.48, .78, fbm(uv * 1.4)) * smoothstep(-.01, .12, el);
    vec3 cc = cloudC * (.8 + .45 * pow(sd, 2.)) + sunC * .25 * pow(sd, 6.);
    col = mix(col, cc, c * .8);
    col = mix(col, hor * .85, smoothstep(.0, -.06, el));
    gl_FragColor = vec4(col, 1.); }`;
const LAKE_VS = 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
const LAKE_FS = `uniform float time, wind, fogN, fogF; uniform vec3 camP, sunDir, sunC, skyH, skyZ, deep, fogC; varying vec3 vW; ${NOISE}
  float hgt(vec2 p, float s){ vec2 dr = vec2(.35, 1.); return n(p * .3 + time * .22 * s * dr) * .55 + n(p * 1.2 - time * .45 * s * dr.yx) * .3 + n(p * 4.1 + time * 1.1 * s) * .15; }
  void main(){ vec3 V = normalize(camP - vW); float d = length(camP - vW); vec2 p = vW.xz;
    float s = .5 + 1.6 * wind, e = .06, amp = (.35 + .9 * wind) / (1. + d * .012);
    float h0 = hgt(p, s); vec3 N = normalize(vec3(-(hgt(p + vec2(e, 0.), s) - h0) / e * amp, 1., -(hgt(p + vec2(0., e), s) - h0) / e * amp));
    float fr = .03 + .97 * pow(1. - max(dot(N, V), 0.), 5.);
    vec3 R = reflect(-V, N); vec3 sk = mix(skyH, skyZ, smoothstep(0., .5, R.y));
    vec3 col = mix(deep, sk, clamp(fr * 1.1, 0., 1.));
    col += sunC * pow(max(dot(R, normalize(sunDir)), 0.), 240.) * 4.;
    float wc = smoothstep(.74 - .1 * wind, .92, n(p * .45 + time * .7 * vec2(.35, 1.)) * .65 + n(p * 2.2 + time * 1.3) * .35) * wind * smoothstep(320., 25., d);
    col = mix(col, vec3(.92, .95, .97), wc * .85);
    float sh = smoothstep(1.2, 0., abs(vW.z - ${SHORE_N.toFixed(1)}) ) + smoothstep(1.2, 0., abs(vW.z - (${SHORE_F.toFixed(1)}))) + smoothstep(1.2, 0., abs(abs(vW.x) - 60.));
    col = mix(col, vec3(.9, .92, .9), clamp(sh, 0., 1.) * .45 * (.4 + .6 * n(p * 3. + time)));
    col = mix(col, fogC, smoothstep(fogN, fogF, d));
    gl_FragColor = vec4(col, 1.); }`;
const LOOKS = {
  dusk: {hor: '#ffb27a', zen: '#3c4f8e', sun: '#ffb46a', sunI: 2.4, cloud: '#f3a58c', deep: '#1c2c48', fog: '#e7a886', hemiS: '#ffd2b0', hemiG: '#4a3a30', hemiI: .55, dir: V(1, .2, -.55)},
  day: {hor: '#b9d4ec', zen: '#2f6cc8', sun: '#fff0d6', sunI: 3.1, cloud: '#f4f6fa', deep: '#164058', fog: '#b4cde2', hemiS: '#cfe0ff', hemiG: '#5a4a34', hemiI: .6, dir: V(.75, .9, .55)},
};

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
const laughArms = (t: number): ArmFn => (side, S, g) => side === -1 ? [S, [S[0] - 26 * g.u, S[1] + .32 * g.HH], [g.tcx - 8 * g.u, g.torsoBot - (10 + 6 * Math.sin(t * 14)) * g.u]]
  : [S, [S[0] + 30 * g.u, S[1] + .1 * g.HH], [S[0] + 42 * g.u, S[1] - (.12 + .04 * Math.sin(t * 14)) * g.HH]];
const pointAt = (dir: 1 | -1, t: number): ArmFn => (side, S, g) => side === dir ? [S, [S[0] + side * 40 * g.u, S[1] + .1 * g.HH], [S[0] + side * 82 * g.u, S[1] + (.2 + .03 * Math.sin(t * 12)) * g.HH]] : [S, [S[0] + side * 24 * g.u, S[1] + .34 * g.HH], [g.tcx + side * 14 * g.u, g.torsoBot - 4 * g.u]];
const cheer = (t: number, both = true): ArmFn => (side, S, g) => (both || side === 1) ? [S, [S[0] + side * 30 * g.u, S[1] - (.12 + .05 * Math.sin(t * 13 + side)) * g.HH], [S[0] + side * 40 * g.u, S[1] - (.5 + .06 * Math.sin(t * 13 + side)) * g.HH]]
  : [S, [S[0] + side * 24 * g.u, S[1] + .34 * g.HH], [g.tcx + side * 14 * g.u, g.torsoBot - 4 * g.u]];
const armsDown: ArmFn = (side, S, g) => [S, [S[0] + side * 14 * g.u, S[1] + .36 * g.HH], [S[0] + side * 18 * g.u, S[1] + .72 * g.HH]];
/** both hands (or one) to design points */
const handsTo = (R: P2 | null, L: P2 | null): ArmFn => (side, S, g) => { const H = side === 1 ? R : L; if (!H) return armsDown(side, S, g);
  const m: P2 = [(S[0] + H[0]) / 2 + side * 16 * g.u, (S[1] + H[1]) / 2 + 8 * g.u]; return [S, m, H]; };
const CARRY: P2 = [398, 585];

// ---------------- world ----------------
type World = {scene: THREE.Scene; rig: Rig; sky: THREE.Mesh; skyU: Record<string, THREE.IUniform>; lake: THREE.Mesh; lakeU: Record<string, THREE.IUniform>;
  golfer: Actor; champ: Actor; crowd: Actor[]; hero: ReturnType<typeof makeDentBall>; cball: THREE.Mesh; others: THREE.Mesh[]; rs: THREE.Mesh; rd: ReturnType<typeof makeDentBall>;
  hammer: THREE.Group; club: THREE.Group; cash: ReturnType<typeof makeCash>; carry: THREE.Group; pin: ReturnType<typeof makeFlag>;
  flow: ReturnType<typeof makeFlow>; trees: THREE.Object3D[]; norm: Sprites; add: Sprites; yardLine: THREE.Group; tracers: {m: THREE.Mesh; n: number}[]; tee: THREE.Group};

const buildWorld = (renderer: THREE.WebGLRenderer, env: THREE.DataTexture, LIB: Record<string, THREE.Object3D>, atlas: THREE.Texture): World => {
  const scene = new THREE.Scene();
  const rig = lightRig(renderer, scene, env);
  scene.traverse(o => { const g = (o as THREE.Mesh).geometry as THREE.SphereGeometry | undefined; if (g?.parameters && (g.parameters as {radius?: number}).radius === 2400) o.visible = false; });
  scene.fog = new THREE.Fog('#cfe0ec', 260, 1700);
  const lib = (id: string, x: number, y: number, z: number, ry = 0, s = 1) => { if (!LIB[id]) return null; const o = place(LIB, id, x, y, z, ry, s); scene.add(o); return o; };
  // ---- sky + lake ----
  const skyU: Record<string, THREE.IUniform> = {hor: {value: new THREE.Color()}, zen: {value: new THREE.Color()}, sunDir: {value: V(0, 1, 0)}, sunC: {value: new THREE.Color()}, cloudC: {value: new THREE.Color()}, time: {value: 0}, wind: {value: 0}};
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 48, 24), new THREE.ShaderMaterial({uniforms: skyU, vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, fog: false}));
  sky.renderOrder = -2; sky.frustumCulled = false; sky.layers.set(NOINK); scene.add(sky);
  const lakeU: Record<string, THREE.IUniform> = {time: {value: 0}, wind: {value: 0}, fogN: {value: 260}, fogF: {value: 1700}, camP: {value: V(0, 0, 0)}, sunDir: {value: V(0, 1, 0)}, sunC: {value: new THREE.Color()},
    skyH: {value: new THREE.Color()}, skyZ: {value: new THREE.Color()}, deep: {value: new THREE.Color()}, fogC: {value: new THREE.Color()}};
  const lake = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.ShaderMaterial({uniforms: lakeU, vertexShader: LAKE_VS, fragmentShader: LAKE_FS}));
  lake.rotation.x = -Math.PI / 2; lake.position.y = WATER_Y; lake.frustumCulled = false; lake.layers.set(NOINK); scene.add(lake);
  // ---- turf: rough everywhere, a mown fairway cut round the tee, the tee box; across the lake the green, its fringe, rough ----
  const roughT = turfTex('#3f7426', 'rgba(150,200,90,.9)', 'rgba(25,60,18,.9)', 3), fairT = turfTex('#5c9a34', 'rgba(170,220,110,.9)', 'rgba(40,90,25,.9)', 5),
    greenT = turfTex('#5fa83a', 'rgba(160,215,110,.7)', 'rgba(50,110,35,.7)', 7, 40000);
  const roughM = turf(roughT, {tile: 1.4, blotch: 14, amt: 0}), fairM = turf(fairT, {tile: .9, stripe: 2.2, ang: 0, amt: .09, blotch: 10}),
    teeM = turf(fairT, {tile: .7, stripe: .9, ang: .785, amt: .1, checker: true, blotch: 8}), greenM = turf(greenT, {tile: .45, stripe: 1.5, ang: .35, amt: .085, checker: true, blotch: 6, rough: .55}),
    fringeM = turf(fairT, {tile: .6, blotch: 6, amt: 0, tint: '#d8e8c8'});
  const flat = (geo: THREE.BufferGeometry, m: THREE.Material, y: number) => { const me = new THREE.Mesh(geo, m); me.position.y = y; me.receiveShadow = true; scene.add(me); return me; };
  const plane = (w: number, h: number, x: number, z: number) => { const g = new THREE.PlaneGeometry(w, h); g.rotateX(-Math.PI / 2); g.translate(x, 0, z); return g; };
  flat(plane(900, 420, 0, SHORE_N + 210), roughM, 0).name = 'rough';
  for (const sx of [-1, 1]) flat(plane(400, -SHORE_F + SHORE_N + 2, sx * 260, (SHORE_N + SHORE_F) / 2), roughM, 0);
  // the mown cut round the tee (a rounded rectangle), the tee box on it
  const rrect = (x0: number, z0: number, x1: number, z1: number, r: number) => { const sh = new THREE.Shape(); sh.moveTo(x0 + r, -z0); sh.lineTo(x1 - r, -z0); sh.quadraticCurveTo(x1, -z0, x1, -z0 - r);
    sh.lineTo(x1, -z1 + r); sh.quadraticCurveTo(x1, -z1, x1 - r, -z1); sh.lineTo(x0 + r, -z1); sh.quadraticCurveTo(x0, -z1, x0, -z1 + r); sh.lineTo(x0, -z0 - r); sh.quadraticCurveTo(x0, -z0, x0 + r, -z0);
    const g = new THREE.ShapeGeometry(sh, 8); g.rotateX(-Math.PI / 2); return g; };
  flat(rrect(-2.75, -6.9, 9, 8.5, 1.5), fairM, .002);
  flat(rrect(-1.9, -2.9, 1.4, 1.9, .3), teeM, .004);
  // across the lake: rough with the fringe + green cut out of it (an irregular, kidney-ish green)
  const GC = V(HOLE.x + .6, 0, HOLE.z + .8), gR = (a: number, k = 0) => 12 * (1 + .12 * Math.sin(2 * a + 1) + .07 * Math.sin(3 * a + .4) + .04 * Math.sin(5 * a)) + k;
  const outline = (k: number, cw: boolean) => { const pts: THREE.Vector2[] = []; for (let i = 0; i < 96; i++) { const a = (cw ? -1 : 1) * i / 96 * Math.PI * 2; pts.push(new THREE.Vector2(GC.x + Math.cos(a) * gR(a, k), -GC.z + Math.sin(a) * gR(a, k))); } return pts; };
  const farShape = new THREE.Shape(); farShape.moveTo(-400, -SHORE_F); farShape.lineTo(400, -SHORE_F); farShape.lineTo(400, 700); farShape.lineTo(-400, 700); farShape.closePath();
  farShape.holes.push(new THREE.Path(outline(1.5, true)));
  const farG = new THREE.ShapeGeometry(farShape, 8); farG.rotateX(-Math.PI / 2); flat(farG, roughM, 0);
  const frS = new THREE.Shape(outline(1.55, false)); frS.holes.push(new THREE.Path(outline(-.02, true)));
  const frG = new THREE.ShapeGeometry(frS, 8); frG.rotateX(-Math.PI / 2); flat(frG, fringeM, .002);
  const gs = new THREE.Shape(outline(0, false)); const cp = new THREE.Path(); cp.absarc(HOLE.x, -HOLE.z, CUP_R, 0, Math.PI * 2, true); gs.holes.push(cp);
  const greenG = new THREE.ShapeGeometry(gs, 8); greenG.rotateX(-Math.PI / 2); flat(greenG, greenM, .004);   // no bump maps on shape geometry: sliver triangles -> NaN
  // the cup: white liner, dark soil, a dark bottom
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(CUP_R, CUP_R, .12, 40, 1, true), new THREE.MeshStandardMaterial({color: '#2a2016', roughness: 1, side: THREE.BackSide})); cup.position.set(HOLE.x, -.056, HOLE.z); scene.add(cup);
  const cupB = new THREE.Mesh(new THREE.CircleGeometry(CUP_R, 40), new THREE.MeshStandardMaterial({color: '#140f0a'})); cupB.rotation.x = -Math.PI / 2; cupB.position.set(HOLE.x, -.115, HOLE.z); scene.add(cupB);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(CUP_R + .0005, CUP_R + .0005, .028, 40, 1, true), new THREE.MeshStandardMaterial({color: '#f4f4f0', roughness: .35, side: THREE.BackSide})); rim.position.set(HOLE.x, -.017, HOLE.z); scene.add(rim);
  const soil = new THREE.Mesh(new THREE.RingGeometry(CUP_R, CUP_R + .004, 40), new THREE.MeshStandardMaterial({color: '#4a3a26', roughness: 1})); soil.rotation.x = -Math.PI / 2; soil.position.set(HOLE.x, .0045, HOLE.z); scene.add(soil);
  // bunkers: raked sand in a dark lip
  const sandM = new THREE.MeshStandardMaterial({map: sandTex(), roughness: 1});
  for (const [bx, bz, sx, sz, r] of [[11.5, HOLE.z + 3, 1.6, 1, 3.2], [-12, HOLE.z - 4, 1.3, .9, 2.8], [3, HOLE.z - 15.5, 2.2, .8, 2.5]]) {
    const lip = new THREE.Mesh(new THREE.CircleGeometry(r + .35, 48), new THREE.MeshStandardMaterial({color: '#3a5a22', roughness: 1})); lip.rotation.x = -Math.PI / 2; lip.scale.set(sx, sz, 1); lip.position.set(bx, .005, bz); scene.add(lip);
    const bk = new THREE.Mesh(new THREE.CircleGeometry(r, 48), sandM); bk.rotation.x = -Math.PI / 2; bk.scale.set(sx, sz, 1); bk.position.set(bx, .008, bz); bk.receiveShadow = true; scene.add(bk); }
  // the pin: a gold flag on a white pole, in the cup
  const pin = makeFlag('#e7b51e', 2.1, .5, .36); pin.g.children[0].scale.set(.5, 1, .5); pin.g.position.copy(HOLE); scene.add(pin.g);
  // muddy banks sloping into the water + reeds
  const bankM = new THREE.MeshStandardMaterial({map: sandTex(), color: '#7a6a4a', roughness: 1});
  const bank = (w: number, x: number, z: number, ry: number) => { const b = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.1), bankM); b.position.set(x, WATER_Y / 2 - .05, z); b.rotation.set(-Math.PI / 2 + .5, ry, 0, 'YXZ'); b.receiveShadow = true; b.name = 'bank'; scene.add(b); };
  bank(126, 0, SHORE_N - .45, 0); bank(126, 0, SHORE_F + .45, Math.PI); bank(226, 60.45, (SHORE_N + SHORE_F) / 2, -Math.PI / 2); bank(226, -60.45, (SHORE_N + SHORE_F) / 2, Math.PI / 2);
  scene.add(reeds(2600, i => { const k = rnd(i, 1); const x = -60 + 120 * rnd(i, 2); if (k < .35) return Math.abs(x) < 3.5 ? null : [x, SHORE_N - .5 + .8 * rnd(i, 3)]; if (k < .6) return [x, SHORE_F + .6 - .8 * rnd(i, 3)];
    const z = SHORE_N - 2 + (SHORE_F - SHORE_N + 4) * rnd(i, 4); return [(k < .8 ? 1 : -1) * (59.6 + .8 * rnd(i, 3)), z]; }, WATER_Y - .1));
  // ---- the tee: markers, the peg ----
  for (const z of [-2.6, 1.6]) { const mk = new THREE.Mesh(new THREE.SphereGeometry(.07, 20, 12), new THREE.MeshPhysicalMaterial({color: '#e7b51e', roughness: .3, clearcoat: 1})); mk.scale.y = .8; mk.position.set(.7, .05, z); mk.castShadow = true; scene.add(mk); }
  const tee = new THREE.Group(); { const wm = new THREE.MeshStandardMaterial({color: '#f4efe4', roughness: .5});
    const peg = new THREE.Mesh(new THREE.CylinderGeometry(.0035, .0018, .045, 12), wm); peg.position.y = .0025; tee.add(peg);
    const cupT = new THREE.Mesh(new THREE.CylinderGeometry(.0085, .0035, .008, 16), wm); cupT.position.y = TEE_H - .002; tee.add(cupT); tee.traverse(o => { o.castShadow = true; }); }
  scene.add(tee);
  // ---- grass: rough blades everywhere off the mown cut (tee side) and round the green's fringe ----
  const inCut = (x: number, z: number) => x > -2.75 && x < 9 && z > -6.9 && z < 8.5;
  scene.add(Object.assign(blades(70000, i => { const x = -26 + 52 * rnd(i, 21), z = -6.9 + 30 * rnd(i, 22); return inCut(x, z) ? null : [x, z]; }, {h: .2, root: '#1a4012', tip: '#7fbf3e'}), {name: 'b0'}));
  scene.add(Object.assign(blades(9000, i => { const x = -2.75 + 11.75 * rnd(i, 23), z = -6.9 + 15.4 * rnd(i, 24); return inCut(x, z) && !(x > -1.9 && x < 1.4 && z > -2.9 && z < 1.9) ? [x, z] : null; }, {h: .05, w: .012, root: '#2c5e1c', tip: '#8fcf4a', lean: .02}), {name: 'b1'}));
  scene.add(Object.assign(blades(45000, i => { const a = rnd(i, 25) * 6.283, r = gR(a, 1.7) + 16 * Math.pow(rnd(i, 26), 1.6); const x = GC.x + Math.cos(a) * r, z = GC.z + Math.sin(a) * r; return z > SHORE_F - .2 ? null : [x, z]; }, {h: .2, root: '#1a4012', tip: '#7fbf3e'}), {name: 'b2'}));
  // ---- forests: hundreds of instanced trees closing every side; the horizon: hills + mountains ----
  const TREE_IDS = ['commontree-1', 'commontree-2', 'commontree-3', 'commontree-4', 'commontree-5', 'pine-1', 'pine-2', 'pine-3'];
  const regions: [number, number, number, number, number, (x: number, z: number) => boolean][] = [
    [260, -90, -11, -6, 70, (x, z) => x > -14 && z < 2],                       // left of the tee
    [260, 12, 90, -6, 70, () => false],                                          // right of the tee
    [90, -11, 12, 17, 70, () => false],                                          // behind the tee
    [420, 64, 170, -236, -6, () => false], [420, -170, -64, -236, -6, () => false],   // down both sides of the lake
    [420, -170, 170, -380, -266, () => false],                                   // behind the green
    [140, -60, -18, -266, -236, () => false], [140, 22, 60, -266, -236, () => false]];
  regions.forEach(([n, x0, x1, z0, z1, keep], ri) => { const pts = scatter(n, x0, x1, z0, z1, 40 + ri * 7, keep, 1.25, 2.3);
    TREE_IDS.forEach((id, k) => { const src = LIB[`nature/${id}`]; if (!src) return; const mine = pts.filter((_, i) => i % TREE_IDS.length === k); if (mine.length) scene.add(forest(src, mine, ri < 3)); }); });
  for (const id of ['bush-common', 'bush-common-flowers']) { const src = LIB[`nature/${id}`]; if (!src) continue;
    scene.add(forest(src, [...scatter(70, -40, -10, -5, 30, 90, (x, z) => x > -12 && z < 4, .9, 1.5), ...scatter(70, 10, 40, -5, 30, 91, () => false, .9, 1.5), ...scatter(60, -40, 40, -262, -252, 92, (x) => Math.abs(x) < 16, 1, 1.6)], true)); }
  scene.add(horizon());
  [[-5.2, -6.9, .5], [4.8, -7.1, .45], [-11, -7.0, .6], [12, -6.95, .5], [-20, -7.1, .7], [-4, SHORE_F - .3, .7], [9, SHORE_F - .2, .6]].forEach(([x, z, s], i) => lib(`nature/rock-medium-${1 + i % 3}`, x, WATER_Y + .05, z, i, s));
  const trees: THREE.Object3D[] = [];
  // a rope line on posts for the gallery
  { const postM = new THREE.MeshStandardMaterial({map: woodTex('#e8e2d2'), roughness: .5}), ropeM = new THREE.MeshStandardMaterial({color: '#c9b48a', roughness: .8}); let prev: V3 | null = null;
    for (let z = -2.4; z <= 3.2; z += 1.12) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.025, .03, .8, 10), postM); p.position.set(-2.9, .4, z); p.castShadow = true; scene.add(p);
      const top = V(-2.9, .74, z); if (prev) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, top.distanceTo(prev), 6), ropeM); m.position.copy(top).add(prev).multiplyScalar(.5).add(V(0, -.04, 0)); m.quaternion.setFromUnitVectors(V(0, 1, 0), top.clone().sub(prev).normalize()); scene.add(m); } prev = top; } }
  // ---- the prize table: trophy + the open case of cash; the sign ----
  { const wd = new THREE.MeshStandardMaterial({map: woodTex('#6a4428'), roughness: .5});
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.4, .05, .75), wd); top.position.set(TABLE.x, TABLE_H - .025, TABLE.z); top.castShadow = top.receiveShadow = true; scene.add(top);
    const cloth = new THREE.Mesh(new THREE.BoxGeometry(1.46, .4, .8), new THREE.MeshStandardMaterial({color: '#2f5a3a', roughness: .8})); cloth.position.set(TABLE.x, TABLE_H - .22, TABLE.z); cloth.castShadow = true; scene.add(cloth);
    for (const [dx, dz] of [[-.62, -.32], [.62, -.32], [-.62, .32], [.62, .32]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(.05, TABLE_H - .4, .05), wd); l.position.set(TABLE.x + dx, (TABLE_H - .4) / 2, TABLE.z + dz); scene.add(l); } }
  const trophy = makeTrophy(); trophy.position.set(TABLE.x - .38, TABLE_H, TABLE.z - .05); scene.add(trophy);
  const cash = makeCash(); cash.g.position.set(TABLE.x + .28, TABLE_H, TABLE.z + .05); cash.g.rotation.y = -.15; scene.add(cash.g);
  const sign = makeSign(FONT); sign.position.copy(SIGN); sign.rotation.y = .35; scene.add(sign);
  // the carried case (L10): a closed leather case with a handle
  const carry = new THREE.Group(); { const lea = new THREE.MeshStandardMaterial({color: '#5a3420', roughness: .5}), br = new THREE.MeshStandardMaterial({color: '#d9b25a', metalness: .9, roughness: .3});
    const b = new THREE.Mesh(new THREE.BoxGeometry(.44, .32, .1), lea); b.position.y = -.2; carry.add(b);
    const h = new THREE.Mesh(new THREE.TorusGeometry(.045, .01, 8, 16, Math.PI), lea); h.position.y = -.04; carry.add(h);
    for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.BoxGeometry(.03, .03, .012), br); c.position.set(s * .14, -.08, .056); carry.add(c); }
    carry.traverse(o => { o.castShadow = true; }); } scene.add(carry);
  // ---- his stump + seat (dusk) ----
  { const st = new THREE.Mesh(new THREE.CylinderGeometry(.2, .24, STUMP_H, 24), [new THREE.MeshStandardMaterial({map: barkTex(), roughness: .9}), new THREE.MeshStandardMaterial({map: ringTex(), roughness: .8}), new THREE.MeshStandardMaterial({color: '#4a3020'})]);
    st.position.set(STUMP.x, STUMP_H / 2, STUMP.z); st.castShadow = st.receiveShadow = true; scene.add(st);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(.4, .42, .3), new THREE.MeshStandardMaterial({map: woodTex('#7a5a3a'), roughness: .6})); seat.position.set(G_SIT.x, .21, G_SIT.z - .42); seat.castShadow = true; scene.add(seat);
    // a burlap sack of new balls beside him
    const sack = new THREE.Mesh(new THREE.SphereGeometry(.16, 18, 12), new THREE.MeshStandardMaterial({color: '#b49a6a', roughness: 1})); sack.scale.set(1, 1.2, .9); sack.position.set(STUMP.x - .75, .17, STUMP.z - .75); sack.castShadow = true; scene.add(sack); }
  lib('fantasy/bench', -4.0, 0, 5.0, Math.PI / 2 + .3, 1);
  // ---- props: balls, hammer, club; the flow ribbons; the "250 yards" line; the race tracers ----
  const hero = makeDentBall(); scene.add(hero.mesh);
  const cball = makeBall(); scene.add(cball);
  const others = OTHERS.map(() => { const b = makeBall(); scene.add(b); return b; });
  const rs = makeBall(); scene.add(rs); const rd = makeDentBall(); rd.setDents(DENTS); scene.add(rd.mesh);
  const hammer = makeHammer(); scene.add(hammer);
  const club = makeClub(); scene.add(club);
  const flow = makeFlow(BALL_R); flow.g.traverse(o => o.layers.set(NOINK)); scene.add(flow.g);
  const yardLine = new THREE.Group(); { const m = new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: .85, toneMapped: false, depthWrite: false});
    for (let z = SHORE_N - 1; z > SHORE_F + 1; z -= 6) { const d = new THREE.Mesh(new THREE.PlaneGeometry(.22, 3.0), m); d.rotation.x = -Math.PI / 2; d.position.set(0, WATER_Y + .03, z - 1.7); yardLine.add(d); }
    yardLine.traverse(o => o.layers.set(NOINK)); } scene.add(yardLine);
  const tracers = [{r: RACE_S, col: '#ff6a52', endY: WATER_Y}, {r: RACE_D, col: '#ffd24a', endY: BALL_R}].map(({r, col, endY}) => {
    const pts = Array.from({length: 121}, (_, i) => drive(i / 120, r.d, r.apex, 0, endY));
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 240, .45, 8, false);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({color: new THREE.Color(col).multiplyScalar(2.2), toneMapped: false})); m.layers.set(NOINK); m.frustumCulled = false; scene.add(m); return {m, n: 240 * 8 * 6}; });
  // ---- light ----
  scene.add(rig.sun.target);
  // ---- particles ----
  const norm = makeSprites(atlas, 3000, false, 5), add = makeSprites(atlas, 2400, true, 6); scene.add(norm.mesh, add.mesh);
  // ---- cast ----
  const mk = (p: V3, o: Outfit, c: Costume, seed: number, h: number): Actor => { const k = new Card(h, 1.2); k.light(); k.mesh.position.copy(p); scene.add(k.mesh); return {k, o, c, seed, at: -9}; };
  const golfer = mk(G_SIT, GOLFER, GOLFER_C, 7, 1.78), champ = mk(C_TBL, CHAMP, CHAMP_C, 13, 1.86), crowd = CROWD_P.map((p, i) => mk(p, CROWD[i], CROWD_C[i], 21 + i * 5, [1.74, 1.66, 1.8][i]));
  for (const a of [golfer, champ, ...crowd]) { act(a, 0, 'neutral'); a.cur = undefined; a.from = undefined; }
  // impacts (world points)
  // degenerate triangles give NaN / zero normals -> NaN pixels -> the blur passes black out the frame
  const fixed = new Set<THREE.BufferGeometry>();
  scene.traverse(o => { const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined; const n = g?.attributes?.normal; if (!g || !n || fixed.has(g)) return; fixed.add(g);
    for (let k = 0; k < n.count; k++) { const x = n.getX(k), y = n.getY(k), z = n.getZ(k); if (!Number.isFinite(x + y + z) || x * x + y * y + z * z < 1e-8) n.setXYZ(k, 0, 1, 0); }
    n.needsUpdate = true; });
  scene.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && !m.layers.isEnabled(NOINK) && !(m.material instanceof THREE.ShaderMaterial) && !o.userData.card) { if (m.castShadow === false && m.geometry.type !== 'PlaneGeometry' && m.geometry.type !== 'ShapeGeometry') m.castShadow = true; m.receiveShadow = true; } });
  return {scene, rig, sky, skyU, lake, lakeU, golfer, champ, crowd, hero, cball, others, rs, rd, hammer, club, cash, carry, pin, flow, trees, norm, add, yardLine, tracers, tee};
};

// ---------------- per frame ----------------
/** card point (design units) -> world */
const cardPt = (m: THREE.Object3D, x: number, y: number, fwd = .02) => { const sc = m.scale, R = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 0).normalize(), U = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 1).normalize(), F = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 2).normalize();
  const wp = V(0, 0, 0); m.getWorldPosition(wp);
  return {p: wp.addScaledVector(R, (x - 300) / 600 * sc.x).addScaledVector(U, (975 - y) / 1000 * sc.y).addScaledVector(F, fwd), R, U, F}; };
/** world point -> card design units */
const toDesign = (m: THREE.Object3D, w: V3): P2 => { const sc = m.scale, R = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 0).normalize(), U = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 1).normalize();
  const wp = V(0, 0, 0); m.getWorldPosition(wp); const d = w.clone().sub(wp); return [300 + d.dot(R) / sc.x * 600, 975 - d.dot(U) / sc.y * 1000]; };
/** where a world point appears on a card as seen from the camera (the drawn hand lands under the 3D grip on screen) */
const viewDesign = (m: THREE.Object3D, w: V3, cam: V3): P2 => { const wp = m.getWorldPosition(V(0, 0, 0)), F = V(0, 0, 0).setFromMatrixColumn(m.matrixWorld, 2).normalize();
  const d = w.clone().sub(cam), den = d.dot(F); let p = w; if (Math.abs(den) > 1e-6) { const s = wp.clone().sub(cam).dot(F) / den; if (s > 0) p = cam.clone().addScaledVector(d, s); } return toDesign(m, p); };

/** who swings, and the swing time (s from impact) */
const swinger = (t: number): {who: 'champ' | 'golfer'; tau: number} | null => {
  if (t >= T.l4 - .06 && t < T.l5 - .1) return {who: 'champ', tau: t - IC};
  if (t >= T.l6 - .06 && t < T.aHole - .1) return {who: 'golfer', tau: heroTau(t)};
  return null; };
const HAND: {golfer: [P2 | null, P2 | null]; champ: [P2 | null, P2 | null]} = {golfer: [null, null], champ: [null, null]};
const hammerAngle = (t: number) => {
  if (t < T.l4 - .06) { if (t > T.because - .15) return -.25; const p = ((t - HAM0) * HAM_HZ) % 1, q = t < HAM0 ? 1 - (HAM0 - t) / HAM0 : p; return -.62 * Math.pow(Math.sin(Math.PI * Math.min(1, q)), .75) * (q < .12 ? q / .12 : 1); }
  const k = (t - (HAM_END - .32)) / .32; if (k < 0) return -1.1 * smooth(clamp01((t - T.every10) / .5)); if (k < 1) return -1.1 * (1 - k * k); return -.06 * Math.max(0, 1 - (t - HAM_END) * 6); };
const dentsAt = (t: number) => { if (t >= T.l4 - .06) return DENTS; if (t < HAM0) return 0; const hits = Math.min(NHITS, Math.floor((t - HAM0) * HAM_HZ) + 1); return Math.round(DENTS * hits / NHITS); };

const setCast = (w: World, t: number) => {
  const {golfer: g, champ: c, crowd} = w, day = DAY(t);
  // golfer
  let gp = G_SIT;
  if (day) { if (t < T.l6 - .06) gp = G_WAIT; else if (t < T.l10 - .06) gp = swinger(t) ? STANCE_SW : STANCE; else { const k = ss(T.l10 + .1, T.today - .15, t); gp = WALK0.clone().lerp(WALK1, k); } }
  g.k.mesh.position.copy(gp); g.k.mesh.visible = !(t >= T.here - .06 && t < T.l10 - .06) || t < T.l8;
  // champion
  let cp = t < T.l3 - .06 ? C_TBL : C_EVE; if (day) cp = t < T.l5 - .1 ? STANCE_SW : C_WAIT;
  c.k.mesh.position.copy(cp);
  crowd.forEach((a, i) => { a.k.mesh.position.copy(CROWD_P[i]); a.k.mesh.visible = day; });
};
const drawCast = (w: World, t: number) => {
  const {golfer: g, champ: c, crowd} = w, day = DAY(t), sw = swinger(t);
  // ---- the golfer ----
  if (!day) { const hamm = t < T.because - .15;
    act(g, t, t < T.l3 ? 'determined' : t < T.every3 ? 'content' : 'smile_closed', {mode: 'sit', armPose: handsTo(HAND.golfer[0], HAND.golfer[1]), armFront: true, look: t > T.l3 && t < T.every3 + .3 ? -.55 : hamm ? .1 : .3}); }
  else if (sw?.who === 'golfer') act(g, t, sw.tau < .3 ? 'determined' : 'proud', {armPose: handsTo(HAND.golfer[0], HAND.golfer[0]), armFront: true, look: sw.tau < 0 ? .45 : -.6});
  else if (t < T.l6 - .06) act(g, t, t > TCS && t < T.l5 + .4 ? 'smile_closed' : 'content', {armPose: hipsOn, look: -.3});
  else if (t < T.l10 - .06) act(g, t, t < T.l8 ? 'delighted' : 'proud', {armPose: cheer(t, false), look: .2, talk: t < T.l8 ? .4 + .4 * Math.sin(t * 15) : 0});
  else { const walking = t > T.l10 + .1 && t < T.today - .15; act(g, t, 'proud', {mode: walking ? 'march' : 'stand', phase: (t - T.l10) * 1.7, lift: 30, armPose: handsTo(CARRY, null), look: .4}); }
  // ---- the champion ----
  if (!day) { if (t < T.l3 - .06) act(c, t, 'smug', {armPose: hipsOn, look: .3});
    else act(c, t, t < T.you ? 'laugh' : 'mock', {armPose: t < T.you ? laughArms(t) : pointAt(1, t), look: .55, talk: t > T.you - .05 && t < T.l4 - .2 ? .5 + .5 * Math.sin(t * 16) : 0}); }
  else if (sw?.who === 'champ') act(c, t, t > TCS - .4 ? 'shock' : sw.tau < .3 ? 'smug' : 'determined', {armPose: handsTo(HAND.champ[0], HAND.champ[0]), armFront: true, look: sw.tau < 0 ? .45 : -.6});
  else if (t < T.l6 - .06) act(c, t, t < T.l5 + .3 ? 'shock' : 'sheepish', {armPose: hipsOn, look: -.4});
  else if (t < TIN + .05) act(c, t, t < IH + .5 ? 'smug' : 'suspicious', {armPose: hipsOn, look: .5});
  else if (t < T.l10 - .06) act(c, t, 'shock', {armPose: armsDown, look: t > T.here ? -.2 : .5});
  else act(c, t, 'sheepish', {armPose: armsDown, look: .55});
  // ---- the gallery ----
  crowd.forEach((a, i) => { if (!day) return;
    let ex: Expr = 'grin', arms: ArmFn | undefined; const look = i === 2 ? .5 : .6;
    if (t > TCS - .2 && t < T.l6) { ex = t < T.l5 ? 'shock' : 'worried'; arms = i === 1 ? undefined : hipsOn; }
    else if (t >= T.l6 && t < TIN + .05) ex = i === 0 ? 'suspicious' : 'neutral';
    else if (t >= TIN + .05 && t < T.l10) { ex = 'delighted'; arms = cheer(t + i, i !== 1); }
    act(a, t, ex, {armPose: arms, look, talk: t > TIN + .05 && t < T.l8 + .5 ? .5 + .5 * Math.sin(t * 13 + i) : 0}); });
};

/** splash: a crown of drops, a central jet, a ring; scale s (m), slow-motion factor sl */
const splash = (norm: Spr[], add: Spr[], p: V3, t0: number, t: number, s: number, sl = 1, seed = 0) => {
  const k = (t - t0) * sl; if (k < 0 || k > 2.4) return;
  for (let i = 0; i < 70; i++) { const a = rnd(i, seed) * 6.283, vr = (.8 + 1.6 * rnd(i, seed + 1)) * s, vy = (2.8 + 3.2 * rnd(i, seed + 2)) * Math.sqrt(s), tt = k * (.8 + .4 * rnd(i, seed + 3));
    const y = vy * tt - 4.9 * tt * tt; if (y < -.05 && tt > .2) continue;
    norm.push({x: p.x + Math.cos(a) * (.15 * s + vr * tt), y: p.y + Math.max(0, y), z: p.z + Math.sin(a) * (.15 * s + vr * tt), s: (.05 + .08 * rnd(i, seed + 4)) * s, r: a, c: [.9, .95, 1], a: .95 * (1 - k / 2.4), f: CELL.dot}); }
  const jet = 1.6 * s * Math.sin(Math.PI * clamp01(k / 1.5));
  for (let i = 0; i < 16; i++) { const f = i / 15; norm.push({x: p.x + .05 * s * (rnd(i, seed + 5) - .5), y: p.y + jet * f, z: p.z, s: (.35 - .18 * f) * s * (k < 1.5 ? 1 : 0), r: rnd(i, 6) * 6, c: [.92, .96, 1], a: .85, f: CELL.blob0 + (i % 2)}); }
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, r = s * (.35 + 1.6 * k); norm.push({x: p.x + Math.cos(a) * r, y: p.y + .04, z: p.z + Math.sin(a) * r, s: .3 * s, r: a, c: [.95, .98, 1], a: .55 * (1 - k / 2.4), f: CELL.blob0 + (i % 2), st: .35}); }
  if (k < .3) add.push({x: p.x, y: p.y + .3 * s, z: p.z, s: 1.6 * s, r: 0, c: [.8, .9, 1], a: 1 - k / .3, f: CELL.dot}); };
/** a glowing tracer behind a moving ball */
const tracer = (add: Spr[], at: (tt: number) => V3, t: number, t0: number, cam: V3, col: number[], n = 18, dt = .025) => {
  for (let j = 0; j < n; j++) { const tt = t - j * dt; if (tt < t0) break; const p = at(tt), d = p.distanceTo(cam);
    add.push({x: p.x, y: p.y, z: p.z, s: Math.max(.035, d * .006) * (1 - j / n * .5), r: 0, c: col, a: .75 * (1 - j / n), f: CELL.dot}); } };

const setProps = (w: World, t: number, camera: THREE.PerspectiveCamera) => {
  const cam = camera.position, camR = V(1, 0, 0).applyQuaternion(camera.quaternion); camR.y = 0; camR.normalize(); const up = V(0, 1, 0);
  const norm: Spr[] = [], add: Spr[] = [], day = DAY(t);
  // ---- the hero ball ----
  const hb = heroBall(t); let hp = hb.p;
  const flowSmooth = t >= T.here - .06 && t < T.l9 - .06, flowDent = t >= T.l9 - .06 && t < T.a9 - .06, race = t >= T.a9 - .06 && t < T.l10 - .06;
  const dimples = t >= T.today - .06 && t < T.every10 - .06, finale = t >= T.every10 - .06;
  w.hero.setDents(dentsAt(t)); w.hero.mesh.visible = hb.vis && !flowSmooth && !race; w.hero.mesh.scale.set(1, 1, 1);
  if (flowDent) hp = FLOW0.clone().add(V(0, 0, -.22 * (t - T.l9)));
  if (dimples) hp = B0.clone();
  if (finale) hp = BS.clone();
  if (t >= T.l10 - .06 && t < T.today - .06) w.hero.mesh.visible = true;
  w.hero.mesh.position.copy(hp);
  if (!day || finale) w.hero.mesh.rotation.set(.3, .37 * Math.min(NHITS, (t - HAM0) * HAM_HZ) + (finale ? .8 : 0), 0);
  else if (flowDent) w.hero.mesh.rotation.set(-t * 2.2, .4, 0);
  else if (dimples) w.hero.mesh.rotation.set(.35, t * .6, .1);
  else w.hero.mesh.rotation.set(-hb.spin, .5, 0);
  if (hb.sq > 0) { w.hero.mesh.scale.set(1 + hb.sq * .4, 1 + hb.sq * .22, 1 - hb.sq); w.hero.mesh.position.z -= hb.sq * BALL_R * .5; }
  // ---- the champion's ball + the others ----
  const cb = champBall(t); w.cball.visible = cb.vis || flowSmooth; w.cball.position.copy(flowSmooth ? FLOW0.clone().add(V(0, 0, -.22 * (t - T.here))) : cb.p); w.cball.rotation.x = -t * (flowSmooth ? 2.2 : 30);
  w.others.forEach((b, i) => { const o = otherBall(i, t); b.visible = o.vis; b.position.copy(o.p); });
  // ---- the race (L09): two balls and their tracers ----
  w.rs.visible = w.rd.mesh.visible = race; w.tracers.forEach(tr => { tr.m.visible = race; });
  if (race) { const ps = raceBall(RACE_S, t, WATER_Y), pd = raceBall(RACE_D, t, BALL_R); w.rs.position.copy(ps); w.rd.mesh.position.copy(pd); w.rs.scale.setScalar(14); w.rd.mesh.scale.setScalar(14);
    w.tracers.forEach((tr, i) => { const r = i ? RACE_D : RACE_S, k = clamp01((t - T.a9 - .35) / r.dur); tr.m.geometry.setDrawRange(0, Math.floor(k * 240) * 8 * 6); });
    const ks = (t - T.a9 - .35 - RACE_S.dur); if (ks > 0) { splash(norm, add, V(0, WATER_Y, -RACE_S.d), T.a9 + .35 + RACE_S.dur, t, 3.2, 1, 5); w.rs.visible = false; } }
  else { w.rs.scale.setScalar(1); w.rd.mesh.scale.setScalar(1); }
  // ---- the hammer: dusk on the stump, and the last blow (L10) ----
  const hamOn = !day || finale; w.hammer.visible = hamOn;
  if (hamOn) { const grip = BS.clone().addScaledVector(camR, HAMMER_L).add(V(0, BALL_R + .058, 0)), zA = camR.clone().cross(up).normalize();
    w.hammer.position.copy(grip); w.hammer.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(camR, up, zA)); w.hammer.rotateZ(hammerAngle(t));
    w.hammer.updateMatrixWorld(true);
    if (!day) { const gm = w.golfer.k.mesh; HAND.golfer = [viewDesign(gm, grip.clone().addScaledVector(camR, -.03), cam), viewDesign(gm, BS.clone().addScaledVector(camR, -BALL_R * 2.2).add(V(0, -.005, 0)), cam)]; } }
  // chips of paint + a puff at each blow
  if (hamOn) { const last = day ? HAM_END : HAM0 + Math.floor(Math.max(0, t - HAM0) * HAM_HZ) / HAM_HZ, k = t - last;
    if (k >= 0 && k < .18 && (day || t < T.because)) for (let i = 0; i < 6; i++) { const a = rnd(i, Math.floor(last * 9)) * 6.28, r = .015 + .06 * k * (1 + rnd(i, 2));
      add.push({x: BS.x + Math.cos(a) * r, y: BS.y + BALL_R + .01 + .12 * k * rnd(i, 3), z: BS.z + Math.sin(a) * r, s: .0035, r: 0, c: [1.6, 1.5, 1.2], a: 1 - k / .18, f: CELL.dot}); } }
  // ---- the club: in the swinger's hands ----
  const sw = swinger(t); w.club.visible = !!sw;
  if (sw) { const {th, h} = swingAt(sw.tau), sp = swingPose(th, h), {hand} = sp, {xl, yl, zl} = clubBasis(sp.dir);
    w.club.position.copy(hand); w.club.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xl, yl, zl)); w.club.scale.setScalar(ADDR.s);
    const who = sw.who === 'champ' ? w.champ : w.golfer; HAND[sw.who] = [viewDesign(who.k.mesh, hand, cam), null];
  }
  // ---- tracers + splashes in the air / on the lake ----
  if (day && t > IC && t < TCS + .1 && cb.vis) tracer(add, tt => champBall(tt).p, t, IC, cam, [1.4, 1.4, 1.5]);
  splash(norm, add, CS, TCS, t, 1.3, .42, 1);
  OTHERS.forEach((o, i) => { const ob = otherBall(i, t); if (ob.vis) tracer(add, tt => otherBall(i, tt).p, t, o.t - OTHER_DUR, cam, [1.4, 1.4, 1.5], 22, .04);
    splash(norm, add, V(o.x, WATER_Y, -o.d), o.t, t, 2.4, 1, 3 + i); });
  if (t > IH + FRZ && t < TL + .2) tracer(add, tt => heroBall(tt).p, t, IH + FRZ, cam, [1.8, 1.5, .8], 24, .02);
  // landing on the green: a puff of grass and dew
  { const k = t - TL; if (k > 0 && k < .5) for (let i = 0; i < 18; i++) { const a = rnd(i, 3) * 6.28, r = .25 * k * (1 + rnd(i, 4));
    norm.push({x: P_L.x + Math.cos(a) * r, y: .01 + .5 * k * rnd(i, 5) - 1.5 * k * k, z: P_L.z + Math.sin(a) * r, s: .012, r: a, c: i % 3 ? [.35, .6, .2] : [.9, .95, 1], a: 1 - k / .5, f: CELL.dot}); } }
  // ---- wind: leaves and streaks in the morning ----
  if (day && !flowSmooth && !flowDent && !race) for (let i = 0; i < 40; i++) { const per = 1.4 + rnd(i, 1), ph = t / per + rnd(i, 2), k = ph - Math.floor(ph), cyc = Math.floor(ph);
    const base = V(cam.x + (rnd(i * 3 + cyc, 3) - .5) * 8, cam.y + (rnd(i * 5 + cyc, 4) - .3) * 3, cam.z - 1.5 - 5 * rnd(i * 7 + cyc, 5));
    const p = base.add(V(-6 * k + 3, .3 * Math.sin(k * 9 + i), -2 * k)); norm.push({x: p.x, y: p.y, z: p.z, s: .035, r: k * 12 + i, c: i % 2 ? [.55, .7, .25] : [.75, .6, .3], a: .9 * Math.sin(Math.PI * k), f: CELL.blob0, st: .5}); }
  // slow-motion flow scenes: air motes drifting past
  if (flowSmooth || flowDent) { const b = (flowSmooth ? w.cball.position : w.hero.mesh.position); for (let i = 0; i < 60; i++) { const ph = (t * .5 + rnd(i, 1)) % 1;
    add.push({x: b.x + (rnd(i, 2) - .5) * .02, y: b.y + (rnd(i, 3) - .5) * .25, z: b.z - .3 + .6 * ph, s: .0025, r: 0, c: [.8, .9, 1.2], a: .5 * Math.sin(Math.PI * ph), f: CELL.dot}); } }
  // ---- the airflow ribbons ----
  const fa = flowSmooth ? ss(T.his8 - .3, T.his8 + .3, t) : flowDent ? 1 - ss(T.a9 - .5, T.a9 - .1, t) : 0;
  w.flow.g.visible = fa > .01;
  if (fa > .01) { const wake = flowSmooth ? 1 : 1 - ss(T.hugs - .2, T.shrinks + .2, t); w.flow.g.position.copy(flowSmooth ? w.cball.position : w.hero.mesh.position); w.flow.g.rotation.set(0, Math.PI / 2, 0); w.flow.set(wake, fa, t); }
  // ---- prize props ----
  w.cash.g.visible = t < T.l10 - .06; w.carry.visible = t >= T.l10 - .06 && t < T.today - .06;
  if (w.carry.visible) { const gm = w.golfer.k.mesh, hp2 = cardPt(gm, CARRY[0], CARRY[1], .12); w.carry.position.copy(hp2.p); w.carry.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(hp2.R, hp2.U, hp2.F)); w.carry.rotateZ(.05 * Math.sin(t * 6)); }
  w.yardLine.visible = t >= T.l2 - .06 && t < T.champ2 - .06;
  w.tee.visible = day;
  // ---- flags + trees in the wind ----
  const wind = windAt(t); w.pin.wave(t + 3, t > TIN && t < TIN + 1.2 ? 1 : wind * .8);
  if (t > TIN && t < TIN + 1.2) w.pin.g.rotation.z = .05 * Math.sin((t - TIN) * 40) * (1 - (t - TIN) / 1.2); else w.pin.g.rotation.z = 0;
  w.trees.forEach((tr, i) => { tr.rotation.z = wind * .025 * Math.sin(t * 2.3 + i) + wind * .015; tr.rotation.x = wind * .012 * Math.sin(t * 1.7 + i * 2); });
  w.norm.set(norm, cam); w.add.set(add, cam);
};

const setLook = (w: World, t: number, camP: V3, look: V3) => {
  const L = DAY(t) ? LOOKS.day : LOOKS.dusk, dir = L.dir.clone().normalize();
  w.skyU.hor.value.set(L.hor); w.skyU.zen.value.set(L.zen); w.skyU.sunC.value.set(L.sun); w.skyU.cloudC.value.set(L.cloud); w.skyU.sunDir.value.copy(dir); w.skyU.time.value = t; w.skyU.wind.value = windAt(t);
  w.lakeU.time.value = t; w.lakeU.wind.value = windAt(t); w.lakeU.camP.value.copy(camP); w.lakeU.sunDir.value.copy(dir); w.lakeU.sunC.value.set(L.sun);
  w.lakeU.skyH.value.set(L.hor); w.lakeU.skyZ.value.set(L.zen); w.lakeU.deep.value.set(L.deep); w.lakeU.fogC.value.set(L.fog);
  (w.scene.fog as THREE.Fog).color.set(L.fog);
  w.rig.sun.color.set(L.sun); w.rig.sun.intensity = L.sunI; w.rig.hemi.color.set(L.hemiS); w.rig.hemi.groundColor.set(L.hemiG); w.rig.hemi.intensity = L.hemiI;
  w.rig.fill.intensity = DAY(t) ? .35 : .5; w.rig.fill.color.set(DAY(t) ? '#9fb8ff' : '#8a90d8');
  w.scene.environmentIntensity = DAY(t) ? .32 : .22;
  // the sun follows the shot so shadows exist wherever we look
  const tgt = look.clone(); if (tgt.distanceTo(camP) > 30) tgt.copy(camP).add(look.clone().sub(camP).normalize().multiplyScalar(12));
  w.rig.sun.target.position.copy(tgt); w.rig.sun.position.copy(tgt).addScaledVector(dir, 30); w.rig.sun.target.updateMatrixWorld();
  w.sky.position.copy(camP); };

// ---------------- camera ----------------
type Anchor = 'hero' | 'champ' | 'flowS' | 'flowD' | 'ball0';
type Key = {t: number; p: number[]; l: number[]; fov: number; thru?: boolean; a?: Anchor};
const K = (t: number, p: number[], l: number[], fov: number, o: Partial<Key> = {}): Key => ({t, p, l, fov, ...o});
const anchorAt = (a: Anchor | undefined, t: number) => !a ? V(0, 0, 0) : a === 'hero' ? heroBall(t).p : a === 'champ' ? champBall(t).p : a === 'flowS' ? FLOW0.clone().add(V(0, 0, -.22 * (t - T.here))) : a === 'flowD' ? FLOW0.clone().add(V(0, 0, -.22 * (t - T.l9))) : B0.clone();
type Shot = {at: number; keys: [number, number[], number[], number, Partial<Key>?][]};
const add3 = (a: V3, x: number, y: number, z: number) => [a.x + x, a.y + y, a.z + z];
const SHOTS: Shot[] = [
  // L01: frame-0 macro: the hammer slams the gleaming ball on the stump
  {at: 0, keys: [[0, add3(BS, .2, .09, .27), add3(BS, -.02, .055, 0), 38], [1, add3(BS, .16, .08, .22), add3(BS, -.01, .05, 0), 36]]},
  // "...dents into a brand-new golf ball": him on the seat at dusk, hammering
  {at: T.dents1 - .05, keys: [[0, [2.75, 1.0, 3.1], [2.0, .72, 1.15], 40], [1, [2.6, .95, 2.8], [2.0, .7, 1.15], 38]]},
  // "because tomorrow he has to hit it over this lake": crane up and out to the lake, the far flag tiny
  {at: T.because - .05, keys: [[0, [3.0, 1.45, 3.9], [1.7, .6, -5], 48], [T.lake1, [2.9, 4.0, 5.6], [.4, .2, -60], 50, {thru: true}], [1, [2.8, 4.4, 5.9], [0, .2, -90], 50]]},
  // L02: skim low over 250 yards of water to the far green
  {at: T.l2 - .05, keys: [[0, [0, 1.1, -8], [0, .6, -60], 54], [T.no, [0, 1.3, -150], [0, .4, -245], 50, {thru: true}], [1, [-.6, 2.0, -221], [0, .7, -246], 46]]},
  // "Not even the champion": he poses by the trophy
  {at: T.champ2 - .05, keys: [[0, [-1.0, 1.1, 7.3], [-2.55, 1.25, 3.6], 38], [1, [-1.2, 1.12, 6.8], [-2.55, 1.25, 3.6], 36]]},
  // "And tomorrow, whoever hits the farthest wins": the sign
  {at: T.and2 - .05, keys: [[0, [-3.3, 1.3, 6.2], [-4.25, 1.2, 3.05], 40], [1, [-3.4, 1.27, 5.9], [-4.28, 1.2, 3.05], 38]]},
  // "$100,000": smash zoom into the case of cash
  {at: T.money - .05, keys: [[0, [-2.4, 1.6, 5.6], [-2.9, .86, 3.45], 44], [T.money + .28, [-2.78, 1.15, 4.2], [-2.92, .86, 3.45], 32, {thru: true}], [1, [-2.8, 1.1, 4.05], [-2.92, .86, 3.45], 30]]},
  // L03: low angle: the champion laughs down at him
  {at: T.l3 - .05, keys: [[0, [2.05, .35, 3.6], [1.4, 1.2, 1.4], 48], [1, [2.0, .36, 3.4], [1.4, 1.2, 1.4], 46]]},
  // "You've ruined your ball": close on the sneer
  {at: T.you - .05, keys: [[0, [1.55, 1.55, 3.2], [1.15, 1.55, 1.55], 34], [1, [1.5, 1.55, 3.0], [1.15, 1.55, 1.55], 31]]},
  // "Everyone knows smoother is better": the golfer, calm, the dented ball on the stump
  {at: T.every3 - .05, keys: [[0, [2.55, .95, 2.75], [2.0, .62, 1.2], 38], [1, [2.5, .92, 2.6], [2.0, .62, 1.2], 36]]},
  // L04: next morning, wind howling: the tee, the gallery, the lake
  {at: T.l4 - .06, keys: [[0, [5.6, 3.2, 6.4], [-.5, .9, -2.5], 52], [1, [4.8, 2.8, 5.6], [-.6, .9, -2.5], 50]]},
  // "The champion swings first": face-on swing
  {at: T.champSw - .05, keys: [[0, [4.6, .95, -1.0], [-.5, 1.02, -.3], 46], [1, [4.1, .9, -.9], [-.5, 1.02, -.3], 44]]},
  // "His smooth ball climbs, wobbles": ride beside it
  {at: T.his4 - .05, keys: [[0, [.42, .07, .3], [0, 0, -.06], 44, {a: 'champ'}], [1, [.36, .05, .26], [0, -.01, -.05], 44, {a: 'champ'}]]},
  // "and drops into the lake": low over the water, slow-motion splash
  {at: T.drops4 - .1, keys: [[0, add3(CS, 5.5, 1.2, 6.5), add3(CS, 0, .9, 0), 40], [1, add3(CS, 4.8, 1.0, 5.6), add3(CS, 0, .9, 0), 38]]},
  // L05: high and wide: every other ball splashes short
  {at: T.l5 - .05, keys: [[0, [3, 15, 14], [0, 0, -150], 42], [1, [2.4, 13.5, 11], [0, 0, -160], 40]]},
  // L06: macro: he sets the dented ball on the tee
  {at: T.l6 - .05, keys: [[0, add3(B0, .3, .08, .22), add3(B0, 0, .01, 0), 30], [1, add3(B0, .24, .06, .16), add3(B0, 0, .005, 0), 28]]},
  // "He swings": face-on, the backswing
  {at: IH - 1.45, keys: [[0, [4.6, .9, -.9], [-.5, 1.0, -.3], 46], [1, [4.0, .85, -.8], [-.5, 1.0, -.3], 44]]},
  // the hit: hit-stop, the clubface crushing the ball, the camera swings round it
  {at: IH - .02, keys: [[0, add3(B0, .38, .05, .32), add3(B0, -.02, .01, 0), 30], [1, add3(B0, .34, .09, -.36), add3(B0, 0, .01, 0), 32]]},
  // L07: chase cam right behind the ball, wind ripping past
  {at: IH + FRZ, keys: [[0, [0, .07, .5], [0, -.01, -2], 62, {a: 'hero'}], [1, [0, .09, .55], [0, -.02, -2], 64, {a: 'hero'}]]},
  // "straight over the lake": beside and below, the lake rushing under
  {at: Math.min(T.straight, TL - 1.2) - .05, keys: [[0, [.6, .12, .3], [0, -.02, -.12], 52, {a: 'hero'}], [1, [.55, .2, .4], [0, -.03, -.12], 54, {a: 'hero'}]]},
  // "It lands on the green": low on the green, it thumps in
  {at: TL - .4, keys: [[0, [2.4, .55, -235.6], [.6, .05, -239.6], 42], [1, [2.2, .5, -236], [.5, .05, -240.2], 40]]},
  // "rolls": low macro tracking it toward the cup
  {at: TL + .55, keys: [[0, [.26, .05, .34], [-.01, .005, -.07], 36, {a: 'hero'}], [1, [.22, .045, .3], [-.01, .005, -.07], 34, {a: 'hero'}]]},
  // "and drops into the hole": the cup, the ball on the lip... in
  {at: TD - .45, keys: [[0, add3(HOLE, .3, .12, .34), add3(HOLE, .02, .0, .03), 34], [1, add3(HOLE, .26, .1, .28), add3(HOLE, .02, -.01, .02), 32]]},
  // "A hole in one": the tee erupts; he pumps a fist; the champion's jaw drops
  {at: Math.max(TIN + .35, T.aHole - .05), keys: [[0, [3.1, 1.4, 3.3], [-1.6, 1.0, .3], 52], [1, [2.9, 1.38, 3.0], [-1.6, 1.0, .3], 50]]},
  // L08: the champion stares
  {at: T.l8 - .05, keys: [[0, [-1.75, 1.56, 3.6], [-2.5, 1.52, 1.9], 30], [1, [-1.8, 1.56, 3.35], [-2.5, 1.52, 1.9], 26]]},
  // "at the dents": the dented ball down in the cup
  {at: T.dents8 - .05, keys: [[0, add3(HOLE, .2, .085, .22), add3(HOLE, IN_X, -.04, 0), 34], [1, add3(HOLE, .17, .075, .19), add3(HOLE, IN_X, -.045, 0), 32]]},
  // "Here is what he cannot see": his smooth ball in slow motion, side-on; the air appears
  {at: T.here - .05, keys: [[0, [.42, .02, .06], [0, 0, .05], 30, {a: 'flowS'}], [T.para, [.42, .01, .1], [0, 0, .07], 32, {a: 'flowS', thru: true}], [1, [.44, .01, .12], [0, 0, .08], 33, {a: 'flowS'}]]},
  // L09: the dented ball: push in on the dents, then out as the air hugs it
  {at: T.l9 - .05, keys: [[0, [.2, .015, .03], [0, 0, .015], 30, {a: 'flowD'}], [T.hugs, [.4, .01, .08], [0, 0, .06], 32, {a: 'flowD', thru: true}], [1, [.44, .01, .1], [0, 0, .06], 33, {a: 'flowD'}]]},
  // "A dented ball can fly nearly twice as far": high over the lake, two tracers
  {at: T.a9 - .05, keys: [[0, [14, 62, 40], [0, 0, -125], 48], [1, [12, 58, 34], [0, 0, -135], 48]]},
  // L10: he walks off with the case, past the champion
  {at: T.l10 - .05, keys: [[0, [.5, 1.5, 7.2], [-.6, 1.0, 2.1], 42], [1, [.8, 1.45, 6.6], [-.2, 1.0, 2.3], 42]]},
  // "Today every golf ball has between 300 and 500 dimples": a macro of the dimples
  {at: T.today - .05, keys: [[0, add3(B0, .11, .04, .09), add3(B0, 0, .002, 0), 28], [1, add3(B0, .02, .05, .13), add3(B0, 0, .002, 0), 27]]},
  // "Every one of them started with a hammer": the stump, the hammer, one last blow
  {at: T.every10 - .05, keys: [[0, add3(BS, .2, .08, .26), add3(BS, 0, .015, 0), 34], [1, add3(BS, .14, .06, .19), add3(BS, 0, .01, 0), 30]]},
];
const KEYS: Key[] = SHOTS.flatMap((sh, i) => { const nx = i + 1 < SHOTS.length ? SHOTS[i + 1].at - .002 : END + 1;
  return sh.keys.map(([t, p, l, fov, o], j) => K(j === 0 ? sh.at : t === 1 ? nx : t, p, l, fov, {...o})); });
const KICKS: [number, number, number][] = [[IC, .35, .012], [IH + FRZ, .5, .03], [TL, .3, .015], [TIN + .04, .45, .02], [HAM_END, .35, .02], [T.money + .26, .3, .015]];
const shakeAt = (t: number) => { let s = KICKS.reduce((m, [t0, d, a]) => m + (t >= t0 && t < t0 + d ? a * (1 - (t - t0) / d) : 0), 0);
  if (t < T.dents1 - .05 && t >= HAM0) { const k = ((t - HAM0) * HAM_HZ) % 1 / HAM_HZ; if (k < .08) s += .02 * (1 - k / .08); }
  if (t > IH + FRZ && t < TL) s += .004; if (DAY(t) && t < T.l5) s += .0015; return s; };
const keyWorld = (k: Key, t: number) => { const o = anchorAt(k.a, t); return {p: V(k.p[0], k.p[1], k.p[2]).add(o), l: V(k.l[0], k.l[1], k.l[2]).add(o), fov: k.fov}; };
const cr = (a: V3, b: V3, c: V3, d: V3, s: number) => { const s2 = s * s, s3 = s2 * s, L = c.distanceTo(b);
  const m1 = c.clone().sub(a).multiplyScalar(L / Math.max(1e-6, L + b.distanceTo(a))), m2 = d.clone().sub(b).multiplyScalar(L / Math.max(1e-6, L + d.distanceTo(c)));
  return V(0, 0, 0).addScaledVector(b, 2 * s3 - 3 * s2 + 1).addScaledVector(m1, s3 - 2 * s2 + s).addScaledVector(c, -2 * s3 + 3 * s2).addScaledVector(m2, s3 - s2); };
const camAt = (t: number) => {
  const keys = KEYS, runs: {a: number; b: number}[] = []; { let a = 0; for (let i = 1; i < keys.length; i++) if (!keys[i].thru) { runs.push({a, b: i}); a = i; } }
  const run = runs.find(r => t < keys[r.b].t) ?? runs[runs.length - 1];
  const ta = keys[run.a].t, tb = keys[run.b].t, tau = ta + smooth((t - ta) / (tb - ta)) * (tb - ta);
  let i = run.a; while (i < run.b - 1 && tau >= keys[i + 1].t) i++;
  const s = clamp01((tau - keys[i].t) / (keys[i + 1].t - keys[i].t));
  const g = (j: number) => keyWorld(keys[Math.max(run.a, Math.min(run.b, j))], t);
  const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
  return {p: cr(a.p, b.p, c.p, d.p, s), l: cr(a.l, b.l, c.l, d.l, s), fov: lerp(b.fov, c.fov, s)}; };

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

// ---------------- the anime overlay: impact frames, lines, labels ----------------
type Label = {a: number; b: number; text: string; x: number; y: number; size: number; col: string; rot: number};
const LABELS: Label[] = [
  {a: T.yards - .05, b: T.no + .2, text: '250 YARDS', x: .5, y: .2, size: 130, col: '#ffffff', rot: -.05},
  {a: T.money - .02, b: T.l3 - .05, text: '$100,000', x: .5, y: .22, size: 170, col: '#ffd23a', rot: -.06},
  {a: Math.max(TIN + .35, T.aHole - .05), b: T.l8 - .05, text: 'HOLE IN ONE!', x: .5, y: .2, size: 140, col: '#ffd23a', rot: -.05},
  {a: T.para - .05, b: T.l9 - .06, text: 'PARACHUTE', x: .5, y: .24, size: 120, col: '#ffb28a', rot: -.04},
  {a: T.nearly - .05, b: T.l10 - .06, text: 'NEARLY 2×', x: .5, y: .11, size: 150, col: '#ffd23a', rot: -.05},
  {a: T.three10 - .05, b: T.every10 - .06, text: '300–500 DIMPLES', x: .5, y: .2, size: 104, col: '#ffffff', rot: -.04},
];
const FLASHES = [T.here - .05, T.a9 - .05];
type SfxW = {t: number; d: number; text: string; x: number; y: number; size: number; rot: number; col: string; p?: V3};
const SFXW: SfxW[] = [
  ...[0, 1, 2, 3, 5].map((n, i) => ({t: HAM0 + n / HAM_HZ, d: .22, text: 'TINK!', x: [.7, .3, .72, .28, .66][i], y: [.36, .4, .46, .5, .38][i], size: 120, rot: [.22, -.2, .15, -.25, .2][i], col: '#ffffff'})),
  {t: IC + .02, d: .5, text: 'PAK!', x: .2, y: -.12, size: 130, rot: -.2, col: '#ffffff', p: B0},
  {t: IH + .27, d: FRZ + .3, text: 'THWACK!!', x: 0, y: -.17, size: 200, rot: -.14, col: '#ffd23a', p: B0},
  {t: TCS, d: .75, text: 'SPLOOSH', x: 0, y: -.15, size: 150, rot: .1, col: '#9fe0ff', p: CS},
  {t: TIN + .06, d: .42, text: 'PLUNK!', x: .12, y: -.16, size: 160, rot: -.12, col: '#ffd23a', p: V(IN_X, 0, HOLE.z)},
  {t: T.money, d: .55, text: 'KA-CHING!', x: .5, y: .7, size: 130, rot: .1, col: '#9cf07a'},
  {t: HAM_END + .04, d: .6, text: 'CLANK!', x: .1, y: -.18, size: 150, rot: .16, col: '#ffffff', p: BS},
];
/** Dutch angles (radians of camera roll) for the dramatic shots: [from, to, roll] */
const ROLLS: [number, number, number][] = [[T.l3 - .05, T.you - .05, .16], [T.you - .05, T.every3 - .05, -.12], [T.his4 - .05, T.drops4 - .1, .18], [T.drops4 - .1, T.l5 - .05, -.12],
  [IH - .02, IH + FRZ, -.2], [TL - .4, TL + .55, .14], [TD - .45, Math.max(TIN + .35, T.aHole - .05), -.12], [T.l8 - .05, T.dents8 - .05, .14], [T.dents8 - .05, T.here - .05, -.1]];
/** the backswing as a manga page: three slanted panels slide in (the eyes, the hands at the top, the ball on the tee) */
const PAN0 = IH - 1.0, PAN1 = IH - .2;
const panelsOn = (t: number) => t >= PAN0 && t < PAN1;
const PANELS = (t: number) => { const sw = swingAt(heroTau(t)), hand = swingPose(sw.th, sw.h).hand;
  return [
    {poly: [[0, 0], [1, 0], [1, .29], [0, .36]], p: V(STANCE_SW.x + .95, 1.53, .06), l: V(STANCE_SW.x, 1.53, 0), fov: 33, at: PAN0, from: -1},
    {poly: [[0, .38], [1, .31], [1, .64], [0, .71]], p: hand.clone().add(V(1.15, -.1, -.2)), l: hand.clone().add(V(0, .1, 0)), fov: 42, at: PAN0 + .16, from: 1},
    {poly: [[0, .73], [1, .66], [1, 1], [0, 1]], p: B0.clone().add(V(.42, .03, .3)), l: B0.clone().add(V(0, .015, 0)), fov: 30, at: PAN0 + .32, from: -1}]; };
const rollAt = (t: number) => { for (const [a, b, r] of ROLLS) if (t >= a && t < b) return r; return 0; };
const drawLabel = (g: CanvasRenderingContext2D, W: number, H: number, text: string, x: number, y: number, size: number, col: string, rot: number, pop: number) => {
  const sc = W / 1080; g.save(); g.translate(x * W, y * H); g.rotate(rot); g.scale(pop, pop);
  g.font = `${size * sc}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = 26 * sc; g.strokeStyle = '#111'; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); };
const drawOverlay = (g: CanvasRenderingContext2D, Wd: number, Hd: number, t: number, camera: THREE.PerspectiveCamera, w: World) => {
  g.clearRect(0, 0, Wd, Hd);
  const scr = (p: V3) => { const q = p.clone().project(camera); return [(q.x * .5 + .5) * Wd, (-q.y * .5 + .5) * Hd, q.z] as const; };
  // speed lines: the smash zoom, the hit-stop, the chase
  if (t > T.money - .05 && t < T.money + .45) drawSpeedLines(g, Wd, Hd, Wd / 2, Hd * .55, 1 - (t - T.money) / .5, t);
  if (t > IH && t < IH + FRZ) { const [x, y] = scr(B0); drawSpeedLines(g, Wd, Hd, x, y, 1, t); }
  if (t > IH + FRZ && t < TL - .05) { const [x, y] = scr(heroBall(t).p); drawSpeedLines(g, Wd, Hd, x, y, .8, t); }
  if (t > T.his4 - .05 && t < T.drops4 - .1) { const [x, y] = scr(champBall(t).p); drawSpeedLines(g, Wd, Hd, x, y, .35, t); }
  // focus lines: the sneer, the stare
  if (t > T.you - .05 && t < T.every3 - .05) drawFocusLines(g, Wd, Hd, Wd / 2, Hd * .42, .9, t);
  if (t > T.l8 - .05 && t < T.dents8 - .05) drawFocusLines(g, Wd, Hd, Wd / 2, Hd * .42, 1, t);
  // the shock ring of the hit (hit-stop)
  if (t > IH && t < IH + FRZ + .2) { const [x, y] = scr(B0), k = (t - IH) / (FRZ + .2), sc = Wd / 1080;
    g.save(); g.strokeStyle = '#ffffff'; g.globalAlpha = .9 * (1 - k); g.lineWidth = (18 - 14 * k) * sc; g.beginPath(); g.ellipse(x, y, (60 + 520 * k) * sc, (40 + 300 * k) * sc, -.3, 0, 6.3); g.stroke();
    g.lineWidth = (8 - 6 * k) * sc; g.beginPath(); g.ellipse(x, y, (30 + 900 * k) * sc, (20 + 520 * k) * sc, -.3, 0, 6.3); g.stroke(); g.restore(); }
  // the sakuga smear of the club head through the downswing (held through the hit-stop)
  { const sw = swinger(t); if (sw && sw.tau > -.2 && sw.tau < .14) { const pts: [number, number][] = [];
      for (let j = 14; j >= 0; j--) { const tt = Math.max(-.2, sw.tau - j * .011), q = swingAt(tt), [x, y, z] = scr(headAt(swingPose(q.th, q.h))); if (z < 1) pts.push([x, y]); }
      drawSmear(g, pts, (sw.who === 'golfer' ? 120 : 80) * Wd / 1080, sw.tau < 0 ? 1 : 1 - sw.tau / .14); } }
  // manga sound words
  for (const S of SFXW) { const k = (t - S.t) / S.d; if (k < 0 || k > 1) continue; let x = S.x * Wd, y = S.y * Hd;
    if (S.p) { const q = scr(S.p); x = Math.min(Wd * .78, Math.max(Wd * .22, q[0] + S.x * Wd)); y = Math.min(Hd * .8, Math.max(Hd * .18, q[1] + S.y * Hd)); }
    drawSfx(g, Wd, S.text, x, y, S.size, S.rot, k, FONT, S.col, Math.floor(S.t * 7)); }
  // impact frames
  const ip = impactPhase(t, IMPACTS); if (ip) { const [x, y] = scr(ip.im.p); drawImpact(g, Wd, Hd, x, y, ip.f, ip.im.big, Math.floor(ip.im.t * 10)); }
  // white flashes into the slow-motion world
  for (const f of FLASHES) { const k = (t - f) / .22; if (k >= 0 && k < 1) { g.save(); g.globalAlpha = 1 - k; g.fillStyle = '#ffffff'; g.fillRect(0, 0, Wd, Hd); g.restore(); } }
  // the dent counter (L01)
  if (t < T.because - .05) { const n = dentsAt(t), pop = 1 + .25 * Math.max(0, 1 - ((t - HAM0) * HAM_HZ % 1) * 5);
    drawLabel(g, Wd, Hd, `${n}`, .5, .17, 190, n >= DENTS ? '#ffd23a' : '#ffffff', -.05, pop); drawLabel(g, Wd, Hd, 'DENTS', .5, .245, 72, '#ffffff', -.05, 1); }
  // slammed labels
  for (const L of LABELS) if (t >= L.a && t < L.b) { const k = (t - L.a) * 30, pop = k < 4 ? 1.8 - .8 * (k / 4) : 1 + .02 * Math.sin(t * 9); drawLabel(g, Wd, Hd, L.text, L.x, L.y, L.size, L.col, L.rot, pop); }
  // the two tracers' tags (L09)
  if (t > T.a9 + .2 && t < T.l10 - .06) { const ps = raceBall(RACE_S, Math.min(t, T.a9 + .35 + RACE_S.dur), WATER_Y), pd = raceBall(RACE_D, t, BALL_R);
    const [sx, sy] = scr(ps.clone().add(V(0, 8, 0))), [dx, dy] = scr(pd.clone().add(V(0, 10, 0)));
    drawLabel(g, Wd, Hd, 'SMOOTH', sx / Wd, sy / Hd, 64, '#ff8a6a', 0, 1); drawLabel(g, Wd, Hd, 'DENTED', dx / Wd, dy / Hd, 64, '#ffd23a', 0, 1); }
};

const IDS: [string, string][] = [
  ...['commontree-1', 'commontree-2', 'commontree-3', 'commontree-4', 'commontree-5', 'pine-1', 'pine-2', 'pine-3', 'rock-medium-1', 'rock-medium-2', 'rock-medium-3', 'bush-common', 'bush-common-flowers']
    .map(n => [`nature/${n}`, `stylized-nature-megakit/${n}`] as [string, string]),
  ['fantasy/bench', 'fantasy-props-megakit/bench']];
let LIB: Record<string, THREE.Object3D> = {};
export type DebugCam = {t: number; p?: number[]; l?: number[]; fov?: number; nolens?: boolean; probe?: boolean; off?: string[]};
export const GolfShort: React.FC<{cam?: DebugCam}> = ({cam}: {cam?: DebugCam}) => {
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
    const c = cam?.p ? {p: V(cam.p[0], cam.p[1], cam.p[2]), l: V(cam.l![0], cam.l![1], cam.l![2]), fov: cam.fov ?? 40} : camAt(t), shake = cam?.p ? 0 : shakeAt(t);
    const dist = c.p.distanceTo(c.l); c.l.add(V(Math.sin(t * 71) * shake * dist, Math.sin(t * 53 + 1) * shake * dist, 0));
    camera.fov = c.fov; camera.position.copy(c.p); camera.up.set(0, 1, 0); camera.lookAt(c.l); if (!cam?.p) camera.rotateZ(rollAt(t)); camera.near = dist < 1 ? .004 : .05; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    if (cam?.probe) { const el = document.getElementById('probe'); if (el) el.innerText = JSON.stringify({c, hero: heroBall(t).p, champ: champBall(t).p}); }
    setLook(w, t, c.p, c.l);
    setCast(w, t); w.scene.updateMatrixWorld(true); faceCards(w.scene, camera); w.scene.updateMatrixWorld(true);
    w.scene.traverse(o => { if (o.userData.shadow) (o.userData.shadow as THREE.Object3D).visible = o.visible; });
    setProps(w, t, camera); w.scene.updateMatrixWorld(true);
    drawCast(w, t); w.scene.updateMatrixWorld(true);
    if (cam?.off) { const off = cam.off; w.norm.mesh.visible = !off.includes('norm'); w.add.mesh.visible = !off.includes('add'); w.sky.visible = !off.includes('sky'); w.lake.visible = !off.includes('lake'); w.hero.mesh.visible &&= !off.includes('hero'); w.trees.forEach(x => { x.visible = !off.includes('trees'); });
      w.scene.traverse(o => { if (o.userData.card) o.visible = !off.includes('cards'); });
      w.scene.traverse(o => { if (o.name && off.includes(o.name)) o.visible = false; if ((o as THREE.InstancedMesh).isInstancedMesh && off.includes('inst')) o.visible = false; });
      for (const f of off) if (f.startsWith('id:')) { const id = +f.slice(3); let i = 0; w.scene.traverse(o => { if ((o as THREE.Mesh).isMesh && o.position && i++ === id) o.visible = false; }); }
      if (cam?.probe) { const ls: string[] = []; let i = 0; w.scene.traverse(o => { const me = o as THREE.Mesh; if (me.isMesh) { const b = new THREE.Box3().setFromObject(o); ls.push(`${i++}:${me.geometry.type}:${(me as any).isInstancedMesh ? 'I' : ''}:${Math.round((b.min.z + b.max.z) / 2)}`); } }); console.log('MESHES ' + ls.join(' ')); }
      for (const f of off) { const m = /^z([<>])(-?[\d.]+)(?::(\w+))?$/.exec(f); if (!m) continue; const lim = +m[2];
        w.scene.traverse(o => { const me = o as THREE.Mesh; if (!me.isMesh || o === w.lake || o === w.sky) return; if (m[3] && me.geometry.type !== m[3]) return; const b = new THREE.Box3().setFromObject(o); const zc = (b.min.z + b.max.z) / 2; if (m[1] === '<' ? zc < lim : zc > lim) o.visible = false; }); } }
    R.lens!.focus = dist; R.lens!.cInf = cam?.nolens ? 0 : dist < .8 ? 4 : 3.0 * (1 - ss(2, 6, dist));
    // under the manga panels the main view is fully covered: don't render it (the farm has a 300 s per-frame limit)
    if (panelsOn(t) && !cam?.p) { /* skipped */ } else if (cam?.off?.includes('post')) { R.renderer!.setRenderTarget(null); R.renderer!.render(w.scene, camera); } else R.composer!.render();
    if (cam?.probe) { const gl = R.renderer!.getContext(); const px = new Uint8Array(4); gl.readPixels(width / 2, height / 2, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const el = document.getElementById('probe'); if (el) el.innerText = 'px=' + px.join(',') + ' HAND=' + JSON.stringify(HAND) + ' gp=' + JSON.stringify(w.golfer.k.mesh.position); }
    const pg = pan.current?.getContext('2d');
    if (pg) { pg.clearRect(0, 0, width, height);
      if (panelsOn(t) && !cam?.p) { pg.fillStyle = '#ffffff'; pg.fillRect(0, 0, width, height);
        for (const P of PANELS(t)) { const k = (t - P.at) / .12; if (k < 0) continue;
          camera.position.copy(P.p); camera.fov = P.fov; camera.up.set(0, 1, 0); camera.lookAt(P.l); camera.near = .01; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
          R.lens!.focus = P.p.distanceTo(P.l); R.lens!.cInf = 2; if (R.ao) R.ao.enabled = false; R.composer!.render(); if (R.ao) R.ao.enabled = true;
          const ys = P.poly.map(q => q[1] * height), y0 = Math.min(...ys), y1 = Math.max(...ys), bh = y1 - y0, dx = (1 - smooth(Math.min(1, k))) * P.from * width;
          pg.save(); pg.translate(dx, 0); pg.beginPath(); P.poly.forEach(([x, y], i) => i ? pg.lineTo(x * width, y * height) : pg.moveTo(x * width, y * height)); pg.closePath(); pg.clip();
          pg.drawImage(canvas.current!, 0, (height - bh) / 2, width, bh, 0, y0, width, bh);
          if (k < 1) { pg.fillStyle = `rgba(255,255,255,${1 - k})`; pg.fillRect(0, y0, width, bh); }
          pg.restore(); pg.save(); pg.translate(dx, 0); pg.lineWidth = 14 * width / 1080; pg.strokeStyle = '#111'; pg.lineJoin = 'miter'; pg.beginPath();
          P.poly.forEach(([x, y], i) => i ? pg.lineTo(x * width, y * height) : pg.moveTo(x * width, y * height)); pg.closePath(); pg.stroke(); pg.restore(); }
        // ink focus lines on the eyes panel
        { const P = PANELS(t)[0]; pg.save(); pg.beginPath(); P.poly.forEach(([x, y], i) => i ? pg.lineTo(x * width, y * height) : pg.moveTo(x * width, y * height)); pg.closePath(); pg.clip();
          drawFocusLines(pg, width, height * .36, width / 2, height * .17, .8, t); pg.restore(); }
        camera.position.copy(c.p); camera.fov = c.fov; camera.up.set(0, 1, 0); camera.lookAt(c.l); camera.rotateZ(rollAt(t)); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); } }
    const og = over.current?.getContext('2d'); if (og) drawOverlay(og, width, height, t, camera, w);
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
    {cap && !ip && <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: '29%'}}>
      <div style={{fontFamily: `${FONT}, Arial Black, sans-serif`, fontSize: 104 * sc, color: '#fff', WebkitTextStroke: `${14 * sc}px #111`, paintOrder: 'stroke fill',
        letterSpacing: 1 * sc, textAlign: 'center', lineHeight: 1, whiteSpace: 'nowrap', textShadow: `0 ${6 * sc}px 0 rgba(0,0,0,.35)`}}>{cap}</div></AbsoluteFill>}
  </AbsoluteFill>;
};
