// Hold Up kit: canvas character/fx cards (bridge toon.ts drawings) with contact shadows, Lambert conversion, splash and
// wind effects. Copied into each story's remotion/src/kit; story code imports from here.
import * as THREE from 'three';
import {NOINK} from '../../../../../templates/bridge/ink';
import {Pen, fxSplash} from '../../../../../templates/bridge/toon';

export const toLambert = (root: THREE.Object3D) => root.traverse(o => {
  const m = o as THREE.Mesh;
  if (!m.isMesh) return;
  const conv = (x: THREE.Material) => { const s = x as THREE.MeshStandardMaterial; return new THREE.MeshLambertMaterial({color: s.color, map: s.map ?? null, side: s.side, name: s.name}); };
  m.material = Array.isArray(m.material) ? m.material.map(conv) : conv(m.material);
  m.castShadow = m.receiveShadow = true;
});
export const put = <T extends THREE.Object3D>(o: T, p: number[], ry = 0): T => { o.position.set(p[0], p[1], p[2]); o.rotation.y = ry; return o; };

let GRAIN: HTMLCanvasElement | null = null;
/** a fixed 256 px paper-grain tile (multiplied over shaded cards) */
const grain = (g: CanvasRenderingContext2D) => {
  if (!GRAIN) { GRAIN = document.createElement('canvas'); GRAIN.width = GRAIN.height = 256; const c = GRAIN.getContext('2d')!, d = c.createImageData(256, 256);
    let x = 12345; for (let i = 0; i < d.data.length; i += 4) { x = (x * 1103515245 + 12345) & 0x7fffffff; const v = 60 + (x % 196); d.data[i] = v; d.data[i + 1] = v * .95; d.data[i + 2] = v * .9; d.data[i + 3] = 255; }
    c.putImageData(d, 0, 0); }
  return g.createPattern(GRAIN, 'repeat')!;
};
let RAMP: THREE.DataTexture | null = null;
/** soft three-tone cel ramp for lit cards: shade .5, mid .78, lit 1, with soft steps */
const toonRamp = () => { if (RAMP) return RAMP; const N = 64, d = new Uint8Array(N * 4);
  for (let i = 0; i < N; i++) { const t = i / (N - 1), ss = (a: number, b: number) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
    const v = .5 + .28 * ss(.18, .3) + .22 * ss(.5, .62); d.set([v * 255, v * 255, v * 255, 255], i * 4); }
  RAMP = new THREE.DataTexture(d, N, 1); RAMP.magFilter = RAMP.minFilter = THREE.LinearFilter; RAMP.needsUpdate = true; return RAMP; };
/** A canvas card on the NOINK layer. Characters use the 600 x 1000 toon design space (soles at y = 975). */
export class Card {
  mesh: THREE.Mesh;
  canvas: HTMLCanvasElement;
  g: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
  private sized = false;
  constructor(public heightM = 1.75, public res = .5, public dw = 600, public dh = 1000, public figure = true) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = dw * res; this.canvas.height = dh * res;
    this.g = this.canvas.getContext('2d')!;
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    const geo = new THREE.PlaneGeometry(1, 1);
    geo.translate(0, figure ? .5 - (1 - 975 / 1000) : .5, 0);
    this.mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({map: this.tex, alphaTest: figure ? .5 : .02, transparent: !figure, depthWrite: figure, toneMapped: false, side: THREE.DoubleSide}));
    this.mesh.layers.set(NOINK);
    this.mesh.userData.card = true;
    this.mesh.userData.figure = figure;
  }
  /** look v3 LIT CARD (owner 2026-12-03: "shading must be procedural, natural based on surroundings"). The drawing is
   *  flat colour; while drawing, every outlined shape (head, torso, hair, clothes, eyes) is also filled into a label canvas.
   *  Each frame a height field is grown inside every shape (distance to its edge, rounded) and turned into a normal map, so
   *  the card is lit like a set of soft domes by the scene's own lights: sun direction and colour, sky/ground ambient,
   *  lamps, and shadows cast by the set (it receives shadows). Cel steps come from a soft toon ramp; a little emissive keeps
   *  faces readable in deep shade. Turn on with card.light(); paper grain is added over the drawing. */
  lit = false;
  private lab?: HTMLCanvasElement; private labB?: HTMLCanvasElement; private nrm?: HTMLCanvasElement; private ntex?: THREE.CanvasTexture;
  light(o: {emissive?: number; bump?: number} = {}) {
    this.lit = true;
    const S = 2, w = Math.round(this.canvas.width / S), h = Math.round(this.canvas.height / S);
    this.lab = document.createElement('canvas'); this.lab.width = this.canvas.width; this.lab.height = this.canvas.height;
    this.labB = document.createElement('canvas'); this.labB.width = this.canvas.width; this.labB.height = this.canvas.height;
    this.nrm = document.createElement('canvas'); this.nrm.width = w; this.nrm.height = h;
    this.ntex = new THREE.CanvasTexture(this.nrm); this.ntex.colorSpace = THREE.NoColorSpace;
    const m = new THREE.MeshToonMaterial({map: this.tex, normalMap: this.ntex, gradientMap: toonRamp(), alphaTest: .5, side: THREE.DoubleSide,
      emissive: new THREE.Color('#ffffff'), emissiveMap: this.tex, emissiveIntensity: o.emissive ?? .22});
    m.normalScale.set(o.bump ?? 1, o.bump ?? 1);
    // soft ceiling on the light ratio (lit / albedo): shade and colour come from the scene, but a hard sun never blows a white
    // face out (ratio rolls off to ~1.12, keeping its hue). Ratio below ~.9 passes through unchanged.
    m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `
      { vec3 b = max(diffuseColor.rgb, vec3(.02)); vec3 r = outgoingLight / b; float m = max(r.r, max(r.g, r.b));
        float k = m < .9 ? m : .9 + .22 * (1. - exp(-(m - .9) / .22)); outgoingLight = b * r * (k / max(m, 1e-3)); }
      #include <opaque_fragment>`); };
    this.mesh.material = m; this.mesh.receiveShadow = true; this.mesh.castShadow = false;
    // the shadow is cast by an invisible twin 12 cm behind the card, so the card never shadows itself (no acne stripes);
    // when the light comes from behind, the twin shades the whole card, as a real body would
    const twin = new THREE.Mesh(this.mesh.geometry, new THREE.MeshBasicMaterial({colorWrite: false, depthWrite: false}));
    twin.position.z = -.12 / Math.max(.01, this.mesh.scale.z); twin.castShadow = true;
    twin.customDepthMaterial = new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking, map: this.tex, alphaTest: .5});
    twin.layers.set(NOINK); this.mesh.add(twin);
    return this;
  }
  /** surface from the labels (owner 2026-12-03: shading and procedural shadows on bodies and clothing too):
   *  1. every BODY surface (head, torso, limbs, hair locks) is rounded from its own edges (quarter circle, R = .12 W);
   *  2. every OVERLAY (clothes, straps, collar, eyes) lies on the body surface under it, so it wraps around the torso or
   *     head with it, plus a small raised rim of its own (cloth thickness);
   *  3. contact shadow / ambient occlusion: where a pixel sits below its neighbourhood (a strap's edge, under the collar,
   *     the neck under the head) it is darkened by how deep it sits. All of it comes from the drawing's shapes; nothing painted. */
  private buildNormals() {
    const W = this.nrm!.width, H = this.nrm!.height;
    const sm = document.createElement('canvas'); sm.width = W; sm.height = H; const sg = sm.getContext('2d', {willReadFrequently: true})!;
    sg.imageSmoothingEnabled = false;
    const read = (c: HTMLCanvasElement) => { sg.clearRect(0, 0, W, H); sg.drawImage(c, 0, 0, W, H); return sg.getImageData(0, 0, W, H).data; };
    const L = read(this.lab!), LB = read(this.labB!), A = read(this.canvas);
    const n = W * H, BIG = 1e6, idO = new Int32Array(n), idB = new Int32Array(n), ov = new Uint8Array(n), fc = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const a = A[i * 4 + 3] > 100, k = i * 4;
      idO[i] = a ? (L[k + 2] > 128 ? L[k] + 256 * L[k + 1] + 1 : 1) : 0;
      idB[i] = a ? (LB[k + 2] > 128 ? LB[k] + 256 * LB[k + 1] + 1 : 1) : 0;
      ov[i] = a && L[k + 2] > 128 && L[k + 2] < 228 ? 1 : 0;
      fc[i] = a && LB[k + 2] > 228 && LB[k + 2] < 250 ? 1 : 0;
    }
    const dist = (id: Int32Array) => {   // chamfer distance to the shape's edge (alpha edge or a label change)
      const d = new Float32Array(n);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x;
        const e = !id[i] || x === 0 || y === 0 || x === W - 1 || y === H - 1 || id[i - 1] !== id[i] || id[i + 1] !== id[i] || id[i - W] !== id[i] || id[i + W] !== id[i];
        d[i] = !id[i] ? 0 : e ? 1 : BIG; }
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (d[i] <= 1) continue;
        d[i] = Math.min(d[i], d[i - 1] + 1, d[i - W] + 1, d[i - W - 1] + 1.414, d[i - W + 1] + 1.414); }
      for (let y = H - 2; y > 0; y--) for (let x = W - 2; x > 0; x--) { const i = y * W + x; if (d[i] <= 1) continue;
        d[i] = Math.min(d[i], d[i + 1] + 1, d[i + W] + 1, d[i + W + 1] + 1.414, d[i + W - 1] + 1.414); }
      return d;
    };
    const dB = dist(idB), dO = dist(idO), R = .12 * W, Ro = .016 * W, hgt = new Float32Array(n);
    const prof = (d: number, r: number) => { const t = Math.min(d, r) / r; return r * Math.sqrt(Math.max(0, 1 - (1 - t) * (1 - t))); };
    // each body surface is one full rounded form scaled to its own size (its deepest point), so a torso turns from lit to
    // shade across its whole width instead of being flat with a rounded rim
    const dmax = new Map<number, number>(); for (let i = 0; i < n; i++) if (idB[i]) dmax.set(idB[i], Math.max(dmax.get(idB[i]) ?? 0, dB[i]));
    for (let i = 0; i < n; i++) { if (!idB[i]) { hgt[i] = 0; continue; } const Rl = Math.max(3, Math.min(dmax.get(idB[i])!, .3 * W));
      hgt[i] = .9 * prof(dB[i], Rl) + (ov[i] ? prof(dO[i], Ro) : 0); }
    const out = sg.createImageData(W, H), o = out.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, k = i * 4;
      const xl = x > 0 ? hgt[i - 1] : hgt[i], xr = x < W - 1 ? hgt[i + 1] : hgt[i], yu = y > 0 ? hgt[i - W] : hgt[i], yd = y < H - 1 ? hgt[i + W] : hgt[i];
      let nx = -(xr - xl) / 2, ny = (yd - yu) / 2, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
      o[k] = (nx * .5 + .5) * 255; o[k + 1] = (ny * .5 + .5) * 255; o[k + 2] = (nz * .5 + .5) * 255; o[k + 3] = 255; }
    this.nrm!.getContext('2d')!.putImageData(out, 0, 0); this.ntex!.needsUpdate = true;
    // ambient occlusion: blurred height minus height (box blur, 2 separable passes), outside the figure counts as open
    // shadows follow the drawing order (owner 2026-12-03: a shadow coming up onto the chin read as a mistake): every body
    // surface is lifted by its stacking rank, so a later shape (head over torso, hair over head, a front arm over the body)
    // shades what lies under it, never the other way round
    const ids = [...dmax.keys()].sort((a, b) => a - b), rank = new Map(ids.map((id, j) => [id, j])), hz = new Float32Array(n);
    for (let i = 0; i < n; i++) hz[i] = idB[i] ? hgt[i] + rank.get(idB[i])! * .5 * R : 0;
    const r = Math.max(2, Math.round(.03 * W)), tmp = new Float32Array(n);
    const blur = (src: Float32Array) => { const hb = new Float32Array(src);
      for (let pass = 0; pass < 2; pass++) {
        for (let y = 0; y < H; y++) { let acc = 0; const row = y * W;
          for (let x = -r; x < W; x++) { if (x + r < W) acc += hb[row + x + r]; if (x - r - 1 >= 0) acc -= hb[row + x - r - 1]; if (x >= 0) tmp[row + x] = acc / (2 * r + 1); } }
        for (let x = 0; x < W; x++) { let acc = 0;
          for (let y = -r; y < H; y++) { if (y + r < H) acc += tmp[(y + r) * W + x]; if (y - r - 1 >= 0) acc -= tmp[(y - r - 1) * W + x]; if (y >= 0) hb[y * W + x] = acc / (2 * r + 1); } }
      }
      return hb; };
    // depth: how far a pixel sits below its neighbourhood (the shadow, as approved on hair, clothes and face);
    // order: whether anything around it was drawn on top of it. On the face (head skin and the features on it) the shadow
    // is the smaller of the two, so the body under the head never shades the chin; everywhere else depth alone.
    const m = new Float32Array(n); for (let i = 0; i < n; i++) m[i] = idB[i] > 1 ? 1 : 0;   // shapes only (ink lines carry no surface)
    for (let i = 0; i < n; i++) hz[i] *= m[i];
    const hb = blur(hgt), hzb = blur(hz), mb = blur(m);   // order: averaged over the figure only (empty background is not "below")
    const ao = sg.createImageData(W, H), q = ao.data;
    for (let i = 0; i < n; i++) { const k = i * 4;
      const depth = Math.min(1, Math.max(0, hb[i] - hgt[i]) / (.1 * R)), order = Math.min(1, Math.max(0, hzb[i] / Math.max(mb[i], 1e-3) - hz[i]) / (.1 * R));
      const occ = !idB[i] ? 0 : fc[i] ? Math.min(depth, order) : depth, v = 255 * (1 - .55 * occ);
      q[k] = v; q[k + 1] = v * .97; q[k + 2] = v * 1.0; q[k + 3] = idB[i] ? 255 : 0; }   // a touch cool in the crevices
    sg.putImageData(ao, 0, 0);
    const g = this.g; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.imageSmoothingEnabled = true;
    g.drawImage(sm, 0, 0, this.canvas.width, this.canvas.height); g.restore();
  }
  private grain() { const g = this.g; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = .07; g.fillStyle = grain(g); g.fillRect(0, 0, this.canvas.width, this.canvas.height); g.restore(); }
  draw(fn: (p: Pen, g: CanvasRenderingContext2D) => void) {
    const g = this.g;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    g.setTransform(this.res, 0, 0, this.res, 0, 0);
    const pen = new Pen(g);
    if (this.lit) for (const [c, key] of [[this.lab!, 'lab'], [this.labB!, 'labB']] as const) {
      const lg = c.getContext('2d')!; lg.setTransform(1, 0, 0, 1, 0, 0); lg.clearRect(0, 0, c.width, c.height); lg.setTransform(this.res, 0, 0, this.res, 0, 0); pen[key] = lg; }
    fn(pen, g);
    if (this.lit) { this.grain(); this.buildNormals(); }
    if (!this.sized) {
      this.sized = true;
      let h = this.heightM;
      if (this.figure) { // scale so the drawn figure (top of alpha to the soles) is heightM tall
        const d = g.getImageData(0, 0, this.canvas.width, this.canvas.height).data, W = this.canvas.width;
        let top = this.canvas.height;
        for (let y = 0; y < this.canvas.height && top === this.canvas.height; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 128) { top = y; break; }
        h = this.heightM * this.dh / (975 - top / this.res);
      }
      this.mesh.scale.set(h * this.dw / this.dh, h, 1);
    }
    this.tex.needsUpdate = true;
    return this;
  }
}

/** turn every card to face the camera around the world Y axis (cards stay upright even on a heeling ship) */
export const faceCards = (scene: THREE.Scene, camera: THREE.Camera) => {
  const wp = new THREE.Vector3(), pq = new THREE.Quaternion(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  const cards: THREE.Object3D[] = [];
  scene.traverse(o => { if (o.userData.card && !o.userData.fixed) cards.push(o); });
  for (const o of cards) {
    if (o.userData.figure && o.visible) {           // soft contact shadow under the feet (bridge: tight blob ~.5)
      let sh = o.userData.shadow as THREE.Mesh | undefined;
      if (!sh) {
        sh = new THREE.Mesh(SHADOW_GEO, SHADOW_MAT); sh.rotation.x = -Math.PI / 2; sh.layers.set(NOINK); sh.renderOrder = 1;
        o.userData.shadow = sh; o.parent!.add(sh);
      }
      const w = (o as THREE.Mesh).scale.x;
      sh.position.set(o.position.x, o.position.y + .03, o.position.z); sh.scale.set(w * .75, w * .32, 1);
    }
    o.getWorldPosition(wp);
    const flip = o.userData.flip ? Math.PI : 0;
    q.setFromAxisAngle(up, Math.atan2(camera.position.x - wp.x, camera.position.z - wp.z) + flip);
    o.parent!.getWorldQuaternion(pq);
    o.quaternion.copy(pq.invert().multiply(q));
    if (o.userData.roll) o.quaternion.multiply(ROLL.setFromAxisAngle(ZAX, o.userData.roll));   // a card tipping over in its own plane (falls)
  }
};
const ROLL = new THREE.Quaternion(), ZAX = new THREE.Vector3(0, 0, 1);
const SHADOW_GEO = new THREE.CircleGeometry(.5, 24);
const SHADOW_MAT = new THREE.MeshBasicMaterial({color: '#1a1030', transparent: true, opacity: .32, depthWrite: false, toneMapped: false});

export const dot = (r: number, col = '#ffcf3a') => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshBasicMaterial({color: col, depthTest: false, toneMapped: false}));
  m.renderOrder = 999;
  m.layers.set(NOINK);
  return m;
};

/** toon splash card (bridge fxSplash, 800 x 800 design canvas); call .at(t) with t in 0..1 */
export const splash = (parent: THREE.Object3D, pos: number[], size = 4) => {
  const c = new Card(size, .3, 800, 800, false);
  c.mesh.position.set(pos[0], pos[1], pos[2]); parent.add(c.mesh);
  return {c, at: (t: number) => { c.mesh.visible = t > 0 && t < 1; if (c.mesh.visible) c.draw(p => fxSplash(p, t)); }};
};
/** white wind streaks racing across the frame along +X */
export const windStreaks = (scene: THREE.Scene, waterY: number, n = 10) => Array.from({length: n}, (_, i) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(10 + (i % 3) * 5, .25), new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: .8, depthWrite: false, toneMapped: false, side: THREE.DoubleSide}));
  m.rotation.y = -Math.PI / 2; m.layers.set(NOINK); scene.add(m);
  return (t: number) => { const k = (t * 70 + i * 19) % 120; m.position.set(-26 + (i * 13 % 16), waterY + 1 + (i * 37 % 15), -60 + k); (m.material as THREE.MeshBasicMaterial).opacity = .8 * Math.sin(Math.PI * k / 120); };
});

