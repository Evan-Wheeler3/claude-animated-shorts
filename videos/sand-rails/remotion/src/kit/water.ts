// Water that reads as water (owner 2026-12-01, orange-freeze): never white orbs. Blue streaks stretched along their
// velocity, a continuous blue jet (tube along the arc) for a hose, and a real hose from a coil to a brass nozzle.
// Usage: const w = drops(scene, 140, .012); w(p0, v, t, life, spread, on)   const j = stream(scene); const end = j(p0, v, .42, t)
//        const h = hose(scene, coilModel?); const tip = h(feet, hand, dir)   (spray from `tip`, not from the hand)
import * as THREE from 'three';
import {NOINK} from '../../../../../templates/bridge/ink';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const rnd = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
export const WATER = () => new THREE.MeshStandardMaterial({color: '#2f9bff', roughness: .05, transparent: true, opacity: .72, emissive: '#7fc6ff', emissiveIntensity: .35, depthWrite: false});
const DROP = new THREE.CapsuleGeometry(.5, 1, 3, 8);

/** n droplets on parabolic arcs from p0 with velocity v (m/s), each `life` s long; t = seconds (continuous) */
export const drops = (scene: THREE.Scene, n: number, size = .02) => { const m = new THREE.InstancedMesh(DROP, WATER(), n);
  m.layers.set(NOINK); scene.add(m); const M = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), up = V(0, 1, 0);
  return (p0: THREE.Vector3, v: THREE.Vector3, t: number, life = .8, spread = .12, on = 1) => { for (let i = 0; i < n; i++) { const a = ((t + i * life / n) % life), k = on > rnd(i, 9) ? 1 : 0;
    const v0 = v.clone().add(V((rnd(i, 1) - .5) * spread, (rnd(i, 2) - .5) * spread, (rnd(i, 3) - .5) * spread).multiplyScalar(v.length()));
    const p = p0.clone().addScaledVector(v0, a).add(V(0, -4.9 * a * a, 0)), vel = v0.clone().add(V(0, -9.8 * a, 0));
    q.setFromUnitVectors(up, vel.clone().normalize()); const w = size * k * (1 - .3 * a / life); sc.set(w, w * (2.5 + .06 * vel.length() / Math.max(size, .004) * .02), w);
    M.compose(p, q, sc); m.setMatrixAt(i, M); } m.instanceMatrix.needsUpdate = true; }; };

/** a continuous water jet along the arc from p0 (velocity v), `len` seconds of flight long; returns the jet's end point */
export const stream = (scene: THREE.Scene, r = .012) => { const mesh = new THREE.Mesh(new THREE.BufferGeometry(), WATER()); mesh.layers.set(NOINK); scene.add(mesh);
  const core = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({color: '#dff2ff', transparent: true, opacity: .55, depthWrite: false})); core.layers.set(NOINK); scene.add(core);
  return (p0: THREE.Vector3, v: THREE.Vector3, len = .35, t = 0, on = 1) => { mesh.visible = core.visible = on > 0; if (!on) return undefined;
    const pts = Array.from({length: 24}, (_, i) => { const a = i / 23 * len, wob = .006 * Math.sin(t * 30 + i); return p0.clone().addScaledVector(v, a).add(V(wob, -4.9 * a * a, 0)); });
    const curve = new THREE.CatmullRomCurve3(pts); mesh.geometry.dispose(); mesh.geometry = new THREE.TubeGeometry(curve, 40, r * on, 8, false);
    core.geometry.dispose(); core.geometry = new THREE.TubeGeometry(curve, 40, r * .35 * on, 6, false); return pts[pts.length - 1]; }; };

/** a green garden hose from a coil on the ground up to the hand, brass nozzle along `dir`; returns the nozzle tip */
export const hose = (scene: THREE.Scene, coil?: THREE.Object3D) => { const mat = new THREE.MeshStandardMaterial({color: '#2f8f3a', roughness: .55}), tube = new THREE.Mesh(new THREE.BufferGeometry(), mat); tube.castShadow = true; scene.add(tube);
  if (coil) scene.add(coil); const noz = new THREE.Mesh(new THREE.CylinderGeometry(.012, .02, .14, 12), new THREE.MeshStandardMaterial({color: '#c9a23a', roughness: .35, metalness: .8})); noz.castShadow = true; scene.add(noz);
  return (feet: THREE.Vector3, hand: THREE.Vector3, dir: THREE.Vector3) => { const start = feet.clone().add(V(-.45, 0, .25)); coil?.position.copy(start);
    const d = dir.clone().normalize(), tip = hand.clone(), back = tip.clone().addScaledVector(d, -.25);
    const curve = new THREE.CatmullRomCurve3([start.clone().add(V(.25, .03, 0)), feet.clone().add(V(-.15, .02, -.1)), feet.clone().add(V(.1, .35, -.12)), back.clone().add(V(0, -.25, 0)), back, tip]);
    tube.geometry.dispose(); tube.geometry = new THREE.TubeGeometry(curve, 48, .016, 8, false);
    noz.position.copy(tip).addScaledVector(d, .06); noz.quaternion.setFromUnitVectors(V(0, 1, 0), d); return noz.position.clone().addScaledVector(d, .07); }; };
