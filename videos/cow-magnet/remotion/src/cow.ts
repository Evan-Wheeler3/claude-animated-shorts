// 2D cow cards (owner 2026-12-01: cows drawn like our characters, not 3D). Same ink style as templates/bridge/toon.ts.
// Side view (facing screen-right) on a 1400 x 1000 canvas and front view on 800 x 1000; hooves rest on y = 975, so
// Card(height = shoulder-to-hoof ~1.5 m) sizes them like our 1.75 m people.
import {INK, type Pen} from '../../../../templates/bridge/toon';
import {Card} from './kit/cards';

type P2 = [number, number];
export type CowExpr = 'content' | 'chew' | 'sick' | 'shock' | 'open' | 'happy' | 'blink' | 'worried';
export type CowOpts = {expr?: CowExpr; chew?: number; blink?: number; time?: number; elbows?: number; look?: number; mouth?: number};
export type Coat = {base: string; patch: string; muzzle: string; seed: number};
export const DAISY: Coat = {base: '#fbf6ee', patch: '#8a4b2a', muzzle: '#f4a7a1', seed: 3};
export const HOLSTEIN: Coat = {base: '#fbf8f2', patch: '#26262b', muzzle: '#f0a2a8', seed: 7};

const OW = 7, HOOF = '#3a2c25', HORN = '#efe2c2', WHITE = '#ffffff', MOUTH = '#5a1e22', TONGUE = '#f07f8a';
const rnd = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const ellPts = (cx: number, cy: number, rx: number, ry: number, rot = 0, n = 40): P2[] => Array.from({length: n}, (_, i) => {
  const a = i / n * Math.PI * 2, x = Math.cos(a) * rx, y = Math.sin(a) * ry, c = Math.cos(rot), s = Math.sin(rot); return [cx + x * c - y * s, cy + x * s + y * c]; });
/** irregular cow patches inside a clip shape */
const patches = (p: Pen, clip: P2[], coat: Coat, box: [number, number, number, number], n = 6) => p.clip(clip, () => {
  const [x0, y0, x1, y1] = box; for (let i = 0; i < n; i++) { const cx = x0 + rnd(coat.seed, i) * (x1 - x0), cy = y0 + rnd(coat.seed, i + 9) * (y1 - y0);
    const r = 45 + rnd(coat.seed, i + 20) * 70; p.poly(ellPts(cx, cy, r * (1 + .4 * rnd(i, 3)), r * (.7 + .3 * rnd(i, 4)), rnd(i, 5) * 3, 14), coat.patch, 0); } });

/** one eye; kind by expression */
const cowEye = (p: Pen, x: number, y: number, e: CowExpr, blink: number, look: number, side: number) => {
  if (blink > .5 || e === 'blink') { p.stroke([[x - 18, y], [x + 18, y]], 6); return; }
  if (e === 'content' || e === 'happy') { p.arc(x, y + 6, 18, 13, 200, 340, 6); return; }
  const big = e === 'shock' || e === 'open', r = big ? 30 : 22;
  p.ell(x, y, r, r * 1.1, WHITE, 5); p.dot(x + look * 8 + side * 2, y + 3, big ? 9 : 10);
  if (e === 'sick' || e === 'worried') { p.ell(x, y - r * .35, r * 1.02, r * .75, '#e9dfd2', 4, 180, 360); p.stroke([[x - r, y - r * .3], [x + r, y - r * .3]], 5); }
  if (e === 'chew') { p.ell(x, y - r * .4, r * 1.02, r * .7, '#e9dfd2', 4, 180, 360); p.stroke([[x - r, y - r * .38], [x + r, y - r * .38]], 5); }
};
/** muzzle with nostrils and a mouth; chew 0..1 swings the jaw, mouth 0..1 opens it wide */
const muzzle = (p: Pen, cx: number, cy: number, rx: number, ry: number, coat: Coat, e: CowExpr, chew: number, open: number) => {
  const jaw = Math.sin(chew * Math.PI * 2) * 7;
  p.ell(cx + jaw * .4, cy, rx, ry, coat.muzzle, OW);
  p.ell(cx - rx * .38 + jaw * .4, cy - ry * .2, rx * .14, ry * .2, '#7a3b3b', 0); p.ell(cx + rx * .38 + jaw * .4, cy - ry * .2, rx * .14, ry * .2, '#7a3b3b', 0);
  const o = Math.max(open, e === 'open' ? 1 : e === 'shock' ? .55 : 0);
  if (o > .05) { p.ell(cx + jaw, cy + ry * .55, rx * .55, ry * .55 * o + 4, MOUTH, 5); p.ell(cx + jaw, cy + ry * (.55 + .32 * o), rx * .32, ry * .18 * o, TONGUE, 0); }
  else if (e === 'sick' || e === 'worried') p.arc(cx + jaw, cy + ry * .78, rx * .35, ry * .2, 200, 340, 5);
  else p.arc(cx + jaw, cy + ry * .45, rx * .42, ry * .28, 20, 160, 5);
};

/** side view, facing screen-right; 1400 x 1000 canvas */
export const cowSide = (p: Pen, coat: Coat, o: CowOpts = {}) => {
  const e = o.expr ?? 'content', t = o.time ?? 0, chew = o.chew ?? (e === 'chew' ? t * 1.6 : 0), sick = e === 'sick';
  const bob = sick ? 0 : 3 * Math.sin(t * 2), headDrop = sick ? 70 : 0;
  // far legs (darker), tail
  for (const x of [470, 910]) { p.poly([[x - 22, 690], [x + 22, 690], [x + 20, 958], [x - 20, 958]], '#ddd3c4', OW); p.poly([[x - 23, 950], [x + 23, 950], [x + 25, 975], [x - 25, 975]], HOOF, OW); }
  const sw = 18 * Math.sin(t * 2.3);
  p.stroke([[285, 470], [262, 560], [255 + sw * .5, 660], [258 + sw, 740]], 12); p.ell(258 + sw, 770, 20, 34, coat.patch, OW);
  // body
  const body = ellPts(640, 545 + bob, 370, 200);
  p.poly(body, coat.base, 0); patches(p, body, coat, [330, 380, 980, 720], 6); p.poly(body, null, OW);
  // udder
  p.ell(470, 742, 62, 38, coat.muzzle, OW); for (const dx of [-28, 0, 28]) p.poly([[460 + dx, 770], [472 + dx, 770], [470 + dx, 800], [462 + dx, 800]], coat.muzzle, 4);
  // near legs
  for (const x of [390, 840]) { p.poly([[x - 26, 680], [x + 26, 680], [x + 24, 958], [x - 24, 958]], coat.base, OW); p.poly([[x - 27, 950], [x + 27, 950], [x + 29, 975], [x - 29, 975]], HOOF, OW); }
  // neck + head
  const hx = 1095, hy = 400 + headDrop + bob;
  p.poly([[880, 430 + bob], [1010, hy - 70], [1080, hy + 40], [960, 640 + bob]], coat.base, OW);
  p.ell(1020, hy - 95, 46, 22, coat.base, OW, 0, 360, -.5); p.ell(1150, hy - 92, 46, 22, coat.base, OW, 0, 360, .5);   // ears
  p.poly([[1050, hy - 115], [1040, hy - 165], [1068, hy - 120]], HORN, 5); p.poly([[1118, hy - 118], [1132, hy - 168], [1140, hy - 112]], HORN, 5);
  const head = ellPts(hx, hy, 105, 128, -.25); p.poly(head, coat.base, 0); patches(p, head, coat, [990, hy - 120, 1100, hy - 20], 2); p.poly(head, null, OW);
  cowEye(p, hx + 18, hy - 30, e, o.blink ?? 0, o.look ?? .4, 1);
  muzzle(p, hx + 60, hy + 85, 88, 62, coat, e, chew, o.mouth ?? 0);
  if (sick) p.ell(hx - 60, hy - 120, 8, 13, '#9fd4ff', 3);
};

/** front view; 800 x 1000 canvas. elbows 0..1 splays the front legs (the sick stance) */
export const cowFront = (p: Pen, coat: Coat, o: CowOpts = {}) => {
  const e = o.expr ?? 'content', t = o.time ?? 0, chew = o.chew ?? (e === 'chew' ? t * 1.6 : 0), sp = o.elbows ?? 0, sick = e === 'sick';
  const bob = sick ? 0 : 3 * Math.sin(t * 2), drop = sick ? 60 : 0;
  // body behind, back legs peeking
  const body = ellPts(400, 600 + bob, 240, 175); p.poly(body, coat.base, 0); patches(p, body, coat, [200, 470, 600, 740], 4); p.poly(body, null, OW);
  for (const s of [-1, 1]) { const x = 400 + s * 150; p.poly([[x - 22, 720], [x + 22, 720], [x + 20, 958], [x - 20, 958]], '#ddd3c4', OW); p.poly([[x - 23, 950], [x + 23, 950], [x + 25, 975], [x - 25, 975]], HOOF, OW); }
  // front legs (splay out at the elbows when sick)
  for (const s of [-1, 1]) { const top = 400 + s * 95, foot = 400 + s * (95 + 70 * sp), knee = 400 + s * (110 + 95 * sp);
    p.poly([[top - 30, 640], [top + 30, 640], [knee + 26, 800], [foot + 24, 958], [foot - 24, 958], [knee - 26, 800]], coat.base, OW);
    p.poly([[foot - 27, 950], [foot + 27, 950], [foot + 29, 975], [foot - 29, 975]], HOOF, OW); }
  // head
  const hy = 330 + drop + bob;
  for (const s of [-1, 1]) { p.ell(400 + s * 165, hy - 40, 62, 26, coat.base, OW, 0, 360, s * .2); p.poly([[400 + s * 75, hy - 120], [400 + s * 105, hy - 185], [400 + s * 112, hy - 112]], HORN, 5); }
  const head = ellPts(400, hy, 135, 150); p.poly(head, coat.base, 0); patches(p, head, coat, [290, hy - 150, 420, hy - 40], 2); p.poly(head, null, OW);
  for (const s of [-1, 1]) cowEye(p, 400 + s * 58, hy - 40, e, o.blink ?? 0, o.look ?? 0, s);
  muzzle(p, 400, hy + 95, 110, 72, coat, e, chew, o.mouth ?? 0);
  if (sick || e === 'worried') { p.ell(540, hy - 120, 9, 14, '#9fd4ff', 3); for (let i = 0; i < 2; i++) { const k = ((t * .8 + i * .5) % 1); p.ell(400 + (i ? 70 : -70), hy + 170 + 40 * k, 20 + 30 * k, 12 + 18 * k, `rgba(255,255,255,${.6 * (1 - k)})`, 0); } }
};

/** a cow card: side = 1.5 m tall at the hooves-to-horns, on a 1400-wide canvas; front on 800 */
export const cowCard = (side: boolean, h = 1.55) => new Card(h, .9, side ? 1400 : 800, 1000);
export {INK};
