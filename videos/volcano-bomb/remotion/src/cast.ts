// volcano-bomb cast (locked look: STYLE-LOCK character rules). Jaggar, young Patton, pilots, the skeptic geologist,
// 1935 Hilo townspeople (incl. the man with the garden hose and the kid with the pencil).
import {INK, shade, type Costume, type Kit, type Outfit} from '../../../../templates/bridge/toon';
import {bowtie, collar, dress, glasses, scarf, sunHat, tie} from './kit/costume';
import {refStyle} from './kit/world';

type P2 = [number, number];
const ellipse = (cx: number, cy: number, rx: number, ry: number, a0 = 0, a1 = 360, n = 40): P2[] =>
  Array.from({length: n + 1}, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)] as P2; });
const fill = (k: Kit, pts: P2[], col: string, dark = .72, R?: number) => { k.p.shadedFill(pts, col, shade(col, dark), k.light, R ?? k.Ha, .4); k.p.inkRing(pts, k.ow * .85, k.thick); };
/** hats are solid surfaces (layer 0), never see-through (owner 2026-12-03) */
const solid = (f: (k: Kit) => void): Costume => ({head: k => { const lay = k.p.layer; k.p.layer = 0; try { f(k); } finally { k.p.layer = lay; } }});

/** khaki pith helmet: tall rounded dome, sloping brim, dark band, top vent button */
export const pith = (col = '#e0cf9e') => solid(k => { const u = k.u, y = k.crown + .2 * k.HH;
  fill(k, ellipse(300, y + 8 * u, 1.38 * k.Ha, 15 * u, 180, 360).concat(ellipse(300, y + 8 * u, 1.38 * k.Ha, 20 * u, 0, 180)), shade(col, .95), .74, 1.4 * k.Ha);
  fill(k, ellipse(300, y + 2 * u, .98 * k.Ha, .78 * k.Hb, 180, 360), col, .7);
  k.p.band([[300 - .96 * k.Ha, y - 3 * u], [300 + .96 * k.Ha, y - 3 * u]], '#7a6440', 8 * u, 1.4 * u);
  k.p.dot(300, y - .76 * k.Hb, 5 * u, shade(col, .8)); });
/** WWI/1930s garrison (side) cap, worn tilted */
export const garrison = (col = '#5c5b3b') => solid(k => { const u = k.u, y = k.crown + .34 * k.Hb;
  fill(k, [[300 - 1.0 * k.Ha, y + 6 * u], [300 - .82 * k.Ha, y - 22 * u], [300 + .1 * k.Ha, y - 30 * u], [300 + .9 * k.Ha, y - 18 * u], [300 + 1.02 * k.Ha, y + 10 * u], [300, y + 4 * u]], col, .66);
  k.p.stroke([[300 - .8 * k.Ha, y - 20 * u], [300 + .1 * k.Ha, y - 28 * u], [300 + .88 * k.Ha, y - 16 * u]], 2.2 * u, shade(col, .55));
  k.p.ell(300 - .55 * k.Ha, y - 6 * u, 6 * u, 6 * u, '#e8c45a', 1.6 * u); });
/** leather flying helmet with ear flaps and goggles (up on the forehead, or down over the eyes) */
export const flyHelmet = (down = false, col = '#6e4528') => solid(k => { const u = k.u, y = k.crown + .5 * k.Hb;
  const cap = ellipse(300, y, 1.06 * k.Ha, .62 * k.Hb + 6 * u, 180, 360); fill(k, cap.concat([[300 + 1.06 * k.Ha, y + .45 * k.Hb] as P2, [300 - 1.06 * k.Ha, y + .45 * k.Hb] as P2]), col, .62);
  for (const s of [-1, 1]) fill(k, ellipse(300 + s * .98 * k.Ha, k.hc + .18 * k.Hb, 16 * u, 30 * u), shade(col, .9), .62, 30 * u);
  k.p.stroke([[300 - .9 * k.Ha, y - .45 * k.Hb], [300, y - .6 * k.Hb - 4 * u], [300 + .9 * k.Ha, y - .45 * k.Hb]], 2 * u, shade(col, .6));
  const gy = down ? k.hc - .02 * k.Hb : y - 2 * u;
  k.p.band([[300 - 1.04 * k.Ha, gy], [300 + 1.04 * k.Ha, gy]], '#3a2a20', 7 * u, 1.2 * u);
  for (const s of [-1, 1]) { const x = 300 + s * 19 * u; k.p.ell(x, gy, 17 * u, 15 * u, '#c9a24a', 3 * u); k.p.ell(x, gy, 12 * u, 10.5 * u, down ? 'rgba(150,200,240,.55)' : '#8fc4ec', 2.2 * u);
    k.p.ell(x - 4 * u, gy - 4 * u, 3.6 * u, 2.6 * u, '#ffffff', 0); } });
/** riding crop in a hand */
export const crop = (hand = 0): Costume => ({hand: k => { const [x, y] = k.hands[hand] ?? k.hands[0], u = k.u;
  k.p.stroke([[x - 10 * u, y + 30 * u], [x + 30 * u, y - 70 * u]], 4 * u, '#4a2e1a'); k.p.dot(x + 30 * u, y - 70 * u, 4 * u, '#2a1a10'); }});
/** a folded map held up in both hands */
export const mapHeld = (): Costume => ({hand: k => { const [a, b] = [k.hands[0], k.hands[1] ?? k.hands[0]], u = k.u, y = (a[1] + b[1]) / 2;
  const pts: P2[] = [[a[0] - 6 * u, y - 70 * u], [b[0] + 6 * u, y - 74 * u], [b[0] + 8 * u, y + 6 * u], [a[0] - 8 * u, y + 10 * u]];
  k.p.poly(pts, '#efe4c4', 2.4 * u); for (let i = 1; i < 4; i++) k.p.stroke([[a[0] + i * 14 * u, y - 60 * u], [a[0] + i * 22 * u, y - 10 * u]], 1.4 * u, '#b8a57a');
  k.p.stroke([[(a[0] + b[0]) / 2 + 10 * u, y - 44 * u], [(a[0] + b[0]) / 2 + 26 * u, y - 28 * u]], 5 * u, '#d42a2a'); k.p.stroke([[(a[0] + b[0]) / 2 + 26 * u, y - 44 * u], [(a[0] + b[0]) / 2 + 10 * u, y - 28 * u]], 5 * u, '#d42a2a'); }});
/** telephone earpiece (candlestick phone receiver) held to the ear */
export const receiver = (): Costume => ({hand: k => { const [x, y] = k.hands[0], u = k.u; k.p.poly([[x - 9 * u, y - 26 * u], [x + 9 * u, y - 26 * u], [x + 7 * u, y + 6 * u], [x - 7 * u, y + 6 * u]], '#1c1c1c', 2 * u); }});
/** chalk */
export const chalk = (hand = 1): Costume => ({hand: k => { const [x, y] = k.hands[hand] ?? k.hands[0], u = k.u; k.p.stroke([[x, y - 4 * u], [x + 10 * u, y - 16 * u]], 5 * u, '#f4f1ea'); }});
/** pencil in a hand */
export const pencil = (hand = 1): Costume => ({hand: k => { const [x, y] = k.hands[hand] ?? k.hands[0], u = k.u; k.p.stroke([[x - 4 * u, y + 6 * u], [x + 26 * u, y - 30 * u]], 6 * u, '#f2c230'); k.p.dot(x + 26 * u, y - 30 * u, 3 * u, '#2a2a2a'); }});
/** soaked: water drops on head and torso */
export const soaked = (): Costume => ({head: k => { const u = k.u; for (let i = 0; i < 14; i++) { const a = i * 2.4, r = (i * 37 % 100) / 100;
  k.p.ell(300 + Math.cos(a) * r * .9 * k.Ha, k.hc + Math.sin(a) * r * .9 * k.Hb, 3 * u, 4.5 * u, 'rgba(150,205,255,.75)', 0); } }});

export const JAGGAR = refStyle({jacket: '#b59a66', pants: '#6d5a3e', boots: '#4a3020', hat: 'hair', hair: '#d9d6cf', hairStyle: 'short', brows: '#cfcbc2', moustache: '#e4e1da', stache: 'walrus', iris: '#4a6a8a', hand: true} as Outfit);
export const JAG = dress(collar('#f4efe2'), tie('#5a3a2a', '#c9a24a'), glasses('#3a2a20'), pith());
export const PATTON = refStyle({jacket: '#6b6a45', pants: '#c2ad7c', boots: '#3a2418', hat: 'hair', hair: '#b8935a', hairStyle: 'slick', brows: '#a07a48', iris: '#5a7fa0', hand: true} as Outfit);
export const PAT = dress(collar('#d9cfa8'), tie('#4a4a2e', '#4a4a2e'), garrison(), crop(0));
export const PILOT = (i: number) => refStyle({jacket: ['#7a4a2a', '#5e3b22', '#86532e'][i % 3], pants: '#4a3a2a', boots: INK, hat: 'hair', hair: '#3a2a1e', hairStyle: 'short', iris: '#4a3220', hand: true} as Outfit);
export const PIL = (down = false, sc = '#f4f1ea') => dress(flyHelmet(down), scarf(sc));
export const GEOLOGIST = refStyle({jacket: '#8a6e4e', pants: '#4a3f35', boots: '#2a1c14', hat: 'hair', hair: '#9a948a', hairStyle: 'balding', brows: '#6a645a', moustache: '#8a847a', stache: 'pencil', iris: '#3f6a4a', hand: true} as Outfit);
export const GEO = dress(collar(), bowtie('#b02a34'), glasses('#2a1c17'));

const TOWN: [string, string, string, Outfit['hairStyle'], boolean][] = [
  ['#3fa7c9', '#e9e2cf', '#2b211c', 'short', true], ['#e2574c', '#3b3f52', '#1f1a17', 'curly', false], ['#f4f1ea', '#6a5a44', '#2b211c', 'slick', true],
  ['#7bbf6a', '#3d3540', '#5a3b2a', 'messy', false], ['#f2a33a', '#2f3a52', '#1f1a17', 'short', true], ['#d677b0', '#f4f1ea', '#3a2a20', 'curly', false],
  ['#e9e2cf', '#4a4038', '#8a8378', 'balding', false], ['#4f7fc9', '#e9e2cf', '#1f1a17', 'short', true],
];
export const townsman = (i: number): Outfit => { const [j, p, h, s] = TOWN[i % TOWN.length]; return refStyle({jacket: j, pants: p, boots: INK, hat: 'hair', hair: h, hairStyle: s, brows: h, iris: ['#4a3220', '#3f6a9a', '#3f7a4a'][i % 3], hand: true, build: i === 9 ? 'kid' : undefined} as Outfit); };
export const TOWN_COSTUME = (i: number): Costume => TOWN[i % TOWN.length][4] ? dress(collar(), sunHat('#e9cf8a', ['#2a4a7a', '#b03030', '#3a6a3a'][i % 3])) : collar();
export const HOSEMAN = refStyle({jacket: '#3fa7c9', pants: '#e9e2cf', boots: '#4a3020', hat: 'hair', hair: '#2b211c', hairStyle: 'short', brows: '#2b211c', moustache: '#2b211c', stache: 'chevron', iris: '#4a3220', hand: true, build: 'stout'} as Outfit);
export const HOSE = dress(collar(), sunHat('#e9cf8a', '#2a4a7a'));
export const KID = refStyle({jacket: '#f08a2c', pants: '#3b5b9a', boots: '#f4f1ea', hat: 'hair', hair: '#2b211c', hairStyle: 'messy', brows: '#2b211c', iris: '#4a3220', hand: true, build: 'kid'} as Outfit);
