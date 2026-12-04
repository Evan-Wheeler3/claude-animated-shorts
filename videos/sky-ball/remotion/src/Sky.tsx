// The Ball That Holds Up A Skyscraper (script v2, owner-approved 2026-12-03; audio approved 2026-12-04).
// ONE continuous take (K28 / STYLE-LOCK 4): a single persistent world, a keyed camera that keeps moving and only holds on
// the action; two whips (L11 into the bus and back). Every frame is computed from t alone (farm slices render out of order).
// World: tower-101 at x = +40, rival tower at x = -40, the gap between them on x = -20..+17. Camera mostly on -Z looking +Z.
// Frames for camera keys: W world, T tower-101 local (sways), R rival local (sways, tips), B bus local, D desk ride.
import React, {useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {RGBELoader} from 'three/examples/jsm/loaders/RGBELoader.js';
import type {EffectComposer} from 'postprocessing';
import {NOINK} from '../../../../templates/bridge/ink';
import {bodyFront, type Costume, type Expr, type FrontOpts, type Outfit, type Pen} from '../../../../templates/bridge/toon';
import type {LensBlur} from '../../../../templates/bridge/lensblur';
import {untone} from '../../../../templates/bridge/shade';
import {Card, faceCards} from './kit/cards';
import {dress} from './kit/costume';
import {lightRig, loadCaptionFont, makePost, shadowAll, type Rig} from './kit/world';
import {BIL, BILLIONAIRE, BILLIONAIRE_DUSTY, BIL_DUSTY, ENG, ENGINEER, TOURIST_COSTUME, binocs, hardHat, seasick, teacup, ticket, tourist} from './cast';
import {buildCity} from './city';
import {burst, makeDust, type Dust, type Puff} from './dust';
import words from '../../voice/words.json';

export const FPS = 30;
export const SKY_FRAMES = Math.ceil(77.45 * FPS);
loadCaptionFont(staticFile('lib/fonts/LilitaOne.woff2'));
type Word = {word: string; line: string; start: number; end: number};
const W = words as Word[];
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => { const t = clamp01(x); return t * t * t * (t * (t * 6 - 15) + 10); };
const ss = (a: number, b: number, t: number) => smooth((t - a) / (b - a));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const rnd = (i: number, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const bump = (t: number, a: number, b: number, c: number, d: number) => ss(a, b, t) * (1 - ss(c, d, t));

const IDS = ['tower-101', 'damper-atrium', 'rival-tower', 'rival-office', 'city-plaza', 'tower-crane', 'small-props'] as const;
const T101 = V(40, 0, 0), RIV = V(-40, 0, 0), ATR_Y = 380, BALL_PIVOT = 28.9;
const OFF_R = V(.7, 392, 0);            // office in rival-local
const BUS0 = V(184, 0, -140);           // on the x = 180..196 avenue, turning left onto the z = -180..-164 street
const ROAD_LAND = V(0, 0, -172);        // middle of the z = -180..-164 street      // where the desk lands

// ---------------- timeline (s) ----------------
const STORM = (t: number) => ss(27.75, 28.75, t) * (1 - ss(69.4, 70.6, t));
const SPIN = (t: number) => .015 * t + 2.6 * smooth((t - 27.6) / 1.5) + 2.6 * smooth((t - 69.3) / 1.5);   // cartoon sky time-lapse
const FLASHES = [28.55, 30.5, 33.2, 41.0, 49.66, 51.1, 57.35];
const flashAt = (t: number) => FLASHES.reduce((m, f) => Math.max(m, t >= f && t < f + .35 ? (1 - (t - f) / .35) * (.7 + .3 * Math.sin((t - f) * 90)) : 0), 0);
/** tower 101 lean (rad about Z; negative = top toward +X) and the ball's swing relative to it (opposite) */
const lean101 = (t: number) => { const storm = STORM(t) * ss(30.3, 31.2, t);
  const sway = -.006 * Math.sin((t - 30.4) * 2 * Math.PI / 5.2) * storm * (1 - ss(56.4, 57, t)) * (1 - .4 * ss(67, 68.5, t));
  const shove = -.03 * ss(57.3, 58.5, t) * (1 - ss(60.9, 61.7, t));
  return sway + shove; };
const swing = (t: number) => { const storm = STORM(t) * ss(30.3, 31.2, t);
  const sway = .06 * Math.sin((t - 30.4) * 2 * Math.PI / 5.2 - .4) * storm * (1 - ss(56.4, 57, t));
  const L10 = -.15 * ss(59.6, 60.5, t) * (1 - ss(61.0, 61.9, t)) + .07 * ss(61.2, 62, t) * Math.sin((t - 61.2) * 2 * Math.PI / 5.2 + Math.PI / 2);
  return sway + L10 + (t > 62 ? .05 * Math.sin((t - 62) * 1.21) * (1 - ss(69.5, 71, t)) : 0); };
/** rival: storm sway, then the collapse (positive = top toward -X) */
const TIP0 = 50.2, FALL0 = 51.0;
const leanRival = (t: number) => { const storm = STORM(t) * ss(30.3, 31.2, t);
  const sway = (.012 + .025 * ss(33.2, 34.4, t)) * Math.sin((t - 30.4) * 2 * Math.PI / 4.2) * storm;
  const tip = .07 * ss(TIP0, FALL0, t) + (t > FALL0 ? Math.min(1.5, 1.5 * ((t - FALL0) / 1.55) ** 2) : 0);
  return (t < FALL0 ? sway : sway * (1 - ss(FALL0, FALL0 + .4, t))) + tip; };
const RIDE0 = 51.75, RIDE1 = 54.76;    // desk ride start (leaves the tipping tower) / lands on the street

// ---------------- camera keys ----------------
type F = 'W' | 'T' | 'R' | 'B' | 'D' | 'L';
type Key = {t: number; f: F; p: number[]; l: number[]; fov: number; thru?: boolean; lf?: F};
const K = (t: number, f: F, p: number[], l: number[], fov: number, o: Partial<Key> = {}): Key => ({t, f, p, l, fov, ...o});
const KEYS: Key[] = [
  // L01 tight on the ball coming down, the engineer waving it in
  K(0, 'T', [5, 447, -13], [0, .5, 0], 44, {lf: 'L'}),
  K(1.25, 'T', [3.2, 441, -12], [0, .3, 0], 38, {lf: 'L'}),
  K(2.6, 'T', [-7, 411.9, -22.5], [-2, 414.5, 0], 60),
  K(3.6, 'T', [-6.4, 412.3, -24], [-1.6, 414, 0], 60),
  // L01-L02 pull back and out: the whole tower over the city, then across the plaza to the storm on the horizon
  K(7.3, 'W', [300, 285, -770], [30, 250, 0], 40),
  K(10.1, 'W', [-250, 175, -790], [-10, 175, 400], 40),
  // L03 glide up and in through the top-floor glass: the ball fills the room
  K(11.7, 'W', [-120, 310, -400], [40, 388, 0], 40, {thru: true}),
  K(13.1, 'T', [-2, 393, -46], [0, 389, 0], 44, {thru: true}),
  K(14.4, 'T', [-4, 390.5, -17], [0, 388, 0], 46, {thru: true}),
  K(15.6, 'T', [-7.4, 387.5, -7.6], [0, 388.6, 0], 50),
  // L04 out of the window, across the gap, into the billionaire's office
  K(16.6, 'T', [-7.2, 387.6, -7.8], [-1, 388.6, 0], 50),
  K(17.35, 'T', [-27, 391.5, -5], [-80, 392.5, -2], 46, {thru: true}),
  K(17.95, 'R', [12, 393.8, -1.2], [0, 393.4, 0], 46, {thru: true}),
  K(18.7, 'R', [-1.6, 393.9, -3.8], [5, 393.3, -.4], 44),
  K(20.8, 'R', [-.7, 393.85, -3.4], [5, 393.35, -.6], 44),
  K(21.6, 'R', [2.6, 393.8, -3.2], [5.6, 393.55, -1.4], 40),
  K(23.3, 'R', [2.4, 393.8, -3.3], [5.6, 393.5, -1.4], 40),
  // L05 past the marble, the gold and the chandelier to the window: the view is the ball
  K(24.5, 'R', [-3.6, 392.7, -3.4], [2, 392.6, 1.4], 44, {thru: true}),
  K(25.4, 'R', [.4, 394.4, -2.6], [1.95, 395.4, 0], 44, {thru: true}),
  K(26.5, 'R', [6.2, 393.7, .5], [80, 387.4, 0], 17, {lf: 'W'}),
  K(27.7, 'R', [6.4, 393.7, .5], [80, 392, 0], 20, {lf: 'W'}),
  // L06 out into the gap, looking up into the spinning sky, then both towers as the typhoon slams in
  K(29.4, 'W', [-12, 402, -52], [10, 470, 60], 52, {thru: true}),
  K(30.5, 'W', [0, 330, -205], [0, 385, 0], 50),
  K(31.9, 'W', [0, 327, -212], [0, 385, 0], 50),
  // L07 back in the office: the room tilts, the chair rolls, the coffee slides, he hugs the desk
  K(33.4, 'R', [-1.9, 393.6, -4.3], [2.3, 392.9, .9], 46),
  K(35.1, 'R', [-1.7, 393.6, -4.1], [2.4, 392.9, .9], 46),
  K(36.0, 'R', [-.6, 393.4, -3.6], [4.6, 392.6, 1.6], 46),
  K(36.8, 'R', [1.6, 393.4, -1.5], [3.0, 393.05, .1], 34),
  K(37.7, 'R', [1.4, 393.4, -1.5], [2.7, 393.05, .1], 34),
  K(38.4, 'R', [1.9, 393.65, -2.4], [2.85, 393.05, .8], 40),
  K(39.8, 'R', [2.0, 393.65, -2.3], [2.85, 393.05, .8], 40),
  // L08 he grabs the binoculars; through them across the gap: the ball swings, the engineer sips tea
  K(41.6, 'R', [2.2, 393.75, -1.9], [2.85, 393.45, 1.0], 40),
  K(43.0, 'R', [2.3, 393.75, -1.9], [2.85, 393.55, 1.0], 38),
  K(43.55, 'R', [2.3, 393.75, -1.9], [2.85, 393.55, 1.0], 38),
  K(43.7, 'R', [6.0, 393.62, 2.6], [0, 387.4, 0], 11, {lf: 'T'}),
  K(45.5, 'R', [6.0, 393.62, 2.6], [0, 387.6, 0], 10, {lf: 'T'}),
  K(46.4, 'R', [6.0, 393.62, 2.6], [-8.4, 392.15, -2], 3.8, {lf: 'T'}),
  K(47.85, 'R', [6.0, 393.62, 2.6], [-8.4, 392.15, -2], 3.6, {lf: 'T'}),
  // L09 back across the gap: the rival tower groans, tips, falls; chase the desk down to the street
  K(48.9, 'W', [40, 300, -520], [-45, 290, 0], 48),
  K(52.1, 'W', [-120, 230, -800], [-200, 175, 0], 50),
  K(52.9, 'D', [13, 4, -17], [0, 0, 0], 52),
  K(54.5, 'D', [9, 2.6, -12.5], [0, .4, 0], 48),
  K(55.2, 'D', [4.5, 1.5, 6.5], [0, .7, 0], 44),
  K(55.95, 'D', [4.3, 1.5, 6.2], [0, .7, 0], 44),
  // L10 rise back up to the engineer's floor; the wind shoves the tower, the ball swings the other way
  K(56.6, 'W', [-90, 210, -150], [30, 380, 0], 46, {thru: true}),
  K(57.2, 'W', [-62, 398, -122], [36, 392, 0], 44),
  K(58.7, 'W', [-57, 396, -114], [36, 392, 0], 44),
  K(59.5, 'T', [-9.6, 389.5, -8.2], [0, 0, 0], 60, {thru: true, lf: 'L'}),
  K(60.7, 'T', [-1, 390, -10.5], [0, 0, 0], 62, {thru: true, lf: 'L'}),
  K(61.95, 'T', [8.2, 389.2, -8.2], [0, 0, 0], 60, {lf: 'L'}),
  // L11 whip into the bus; it turns, the engineer leans and stays up, passengers topple; whip back (L12)
  K(62.25, 'T', [7.5, 389.2, -7.5], [-2, 386.5, -3], 50),
  K(62.39, 'T', [7.5, 389.2, -7.5], [3, 381, -13], 50),
  K(62.42, 'B', [.15, 1.95, 3.3], [-.5, 1.3, -4], 56),
  K(62.95, 'B', [0, 1.95, 4.5], [0, 1.4, -4], 56),
  K(64.0, 'B', [0, 1.95, 4.5], [0, 1.4, -4], 56),
  K(65.0, 'B', [.2, 1.85, 3.3], [0, 1.25, -1], 52),
  K(66.95, 'B', [.2, 1.8, 2.5], [0, 1.35, -1], 48),
  K(67.09, 'B', [.2, 1.8, 2.5], [-2.5, 1.6, -3], 48),
  K(67.12, 'T', [-4.5, 393, -9.2], [3, 388, 4], 48),
  K(67.8, 'T', [-3.4, 392.2, -9.6], [0, 396.5, 9], 52),
  K(69.7, 'T', [-3.0, 392.4, -10], [0, 396.8, 9], 50),
  // L13 sunny again; sink to the visitor queue on the lower deck; the dusty billionaire is first in line
  K(71.1, 'T', [1.2, 388.6, -9.6], [8.2, 385.9, -1.5], 46),
  K(72.7, 'T', [3.4, 387.8, -5.6], [8.5, 386.1, .2], 46),
  K(74.3, 'T', [5.2, 387.15, -.9], [8.55, 386.4, -1.05], 40),
  K(77.45, 'T', [5.4, 387.1, -.75], [8.55, 386.4, -1.05], 36),
];
// camera flight path samples in world (sway ignored), so the far city keeps buildings out of the way
const PATH: number[][] = (() => { const off: Record<string, number[] | null> = {W: [0, 0, 0], T: [40, 0, 0], R: [-40, 0, 0], B: null, D: null, L: null}, out: number[][] = [];
  const pts = KEYS.map(k => off[k.f] ? k.p.map((v, i) => v + off[k.f]![i]) : null);
  for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1]; if (!a || !b) continue; for (let s = 0; s <= 20; s++) out.push(a.map((v, j) => v + (b[j] - v) * s / 20)); }
  out.push([0, 1.5, -172], [5, 1.5, -165], [-120, 230, -800]); return out; })();
// runs: stop key -> (thru keys) -> stop key, eased over the whole run
type Run = {a: number; b: number};
const RUNS: Run[] = (() => { const r: Run[] = []; let a = 0; for (let i = 1; i < KEYS.length; i++) if (!KEYS[i].thru) { r.push({a, b: i}); a = i; } return r; })();

// ---------------- world ----------------
type World = {
  scene: THREE.Scene; rig: Rig; sky: THREE.Mesh; skyU: Record<string, THREE.IUniform>;
  tower: THREE.Object3D; upper: THREE.Object3D | null; atr: THREE.Object3D; ball: THREE.Object3D; instCeil: THREE.Object3D | null;
  rival: THREE.Object3D; top: THREE.Object3D; chunks: {o: THREE.Object3D; p0: THREE.Vector3; i: number}[]; office: THREE.Object3D; glazing: THREE.Object3D | null;
  desk: THREE.Object3D; chair: THREE.Object3D; mug: THREE.Object3D; binoc: THREE.Object3D; chairP: THREE.Vector3; mugP: THREE.Vector3;
  ride: THREE.Group; crane: THREE.Object3D; hook: THREE.Object3D; hoist: THREE.Mesh; tag: THREE.Mesh;
  bus: THREE.Object3D; rubble: THREE.Group; dust: Dust; night: {value: number}; rain: THREE.InstancedMesh; wind: THREE.InstancedMesh;
  spots: THREE.SpotLight[]; atrLamp: THREE.PointLight; offLamp: THREE.PointLight; busLamp: THREE.PointLight; board: {tex: THREE.CanvasTexture; c: HTMLCanvasElement; last: string};
  cast: Record<string, Actor>; queue: Actor[]; riders: Actor[]; frames: THREE.Material[]; atrMats: THREE.Material[]; povClip: THREE.Plane[];
};
type Actor = {k: Card; o: Outfit; c: Costume; seed: number; cur?: Expr; from?: Expr; at: number};

const SKY_VS = 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const SKY_FS = `uniform float storm, rot, flash, far; uniform vec3 dH, dZ, sH, sZ, cD, cD2, cS, cS2; varying vec3 vP;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++){ s += a * n(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
  void main(){ vec3 d = normalize(vP); float c = cos(rot), s = sin(rot); vec3 r = vec3(c * d.x - s * d.z, d.y, s * d.x + c * d.z);
    float el = max(d.y, 0.); float pch = far * smoothstep(.45, .95, d.z) * (1. - smoothstep(.02, .3, d.y));
    float st = clamp(storm + pch, 0., 1.);
    vec3 col = mix(mix(dH, dZ, smoothstep(0., .55, el)), mix(sH, sZ, smoothstep(0., .55, el)), st);
    vec2 uv = r.xz / (max(r.y, 0.) + .22) * 1.4; float cl = fbm(uv);
    float cov = mix(.58, .36, st); float m = smoothstep(cov, cov + .045, cl) * smoothstep(-.03, .1, d.y);
    vec3 cd = mix(cD, cD2, smoothstep(cov + .04, cov + .22, cl)), cs = mix(cS, cS2, smoothstep(cov + .04, cov + .3, cl));
    col = mix(col, mix(cd, cs, st), m);
    col += flash * vec3(.85, .9, 1.) * (.35 + .9 * m);
    gl_FragColor = vec4(col, 1.); }`;

const buildWorld = (lib: Record<string, THREE.Object3D>, renderer: THREE.WebGLRenderer, env: THREE.DataTexture): World => {
  const scene = new THREE.Scene();
  const rig = lightRig(renderer, scene, env, {pal: 'day'});
  scene.children.filter(o => (o as THREE.Mesh).material instanceof THREE.ShaderMaterial).forEach(o => scene.remove(o));   // our own sky below
  const skyU: Record<string, THREE.IUniform> = {storm: {value: 0}, rot: {value: 0}, flash: {value: 0}, far: {value: 0}};
  for (const [k, c] of Object.entries({dH: '#d6e8f6', dZ: '#3d8ad8', sH: '#6d7887', sZ: '#3a4452', cD: '#ffffff', cD2: '#c9d6e6', cS: '#8a94a3', cS2: '#4a5361'})) skyU[k] = {value: untone(c)};
  const sky = new THREE.Mesh(new THREE.SphereGeometry(5000, 48, 24), new THREE.ShaderMaterial({uniforms: skyU, vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, fog: false}));
  sky.renderOrder = -1; sky.frustumCulled = false; sky.layers.set(NOINK); scene.add(sky);

  const city = lib['city-plaza']; scene.add(city);
  const HIDE = /^(paving|mountain|block_a|block_b|block_c|roof|road|lane_paint)$/;   // Codex base layer: the tan slab, cone hills, sparse blocks (street-level-v3 stays)
  const baseNode = city.getObjectByName('city-plaza') ?? city;
  baseNode.children.forEach(o => { const m = o as THREE.Mesh; if (m.isMesh && HIDE.test((m.material as THREE.Material).name)) m.visible = false; });
  if ((baseNode as THREE.Mesh).isMesh && HIDE.test(((baseNode as THREE.Mesh).material as THREE.Material).name)) baseNode.visible = false;
  city.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && /^(window_facade|shop_glass|shop_trim|awning_canvas)$/.test((m.material as THREE.Material).name)) m.visible = false; });
  const far = buildCity((x, z, r, h) => PATH.some(q => q[1] < h + 30 && Math.hypot(q[0] - x, q[2] - z) < r + 55)); scene.add(far.group);
  const tower = lib['tower-101']; tower.position.copy(T101); scene.add(tower);
  const atr = lib['damper-atrium']; atr.position.set(0, ATR_Y, 0); tower.add(atr);
  const rival = lib['rival-tower']; rival.position.copy(RIV); scene.add(rival);
  const top = rival.getObjectByName('top')!;
  const office = lib['rival-office']; office.position.copy(OFF_R).sub(top.position); top.add(office);
  const crane = lib['tower-crane']; crane.position.set(-11, 410, 0); tower.add(crane);
  const hook = crane.getObjectByName('hook')!; const hl = crane.getObjectByName('hoist-line'); if (hl) hl.visible = false;
  const hoist = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 1, 6), new THREE.MeshStandardMaterial({color: '#2a2a2e', metalness: .6, roughness: .4})); crane.add(hoist);
  const sp = lib['small-props']; scene.add(sp);
  for (const n of ['tea-cup', 'hard-hat']) { const o = sp.getObjectByName(n); if (o) o.visible = false; }
  const door = sp.getObjectByName('bus-door'); if (door) door.visible = false;
  // visitor queue moved up to the lower deck (Codex note: atrium-local [8.55, 5.4, 0])
  const q = city.getObjectByName('ticket-queue');
  if (q) { city.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(q), c = b.getCenter(V(0, 0, 0)); atr.attach(q);
    q.position.x += 8.55 - (c.x - T101.x); q.position.y += 5.0 - (b.min.y - ATR_Y); q.position.z += 0 - c.z; q.visible = true; }
  // desk that rides down (clone of the office desk)
  const desk = office.getObjectByName('desk')!, ride = new THREE.Group(); const dc = desk.clone(true); dc.position.set(0, 0, 0); ride.add(dc); ride.visible = false; scene.add(ride);
  // in-world tag on the hook block: 660 TONS
  const tagC = document.createElement('canvas'); tagC.width = 512; tagC.height = 256; const g = tagC.getContext('2d')!;
  g.fillStyle = '#f2c31c'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#1a1a1a'; for (let i = 0; i < 16; i++) { g.fillRect(i * 36 - 10, 0, 16, 24); g.fillRect(i * 36 - 10, 232, 16, 24); }
  g.font = 'bold 132px LilitaOneLocal, Arial Black, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('660 T', 256, 134);
  const tagT = new THREE.CanvasTexture(tagC); tagT.colorSpace = THREE.SRGBColorSpace;
  const tag = new THREE.Mesh(new THREE.PlaneGeometry(4, 2), new THREE.MeshStandardMaterial({map: tagT, roughness: .6, side: THREE.DoubleSide})); scene.add(tag);
  // SWAY board on the +Z steel wall of the atrium
  const bc = document.createElement('canvas'); bc.width = 1024; bc.height = 576; const bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Mesh(new THREE.PlaneGeometry(8, 4.5), new THREE.MeshStandardMaterial({map: bt, emissive: '#ffffff', emissiveMap: bt, emissiveIntensity: .9, roughness: .4}));
  board.position.set(0, 18.5, 9.9); board.rotation.y = Math.PI; atr.add(board);
  // rubble (after the fall) + dust puffs + rain + wind streaks
  const rubble = new THREE.Group(); rubble.visible = false; scene.add(rubble);
  const rm = [] as THREE.Material[]; rival.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && rm.length < 6 && !rm.includes(m.material as THREE.Material)) rm.push(m.material as THREE.Material); });
  for (let i = 0; i < 260; i++) { const s = 3 + 9 * rnd(i, 1), b = new THREE.Mesh(new THREE.BoxGeometry(s, s * (.4 + .6 * rnd(i, 2)), s * (.6 + rnd(i, 3))), rm[i % rm.length]);
    const along = rnd(i, 4) ** .7; b.position.set(-30 - along * 380 + 16 * (rnd(i, 5) - .5), s * .2 * (1 - along) + 1.5 * rnd(i, 6), 34 * (rnd(i, 7) - .5) * (1 - .5 * along));
    b.rotation.set(rnd(i, 8) * 3, rnd(i, 9) * 3, rnd(i, 10) * 3); rubble.add(b); }
  shadowAll(rubble);
  const dust = makeDust(900); scene.add(dust.mesh);
  const rain = new THREE.InstancedMesh(new THREE.BoxGeometry(.018, 1.1, .018), new THREE.MeshBasicMaterial({color: '#cfe0f5', transparent: true, opacity: .32, depthWrite: false}), 1600); rain.layers.set(NOINK); rain.frustumCulled = false; scene.add(rain);
  const wind = new THREE.InstancedMesh(new THREE.BoxGeometry(5, .05, .05), new THREE.MeshBasicMaterial({color: '#eef4ff', transparent: true, opacity: .45, depthWrite: false}), 260); wind.layers.set(NOINK); wind.frustumCulled = false; scene.add(wind);
  // lights: spots on the ball from the atrium fixtures, a warm lamp up top, the office chandelier, the bus ceiling
  atr.updateMatrixWorld(true);
  atr.getObjectByName('damper-ball')!.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh) return; for (const mt of ([] as THREE.Material[]).concat(m.material)) { const x = mt as THREE.MeshStandardMaterial;
    if (/ball/.test(x.name)) { x.roughnessMap = null; x.roughness = .55; x.envMapIntensity = 1.0; x.emissive?.set('#000000'); } } });
  const spots: THREE.SpotLight[] = [];
  for (const i of [] as number[]) { const n = atr.getObjectByName(`spot-0${i}`); if (!n) continue; const s = new THREE.SpotLight('#ffe2b0', 60, 40, .6, 1, 1.4);
    s.position.copy(n.position); s.target.position.set(0, 6.55, 0); atr.add(s, s.target); spots.push(s); }
  const atrLamp = new THREE.PointLight('#ffe6c4', 150, 40, 1.4); atrLamp.position.set(-9, 26, -9); atr.add(atrLamp);   // room light from a corner, not at the ball (owner: ball must not glow)
  const atrLamp2 = new THREE.PointLight('#ffe6c4', 120, 40, 1.4); atrLamp2.position.set(9, 26, 9); atr.add(atrLamp2);
  const ch = office.getObjectByName('chandelier'); const offLamp = new THREE.PointLight('#ffc98a', 55, 14, 1.5); offLamp.position.copy(ch ? ch.position : V(1.25, 4, 0)).add(V(0, -1.4, 0)); offLamp.castShadow = true; offLamp.shadow.mapSize.set(1024, 1024); offLamp.shadow.bias = -.002; office.add(offLamp);
  const busLamp = new THREE.PointLight('#fff1d6', 9, 12, 1.5); busLamp.position.set(0, 2.7, 0); sp.getObjectByName('city-bus')!.add(busLamp);

  // ---- cast (one card per place) ----
  const mk = (parent: THREE.Object3D, p: number[], o: Outfit, c: Costume, seed: number, res = 1): Actor => { const k = new Card(1.75, res); k.light(); k.mesh.position.set(p[0], p[1], p[2]); parent.add(k.mesh); return {k, o, c, seed, at: -9}; };
  const busRoot = sp.getObjectByName('city-bus')!;
  const cast: Record<string, Actor> = {
    engRoof: mk(tower, [-5, 410, -14], ENGINEER, dress(ENG, hardHat()), 3),
    eng: mk(atr, [-2.4, 5.0, -8.6], ENGINEER, ENG, 3),
    engBus: mk(busRoot, [0, .42, -.6], ENGINEER, ENG, 3),
    engDesk: mk(atr, [8.55, 5.0, -3.3], ENGINEER, ENG, 3),
    bil: mk(office, [4.9, .18, -1.4], BILLIONAIRE, BIL, 7),
    bilRide: mk(ride, [0, .7, .2], BILLIONAIRE, BIL, 7),
    bilQ: mk(atr, [8.55, 5.0, -1.05], BILLIONAIRE_DUSTY, BIL_DUSTY, 7),
  };
  const queue = [0, 1, 2, 3, 4].map(i => mk(atr, [8.55 + .12 * Math.sin(i * 2.1), 5.0, .05 + i * .95], tourist(i), TOURIST_COSTUME(i), 11 + i, .8));
  const riders = [[.38, .42, 1.0], [-.32, .42, -1.8], [.15, .42, -2.6]].map((p, i) => mk(busRoot, p, tourist(i + 2), TOURIST_COSTUME(i + 2), 21 + i, .8));

  const chunks: World['chunks'] = []; for (let i = 1; i <= 17; i++) { const o = top.getObjectByName(`chunk-${String(i).padStart(2, '0')}`); if (o) chunks.push({o, p0: o.position.clone(), i}); }
  const chair = office.getObjectByName('chair')!, mug = office.getObjectByName('mug')!;
  scene.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && !m.layers.isEnabled(NOINK) && !(m.material instanceof THREE.ShaderMaterial)) { if (!o.userData.card) { const nm = ([] as THREE.Material[]).concat(m.material).map(x => x.name).join(' '); m.castShadow = !/glass|window/.test(nm); m.receiveShadow = true; } } });
  return {scene, rig, sky, skyU, tower, upper: tower.getObjectByName('upper-tower') ?? null, atr, ball: atr.getObjectByName('damper-ball')!, instCeil: atr.getObjectByName('installation-ceiling') ?? null,
    rival, top, chunks, office, glazing: rival.getObjectByName('office-glazing') ?? null, desk, chair, mug, binoc: office.getObjectByName('binoculars')!, chairP: chair.position.clone(), mugP: mug.position.clone(),
    ride, crane, hook, hoist, tag, bus: sp, rubble, dust, night: far.night, rain, wind, spots, atrLamp, offLamp, busLamp, board: {tex: bt, c: bc, last: ''}, cast, queue, riders,
    frames: (() => { const f = new Set<THREE.Material>(); scene.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) for (const x of ([] as THREE.Material[]).concat(m.material)) if (/^(frame_green|frame_rival|gold_fin|glass|glass_top|glass_rival|window_rival)$/.test(x.name)) f.add(x); }); return [...f]; })(),
    atrMats: (() => { const f = new Set<THREE.Material>(); atr.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) for (const x of ([] as THREE.Material[]).concat(m.material)) if (!/ball/.test(x.name)) f.add(x); }); return [...f]; })(),
    povClip: [new THREE.Plane(new THREE.Vector3(1, 0, 0), -(T101.x - 7))]};
};

// ---------------- per-frame state ----------------
const busAt = (t: number) => { let x = BUS0.x, z = BUS0.z, yaw = 0; const yawAt = (s: number) => .75 * ss(64.05, 65.3, s);
  const t0 = 62.3, n = Math.max(0, Math.round((Math.min(t, 67.2) - t0) * 60));
  for (let i = 0; i < n; i++) { const s = t0 + i / 60; yaw = yawAt(s); x += -Math.sin(yaw) * 9 / 60; z += -Math.cos(yaw) * 9 / 60; }
  yaw = yawAt(t); const rate = (yawAt(t + .05) - yawAt(t - .05)) / .1; return {x, z, yaw, roll: .09 * rate}; };
const rideAt = (t: number, start: THREE.Vector3) => { const u = clamp01((t - RIDE0) / (RIDE1 - RIDE0)), e = u ** 1.6;
  const p = V(lerp(start.x, ROAD_LAND.x, Math.sin(e * Math.PI / 2)), lerp(start.y, ROAD_LAND.y + .05, e), lerp(start.z, ROAD_LAND.z, 1 - (1 - u) ** 2));
  return {p, pitch: u < 1 ? .5 + .15 * Math.sin(t * 9) : 0, roll: u < 1 ? .12 * Math.sin(t * 5.3) : .05}; };

const setWorld = (w: World, t: number) => {
  const storm = STORM(t), flash = flashAt(t) * (storm > .3 ? 1 : 0);
  w.skyU.storm.value = storm; w.skyU.rot.value = SPIN(t); w.skyU.flash.value = flash; w.skyU.far.value = .9 * ss(6, 9, t) * (1 - ss(27.5, 28.5, t));
  const r = w.rig; r.sun.intensity = lerp(4.6, .35, storm) + 3 * flash; r.hemi.intensity = lerp(.35, .18, storm) + 1.2 * flash; r.fill.intensity = lerp(.35, .25, storm);
  r.sun.color.set(storm > .5 ? '#c8d6ff' : '#ffe7c4'); w.scene.environmentIntensity = lerp(.45, .1, storm) + .5 * flash;
  const fog = w.scene.fog as THREE.Fog; fog.color.copy(untone('#c9dbea')).lerp(untone('#56606d'), storm); fog.near = lerp(700, 140, storm); fog.far = lerp(5200, 1500, storm);
  // installation (L01-L02): upper tower open, crane on, ball lifted on the hook
  const inst = t < 8.2, lift = inst ? (t < 4.4 ? lerp(58, 22, smooth(t / 4.4)) : lerp(22, 0, smooth((t - 4.4) / 3.6))) : 0;
  // binocular POV (43.7-47.85): window frames between the two towers would cross the lens view, so they drop out while it is up
  const pov = t > 43.69 && t < 47.9; for (const m of w.frames) m.visible = !pov;
  for (const m of w.atrMats) m.clippingPlanes = pov ? w.povClip : null;   // and the near half of the atrium (posts, rails) is cut away
  for (const n of ['spot-04', 'spot-05', 'spot-06']) { const o = w.atr.getObjectByName(n); if (o) o.visible = !pov; }   // the near-side spot rigs stand in the sightline
  if (w.upper) w.upper.visible = !inst; if (w.instCeil) w.instCeil.visible = !inst; w.crane.visible = inst;
  w.tower.rotation.z = lean101(t);
  w.ball.position.y = BALL_PIVOT + lift; w.ball.rotation.set(0, 0, inst ? 0 : swing(t)); w.ball.rotation.x = inst ? 0 : .3 * swing(t - 1.3) * STORM(t);
  w.hook.position.y = lift - 60.2 + 2.7 - 2.7; const hy = w.hook.position.y, tipY = 40.6;
  w.hoist.position.set(21 - 10, (tipY + 41 + hy) / 2 - .4, 0); w.hoist.scale.set(1, Math.max(.1, tipY - (41 + hy) + .4), 1);
  w.tag.visible = inst && t < 7; if (w.tag.visible) { w.hook.updateWorldMatrix(true, false); w.tag.position.setFromMatrixPosition(w.hook.matrixWorld).add(V(0, .4, -.9)); w.tag.rotation.set(0, Math.PI + .25 * Math.sin(t * 1.3), 0); }
  // rival: sway, then collapse; office props
  const lr = leanRival(t); w.rival.rotation.z = lr; w.rival.visible = t < 53.4; w.rubble.visible = t >= 52.9;
  for (const c of w.chunks) { const k = Math.max(0, t - (FALL0 + .15 + .03 * c.i)); c.o.position.copy(c.p0).add(V((rnd(c.i, 1) - .3) * 5 * k * k, -3 * k * k * rnd(c.i, 2), (rnd(c.i, 3) - .5) * 9 * k * k));
    c.o.rotation.set((rnd(c.i, 4) - .5) * 1.6 * k, 0, (rnd(c.i, 5) - .5) * 1.8 * k); }
  if (w.glazing) w.glazing.visible = false;
  const roll = ss(35.4, 36.6, t), slide = ss(36.9, 37.7, t);
  w.chair.position.copy(w.chairP).add(V(3.0 * roll, 0, .6 * roll)); w.chair.rotation.y = 2.2 * roll;
  w.mug.position.copy(w.mugP).add(V(-.85 * slide, 0, .05 * slide)); w.mug.rotation.y = -.6 * slide;
  w.binoc.visible = t < 40.9; w.desk.visible = t < RIDE0;
  // desk ride
  w.ride.visible = t >= RIDE0 && t < 57.5;
  if (w.ride.visible) { const start = deskStart(w), d = rideAt(t, start); w.ride.position.copy(d.p); w.ride.rotation.set(-d.pitch * .2, -.6, d.roll + (t < RIDE1 ? .35 : 0)); }
  // bus
  const b = busAt(t); w.bus.position.set(b.x, 0, b.z); w.bus.rotation.set(0, b.yaw, 0); const bodyRoll = b.roll; const cb = w.bus.getObjectByName('city-bus')!; cb.rotation.z = bodyRoll;
  w.bus.visible = t > 61 && t < 68;
  // dust: the collapse rolls along where the tower lands; a poof where the desk lands
  const puffs: Puff[] = [], fogF = w.scene.fog as THREE.Fog;
  burst(puffs, t, FALL0 + .2, 100, 90, V(-60, 0, 0), {size: 34, spread: 30, rise: 55, life: 10, along: V(-1, 0, 0), alongLen: 120, stagger: .7});
  burst(puffs, t, FALL0 + .9, 300, 160, V(-150, 0, 0), {size: 46, spread: 46, rise: 80, life: 11, along: V(-1, 0, 0), alongLen: 260, stagger: .9});
  burst(puffs, t, TIP0 + .1, 600, 26, V(-40, 0, 0), {size: 18, spread: 26, rise: 10, life: 4});
  burst(puffs, t, RIDE1, 800, 46, ROAD_LAND.clone().add(V(0, -.3, 0)), {size: 1.7, spread: 3.2, rise: 1.6, life: 2.6, stagger: .15});
  burst(puffs, t, RIDE1, 900, 14, ROAD_LAND.clone(), {size: 1.2, spread: 1.6, rise: 2.4, life: 1.8});
  w.dust.set(puffs, CAMPOS, fogF, 1 - .55 * storm);
  // lights inside
  for (const s of w.spots) s.intensity = 60 * (1 + .15 * storm);
  w.night.value = storm;
  w.offLamp.intensity = 55 * (1 - ss(51.2, 51.5, t));
};
let DESK0: THREE.Vector3 | null = null;
const CAMPOS = V(0, 0, 0);
const deskStart = (w: World) => { if (DESK0) return DESK0; const keep = w.rival.rotation.z; w.rival.rotation.z = leanRival(RIDE0); w.rival.updateMatrixWorld(true);
  DESK0 = w.desk.getWorldPosition(V(0, 0, 0)); w.rival.rotation.z = keep; w.rival.updateMatrixWorld(true); return DESK0; };

const frameM = (w: World, f: F, t: number) => { switch (f) {
  case 'W': return new THREE.Matrix4();
  case 'T': return w.tower.matrixWorld.clone();
  case 'R': return w.rival.matrixWorld.clone();
  case 'B': return w.bus.getObjectByName('city-bus')!.matrixWorld.clone();
  case 'L': { const p = w.ball.localToWorld(V(0, 6.55 - BALL_PIVOT, 0)); return new THREE.Matrix4().makeTranslation(p.x, p.y, p.z); }
  case 'D': { const d = rideAt(t, deskStart(w)); return new THREE.Matrix4().makeTranslation(d.p.x, d.p.y, d.p.z); } } };
const keyWorld = (w: World, k: Key, t: number) => { const m = frameM(w, k.f, t), ml = k.lf ? frameM(w, k.lf, t) : m;
  return {p: V(k.p[0], k.p[1], k.p[2]).applyMatrix4(m), l: V(k.l[0], k.l[1], k.l[2]).applyMatrix4(ml), fov: k.fov}; };
/** Hermite through b..c with tangents scaled by segment length (no overshoot when neighbours are far away) */
const cr = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, s: number) => { const s2 = s * s, s3 = s2 * s, L = c.distanceTo(b);
  const m1 = c.clone().sub(a).multiplyScalar(L / Math.max(1e-6, L + b.distanceTo(a))), m2 = d.clone().sub(b).multiplyScalar(L / Math.max(1e-6, L + d.distanceTo(c)));
  return V(0, 0, 0).addScaledVector(b, 2 * s3 - 3 * s2 + 1).addScaledVector(m1, s3 - 2 * s2 + s).addScaledVector(c, -2 * s3 + 3 * s2).addScaledVector(m2, s3 - s2); };
const camAt = (w: World, t: number) => {
  const run = RUNS.find(r => t < KEYS[r.b].t) ?? RUNS[RUNS.length - 1];
  const ta = KEYS[run.a].t, tb = KEYS[run.b].t, tau = ta + smooth((t - ta) / (tb - ta)) * (tb - ta);
  let i = run.a; while (i < run.b - 1 && tau >= KEYS[i + 1].t) i++;
  const s = clamp01((tau - KEYS[i].t) / (KEYS[i + 1].t - KEYS[i].t));
  const g = (j: number) => keyWorld(w, KEYS[Math.max(run.a, Math.min(run.b, j))], t);
  const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
  return {p: cr(a.p, b.p, c.p, d.p, s), l: cr(a.l, b.l, c.l, d.l, s), fov: lerp(b.fov, c.fov, s)}; };
const SHAKES: [number, number, number][] = [[30.5, .9, .012], [49.66, 1.2, .006], [51.1, 1.6, .012], [RIDE1, .7, .02], [57.35, .5, .006], [64.2, .8, .01]];
const shakeAt = (t: number) => SHAKES.reduce((m, [t0, d, a]) => m + (t >= t0 && t < t0 + d ? a * (1 - (t - t0) / d) : 0), 0);

// ---------------- particles near the camera ----------------
const setRain = (w: World, t: number, cam: THREE.Vector3) => {
  const storm = STORM(t), M = new THREE.Matrix4(), Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -.35)), S = V(1, 1, 1), P = V(0, 0, 0);
  const clear = 1 - BINO(t); w.rain.visible = storm * clear > .05; (w.rain.material as THREE.MeshBasicMaterial).opacity = .32 * storm * clear;
  const inv = new THREE.Matrix4().copy(w.atr.matrixWorld).invert(), loc = V(0, 0, 0);
  for (let i = 0; i < w.rain.count; i++) { const R = 26, H = 22, y = ((rnd(i, 2) * H - t * 34) % H + H) % H - H / 2;
    P.set(cam.x + (rnd(i, 1) - .5) * 2 * R + y * .35, cam.y + y, cam.z + (rnd(i, 3) - .5) * 2 * R);
    loc.copy(P).applyMatrix4(inv); const inside = Math.abs(loc.x) < 11.2 && Math.abs(loc.z) < 11.2 && loc.y > -1 && loc.y < 31;
    S.setScalar(inside ? 1e-4 : 1); M.compose(P, Q, S); w.rain.setMatrixAt(i, M); }
  w.rain.instanceMatrix.needsUpdate = true;
  const gust = (bump(t, 56.3, 57.3, 61.6, 62.3) + .4 * storm) * clear; w.wind.visible = gust > .02; (w.wind.material as THREE.MeshBasicMaterial).opacity = .5 * Math.min(1, gust);
  for (let i = 0; i < w.wind.count; i++) { const L = 80, x = ((rnd(i, 4) * L + t * 60) % L) - L / 2;
    P.set(cam.x + x, cam.y + (rnd(i, 5) - .5) * 26, cam.z + (rnd(i, 6) - .5) * 50); loc.copy(P).applyMatrix4(inv);
    const inside = Math.abs(loc.x) < 11.5 && Math.abs(loc.z) < 11.5 && loc.y > -1 && loc.y < 31;
    S.set(inside ? 1e-4 : 1 + rnd(i, 7), 1, 1); M.compose(P, new THREE.Quaternion(), S); w.wind.setMatrixAt(i, M); }
  w.wind.instanceMatrix.needsUpdate = true; };

// ---------------- the cast per frame ----------------
const blinkAt = (t: number) => (t % 3.1) < .12;
const act = (a: Actor, t: number, expr: Expr, opts: Partial<FrontOpts> = {}, extra?: Costume, outfit?: Outfit) => {
  if (a.cur !== expr) { a.from = a.cur ?? expr; a.cur = expr; a.at = t; }
  const look = (opts.look ?? 0) + .15 * Math.sin(t * 1.3 + a.seed) * Math.sin(t * .7);
  a.k.draw((p: Pen) => bodyFront(p, outfit ?? a.o, {mode: 'stand', seed: a.seed, expr, blink: blinkAt(t + a.seed), exprFrom: a.from, exprT: clamp01((t - a.at) / .2), time: t, costume: extra ? dress(a.c, extra) : a.c, ...opts, look})); };
const talkAt = (t: number, line: string, w0: number, w1: number) => { const ws = W.filter(w => w.line === line).slice(w0, w1 + 1);
  return ws.some(w => t >= w.start - .03 && t <= w.end) ? .35 + .65 * Math.abs(Math.sin(t * 17)) : 0; };
const handsTo = (hx: number, hy: number): FrontOpts['armPose'] => (side, S, g) => { const H: [number, number] = [g.tcx + hx * g.u + side * 12 * g.u, g.torsoBot + hy * g.u];
  return [S, [(S[0] + H[0]) / 2 + side * 14 * g.u, (S[1] + H[1]) / 2 + 8 * g.u], H]; };
const point = (up: number): FrontOpts['armPose'] => (side, S, g) => side === 1 ? [S, [S[0] + 40 * g.u, S[1] - up * .2 * g.HH], [S[0] + 82 * g.u, S[1] - up * .45 * g.HH]] : null;
const hipsOn: FrontOpts['armPose'] = (side, S, g) => [S, [S[0] + side * 34 * g.u, S[1] + .3 * g.HH], [g.tcx + side * 30 * g.u, g.torsoBot - 6 * g.u]];
const show = (a: Actor, on: boolean) => { a.k.mesh.visible = on; const sh = a.k.mesh.userData.shadow as THREE.Object3D | undefined; if (sh) sh.visible = on; return on; };

const setCast = (w: World, t: number, cam: THREE.Vector3) => {
  const near = (a: Actor, d = 160) => { const p = a.k.mesh.getWorldPosition(V(0, 0, 0)); return p.distanceTo(cam) < d; };
  const C = w.cast;
  // engineer on the roof, waving the ball in
  if (show(C.engRoof, t < 6 && near(C.engRoof))) act(C.engRoof, t, t < 2.6 ? 'determined' : 'proud', {wave: Math.sin(t * 9), look: -.4});
  // engineer in the atrium (L03 proud; L08 tea; L10-L12 calm)
  const e = C.eng, inL03 = t > 10 && t < 17.5, inL08 = t > 43 && t < 48.5, inL10 = t > 58.5 && t < 62.6, inL12 = t > 67 && t < 70.4;
  if (show(e, (inL03 || inL08 || inL10 || inL12) && near(e))) {
    if (inL03) { e.k.mesh.position.set(-2.6, 5.0, -8.7); act(e, t, 'proud', {armPose: hipsOn, look: .3}); }
    else { e.k.mesh.position.set(-8.4, 11.0, -2.0);
      if (inL08) act(e, t, t > 46.5 && t < 47.6 ? 'sip' : 'content', {armPose: handsTo(16, -62 + (t > 46.5 && t < 47.6 ? -26 : 0)), armFront: true, look: .2}, teacup(1));
      else act(e, t, inL12 ? 'smug' : 'content', {armPose: handsTo(16, -62), armFront: true, look: .3}, teacup(1)); } }
  // engineer on the bus: leans into the turn and stays up
  const eb = C.engBus; if (show(eb, t > 62.3 && t < 67.2)) { const turn = bump(t, 64.1, 64.6, 65.4, 66.1);
    eb.k.mesh.userData.roll = .2 * turn; act(eb, t, t > 65.6 ? 'smug' : turn > .2 ? 'determined' : 'content', {armPose: t > 65.6 ? hipsOn : undefined, look: -.1}); }
  w.riders.forEach((r, i) => { if (!show(r, t > 62.3 && t < 67.2)) return; const k = ss(64.3 + .12 * i, 64.9 + .12 * i, t);
    const x0 = [.38, -.32, .15][i], sit = false; r.k.mesh.userData.roll = sit ? 0 : -.42 * k * (1 - .4 * ss(65.6, 66.4, t)); r.k.mesh.position.x = x0 + .12 * k;
    act(r, t, k > .1 ? (k > .9 ? 'dazed' : 'shock') : 'neutral', {mode: sit ? 'sit' : 'stand', look: .2 * (i - 1), armPose: k > .1 && !sit ? (side, S, g) => [S, [S[0] + side * 30 * g.u, S[1] - .25 * g.HH], [S[0] + side * 44 * g.u, S[1] - .55 * g.HH]] : undefined}); });
  // billionaire in his office
  const b = C.bil; if (show(b, t > 16 && t < RIDE0 && near(b, 60))) {
    const green = ss(38.1, 39.2, t) * (1 - ss(40.4, 41.2, t)), o = seasick(BILLIONAIRE, green);
    if (t < 27.2) { b.k.mesh.position.set(4.9, .18, -1.4);
      const laughing = t > 18.2 && t < 19.0 || t > 22.2 && t < 23.2, talk = talkAt(t, 'L04', 6, 19);
      act(b, t, t < 18.2 ? 'smug' : laughing ? 'laugh' : t < 22.8 ? 'mock' : 'smug', {armPose: t < 23 ? point(.6) : hipsOn, talk, look: .25}); }
    else if (t < 33) { b.k.mesh.position.set(4.9, .18, -1.4); act(b, t, t < 28.3 ? 'smug' : t < 30.6 ? 'worried' : 'panic', {look: .3}, undefined, o); }
    else { b.k.mesh.position.set(2.15, .18 - .22 * ss(38.0, 38.5, t) * (1 - ss(40.3, 40.8, t)), 1.0);
      const binoc = t > 40.9, hug = t > 38.0 && t < 40.6;
      const ex: Expr = binoc ? (t > 47.95 ? 'panic' : t > 43.4 ? 'suspicious' : 'smug') : hug ? 'pained' : t > 36.4 ? 'panic' : t > 35.2 ? 'shock' : 'nervous';
      act(b, t, ex, {armPose: binoc ? handsTo(0, -150) : hug ? handsTo(0, -24) : undefined, armFront: binoc || hug, look: binoc ? 0 : .2 * Math.sin(t * 3)}, binoc && t < 48.0 ? binocs() : undefined, o); } }
  // billionaire riding the desk, then dusty in the rubble
  const br = C.bilRide; if (show(br, t >= RIDE0 && t < 57.5)) { const landed = t > RIDE1;
    act(br, t, landed ? 'dazed' : 'panic', {mode: 'sit', armPose: landed ? undefined : handsTo(0, -30), look: 0}, landed ? undefined : undefined, landed ? BILLIONAIRE_DUSTY : BILLIONAIRE); }
  // L13 queue: dusty billionaire first in line, tourists behind, engineer at the ticket desk
  const inQ = t > 69.6;
  if (show(C.bilQ, inQ)) act(C.bilQ, t, t > 73.4 ? 'sheepish' : 'neutral', {armPose: handsTo(10, -40), look: .3}, ticket(1));
  if (show(C.engDesk, inQ)) act(C.engDesk, t, t > 74.6 ? 'wink' : 'smile', {look: -.3});
  w.queue.forEach((q, i) => { if (show(q, inQ && near(q, 30))) act(q, t, i % 2 ? 'delighted' : 'smile', {look: -.5 + .2 * i}); });
};

// ---------------- board (L12): SWAY -40% ----------------
const drawBoard = (w: World, t: number) => { const k = ss(68.9, 69.6, t), key = k.toFixed(2); if (key === w.board.last) return; w.board.last = key;
  const g = w.board.c.getContext('2d')!; g.fillStyle = '#10161f'; g.fillRect(0, 0, 1024, 576); g.strokeStyle = '#3a4a5e'; g.lineWidth = 12; g.strokeRect(6, 6, 1012, 564);
  g.fillStyle = '#ffffff'; g.font = 'bold 120px LilitaOneLocal, Arial Black, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('SWAY', 70, 140);
  const full = 860, now = full * (1 - .4 * k); g.fillStyle = '#41505f'; g.fillRect(70, 260, full, 90); g.fillStyle = k > .5 ? '#5fd17a' : '#ff6a4a'; g.fillRect(70, 260, now, 90);
  if (k > .05) { g.globalAlpha = k; g.fillStyle = '#5fd17a'; g.textAlign = 'right'; g.font = 'bold 150px LilitaOneLocal, Arial Black, sans-serif'; g.fillText('-40%', 950, 465); g.globalAlpha = 1; }
  w.board.tex.needsUpdate = true; };

// ---------------- overlays ----------------
const captionAt = (t: number) => { const idx = W.findIndex(w => t >= w.start - .05 && t < w.end + .2); if (idx < 0) return '';
  const first = W.findIndex(w => w.line === W[idx].line), g = first + Math.floor((idx - first) / 2) * 2;
  return W.slice(g, g + 2).filter(w => w.line === W[idx].line).map(w => w.word.replace(/^"|[.,!?:"]+$/g, '').replace(/"/g, '')).join(' ').toUpperCase(); };
const BINO = (t: number) => bump(t, 43.55, 43.85, 47.75, 47.95);
const WHIPS = [62.4, 67.1];
const whipBlur = (t: number) => WHIPS.reduce((m, c) => Math.max(m, Math.max(0, 1 - Math.abs(t - c) / .17)), 0);

let LIB: Record<string, THREE.Object3D> = {};
export type DebugCam = {t: number; p: number[]; l: number[]; fov: number; f?: F; lf?: F};
export const SkyShort: React.FC<{cam?: DebugCam}> = ({cam}: {cam?: DebugCam}) => {
  const canvas = useRef<HTMLCanvasElement>(null), frame0 = useCurrentFrame(), frame = cam ? Math.round(cam.t * FPS) : frame0, {width, height} = useVideoConfig();
  const [st, setSt] = useState<{env: THREE.DataTexture} | null>(null), [handle] = useState(() => delayRender('assets', {timeoutInMilliseconds: 240000}));
  useLayoutEffect(() => { const ld = new GLTFLoader();
    Promise.all([Promise.all(IDS.map(id => ld.loadAsync(staticFile(`sb/${id}.glb`)).then(g => [id, g.scene] as const))), new RGBELoader().loadAsync(staticFile('lib/meadow_2.hdr')), document.fonts.load('120px LilitaOneLocal').catch(() => null)])
      .then(([a, env]) => { LIB = Object.fromEntries(a); setSt({env}); continueRender(handle); }).catch(e => { console.error(e); continueRender(handle); }); }, [handle]);
  const S = useRef<{renderer?: THREE.WebGLRenderer; w?: World; camera?: THREE.PerspectiveCamera; composer?: EffectComposer; lens?: LensBlur}>({});
  useLayoutEffect(() => () => { S.current.composer?.dispose(); S.current.renderer?.dispose(); }, []);
  useLayoutEffect(() => {
    if (!st) return; const R = S.current, t = frame / FPS;
    if (!R.renderer) { R.renderer = new THREE.WebGLRenderer({canvas: canvas.current!, antialias: false, preserveDrawingBuffer: true}); R.renderer.setSize(width, height, false); R.renderer.localClippingEnabled = true;
      R.w = buildWorld(LIB, R.renderer, st.env); R.camera = new THREE.PerspectiveCamera(40, width / height, .05, 12000); R.camera.layers.enable(NOINK);
      const {composer, lens} = makePost(R.renderer, R.w.scene, R.camera, width, height); R.composer = composer; R.lens = lens; }
    const w = R.w!, camera = R.camera!;
    setWorld(w, t); w.scene.updateMatrixWorld(true);
    const c = cam ? keyWorld(w, K(t, cam.f ?? 'W', cam.p, cam.l, cam.fov, {lf: cam.lf}), t) : camAt(w, t), sh = cam ? 0 : shakeAt(t), dist = c.p.distanceTo(c.l);
    c.l.add(V(Math.sin(t * 71) * sh * dist, Math.sin(t * 53 + 1) * sh * dist, 0));
    const hb = cam ? 0 : BINO(t) * .0011 * dist; c.l.add(V(hb * (Math.sin(t * 2.1) + .5 * Math.sin(t * 5.3)), hb * (Math.sin(t * 1.7 + 1) + .4 * Math.sin(t * 4.1)), 0));
    camera.fov = c.fov; camera.position.copy(c.p); camera.up.set(0, 1, 0); camera.lookAt(c.l); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    w.sky.position.copy(c.p); CAMPOS.copy(c.p); setWorld(w, t);
    const sun = w.rig.sun, ext = THREE.MathUtils.clamp(dist * .8, 14, 520);
    sun.target.position.copy(c.l); sun.position.copy(c.l).add(V(-.55, .62, -.56).normalize().multiplyScalar(900));
    Object.assign(sun.shadow.camera, {left: -ext, right: ext, top: ext, bottom: -ext, near: 10, far: 2000}); sun.shadow.camera.updateProjectionMatrix();
    setRain(w, t, c.p); setCast(w, t, c.p); drawBoard(w, t);
    w.scene.updateMatrixWorld(true); faceCards(w.scene, camera);
    R.lens!.focus = dist; R.lens!.cInf = 3.2 * (1 - ss(14, 40, dist)) + 2 * BINO(t);
    R.composer!.render();
  }, [frame, width, height, st, cam]);
  const t = frame / FPS, cap = captionAt(t), sc = width / 1080, b = BINO(t), wb = whipBlur(t), fl = flashAt(t) * (STORM(t) > .3 ? 1 : 0);
  return <AbsoluteFill style={{background: '#000'}}>
    <svg width="0" height="0" style={{position: 'absolute'}}><filter id="whip"><feGaussianBlur stdDeviation={`${(60 * wb * sc).toFixed(1)} ${(4 * wb * sc).toFixed(1)}`} /></filter></svg>
    <canvas ref={canvas} style={{width: '100%', height: '100%', display: 'block', filter: wb > .02 ? 'url(#whip)' : undefined}} />
    {fl > .01 && <AbsoluteFill style={{background: '#eef3ff', opacity: .28 * fl}} />}
    {b > .01 && <AbsoluteFill style={{opacity: b}}><svg viewBox="0 0 1080 1920" width="100%" height="100%"><defs>
      <mask id="bm"><rect width="1080" height="1920" fill="white" /><circle cx="350" cy="880" r="345" fill="black" /><circle cx="730" cy="880" r="345" fill="black" /></mask>
      <filter id="bsoft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="12" /></filter></defs>
      <g filter="url(#bsoft)"><rect x="-200" y="-200" width="1480" height="2320" fill="#040404" mask="url(#bm)" /></g></svg></AbsoluteFill>}
    {cap && <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: '29%'}}>
      <div style={{fontFamily: 'LilitaOneLocal, Arial Black, sans-serif', fontSize: 104 * sc, color: '#fff', WebkitTextStroke: `${14 * sc}px #111`, paintOrder: 'stroke fill',
        letterSpacing: 1 * sc, textAlign: 'center', lineHeight: 1, whiteSpace: 'nowrap', textShadow: `0 ${6 * sc}px 0 rgba(0,0,0,.35)`}}>{cap}</div></AbsoluteFill>}
  </AbsoluteFill>;
};
