// Our own flat 2D cartoon cast (riflemen, officer, townsfolk, kid, parent) + 2D effects, drawn on a canvas.
// Construction v2 (characters.md, our own cast): superellipse heads (pointed crown 1.75 / full jaw 2.3, chin taper,
// seeded side bulge + tilt), bean torsos, single-stroke limbs with ink-dot hands, a thick-thin plum outline weighted
// away from the light, soft painted crescents, deadpan lidded eyes, no blush, no catchlights.
// Design space 600 x 1000 units (soles at y = 975); the canvas transform scales it.
export const INK = "#241726";
export const SKIN = "#ffe2c2";
const WHITE = "#ffffff";
const MOUTH = "#5a1e28";
const TONGUE = "#e86e78";
type C3 = [number, number, number];
const SH_SKIN: C3 = [0.96, 0.86, 0.84]; // measured shadow/lit ratio on skin heads
const SH_CLOTH: C3 = [0.64, 0.66, 0.74]; // torsos: lit side -> far side ~0.65
const SH_FELT: C3 = [0.62, 0.62, 0.7];

export type Build = "adult" | "stout" | "kid";
export type Outfit = {
  jacket: string; pants: string; boots: string; hat?: string | null; belt?: string | null; buttons?: string; rifle?: boolean;
  sash?: string; sword?: boolean; moustache?: string; skin?: string; head?: number; cap?: string; hair?: string; dress?: string;
  build?: Build;
  /** opt-in 2026-11 "reference" style: limbs = colour of arms + legs (e.g. INK for black stick limbs); face = 'ref' for bold lids/pupils/brows */
  limbs?: string; face?: "ref";
  /** look v3 (2026-12-03): iris colour turns on eye whites + coloured iris + pupil + catchlight */
  iris?: string;
  /** look v3: hand-drawn ink (HAND), flat fills (the scene lights the card: kit/cards.ts lit cards), hair strands */
  hand?: boolean;
  /** look v3 hair + facial hair (owner 2026-12-03 "disappointed in the hair, especially facial hair"): hair is built from
   *  overlapping locks (each its own outlined shape, so the lit card rounds every clump). Front view only for now. */
  hairStyle?: HairStyle; stache?: "walrus" | "handlebar" | "chevron" | "pencil"; beard?: "full" | "chin" | "stubble";
  /** bushy brows in this colour (else thin ink brows) */
  brows?: string;
};
export type HairStyle = "short" | "messy" | "slick" | "curly" | "balding";
type P2 = [number, number];

const rad = (d: number) => (d * Math.PI) / 180;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const mul = (c: string, m: C3) => {
  const n = parseInt(c.slice(1), 16);
  const ch = (v: number, k: number) => Math.min(255, Math.round(v * k)).toString(16).padStart(2, "0");
  return `#${ch((n >> 16) & 255, m[0])}${ch((n >> 8) & 255, m[1])}${ch(n & 255, m[2])}`;
};
export const shade = (c: string, k: number) => mul(c, [k, k, k]);
export const mix = (a: string, b: string, t: number) => {
  const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t).toString(16).padStart(2, "0");
  return `#${ch(16)}${ch(8)}${ch(0)}`;
};
/** deterministic per-character random in [0, 1) */
const rnd = (seed: number, k: number) => { const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const rotPts = (pts: P2[], a: number, cx: number, cy: number): P2[] =>
  pts.map(([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)]);
const rotAbout = (q: P2, a: number, c: P2): P2 => rotPts([q], a, c[0], c[1])[0];
const lerp2 = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** smooth curve from a through (near) k to b, as a polyline */
const curve = (a: P2, k: P2, b: P2, n = 10): P2[] => {
  const c: P2 = [2 * k[0] - (a[0] + b[0]) / 2, 2 * k[1] - (a[1] + b[1]) / 2], out: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, s = 1 - t;
    out.push([s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]]);
  }
  return out;
};

export const RIFLEMAN: Outfit = { jacket: "#357650", pants: "#3d4440", boots: INK, hat: "shako", belt: "#f1efe6", buttons: "#d9dde0", rifle: true };
export const OFFICER: Outfit = { ...RIFLEMAN, hat: "shako_tall", buttons: "#e8c45a", sash: "#c0353a", sword: true, moustache: "#4a3020", rifle: false, belt: null, build: "stout" };
export const KID: Outfit = { jacket: "#f08a2c", pants: "#3b5b9a", boots: "#f4f1ea", hat: "cap", cap: "#e2453c", build: "kid" };
export const PARENT: Outfit = { jacket: "#7b5ac9", pants: "#3b3f52", boots: "#5a3b2a", hat: "hair", hair: "#5a3b2a" };
export const SKINS = [SKIN, "#f5c9a0", "#ecd0b6", "#c99067"];

export const soldier = (v = 0, extra: Partial<Outfit> = {}): Outfit => {
  const o: Outfit = { ...RIFLEMAN, skin: SKINS[v % 4] };
  if (v % 4 === 1) o.moustache = "#4a3426";
  if (v % 4 === 3) o.moustache = "#2a201a";
  return { ...o, ...extra };
};

export const townsfolk = (v = 0): Outfit => {
  const coats = ["#3f6fb5", "#8c3b4a", "#5d7a3a", "#b5653f", "#2f5f6a", "#7b5ac9"];
  const o: Outfit = { jacket: coats[v % 6], pants: "#3b3f52", boots: "#4a3426", skin: SKINS[v % 4] };
  return v % 2 ? { ...o, hat: "bonnet", dress: ["#d9a441", "#c25a7a", "#5a8fc2"][v % 3] } : { ...o, hat: "tophat" };
};

/** look v3 hand-drawn ink (owner 2026-12-03: "ricksclips looks more naturally pencil drawn ... ours too clinical"): thinner warm
 *  dark-brown outlines, and every path nudged by smooth noise so shapes are a little lopsided and lines a little uneven.
 *  Turned on per figure by Outfit.hand (bodyFront sets it); a1/f1 = shape wobble (design units / frequency), a2/f2 = line tremble. */
export const HAND = { on: false, ink: "#2a1c17", w: 0.6, a1: 3.4, f1: 0.013, a2: 0.75, f2: 0.11, seed: 0 };
const hn = (x: number, y: number, k: number) => {
  const s = HAND.seed * 1.7 + k * 3.1;
  return HAND.a1 * (Math.sin(x * HAND.f1 + y * HAND.f1 * 0.63 + s) * 0.6 + Math.sin(y * HAND.f1 * 1.37 - x * HAND.f1 * 0.41 + 2 * s) * 0.4)
    + HAND.a2 * Math.sin(x * HAND.f2 + y * HAND.f2 * 1.21 + 5 * s);
};
const inkC = (c: string) => (HAND.on && c === INK ? HAND.ink : c);
export class Pen {
  g: CanvasRenderingContext2D;
  ol = 12;
  /** look v3 lit cards: a shape-label canvas. Every closed outlined shape (head, torso, hair, clothes, eyes) is filled here
   *  with its own id, so the card can build a rounded surface per shape and be lit by the scene (cards.ts). */
  lab: CanvasRenderingContext2D | null = null;
  /** base-surface labels only (body, head, limbs, hair): overlays (clothes, face features) are not drawn here, so the card
   *  knows which body surface sits under each overlay and can wrap the overlay around it (owner 2026-12-03: shading on
   *  bodies and clothing too) */
  labB: CanvasRenderingContext2D | null = null;
  labId = 0;
  /** 0 = a body surface of its own (rounded), 1 = an overlay lying on the surface under it (clothes, straps, eyes) */
  layer = 0;
  /** a face surface: takes no contact shadow from shapes drawn before it (owner 2026-12-03: the body's shadow coming up
   *  onto the chin read as a mistake) */
  face = false;
  label(pts: P2[]) {
    if (!this.lab) return; const g0 = this.g, id = ++this.labId, c = `rgb(${id & 255},${(id >> 8) & 255},${this.layer ? 200 : this.face ? 240 : 255})`;
    this.g = this.lab; this.path(pts, true); this.g.fillStyle = c; this.g.fill();
    if (this.labB && !this.layer) { this.g = this.labB; this.path(pts, true); this.g.fillStyle = c; this.g.fill(); }
    this.g = g0;
  }
  /** draw fn as overlays (clothes on the body, features on the face) */
  over(fn: () => void) { const l = this.layer; this.layer = 1; fn(); this.layer = l; }
  /** [angle, cx, cy] rotation about (cx, cy), optional post-translation [.., dx, dy] */
  rot: number[] | null = null;
  constructor(g: CanvasRenderingContext2D) { this.g = g; }
  P(x: number, y: number): P2 {
    if (!this.rot) return [x, y];
    const r = this.rot, a = r[0], cx = r[1], cy = r[2], dx = r.length > 3 ? r[3] : 0, dy = r.length > 4 ? r[4] : 0, c = Math.cos(a), s = Math.sin(a);
    return [cx + (x - cx) * c - (y - cy) * s + dx, cy + (x - cx) * s + (y - cy) * c + dy];
  }
  path(pts: P2[], close: boolean) {
    const g = this.g;
    g.beginPath();
    pts.forEach((p, i) => { const q = HAND.on ? [p[0] + hn(p[0], p[1], 0), p[1] + hn(p[0], p[1], 1)] : p, [x, y] = this.P(q[0], q[1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
    if (close) g.closePath();
  }
  /** filled shape with an ink outline; fill=null draws the outline only */
  poly(pts: P2[], fill: string | null, ol?: number) {
    const g = this.g, w = ol ?? this.ol;
    if (w && pts.length > 2) this.label(pts);
    this.path(pts, true);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (w) { g.lineWidth = HAND.on ? w * HAND.w : w; g.strokeStyle = inkC(INK); g.lineJoin = "round"; g.stroke(); }
  }
  ell(cx: number, cy: number, rx: number, ry: number, fill: string | null, ol?: number, a0 = 0, a1 = 360, rot = 0) {
    this.poly(ellPts(cx, cy, rx, ry, a0, a1, rot), fill, ol);
  }
  /** thick round-capped limb with an ink rim (effects, rope) */
  line(pts: P2[], fill: string, w: number, ink = true) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    if (ink) { this.path(pts, false); g.strokeStyle = inkC(INK); g.lineWidth = w + 2 * this.ol * 0.9 * (HAND.on ? HAND.w : 1); g.stroke(); }
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  stroke(pts: P2[], w: number, fill = INK) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = inkC(fill); g.lineWidth = w; g.stroke();
  }
  arc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, w: number, fill = INK) {
    const pts: P2[] = [];
    for (let i = 0; i <= 24; i++) pts.push([cx + rx * Math.cos(rad(a0 + ((a1 - a0) * i) / 24)), cy + ry * Math.sin(rad(a0 + ((a1 - a0) * i) / 24))]);
    this.stroke(pts, w, fill);
  }
  dot(cx: number, cy: number, r: number, fill = INK) {
    const [x, y] = this.P(cx, cy);
    this.g.beginPath(); this.g.arc(x, y, r, 0, Math.PI * 2); this.g.fillStyle = inkC(fill); this.g.fill();
  }
  /** draw with a closed shape as clip */
  clip(pts: P2[], fn: () => void) { const g = this.g; g.save(); this.path(pts, true); g.clip(); fn(); g.restore(); }
  /** flat fill + soft crescent on the side away from the light (light = canvas angle the light comes FROM).
   *  Radial ramp centred `shift` R toward the light: flat out to ~0.6 R on the far side, full shadow by ~0.8 R. */
  shadedFill(pts: P2[], base: string, shadow: string, light: number, R: number, shift = 0.45, r0 = 1.05, r1 = 1.25) {
    const g = this.g, n = pts.length;
    if (HAND.on) { if (!/^rgba\(.*,\s*0\)$/.test(base)) { this.path(pts, true); g.fillStyle = base; g.fill(); } return; }   // v3: flat base, the scene lights it
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const [gx, gy] = this.P(cx + Math.cos(light) * shift * R, cy + Math.sin(light) * shift * R);
    const gr = g.createRadialGradient(gx, gy, 0, gx, gy, r1 * R);
    gr.addColorStop(0, base); gr.addColorStop(r0 / r1, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
  /** broad gradient across a shape along the light: lit edge = base, far edge = shadow (torsos, coats) */
  gradFill(pts: P2[], base: string, shadow: string, light: number, flat = 0.22) {
    const g = this.g, dx = Math.cos(light), dy = Math.sin(light), n = pts.length;
    if (HAND.on) { this.path(pts, true); g.fillStyle = base; g.fill(); return; }   // v3: flat base, the scene lights it
    let cx = 0, cy = 0, lo = Infinity, hi = -Infinity;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; const d = x * dx + y * dy; lo = Math.min(lo, d); hi = Math.max(hi, d); }
    const dc = cx * dx + cy * dy;
    const [ax, ay] = this.P(cx + dx * (hi - dc), cy + dy * (hi - dc)), [bx, by] = this.P(cx + dx * (lo - dc), cy + dy * (lo - dc));
    const gr = g.createLinearGradient(ax, ay, bx, by);
    gr.addColorStop(0, base); gr.addColorStop(flat, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
  /** thick-thin ink ring: w(θ) = w0 (1 + k cos(θ − thick)), θ from the contour centroid (canvas angles) */
  inkRing(pts: P2[], w0: number, thick: number, k = 0.45, col = INK, lab = true) {
    if (lab) this.label(pts);
    if (HAND.on) { w0 *= HAND.w; col = inkC(col); pts = pts.map(q => [q[0] + hn(q[0], q[1], 0), q[1] + hn(q[0], q[1], 1)] as P2); }
    const n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const out: P2[] = [], inn: P2[] = [];
    pts.forEach((q, i) => {
      const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
      let nx = b[1] - a[1], ny = a[0] - b[0]; // outward normal for clockwise-on-screen contours
      const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      const h = 0.5 * w0 * (1 + k * Math.cos(Math.atan2(q[1] - cy, q[0] - cx) - thick));
      out.push([q[0] + nx * h, q[1] + ny * h]); inn.push([q[0] - nx * h, q[1] - ny * h]);
    });
    const g = this.g;
    const trace = (r: P2[]) => { r.forEach(([x0, y0], i) => { const [x, y] = this.P(x0, y0); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); };
    g.beginPath(); trace(out); trace(inn.reverse());
    g.fillStyle = col; g.fill("evenodd");
  }
  /** flat strap with a thin ink rim (cross belts, sash, rifle, handles) */
  band(pts: P2[], fill: string, w: number, rim: number, cap: CanvasLineCap = "butt") {
    const g = this.g; g.lineCap = cap; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = inkC(INK); g.lineWidth = w + 2 * rim * (HAND.on ? HAND.w : 1); g.stroke();
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
    g.lineCap = "round";
  }
}

const ellPts = (cx: number, cy: number, rx: number, ry: number, a0 = 0, a1 = 360, rot = 0, n = 48): P2[] => {
  const r = rad(rot), pts: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const a = rad(a0 + ((a1 - a0) * i) / n), x = rx * Math.cos(a), y = ry * Math.sin(a);
    pts.push([cx + x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r)]);
  }
  return pts;
};

const rrect = (x0: number, y0: number, x1: number, y1: number, r: number, n = 8): P2[] => {
  const pts: P2[] = [];
  for (const [cx, cy, a] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]])
    for (let i = 0; i <= n; i++) pts.push([cx + r * Math.cos(rad(a + (90 * i) / n)), cy + r * Math.sin(rad(a + (90 * i) / n))]);
  return pts;
};

/** tapered stroke, thick end at a: brows, moustache halves */
const taper = (p: Pen, a: P2, b: P2, wa: number, wb: number, col = INK) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  p.poly([[a[0] + nx * wa / 2, a[1] + ny * wa / 2], [b[0] + nx * wb / 2, b[1] + ny * wb / 2],
    [b[0] - nx * wb / 2, b[1] - ny * wb / 2], [a[0] - nx * wa / 2, a[1] - ny * wa / 2]], col, 0);
  p.dot(a[0], a[1], wa / 2, col); p.dot(b[0], b[1], wb / 2, col);
};

// ---------------- contours ----------------
export type Blob = { a: number; b: number; nTop: number; nBot: number; egg: number; asym: number; rot: number; noise: number; seed: number };

/** superellipse "bean": separate crown / jaw exponents, egg taper (neg = narrower chin), one-side bulge, soft noise.
 *  Points run right -> down -> left -> up (clockwise on screen). */
export const blobPts = (cx: number, cy: number, B: Blob, n = 72): P2[] => {
  const ph = [rnd(B.seed, 11), rnd(B.seed, 12), rnd(B.seed, 13)].map((v) => v * Math.PI * 2);
  const pts: P2[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), e = 2 / (s < 0 ? B.nTop : B.nBot);
    let X = Math.sign(c) * Math.abs(c) ** e;
    const Y = Math.sign(s) * Math.abs(s) ** e;
    X *= (1 + B.egg * Y) * (1 + B.asym * Math.sign(X));
    const r = 1 + B.noise * (Math.cos(2 * t + ph[0]) + 0.7 * Math.cos(3 * t + ph[1]) + 0.5 * Math.cos(4 * t + ph[2]));
    const x = B.a * X * r, y = B.b * Y * r;
    pts.push([cx + x * Math.cos(B.rot) - y * Math.sin(B.rot), cy + x * Math.sin(B.rot) + y * Math.cos(B.rot)]);
  }
  return pts;
};

/** measured head: H/W 0.94, slightly pointed crown (1.75), fuller jaw (2.3), chin taper -0.12, 8 % bulge to the facing side */
export const headBlob = (seed: number, a = 118, facing = 0): Blob => ({
  a, b: a * (0.94 + 0.08 * (rnd(seed, 1) - 0.5)),
  nTop: 1.75 + 0.3 * (rnd(seed, 2) - 0.5), nBot: 2.3 + 0.3 * (rnd(seed, 3) - 0.5),
  egg: -0.12 + 0.06 * (rnd(seed, 4) - 0.5),
  asym: (0.06 + 0.04 * rnd(seed, 5)) * (facing || (rnd(seed, 6) < 0.5 ? -1 : 1)),
  rot: rad(8 * (rnd(seed, 7) - 0.5)), noise: 0.008, seed,
});

/** thickest outline direction: away from the light, pulled toward the ground (64 deg measured for upper-left light) */
export const thickAngle = (light: number) => Math.atan2(-Math.sin(light) + 0.8, -Math.cos(light));
const DEF_LIGHT = rad(-120);

// ---------------- faces ----------------
export type Expr = "neutral" | "stern" | "grin" | "laugh" | "whistle" | "nervous" | "shock" | "relief" | "relief_open" | "dazed"
  | "pained" | "smile" | "smile_closed" | "lick" | "exhausted" | "strain" | "proud"
  // 2026-12-01 (owner: "more options, less generic"): asymmetric brows, sweat, blush, shiver
  // 2026-12-03 (owner: "what is up with all the winking?"): eyes always match; one closed eye only via the explicit "wink"
  | "wink" | "smug" | "mock" | "worried" | "determined" | "panic" | "shiver" | "sheepish" | "delighted" | "suspicious" | "sip" | "content";
type EyeK = "dot" | "small" | "lid" | "slit" | "happy" | "dash" | "squeeze" | "shock" | "shockHalf" | "spiral";
type MouthK = "dash" | "frown" | "smirk" | "smile" | "smileWide" | "grin" | "laugh" | "o" | "O" | "wave" | "teeth" | "lick";
/** eyes [back, front], brows [inner, outer] offsets in u (+ = down), mouth kind; optional: brow2 = the front-side brow when
 *  it differs (one brow up), mk = mouth width scale, sweat / blush / shake (shiver) */
type FaceDef = { eye: [EyeK, EyeK]; brow: [number, number]; mouth: MouthK; brow2?: [number, number]; mk?: number; sweat?: boolean; blush?: boolean; shake?: boolean };
const FACE: Record<Expr, FaceDef> = {
  neutral: { eye: ["lid", "lid"], brow: [0, -1], mouth: "dash" },
  stern: { eye: ["lid", "lid"], brow: [3, -2], mouth: "frown" },
  grin: { eye: ["happy", "happy"], brow: [-3, -3], mouth: "grin" },
  laugh: { eye: ["squeeze", "squeeze"], brow: [-4, -4], mouth: "laugh" },
  whistle: { eye: ["dash", "dash"], brow: [-2, -4], mouth: "o" },
  nervous: { eye: ["small", "small"], brow: [-3, 2], mouth: "wave" },
  shock: { eye: ["shock", "shock"], brow: [-7, -6], mouth: "O" },
  relief: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "smileWide" },
  relief_open: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "grin" },
  dazed: { eye: ["spiral", "spiral"], brow: [-3, 2], mouth: "wave" },
  pained: { eye: ["squeeze", "squeeze"], brow: [-3, 2], mouth: "teeth" },
  smile: { eye: ["dot", "dot"], brow: [0, -1], mouth: "smirk" },
  smile_closed: { eye: ["happy", "happy"], brow: [0, -1], mouth: "smile" },
  lick: { eye: ["dot", "dot"], brow: [0, -1], mouth: "lick" },
  exhausted: { eye: ["slit", "slit"], brow: [-5, 4], mouth: "o" },
  strain: { eye: ["squeeze", "squeeze"], brow: [5, -1], mouth: "teeth" },
  proud: { eye: ["lid", "lid"], brow: [-2, -4], mouth: "smirk" },
  wink: { eye: ["happy", "dot"], brow: [-2, -4], brow2: [-6, -7], mouth: "smirk", mk: 1.1 },
  smug: { eye: ["lid", "lid"], brow: [1, -2], brow2: [-5, -7], mouth: "smirk", mk: 1.2 },
  mock: { eye: ["squeeze", "squeeze"], brow: [-5, -6], brow2: [-7, -4], mouth: "laugh", mk: 1.1 },
  worried: { eye: ["small", "small"], brow: [-7, 3], mouth: "frown", mk: .8, sweat: true },
  determined: { eye: ["lid", "lid"], brow: [5, -3], mouth: "dash", mk: .8 },
  panic: { eye: ["shock", "shock"], brow: [-8, -5], mouth: "wave", mk: 1.2, sweat: true },
  shiver: { eye: ["squeeze", "squeeze"], brow: [-5, 3], mouth: "teeth", mk: .9, shake: true },
  sheepish: { eye: ["happy", "happy"], brow: [-4, 3], mouth: "wave", mk: .8, blush: true, sweat: true },
  delighted: { eye: ["happy", "happy"], brow: [-6, -6], mouth: "grin", mk: 1.25, blush: true },
  suspicious: { eye: ["slit", "slit"], brow: [5, -1], brow2: [1, -6], mouth: "dash", mk: .7 },
  sip: { eye: ["happy", "happy"], brow: [-2, -3], mouth: "o" },
  content: { eye: ["happy", "happy"], brow: [-1, -3], mouth: "smile", mk: 1.1, blush: true },
};
const halfLid = (k: EyeK): EyeK => (k === "dot" || k === "small" ? "lid" : k === "lid" ? "slit" : k === "shock" ? "shockHalf" : k);
const eyeKind = (k: EyeK, lid: number): EyeK =>
  lid >= 1 && k !== "happy" && k !== "squeeze" && k !== "spiral" ? "dash" : lid > 0 ? halfLid(k) : k;
const lidOf = (b: boolean | number | undefined) => (b === true ? 1 : Number(b) || 0);

let IRIS: string | undefined;   // set per figure by bodyFront from Outfit.iris
/** v3 eye: white with ink rim, coloured iris looking toward `look`, pupil, catchlight; cover = 0..1 how far the upper lid is down */
const irisEye = (p: Pen, x: number, ey: number, u: number, look: number, skin: string, cover: number, big = false) => {
  const rx = (big ? 10.5 : 8.5) * u, ry = (big ? 11 : 9.5) * u, ir = (big ? 4.6 : 5.6) * u, ix = x + look * 2.6 * u, iy = ey + .8 * u;
  p.ell(x, ey, rx, ry, WHITE, 0);
  p.clip(ellPts2(x, ey, rx, ry), () => {
    p.ell(ix, iy, ir, ir, IRIS!, 0);
    p.ell(ix, iy, ir * .52, ir * .52, INK, 0); p.ell(ix - ir * .38, iy - ir * .42, ir * .27, ir * .27, WHITE, 0);
    if (cover > 0) p.poly([[x - rx - u, ey - ry - u], [x + rx + u, ey - ry - u], [x + rx + u, ey - ry + 2 * ry * cover], [x - rx - u, ey - ry + 2 * ry * cover]], skin, 0);
  });
  p.ell(x, ey, rx, ry, null, 2.6 * u);
  if (cover > 0) { const ly = ey - ry + 2 * ry * cover; const hw = rx * Math.sqrt(Math.max(0, 1 - ((ly - ey) / ry) ** 2)); p.stroke([[x - hw - 2.5 * u, ly], [x + hw + 2.5 * u, ly]], 5.2 * u); }
};
const ellPts2 = (x: number, y: number, rx: number, ry: number): P2[] => Array.from({length: 32}, (_, i) => [x + rx * Math.cos(i / 32 * Math.PI * 2), y + ry * Math.sin(i / 32 * Math.PI * 2)] as P2);
const eye = (p: Pen, kind: EyeK, x: number, ey: number, u: number, side: number, look: number, skin: string, ref = false) => {
  const lx = x + look * 3 * u, lw = ref ? 5.6 * u : 3.8 * u;
  if (IRIS) {
    const cov: Partial<Record<EyeK, number>> = {dot: 0, small: 0.05, lid: 0.42, slit: 0.68, shock: 0, shockHalf: 0.5};
    if (kind in cov) { irisEye(p, x, ey, u, look, skin, cov[kind]!, kind === "shock" || kind === "shockHalf"); return; }
  }
  if (ref && (kind === "lid" || kind === "slit")) {   // reference style: heavy flat lid over a big half-round pupil
    p.ell(lx, ey - u, 8.5 * u, kind === "slit" ? 3.6 * u : 7.5 * u, INK, 0, 0, 180); p.stroke([[x - 11.5 * u, ey - u], [x + 11.5 * u, ey - u]], lw); return;
  }
  switch (kind) {
    case "dot": p.ell(lx, ey, 3.8 * u, 5.5 * u, INK, 0); break;
    case "small": p.ell(lx, ey, 3 * u, 4.4 * u, INK, 0); break;
    case "lid": p.ell(lx, ey - u, 7 * u, 6 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ey - u], [x + 9 * u, ey - u]], lw); break;
    case "slit": p.ell(lx, ey, 7 * u, 2.6 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ey], [x + 9 * u, ey]], lw); break;
    case "happy": p.arc(x, ey + 3 * u, 8 * u, 6 * u, 200, 340, lw); break;
    case "dash": p.stroke([[x - 8.5 * u, ey], [x + 8.5 * u, ey]], lw); break;
    case "squeeze": p.stroke([[x + 6 * u * side, ey - 5 * u], [x - 6 * u * side, ey], [x + 6 * u * side, ey + 5 * u]], lw); break;
    case "shock": case "shockHalf":
      p.ell(x, ey, 11 * u, 11 * u, WHITE, 2.6 * u); p.dot(lx - side * 1.5 * u, ey + 1.5 * u, 3 * u);
      if (kind === "shockHalf") { p.ell(x, ey, 11 * u, 11 * u, skin, 0, 180, 360); p.stroke([[x - 11 * u, ey], [x + 11 * u, ey]], 2.6 * u); }
      break;
    default: {
      const s: P2[] = [];
      for (let t = 1; t < 15; t++) s.push([x + Math.cos(t * 0.9) * t * 0.55 * u, ey + Math.sin(t * 0.9) * t * 0.55 * u]);
      p.stroke(s, 2.4 * u);
    }
  }
};

/** open "D" mouth with a white teeth band (+ tongue) */
const dmouth = (p: Pen, mx: number, y: number, rx: number, ry: number, u: number, tongue = false) => {
  p.ell(mx, y, rx, ry, MOUTH, 0, 0, 180);
  p.clip([[mx - rx, y], [mx + rx, y], [mx + rx, y + 3 * u], [mx - rx, y + 3 * u]], () => p.ell(mx, y, rx, ry, WHITE, 0, 0, 180));
  if (tongue) p.ell(mx + 2 * u, y + 0.62 * ry, 0.4 * rx, 0.28 * ry, TONGUE, 0);
  p.ell(mx, y, rx, ry, null, 3 * u, 0, 180);
};

const mouth = (p: Pen, kind: MouthK, mx: number, my: number, u: number, k = 1) => {
  const mw = 4 * u;
  switch (kind) {
    case "dash": p.stroke([[mx - 5.5 * u * k, my], [mx + 5.5 * u * k, my - 0.8 * u]], mw); break;
    case "frown": p.arc(mx, my + 3 * u, 6.5 * u * k, 3.5 * u, 200, 340, mw); break;
    case "smirk": p.arc(mx + u, my - 3 * u, 7 * u * k, 4 * u, 10, 150, mw); break;
    case "smile": p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw); break;
    case "smileWide": p.arc(mx, my - 4 * u, 11 * u * k, 6 * u, 15, 165, mw); break;
    case "grin": dmouth(p, mx, my - u, 12 * u * k, 8 * u, u); break;
    case "laugh": dmouth(p, mx, my, 16 * u * k, 11 * u, u, true); break;
    case "o": p.ell(mx + 4 * u, my, 3.5 * u, 4 * u, MOUTH, 2.8 * u); break;
    case "O": p.ell(mx, my + 2 * u, 9 * u * k, 11 * u, MOUTH, 3.2 * u); break;
    case "wave": { const s: P2[] = []; for (let i = 0; i <= 12; i++) s.push([mx - 9 * u * k + i * 1.5 * u * k, my + 1.5 * u * Math.sin(i * 1.3)]); p.stroke(s, 3 * u); break; }
    case "teeth":
      p.poly([[mx - 12 * u * k, my - 4 * u], [mx + 12 * u * k, my - 4 * u], [mx + 11 * u * k, my + 4 * u], [mx - 11 * u * k, my + 4 * u]], WHITE, 3 * u);
      for (const j of [-1, 0, 1]) p.stroke([[mx + j * 6 * u * k, my - 4 * u], [mx + j * 6 * u * k, my + 4 * u]], 1.5 * u);
      break;
    case "lick": p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw); p.ell(mx + 6 * u * k, my + 3 * u, 3.6 * u, 4.6 * u, TONGUE, 2.4 * u); break;
  }
};

/** face v2 (front / 3-4). u = 1 % of the head path width W. Eyes 26u apart on the centre line, brows 20u up, mouth 20u
 *  down, everything slid toward the facing side. No blush, no catchlights. */
const faceFront = (p: Pen, cx0: number, cy: number, W: number, expr: Expr, facing: number, look: number, lid0: number, brim: boolean,
  skin: string, moustache?: string, stout = false, ref = false, from?: Expr, bt = 1, talk = 0, time = 0, edgeY?: number, o?: Outfit) => {
  const u = W / 100, T = FACE[expr], Fr = from ? FACE[from] : T, b = Math.max(0, Math.min(1, bt)), early = b < 0.5;
  /* blending (exprFrom -> expr over exprT 0..1): brows glide, a soft half-blink at the switch, the mouth squashes through */
  const F: FaceDef = early ? Fr : T, mix = (a: [number, number], c: [number, number]): [number, number] => [a[0] + (c[0] - a[0]) * b, a[1] + (c[1] - a[1]) * b];
  const lid = Math.min(1, lid0 + 0.55 * (1 - Math.abs(2 * b - 1)) * (from && from !== expr ? 1 : 0)), mkb = (F.mk ?? 1) * (from && from !== expr ? 0.55 + 0.45 * Math.abs(2 * b - 1) : 1);
  const cx = cx0 + (F.shake ? 1.3 * u * Math.sin(time * 70) : 0), fx = cx + 7 * u * facing;
  const ex = (F.eye[0] === "shock" ? 12 : ref ? 15 : 13) * u, ey = cy;
  for (const side of [-1, 1]) {
    const x = fx + side * ex;
    const kind = eyeKind(F.eye[(facing ? side === facing : side > 0) ? 1 : 0], lid);
    eye(p, kind, x, ey, u, side, look, skin, ref);
    const front = facing ? side === facing : side > 0, bT = (front && T.brow2) || T.brow, bF = (front && Fr.brow2) || Fr.brow;
    const [dI0, dO0] = mix(bF, bT), by = ey - (brim ? 17 : ref ? 22 : 20) * u;
    /* owner rule 2026-12-01: brows never sit on hair or a hat. Keep both brow ends >= 5u below the hair/hat edge. */
    const lo = edgeY === undefined ? -1e9 : (edgeY + 5 * u - by) / ((ref ? 1.4 : 1) * u), dI = Math.max(dI0, lo), dO = Math.max(dO0, lo);
    if (kind === "shock" || kind === "shockHalf") p.arc(x, Math.max(by - 6 * u, (edgeY ?? -1e9) + 6 * u), 9 * u, 3 * u, 200, 340, 4 * u);
    else if (ref && o?.brows) { const a: P2 = [x - side * 11 * u, by + dI * 1.4 * u], b: P2 = [x + side * 11 * u, by + dO * 1.4 * u];
      /* bushy brows: one outlined tuft, tufted top edge, tapering outward (a dumbbell taper read as a bone) */
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), nx = dy / l * side, ny = -dx / l * side, T: P2[] = [], B: P2[] = [];
      for (let j = 0; j <= 16; j++) { const t = j / 16, w = (8.5 - 4 * t) * u, bump = 1.8 * u * Math.abs(Math.sin(Math.PI * 3.5 * t)), x = a[0] + dx * t, y = a[1] + dy * t;
        T.push([x - nx * (w / 2 + bump) * side * side, y - Math.abs(ny) * (w / 2 + bump)]); B.push([x, y + w / 2]); }
      p.poly([...T, ...B.reverse()], o.brows, 1.6 * u); }
    else if (ref) taper(p, [x - side * 10 * u, by + dI * 1.4 * u], [x + side * 10 * u, by + dO * 1.4 * u], 7.5 * u, 4 * u);
    else taper(p, [x - side * 8.5 * u, by + dI * u], [x + side * 8.5 * u, by + dO * u], 5 * u, 2.5 * u);
  }
  const mx = cx + 8 * u * facing, my = cy + 20 * u;
  if (F.blush) for (const side of [-1, 1]) p.ell(fx + side * 27 * u, cy + 12 * u, 7 * u, 3.5 * u, "#ff9a9a", 0);
  if (o?.beard) facialHair(p, o, cx, cy, mx, u, facing, stout, true);
  if (talk > 0.05 && F.mouth !== "laugh" && F.mouth !== "O") dmouth(p, mx, my - 2 * u, (9 + 3 * talk) * u * (F.mk ?? 1), (3 + 9 * talk) * u, u);
  else mouth(p, F.mouth, mx, my, u, mkb);
  if (o?.stache) facialHair(p, o, cx, cy, mx, u, facing, stout, false);
  else if (moustache) for (const s of [-1, 1])
    taper(p, [mx + s * 1.5 * u, cy + 12.5 * u], [mx + s * (stout ? 19 : 15) * u, cy + (stout ? 10.5 : 15) * u], stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
  if (expr === "nervous" || F.sweat) p.ell(cx + 40 * u * (facing || 1), cy - 22 * u + 2 * u * Math.sin(time * 3), 3 * u, 5 * u, "#9fd4ff", 2 * u);
};

/** profile face (facing screen-right): one eye, brow, nose tick, mouth near the front edge; no skin bump nose, no ear */
const faceSide = (p: Pen, hx: number, hy: number, W: number, expr: Expr, lid: number, brim: boolean, skin: string, moustache?: string, stout = false) => {
  const u = W / 100, F = FACE[expr], ex = hx + 27 * u, ey = hy;
  const kind = eyeKind(F.eye[1], lid);
  eye(p, kind, ex, ey, u, 1, 0.6, skin);
  const by = ey - (brim ? 17 : 20) * u, [dI, dO] = F.brow;
  if (kind === "shock" || kind === "shockHalf") p.arc(ex, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
  else taper(p, [ex + 8 * u, by + dI * u], [ex - 7 * u, by - u + dO * u], 5 * u, 2.5 * u);
  p.stroke([[hx + 44 * u, hy + 4 * u], [hx + 47.5 * u, hy + 9 * u], [hx + 43 * u, hy + 10 * u]], 3 * u);
  mouth(p, F.mouth, hx + 33 * u, hy + 21 * u, u, 0.62);
  if (moustache) taper(p, [hx + 41 * u, hy + 13.5 * u], [hx + 25 * u, hy + (stout ? 11.5 : 16) * u], stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
  if (expr === "nervous") p.ell(hx - 30 * u, hy - 24 * u, 3 * u, 5 * u, "#9fd4ff", 2 * u);
};

// ---------------- look v3 hair + facial hair (2026-12-03) ----------------
/** head radius along a canvas angle, read off the head contour (so hair hugs any head shape) */
const headR = (hp: P2[], cx: number, cy: number) => {
  const A = hp.map(([x, y]) => [Math.atan2(y - cy, x - cx), Math.hypot(x - cx, y - cy)]).sort((a, b) => a[0] - b[0]);
  return (t: number) => {
    t = Math.atan2(Math.sin(t), Math.cos(t));
    const n = A.length; let i = A.findIndex((a) => a[0] > t); if (i < 0) i = n; const a = A[(i + n - 1) % n], b = A[i % n];
    let d = b[0] - a[0]; if (d <= 0) d += Math.PI * 2; let e = t - a[0]; if (e < 0) e += Math.PI * 2;
    return a[1] + (b[1] - a[1]) * Math.min(1, e / d);
  };
};
/** a tapered ribbon along a path as one closed shape (moustache curls, wisps) */
const ribbon = (pts: P2[], w0: number, w1: number): P2[] => {
  const L: P2[] = [], Rr: P2[] = [], n = pts.length;
  pts.forEach((q, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    const w = (w0 + (w1 - w0) * (i / (n - 1))) / 2; L.push([q[0] - (dy / l) * w, q[1] + (dx / l) * w]); Rr.push([q[0] + (dy / l) * w, q[1] - (dx / l) * w]);
  });
  return [...L, ...Rr.reverse()];
};
const qb = (a: P2, c: P2, b: P2, n = 8): P2[] => Array.from({length: n + 1}, (_, i) => { const t = i / n, m = 1 - t; return [m * m * a[0] + 2 * m * t * c[0] + t * t * b[0], m * m * a[1] + 2 * m * t * c[1] + t * t * b[1]] as P2; });
type HairDef = { vol: number; lump: number; n: number; tip: number; lean: number; kTop: number };
const HAIR: Record<HairStyle, HairDef> = {
  short: { vol: .07, lump: .25, n: 9, tip: .05, lean: .55, kTop: .5 },
  messy: { vol: .1, lump: .5, n: 10, tip: .09, lean: .5, kTop: .5 },
  slick: { vol: .04, lump: .08, n: 7, tip: .02, lean: 1.1, kTop: .52 },
  curly: { vol: .14, lump: .35, n: 13, tip: .02, lean: .1, kTop: .5 },
  balding: { vol: .1, lump: .35, n: 11, tip: .04, lean: .15, kTop: .72 },
};
/** lowest canvas y of v3 hair over the forehead (brows stay below it); undefined when the forehead is bare */
const hairEdgeV3 = (o: Outfit, hc: number, H: Blob) => { const st = o.hairStyle ?? "short", d = HAIR[st]; return st === "balding" ? undefined : hc - (d.kTop - d.tip) * H.b + 2 * (2 * H.a / 100); };
/** hair from overlapping locks: every lock is an outlined shape (its own label, so the scene light rounds each clump);
 *  the silhouette gets the heavy ink, the lock edges a thin line, a few strands inside. Nothing painted: shading is the scene's. */
const hairV3 = (p: Pen, o: Outfit, hp: P2[], H: Blob, cx: number, hc: number, seed: number, facing: number, R: (q: P2[]) => P2[]) => {
  const u = (2 * H.a) / 100, col = o.hair!, st = o.hairStyle ?? "short", d = HAIR[st], rH = headR(hp, cx, hc), dk = mul(col, [0.62, 0.6, 0.66]);
  const s = facing || (rnd(seed, 31) < 0.5 ? -1 : 1), top = -Math.PI / 2, span = rad(st === "balding" ? 100 : 92), step = (2 * span) / d.n;
  const at = (t: number, k: number): P2 => { const r = rH(t) * k; return [cx + Math.cos(t) * r, hc + Math.sin(t) * r]; };
  const kIn = (t: number) => { const x = Math.min(1, Math.abs(t - top) / span); return st === "balding" ? .72 + .22 * x ** 3 : d.kTop + (1 - d.kTop) * x ** 2.2; };
  type Lock = { c: number; w: number; ro: number; pts: P2[]; tip: P2 };
  const locks: Lock[] = [];
  for (let i = 0; i < d.n; i++) {
    const c = top - span + (i + 0.5) * step, edge = i === 0 ? -1 : i === d.n - 1 ? 1 : 0;
    if (st === "balding" && Math.abs(c - top) < rad(44)) continue;
    const w = step * 0.66, ro = 1 + d.vol * (1 - d.lump / 2 + d.lump * rnd(seed, 40 + i)) * (st === "balding" ? 1 : 1 - 0.45 * (Math.abs(c - top) / span) ** 3);
    const r0 = rnd(seed, 60 + i), lean = edge ? edge * step * 0.7 : s * step * d.lean * (st === "messy" ? 2 * r0 - 0.6 : 0.7 + 0.6 * r0);
    const tc = c + lean, kt = edge ? 0.94 : kIn(tc) - d.tip * (0.6 + 0.8 * rnd(seed, 80 + i)), tip = at(tc, kt);
    const outer: P2[] = Array.from({length: 9}, (_, j) => { const t = c - w + (2 * w * j) / 8; return at(t, ro + d.vol * 0.35 * Math.sin((Math.PI * j) / 8)); });
    const mid = (kIn(c) + ro) / 2, cr = at(c + w * 0.75 + lean * 0.35, mid), cl = at(c - w * 0.75 + lean * 0.35, mid);
    let pts = [...outer, ...qb(outer[8], cr, tip).slice(1), ...qb(tip, cl, outer[0]).slice(1, -1)];
    if (st === "balding" || st === "curly") {   // round puffs hugging the head (pointed locks read as paper wings here)
      const km = (kIn(c) + ro) / 2, [px, py] = at(c, km), rr = rH(c);
      pts = ellPts(px, py, step * rr * (0.62 + 0.16 * r0), (ro - kIn(c)) * rr * 0.62 + 2 * u, 0, 360, (c * 180) / Math.PI + 90, 20);
    }
    locks.push({c, w, ro, pts: R(pts), tip});
  }
  // back to front: a lock sweeping toward s sits on its neighbour on that side
  const order = [...locks].sort((a, b) => s * (b.c - a.c));
  for (const L of order) {
    p.poly(L.pts, col, 1.5 * u);
    const r1 = rnd(seed, 100 + Math.round(L.c * 50));
    const a0 = at(L.c + L.w * (0.3 * r1 - 0.15), L.ro - 0.06), m = at(L.c, (L.ro + kIn(L.c)) / 2);
    p.stroke(R(qb(a0, m, [a0[0] + (L.tip[0] - a0[0]) * 0.8, a0[1] + (L.tip[1] - a0[1]) * 0.8], 6)), 0.9 * u, dk);
    if (st === "curly") p.arc(...(R([at(L.c, (L.ro + kIn(L.c)) / 2)])[0]), 3.5 * u, 3 * u, 200, 470, 0.9 * u, dk);
  }
  // heavy ink on the silhouette only
  for (let g = 0; g < 2; g++) {
    const sil: P2[] = [];
    for (let j = 0; j <= 60; j++) {
      const t = top - span + (2 * span * j) / 60;
      if (st === "balding" && Math.abs(t - top) < rad(44) - step * 0.6) { if (sil.length > 1 && g === 0) break; continue; }
      if (st === "balding" && g === 0 && t > top) break;
      if (st === "balding" && g === 1 && t < top) continue;
      let k = 0; for (const L of locks) { const e = Math.abs(t - L.c) / L.w; if (e <= 1) k = Math.max(k, L.ro + d.vol * 0.35 * Math.sin(Math.PI * (1 - e) / 2)); }
      if (k) sil.push(at(t, k));
    }
    if (sil.length > 1) p.stroke(R(sil), 3.4 * u);
    if (st !== "balding") break;
  }
  if (st === "balding") for (const k of [-1, 1]) {   // two wisps on the bare crown
    const a0 = at(top + k * rad(12), 0.97), a1 = at(top + k * rad(26), 1.16), c0: P2 = [a0[0] + k * 2 * u, a1[1] - 4 * u];
    p.poly(R(ribbon(qb(a0, c0, a1, 6), 2.6 * u, 0.6 * u)), col, 1.1 * u);
  }
};
/** facial hair (front view): a filled, outlined shape (lit like everything else) with a few strands; mx = mouth centre */
const facialHair = (p: Pen, o: Outfit, cx: number, cy: number, mx: number, u: number, facing: number, stout: boolean, under: boolean) => {
  const col = o.moustache ?? o.hair ?? "#3a2a20", dk = mul(col, [0.6, 0.58, 0.64]), ow = 1.8 * u;
  if (under && o.beard) {
    if (o.beard === "stubble") { for (let i = 0; i < 46; i++) { const a = rad(18 + 144 * rnd(7, i)), r = 0.78 + 0.18 * rnd(9, i); p.dot(cx + Math.cos(a) * 48 * u * r, cy + Math.sin(a) * 45 * u * r, 0.8 * u, mul(col, [1, 1, 1])); } return; }
    const full = o.beard === "full", pts: P2[] = [];
    const a0 = full ? 8 : 52, a1 = full ? 172 : 128;
    for (let j = 0; j <= 20; j++) { const a = rad(a0 + ((a1 - a0) * j) / 20), sc = 1.04 + (j % 2 ? 0.07 : 0) * Math.sin(Math.PI * j / 20); pts.push([cx + Math.cos(a) * 50 * u * sc, cy + Math.sin(a) * 47 * u * sc + (full ? 0 : 3 * u)]); }
    const e1 = pts[pts.length - 1], e0 = pts[0];
    pts.push(...qb(e1, [mx, cy + (full ? 36 : 44) * u], e0, 10).slice(1, -1));
    p.poly(pts, col, ow);
    for (let i = 0; i < 6; i++) { const a = rad(a0 + 12 + (a1 - a0 - 24) * (i / 5)); p.stroke([[cx + Math.cos(a) * 44 * u, cy + Math.sin(a) * 41 * u], [cx + Math.cos(a) * 52 * u, cy + Math.sin(a) * 50 * u]], 0.9 * u, dk); }
    return;
  }
  if (under || !o.stache) return;
  const hw = (stout ? 21 : 17) * u, y0 = cy + 10 * u, y1 = cy + 18 * u;
  const strands = (x0: number, x1: number, ya: number, yb: number) => { for (let i = 0; i < 6; i++) { const x = x0 + ((x1 - x0) * (i + 0.5)) / 6; p.stroke([[x, ya], [x + (x - mx) * 0.12, yb]], 0.9 * u, dk); } };
  if (o.stache === "walrus") {
    /* soft rounded lobes hanging over the lip (sharp zigzags read as teeth) */
    const pts: P2[] = [...qb([mx - hw, y1], [mx, y0 - 6 * u], [mx + hw, y1], 12)];
    for (let i = 1; i < 30; i++) { const t = i / 30, x = mx + hw - 2 * hw * t; pts.push([x, y1 + 0.5 * u + 3 * u * Math.abs(Math.sin(Math.PI * 4 * t)) + 1.5 * u * Math.sin(Math.PI * t)]); }
    p.poly(pts, col, ow); strands(mx - hw * 0.8, mx + hw * 0.8, y0 + 1 * u, y1 + 2 * u);
  } else if (o.stache === "chevron") {
    const pts: P2[] = [...qb([mx - hw * 0.85, y1 - 1 * u], [mx, y0 - 5 * u], [mx + hw * 0.85, y1 - 1 * u], 10), ...qb([mx + hw * 0.85, y1 - 1 * u], [mx, y1 - 3 * u], [mx - hw * 0.85, y1 - 1 * u], 8).slice(1, -1)];
    p.poly(pts, col, ow); strands(mx - hw * 0.6, mx + hw * 0.6, y0 + 0.5 * u, y1 - 3 * u);
  } else if (o.stache === "handlebar") {
    /* two halves parted under the nose, each one tapered sweep: full at the philtrum, along the lip, out and curling up
       to a thin waxed tip (owner 2026-12-03: the old centre block + stuck-on curls read as unrealistic shapes) */
    for (const k of [-1, 1]) {
      const path: P2[] = [];
      for (let i = 0; i <= 24; i++) {
        const t = i / 24, x = mx + k * (1.2 * u + hw * 1.05 * Math.sin((Math.PI / 2) * Math.min(1, t * 1.15)));
        const y = y0 + 3 * u + 4.5 * u * Math.sin(Math.PI * Math.min(1, t * 1.6) / 1.2) - 8 * u * Math.max(0, (t - 0.62) / 0.38) ** 1.7;
        path.push([x + k * 3 * u * Math.max(0, t - 0.8) * 5 * (1 - t) * 4, y]);
      }
      const w = (t: number) => (t < 0.18 ? 5 + 9 * (t / 0.18) : 14 * (1 - (t - 0.18) / 0.82) ** 1.3 + 0.9) * u * (stout ? 1 : 0.85);
      const L: P2[] = [], Rr: P2[] = [];
      path.forEach((q, i) => {
        const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, h = w(i / 24) / 2;
        L.push([q[0] - (dy / l) * h * k, q[1] + (dx / l) * h * k * 0.9]); Rr.push([q[0] + (dy / l) * h * k, q[1] - (dx / l) * h * k * 0.7]);
      });
      p.poly([...L, ...Rr.reverse()], col, ow);
      for (let i = 0; i < 4; i++) { const q = path[3 + i * 3], r = path[5 + i * 3]; p.stroke([[q[0], q[1] - 1.5 * u], [r[0], r[1] + 1.2 * u]], 0.9 * u, dk); }
    }
  } else {
    p.poly(ribbon(qb([mx - hw * 0.7, y1 - 1 * u], [mx, y0 + 2 * u], [mx + hw * 0.7, y1 - 1 * u], 10), 2.6 * u, 2.6 * u), col, 1.2 * u);
  }
};

/** look v3 peaked cap (owner 2026-12-03: "hats need to sit on top of the head naturally, not filled in skin tight; almost
 *  3D like the hair"): a crown with its own volume standing above and a little wider than the skull, a band round the
 *  head at the brow, and a bill hinged under the band, projecting over the forehead. Each piece is its own outlined
 *  surface, so the scene light rounds and shades it, and the bill shades the forehead under it. */
const CAP_BAND = 0.16;
const capV3 = (p: Pen, o: Outfit, hp: P2[], H: Blob, cx: number, hc: number, seed: number, facing: number, R: (q: P2[]) => P2[]) => {
  const u = (2 * H.a) / 100, HH = 2 * H.b, crown = hc - H.b, col = o.cap!, dk = shade(col, 0.55), bandCol = shade(col, 0.72), billCol = mix(col, '#101014', 0.7);
  const yb = crown + CAP_BAND * HH, bh = 8 * u, s = facing || (rnd(seed, 21) < 0.5 ? -1 : 1), ox = cx + s * 3 * u;
  const near = hp.filter(([, y]) => Math.abs(y - yb) < 0.06 * HH), xl = Math.min(...near.map(q => q[0])), xr = Math.max(...near.map(q => q[0]));
  const L = xl - 3 * u, Rx = xr + 3 * u, top = crown - 0.07 * HH, w = Rx - L;
  const sag = (y: number, d: number, a: number, b: number, n = 14): P2[] => Array.from({length: n + 1}, (_, i) => { const t = i / n; return [a + (b - a) * t, y + d * Math.sin(Math.PI * t)] as P2; });
  // crown: rises from the band, flares a little, a soft flat top (railway cap)
  const crownPts: P2[] = [[L + 2 * u, yb - 2 * u], [L - 3 * u, crown + 0.06 * HH], ...sag(top + 4 * u, -5 * u, L - 1 * u, Rx + 1 * u, 16), [Rx + 3 * u, crown + 0.06 * HH], [Rx - 2 * u, yb - 2 * u]];
  const under: P2[] = [...crownPts, ...Array.from({length: 15}, (_, i): P2 => { const t = i / 14, x = Rx - 2 * u - (Rx - L - 4 * u) * t; return [x, yb + 3 * u * Math.sin(Math.PI * t)]; })];
  p.path(R(under), true); p.g.fillStyle = shade(col, 0.5); p.g.fill();
  p.poly(R(crownPts), col, 3.4 * u);
  p.stroke(R(sag(top + 7 * u, -4 * u, L + 4 * u, Rx - 4 * u, 12)), 1.1 * u, dk);   // the top's front seam
  p.stroke(R([[ox, top + 6 * u], [ox + s * 2 * u, yb - bh - 1 * u]]), 1.1 * u, dk);   // front seam
  // band: wraps the head at the brow line (curves down at the middle: it is round)
  const band: P2[] = [...sag(yb - bh, 3 * u, L + 1 * u, Rx - 1 * u), ...sag(yb, 3.5 * u, Rx - 1 * u, L + 1 * u)];
  p.poly(R(band), bandCol, 2.4 * u);
  // bill: hinged under the band (its top edge tucked 2 u under the band's lower edge), projecting toward the viewer
  const bw = 0.46 * w, bc = ox, bill: P2[] = [...sag(yb - bh / 2, 3.5 * u, bc - bw, bc + bw, 14), ...Array.from({length: 15}, (_, i): P2 => { const t = i / 14, x = bc + bw - 2 * bw * t; return [x, yb + 2 * u + 11 * u * Math.sin(Math.PI * t) ** 0.7]; })];
  p.poly(R(bill), billCol, 2.6 * u);
  p.stroke(R(sag(yb + 4.5 * u, 7 * u, bc - bw * 0.8, bc + bw * 0.8, 12)), 0.9 * u, mix(billCol, col, 0.45));   // the bill's stitched edge
  p.poly(R(band), bandCol, 2.4 * u);   // the band over the bill's hinge
};
// ---------------- hats ----------------
/** hair line as a fraction of head height from the crown (was 0.42: low enough that brows landed on the hair) */
const HAIR_CUT = 0.3;
/** lowest canvas y of the hat or hair over the forehead (front view), so faces can keep brows below it */
const hatEdge = (o: Outfit, hc: number, H: Blob): number | undefined => {
  const HH = 2 * H.b, u = (2 * H.a) / 100, crown = hc - H.b;
  switch (o.hat) {
    case "hair": return o.hand ? hairEdgeV3(o, hc, H) : crown + HAIR_CUT * HH + 4 * u;
    case "cap": return o.hand ? crown + CAP_BAND * HH + 13 * u : crown + 0.27 * HH + 5 * u;   // v3: the bill's lowest point
    case "straw": return crown + 0.2 * HH + 0.075 * HH;
    case "tophat": return crown + 0.22 * HH + 0.05 * HH;
    case "shako": case "shako_tall": return crown + 0.25 * HH + 0.045 * HH + 3 * u;
    default: return undefined;
  }
};
const BONNET = "#e9cf8f", BONNET_BRIM = "#d6b46a";
/** parts of a hat that sit behind the head (bonnet) */
const hatBehind = (p: Pen, o: Outfit, H: Blob, cx: number, hc: number, light: number, thick: number, ow: number, side: boolean) => {
  if (o.hat !== "bonnet") return;
  const bb = blobPts(cx - (side ? 12 : 0) * (H.a / 50), hc - 0.07 * 2 * H.b, { ...H, a: H.a * 1.17, b: H.b * 1.13, asym: 0, egg: 0.04, seed: H.seed + 3 });
  p.shadedFill(bb, BONNET, mul(BONNET, SH_CLOTH), light, H.a * 1.17);
  p.inkRing(bb, ow * 0.85, thick);
};

const hatOn = (p: Pen, o: Outfit, hp: P2[], H: Blob, cx: number, hc: number, light: number, seed: number, facing: number, side: boolean) => {
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, crown = hc - H.b, ow = 0.85 * 5 * u;
  const a = H.rot + rad(4 * (rnd(seed, 20) - 0.5)); // tilt with the head, +-2 deg extra
  const R = (pts: P2[]) => rotPts(pts, a, cx, hc);
  const sag = (yb: number, wb: number): P2[] => {
    const base: P2[] = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12; base.push([cx + wb * (2 * t - 1), yb + 3 * u * (1 - (2 * t - 1) ** 2)]); }
    return base;
  };
  if (o.hat === "shako" || o.hat === "shako_tall") {
    const tall = o.hat === "shako_tall", yb = crown + 0.25 * HH, ht = (tall ? 0.66 : 0.56) * HH, wb = 46 * u, wt = 52 * u;
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, "#3a3d47", "#24262d", light, wt, 0.4);
    if (tall) p.clip(body, () => p.band(R([[cx - wt - 5 * u, yb - ht + 0.07 * HH], [cx + wt + 5 * u, yb - ht + 0.07 * HH]]), "#e8c45a", 0.06 * HH, 1.5 * u));
    p.poly(body, null, ow);
    const deg = (a * 180) / Math.PI;
    if (side) {
      p.poly(R([[cx + 36 * u, yb - 1 * u], [cx + 60 * u, yb + 8 * u], [cx + 34 * u, yb + 6 * u]]), "#16171b", 2.5 * u);
      const [tx, ty] = R([[cx + 24 * u, yb - ht - 6 * u]])[0];
      p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u);
    } else {
      const [px, py] = R([[cx + 3 * u * facing, yb + 3 * u]])[0];
      p.ell(px, py, 34 * u, 0.045 * HH, "#16171b", 2.5 * u, 0, 180, deg); // peak
      const [bx, by] = R([[cx, yb - 0.45 * ht]])[0];
      p.ell(bx, by, 7 * u, 6 * u, tall ? "#e8c45a" : "#c9ccd2", 2 * u, 0, 360, deg); // badge plate
      p.arc(bx, by, 3.5 * u, 2.8 * u, 200, 500, 1.6 * u);
      const [tx, ty] = R([[cx, yb - ht - 6 * u]])[0];
      p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u); // green tuft
    }
  } else if (o.hat === "cap" && o.hand && !side) {
    capV3(p, o, hp, H, cx, hc, seed, facing, R);
  } else if (o.hat === "hair" && o.hand && !side) {
    hairV3(p, o, hp, H, cx, hc, seed, facing, R);
  } else if (o.hat === "cap" || o.hat === "hair") {
    const cut = crown + (o.hat === "cap" ? 0.27 : HAIR_CUT) * HH;
    const keep = (x: number, y: number) => y < cut || (side && o.hat === "hair" && x < cx - 6 * u && y < hc + 0.42 * H.b);
    // start the arc at the first kept point after a dropped one, so the kept run is contiguous and the cut closes it
    const n = hp.length, startIdx = Math.max(0, hp.findIndex(([x, y], i) => keep(x, y) && !keep(hp[(i + n - 1) % n][0], hp[(i + n - 1) % n][1])));
    const arc = [...hp.slice(startIdx), ...hp.slice(0, startIdx)].filter(([x, y]) => keep(x, y))
      .map(([x, y]) => [cx + (x - cx) * 1.03, hc + (y - hc) * 1.03] as P2);
    if (arc.length < 3) return;
    if (o.hat === "hair") { // scalloped lower edge
      const [x0, y0] = arc[arc.length - 1], [x1, y1] = arc[0];
      for (let i = 1; i < 6; i++) arc.push([x0 + ((x1 - x0) * i) / 6, y0 + ((y1 - y0) * i) / 6 + (i % 2 ? 4 * u : 0)]);
    }
    const col = o.hat === "cap" ? o.cap! : o.hair!;
    p.shadedFill(arc, col, mul(col, SH_FELT), light, H.a, 0.35);
    if (o.hand && o.hat === "hair") p.clip(arc, () => {   // v3 hair: a few strand lines (drawing detail; its light and shade come from the scene)
      for (const dx of [-24, -6, 14, 30]) p.stroke([[cx + dx * u, crown + 0.05 * HH], [cx + (dx - 6) * u, cut - 3 * u]], 1.3 * u, mul(col, [0.6, 0.6, 0.65]));
    });
    p.poly(arc, null, ow);
    if (o.hat === "hair") {
      const s = side ? -1 : facing || 1;
      p.stroke([[cx + s * 10 * u, cut - 30 * u], [cx + s * 2 * u, cut - 12 * u]], 1.2 * u);
    }
    if (o.hat === "cap") {
      const deg = (a * 180) / Math.PI;
      if (side) p.poly(R([[cx + 40 * u, cut - 2 * u], [cx + 74 * u, cut + 4 * u], [cx + 40 * u, cut + 6 * u]]), shade(col, 0.8), ow);
      else {
        /* visor: a crescent hinged on the cap's lower edge (owner 2026-12-01: bills must never float or clip). The inner edge
           sits 3u above the cut so it always overlaps the crown; everything rotates with the head. */
        const s = facing || (rnd(seed, 21) < 0.5 ? -1 : 1), ox = cx + s * 5 * u, vis: P2[] = [];
        for (let i = 0; i <= 16; i++) { const t = Math.PI * i / 16; vis.push([ox + Math.cos(t) * 46 * u, cut - 3 * u + Math.sin(t) * 8 * u]); }
        for (let i = 16; i >= 0; i--) { const t = Math.PI * i / 16; vis.push([ox + Math.cos(t) * 40 * u, cut - 3 * u + Math.sin(t) * 3 * u]); }
        p.poly(R(vis), shade(col, 0.72), ow);
        p.stroke(R(Array.from({length: 9}, (_, i): P2 => { const t = Math.PI * (i + 2) / 13; return [ox + Math.cos(t) * 42 * u, cut - u + Math.sin(t) * 4.5 * u]; })), 1.4 * u, shade(col, 0.5));
        const [bx, by] = R([[cx, crown + 2 * u]])[0]; p.ell(bx, by, 5 * u, 3 * u, shade(col, 0.85), 1.6 * u, 0, 360, deg); // button
        p.stroke(R([[cx, crown + 4 * u], [cx + s * 3 * u, cut - 4 * u]]), 1.3 * u, shade(col, 0.6)); // seam
      }
    }
  } else if (o.hat === "tophat") {
    const yb = crown + 0.22 * HH, ht = 0.8 * HH, wb = 0.31 * W, wt = 0.33 * W, col = "#2e2a36";
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, col, mul(col, SH_FELT), light, wt, 0.4);
    p.clip(body, () => p.band(R([[cx - wt - 4 * u, yb - 0.13 * HH], [cx + wt + 4 * u, yb - 0.13 * HH]]), shade(o.jacket, 0.9), 0.14 * HH, 0.8 * u));
    p.poly(body, null, ow);
    const [bx, by] = R([[cx, yb + 1 * u]])[0];
    p.ell(bx, by, 0.45 * W, 0.05 * HH, "#1d1b22", ow, 0, 360, (a * 180) / Math.PI);
  } else if (o.hat === "straw") {
    /* a farmer's straw hat: wide brim drawn first, crown dome over it, a red band, a few weave strokes; rotates with the head */
    const col = o.cap ?? "#e9c46a", dk = shade(col, 0.78), yb = crown + 0.2 * HH, deg = (a * 180) / Math.PI;
    const [bx, by] = R([[cx, yb + 1 * u]])[0];
    p.ell(bx, by, 0.66 * W, 0.075 * HH, col, ow, 0, 360, deg);
    p.ell(bx, by + 1.5 * u, 0.66 * W, 0.075 * HH, null, 1.4 * u, 20, 160, deg);
    const dome: P2[] = []; for (let i = 0; i <= 20; i++) { const t = Math.PI + Math.PI * i / 20; dome.push([cx + Math.cos(t) * 0.36 * W, yb + Math.sin(t) * 0.3 * HH]); }
    const domeR = R(dome); p.shadedFill(domeR, col, dk, light, 0.36 * W, 0.35); p.poly(domeR, null, ow);
    p.clip(domeR, () => { p.band(R([[cx - 0.4 * W, yb - 0.06 * HH], [cx + 0.4 * W, yb - 0.06 * HH]]), o.belt ?? "#b5452f", 0.07 * HH, 1.2 * u);
      for (const k of [-0.22, 0, 0.22]) p.stroke(R([[cx + k * W, yb - 0.27 * HH], [cx + k * 1.25 * W, yb - 0.1 * HH]]), 1.2 * u, dk); });
  } else if (o.hat === "bonnet") {
    const [bx, by] = R([[cx + (side ? 6 * u : 0), crown + 0.16 * HH]])[0];
    p.arc(bx, by, 0.5 * W, 0.2 * HH, 200, 340, 7 * u, BONNET_BRIM);
    p.arc(bx, by, 0.5 * W + 3.5 * u, 0.2 * HH + 3.5 * u, 200, 340, 1.2 * u);
    const cy = hc + H.b * 0.98;
    p.stroke([[cx - 14 * u, cy - 4 * u], [cx, cy + 2 * u], [cx + 14 * u, cy - 4 * u]], 2 * u, BONNET_BRIM);
  }
};

// ---------------- bodies ----------------
export type Arms = [P2[], P2[]];
/** held prop; for the hammer the number is the strike 0 (raised) .. 1 (struck) */
export type Prop = null | "icecream" | "shako" | ["hammer", number];

const BUILD: Record<Build, { a: number; torso: number; legs: number; tw: number }> = {
  adult: { a: 118, torso: 1.1, legs: 1.4, tw: 0.8 },
  stout: { a: 118, torso: 1.15, legs: 1.32, tw: 0.92 },
  kid: { a: 112, torso: 0.85, legs: 1.0, tw: 0.72 },
};

/** geometry handed to costume hooks (design units of the 600 x 1000 card) so clothing and hats fit the actual body */
export type Kit = { p: Pen; u: number; W: number; HH: number; light: number; thick: number; ow: number;
  torso: P2[]; tcx: number; tcy: number; Ta: number; Tb: number; chin: number; torsoBot: number; shoulders: [P2, P2];
  head: P2[]; hc: number; Ha: number; Hb: number; crown: number; hands: P2[] };
/** costume hooks: torso = inside the torso clip (clothes), behindHead / head = with the head's tilt, hand = after arms */
export type Costume = { torso?: (k: Kit) => void; behindHead?: (k: Kit) => void; head?: (k: Kit) => void; hand?: (k: Kit) => void };
export type FrontOpts = {
  phase?: number; expr?: Expr; mode?: "march" | "stroll" | "stand" | "sit" | "fall"; look?: number; blink?: boolean | number; lift?: number;
  prop?: Prop; tilt?: number; headTilt?: number; wave?: number;
  /** expression blending: draw a transition from exprFrom to expr, exprT 0..1; talk 0..1 opens the mouth (speech); time (s) drives shiver/sweat */
  exprFrom?: Expr; exprT?: number; talk?: number; time?: number;
  /** canvas angle the key light comes FROM (painted crescent + thick outline side) */
  light?: number; facing?: -1 | 0 | 1; seed?: number;
  costume?: Costume;
  /** free arm posing: return the arm polyline (shoulder first, hand last) for side -1 (screen-left) / 1, or null for the default */
  armPose?: (side: -1 | 1, shoulder: P2, g: { u: number; HH: number; chin: number; torsoBot: number; tcx: number; Ta: number }) => P2[] | null;
  /** posed arms are drawn in front of the torso (hands working in front of the chest) */
  armFront?: boolean;
};

const footStroke = (p: Pen, a: P2, b: P2, w: number, col: string) => {
  if (col !== INK) p.stroke([a, b], w + 3, INK);
  p.stroke([a, b], w, col);
};

export const bodyFront = (p: Pen, o: Outfit, opts: FrontOpts) => {
  HAND.on = !!o.hand; HAND.seed = opts.seed ?? 1;
  try { bodyFront0(p, o, opts); } finally { HAND.on = false; }
};
const bodyFront0 = (p: Pen, o: Outfit, opts: FrontOpts) => {
  const { phase = 0, expr = "neutral", mode = "march", look = 0, blink = false, lift = 60, prop = null, tilt = 0, headTilt = 0, wave,
    light = DEF_LIGHT, facing = 0, seed = 1, costume, armPose, armFront = false, exprFrom, exprT = 1, talk = 0, time = 0 } = opts;
  const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
  const H = headBlob(seed, Bd.a, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const tall = (1 + Bd.torso + Bd.legs) * HH, sole = 975;
  // body bob 5 % (march) / 3 % (stroll) of the height, lowest at contact (phase 0 and 0.5)
  const bob = mode === "march" ? 0.025 * tall * Math.cos(2 * two * phase) : mode === "stroll" ? 0.015 * tall * Math.cos(2 * two * phase) : 0;
  const torsoBot = mode === "sit" ? sole - 0.2 * HH : sole - Bd.legs * HH + bob;
  const chin = torsoBot - Bd.torso * HH, hc = chin - H.b, crown = hc - H.b, hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light), ow = 5 * u;
  const legCol = o.limbs ?? mix(o.pants, INK, 0.55), armCol = o.limbs ?? mix(o.jacket, INK, 0.5), footCol = o.boots;
  const legW = 5.8 * u, footW = 7.5 * u;
  // ---- legs + feet (not rotated) ----
  p.rot = null;
  if (mode === "sit") {
    for (const side of [-1, 1]) {
      const h: P2 = [300 + side * 15 * u, hipY], k: P2 = [300 + side * 36 * u, hipY + 0.2 * HH], f: P2 = [300 + side * 44 * u, sole - 8 * u];
      p.stroke(curve(h, k, f), legW, legCol);
      footStroke(p, [f[0] - side * 2 * u, f[1]], [f[0] + side * 12 * u, f[1] - 5 * u], footW, footCol);
    }
  } else if (mode === "fall") {
    const legs: [P2, P2, P2][] = [
      [[300 - 15 * u, hipY], [300 - 46 * u, hipY + 0.5 * HH], [300 - 70 * u, hipY + 0.72 * HH]],
      [[300 + 15 * u, hipY], [300 + 50 * u, hipY + 0.45 * HH], [300 + 76 * u, hipY + 0.22 * HH]],
    ];
    legs.forEach(([h, k, f], i) => {
      p.stroke(curve(h, k, f), legW, legCol);
      footStroke(p, f, [f[0] + (i ? 14 : -14) * u, f[1] + (i ? -6 : 4) * u], footW, footCol);
    });
  } else if (o.dress) {
    for (const side of [-1, 1]) {
      const fx = 300 + side * 12 * u, fy = sole - 4 * u;
      p.stroke([[fx, sole - 0.4 * HH], [fx + side * u, fy]], legW, legCol);
      footStroke(p, [fx - side * 3 * u, fy], [fx + side * 12 * u, fy + u], footW, footCol);
    }
  } else {
    const L = mode === "march" ? lift * 1.25 : mode === "stroll" ? lift * 0.55 : 0;
    for (const [side, ph] of [[-1, 0], [1, 0.5]] as const) {
      const up = Math.max(0, Math.sin(two * (phase + ph))) * L;
      const hx = 300 + side * 15 * u, fx = 300 + side * 22 * u, fy = sole - 4 * u - up;
      const k: P2 = [(hx + fx) / 2 + side * (1.5 * u + up * 0.16), (hipY + fy) / 2 - up * 0.08];
      p.stroke(curve([hx, hipY], k, [fx, fy]), legW, legCol);
      footStroke(p, [fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u], footW, footCol);
    }
  }
  // ---- upper body: rotates about the hips (tilt + a small weight-shift sway on every step) ----
  const sway = mode === "march" ? 1.6 * Math.sin(two * phase) : mode === "stroll" ? 1.0 * Math.sin(two * phase) : 0;
  const A = tilt + sway;
  p.rot = A ? [rad(A), 300, hipY] : null;
  const dress = !!o.dress && mode !== "sit" && mode !== "fall";
  const T: Blob = { a: ((Bd.tw / 2) * W) / 1.06, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.6, egg: o.build === "stout" ? 0.17 : 0.12,
    asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const sh = (side: number): P2 => [tcx + side * 0.85 * T.a, chin + 0.12 * HH];
  const hang = (side: number, fwd: number): [P2, P2, P2] => {
    const S = sh(side), ex = tcx + side * (1.12 * T.a + 4 * u);
    const hx = ex + side * 3 * u - side * 6 * u * Math.max(0, fwd) + side * 4 * u * Math.max(0, -fwd);
    return [S, [ex, S[1] + 0.48 * HH], [hx, chin + 1.04 * HH - Math.abs(fwd) * 9 * u]];
  };
  const sw = mode === "march" || mode === "stroll" ? Math.sin(two * phase) : 0;
  // rifle at the order: butt by the right hip, held by the hanging right hand, muzzle past the crown
  const R0: P2 = [300 + 47 * u, torsoBot + 0.12 * HH], R1: P2 = [300 + 64 * u, crown - 0.32 * HH];
  const rifle = !!o.rifle && (mode === "march" || mode === "stand" || mode === "stroll");
  type Arm = { pts: [P2, P2, P2]; front: boolean };
  const arms: Arm[] = [];
  if (mode === "sit") for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.1 * T.a + 6 * u), sh(side)[1] + 0.4 * HH], [tcx + side * (1.2 * T.a + 10 * u), torsoBot + 0.04 * HH]], front: false });
  else if (mode === "fall") for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.15 * T.a + 12 * u), sh(side)[1] - 0.25 * HH], [tcx + side * (1.3 * T.a + 24 * u), sh(side)[1] - 0.68 * HH]], front: false });
  else {
    arms.push({ pts: prop === "shako" ? hang(-1, 0) : hang(-1, -sw), front: false });
    if (rifle) {
      const G = lerp2(R0, R1, 0.1);
      arms.push({ pts: [sh(1), [tcx + 1.12 * T.a + 5 * u, sh(1)[1] + 0.45 * HH], G], front: false });
    } else if (wave !== undefined) {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.1 * T.a + 10 * u + 3 * u * wave, S[1] - 0.22 * HH], [tcx + 1.18 * T.a + 16 * u + 12 * u * wave, S[1] - 0.6 * HH]], front: false });
    } else if (prop === "icecream") {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.05 * T.a + 4 * u, S[1] + 0.45 * HH], [tcx + 0.5 * T.a, S[1] + 0.4 * HH]], front: true });
    } else if (Array.isArray(prop)) {
      const S = sh(1), k = clamp(prop[1], 0, 1);
      const E = lerp2([tcx + 1.1 * T.a + 10 * u, S[1] - 0.15 * HH], [tcx + 1.2 * T.a + 10 * u, S[1] + 0.3 * HH], k);
      const Hd = lerp2([tcx + 1.15 * T.a + 14 * u, S[1] - 0.55 * HH], [tcx + 1.45 * T.a + 22 * u, S[1] + 0.35 * HH], k);
      arms.push({ pts: [S, E, Hd], front: true });
    } else arms.push({ pts: hang(1, sw), front: false });
  }
  if (armPose) for (const side of [-1, 1] as const) {   // custom poses replace the default arm on that side
    const pts = armPose(side, sh(side), { u, HH, chin, torsoBot, tcx, Ta: T.a });
    if (pts) { const i = side < 0 ? 0 : arms.length > 1 ? 1 : -1; const a = { pts: pts as unknown as [P2, P2, P2], front: armFront }; if (i >= 0) arms[i] = a; else arms.push(a); }
  }
  const drawArm = (a: Arm) => { const q = a.pts as P2[], last = q[q.length - 1];
    p.stroke(q.length === 3 ? curve(q[0], q[1], q[2]) : q, 5.2 * u, armCol); p.dot(last[0], last[1], 5.5 * u); };
  const kit = (head: P2[] = blobPts(300, hc, H)): Kit => ({ p, u, W, HH, light, thick, ow, torso: tp, tcx, tcy, Ta: T.a, Tb: T.b, chin, torsoBot,
    shoulders: [sh(-1), sh(1)], head, hc, Ha: H.a, Hb: H.b, crown, hands: arms.map(a => (a.pts as P2[])[(a.pts as P2[]).length - 1]) });
  // behind the body: rifle, sword, arms
  if (rifle) {
    p.band([R0, R1], "#7a4b2a", 5 * u, 1.5 * u, "round");
    p.band([lerp2(R0, R1, 0.6), R1], "#8d949c", 2.4 * u, 1.2 * u, "round");
  }
  if (o.sword && mode !== "sit") {
    const s0: P2 = [tcx - 0.75 * T.a, torsoBot - 0.2 * HH];
    p.band([s0, [s0[0] - Math.sin(rad(25)) * 0.8 * HH, s0[1] + Math.cos(rad(25)) * 0.8 * HH]], "#c9ccd2", 3 * u, 1.2 * u, "round");
  }
  for (const a of arms) if (!a.front) drawArm(a);
  // torso / dress: shaded fill -> clothing clipped to it -> thick-thin ink ring
  if (dress) {
    const D: Blob = { a: 0.5 * W * 0.98, b: 0.5 * ((sole - 0.35 * HH) - (chin - 0.2 * HH)), nTop: 2.0, nBot: 3.0, egg: 0.35, asym: 0.03 * facing, rot: 0, noise: 0.006, seed: seed + 9 };
    const dp = blobPts(300, sole - 0.35 * HH - D.b, D);
    p.gradFill(dp, o.dress!, mul(o.dress!, SH_CLOTH), light);
    p.inkRing(dp, ow, thick);
    const Sw: Blob = { a: 0.37 * W, b: 0.3 * HH, nTop: 2.2, nBot: 2.4, egg: 0.1, asym: 0, rot: 0, noise: 0.006, seed: seed + 8 };
    const sp = blobPts(300, chin + 0.12 * HH, Sw);
    p.gradFill(sp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    p.inkRing(sp, ow * 0.9, thick);
  } else {
    p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    p.label(tp);   // the torso surface goes down before the clothes that lie on it
    p.clip(tp, () => {
      if (o.belt) {
        for (const s of [-1, 1]) p.band([[tcx - s * 0.75 * T.a, chin - 0.05 * HH], [tcx + s * 0.8 * T.a, torsoBot - 0.1 * HH]], o.belt!, 5.5 * u, 1.8 * u);
        const xc = tcx + 0.025 * T.a, yc = chin - 0.05 * HH + (torsoBot - 0.1 * HH - (chin - 0.05 * HH)) * (0.75 / 1.55);
        p.poly([[xc - 3.5 * u, yc - 3.5 * u], [xc + 3.5 * u, yc - 3.5 * u], [xc + 3.5 * u, yc + 3.5 * u], [xc - 3.5 * u, yc + 3.5 * u]], "#d9dde0", 1.5 * u);
      }
      if (o.sash) p.band([[tcx - 1.3 * T.a, torsoBot - 0.32 * HH], [tcx + 1.3 * T.a, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
      for (let i = 0; i < 4; i++) {
        const y = chin + 0.12 * HH + i * 0.2 * HH;
        if (o.sash && Math.abs(y - (torsoBot - 0.32 * HH)) < 0.08 * HH) continue;
        p.dot(tcx + 2 * u * facing, y, 2.2 * u + 0.8 * u, INK); p.dot(tcx + 2 * u * facing, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7));
      }
      p.over(() => costume?.torso?.(kit()));
    });
    if (o.sash) { const s = facing || 1; p.poly([[tcx + s * 0.55 * T.a, torsoBot - 0.3 * HH], [tcx + s * 0.75 * T.a, torsoBot + 0.05 * HH], [tcx + s * 0.45 * T.a, torsoBot + 0.02 * HH]], o.sash, 1.6 * u); }
    p.inkRing(tp, ow, thick, 0.45, INK, false);
  }
  // in front of the body: hands holding props
  costume?.hand?.(kit());
  for (const a of arms) if (a.front) {
    drawArm(a);
    const [hx, hy] = a.pts[2];
    if (prop === "icecream") {
      p.poly([[hx - 8 * u, hy - 12 * u], [hx + 8 * u, hy - 12 * u], [hx, hy + 7 * u]], "#e0a35a", 1.8 * u);
      p.ell(hx, hy - 19 * u, 11 * u, 10 * u, "#f7c6d9", 2.2 * u);
      p.dot(hx, hy, 5.5 * u);
    } else if (Array.isArray(prop)) {
      const ang = rad(-70 + 105 * clamp(prop[1], 0, 1));
      const Rh = (pts: P2[]) => rotPts(pts, ang, hx, hy);
      p.band(Rh([[hx, hy + 12 * u], [hx, hy - 44 * u]]), "#8a5a34", 5 * u, 1.5 * u, "round");
      p.poly(Rh([[hx - 12 * u, hy - 58 * u], [hx + 20 * u, hy - 58 * u], [hx + 20 * u, hy - 42 * u], [hx - 12 * u, hy - 42 * u]]), "#7d848c", 2.2 * u);
      p.dot(hx, hy, 5.5 * u);
    }
  }
  if (prop === "shako") { // carried by the left hand
    const [hx, hy] = arms[0].pts[2];
    p.poly([[hx - 14 * u, hy + 3 * u], [hx + 14 * u, hy + 3 * u], [hx + 16 * u, hy + 30 * u], [hx - 16 * u, hy + 30 * u]], "#3a3d47", 2.2 * u);
    p.ell(hx, hy + 31 * u, 3.5 * u, 3.5 * u, "#2b7a4b", 1.5 * u);
    p.dot(hx, hy, 5.5 * u);
  }
  // ---- head: rotates with the body, plus its own tilt about the chin ----
  const Ah = A + headTilt, [cpx, cpy] = rotAbout([300, chin], rad(A), [300, hipY]);
  p.rot = Ah ? [rad(Ah), 300, chin, cpx - 300, cpy - chin] : null;
  hatBehind(p, o, H, 300, hc, light, thick, ow, false);
  const hp = blobPts(300, hc, H);
  costume?.behindHead?.(kit(hp));
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.face = true; p.inkRing(hp, ow, thick); p.face = false;
  hatOn(p, o, hp, H, 300, hc, light, seed, facing, false);
  IRIS = o.iris;
  const brim = !!o.hat && o.hat !== "hair" && o.hat !== "bonnet" && o.hat !== "cap";
  p.over(() => faceFront(p, 300, hc, W, expr, facing, look, lid, brim, skin, o.moustache, o.build === "stout", o.face === "ref", exprFrom, exprT, talk, time, hatEdge(o, hc, H), o));
  p.over(() => costume?.head?.(kit(hp)));
  IRIS = undefined;
  p.rot = null;
};

export type SideOpts = {
  phase?: number; expr?: Expr; mode?: "march" | "stand" | "swing" | "push"; blink?: boolean | number; stomp?: number; pose?: number;
  /** step length as a multiple of 0.8 m (370 units): matches 1.6 m/s at 2 steps/s; scale by the view's foreshortening */
  stride?: number; light?: number; seed?: number;
  /** push mode: where the hands land at pose 1, in final canvas units (e.g. the swing kid's back) */
  hand?: [number, number];
};

/** two-bone leg, knee bending forward (+x) */
const ik = (hip: P2, ank: P2, l1: number, l2: number): P2 => {
  const dx = ank[0] - hip[0], dy = ank[1] - hip[1], d = clamp(Math.hypot(dx, dy), 1, l1 + l2 - 0.01);
  const A = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), k = Math.atan2(dy, dx) - A;
  return [hip[0] + l1 * Math.cos(k), hip[1] + l1 * Math.sin(k)];
};

/** hip height of the seated kid in `swing` mode (design units); swingKid seats the torso bottom on the plank */
const SWING_HIP = 733;

/** side view facing screen-right; march footfalls land at phase 0 (near foot) and 0.5 (far foot), like the front view.
 *  The stance foot is planted: it slides back at exactly the walking speed while the hip rises and falls over it. */
export const bodySide = (p: Pen, o: Outfit, opts: SideOpts) => {
  const { phase = 0, expr = "neutral", mode = "march", blink = false, stomp = 1, pose = 0, stride = 1, light = DEF_LIGHT, seed = 1 } = opts;
  const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
  const H: Blob = { ...headBlob(seed, Bd.a, 1), asym: 0.12, rot: rad(3 + 3 * (rnd(seed, 7) - 0.5)) };
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, sole = 975, ankY = sole - 4 * u;
  const thick = thickAngle(light), ow = 5 * u;
  const legLen = (Bd.legs + 0.12) * HH - 4 * u, l1 = legLen / 2, l2 = legLen / 2;
  const nearCol = o.limbs ?? mix(o.pants, INK, 0.55), farCol = o.limbs ?? mix(o.pants, INK, 0.75), footCol = o.boots;
  type LegS = { ank: P2; pitch: number; near: boolean };
  const legs: LegS[] = [];
  let hipY = ankY - legLen * 0.995, lean = 0, nearFwd = 0;
  if (mode === "march") {
    const S = 370 * stride, liftH = Math.max(22, 40 + 70 * (stomp - 1));
    const st = (ph: number) => {
      const c = (((phase + ph) % 1) + 1) % 1;
      if (c < 0.5) { const s = c / 0.5; return { x: S / 2 - S * s, h: 0, stance: true, s }; }
      const s = (c - 0.5) / 0.5; // swing: cycloid in world space, so the foot leaves and lands at zero ground speed
      return { x: -S / 2 + S * s - (S / Math.PI) * Math.sin(2 * Math.PI * s), h: liftH * Math.sin(Math.PI * s), stance: false, s };
    };
    const nL = st(0), fL = st(0.5), stance = nL.stance ? nL : fL;
    const Leff = legLen * (1 - 0.035 * Math.sin(Math.PI * stance.s));
    hipY = ankY - Math.sqrt(Math.max(1, Leff * Leff - stance.x * stance.x));
    for (const [L, near] of [[fL, false], [nL, true]] as const)
      legs.push({ ank: [300 + L.x, ankY - L.h], pitch: L.stance ? 0 : rad(35 * Math.sin(Math.PI * L.s) * (1 - 1.6 * L.s)), near });
    lean = 4 + 3 * Math.cos(2 * two * phase); // 7 deg at contact, 1 deg at passing
    nearFwd = nL.x / (S / 2);
  } else if (mode === "push") {
    hipY = ankY - 0.87 * legLen;
    legs.push({ ank: [300 - 0.5 * legLen, ankY], pitch: rad(-8), near: false }, { ank: [300 + 0.32 * legLen, ankY], pitch: 0, near: true });
    lean = 14 * pose;
  } else if (mode === "swing") {
    hipY = SWING_HIP;
    const a = rad(60 * pose);
    for (const [dx, near] of [[-6, false], [0, true]] as const) {
      const knee: P2 = [300 + l1 * 0.98 + dx * u, hipY + 6 * u];
      legs.push({ ank: [knee[0] + l2 * Math.sin(a), knee[1] + l2 * Math.cos(a)], pitch: -a * 0.5, near });
    }
  } else {
    legs.push({ ank: [300 - 4 * u, ankY], pitch: 0, near: false }, { ank: [300 + 4 * u, ankY], pitch: 0, near: true });
  }
  const torsoBot = hipY + 0.12 * HH, chin = torsoBot - Bd.torso * HH, hc = chin - H.b, crown = hc - H.b, hip: P2 = [300, hipY];
  p.rot = null;
  for (const L of legs) {
    const knee = mode === "swing" ? ([300 + l1 * 0.98 + (L.near ? 0 : -6 * u), hipY + 6 * u] as P2) : ik(hip, L.ank, l1, l2);
    const hp0: P2 = [300 + (L.near ? 0 : -5 * u), hipY];
    p.stroke([hp0, knee, L.ank], 5.8 * u, L.near ? nearCol : farCol);
    const c = Math.cos(L.pitch), s = Math.sin(L.pitch);
    footStroke(p, [L.ank[0] - 3 * u * c, L.ank[1] - 3 * u * s], [L.ank[0] + 13 * u * c, L.ank[1] + 13 * u * s + 0.5 * u],
      7.5 * u, L.near ? footCol : footCol === INK ? INK : shade(footCol, 0.82));
  }
  // ---- upper body leans about the hip ----
  p.rot = lean ? [rad(lean), 300, hipY] : null;
  const T: Blob = { a: (o.build === "stout" ? 0.36 : 0.31) * W, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.5, egg: 0.1, asym: 0.06,
    rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 2 * u, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const armCol = o.limbs ?? mix(o.jacket, INK, 0.5), farArm = o.limbs ?? mix(o.jacket, INK, 0.68);
  const S: P2 = [tcx + 0.05 * T.a, chin + 0.14 * HH], aLen = 0.95 * HH;
  const swingArm = (ang: number): [P2, P2, P2] => {
    const e: P2 = [S[0] + Math.sin(ang) * aLen * 0.5, S[1] + Math.cos(ang) * aLen * 0.5], a2 = ang + rad(16) * Math.sign(ang || 1);
    return [S, e, [e[0] + Math.sin(a2) * aLen * 0.5, e[1] + Math.cos(a2) * aLen * 0.5]];
  };
  const rifle = !!o.rifle && (mode === "march" || mode === "stand");
  const B0: P2 = [tcx + 0.72 * T.a, chin + 0.58 * HH], B1: P2 = [tcx - 0.95 * T.a - 22 * u, crown - 0.4 * HH];
  let near: [P2, P2, P2], far: [P2, P2, P2] | null;
  if (mode === "swing") { near = [S, [S[0] + 12 * u, S[1] - 0.16 * HH], [300 + 6 * u, chin - 0.3 * HH]]; far = [S, [S[0] + 8 * u, S[1] - 0.18 * HH], [300 + 2 * u, chin - 0.36 * HH]]; }
  else if (mode === "push") {
    const reach = 0.55 * HH + 0.45 * HH * pose;
    let hN: P2 = [S[0] + reach, S[1] + 0.06 * HH];
    if (opts.hand) {
      // target is in final canvas units; the arm is drawn inside the lean rotation, so undo it
      const th = -rad(lean), dx = opts.hand[0] - 300, dy = opts.hand[1] - hipY;
      const tg: P2 = [300 + dx * Math.cos(th) - dy * Math.sin(th), hipY + dx * Math.sin(th) + dy * Math.cos(th)];
      hN = [hN[0] + (tg[0] - hN[0]) * pose, hN[1] + (tg[1] - hN[1]) * pose];
    }
    near = [S, [(S[0] + hN[0]) / 2, (S[1] + hN[1]) / 2 + 0.06 * HH], hN];
    far = [S, [(S[0] + hN[0]) / 2 - 4 * u, (S[1] + hN[1]) / 2 - 0.02 * HH], [hN[0] - 6 * u, hN[1] - 0.08 * HH]];
  } else if (rifle) { near = [S, [S[0] - 4 * u, S[1] + 0.42 * HH], B0]; far = mode === "march" ? swingArm(rad(30) * nearFwd) : swingArm(0); }
  else { near = swingArm(rad(-30) * nearFwd); far = mode === "march" ? swingArm(rad(30) * nearFwd) : null; }
  if (far) { p.stroke(curve(far[0], far[1], far[2]), 5.2 * u, farArm); p.dot(far[2][0], far[2][1], 5.5 * u); }
  p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
  p.clip(tp, () => {
    if (o.belt) p.band([[tcx - 0.65 * T.a, chin - 0.05 * HH], [tcx + 0.75 * T.a, torsoBot - 0.1 * HH]], o.belt!, 5.5 * u, 1.8 * u);
    if (o.sash) p.band([[tcx - 1.3 * T.a, torsoBot - 0.32 * HH], [tcx + 1.3 * T.a, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
    if (!o.dress) for (let i = 0; i < 3; i++) { const y = chin + 0.16 * HH + i * 0.24 * HH; p.dot(tcx + 0.8 * T.a, y, 3 * u, INK); p.dot(tcx + 0.8 * T.a, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7)); }
  });
  p.inkRing(tp, ow, thick);
  if (rifle) {
    p.band([B0, B1], "#7a4b2a", 5 * u, 1.5 * u, "round");
    p.band([lerp2(B0, B1, 0.6), B1], "#8d949c", 2.4 * u, 1.2 * u, "round");
  }
  p.stroke(curve(near[0], near[1], near[2]), 5.2 * u, armCol); p.dot(near[2][0], near[2][1], 5.5 * u);
  // ---- head ----
  const hx = 300 + 4 * u;
  hatBehind(p, o, H, hx, hc, light, thick, ow, true);
  const hp = blobPts(hx, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.face = true; p.inkRing(hp, ow, thick); p.face = false;
  hatOn(p, o, hp, H, hx, hc, light, seed, 1, true);
  const brim = !!o.hat && o.hat !== "hair" && o.hat !== "bonnet" && o.hat !== "cap";
  faceSide(p, hx, hc, W, expr, lid, brim, skin, o.moustache, o.build === "stout");
  p.rot = null;
};

/** rope + seat + seated kid on a 700 x 2300 canvas; the pivot is design (350, 20); kid drawn at 0.92 scale */
export const swingKid = (p: Pen, o: Outfit, kick: number, expr: Expr, light = DEF_LIGHT, blink: number = 0) => {
  const rope = 1830, k = 1.1, HH = 2 * headBlob(5, BUILD[o.build ?? "adult"].a, 1).b;
  // two ropes from the pivot to the ends of a wide plank, the kid framed between them: a single rope behind the kid
  // ended at the cap and read as a hanging. Far rope behind the kid, near rope drawn over (clear of the face).
  const seat = rope + 18, x0 = 150, x1 = 550;
  p.line([[350, 20], [x0 + 16, seat + 4]], "#a07a4c", 10);
  p.poly(rrect(x0, seat, x1, seat + 36, 10), "#b5653f", 9);
  const g = p.g;
  g.save();
  g.translate(350 - 300 * k, rope + 18 - (SWING_HIP + 0.12 * HH) * k);
  g.scale(k, k);
  bodySide(new Pen(g), o, { expr, mode: "swing", pose: kick, light, seed: 5, blink });
  g.restore();
  p.line([[350, 20], [x1 - 16, seat + 4]], "#a07a4c", 10);
};

// ---------------- effects ----------------
export const fxNote = (p: Pen, kind: number, col = "#1f2a44") => {
  p.ell(70, 200, 46, 34, col, 8, 0, 360, -20);
  p.stroke([[110, 190], [110, 40]], 14);
  if (kind === 0) p.poly([[110, 40], [170, 70], [170, 110], [110, 82]], col, 8);
  else {
    p.ell(150, 170, 40, 30, col, 8, 0, 360, -20);
    p.stroke([[186, 160], [186, 20]], 14);
    p.poly([[110, 40], [186, 20], [186, 50], [110, 70]], col, 8);
  }
};

/** spark / impact star on a 500 x 500 canvas; t in 0..1 */
export const fxBurst = (p: Pen, t: number, col = "#fff3b0", rays = 10, r0 = 40, r1 = 230) => {
  const c = 250, e = 1 - (1 - t) ** 3;
  for (let i = 0; i < rays; i++) {
    const a = rad((i * 360) / rays + 7 * (i % 2)), ra = r0 + (r1 - r0) * e * (0.75 + 0.25 * (i % 2));
    p.poly([[c + r0 * 0.5 * Math.cos(a + 0.18), c + r0 * 0.5 * Math.sin(a + 0.18)], [c + ra * Math.cos(a), c + ra * Math.sin(a)],
      [c + r0 * 0.5 * Math.cos(a - 0.18), c + r0 * 0.5 * Math.sin(a - 0.18)]], col, Math.max(3, 8 * (1 - t)));
  }
  if (t < 0.5) p.ell(c, c, r0 * (1.4 - t), r0 * (1.4 - t), WHITE, 8);
};

/** water splash crown on an 800 x 800 canvas; t in 0..1 */
export const fxSplash = (p: Pen, t: number) => {
  const c = 400, size = 800, rise = Math.sin(Math.min(1, t * 1.3) * Math.PI);
  const blue = "#bfe8ff", deep = "#6cc0f0";
  if (rise > 0.02) {
    const pts: P2[] = [];
    for (let i = 0; i < 19; i++) {
      const h = (i % 2 ? 260 : 130) * rise * (0.7 + 0.3 * Math.sin(i * 1.7));
      pts.push([c - 330 + (660 * i) / 18, size - 120 - h]);
    }
    p.poly([...pts, [c + 330, size - 90], [c - 330, size - 90]], blue, 10);
    p.ell(c, size - 100, 360, 46, deep, 10);
  }
  for (let i = 0; i < 8; i++) {
    const a = rad(200 + i * 18), d = 120 + 380 * t, y = size - 160 + d * Math.sin(a) + 520 * t * t, r = 26 * (1 - t) + 6;
    if (t > 0.08 && y < size - 40) p.ell(c + d * Math.cos(a), y, r, r * 1.25, blue, 7);
  }
};

/** dust puff on a 300 x 300 canvas; t in 0..1 */
export const fxPuff = (p: Pen, t: number) => {
  for (let i = 0; i < 5; i++) {
    const a = rad(160 + i * 55), d = 40 + 70 * t, r = (34 + 20 * (i % 2)) * (1 - 0.6 * t);
    p.ell(150 + d * Math.cos(a), 180 + d * 0.45 * Math.sin(a), r, r * 0.8, `rgba(238,225,205,${(1 - t).toFixed(3)})`, 0);
  }
};

/** circling stars on a 420 x 210 canvas */
export const fxStars = (p: Pen, t: number) => {
  for (let i = 0; i < 4; i++) {
    const a = t * Math.PI * 2 + (i * Math.PI) / 2, x = 210 + 150 * Math.cos(a), y = 110 + 40 * Math.sin(a), pts: P2[] = [];
    for (let k = 0; k < 10; k++) { const r = k % 2 ? 14 : 34, b = rad(k * 36 - 90); pts.push([x + r * Math.cos(b), y + r * Math.sin(b)]); }
    p.poly(pts, "#ffd84a", 6);
  }
};

/** three jittering strain ticks on a 300 x 300 canvas */
export const fxCreak = (p: Pen, t: number) => {
  const j = 6 * Math.sin(t * 40);
  for (const a of [-30, 0, 30]) {
    const b = rad(a - 90);
    p.stroke([[150 + 70 * Math.cos(b) + j, 230 + 70 * Math.sin(b)], [150 + 100 * Math.cos(b) + 10 + j, 230 + 100 * Math.sin(b)],
      [150 + 130 * Math.cos(b) + j, 230 + 130 * Math.sin(b)]], 10);
  }
};

/** flat water ring (drawn top-down) on a 600 x 600 canvas; t in 0..1 */
export const fxRing = (p: Pen, t: number) => {
  // thin light water rings (white crest, pale blue trailing rings), thinning as they spread
  const g = p.g;
  for (let k = 0; k < 3; k++) {
    const u = t - k * 0.22;
    if (u <= 0 || u >= 1) continue;
    g.beginPath(); g.ellipse(300, 300, 60 + 230 * u, 60 + 230 * u, 0, 0, Math.PI * 2);
    g.strokeStyle = k === 0 ? "#f6fcff" : "#cfe8fa"; g.lineWidth = 9 * (1 - u) + 3; g.stroke();
  }
};

/** text-free sign on a 700 x 520 canvas: "no marching in step on the bridge". A bridge (deck + arch + piers), four
 *  identical pairs of marching legs in the same stride (in step), a bold red X over all of it. */
export const fxSign = (p: Pen) => {
  const g = p.g, RED = "#d42f2f";
  p.poly(rrect(14, 14, 686, 506, 40), "#f6ecd2", 0);
  p.poly(rrect(14, 14, 686, 506, 40), null, 14);
  // bridge: deck, stone arch underneath, two piers
  p.poly(rrect(70, 352, 630, 384, 8), "#8a5a3a", 9);
  g.beginPath(); g.moveTo(112, 470); g.quadraticCurveTo(350, 300, 588, 470);
  g.strokeStyle = INK; g.lineWidth = 16; g.lineCap = "round"; g.stroke();
  for (const x of [88, 612]) p.poly(rrect(x - 16, 384, x + 16, 470, 4), "#8a5a3a", 9);
  // four identical soldiers' legs mid-stride: same leg forward on every one = in step
  for (const x of [150, 278, 406, 534]) {
    p.poly(rrect(x - 30, 150, x + 30, 214, 14), "#357650", 9);                  // coat hem
    p.stroke([[x - 8, 210], [x + 34, 262], [x + 46, 338]], 15, INK);           // front leg
    p.stroke([[x + 6, 210], [x - 12, 274], [x - 36, 336]], 15, INK);           // back leg
    p.poly(rrect(x + 30, 330, x + 74, 350, 9), INK, 0);                          // boots point forward
    p.poly(rrect(x - 52, 328, x - 8, 348, 9), INK, 0);
  }
  // big red X
  for (const [a, b] of [[[96, 70], [604, 452]], [[604, 70], [96, 452]]] as [[number, number], [number, number]][]) {
    p.stroke([a, b], 58, "#ffffff");
    p.stroke([a, b], 42, RED);
  }
};

/** soft cartoon cloud on a 600 x 300 canvas */
export const fxCloud = (p: Pen, seed: number) => {
  const blobs: [number, number, number][] = [[150, 190, 80], [250, 150, 105], [360, 160, 95], [450, 195, 70], [300, 210, 90]];
  for (const [x, y, r] of blobs) p.ell(x + ((seed * 37) % 20) - 10, y, r, r * 0.8, "#ffffff", 0);
  p.ell(300, 235, 230, 40, "#ffffff", 0);
};

/** cast shadow on a 128 x 256 canvas: dark soft contact pool at the feet (y 205) and a softer tail that runs up the
 *  canvas = away from the sun, fading with distance; multiply colour (sRGB-encoded linear ratio), white = no change */
export const fxShadow = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 256);
  g.save(); g.filter = "blur(9px)";
  const lg = g.createLinearGradient(0, 205, 0, 22);
  lg.addColorStop(0, mix(col, WHITE, 0.08)); lg.addColorStop(0.55, mix(col, WHITE, 0.3)); lg.addColorStop(1, mix(col, WHITE, 0.85));
  g.fillStyle = lg;
  g.beginPath(); g.moveTo(40, 205); g.bezierCurveTo(36, 120, 46, 50, 64, 30); g.bezierCurveTo(82, 50, 92, 120, 88, 205); g.closePath(); g.fill();
  g.fillStyle = col; g.beginPath(); g.ellipse(64, 205, 30, 17, 0, 0, Math.PI * 2); g.fill();
  g.restore();
};

/** tight contact shadow right under the feet on a 128 x 128 canvas: dark core, short fall-off (multiply colour) */
export const fxContact = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 128);
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, k] of [[0, 0], [0.32, 0.02], [0.5, 0.22], [0.66, 0.58], [0.82, 0.88], [1, 1]] as const) gr.addColorStop(r, mix(col, WHITE, k));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};

/** floating wooden plank, side-on, on a 320 x 110 canvas */
export const fxPlank = (p: Pen) => {
  p.poly(rrect(14, 30, 306, 78, 10), "#a8744a", 9);
  p.line([[40, 46], [150, 44], [270, 50]], "#7d5234", 4);
  p.line([[60, 62], [200, 64], [284, 60]], "#7d5234", 4);
  p.dot(36, 54, 5, INK); p.dot(284, 54, 5, INK);
};

/** floating marching drum (no text) on a 260 x 240 canvas: white shell, red hoops, ink zig-zag cord */
export const fxDrum = (p: Pen) => {
  p.poly(rrect(40, 70, 220, 190, 16), "#f1ece0", 9);
  p.poly(rrect(32, 58, 228, 86, 12), "#c9373a", 8);
  p.poly(rrect(32, 176, 228, 204, 12), "#c9373a", 8);
  p.line([[52, 88], [82, 172], [112, 88], [142, 172], [172, 88], [202, 172]], INK, 6);
  p.ell(130, 58, 98, 18, "#f7f3ea", 8);
};

/** soft ground contact blob on a 128 x 128 canvas, multiply colour (sRGB-encoded linear ratio) in the centre */
export const fxBlob = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 128);
  // soft contact shadow: flat core, then a long smooth (roughly gaussian) fall-off to white = no change
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, k] of [[0, 0], [0.5, 0.04], [0.64, 0.18], [0.76, 0.42], [0.87, 0.72], [0.95, 0.92], [1, 1]] as const) gr.addColorStop(r, mix(col, WHITE, k));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};
