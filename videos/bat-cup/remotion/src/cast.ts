// bat-cup cast: the hero (a young batter, navy helmet, white pinstripe jersey #7), the champion (a big slugger, red
// helmet / backwards cap, black jersey #44, full beard) and the pitcher (grey road jersey, ball cap). Hands are tracked
// per card so the 3D bats, drill and cheque sit in the drawn hands.
import {INK, shade, type Costume, type Kit, type Outfit} from '../../../../templates/bridge/toon';
import {dress} from './kit/costume';
import {refStyle} from './kit/world';

type P2 = [number, number];
export const HANDS: Record<string, {r: P2; l: P2; chin: number}> = {};
const track = (id: string): Costume => ({
  hand: k => { const hs = k.hands as P2[]; if (!hs.length) return; const r = hs.reduce((m, h) => (h[0] > m[0] ? h : m), hs[0]), l = hs.reduce((m, h) => (h[0] < m[0] ? h : m), hs[0]);
    HANDS[id] = {...(HANDS[id] ?? {chin: 300}), r, l}; },
  head: k => { HANDS[id] = {...(HANDS[id] ?? {r: [300, 500], l: [300, 500]}), chin: k.hc + k.Hb}; },
});
const ellipse = (cx: number, cy: number, rx: number, ry: number, a0 = 0, a1 = 360, n = 48): P2[] =>
  Array.from({length: n + 1}, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)] as P2; });
const fill = (k: Kit, pts: P2[], col: string, dark = .72, R?: number) => { k.p.shadedFill(pts, col, shade(col, dark), k.light, R ?? k.Ha, .4); k.p.inkRing(pts, k.ow * .85, k.thick); };
const gloss = (k: Kit, cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, w = 2.6) => k.p.arc(cx, cy, rx, ry, a0, a1, w * k.u, 'rgba(255,255,255,.7)');
const onTop = (k: Kit, f: () => void) => { const lay = k.p.layer; k.p.layer = 0; try { f(); } finally { k.p.layer = lay; } };

/** batting helmet: a glossy shell over the crown, a short bill to the facing side, an ear flap, a white letter */
export const helmet = (col = '#1d2c5a', letter = 'H'): Costume => ({head: k => onTop(k, () => {
  const u = k.u, y0 = k.crown + .5 * k.Hb;
  const shell: P2[] = [...ellipse(300, y0, 1.08 * k.Ha, .78 * k.Hb, 180, 360, 40), [300 + 1.08 * k.Ha, y0 + 6 * u], [300 - 1.08 * k.Ha, y0 + 6 * u]];
  fill(k, shell, col, .5);
  const flap: P2[] = ellipse(300 - .82 * k.Ha, y0 + .2 * k.Hb, .3 * k.Ha, .34 * k.Hb); fill(k, flap, shade(col, .92), .55, .3 * k.Ha);
  const bill: P2[] = [[300 - .1 * k.Ha, y0 - 2 * u], [300 + 1.05 * k.Ha, y0 - 4 * u], [300 + 1.5 * k.Ha, y0 + 7 * u], [300 + .25 * k.Ha, y0 + 11 * u]];
  fill(k, bill, shade(col, .82), .6);
  gloss(k, 300 - .25 * k.Ha, y0 - .45 * k.Hb, .6 * k.Ha, .3 * k.Hb, 200, 265, 4); gloss(k, 300 - .3 * k.Ha, y0 - .3 * k.Hb, .4 * k.Ha, .2 * k.Hb, 205, 245, 2);
  const g = k.p.g; g.save(); g.font = `bold ${Math.round(34 * u)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 5 * u; g.strokeStyle = INK; g.strokeText(letter, 300 + .15 * k.Ha, y0 - .38 * k.Hb); g.fillStyle = '#ffffff'; g.fillText(letter, 300 + .15 * k.Ha, y0 - .38 * k.Hb); g.restore();
})});
/** ball cap (backwards when `back`): crown dome, a button, the bill to the side (or a strap gap when backwards) */
export const ballCap = (col = '#7a7f88', back = false, letter = ''): Costume => ({head: k => onTop(k, () => {
  const u = k.u, y0 = k.crown + .42 * k.Hb;
  const dome: P2[] = [...ellipse(300, y0, 1.04 * k.Ha, .66 * k.Hb, 180, 360, 40), [300 + 1.04 * k.Ha, y0 + 3 * u], [300 - 1.04 * k.Ha, y0 + 3 * u]];
  fill(k, dome, col, .6);
  if (back) { const bill: P2[] = [[300 - .2 * k.Ha, y0 - 1 * u], [300 - 1.0 * k.Ha, y0 - 4 * u], [300 - 1.45 * k.Ha, y0 + 6 * u], [300 - .3 * k.Ha, y0 + 9 * u]]; fill(k, bill, shade(col, .78), .6);
    k.p.stroke([[300 - .3 * k.Ha, y0 - 6 * u], [300 + .3 * k.Ha, y0 - 6 * u]], 3 * u, shade(col, .55)); }
  else { const bill: P2[] = [[300 - .1 * k.Ha, y0 - 2 * u], [300 + 1.0 * k.Ha, y0 - 5 * u], [300 + 1.48 * k.Ha, y0 + 6 * u], [300 + .25 * k.Ha, y0 + 10 * u]]; fill(k, bill, shade(col, .78), .6); }
  k.p.dot(300, k.crown - .12 * k.Hb, 4 * u, shade(col, .8));
  gloss(k, 300 - .25 * k.Ha, y0 - .4 * k.Hb, .55 * k.Ha, .28 * k.Hb, 200, 255);
  if (letter && !back) { const g = k.p.g; g.save(); g.font = `bold ${Math.round(30 * u)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#ffffff'; g.fillText(letter, 300 + .1 * k.Ha, y0 - .3 * k.Hb); g.restore(); }
})});
/** baseball jersey over the torso: pinstripes (optional), a button placket, trim at the neck and a chest number */
export const jersey = (num: string, trim = '#1d2c5a', numCol = '#1d2c5a', pin = ''): Costume => ({torso: k => {
  const u = k.u, g = k.p.g;
  if (pin) for (let i = -9; i <= 9; i++) { const x = k.tcx + i * 9 * u; k.p.stroke([[x, k.chin - 10 * u], [x + 1 * u, k.torsoBot + 30 * u]], 1.4 * u, pin); }
  // V-neck trim
  k.p.stroke([[k.tcx - 22 * u, k.chin - 2 * u], [k.tcx, k.chin + 22 * u], [k.tcx + 22 * u, k.chin - 2 * u]], 5 * u, trim);
  // placket + buttons
  k.p.stroke([[k.tcx + 3 * u, k.chin + 22 * u], [k.tcx + 3 * u, k.torsoBot + 10 * u]], 2 * u, shade(trim, .9));
  for (let i = 0; i < 4; i++) k.p.dot(k.tcx + 7 * u, k.chin + (34 + i * 22) * u, 2.6 * u, '#f2f2f2');
  // the number
  g.save(); g.font = `bold ${Math.round(44 * u)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 7 * u; g.strokeStyle = '#ffffff'; g.strokeText(num, k.tcx - 30 * u, k.chin + 55 * u); g.lineWidth = 3 * u; g.strokeStyle = INK; g.strokeText(num, k.tcx - 30 * u, k.chin + 55 * u);
  g.fillStyle = numCol; g.fillText(num, k.tcx - 30 * u, k.chin + 55 * u); g.restore();
  // belt
  k.p.band([[k.tcx - 1.3 * k.Ta, k.torsoBot - 4 * u], [k.tcx + 1.3 * k.Ta, k.torsoBot - 4 * u]], '#1a1a1c', 7 * u, 1.2 * u);
}});

export const HERO = refStyle({jacket: '#f4f2ec', pants: '#eceae2', boots: '#16161a', hat: 'hair', hair: '#3a2416', hairStyle: 'short', brows: '#3a2416', build: 'adult', iris: '#4a6a8e', hand: true} as Outfit);
export const HERO_C: Costume = dress(jersey('7', '#1d2c5a', '#1d2c5a', 'rgba(29,44,90,.35)'), helmet('#1d2c5a', 'H'), track('hero'));
export const HERO_CAP: Costume = dress(jersey('7', '#1d2c5a', '#1d2c5a', 'rgba(29,44,90,.35)'), ballCap('#1d2c5a', false, 'H'), track('hero'));
export const CHAMP = refStyle({jacket: '#1c1c22', pants: '#d8d6ce', boots: '#101012', hat: 'hair', hair: '#1a120c', hairStyle: 'short', brows: '#1a120c', beard: 'full', build: 'stout', iris: '#3a2a1c', hand: true} as Outfit);
export const CHAMP_C: Costume = dress(jersey('44', '#c0202a', '#c0202a'), ballCap('#c0202a', true), track('champ'));
export const CHAMP_BAT: Costume = dress(jersey('44', '#c0202a', '#c0202a'), helmet('#c0202a', 'C'), track('champ'));
export const PITCH = refStyle({jacket: '#9aa0a8', pants: '#9aa0a8', boots: '#151517', hat: 'hair', hair: '#6a4a2a', hairStyle: 'short', brows: '#6a4a2a', stache: 'chevron', build: 'adult', iris: '#3d6a3a', hand: true} as Outfit);
export const PITCH_C: Costume = dress(jersey('21', '#2a6a3a', '#2a6a3a'), ballCap('#2a6a3a', false, 'P'), track('pitch'));
