// pen-cap cast: the kid (striped shirt, messy hair) and Mom (apron). Drawn on the cards: the x-ray of the kid's airway
// (windpipe, lungs, the cap lodged in it, air moving through the hole or stopped by a solid cap) and a blue face when
// no air gets through. The pen itself is 3D (Pen.tsx) and sits at the drawn hand / mouth recorded here.
import {shade, type Costume, type Kit, type Outfit} from '../../../../templates/bridge/toon';
import {apron, dress} from './kit/costume';
import {refStyle} from './kit/world';

type P2 = [number, number];
const ellipse = (cx: number, cy: number, rx: number, ry: number, a0 = 0, a1 = 360, n = 36): P2[] =>
  Array.from({length: n + 1}, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)] as P2; });

/** where the kid's hands and mouth are on his card (design units 600 x 1000), written each draw */
export const KIDC = {hand: [300, 500] as P2, hand2: [300, 500] as P2, mouth: [300, 300] as P2, headR: 60};
export const track: Costume = {
  hand: k => { KIDC.hand = (k.hands[1] ?? k.hands[0]) as P2; KIDC.hand2 = (k.hands[0] ?? k.hands[1]) as P2; },
  head: k => { KIDC.mouth = [300, k.hc + .5 * k.Hb]; KIDC.headR = k.Ha; },
};

/** red-and-white striped shirt */
export const stripes = (col = '#e2453c'): Costume => ({torso: k => { const u = k.u, top = k.tcy - k.Tb, bot = k.torsoBot;
  for (let y = top + 10 * u; y < bot - 6 * u; y += 26 * u) k.p.band([[k.tcx - 1.3 * k.Ta, y], [k.tcx + 1.3 * k.Ta, y + 2 * u]], col, 11 * u, 0, 'butt'); }});

export type XrayFx = {
  /** 0..1 the x-ray fades in over neck + chest */
  a: number;
  /** 0..1 the cap has its hole (1) or is solid (0) */
  hole: number;
  /** air flow 0..1 (dots moving through the windpipe); lungs breathe with it */
  flow: number;
  /** time (s) */
  t: number;
  /** 0..1 where the cap is: 0 = in the mouth, 1 = lodged in the windpipe */
  capY: number;
  /** the cap is shown at all */
  cap: boolean;
};
/** the kid's airway in x-ray (inside the torso): the body goes dark, a pink windpipe from the collar to two lungs, the blue cap lodged in it */
export const xray = (fx: XrayFx): Costume => fx.a <= 0 ? {} : ({
  torso: k => { const u = k.u, a = fx.a, lay = k.p.layer; k.p.layer = 0; try {
    const top = k.tcy - k.Tb, mouthY = top - 10 * u, neckY = top + .3 * k.Tb, fork = k.tcy - .2 * k.Tb;
    k.p.poly(k.torso, `rgba(12,18,40,${(.92 * a).toFixed(3)})`, 0);
    const br = 1 + .14 * fx.flow * Math.sin(fx.t * 2 * Math.PI * .9);    // breathing
    for (const s of [-1, 1]) { const L = ellipse(k.tcx + s * .48 * k.Ta, k.tcy + .1 * k.Tb, .36 * k.Ta * br, .62 * k.Tb * br);
      k.p.poly(L, `rgba(255,140,165,${(.55 * a).toFixed(3)})`, 0); k.p.stroke(L, 3 * u, `rgba(255,200,215,${(.9 * a).toFixed(3)})`);
      k.p.stroke([[k.tcx, fork], [k.tcx + s * .3 * k.Ta, fork + .2 * k.Tb], [k.tcx + s * .45 * k.Ta, fork + .45 * k.Tb]], 9 * u, `rgba(255,170,190,${a.toFixed(3)})`); }
    // windpipe (drawn up to the mouth across the neck)
    const pipe: P2[] = [[k.tcx, mouthY], [k.tcx, neckY], [k.tcx, fork]];
    k.p.stroke(pipe, 26 * u, `rgba(255,170,190,${a.toFixed(3)})`); k.p.stroke(pipe, 16 * u, `rgba(60,20,40,${(.85 * a).toFixed(3)})`);
    // air: dots running down the pipe (in) and back up (out); stopped above a solid cap
    const capH = 17 * u, capCy = top + capH / 2 + fx.capY * (.55 * k.Tb);
    if (fx.flow > 0) for (let i = 0; i < 9; i++) { const s = ((fx.t * .9 + i / 9) % 1), y = mouthY + 8 * u + s * (fork - mouthY);
      const blocked = fx.cap && fx.hole < .5 && y > capCy - capH / 2;
      if (!blocked) k.p.dot(k.tcx + 3 * u * Math.sin(i * 2.1), y, 2.6 * u, `rgba(170,230,255,${(fx.flow * a).toFixed(3)})`); }
    // the cap, lodged nose-down: a tapered blue cone (open end up, rounded nose with the hole at the bottom) and its clip
    if (fx.cap) { const cx = k.tcx, top = capCy - capH / 2, bot = capCy + capH / 2, wT = 5.5 * u, wN = 2.2 * u, q = .55 * u;
      const C: P2[] = [[cx - wT, top], [cx + wT, top], [cx + wN + 1.5 * q, bot - 5 * q], ...ellipse(cx, bot - 5 * q, wN + 1.5 * q, 5 * q, 0, 180, 12), [cx - wN - 1.5 * q, bot - 5 * q]];
      k.p.shadedFill(C, '#3d7bff', shade('#3d7bff', .7), k.light, wT, .4); k.p.inkRing(C, 1.6 * u, k.thick);
      k.p.stroke([[cx - wT + 3 * q, top + 2 * q], [cx - wN, bot - 10 * q]], 1.4 * u, 'rgba(255,255,255,.45)');            // shine
      const clip: P2[] = [[cx + wT - 1 * q, top - 3 * q], [cx + wT + 4 * q, top - 3 * q], [cx + wN + 7 * q, bot - 14 * q], [cx + wN + 2 * q, bot - 14 * q]];
      k.p.shadedFill(clip, '#3d7bff', shade('#3d7bff', .7), k.light, 4 * q, .4); k.p.inkRing(clip, 1.2 * u, k.thick);
      k.p.dot(cx + wN + 5 * q, bot - 14 * q, 3 * q, '#3d7bff');
      if (fx.hole > 0) { k.p.stroke([[cx, top + 1 * q], [cx, bot + 1 * q]], 2 * u, `rgba(190,240,255,${(fx.hole * a).toFixed(3)})`);    // the channel through to the hole
        k.p.dot(cx, bot - 1 * q, 1.6 * u, `rgba(20,24,40,${a.toFixed(3)})`); } }
  } finally { k.p.layer = lay; } },
});

/** a blue tint over the face (no air) */
export const blue = (b: number): Costume => b <= 0 ? {} : ({head: k => k.p.over(() => k.p.poly(ellipse(300, k.hc + .1 * k.Hb, .98 * k.Ha, .9 * k.Hb), `rgba(70,120,230,${(.42 * b).toFixed(3)})`, 0))});

export const KID = refStyle({jacket: '#f4f1ea', pants: '#3b5b9a', boots: '#e8e4da', hat: 'hair', hair: '#7a4a24', hairStyle: 'messy', brows: '#7a4a24',
  build: 'kid', iris: '#3f7a4a', hand: true} as Outfit);
export const KID_C = (fx: XrayFx, b = 0): Costume => dress(stripes(), track, xray(fx), blue(b));
export const MOM = refStyle({jacket: '#5a8fc9', pants: '#3a3a48', boots: '#5a3a2a', hat: 'hair', hair: '#3a2418', hairStyle: 'curly', brows: '#3a2418',
  build: 'adult', iris: '#6b4a2e', hand: true} as Outfit);
export const MOM_C: Costume = dress(apron('#f2d16b'));
export type {Kit};
