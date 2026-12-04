// sky-ball look test (2026-12-04): Codex v2 sets in our v3 light + post, PBR kept. One view per frame:
//   0 atrium deck at the ball  1 atrium floor looking up  2 rival office  3 street between towers
//   4 rival crown exterior     5 aerial wide              6 bus aisle
import React, {useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {RGBELoader} from 'three/examples/jsm/loaders/RGBELoader.js';
import {lightRig, makePost, shadowAll} from './kit/world';
import {NOINK} from '../../../../templates/bridge/ink';

const IDS = ['tower-101', 'damper-atrium', 'rival-tower', 'rival-office', 'city-plaza', 'tower-crane', 'small-props'] as const;
type Lib = Record<(typeof IDS)[number], THREE.Object3D>;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const T101 = V(40, 0, 0), RIV = V(-40, 0, 0), ATR = V(40, 380, 0), BALL = V(40, 386.55, 0), OFF = V(-39.3, 392, 0), BUS = V(12, 0, -70);

type View = {pos: THREE.Vector3; look: THREE.Vector3; fov: number; focus: number; blur: number; fog: [number, number]; sunAt: THREE.Vector3; shadow: number; interior?: boolean};
const VIEWS: View[] = [
  {pos: V(47.5, 387.9, -7.5), look: V(40, 386.8, 0), fov: 44, focus: 10.5, blur: 3, fog: [400, 4000], sunAt: BALL, shadow: 20, interior: true},
  {pos: V(46, 381.7, -6.5), look: V(40, 392, 0), fov: 50, focus: 8, blur: 2, fog: [400, 4000], sunAt: BALL, shadow: 20, interior: true},
  {pos: V(-39.3, 393.6, -10.5), look: V(-38.5, 392.9, 0), fov: 46, focus: 10, blur: 3, fog: [400, 4000], sunAt: OFF, shadow: 14, interior: true},
  {pos: V(4, 1.7, -55), look: V(0, 160, 10), fov: 55, focus: 60, blur: 0, fog: [600, 3500], sunAt: V(0, 0, 0), shadow: 120},
  {pos: V(25, 380, -70), look: V(-40, 370, 0), fov: 40, focus: 90, blur: 0, fog: [600, 3500], sunAt: V(-40, 370, 0), shadow: 60},
  {pos: V(260, 520, -620), look: V(0, 230, 0), fov: 40, focus: 700, blur: 0, fog: [900, 5000], sunAt: V(0, 200, 0), shadow: 500},
  {pos: V(0, 1.7, -95), look: V(10, 12, 0), fov: 50, focus: 40, blur: 1, fog: [500, 3500], sunAt: V(0, 0, -60), shadow: 90},
  {pos: V(75, 1.7, -110), look: V(40, 6, -30), fov: 50, focus: 35, blur: 1, fog: [500, 3500], sunAt: V(55, 0, -70), shadow: 90},
  {pos: V(-30, 28, -150), look: V(10, 0, -40), fov: 48, focus: 110, blur: 0, fog: [600, 3500], sunAt: V(0, 0, -80), shadow: 140},
  {pos: V(12, 1.75, -75.2), look: V(12, 1.4, -64), fov: 55, focus: 5, blur: 2, fog: [400, 4000], sunAt: BUS, shadow: 16, interior: true},
];

const prep = (o: THREE.Object3D) => { shadowAll(o); o.traverse(x => { const m = x as THREE.Mesh; if (!m.isMesh) return;
  for (const mt of ([] as THREE.Material[]).concat(m.material)) { const s = mt as THREE.MeshStandardMaterial; if (s.map) s.map.anisotropy = 8;
    if (/glass|window/.test(s.name)) { m.castShadow = false; } } }); return o; };

export const LookTest: React.FC = () => {
  const canvas = useRef<HTMLCanvasElement>(null), frame = useCurrentFrame(), {width, height} = useVideoConfig();
  const [data, setData] = useState<{lib: Lib; env: THREE.DataTexture} | null>(null), [h] = useState(() => delayRender('assets', {timeoutInMilliseconds: 170000}));
  useLayoutEffect(() => { const ld = new GLTFLoader();
    Promise.all([Promise.all(IDS.map(id => ld.loadAsync(staticFile(`sb/${id}.glb`)).then(g => [id, prep(g.scene)] as const))), new RGBELoader().loadAsync(staticFile('lib/meadow_2.hdr'))])
      .then(([gs, env]) => { setData({lib: Object.fromEntries(gs) as Lib, env}); continueRender(h); }); }, [h]);
  useLayoutEffect(() => {
    if (!data) return; const {lib, env} = data, v = VIEWS[Math.min(frame, VIEWS.length - 1)];
    const renderer = new THREE.WebGLRenderer({canvas: canvas.current!, antialias: false, preserveDrawingBuffer: true}); renderer.setSize(width, height, false);
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(v.fov, width / height, .05, 8000); camera.layers.enable(NOINK);
    const rig = lightRig(renderer, scene, env, {pal: 'day'}); scene.fog = new THREE.Fog('#c4d8ea', v.fog[0], v.fog[1]); scene.environmentIntensity = .45;
    rig.sun.position.copy(v.sunAt).add(V(-260, 300, -180)); rig.sun.target.position.copy(v.sunAt); rig.sun.shadow.camera.far = 1200;
    Object.assign(rig.sun.shadow.camera, {left: -v.shadow, right: v.shadow, top: v.shadow, bottom: -v.shadow}); rig.sun.shadow.camera.updateProjectionMatrix();
    const city = lib['city-plaza']; scene.add(city);
    const queue = city.getObjectByName('ticket-queue'); if (queue) queue.visible = false;
    const tower = lib['tower-101']; tower.position.copy(T101); scene.add(tower);
    const atr = lib['damper-atrium']; atr.position.copy(ATR); scene.add(atr);
    const riv = lib['rival-tower']; riv.position.copy(RIV); scene.add(riv);
    const off = lib['rival-office']; off.position.copy(OFF); scene.add(off);
    const crane = lib['tower-crane']; crane.position.copy(T101).add(V(-11, 410, 0)); scene.add(crane);
    const sp = lib['small-props']; sp.position.copy(BUS); scene.add(sp);
    for (const n of ['tea-cup', 'hard-hat']) { const o = sp.getObjectByName(n); if (o) o.visible = false; }
    const door = sp.getObjectByName('bus-door'); if (door) door.visible = false;
    if (v.interior) {   // set lighting the way the scene will: warm practicals + spots on the hero
      scene.updateMatrixWorld(true);
      if (frame <= 1) for (let i = 1; i <= 8; i++) { const n = atr.getObjectByName(`spot-0${i}`); if (!n) continue;
        const s = new THREE.SpotLight('#ffe2b0', 900, 45, .32, .6, 1.6); n.getWorldPosition(s.position); s.target.position.copy(BALL); scene.add(s, s.target); }
      if (frame <= 1) { const k = new THREE.PointLight('#ffcf8a', 300, 30, 1.6); k.position.copy(ATR).add(V(0, 20, 0)); scene.add(k); }
      if (frame === 2) { const ch = off.getObjectByName('chandelier'), p = V(0, 0, 0); ch ? ch.getWorldPosition(p) : p.copy(OFF).add(V(0, 3.2, 0));
        const k = new THREE.PointLight('#ffc98a', 120, 16, 1.6); k.position.copy(p).add(V(0, -.4, 0)); k.castShadow = true; scene.add(k); }
      if (frame === 9) { const k = new THREE.PointLight('#fff1d6', 8, 14, 1.6); k.position.copy(BUS).add(V(0, 2.6, 0)); scene.add(k); }
    }
    camera.position.copy(v.pos); camera.lookAt(v.look); camera.updateMatrixWorld();
    const {composer, lens} = makePost(renderer, scene, camera, width, height); lens.focus = v.focus; lens.cInf = v.blur;
    composer.render();
    return () => { for (const o of [city, tower, atr, riv, off, crane, sp]) scene.remove(o); composer.dispose(); renderer.dispose(); };
  }, [data, frame, width, height]);
  return <AbsoluteFill style={{background: '#000'}}><canvas ref={canvas} style={{width: '100%', height: '100%'}} /></AbsoluteFill>;
};
