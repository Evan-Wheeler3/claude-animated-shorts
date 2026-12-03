// Why Trains Carry Sand (script v5, owner-approved 2026-12-03). 21 pictures on voice B, ~52 s. Locked look (STYLE-LOCK.md).
// World: Codex's yard dressed in code (yard.ts). Two tracks along Z, locomotives face -Z. Conductor (blue) at x = +2.25,
// competitor (red) at x = -2.25; both cab windows used are on each engine's +X side. Looking +Z, screen-left = +X.
// Diagrams (13, 16-20) are SVG overlays.
import React, {useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {RGBELoader} from 'three/examples/jsm/loaders/RGBELoader.js';
import type {EffectComposer} from 'postprocessing';
import {NOINK} from '../../../../templates/bridge/ink';
import {bodyFront, type Costume, type Expr, type FrontOpts, type Outfit, type Pen} from '../../../../templates/bridge/toon';
import type {LensBlur} from '../../../../templates/bridge/lensblur';
import {Card, faceCards} from './kit/cards';
import {dress, sunHat, towel} from './kit/costume';
import {onCard, smoke, sweat} from './kit/acting';
import {captionActive, captionCss, captionWord, lightRig, loadCaptionFont, makePost, shadowAll, softShade} from './kit/world';
import {FPS, SHOTS, TOTAL, clamp01, kick, lerp, shotAt, smooth, tw} from './story';
import {GAUGE_C, RAIL_TOP, dressYard, rng, sandSpill, snowH} from './yard';
import {CONDUCTOR, COMPETITOR, GRANDPA, COSTUME} from './LookTest';
import words from '../../voice/words.json';

export const SAND_FRAMES = TOTAL;
loadCaptionFont(staticFile('lib/fonts/LilitaOne.woff2'));
type Word = {word: string; line: string; start: number; end: number};
const W = words as Word[];
const T = (line: string, i = 0) => Math.round(tw(line, i) * FPS);
const A = (pic: number) => SHOTS.find(s => s.pic === pic)!.a;
const FONT = 'LilitaOneLocal, Arial Black, sans-serif';
const CAPTION_MID = '35%';
const IDS = ['rail-yard', 'locomotive', 'flatcar-crates', 'diner', 'beach-props'];
const CON_X = 2.25, COMP_X = -2.25, RAIL_Y = .35, CAB = {dx: .9, y: RAIL_Y + 1.5, z: .95};
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const G = 9.8;
type Ctx = {scene: THREE.Scene; camera: THREE.PerspectiveCamera; env: THREE.DataTexture; renderer: THREE.WebGLRenderer; look: number[]; dof: number; shake: number};
type Upd = (f: number, l: number) => void;
const cam = (c: Ctx, p: number[], t: number[], fov = 40) => { c.look = t; c.camera.fov = fov; c.camera.updateProjectionMatrix();
  c.camera.position.set(p[0] + c.shake * .6, p[1] + c.shake, p[2]); c.camera.lookAt(t[0], t[1], t[2]); };
const pop = (f: number, f0: number) => f < f0 ? 0 : 1 + .35 * Math.exp(-6 * (f - f0) / FPS) * Math.cos(18 * (f - f0) / FPS) - Math.exp(-14 * (f - f0) / FPS);

// ---------- library (loaded once) ----------
let LIB: Record<string, THREE.Group> = {}, PINES: THREE.Group[] = [];
let YARD: THREE.Group | null = null; const SANDS: Record<string, THREE.Group> = {};
const yardGroup = () => (YARD ??= dressYard(LIB['rail-yard'], PINES, {farTrees: 2600}));   // as rendered in v1
const sand = (key: string, make: () => THREE.Group) => (SANDS[key] ??= make());

// ---------- engines ----------
type Loco = {g: THREE.Group; wheels: {o: THREE.Object3D; r: number}[]; drive: THREE.Object3D[]; lever: THREE.Object3D | null; x: number; z0: number};
const loco = (c: Ctx, paint: string, x: number, z0 = 0): Loco => {
  const g = shadowAll(LIB['locomotive'].clone(true));
  g.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh) return; const mats = (Array.isArray(m.material) ? m.material : [m.material]).map(q => {
    if (q.name === 'body_paint') { const k = (q as THREE.MeshStandardMaterial).clone(); k.color.set(paint); return k; } return q; });
    m.material = Array.isArray(m.material) ? mats : mats[0]; });
  g.position.set(x, RAIL_Y, z0); c.scene.add(g);
  const wheels: Loco['wheels'] = []; g.traverse(o => { if (o.name.startsWith('wheel-')) wheels.push({o, r: o.name.includes('lead') ? .39 : o.name.includes('tender') ? .43 : .67}); });
  return {g, wheels, drive: wheels.filter(w => w.r === .67).map(w => w.o), lever: g.getObjectByName('lever') ?? null, x, z0};
};
/** roll the engine forward (-Z) by dist metres, wheels turning to match; spin = extra driving-wheel turn (slipping) */
const roll = (l: Loco, dist: number, spin = 0) => { l.g.position.z = l.z0 - dist; for (const w of l.wheels) w.o.rotation.x = -dist / w.r - (w.r === .67 ? spin : 0); };
const flatcar = (c: Ctx, x: number, z = 10.2) => { const f = shadowAll(LIB['flatcar-crates'].clone(true)); f.position.set(x, RAIL_Y, z); c.scene.add(f); return f; };

/** Codex loco: the cab window sill (trim_gold, y 2.3-2.45) spans the whole cab and pokes through both window posts;
 *  clamp it to the opening (z .16-1.84) on both sides */
const fixSill = (g: THREE.Object3D) => g.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh || (m.material as THREE.Material).name !== 'trim_gold') return;
  const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (Math.abs(x) > .88 && y > 2.3 && y < 2.45 && z > -.2 && z < 2.1) p.setZ(i, THREE.MathUtils.clamp(z, .16, 1.84)); } p.needsUpdate = true; });

// ---------- the yard ----------
type Yard = {blue: Loco; red: Loco; rig: ReturnType<typeof lightRig>; sunAt: (p: number[], t: number[], ext?: number) => void; glow: THREE.Mesh};
const yard = (c: Ctx, o: {night?: boolean; blue?: boolean; compSand?: boolean} = {}): Yard => {
  const s = c.scene, rig = lightRig(c.renderer, s, c.env, o.night ? {night: true} : {pal: 'sunrise'});
  if (o.night) {
    rig.sun.color.set('#a9bfff'); rig.sun.intensity = 1.5; rig.hemi.color.set('#6d84c4'); rig.hemi.groundColor.set('#2a3050'); rig.hemi.intensity = .55; rig.fill.color.set('#5a6fb8'); rig.fill.intensity = .35;
    s.environmentIntensity = .12; s.fog = new THREE.Fog('#1f2a4a', 50, 420); s.background = null; nightSky(s);
  } else {
    rig.sun.color.set('#ffc07a'); rig.sun.intensity = 4.2; rig.hemi.color.set('#b9cfff'); rig.hemi.intensity = .55; rig.fill.color.set('#8fb0ff'); rig.fill.intensity = .5;
    s.fog = new THREE.Fog('#f2dcc8', 45, 480);
  }
  s.add(yardGroup()); s.add(sand('con', () => sandSpill(CON_X, -230, 3, 3, [-16, -4])));
  if (o.compSand) s.add(sand('comp', () => sandSpill(COMP_X, -15.5, -9.6, 9, [-15.5, -9.6])));
  const blue = loco(c, '#2f5fa8', CON_X), red = loco(c, '#b8322c', COMP_X); if (o.blue === false) blue.g.visible = false;
  flatcar(c, CON_X).visible = o.blue !== false; flatcar(c, COMP_X);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(6, 24, 16), new THREE.MeshBasicMaterial({color: new THREE.Color(o.night ? '#dfe8ff' : '#ffd9a0').multiplyScalar(o.night ? 3 : 6), fog: false}));
  glow.layers.set(NOINK); s.add(glow);
  const sunAt = (p: number[], t: number[], ext = 18) => { rig.sun.position.set(p[0], p[1], p[2]); rig.sun.target.position.set(t[0], t[1], t[2]);
    const sc = rig.sun.shadow.camera as THREE.OrthographicCamera; sc.left = sc.bottom = -ext; sc.right = sc.top = ext; sc.near = .5; sc.far = 140; sc.updateProjectionMatrix();
    rig.sun.shadow.mapSize.set(4096, 4096); rig.sun.shadow.bias = -.0004; };
  return {blue, red, rig, sunAt, glow};
};
/** night sky: deep blue gradient dome, stars, and the moon (glow) */
const nightSky = (s: THREE.Scene) => {
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2400, 32, 16), new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec3 vP; void main(){ float h = clamp(vP.y, 0., 1.); vec3 c = mix(vec3(.16,.2,.36), vec3(.025,.035,.09), pow(h, .45)); gl_FragColor = vec4(c, 1.); }'}));
  dome.layers.set(NOINK); s.add(dome);
  const r = rng(21), n = 700, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = r() * 6.28, e = .08 + 1.4 * r() ** 1.5, d = 2000;
    pos.set([Math.cos(a) * Math.cos(e) * d, Math.sin(e) * d, Math.sin(a) * Math.cos(e) * d], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const st = new THREE.Points(g, new THREE.PointsMaterial({color: new THREE.Color('#ffffff').multiplyScalar(2.2), size: 2.2, sizeAttenuation: false, fog: false})); st.layers.set(NOINK); s.add(st);
};

// ---------- effects ----------
/** clear ice glaze on a track's rail heads + sparkles; set(k) grows it from the far end toward the camera (k 0..1) */
const iceRails = (c: Ctx, tx: number, z0: number, z1: number) => {
  const mat = new THREE.MeshPhysicalMaterial({color: '#d8efff', roughness: .04, metalness: 0, clearcoat: 1, clearcoatRoughness: .02, transparent: true, opacity: .62, envMapIntensity: 2.4});
  const strips = [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.BoxGeometry(.1, .016, 1), mat); m.position.set(tx + s * GAUGE_C, RAIL_TOP + .006, 0); m.layers.set(NOINK); c.scene.add(m); return m; });
  const r = rng(Math.round(tx * 10) + 50), n = 260, sp = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({color: new THREE.Color('#eaf6ff').multiplyScalar(4), toneMapped: false}), n);
  sp.layers.set(NOINK); c.scene.add(sp); const seeds = Array.from({length: n}, () => [r(), r(), r()]), d = new THREE.Object3D();
  const set = (k: number, t: number) => { const zf = lerp(z1, z0, clamp01(k)), L = Math.max(.001, z1 - zf);
    for (const m of strips) { m.scale.z = L; m.position.z = zf + L / 2; m.visible = k > .002; }
    seeds.forEach(([a, b, ph], i) => { const z = z0 + (z1 - z0) * a, on = z > zf ? .5 + .5 * Math.sin(t * 9 + ph * 40) : 0, w = .008 * on ** 3;
      d.position.set(tx + (b < .5 ? -1 : 1) * GAUGE_C + (b % .5 - .25) * .1, RAIL_TOP + .016, z); d.scale.setScalar(w); d.updateMatrix(); sp.setMatrixAt(i, d.matrix); });
    sp.instanceMatrix.needsUpdate = true; };
  return set;
};
/** sparks off a slipping wheel: glowing streaks thrown back (+Z) and up from the contact point */
const sparks = (c: Ctx, n = 140) => {
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({color: new THREE.Color('#ffb347').multiplyScalar(9), toneMapped: false}), n);
  im.layers.set(NOINK); c.scene.add(im); const pl = new THREE.PointLight('#ff9a3a', 0, 4, 1.6); c.scene.add(pl);
  const r = rng(77), S = Array.from({length: n}, () => ({ph: r(), vz: .8 + 2.6 * r(), vy: .6 + 2.2 * r(), vx: (r() - .5) * 1.6, life: .25 + .35 * r()})), d = new THREE.Object3D(), Z = V(0, 0, 1), v = V(0, 0, 0);
  return (t: number, at: THREE.Vector3, on: number) => { pl.position.copy(at).add(V(.15, .08, .2)); pl.intensity = on * (4 + 3 * Math.sin(t * 41));
    S.forEach((s, i) => { const a = ((t + s.ph * s.life) % s.life), alive = i / n < on;
      if (!alive) { d.scale.setScalar(0); d.updateMatrix(); im.setMatrixAt(i, d.matrix); return; }
      v.set(s.vx, s.vy - G * a, s.vz); d.position.set(at.x + s.vx * a, Math.max(RAIL_TOP, at.y + s.vy * a - .5 * G * a * a), at.z + s.vz * a);
      d.quaternion.setFromUnitVectors(Z, v.clone().normalize()); const len = .02 + .05 * v.length() * (1 - a / s.life); d.scale.set(.004, .004, len); d.updateMatrix(); im.setMatrixAt(i, d.matrix); });
    im.instanceMatrix.needsUpdate = true; };
};
/** a sand stream falling from a point (the sack mouth) to the ground; rate 0..1 */
const pour = (c: Ctx, n = 700, seed = 5) => {
  const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({color: '#dcb67a', roughness: 1}), n); im.layers.set(NOINK); c.scene.add(im);
  const r = rng(seed), S = Array.from({length: n}, () => ({ph: r(), dx: (r() - .5), dz: (r() - .5), w: .005 + .008 * r()})), d = new THREE.Object3D();
  return (t: number, mouth: THREE.Vector3, dir: THREE.Vector3, groundY: number, rate: number) => {
    const fall = Math.sqrt(2 * Math.max(.05, mouth.y - groundY) / G) + .05;
    S.forEach((s, i) => { const a = ((t * .9 + s.ph) % 1) * fall, on = i / n < rate;
      const y = mouth.y - .5 * G * a * a, spread = .015 + .05 * a;
      if (!on || y < groundY) { d.scale.setScalar(0); } else { d.position.set(mouth.x + dir.x * .5 * a + s.dx * spread, y, mouth.z + dir.z * .5 * a + s.dz * spread); d.scale.setScalar(s.w); }
      d.updateMatrix(); im.setMatrixAt(i, d.matrix); }); im.instanceMatrix.needsUpdate = true; };
};
/** the sand sack: tips about its bottom edge; returns the group and the mouth position */
const sack = (c: Ctx) => { const src = LIB['beach-props'].getObjectByName('sand-sack')!.clone(true); src.position.set(0, 0, 0); src.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(src), g = new THREE.Group(); src.position.set(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2); g.add(shadowAll(src)); c.scene.add(g);
  const top = V(0, bb.max.y - bb.min.y, 0);
  const hold = (h: THREE.Vector3, tip: number, ry: number, eye?: THREE.Vector3, at = .2) => { g.rotation.set(0, ry, tip); g.position.copy(h).sub(V(0, top.y * at, 0).applyEuler(g.rotation));   // held near its bottom, mouth down
    if (eye) g.position.add(h.clone().sub(eye).setY(0).normalize().multiplyScalar(.14)); };   // behind the card plane: the hands overlap the neck
  return {g, hold, mouth: () => { g.updateMatrixWorld(true); return g.localToWorld(top.clone()); }, h: bb.max.y - bb.min.y}; };
/** chimney steam puffs on an engine */
const steam = (c: Ctx, l: Loco, n = 10) => { const s = smoke(c.scene, n, '#f4f1ee', .16);
  return (t: number, amount: number) => { l.g.updateMatrixWorld(true); const p = l.g.localToWorld(V(0, 4.1, -3.35)); s.forEach(f => f(t, p.toArray(), amount)); }; };

// ---------- cast ----------
const blinkAt = (t: number) => (t % 3.1) < .12;
type Actor = {k: Card; o: Outfit; c: Costume; seed: number; cur?: Expr; from?: Expr; at: number; hand?: [number, number]};
const actor = (c: Ctx, at: THREE.Vector3, o: Outfit, cos: Costume, seed: number, res = 1.0): Actor => { const k = new Card(1.75, res); k.light(); k.mesh.position.copy(at); c.scene.add(k.mesh); return {k, o, c: cos, seed, at: -9}; };
const act = (a: Actor, t: number, expr: Expr, opts: Partial<FrontOpts> = {}, extra?: Costume) => {
  if (a.cur !== expr) { a.from = a.cur ?? expr; a.cur = expr; a.at = t; }
  const look = (opts.look ?? 0) + .18 * Math.sin(t * 1.3 + a.seed) * Math.sin(t * .7);
  a.k.draw((p: Pen) => bodyFront(p, a.o, {mode: 'stand', seed: a.seed, expr, blink: blinkAt(t + a.seed), exprFrom: a.from, exprT: clamp01((t - a.at) / .2), time: t, costume: extra ? dress(a.c, extra) : a.c, ...opts, look})); };
const talkAt = (sec: number, line: string, w0: number, w1: number) => { const ws = W.filter(w => w.line === line).slice(w0, w1 + 1);
  return ws.some(w => sec >= w.start - .03 && sec <= w.end) ? .35 + .65 * Math.abs(Math.sin(sec * 17)) : 0; };
/** both hands together at one point (canvas coords); records it for prop placement */
const handsAt = (a: Actor, hx: number, hy: number): FrontOpts['armPose'] => (side, S, g) => { const H: [number, number] = [g.tcx + hx * g.u + side * 10 * g.u, g.torsoBot + hy * g.u]; a.hand = [g.tcx + hx * g.u, g.torsoBot + hy * g.u];
  return [S, [(S[0] + H[0]) / 2 + side * 14 * g.u, (S[1] + H[1]) / 2 + 8 * g.u], H]; };
/** turn the cards to this frame's camera now, so props placed from a card's hands don't use last frame's (or a fresh tab's default) facing */
const faceNow = (c: Ctx) => { c.camera.updateMatrixWorld(); c.scene.updateMatrixWorld(true); faceCards(c.scene, c.camera); };
const handWorld = (a: Actor) => { a.k.mesh.updateMatrixWorld(true); const [x, y] = a.hand ?? [300, 600]; return V(...(onCard(a.k, x, y) as [number, number, number])); };   // call faceNow(c) first: onCard needs the card already turned to this frame's camera
const inCab = (c: Ctx, l: Loco, o: Outfit, cos: Costume, seed: number) => actor(c, V(l.x + CAB.dx, CAB.y, CAB.z), o, cos, seed, 1.2);
const BEACH = dress(sunHat(), towel());

// ---------- the 21 pictures ----------
const B: Record<number, (c: Ctx) => Upd> = {
  // 1 L01 "A train conductor dumped sand...": FRAME 0, low on the conductor's rail: a sack tipping, sand pouring onto the
  //   rail, the blue engine steaming behind
  1: c => { const y = yard(c), s = sack(c), p = pour(c), st = steam(c, y.blue, 8); y.sunAt([-14, 7, -16], [CON_X, .5, -8]); y.glow.position.set(-160, 30, -200);
    const rx = CON_X + GAUGE_C, z = -9.2, a = actor(c, V(rx + .72, snowH(rx + .72, z + .1) - .08, z + .1), CONDUCTOR, COSTUME.conductor, 3, 1.2);
    return (f, l) => { const t = f / FPS, tip = lerp(1.8, 2.15, smooth(t / 1.5)) + .04 * Math.sin(t * 5);
      act(a, t, 'smug', {armPose: handsAt(a, 80, -110), armFront: true, look: .4, lift: 6});
      c.dof = 5; const k = smooth(t / 1.8); cam(c, [rx + 2.5 - .25 * k, .8, z - 4.4 + .6 * k], [rx, .7, z + .5], 40); faceNow(c);
      s.hold(handWorld(a), 2.55, .3, c.camera.position); const m = s.mouth();
      p(t, m, V(-1, 0, 0), RAIL_TOP + .03, 1); st(t, .8); }; },
  // 2 L01 "...all over his tracks.": the conductor beside the rail, sack at his hip, still pouring; deadpan
  2: c => { const y = yard(c), s = sack(c), p = pour(c), a = actor(c, V(CON_X + 1.45, snowH(CON_X + 1.45, -10.2) - .08, -10.2), CONDUCTOR, COSTUME.conductor, 3);
    y.sunAt([-14, 7, -16], [CON_X, 1, -9]); y.glow.position.set(-160, 30, -200);
    return (f, l) => { const t = f / FPS, lt = l / FPS; act(a, t, 'smug', {armPose: handsAt(a, 80, -110), armFront: true, look: .4, lift: 6});
      c.dof = 2.5; const k = smooth(lt / 1.5); cam(c, [CON_X + 4.4 - .3 * k, 1.35, -14.2 + .4 * k], [CON_X + .9, 1.0, -10.0], 40); faceNow(c);
      s.hold(handWorld(a), 2.55, .3, c.camera.position); p(t, s.mouth(), V(-1, 0, 0), RAIL_TOP + .05, .8); }; },
  // 3 L02 "His competitor on the next track laughs.": leaning out of his red cab, laughing, head thrown back
  3: c => { const y = yard(c), a = inCab(c, y.red, COMPETITOR, COSTUME.competitor, 5); y.sunAt([12, 6, -9], [COMP_X, 2, 1]); y.glow.position.set(150, 25, -170);
    const laugh = T('L02', 6) - 4;
    return (f, l) => { const t = f / FPS, lt = l / FPS, on = f >= laugh; act(a, t, on ? 'laugh' : 'smug', {headTilt: on ? -10 + 4 * Math.sin(t * 9) : 0, look: .5});
      a.k.mesh.position.y = CAB.y + (on ? .02 * Math.abs(Math.sin(t * 13)) : 0);
      c.dof = 5; const k = smooth(lt / 2.3); cam(c, [.7, 2.55, -.75 + .15 * k], [COMP_X + .95, 2.75, .9], 58); }; },
  // 4 L02 "'What is this, a beach?'": close, pushing in; he points across at the sanded track, smug grin
  4: c => { const y = yard(c), a = inCab(c, y.red, COMPETITOR, COSTUME.competitor, 5); y.sunAt([12, 6, -9], [COMP_X, 2, 1]); y.glow.position.set(150, 25, -170);
    return (f, l) => { const t = f / FPS, lt = l / FPS, pt = smooth(lt / .3);
      act(a, t, 'mock', {talk: talkAt(t, 'L02', 7, 11), look: .6, headTilt: 4, armFront: true, armPose: (side, S, g) => side === -1 ? [S, [S[0] - 40 * g.u * pt - 8 * g.u, S[1] + (40 - 70 * pt) * g.u], [S[0] - 70 * g.u * pt - 10 * g.u, S[1] + (70 - 175 * pt) * g.u]] : null});
      c.dof = 6; const k = smooth(lt / 2); cam(c, [.68, 2.55, -.55 + .2 * k], [COMP_X + .95, 2.8, .9], 54); }; },
  // 5 L03 "That night, the ground freezes.": night, moon, frost creeping over both tracks; slow pull out
  5: c => { const y = yard(c, {night: true}); y.sunAt([-30, 40, 60], [0, 0, -4], 26); y.glow.position.set(-140, 160, 420); y.glow.scale.setScalar(2.2);
    const ice = [iceRails(c, COMP_X, -60, 6), iceRails(c, CON_X, -60, 6)], lamp = new THREE.PointLight('#ffc27a', 5, 9, 1.6); lamp.position.set(-7.2, 1.6, 3.2); c.scene.add(lamp);
    const fr = T('L03', 3);
    return (f, l) => { const t = f / FPS, lt = l / FPS, k = smooth((f - fr + 14) / 40); ice.forEach(s => s(k, t));
      c.dof = 0; const q = smooth(lt / 2.1); cam(c, [6.5 + 2.5 * q, 3.8 + 1.4 * q, -14 - 6 * q], [-.5, 1.2, -1], 42); }; },
  // 6 L04 "In the morning, the competitor heads out...": sunrise; in his cab he rubs his hands, then pulls the lever; steam
  6: c => { const y = yard(c), a = inCab(c, y.red, COMPETITOR, COSTUME.competitor, 5), st = steam(c, y.red); y.sunAt([12, 6, -9], [COMP_X, 2, 1]); y.glow.position.set(150, 25, -170);
    iceRails(c, COMP_X, -60, 6)(1, 0); const pull = T('L04', 5);
    return (f, l) => { const t = f / FPS, lt = l / FPS, pk = smooth((f - pull) / 8), rub = f < pull;
      act(a, t, rub ? 'determined' : 'grin', {look: rub ? 0 : -.4, armFront: true, armPose: (side, S, g) => rub
        ? [S, [S[0] + side * 26 * g.u, S[1] + 20 * g.u], [g.tcx + side * (8 + 7 * Math.sin(t * 22 + (side > 0 ? 0 : Math.PI))) * g.u, S[1] - 55 * g.u]]
        : side === 1 ? [S, [S[0] + 34 * g.u, S[1] + .18 * g.HH], [S[0] + (60 - 24 * pk) * g.u, S[1] + (.1 - .06 * pk) * g.HH]] : null});
      if (y.red.lever) y.red.lever.rotation.x = -.6 * pk; st(t, clamp01((f - pull - 6) / 10));
      c.dof = 4; const k = smooth(lt / 3); cam(c, [.7, 2.55, -1.05 + .3 * k], [COMP_X + .95, 2.7, .9], 58); }; },
  // 7 L04 "But his wheels just spin in place.": low close on the red driving wheel spinning on the glazed rail
  7: c => { const y = yard(c), st = steam(c, y.red); y.sunAt([12, 5, -9], [COMP_X, .5, 0], 10); y.glow.position.set(150, 25, -170);
    const ice = iceRails(c, COMP_X, -60, 6), go = T('L04', 12);
    return (f, l) => { const t = f / FPS, lt = l / FPS, s = Math.max(0, (f - go) / FPS); ice(1, t); roll(y.red, 0, 14 * s * s / (1 + s));
      y.red.g.position.x = COMP_X + .006 * Math.sin(t * 60) * clamp01(s * 3); st(t, 1);
      c.dof = 4; const k = smooth(lt / 2.4); cam(c, [COMP_X + 1.9 - .15 * k, .55, -2.5 + .25 * k], [COMP_X + .76, .5, -.49], 38); }; },
  // 8 L04 "Sparks fly.": macro on the contact patch: sparks spray off the slipping wheel
  8: c => { const y = yard(c); y.sunAt([12, 5, -9], [COMP_X, .5, 0], 8); y.glow.position.set(150, 25, -170);
    const ice = iceRails(c, COMP_X, -60, 6), sp = sparks(c), at = V(COMP_X + GAUGE_C, RAIL_TOP + .01, -.49 - .3);
    return (f, l) => { const t = f / FPS, lt = l / FPS; ice(1, t); roll(y.red, 0, 30 * t); y.red.g.position.x = COMP_X + .006 * Math.sin(t * 60); sp(t, at, 1);
      c.dof = 6; const k = smooth(lt / 1.1); cam(c, [COMP_X + 1.55 - .1 * k, .5, -2.2 + .1 * k], [at.x, at.y + .12, at.z + .2], 38); }; },
  // 9 L04 "His tracks are covered in ice.": the glazed rail in front, the competitor peering down from his cab, sweating
  9: c => { const y = yard(c), a = inCab(c, y.red, COMPETITOR, COSTUME.competitor, 5); y.sunAt([12, 5, -9], [COMP_X, 1, -1], 12); y.glow.position.set(150, 25, -170);
    const ice = iceRails(c, COMP_X, -60, 6), sp = sparks(c, 60), at = V(COMP_X + GAUGE_C, RAIL_TOP + .01, -.79);
    return (f, l) => { const t = f / FPS, lt = l / FPS; ice(1, t); roll(y.red, 0, 30 * t); sp(t, at, .35);
      act(a, t, 'worried', {headTilt: 12, look: .3, time: t}, {head: sweat(t, 1)});
      c.dof = 3; const k = smooth(lt / 2.1); cam(c, [.62, .95 + .1 * k, -1.1 + .2 * k], [COMP_X + 1.0, 2.25, .85], 58); }; },
  // 10 L05 "Meanwhile, the conductor with the sand starts his train...": in his blue cab, calm, pushes the lever; steam
  10: c => { const y = yard(c), a = inCab(c, y.blue, CONDUCTOR, COSTUME.conductor, 3), st = steam(c, y.blue); y.sunAt([-14, 7, -10], [CON_X, 2, 1]); y.glow.position.set(-160, 30, -200);
    const push = T('L05', 6);
    return (f, l) => { const t = f / FPS, lt = l / FPS, pk = smooth((f - push) / 8);
      act(a, t, 'content', {look: -.3, armFront: true, armPose: (side, S, g) => side === -1 ? [S, [S[0] - 30 * g.u, S[1] + .18 * g.HH], [S[0] - (44 + 26 * pk) * g.u, S[1] + (.1 - .04 * pk) * g.HH]] : null});
      if (y.blue.lever) y.blue.lever.rotation.x = .6 * pk; st(t, clamp01((f - push - 4) / 10) + .15);
      c.dof = 4; const k = smooth(lt / 3); cam(c, [CON_X + 3.7 - .4 * k, 2.6, -2.6 + .5 * k], [CON_X + .95, 2.5, .9], 42); }; },
  // 11 L05 "...and it takes right off.": low on the sanded rail: the blue wheel grips and the engine pulls away
  11: c => { const y = yard(c), st = steam(c, y.blue, 12); y.sunAt([-14, 7, -16], [CON_X, .5, -4], 12); y.glow.position.set(-160, 30, -200);
    const go = T('L05', 11) - 3;
    return (f, l) => { const t = f / FPS, lt = l / FPS, s = Math.max(0, (f - go) / FPS), d = .5 * 3.2 * s * s; roll(y.blue, d); st(t, 1);
      c.dof = 3; const k = smooth(lt / 2); cam(c, [CON_X + 2.5, .8 + .2 * k, -9.0], [CON_X + .5, 1.0, -2.5 - d * .8], 40); }; },
  // 12 L06 "The competitor can do nothing but watch.": jaw dropped in his cab as the blue train glides past
  12: c => { const y = yard(c), a = inCab(c, y.red, COMPETITOR, COSTUME.competitor, 5), st = steam(c, y.blue, 12); y.sunAt([12, 6, -9], [0, 2, -2], 16); y.glow.position.set(150, 25, -170);
    iceRails(c, COMP_X, -60, 6)(1, 0);
    return (f, l) => { const t = f / FPS, lt = l / FPS, d = 1 + 5 * lt + .8 * lt * lt; roll(y.blue, d); st(t, 1);
      act(a, t, 'shock', {look: .7, headTilt: -3});
      c.dof = 1.5; const k = smooth(lt / 2.7); cam(c, [.35, 2.5, -1.6 + .2 * k], [COMP_X + .95, 2.7, .9], 64); }; },
  // 14 L07 "...like your grandpa on a freshly mopped floor.": diner, WET FLOOR sign, grandpa with his tray running in place
  14: c => { const d = diner(c), a = actor(c, V(.1, .03, -.9), GRANDPA, COSTUME.grandpa, 7, 1.2);
    return (f, l) => { const t = f / FPS, lt = l / FPS; act(a, t, 'panic', {mode: 'march', phase: t * 3.2, lift: 60, armFront: true, armPose: trayArms});
      a.k.mesh.position.x = .1 + .05 * Math.sin(t * 20); trayOn(d, a, t);
      c.dof = 4; const k = smooth(lt / 1.6); cam(c, [-.4 + .1 * k, 1.3, -4.6 + .4 * k], [.0, 1.0, -.6], 42); }; },
  // 15 L07 tail: he goes down flat, the tray flies, fries rain; camera bump on impact
  15: c => { const d = diner(c), a = actor(c, V(.1, .03, -.9), GRANDPA, COSTUME.grandpa, 7, 1.2), fries = friesRain(c), down = .32;
    const parts = ['burger', 'fries-box', 'cup'].map((n, i) => ({o: d.tray.getObjectByName(n)!, v: V((i - 1) * .9, 3.2 + .5 * i, -.6), w: V(6 + i, 4 - i, 3 * i)}));
    return (f, l) => { const t = f / FPS, lt = l / FPS, k = smooth(clamp01(lt / down)), landed = lt >= down;
      act(a, t, landed ? 'dazed' : 'shock', {mode: landed ? 'fall' : 'march', phase: t * 3, lift: 40, armFront: !landed, armPose: landed ? undefined : trayArms});
      a.k.mesh.userData.roll = 1.45 * k; a.k.mesh.position.set(.1 - .4 * k, .03 + .24 * k, -.9);
      d.tray.position.set(.1 - .4 * lt, 1.08 + 2.4 * lt - .5 * G * lt * lt, -1.0 - .3 * lt); d.tray.rotation.set(.12 + 5 * lt, 0, -.1 - 3 * lt);
      if (d.tray.position.y < .04) d.tray.position.y = .04;
      for (const p of parts) { p.o.position.set(p.v.x * lt, Math.max(-1.0, p.v.y * lt - .5 * G * lt * lt), p.v.z * lt); p.o.rotation.set(p.w.x * lt, p.w.y * lt, p.w.z * lt); }
      fries(lt);
      c.shake = kick(Math.round((lt - down) * FPS), .03); c.dof = 4; cam(c, [.3, 1.2, -5.4], [.45, .7, -.8], 44); }; },
  // 21 L10 "By the next morning, the competitor was pouring his own sand.": beach gear, umbrella, tipping a sack on his rail
  21: c => { const y = yard(c, {blue: false, compSand: true}), s = sack(c), p = pour(c, 700, 9), x0 = COMP_X - 1.45, z0 = -10.2;
    const a = actor(c, V(x0, snowH(x0, z0) - .08, z0), {...COMPETITOR, boots: '#e8a33c'}, COSTUME.competitor, 5);
    const um = shadowAll(LIB['beach-props'].getObjectByName('beach-umbrella')!.clone(true)); um.position.set(x0 - .3, snowH(x0 - .3, z0 + 1.0) - .25, z0 + 1.0); um.rotation.set(0, .4, .12); c.scene.add(um);
    iceRails(c, COMP_X, -60, 6)(1, 0); y.sunAt([12, 6, -16], [COMP_X, 1, -9]); y.glow.position.set(150, 25, -200);
    return (f, l) => { const t = f / FPS, lt = l / FPS; act(a, t, lt < 2.4 ? 'stern' : 'sheepish', {armPose: handsAt(a, -80, -110), armFront: true, look: -.4, lift: 6}, BEACH);
      c.dof = 2.5; const k = smooth(lt / 3.5); cam(c, [COMP_X - 4.6 + .5 * k, 1.5, -14.6 + .9 * k], [COMP_X - 1.5, 1.2, -9.7], 44); faceNow(c);
      s.hold(handWorld(a), -2.55, -.3, c.camera.position); p(t, s.mouth(), V(1, 0, 0), RAIL_TOP + .05, .8); }; },
};
// diagrams: a plain backdrop behind the SVG
// ---------- the explanation (13, 16-20): the red engine's front driving wheel on the iced rail, in 3D, with magnifier bubbles ----------
const NOZ = V(.84, .5, -2.82), PIPE = [V(.22, 3.5, -1.25), V(.7, 3.25, -1.45), V(1.02, 2.4, -2.0), V(1.08, 1.4, -2.7), V(.92, .78, -2.86), NOZ];
const DOME = V(0, 3.55, -1.25);
const CONTACT = V(COMP_X + GAUGE_C, RAIL_TOP + .016, -2.0), PILE_Z = -2.74;
/** a sanding pipe from the sand dome down to a nozzle just ahead of the front driving wheel (on the engine's +X side) */
const sandPipe = (l: Loco) => { const mat = new THREE.MeshStandardMaterial({color: '#2b2622', roughness: .45, metalness: .3, emissive: '#ffb43a', emissiveIntensity: 0});
  const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(PIPE), 80, .038, 12), mat); m.castShadow = true; l.g.add(m);
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(.05, .06, .08, 14), mat); tip.position.copy(NOZ).add(V(0, .03, 0)); l.g.add(tip); return mat; };
/** sand heaped on the rail head in front of the wheel; set(k) shows it, crush(zc) flattens grains the wheel has rolled over */
const pile = (c: Ctx, n = 320, seed = 31) => {
  const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({color: '#d9b06c', roughness: 1}), n); im.layers.set(NOINK); im.castShadow = true; c.scene.add(im);
  const r = rng(seed), G0 = Array.from({length: n}, () => { const dz = (r() + r() + r() - 1.5) * .14, dx = (r() - .5) * .1; return {x: CONTACT.x + dx, z: PILE_Z + dz, h: Math.max(0, .035 * (1 - Math.abs(dz) / .22) * (1 - Math.abs(dx) / .07)) * r(), w: .006 + .007 * r(), a: r() * 6}; });
  const d = new THREE.Object3D();
  return (k: number, zc = 99) => { G0.forEach((g, i) => { const on = i / n < k, flat = g.z > zc - .015;
    d.position.set(g.x, RAIL_TOP + .018 + (flat ? .002 : g.h) + g.w * .5, g.z); d.rotation.set(g.a, g.a * 2, 0);
    d.scale.set(on ? g.w * (flat ? 1.8 : 1) : 0, on ? g.w * (flat ? .3 : .8) : 0, on ? g.w * (flat ? 1.8 : 1) : 0); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }); im.instanceMatrix.needsUpdate = true; };
};
const explain = (c: Ctx, pipe = true) => { const y = yard(c, {blue: false}); y.sunAt([12, 5, -9], [COMP_X, .6, -2], 8); y.glow.position.set(150, 25, -170);
  const ice = iceRails(c, COMP_X, -60, 6); ice(1, 0); const pm = pipe ? sandPipe(y.red) : null; y.red.g.updateMatrixWorld(true); return {y, ice, pm}; };
const nozzleAt = (l: Loco) => { l.g.updateMatrixWorld(true); return l.g.localToWorld(NOZ.clone().add(V(0, -.02, 0))); };
Object.assign(B, {
  // 13 L07 "See, a steel wheel on an icy rail...": macro on the slipping wheel; magnifier: the wheel skating on the ice layer
  13: (c: Ctx) => { const {y, ice} = explain(c, false), sp = sparks(c, 50);
    return (f: number, l: number) => { const t = f / FPS, lt = l / FPS; ice(1, t); roll(y.red, 0, 26 * t); sp(t, CONTACT.clone().add(V(0, 0, -.3)), .25);
      c.dof = 5; const k = smooth(lt / 3); cam(c, [COMP_X + 2.1 - .2 * k, .62, -3.9 + .3 * k], CONTACT.toArray(), 40); }; },
  // 16 L08 "Sand fixes that.": the pipe drops sand onto the iced rail just ahead of the wheel
  16: (c: Ctx) => { const {y, ice} = explain(c), p = pour(c, 500, 12), pl = pile(c);
    return (f: number, l: number) => { const t = f / FPS, lt = l / FPS; ice(1, t); p(t, nozzleAt(y.red), V(0, 0, .25), RAIL_TOP + .03, 1); pl(clamp01(lt / 1.2));
      c.dof = 4; const k = smooth(lt / 1.4); cam(c, [COMP_X + 1.75 - .1 * k, .78, -4.3 + .25 * k], [COMP_X + .8, .62, -2.6], 40); }; },
  // 17 L08 "The grains get crushed between the wheel and the rail...": the wheel creeps onto the sand; magnifier: grains crushed
  17: (c: Ctx) => { const {y, ice} = explain(c), pl = pile(c);
    return (f: number, l: number) => { const t = f / FPS, lt = l / FPS, d = .78 * smooth(lt / 1.6); ice(1, t); roll(y.red, d); pl(1, -2 - d);
      c.dof = 5; cam(c, [COMP_X + 2.0, .6, -4.6 - .2 * smooth(lt / 2.5)], [CONTACT.x, CONTACT.y, PILE_Z], 40); }; },
  // 18 L08 "...and bite into both, like grit on an icy sidewalk.": the wheel grips and rolls on; GRIP
  18: (c: Ctx) => { const {y, ice} = explain(c), pl = pile(c), st = steam(c, y.red, 10);
    return (f: number, l: number) => { const t = f / FPS, lt = l / FPS, s = Math.max(0, lt - .25), d = .78 + .5 * 1.3 * s * s; ice(1, t); roll(y.red, d); pl(1, -2 - d); st(t, 1);
      c.dof = 3; const z = -2 - d; cam(c, [COMP_X + 2.6, .85, z - 3.2], [COMP_X + .6, .75, z - .4], 42); }; },
  // 19 L09 "That's why most trains today carry their own sand...": the engine side-on; the sand dome and its pipe light up
  19: (c: Ctx) => { const {y, pm} = explain(c), on = T('L09', 7);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.62, .035, 10, 60), new THREE.MeshBasicMaterial({color: new THREE.Color('#ffd23a').multiplyScalar(3), toneMapped: false})); ring.layers.set(NOINK); c.scene.add(ring);
    const halo = new THREE.PointLight('#ffc84a', 0, 3, 1.5); c.scene.add(halo);
    return (f: number, l: number) => { const t = f / FPS, lt = l / FPS, g = f >= on ? (.65 + .35 * Math.sin((f - on) / 3)) * smooth((f - on) / 6) : 0;
      pm!.emissiveIntensity = 2.2 * g; const dome = y.red.g.localToWorld(DOME.clone()); ring.position.copy(dome); ring.scale.setScalar(.6 + .4 * smooth((f - on) / 8)); ring.visible = g > 0;
      halo.position.copy(dome).add(V(.4, .3, 0)); halo.intensity = 6 * g;
      c.dof = 0; const k = smooth(lt / 3.3); cam(c, [COMP_X + 7.2 - .6 * k, 3.1, -6.5 + 1.2 * k], [COMP_X + .2, 2.2, -1.6], 40); ring.lookAt(c.camera.position); }; },
  // 20 L09 "...and drop it right in front of the wheels.": macro: the nozzle puffs sand onto the rail as the wheel rolls in
  20: (c: Ctx) => { const {y, ice} = explain(c), p = pour(c, 600, 14), puff = smoke(c.scene, 8, '#e2c08a', .05), pl = pile(c), go = T('L09', 10);
    return (f: number, l: number) => { const t = f / FPS, lt = l / FPS, burst = f >= go ? .55 + .45 * Math.abs(Math.sin((f - go) / 5)) : .15; ice(1, t); roll(y.red, .02 * lt);
      const nz = nozzleAt(y.red); p(t, nz, V(0, 0, .25), RAIL_TOP + .03, burst); puff.forEach(q => q(t * 1.6, nz.clone().add(V(0, -.25, .05)).toArray(), burst * (f >= go ? 1 : 0))); pl(clamp01(.4 + lt / 2));
      c.dof = 4; const k = smooth(lt / 3.2); cam(c, [COMP_X + 1.55 - .1 * k, .8, -3.95 + .2 * k], [COMP_X + .82, .55, -2.75], 38); }; },
});

// ---------- diner ----------
type Diner = {tray: THREE.Object3D};
const diner = (c: Ctx): Diner => { const s = c.scene, rig = lightRig(c.renderer, s, c.env, {pal: 'day'});
  rig.sun.intensity = 2.2; rig.hemi.intensity = 1.0; rig.hemi.color.set('#fff6e6'); s.environmentIntensity = .55; s.background = new THREE.Color('#f6efe2'); s.fog = null;
  rig.sun.position.set(14, 6, -2); rig.sun.target.position.set(0, .5, 0); s.add(rig.sun.target);
  const sc = rig.sun.shadow.camera as THREE.OrthographicCamera; sc.left = sc.bottom = -6; sc.right = sc.top = 6; sc.updateProjectionMatrix();
  const d = shadowAll(LIB['diner'].clone(true)); s.add(d);
  for (const [x, z] of [[-1.5, -1], [1.5, -1], [-1.5, 1.2], [1.5, 1.2]]) { const l = new THREE.PointLight('#fff1d6', 6, 7, 1.6); l.position.set(x, 2.8, z); s.add(l); }
  const tray = d.getObjectByName('food-tray')!; s.attach(tray); return {tray}; };
const trayArms: FrontOpts['armPose'] = (side, S, g) => [S, [S[0] + side * 16 * g.u, S[1] + .32 * g.HH], [g.tcx + side * 20 * g.u, S[1] + .28 * g.HH]];
const trayOn = (d: Diner, a: Actor, t: number) => { d.tray.position.set(a.k.mesh.position.x, 1.08 + .015 * Math.sin(t * 20), -1.0); d.tray.rotation.set(.12, 0, -.1 + .12 * Math.sin(t * 9)); };
const friesRain = (c: Ctx, n = 40) => { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(.012, .012, .09), new THREE.MeshStandardMaterial({color: '#f2c14a', roughness: .7}), n); im.castShadow = true; c.scene.add(im);
  const r = rng(13), S = Array.from({length: n}, () => [r() - .5, r(), r() - .5, r() * 6, r() * 6]), d = new THREE.Object3D();
  return (t: number) => { S.forEach(([vx, vy, vz, a, b], i) => { const tt = Math.max(0, t - .12), y = 1.3 + (2.6 + vy) * tt - .5 * G * tt * tt;
    d.position.set(-.1 + vx * 1.6 * tt, Math.max(.035, y), -.9 + vz * 1.2 * tt); d.rotation.set(y > .035 ? a + 9 * tt : Math.PI / 2, b + 5 * tt, 0); d.scale.setScalar(t > .1 ? 1 : 0); d.updateMatrix(); im.setMatrixAt(i, d.matrix); });
    im.instanceMatrix.needsUpdate = true; }; };

// ---------- magnifier bubbles (13: wheel on ice, 17: grains crushed) ----------
const ink = '#1d1a18';
/** a big round magnifier near the top, tail pointing at the screen centre (the camera looks at the contact point) */
const Bubble: React.FC<{k: number; kind: 'ice' | 'crush'; t: number; p: number}> = ({k, kind, t, p}) => {
  const cx = 540, cy = 560, R = 330, rot = kind === 'ice' ? t * 520 : p * 40, wy = kind === 'ice' ? 700 : 690 + 18 * p;
  const grains = [-150, -95, -40, 15, 70, 125];
  return <AbsoluteFill><svg viewBox="0 0 1080 1920" width="100%" height="100%"><defs>
      <linearGradient id="steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#eef2f6" /><stop offset=".45" stopColor="#aeb8c3" /><stop offset="1" stopColor="#6f7a86" /></linearGradient>
      <radialGradient id="wheelG" cx=".5" cy=".35" r=".7"><stop offset="0" stopColor="#c9d1d9" /><stop offset="1" stopColor="#59636e" /></radialGradient>
      <linearGradient id="iceG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f4fbff" /><stop offset="1" stopColor="#8fd0ff" /></linearGradient>
      <radialGradient id="sandG" cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#f7dca6" /><stop offset="1" stopColor="#c08a45" /></radialGradient>
      <radialGradient id="glass" cx=".35" cy=".25" r=".9"><stop offset="0" stopColor="rgba(255,255,255,.35)" /><stop offset=".5" stopColor="rgba(255,255,255,0)" /></radialGradient>
      <clipPath id="lens"><circle cx={cx} cy={cy} r={R} /></clipPath>
      <filter id="drop" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="14" stdDeviation="16" floodColor="#000" floodOpacity=".35" /></filter></defs>
    <g transform={`translate(${cx} ${cy}) scale(${k}) translate(${-cx} ${-cy})`}>
      <path d={`M ${cx - 70} ${cy + R - 20} L 540 ${960 - 30} L ${cx + 70} ${cy + R - 20} Z`} fill="#ffffff" stroke={ink} strokeWidth={10} strokeLinejoin="round" filter="url(#drop)" />
      <circle cx={cx} cy={cy} r={R + 14} fill="#ffffff" stroke={ink} strokeWidth={12} filter="url(#drop)" />
      <g clipPath="url(#lens)"><rect x={cx - R} y={cy - R} width={2 * R} height={2 * R} fill="#dfe9f2" />
        {/* rail head */}<rect x={cx - R} y={wy + (kind === 'ice' ? 44 : 30)} width={2 * R} height={400} fill="url(#steel)" stroke={ink} strokeWidth={8} />
        {kind === 'ice' && <g><rect x={cx - R} y={wy} width={2 * R} height={44} fill="url(#iceG)" stroke={ink} strokeWidth={6} />
          {[0, 1, 2, 3, 4].map(i => { const x = cx - R + ((i * 170 - t * 900) % (2 * R + 200) + 2 * R + 200) % (2 * R + 200) - 100; return <path key={i} d={`M ${x} ${wy + 14} l 70 0`} stroke="#ffffff" strokeWidth={8} strokeLinecap="round" />; })}
          {[0, 1, 2].map(i => <path key={'s' + i} d={`M ${cx + 40 + i * 34} ${wy - 6 - i * 16} l 60 -6`} stroke="#ff6a3d" strokeWidth={9} strokeLinecap="round" opacity={.55 + .45 * Math.sin(t * 30 + i)} />)}</g>}
        {kind === 'crush' && grains.map((gx, i) => { const r0 = 26, sq = clamp01(p * 1.4 - i * .05), rx = r0 * (1 + .7 * sq), ry = r0 * (1 - .62 * sq);
          return <g key={i}><ellipse cx={cx + gx} cy={wy + 30 - ry} rx={rx} ry={ry} fill="url(#sandG)" stroke={ink} strokeWidth={6} />
            {sq > .3 && <g stroke={ink} strokeWidth={5} fill="none" opacity={clamp01((sq - .3) * 3)}><path d={`M ${cx + gx - 8} ${wy + 32} l 6 ${22 * sq} l -7 ${16 * sq}`} /><path d={`M ${cx + gx + 10} ${wy + 30 - 2 * ry} l 5 ${-24 * sq} l -6 ${-14 * sq}`} /></g>}</g>; })}
        {/* the wheel: only its bottom arc shows */}
        <g transform={`translate(${cx - 40} ${wy - 560}) rotate(${rot})`}><circle r={560} fill="url(#wheelG)" stroke={ink} strokeWidth={12} />
          {Array.from({length: 12}, (_, i) => <line key={i} x1={0} y1={0} x2={480 * Math.cos(i * Math.PI / 6)} y2={480 * Math.sin(i * Math.PI / 6)} stroke="#4a535c" strokeWidth={26} />)}<circle r={480} fill="none" stroke={ink} strokeWidth={8} /></g>
        {kind === 'crush' && [-1, 1].map(s => <g key={s} transform={`translate(${cx + s * 150} ${cy - 210 + 14 * Math.sin(t * 9)})`}><path d="M -16 -60 L 16 -60 L 16 0 L 40 0 L 0 46 L -40 0 L -16 0 Z" fill="#ff5a3c" stroke={ink} strokeWidth={8} strokeLinejoin="round" /></g>)}
        <circle cx={cx} cy={cy} r={R} fill="url(#glass)" /></g>
      <circle cx={cx} cy={cy} r={R} fill="none" stroke={ink} strokeWidth={10} /></g>
  </svg></AbsoluteFill>; };
/** a sunburst behind a word tag */
const Burst: React.FC<{k: number; t: number; y: string}> = ({k, t, y}) => <AbsoluteFill><svg viewBox="0 0 1080 1920" width="100%" height="100%">
  <g transform={`translate(540 ${parseFloat(y) / 100 * 1920}) scale(${k}) rotate(${t * 20})`}>{Array.from({length: 14}, (_, i) => <path key={i} d={`M 0 0 L ${300 * Math.cos(i * .449 - .1)} ${300 * Math.sin(i * .449 - .1)} L ${300 * Math.cos(i * .449 + .1)} ${300 * Math.sin(i * .449 + .1)} Z`} fill="#ffd23a" opacity={.55} />)}</g></svg></AbsoluteFill>;

// ---------- overlays ----------
const captionAt = (t: number) => { const idx = W.findIndex(w => t >= w.start - .05 && t < w.end + .25); if (idx < 0) return {words: [] as string[], active: -1};
  const first = W.findIndex(w => w.line === W[idx].line), g = first + Math.floor((idx - first) / 3) * 3;
  const grp = W.slice(g, g + 3).filter(w => w.line === W[idx].line);
  const active = grp.findIndex(w => t >= w.start - .03 && t < w.end + .08);
  return {words: grp.map(w => w.word.replace(/\.\.\.|[.,!?:"]/g, '')), active}; };
const Tag: React.FC<{s: string; col: string; x: string; y: string; sc: number; k: number; size?: number}> = ({s, col, x, y, sc, k, size = 76}) => <div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${sc * k})`,
  fontFamily: FONT, fontSize: size, color: col, WebkitTextStroke: '10px #111', paintOrder: 'stroke fill', whiteSpace: 'pre', textAlign: 'center', lineHeight: 1.05}}>{s}</div>;

export const SandShort: React.FC = () => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const [st, setSt] = useState<{env: THREE.DataTexture} | null>(null);
  const [handle] = useState(() => delayRender('assets'));
  useLayoutEffect(() => { const ld = new GLTFLoader();
    Promise.all([Promise.all(IDS.map(id => ld.loadAsync(staticFile(`sr/${id}.glb`)).then(g => [id, g.scene] as const))), new RGBELoader().loadAsync(staticFile('lib/meadow_2.hdr')),
      Promise.all([1, 2, 3, 4, 5].map(i => ld.loadAsync(staticFile(`lib/stylized-nature-megakit/pine-${i}.glb`)).then(g => g.scene))), document.fonts.load('120px LilitaOneLocal').catch(() => null)])
      .then(([a, env, pines]) => { for (const [, g] of a) softShade(g); LIB = Object.fromEntries(a); fixSill(LIB['locomotive']); PINES = pines; setSt({env}); continueRender(handle); })
      .catch(e => { console.error(e); continueRender(handle); }); }, [handle]);
  const S = useRef<{renderer?: THREE.WebGLRenderer; pic?: number; scene?: THREE.Scene; camera?: THREE.PerspectiveCamera; composer?: EffectComposer; lens?: LensBlur; upd?: Upd; ctx?: Ctx}>({});
  useLayoutEffect(() => () => { S.current.composer?.dispose(); S.current.renderer?.dispose(); }, []);
  useLayoutEffect(() => {
    if (!st) return; const R = S.current;
    if (!R.renderer) { R.renderer = new THREE.WebGLRenderer({canvas: canvas.current!, antialias: false, preserveDrawingBuffer: true}); R.renderer.setSize(width, height, false); }
    const shot = shotAt(frame);
    if (R.pic !== shot.pic) {
      R.composer?.dispose();
      const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, width / height, .03, 3000); camera.layers.enable(NOINK);
      const ctx: Ctx = {scene, camera, env: st.env, renderer: R.renderer, look: [0, 0, 0], dof: 0, shake: 0};
      R.upd = B[shot.pic](ctx);
      const {composer, lens} = makePost(R.renderer, scene, camera, width, height);
      Object.assign(R, {pic: shot.pic, scene, camera, composer, lens, ctx});
    }
    const local = frame - shot.a;
    R.upd!(frame, local); R.camera!.updateProjectionMatrix();
    R.lens!.focus = R.camera!.position.distanceTo(new THREE.Vector3(...R.ctx!.look)); R.lens!.cInf = R.ctx!.dof;
    R.camera!.updateMatrixWorld(); R.scene!.updateMatrixWorld(true); faceCards(R.scene!, R.camera!);
    R.composer!.render();
  }, [frame, width, height, st]);
  const cap = captionAt(frame / FPS), capText = cap.words.join(' '), sc = width / 1080, pic = shotAt(frame).pic;
  return <AbsoluteFill style={{background: '#000'}}>
    <canvas ref={canvas} style={{width: '100%', height: '100%', display: 'block'}} />
    {pic === 13 && <Bubble kind="ice" k={pop(frame, A(13) + 8)} t={frame / FPS} p={0} />}
    {pic === 17 && <Bubble kind="crush" k={pop(frame, A(17) + 4)} t={frame / FPS} p={clamp01((frame - A(17) - 10) / 40)} />}
    {pic === 18 && frame >= T('L08', 14) && <Burst k={pop(frame, T('L08', 14))} t={frame / FPS} y="20%" />}
    {pic === 19 && frame >= T('L09', 7) && <Tag s="SAND" col="#ffd23a" x="50%" y="30%" sc={sc} k={pop(frame, T('L09', 7))} size={110} />}
    {pic === 9 && frame >= T('L04', 25) && <Tag s="ICE" col="#bfe6ff" x="64%" y="46%" sc={sc} k={pop(frame, T('L04', 25))} size={120} />}
    {pic === 13 && frame >= T('L07', 6) && <Tag s="ICE" col="#bfe6ff" x="50%" y="12%" sc={sc} k={pop(frame, T('L07', 6))} size={100} />}
    {pic === 18 && frame >= T('L08', 14) && <Tag s="GRIP" col="#ffd23a" x="50%" y="20%" sc={sc} k={pop(frame, T('L08', 14))} size={120} />}
    <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: CAPTION_MID}}><div style={{transform: `scale(${sc * 1.12})`, transformOrigin: '50% 100%', display: 'flex', justifyContent: 'center', width: '100%'}}><div style={captionCss(capText)}>
      {cap.words.map((w, i) => <span key={i} style={i === cap.active ? {...captionWord, ...captionActive} : captionWord}>{w}</span>)}</div></div></AbsoluteFill>
  </AbsoluteFill>;
};
