// volcano-bomb look test (2026-12-04): Codex v1 sets in our v3 light + post, one view per frame, for stage-3 acceptance.
// 0 frame-0 bomber close-up over the channel  1 high wide, slope to town  2 secret spot from 30 m  3 cut-away open
// 4 main street at eye height  5 hose yard  6 schoolroom  7 hut from outside the window  8 hut interior  9 airfield row
import React, {useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {RGBELoader} from 'three/examples/jsm/loaders/RGBELoader.js';
import {lightRig, makePost, shadowAll} from './kit/world';
import {NOINK} from '../../../../templates/bridge/ink';

const IDS = ['mauna-loa', 'hilo-town', 'observatory-hut', 'luke-field', 'biplane-bomber', 'small-props'] as const;
type Id = (typeof IDS)[number];
type Lib = Record<Id, THREE.Object3D>;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
// world layout: the town sits past the channel's lower end (-1050, 4.7, 42.5), its uphill fence (local x 112) ~150 m below it
const TOWN = V(-1310, 0, 40), HUT = V(0, 0, 4000), FIELD = V(0, 0, -4000);

type View = {ids: Id[]; pos: (l: Lib) => THREE.Vector3; look: (l: Lib) => THREE.Vector3; fov: number; far?: number; cut?: boolean; planes?: boolean; lava?: boolean; sunAt?: THREE.Vector3; shadow?: number};
const bbox = (o: THREE.Object3D) => new THREE.Box3().setFromObject(o);
const VIEWS: View[] = [
  {ids: ['mauna-loa', 'hilo-town', 'biplane-bomber'], planes: true, lava: true, pos: () => V(753, 503, 3), look: () => V(744, 498, 6), fov: 50, sunAt: V(720, 430, 0), shadow: 60},
  {ids: ['mauna-loa', 'hilo-town'], lava: true, pos: () => V(500, 950, -1100), look: () => V(-700, 60, 0), fov: 50, far: 9000, sunAt: V(0, 200, 0), shadow: 1400},
  {ids: ['mauna-loa'], lava: true, pos: () => V(745, 452, -36), look: () => V(720, 422, 0), fov: 46, sunAt: V(720, 420, 0), shadow: 80},
  {ids: ['mauna-loa'], lava: true, cut: true, pos: () => V(722, 432, -70), look: () => V(720, 418, 0), fov: 50, sunAt: V(720, 420, 0), shadow: 80},
  {ids: ['hilo-town'], pos: () => TOWN.clone().add(V(-70, 2.5, 1)), look: () => TOWN.clone().add(V(20, 3, 0)), fov: 50, sunAt: TOWN, shadow: 120},
  {ids: ['hilo-town'], pos: () => TOWN.clone().add(V(48.5, 1.7, -33)), look: () => TOWN.clone().add(V(53.5, .7, -28.5)), fov: 48, sunAt: TOWN.clone().add(V(52, 0, -29)), shadow: 25},
  {ids: ['hilo-town'], pos: l => { const b = bbox(l['hilo-town'].getObjectByName('schoolroom')!), c = b.getCenter(V(0, 0, 0)); return V(c.x, 1.7, b.min.z - 4.5); },
    look: l => { const b = bbox(l['hilo-town'].getObjectByName('schoolroom')!), c = b.getCenter(V(0, 0, 0)); return V(c.x, 1.5, c.z); }, fov: 55, sunAt: TOWN, shadow: 120},
  {ids: ['observatory-hut', 'mauna-loa'], pos: () => HUT.clone().add(V(.6, 2.1, -5.5)), look: () => HUT.clone().add(V(0, 1.7, 0)), fov: 50, sunAt: HUT, shadow: 20},
  {ids: ['observatory-hut'], pos: () => HUT.clone().add(V(0, 2.0, -1.6)), look: () => HUT.clone().add(V(1.5, 1.2, 1.5)), fov: 70, sunAt: HUT, shadow: 20},
  {ids: ['luke-field', 'biplane-bomber'], planes: true, pos: () => FIELD.clone().add(V(-75, 3.2, -10)), look: () => FIELD.clone().add(V(-20, 3, 8)), fov: 52, sunAt: FIELD, shadow: 120},
];

const prep = (o: THREE.Object3D) => { shadowAll(o); o.traverse(x => { const m = x as THREE.Mesh; if (!m.isMesh) return;
  for (const mt of ([] as THREE.Material[]).concat(m.material)) { const s = mt as THREE.MeshStandardMaterial; if (s.map) s.map.anisotropy = 8; if (/glass|window/.test(s.name)) m.castShadow = false; } }); return o; };

export const LookTest: React.FC = () => {
  const canvas = useRef<HTMLCanvasElement>(null), frame = useCurrentFrame(), {width, height} = useVideoConfig();
  const [data, setData] = useState<{lib: Lib; env: THREE.DataTexture} | null>(null), [h] = useState(() => delayRender('assets', {timeoutInMilliseconds: 170000}));
  useLayoutEffect(() => { const ld = new GLTFLoader();
    Promise.all([Promise.all(IDS.map(id => ld.loadAsync(staticFile(`vb/${id}.glb`)).then(g => [id, prep(g.scene)] as const))), new RGBELoader().loadAsync(staticFile('lib/meadow_2.hdr'))])
      .then(([gs, env]) => { setData({lib: Object.fromEntries(gs) as Lib, env}); continueRender(h); }); }, [h]);
  useLayoutEffect(() => {
    if (!data) return; const {lib, env} = data, v = VIEWS[Math.min(frame, VIEWS.length - 1)];
    const renderer = new THREE.WebGLRenderer({canvas: canvas.current!, antialias: false, preserveDrawingBuffer: true}); renderer.setSize(width, height, false);
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(v.fov, width / height, .05, v.far ?? 6000); camera.layers.enable(NOINK);
    scene.background = new THREE.Color('#9fbfe0');
    const rig = lightRig(renderer, scene, env, {pal: 'day'}); scene.fog = new THREE.Fog('#b9cde0', 900, 7000); scene.environmentIntensity = .45;
    const sunAt = v.sunAt ?? V(0, 0, 0), sh = v.shadow ?? 100;
    rig.sun.position.copy(sunAt).add(V(-300, 400, -220)); rig.sun.target.position.copy(sunAt); rig.sun.shadow.camera.far = 2000;
    Object.assign(rig.sun.shadow.camera, {left: -sh, right: sh, top: sh, bottom: -sh}); rig.sun.shadow.camera.updateProjectionMatrix();
    const added: THREE.Object3D[] = [];
    const put = (o: THREE.Object3D, p: THREE.Vector3) => { o.position.copy(p); scene.add(o); added.push(o); return o; };
    if (v.ids.includes('mauna-loa')) { const m = put(lib['mauna-loa'], V(0, 0, 0)); const c = m.getObjectByName('cut-near'); if (c) c.visible = !v.cut;
      m.traverse(x => { const mm = x as THREE.Mesh; if (!mm.isMesh) return; for (const mt of ([] as THREE.Material[]).concat(mm.material)) {
        const s = mt as THREE.MeshStandardMaterial; if (s.name === 'channel_floor' || s.name === 'crust_seam') { s.emissive = new THREE.Color(v.lava ? '#ff5a10' : '#000000'); s.emissiveIntensity = v.lava ? 1.6 : 0; } } }); }
    if (v.ids.includes('hilo-town')) put(lib['hilo-town'], TOWN);
    if (v.ids.includes('observatory-hut')) put(lib['observatory-hut'], HUT);
    if (v.ids.includes('luke-field')) put(lib['luke-field'], FIELD);
    if (v.planes && v.ids.includes('biplane-bomber')) {
      if (v.ids.includes('luke-field')) for (let i = 0; i < 5; i++) { const p = lib['biplane-bomber'].clone(); p.rotation.y = .5; put(p, FIELD.clone().add(V(-60 + i * 28, 0, 5))); }
      else { const p = lib['biplane-bomber']; p.rotation.set(.42, 0, 0); put(p, V(744, 498, 6)); }   // diving toward -Z... nose down over the channel
    }
    scene.updateMatrixWorld(true);
    camera.position.copy(v.pos(lib)); camera.lookAt(v.look(lib)); camera.updateMatrixWorld();
    const {composer, lens} = makePost(renderer, scene, camera, width, height); lens.focus = camera.position.distanceTo(v.look(lib)); lens.cInf = 1;
    composer.render();
    return () => { for (const o of added) scene.remove(o); composer.dispose(); renderer.dispose(); };
  }, [data, frame, width, height]);
  return <AbsoluteFill style={{background: '#000'}}><canvas ref={canvas} style={{width: '100%', height: '100%'}} /></AbsoluteFill>;
};
