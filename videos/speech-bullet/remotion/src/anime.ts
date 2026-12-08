// The anime layer for golf-dents (owner 2026-12-07: "cool anime framing and editing and effects but keep our animation
// style and asset style ... impact frames would be cool"). Drawn over the rendered frame on a 2D canvas, all a pure
// function of t: impact-frame spikes, speed lines, focus lines. The look itself (cards, sets) stays STYLE-LOCK.
import * as THREE from 'three';

const rnd = (i: number, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

/** an impact: world time, world point (screen centre), `big` = the hero hits (longer, harsher sequence) */
export type Impact = {t: number; p: THREE.Vector3; big: number};
/** frames of an impact (0-based at 30 fps): big ones run 8 frames, small ones 4 */
export const impactLen = (big: number) => big >= .95 ? 14 : big >= .8 ? 8 : 4;
/** bat-cup (owner 2026-12-07: "impact frame could be a little longer"): the hero hit (big >= .95) runs 14 frames, each look held 2 frames (on twos) */
export const impactPhase = (t: number, list: Impact[]) => { for (const im of list) { const f = Math.floor((t - im.t) * 30 + 1e-4), n = impactLen(im.big); if (f >= 0 && f < n) return {im, f}; } return null; };
/** the anime impact-frame look per frame: CSS filter on the render, a multiply tint, a zoom punch, and the ink colour.
 *  big: white flash -> white-on-black silhouettes -> black-on-red -> inverted again -> colour with a zoom punch.
 *  small: inverted silhouettes -> black-on-red -> colour punch. */
export const impactLook = (f: number, big: number) => {
  const BW = 'blur(3px) grayscale(1) contrast(30) brightness(1.15)', INV = BW + ' invert(1)';
  if (big >= .95) { const R = '#e0141e', L = [
      {filter: 'brightness(4) contrast(.2)', tint: '', zoom: 1.0, ink: '#000', white: 1},
      {filter: INV, tint: '', zoom: 1.05, ink: '#fff', white: 0},
      {filter: BW, tint: R, zoom: 1.1, ink: '#000', white: 0},
      {filter: INV, tint: '', zoom: 1.15, ink: '#fff', white: 0},
      {filter: BW, tint: R, zoom: 1.13, ink: '#000', white: 0},
      {filter: INV, tint: '', zoom: 1.1, ink: '#fff', white: 0},
      {filter: 'saturate(1.6) contrast(1.35)', tint: '', zoom: 1.05, ink: '#fff', white: 0}];
    return L[Math.min(L.length - 1, Math.floor(f / 2))]; }
  const seq = big >= .8
    ? [{filter: 'brightness(4) contrast(.2)', tint: '', zoom: 1.0, ink: '#000', white: 1},
       {filter: INV, tint: '', zoom: 1.05, ink: '#fff', white: 0},
       {filter: BW, tint: '#e0141e', zoom: 1.1, ink: '#000', white: 0},
       {filter: INV, tint: '', zoom: 1.14, ink: '#fff', white: 0},
       {filter: BW, tint: '#e0141e', zoom: 1.12, ink: '#000', white: 0},
       {filter: 'saturate(1.6) contrast(1.35)', tint: '', zoom: 1.09, ink: '#fff', white: 0},
       {filter: 'saturate(1.35) contrast(1.2)', tint: '', zoom: 1.05, ink: '#fff', white: 0},
       {filter: 'saturate(1.15) contrast(1.1)', tint: '', zoom: 1.02, ink: '#fff', white: 0}]
    : [{filter: INV, tint: '', zoom: 1.04, ink: '#fff', white: 0},
       {filter: BW, tint: '#e0141e', zoom: 1.07, ink: '#000', white: 0},
       {filter: 'saturate(1.5) contrast(1.3)', tint: '', zoom: 1.05, ink: '#fff', white: 0},
       {filter: 'saturate(1.2) contrast(1.1)', tint: '', zoom: 1.02, ink: '#fff', white: 0}];
  return seq[Math.min(f, seq.length - 1)]; };
export const impactFilter = (f: number, big = 0) => impactLook(f, big).filter;

/** the impact burst: a jagged starburst round the centre + heavy tapered ink wedges from the frame edge inward */
export const drawImpact = (g: CanvasRenderingContext2D, W: number, H: number, cx: number, cy: number, f: number, big: number, seed: number) => {
  const L = impactLook(f, big), R = Math.hypot(W, H), sc = W / 1080; if (big >= .95) f = Math.floor(f / 2);
  g.save();
  if (L.white) { g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); }
  const n = 54 + Math.round(30 * big), fade = f >= 5 ? Math.max(0, 1 - (f - 4) / 4) : 1;
  g.fillStyle = L.ink; g.globalAlpha = .95 * fade;
  for (let i = 0; i < n; i++) { const a = (i + .8 * rnd(i, seed + f)) / n * Math.PI * 2, r0 = (.2 + .28 * rnd(i, seed + 1 + f)) * W * (1 + .12 * f), w = (.004 + .016 * rnd(i, seed + 2)) * (1 + .6 * big);
    g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a + w) * R, cy + Math.sin(a + w) * R); g.lineTo(cx + Math.cos(a - w) * R, cy + Math.sin(a - w) * R); g.closePath(); g.fill(); }
  // the starburst core (a spiky white star with an ink edge) on the first frames
  if (f < 4) { const k = 1 + .35 * f, pts = 18 + Math.round(10 * big); g.globalAlpha = 1; g.beginPath();
    for (let i = 0; i <= pts * 2; i++) { const a = i / (pts * 2) * Math.PI * 2, r = (i % 2 ? .05 : .13 + .08 * rnd(i, seed + 5)) * W * k * (.7 + .5 * big); const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.closePath(); g.fillStyle = L.ink === '#000' ? '#ffffff' : '#000000'; g.fill(); g.lineWidth = 8 * sc; g.strokeStyle = L.ink; g.stroke(); }
  g.restore();
};

/** manga speed lines toward a vanishing point: tapered strokes from the frame edge, a clear zone round the centre.
 *  ink '#fff' for the chase (over a bright sky), '#000' for smash zooms */
export const drawSpeedLines = (g: CanvasRenderingContext2D, W: number, H: number, cx: number, cy: number, a: number, t: number, ink = '#ffffff', clear = .3) => {
  if (a <= .01) return; const step = Math.floor(t * 15), R = Math.hypot(W, H);
  g.save(); g.fillStyle = ink;
  for (let i = 0; i < 150; i++) { const ang = rnd(i, step) * Math.PI * 2, r0 = (clear + .35 * rnd(i, step + 1)) * W, w = (.0015 + .006 * rnd(i, step + 3));
    g.globalAlpha = a * (.35 + .6 * rnd(i, step + 2));
    g.beginPath(); g.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0); g.lineTo(cx + Math.cos(ang + w) * R, cy + Math.sin(ang + w) * R); g.lineTo(cx + Math.cos(ang - w) * R, cy + Math.sin(ang - w) * R); g.closePath(); g.fill(); }
  g.restore();
};
/** focus lines (dramatic reaction close-ups): dense dark wedges from the frame edge toward a face */
export const drawFocusLines = (g: CanvasRenderingContext2D, W: number, H: number, cx: number, cy: number, a: number, t: number) => drawSpeedLines(g, W, H, cx, cy, a, t, '#0c0a10', .42);

/** a sakuga swing smear: a tapered crescent through projected points (oldest first), white with an ink edge */
export const drawSmear = (g: CanvasRenderingContext2D, pts: [number, number][], width: number, a: number, col = '#ffffff') => {
  if (pts.length < 3 || a <= .01) return; const L: [number, number][] = [], Rr: [number, number][] = [];
  pts.forEach((p, i) => { const q = pts[Math.min(pts.length - 1, i + 1)], o = pts[Math.max(0, i - 1)], dx = q[0] - o[0], dy = q[1] - o[1], d = Math.hypot(dx, dy) || 1, k = Math.sin(Math.PI * Math.min(1, i / (pts.length - 1) * .95 + .05)) * width * (i / pts.length);
    L.push([p[0] - dy / d * k, p[1] + dx / d * k]); Rr.push([p[0] + dy / d * k * .3, p[1] - dx / d * k * .3]); });
  g.save(); g.globalAlpha = a; g.beginPath(); L.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); for (let i = Rr.length - 1; i >= 0; i--) g.lineTo(Rr[i][0], Rr[i][1]); g.closePath();
  g.fillStyle = col; g.fill(); g.lineWidth = Math.max(3, width * .08); g.strokeStyle = '#111'; g.stroke();
  // speed hatching inside the smear
  g.strokeStyle = 'rgba(120,160,255,.55)'; g.lineWidth = Math.max(1.5, width * .03); for (let j = 1; j < 4; j++) { g.beginPath(); pts.forEach((p, i) => { const x = lerp(p[0], L[i][0], j / 4), y = lerp(p[1], L[i][1], j / 4); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); }
  g.restore(); };

/** a manga sound effect: chunky letters, each jittered, a coloured fill, a white inner line and a heavy ink outline */
export const drawSfx = (g: CanvasRenderingContext2D, W: number, text: string, x: number, y: number, size: number, rot: number, k: number, font: string, fill = '#ffd23a', seed = 1) => {
  if (k < 0 || k > 1) return; const sc = W / 1080, pop = k < .12 ? 1.9 - 7.5 * k : 1 + .04 * Math.sin(k * 40), a = k > .8 ? (1 - k) / .2 : 1;
  g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(rot); g.scale(pop, pop); g.font = `${size * sc}px ${font}`; g.textBaseline = 'middle'; g.lineJoin = 'miter';
  const ws = [...text].map(ch => g.measureText(ch).width * .92), tot = ws.reduce((m, v) => m + v, 0); let cx = -tot / 2;
  [...text].forEach((ch, i) => { const dy = (rnd(i, seed) - .5) * size * .22 * sc, r = (rnd(i, seed + 1) - .5) * .35, s2 = 1 + (rnd(i, seed + 2) - .5) * .25;
    g.save(); g.translate(cx + ws[i] / 2, dy); g.rotate(r); g.scale(s2, s2);
    g.lineWidth = 30 * sc; g.strokeStyle = '#111'; g.strokeText(ch, -ws[i] / 2, 0); g.lineWidth = 12 * sc; g.strokeStyle = '#ffffff'; g.strokeText(ch, -ws[i] / 2, 0);
    g.fillStyle = fill; g.fillText(ch, -ws[i] / 2, 0); g.restore(); cx += ws[i]; });
  g.restore(); };

/** the airflow around a ball, as glowing ribbons in the ball's own plane (L08-L09: "what he cannot see").
 *  Local frame: +x = direction of flight (air streams toward -x), +y up; the group is turned to face the camera.
 *  wake 1 = smooth ball (air lets go early: a big swirling pocket), 0 = dented (air hugs it round the back, small pocket) */
export const makeFlow = (R: number) => {
  const g = new THREE.Group();
  const mat = (col: string) => new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    uniforms: {time: {value: 0}, a: {value: 0}, col: {value: new THREE.Color(col)}},
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float time, a; uniform vec3 col; varying vec2 vU;
      void main(){ float edge = 1. - abs(vU.y * 2. - 1.); float dash = .55 + .45 * smoothstep(.2, .8, fract(vU.x * 9. + time * 2.2));
        float fade = smoothstep(0., .08, vU.x) * smoothstep(1., .85, vU.x); gl_FragColor = vec4(col * dash * 1.6, a * edge * edge * fade); }`});
  const lines: {m: THREE.Mesh; h: number; mat: THREE.ShaderMaterial}[] = [];
  const HS = [-3.2, -2.4, -1.75, -1.3, 1.3, 1.75, 2.4, 3.2];
  for (const h of HS) { const m = mat('#9fe6ff'); const mesh = new THREE.Mesh(new THREE.BufferGeometry(), m); mesh.frustumCulled = false; g.add(mesh); lines.push({m: mesh, h, mat: m}); }
  const swirls: {m: THREE.Mesh; mat: THREE.ShaderMaterial; i: number}[] = [];
  for (let i = 0; i < 7; i++) { const m = mat('#ffd28a'); const mesh = new THREE.Mesh(new THREE.RingGeometry(.75, 1, 40, 1, 0, Math.PI * 1.6), m); mesh.frustumCulled = false; g.add(mesh); swirls.push({m: mesh, mat: m, i}); }
  const N = 90, width = .1 * R;
  /** path of one streamline at offset h (in R) for a wake size */
  const path = (h: number, wake: number) => { const pts: THREE.Vector2[] = [];
    const sep = lerp(-.1, -1.0, 1 - wake);        // where the flow lets go behind the ball (x in R): early when smooth
    for (let i = 0; i <= N; i++) { const x = lerp(7, -10, i / N);
      const r2 = x * x + h * h; let y = h * (1 + Math.min(1.6, 1 / Math.max(.6, r2 / 1.3)) * (Math.abs(h) < 2.6 ? 1 : .5));
      if (x < sep) { const yS = h * (1 + Math.min(1.6, 1 / Math.max(.6, (sep * sep + h * h) / 1.3))), k = Math.min(1, (sep - x) / 6);
        const keep = wake * yS + (1 - wake) * lerp(yS, h * 1.05, k); y = keep; }
      pts.push(new THREE.Vector2(x * R, y * R)); }
    return pts; };
  const ribbon = (pts: THREE.Vector2[]) => { const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = 0; i < pts.length; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], d = b.clone().sub(a).normalize(), nx = -d.y, ny = d.x;
      pos.push(pts[i].x + nx * width, pts[i].y + ny * width, 0, pts[i].x - nx * width, pts[i].y - ny * width, 0); uv.push(1 - i / (pts.length - 1), 1, 1 - i / (pts.length - 1), 0);
      if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); return geo; };
  let lastWake = -1;
  /** per frame: wake 0..1, alpha, time */
  const set = (wake: number, a: number, t: number) => {
    if (Math.abs(wake - lastWake) > .004) { lastWake = wake; for (const l of lines) { l.m.geometry.dispose(); l.m.geometry = ribbon(path(l.h, wake)); } }
    for (const l of lines) { l.mat.uniforms.time.value = t; l.mat.uniforms.a.value = a; }
    // the pocket behind the ball: swirls rolling inside it; its size follows the wake
    const len = lerp(1.2, 6.5, wake), hgt = lerp(.7, 1.6, wake);
    for (const s of swirls) { const ph = ((t * .5 + s.i / swirls.length) % 1), x = -1.1 - ph * len, y = (s.i % 2 ? 1 : -1) * hgt * (.35 + .3 * Math.sin(s.i * 2.1)) * Math.min(1, ph * 3);
      const sz = R * lerp(.35, .9, wake) * (.6 + .6 * Math.sin(Math.PI * ph));
      s.m.position.set(x * R, y * R, .001); s.m.scale.setScalar(sz); s.m.rotation.z = (s.i % 2 ? 1 : -1) * t * 6 + s.i;
      s.mat.uniforms.time.value = t; s.mat.uniforms.a.value = a * Math.sin(Math.PI * ph) * (.35 + .65 * wake); } };
  return {g, set};
};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
