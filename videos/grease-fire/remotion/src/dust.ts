// Dust and poofs (owner 2026-12-04: "enhance poofs and dust from crashes to look a lot better").
// Camera-facing puff sprites from painted cloud textures (a cluster of soft lobes, lit from above, darker underside),
// alpha-blended and sorted back-to-front each frame. Each puff billows (grows fast then slow), rises, drifts, turns
// slowly and fades. Fog applied by hand so far puffs sit in the storm haze.
import * as THREE from 'three';
import {NOINK} from '../../../../templates/bridge/ink';
import {untone} from '../../../../templates/bridge/shade';

const rnd = (i: number, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const puffAtlas = () => { const S = 256, c = document.createElement('canvas'); c.width = S * 4; c.height = S; const g = c.getContext('2d')!;
  for (let v = 0; v < 4; v++) { const ox = v * S;
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < 16; i++) { const a = rnd(v * 50 + i, 1) * Math.PI * 2, d = 38 * Math.sqrt(rnd(v * 50 + i, 2)), r = 34 + 30 * rnd(v * 50 + i, 3);
      const x = ox + S / 2 + Math.cos(a) * d, y = S / 2 + Math.sin(a) * d * .8 + 6;
      const gr = g.createRadialGradient(x - r * .25, y - r * .35, r * .1, x, y, r);
      if (pass === 0) { gr.addColorStop(0, 'rgba(0,0,0,.9)'); gr.addColorStop(.75, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); }   // alpha body
      else { gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(.55, 'rgba(225,225,225,.5)'); gr.addColorStop(1, 'rgba(160,160,160,0)'); }   // light on the upper-left of each lobe
      g.globalCompositeOperation = pass === 0 ? 'source-over' : 'source-atop'; g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); } }
  g.globalCompositeOperation = 'source-over';
  // R,G,B = light (white lobes over dark body), A = density
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t; };

export type Puff = {p: THREE.Vector3; size: number; alpha: number; rot: number; v: number; shade: number};
export type Dust = {mesh: THREE.Mesh; set: (puffs: Puff[], cam: THREE.Vector3, fog: THREE.Fog, light: number) => void};
export const makeDust = (max = 700, lit = '#efe3cc', dark = '#8d7b64'): Dust => {
  const base = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv);
  const aP = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3), aS = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4);
  g.setAttribute('iP', aP); g.setAttribute('iS', aS); g.instanceCount = 0;
  const U = {map: {value: puffAtlas()}, lit: {value: untone(lit)}, dark: {value: untone(dark)}, fogC: {value: new THREE.Color()}, fogN: {value: 100}, fogF: {value: 1000}, light: {value: 1}};
  const m = new THREE.ShaderMaterial({uniforms: U, transparent: true, depthWrite: false,
    vertexShader: `attribute vec3 iP; attribute vec4 iS; varying vec2 vUv; varying float vA; varying float vD; varying float vSh;
      void main(){ float c = cos(iS.z), s = sin(iS.z); vec2 q = vec2(c * position.x - s * position.y, s * position.x + c * position.y) * iS.x;
        vec4 mv = modelViewMatrix * vec4(iP, 1.0); mv.xy += q; gl_Position = projectionMatrix * mv;
        float v = floor(fract(iS.w) * 4.0 + .01); vUv = vec2((uv.x + v) / 4.0, uv.y); vA = iS.y; vD = -mv.z; vSh = floor(iS.w) / 100.0; }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 lit, dark, fogC; uniform float fogN, fogF, light; varying vec2 vUv; varying float vA; varying float vD; varying float vSh;
      void main(){ vec4 t = texture2D(map, vUv); float a = t.a * vA; if (a < .004) discard;
        vec3 col = mix(dark, lit, clamp(t.r * 1.15, 0.0, 1.0)) * (.55 + .45 * light) * (.85 + .3 * vSh);
        col = mix(col, fogC, smoothstep(fogN, fogF, vD)); gl_FragColor = vec4(col, a); }`});
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.layers.set(NOINK); mesh.renderOrder = 5;
  const tmp: {d: number; q: Puff}[] = [];
  return {mesh, set: (puffs, cam, fog, light) => {
    tmp.length = 0; for (const q of puffs) if (q.alpha > .003 && q.size > .01) tmp.push({d: q.p.distanceToSquared(cam), q});
    tmp.sort((a, b) => b.d - a.d); const n = Math.min(max, tmp.length);
    for (let i = 0; i < n; i++) { const q = tmp[i].q; aP.setXYZ(i, q.p.x, q.p.y, q.p.z); aS.setXYZW(i, q.size, q.alpha, q.rot, Math.floor(q.shade * 100) + (q.v % 4) / 4 + .01); }
    aP.needsUpdate = aS.needsUpdate = true; g.instanceCount = n;
    U.fogC.value.copy(fog.color); U.fogN.value = fog.near; U.fogF.value = fog.far; U.light.value = light; }};
};

/** a billowing burst: n puffs from `at`, spreading over `spread` (m) and rising `rise`, starting t0 */
export const burst = (out: Puff[], t: number, t0: number, seed: number, n: number, at: THREE.Vector3, o: {size: number; spread: number; rise: number; life: number; along?: THREE.Vector3; alongLen?: number; stagger?: number}) => {
  for (let i = 0; i < n; i++) { const s0 = t0 + (o.stagger ?? 0) * rnd(seed + i, 1), k = t - s0; if (k <= 0 || k > o.life) continue;
    const u = k / o.life, grow = 1 - Math.exp(-k * 2.4), a = rnd(seed + i, 2) * Math.PI * 2, rr = Math.sqrt(rnd(seed + i, 3));
    const al = o.along ? (rnd(seed + i, 4) * (o.alongLen ?? 0)) : 0;
    const p = at.clone().add(new THREE.Vector3(Math.cos(a) * rr * o.spread * (.25 + .75 * grow), o.rise * grow * (.3 + .7 * rnd(seed + i, 5)) + o.size * .25, Math.sin(a) * rr * o.spread * (.25 + .75 * grow)));
    if (o.along) p.addScaledVector(o.along, al);
    out.push({p, size: o.size * (.45 + .8 * rnd(seed + i, 6)) * (.35 + .9 * grow), alpha: Math.min(1, k * 6) * (1 - u * u) * (.55 + .4 * rnd(seed + i, 7)), rot: rnd(seed + i, 8) * 6.28 + k * (rnd(seed + i, 9) - .5) * .6, v: i, shade: .2 + .8 * rnd(seed + i, 10)}); }
};
