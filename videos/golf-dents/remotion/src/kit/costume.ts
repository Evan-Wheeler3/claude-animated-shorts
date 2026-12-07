// Costume pieces for the reference-style cast. Every piece is built from the body geometry the toon code hands over
// (Kit: real head outline, torso outline, shoulders, hands) and drawn with the same Pen tools as the body
// (shaded fill toward the light + thick-thin ink ring), so hats sit on the head, clothes follow the torso and all of it
// shades and tilts with the character. Use: bodyFront(p, outfit, {costume: dress(tricorn('#3a2a20'), apron(), ...)}).
import {INK, mix, shade, type Costume, type Kit} from '../../../../../templates/bridge/toon';

type P2 = [number, number];
const ellipse = (cx: number, cy: number, rx: number, ry: number, a0 = 0, a1 = 360, n = 48): P2[] =>
  Array.from({length: n + 1}, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)] as P2; });
const fill = (k: Kit, pts: P2[], col: string, dark = .72, R?: number) => { k.p.shadedFill(pts, col, shade(col, dark), k.light, R ?? k.Ha, .4); k.p.inkRing(pts, k.ow * .85, k.thick); };
const gloss = (k: Kit, cx: number, cy: number, rx: number, ry: number, a0: number, a1: number) => k.p.arc(cx, cy, rx, ry, a0, a1, 2.2 * k.u, 'rgba(255,255,255,.55)');
/** points of the head outline above a given height (the crown), in order left -> right */
const crownArc = (k: Kit, yCut: number, grow = 1.04): P2[] => {
  const cx = 300; const top = k.head.filter(([, y]) => y <= yCut).map(([x, y]) => [cx + (x - cx) * grow, k.hc + (y - k.hc) * grow] as P2);
  return top.sort((a, b) => a[0] - b[0]);
};

/** combine pieces into one costume */
export const dress = (...cs: Costume[]): Costume => ({
  torso: k => cs.forEach(c => c.torso?.(k)), behindHead: k => cs.forEach(c => c.behindHead?.(k)),
  head: k => cs.forEach(c => c.head?.(k)), hand: k => cs.forEach(c => c.hand?.(k)),
});

// ---------------- hats ----------------
/** 1690s tricorn: a low felt crown hugging the head + three turned-up brim corners, gold braid edge */
export const tricorn = (col = '#2f2622', braid = '#c9a24a'): Costume => ({head: k => {
  const u = k.u, y0 = k.crown + .42 * k.Hb, w = k.Ha * 1.42;
  const brim: P2[] = [[300 - w, y0 - 6 * u], [300 - w * .55, y0 - 22 * u], [300, y0 - 12 * u], [300 + w * .55, y0 - 22 * u], [300 + w, y0 - 6 * u],
    [300 + w * .6, y0 + 10 * u], [300, y0 + 16 * u], [300 - w * .6, y0 + 10 * u]];
  const dome = [...crownArc(k, y0, 1.06), [300 + k.Ha, y0] as P2, [300 - k.Ha, y0] as P2];
  fill(k, dome, col, .62); fill(k, brim, col, .6, w);
  k.p.stroke([brim[0], brim[1], brim[2], brim[3], brim[4]], 3 * u, braid);
  gloss(k, 300 - .2 * k.Ha, k.crown + .3 * k.Hb, .55 * k.Ha, .3 * k.Hb, 205, 260);
}});
/** flat working cap: soft crown following the head + a short peak toward the facing side */
export const flatCap = (col = '#4f5a3a'): Costume => ({head: k => {
  const u = k.u, y0 = k.crown + .4 * k.Hb;
  const dome = [...crownArc(k, y0, 1.07), [300 + k.Ha * 1.05, y0 + 2 * u] as P2, [300 - k.Ha * 1.05, y0 + 2 * u] as P2];
  fill(k, dome, col, .6);
  const peak: P2[] = [[300 - .2 * k.Ha, y0 - 2 * u], [300 + .9 * k.Ha, y0 - 6 * u], [300 + 1.35 * k.Ha, y0 + 4 * u], [300 + .3 * k.Ha, y0 + 9 * u]];
  fill(k, peak, shade(col, .75), .7);
  k.p.dot(300, k.crown - 1 * u, 4 * u, shade(col, .8));
  gloss(k, 300 - .25 * k.Ha, k.crown + .32 * k.Hb, .55 * k.Ha, .28 * k.Hb, 200, 255);
}});
/** motoring cap with brass goggles pushed up on the front */
export const motorCap = (col = '#6b5a3a'): Costume => dress(flatCap(col), {head: k => {
  const u = k.u, y = k.crown + .36 * k.Hb;
  k.p.band([[300 - 1.02 * k.Ha, y + 4 * u], [300 + 1.02 * k.Ha, y + 4 * u]], '#4a3220', 5 * u, 1.6 * u);
  for (const s of [-1, 1]) { const x = 300 + s * .38 * k.Ha;
    k.p.ell(x, y, 15 * u, 15 * u, '#c9a24a', 3 * u); k.p.ell(x, y, 10 * u, 10 * u, '#8fc4ec', 2.4 * u);
    k.p.ell(x - 3 * u, y - 3 * u, 3 * u, 2.4 * u, '#ffffff', 0); }
}});
/** full-bottomed periwig: one cloud of curls around the actual head outline down to the shoulders + a crown fringe */
export const periwig = (col = '#ece7dc'): Costume => {
  const curls = (k: Kit): P2[] => { const out: P2[] = [];
    for (let i = 0; i <= 10; i++) { const a = Math.PI * (1 + i / 10); out.push([300 + 1.07 * k.Ha * Math.cos(a), k.hc + 1.07 * k.Hb * Math.sin(a)]); }
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) out.push([300 + s * (1.08 * k.Ha + 4 * k.u * (i % 2)), k.hc + .3 * k.Hb + i * .4 * k.Hb]);
    return out; };
  return {
    behindHead: k => { const r = .34 * k.Ha; const cs = curls(k);
      cs.forEach(([x, y]) => k.p.ell(x, y, r + k.ow * .5, r + k.ow * .5, INK, 0));            // one shared outline
      cs.forEach(([x, y]) => { const c = ellipse(x, y, r, r); k.p.shadedFill(c, col, shade(col, .8), k.light, r, .35); });
      cs.forEach(([x, y], i) => k.p.arc(x, y, r * .5, r * .5, 40 * i, 40 * i + 170, 1.8 * k.u, shade(col, .72))); },
    head: k => { const r = .26 * k.Ha;
      for (let i = 0; i < 7; i++) { const a = Math.PI * (1.12 + .76 * i / 6); const x = 300 + .86 * k.Ha * Math.cos(a), y = k.hc - .05 * k.Hb + .86 * k.Hb * Math.sin(a);
        const c = ellipse(x, y, r, r); k.p.shadedFill(c, shade(col, 1.03), shade(col, .82), k.light, r, .35); k.p.inkRing(c, k.ow * .7, k.thick);
        k.p.arc(x, y, r * .45, r * .45, 30 * i, 30 * i + 160, 1.6 * k.u, shade(col, .72)); } },
  };
};

// ---------------- clothes (drawn inside the torso clip) ----------------
/** leather work apron with stitched hem and a coin pocket; straps run to the shoulders */
export const apron = (col = '#9a6a3a'): Costume => ({torso: k => {
  const u = k.u, top = k.tcy - .45 * k.Tb, w0 = .55 * k.Ta, w1 = .85 * k.Ta;
  const body: P2[] = [[k.tcx - w0, top], [k.tcx + w0, top], [k.tcx + w1, k.torsoBot + 6 * u], [k.tcx - w1, k.torsoBot + 6 * u]];
  k.p.gradFill(body, col, shade(col, .66), k.light); k.p.poly(body, null, k.ow * .7);
  for (const s of [-1, 1]) k.p.band([[k.tcx + s * w0 * .8, top], [k.shoulders[s < 0 ? 0 : 1][0] - s * 6 * u, k.chin]], shade(col, .8), 6 * u, 1.8 * u);
  const pk: P2[] = [[k.tcx - 12 * u, k.tcy + .1 * k.Tb], [k.tcx + 12 * u, k.tcy + .1 * k.Tb], [k.tcx + 11 * u, k.tcy + .45 * k.Tb], [k.tcx - 11 * u, k.tcy + .45 * k.Tb]];
  k.p.poly(pk, shade(col, .78), k.ow * .6);
  k.p.stroke([[k.tcx - w1 * .9, k.torsoBot - 2 * u], [k.tcx + w1 * .9, k.torsoBot - 2 * u]], 1.6 * u, '#e8c890');
}});
/** lace cravat (jabot) at the collar */
export const cravat = (col = '#fbf8f0'): Costume => ({torso: k => {
  const u = k.u, y = k.chin + 4 * u;
  [[0, 0, 14], [-9, 14, 11], [9, 14, 11], [0, 27, 10]].forEach(([dx, dy, r]) => { const c = ellipse(k.tcx + dx * u, y + dy * u, r * u, r * .72 * u);
    k.p.shadedFill(c, col, shade(col, .86), k.light, r * u, .3); k.p.inkRing(c, k.ow * .55, k.thick); });
}});
/** belt with a brass buckle at the waist */
export const belt = (col = '#3a2618', buckle = '#e8c45a'): Costume => ({torso: k => {
  const u = k.u, y = k.torsoBot - .22 * k.Tb;
  k.p.band([[k.tcx - 1.3 * k.Ta, y], [k.tcx + 1.3 * k.Ta, y]], col, 9 * u, 2 * u);
  k.p.poly([[k.tcx - 7 * u, y - 7 * u], [k.tcx + 7 * u, y - 7 * u], [k.tcx + 7 * u, y + 7 * u], [k.tcx - 7 * u, y + 7 * u]], buckle, 2 * u);
  k.p.poly([[k.tcx - 3 * u, y - 3 * u], [k.tcx + 3 * u, y - 3 * u], [k.tcx + 3 * u, y + 3 * u], [k.tcx - 3 * u, y + 3 * u]], col, 1.2 * u);
}});
/** gold chain dipping across the chest with a round pendant */
export const chain = (col = '#e8c45a'): Costume => ({torso: k => {
  const u = k.u, [L, R] = k.shoulders, y = k.chin + .55 * k.Tb;
  for (let i = 0; i <= 18; i++) { const t = i / 18, x = L[0] + (R[0] - L[0]) * t, yy = L[1] + (y - L[1]) * Math.sin(Math.PI * t); k.p.ell(x, yy, 2.6 * u, 2 * u, col, 1.1 * u); }
  k.p.ell(k.tcx, y + 7 * u, 6 * u, 6 * u, col, 1.6 * u); k.p.dot(k.tcx - 1.5 * u, y + 5.5 * u, 1.6 * u, '#fff6cc');
}});
/** knitted scarf wrapped at the collar, one tail blowing to the side (tail drawn outside the torso) */
export const scarf = (col = '#d9443a'): Costume => ({
  torso: k => { const u = k.u; const b: P2[] = [[k.tcx - 1.1 * k.Ta, k.chin - 2 * u], [k.tcx + 1.1 * k.Ta, k.chin - 2 * u], [k.tcx + 1.1 * k.Ta, k.chin + 14 * u], [k.tcx - 1.1 * k.Ta, k.chin + 14 * u]];
    k.p.gradFill(b, col, shade(col, .7), k.light); for (let i = -3; i <= 3; i++) k.p.stroke([[k.tcx + i * 9 * u, k.chin], [k.tcx + i * 9 * u, k.chin + 12 * u]], 1.4 * u, shade(col, .78)); },
  hand: k => { const u = k.u, x = k.tcx + .5 * k.Ta, y = k.chin + 10 * u;
    const tail: P2[] = [[x, y], [x + 30 * u, y + 6 * u], [x + 52 * u, y - 4 * u], [x + 56 * u, y + 8 * u], [x + 30 * u, y + 20 * u], [x - 2 * u, y + 16 * u]];
    k.p.shadedFill(tail, col, shade(col, .7), k.light, 30 * u, .3); k.p.inkRing(tail, k.ow * .6, k.thick);
    for (const dx of [50, 54]) k.p.stroke([[x + dx * u, y + 4 * u], [x + (dx + 6) * u, y + 10 * u]], 1.6 * u); },
});

// ---------------- hand props ----------------
/** straight razor held in a raised hand (hands[1] = right hand) */
export const razor = (hand = 1): Costume => ({hand: k => {
  const [x, y] = k.hands[hand] ?? k.hands[k.hands.length - 1], u = k.u, a = -.55, c = Math.cos(a), s = Math.sin(a);
  const R = (pts: P2[]): P2[] => pts.map(([px, py]) => [x + px * c - py * s, y + px * s + py * c]);
  k.p.poly(R([[-4 * u, -3 * u], [34 * u, -3 * u], [34 * u, 4 * u], [-4 * u, 4 * u]]), '#8a5a32', 1.8 * u);
  const blade = R([[-4 * u, -4 * u], [-46 * u, -7 * u], [-50 * u, 2 * u], [-44 * u, 6 * u], [-4 * u, 4 * u]]);
  k.p.shadedFill(blade, '#f4f8fc', '#a9b4c2', k.light, 20 * u, .3); k.p.inkRing(blade, k.ow * .55, k.thick);
  k.p.dot(x, y, 5.5 * u);
}});
/** a fat coin purse hanging from a hand */
export const coinBag = (hand = 0, col = '#b08048'): Costume => ({hand: k => {
  const [x, y] = k.hands[hand] ?? k.hands[0], u = k.u;
  const bag = ellipse(x, y + 22 * u, 16 * u, 18 * u); k.p.shadedFill(bag, col, shade(col, .65), k.light, 18 * u, .35); k.p.inkRing(bag, k.ow * .6, k.thick);
  k.p.band([[x - 8 * u, y + 5 * u], [x + 8 * u, y + 5 * u]], shade(col, .6), 4 * u, 1.2 * u);
  k.p.ell(x + 4 * u, y + 30 * u, 4 * u, 4 * u, '#e8c45a', 1.2 * u); k.p.dot(x, y, 5.5 * u);
}});
/** stubble dots + a gold tooth (face extras, drawn with the head) */
export const rough = (tooth = true): Costume => ({head: k => {
  const u = k.u; for (let i = 0; i < 30; i++) { const a = Math.PI * (.12 + .76 * i / 29); k.p.dot(300 + .78 * k.Ha * Math.cos(a) * (i % 2 ? 1 : .9), k.hc + .25 * k.Hb + .62 * k.Hb * Math.sin(a) * (i % 2 ? 1 : .88), 1.3 * u, 'rgba(70,60,60,.55)'); }
  if (tooth) k.p.poly([[300 + 6 * u, k.hc + .43 * k.Hb], [300 + 12 * u, k.hc + .43 * k.Hb], [300 + 12 * u, k.hc + .52 * k.Hb], [300 + 6 * u, k.hc + .52 * k.Hb]], '#f2c23a', 1 * u);
}});
/** shaving foam blob on the nose */
export const foam = (): Costume => ({head: k => { const u = k.u, x = 300 + .42 * k.Ha, y = k.hc + .12 * k.Hb;
  [[0, 0, 1], [-.9, .2, .7], [.9, .15, .75], [-.4, -.6, .6], [.45, -.55, .65]].forEach(([dx, dy, r]) => { const c = ellipse(x + dx * 15 * u, y + dy * 15 * u, 15 * r * u, 15 * r * u);
    k.p.shadedFill(c, '#ffffff', '#d6dee8', k.light, 15 * u, .3); k.p.inkRing(c, k.ow * .5, k.thick); }); }});
export {mix};

// ---------------- look v3 pieces (sand-rails, 2026-12-03: "outfits could be more impressive and realistic") ----------------
/** shirt collar: two pointed white wings under the chin */
export const collar = (col = '#f4f1ea'): Costume => ({torso: k => {
  const u = k.u, y = k.chin;
  for (const s of [-1, 1]) { const w: P2[] = [[k.tcx, y + 2 * u], [k.tcx + s * 20 * u, y - 2 * u], [k.tcx + s * 15 * u, y + 15 * u]]; fill(k, w, col, .82, 14 * u); }
}});
/** necktie with diagonal stripes */
export const tie = (col = '#8c2f2f', stripe = '#d9b25a'): Costume => ({torso: k => {
  const u = k.u, y = k.chin + 6 * u, L = .62 * k.Tb, t: P2[] = [[k.tcx - 5 * u, y], [k.tcx + 5 * u, y], [k.tcx + 9 * u, y + L], [k.tcx, y + L + 10 * u], [k.tcx - 9 * u, y + L]];
  k.p.shadedFill(t, col, shade(col, .7), k.light, 12 * u, .3);
  k.p.clip(t, () => { for (let i = 0; i < 9; i++) k.p.stroke([[k.tcx - 14 * u, y + (i * 9 - 4) * u], [k.tcx + 14 * u, y + (i * 9 + 6) * u]], 2.6 * u, stripe); });
  k.p.poly(t, null, k.ow * .6); k.p.poly([[k.tcx - 6 * u, y - 2 * u], [k.tcx + 6 * u, y - 2 * u], [k.tcx + 4 * u, y + 7 * u], [k.tcx - 4 * u, y + 7 * u]], shade(col, .85), k.ow * .6);
}});
/** chest pocket with a pen (or pencil) sticking out, on the light side */
export const pocketPen = (col: string, pen = '#3a6fd1', side = 1): Costume => ({torso: k => {
  const u = k.u, x = k.tcx + side * .5 * k.Ta, y = k.chin + .42 * k.Tb;
  k.p.poly([[x - 2.5 * u, y - 14 * u], [x + 2.5 * u, y - 14 * u], [x + 2.5 * u, y + 4 * u], [x - 2.5 * u, y + 4 * u]], pen, k.ow * .45);
  const pk: P2[] = [[x - 11 * u, y - 2 * u], [x + 11 * u, y - 2 * u], [x + 10 * u, y + 16 * u], [x - 10 * u, y + 16 * u]];
  k.p.shadedFill(pk, shade(col, .9), shade(col, .7), k.light, 14 * u, .3); k.p.poly(pk, null, k.ow * .5);
}});
/** fit helpers (owner 2026-12-03: "clothes always fit naturally, especially straps, shoulders and necks"): pieces are
 *  laid out from the torso outline itself, never from fixed offsets, and run past the edge so the torso clip trims them
 *  exactly on the body line */
const torsoTop = (k: Kit, x: number): number => {   // the torso outline's top edge at canvas x
  let best: P2 | null = null; for (const q of k.torso) if (q[1] < k.tcy && (!best || Math.abs(q[0] - x) < Math.abs(best[0] - x))) best = q;
  return best ? best[1] : k.chin;
};
const qbz = (a: P2, c: P2, b: P2, n = 12): P2[] => Array.from({length: n + 1}, (_, i) => { const t = i / n, m = 1 - t; return [m * m * a[0] + 2 * m * t * c[0] + t * t * b[0], m * m * a[1] + 2 * m * t * c[1] + t * t * b[1]] as P2; });
const band = (pts: P2[], w0: number, w1: number): P2[] => {   // a cloth strip of tapering width along a path, as one closed shape
  const L: P2[] = [], R: P2[] = [], n = pts.length;
  pts.forEach((q, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, w = (w0 + (w1 - w0) * i / (n - 1)) / 2;
    L.push([q[0] - dy / l * w, q[1] + dx / l * w]); R.push([q[0] + dy / l * w, q[1] - dx / l * w]); });
  return [...L, ...R.reverse()];
};
/** bib overalls: a bib with a soft curved top, flaring to the full torso below the chest (the clip fits it to the body);
 *  straps run from the bib corners up over the chest and over the shoulder line, following the body's curve */
export const overalls = (col = '#3d5f9a', brass = '#e2b64a'): Costume => ({torso: k => {
  const u = k.u, top = k.chin + .4 * k.Tb, w = .58 * k.Ta, flare = top + .3 * k.Tb, wide = 1.5 * k.Ta, bot = k.torsoBot + 12 * u;
  const bib: P2[] = [...qbz([k.tcx - w, top + 2 * u], [k.tcx, top - 4 * u], [k.tcx + w, top + 2 * u], 10),
    ...qbz([k.tcx + w, top + 2 * u], [k.tcx + w * 1.02, flare], [k.tcx + wide, flare + .2 * k.Tb], 8).slice(1), [k.tcx + wide, bot], [k.tcx - wide, bot],
    ...qbz([k.tcx - wide, flare + .2 * k.Tb], [k.tcx - w * 1.02, flare], [k.tcx - w, top + 2 * u], 8).slice(0, -1)];
  k.p.poly(bib, col, k.ow * .6);
  for (const s of [-1, 1]) {
    const x1 = k.tcx + s * .6 * k.Ta, y1 = torsoTop(k, x1), a: P2 = [k.tcx + s * w * .78, top + 4 * u];
    const strap = qbz(a, [k.tcx + s * w * .92, (top + y1) / 2], [x1 + s * 3 * u, y1 - 14 * u], 12);   // runs on past the shoulder line
    k.p.poly(band(strap, 10 * u, 8.5 * u), shade(col, .9), 1.5 * u);
    k.p.stroke(band(strap, 6.5 * u, 5 * u).slice(0, 13), .9 * u, shade(col, .6));   // stitching
    k.p.poly([[a[0] - 6 * u, a[1] - 4 * u], [a[0] + 6 * u, a[1] - 4 * u], [a[0] + 6 * u, a[1] + 5 * u], [a[0] - 6 * u, a[1] + 5 * u]], brass, 1.3 * u);   // buckle
    k.p.ell(a[0], a[1] + .5 * u, 2.2 * u, 2.2 * u, shade(brass, .7), 0);
  }
  const pk: P2[] = [[k.tcx - 14 * u, top + 9 * u], [k.tcx + 14 * u, top + 9 * u], [k.tcx + 13 * u, top + 29 * u], [k.tcx - 13 * u, top + 29 * u]];
  k.p.poly(pk, shade(col, .9), k.ow * .45);
  k.p.stroke([[k.tcx - 12 * u, top + 12 * u], [k.tcx + 12 * u, top + 12 * u]], 1 * u, shade(col, .6));
}});
/** neckerchief: a rolled band round the base of the neck (following the collar line), knotted at the front, the
 *  triangle hanging from the knot onto the chest */
export const neckerchief = (col = '#c8372d'): Costume => ({torso: k => {
  const u = k.u, y = k.chin;
  const tri: P2[] = [[k.tcx - 17 * u, y + 2 * u], [k.tcx + 17 * u, y + 2 * u], ...qbz([k.tcx + 17 * u, y + 2 * u], [k.tcx + 9 * u, y + 18 * u], [k.tcx + 2 * u, y + 29 * u], 6).slice(1),
    ...qbz([k.tcx - 1 * u, y + 29 * u], [k.tcx - 9 * u, y + 17 * u], [k.tcx - 17 * u, y + 2 * u], 6).slice(0, -1)];
  k.p.poly(tri, col, k.ow * .55);
  k.p.clip(tri, () => { for (const [dx, dy] of [[-8, 9], [6, 6], [-2, 17], [9, 13], [0, 24]]) k.p.dot(k.tcx + dx * u, y + dy * u, 1.4 * u, '#f4efe4'); });
  const roll = qbz([k.tcx - 30 * u, y - 8 * u], [k.tcx, y + 9 * u], [k.tcx + 30 * u, y - 8 * u], 14);
  k.p.poly(band(roll, 7 * u, 7 * u), shade(col, .92), k.ow * .5);
  k.p.ell(k.tcx, y + 3 * u, 5.5 * u, 4.5 * u, shade(col, .85), k.ow * .45);   // knot
}});
/** waistcoat: open V over the shirt down to the chest, then closed (the halves overlap on the centre line), buttons on
 *  the closing line; the outer edges run past the body line and the clip fits them */
export const waistcoat = (col = '#a8322c', btn = '#e8c45a'): Costume => ({torso: k => {
  const u = k.u, top = k.chin - 6 * u, w = 1.5 * k.Ta, vY = k.chin + .42 * k.Tb, bot = k.torsoBot + 10 * u;
  for (const s of [1, -1]) {   // the right half first, the left (button side) laps over it
    const half: P2[] = [[k.tcx + s * 21 * u, top], ...qbz([k.tcx + s * 21 * u, top], [k.tcx + s * 12 * u, vY - 8 * u], [k.tcx - s * 2.5 * u, vY], 8).slice(1),
      [k.tcx - s * 2.5 * u, bot - 10 * u], [k.tcx + s * 6 * u, bot], [k.tcx + s * w, bot], [k.tcx + s * w, top]];
    k.p.poly(half, col, k.ow * .6);
  }
  for (let i = 0; i < 3; i++) k.p.ell(k.tcx - 1 * u, vY + 7 * u + i * .17 * k.Tb, 3.2 * u, 3.2 * u, btn, 1.2 * u);
}});
/** bow tie */
export const bowtie = (col = '#1f2a44'): Costume => ({torso: k => {
  const u = k.u, y = k.chin + 6 * u;
  for (const s of [-1, 1]) fill(k, [[k.tcx, y], [k.tcx + s * 16 * u, y - 8 * u], [k.tcx + s * 16 * u, y + 8 * u]], col, .7, 12 * u);
  k.p.ell(k.tcx, y, 4.5 * u, 5 * u, shade(col, .85), k.ow * .5);
}});
/** round glasses (two rims + bridge), on the head hook */
export const glasses = (col = '#2a1c17', facing = 0): Costume => ({head: k => {
  const u = k.u, fx = 300 + 7 * u * facing, ex = 15 * u, y = k.hc;
  for (const s of [-1, 1]) { k.p.ell(fx + s * ex, y, 13 * u, 12 * u, 'rgba(220,235,255,0.18)', 0); k.p.ell(fx + s * ex, y, 13 * u, 12 * u, null, 3 * u); k.p.arc(fx + s * ex - 4 * u, y - 4 * u, 6 * u, 5 * u, 200, 260, 1.8 * u, 'rgba(255,255,255,.8)'); }
  k.p.arc(fx, y - 2 * u, 3 * u, 2 * u, 200, 340, 2.4 * u, col);
}});
/** railway cap badge (pair with Outfit hat 'cap'): a brass oval at the front of the crown */
export const capBadge = (brass = '#e8c45a'): Costume => ({head: k => {
  const u = k.u, y = k.crown + .065 * k.HH;   // on the crown front, just above the band (look v3 cap)
  k.p.ell(300, y, 8 * u, 6 * u, brass, 2 * u); k.p.arc(300, y, 4 * u, 3 * u, 200, 500, 1.4 * u, shade(brass, .6));
}});
/** straw sun hat: wide floppy brim + low crown + ribbon */
export const sunHat = (straw = '#e9cf8a', ribbon = '#e0566b'): Costume => ({head: k => {
  // a hat is a solid surface of its own (layer 0), not a cloth overlay: otherwise the hair's relief and contact shadow
  // show through it (owner 2026-12-03: "the hat is see-through")
  const lay = k.p.layer; k.p.layer = 0; try { sunHatBody(k, straw, ribbon); } finally { k.p.layer = lay; } }});
const sunHatBody = (k: Kit, straw: string, ribbon: string) => {
  const u = k.u, y = k.crown + .16 * k.HH;
  fill(k, ellipse(300, y + 6 * u, 1.55 * k.Ha, 16 * u, 180, 360).concat(ellipse(300, y + 6 * u, 1.55 * k.Ha, 22 * u, 0, 180)), straw, .78, k.Ha * 1.5);
  const cr: P2[] = ellipse(300, y - 2 * u, .78 * k.Ha, 30 * u, 180, 360); fill(k, cr, straw, .78);
  k.p.band([[300 - .76 * k.Ha, y - 4 * u], [300 + .76 * k.Ha, y - 4 * u]], ribbon, 7 * u, 1.4 * u);
};
/** beach towel over the shoulders (striped) */
export const towel = (a = '#f2a33a', b = '#3fa7c9'): Costume => ({torso: k => {
  const u = k.u, [L, R] = k.shoulders;
  for (const [sx, sy, s] of [[L[0], L[1], -1], [R[0], R[1], 1]] as const) {
    const t: P2[] = [[sx - 14 * u, sy - 6 * u], [sx + 14 * u, sy - 6 * u], [sx + 12 * u - s * 4 * u, sy + .9 * k.Tb], [sx - 12 * u - s * 4 * u, sy + .9 * k.Tb]];
    k.p.shadedFill(t, a, shade(a, .7), k.light, 20 * u, .3);
    k.p.clip(t, () => { for (let i = 0; i < 6; i++) k.p.stroke([[sx - 20 * u, sy + (i * 18 + 6) * u], [sx + 20 * u, sy + (i * 18 + 6) * u]], 6 * u, b); });
    k.p.poly(t, null, k.ow * .6); }
}});

// ---------------- boot-slits (2026-12-07) ----------------
/** sou'wester rain hat: a round oilskin crown + a wide brim that droops down at the sides and back, stitched rings */
export const souwester = (col = '#e8b425'): Costume => ({head: k => {
  const lay = k.p.layer; k.p.layer = 0; try {
    const u = k.u, y0 = k.crown + .36 * k.Hb, w = k.Ha * 1.5;
    const brim: P2[] = [[300 - w, y0 + 22 * u], [300 - w * .8, y0 - 2 * u], [300 - w * .3, y0 - 8 * u], [300 + w * .3, y0 - 8 * u], [300 + w * .8, y0 - 2 * u], [300 + w, y0 + 22 * u],
      [300 + w * .7, y0 + 14 * u], [300, y0 + 6 * u], [300 - w * .7, y0 + 14 * u]];
    fill(k, brim, shade(col, .9), .62, w);
    const dome = [...crownArc(k, y0, 1.08), [300 + k.Ha * 1.06, y0] as P2, [300 - k.Ha * 1.06, y0] as P2];
    fill(k, dome, col, .62);
    k.p.arc(300, y0 + 2 * u, .98 * w, 10 * u, 195, 345, 1.6 * u, shade(col, .55));
    k.p.arc(300, y0 - 2 * u, 1.0 * k.Ha, 12 * u, 190, 350, 1.4 * u, shade(col, .55));
    gloss(k, 300 - .22 * k.Ha, k.crown + .3 * k.Hb, .55 * k.Ha, .3 * k.Hb, 200, 262);
  } finally { k.p.layer = lay; } }});
/** knit watch cap: a ribbed dome hugging the head + a folded cuff */
export const beanie = (col = '#8a2f2a'): Costume => ({head: k => {
  const lay = k.p.layer; k.p.layer = 0; try {
    const u = k.u, y0 = k.crown + .5 * k.Hb;
    const dome = [...crownArc(k, y0, 1.06), [300 + k.Ha * 1.04, y0] as P2, [300 - k.Ha * 1.04, y0] as P2];
    fill(k, dome, col, .62);
    for (let i = -4; i <= 4; i++) k.p.stroke([[300 + i * .2 * k.Ha, y0 - 2 * u], [300 + i * .17 * k.Ha, k.crown + .14 * k.Hb]], 1.3 * u, shade(col, .6));
    const cuff: P2[] = [[300 - 1.08 * k.Ha, y0 - 12 * u], [300 + 1.08 * k.Ha, y0 - 12 * u], [300 + 1.06 * k.Ha, y0 + 6 * u], [300 - 1.06 * k.Ha, y0 + 6 * u]];
    fill(k, cuff, shade(col, .88), .66);
    for (let i = -9; i <= 9; i++) k.p.stroke([[300 + i * .11 * k.Ha, y0 - 10 * u], [300 + i * .11 * k.Ha, y0 + 4 * u]], 1.2 * u, shade(col, .65));
  } finally { k.p.layer = lay; } }});
/** oilskin coat details: a storm flap down the front with toggles, a seam at the waist, shine streaks */
export const oilskin = (col = '#e8b425', toggle = '#3a2a1c'): Costume => ({torso: k => {
  const u = k.u, x = k.tcx + 3 * u;
  k.p.stroke([[x, k.chin + 4 * u], [x + 1 * u, k.torsoBot]], 2.2 * u, shade(col, .55));
  for (let i = 0; i < 4; i++) { const y = lerpN(k.chin + 22 * u, k.torsoBot - 16 * u, i / 3); k.p.stroke([[x - 7 * u, y], [x + 7 * u, y + 1 * u]], 3.4 * u, toggle); }
  for (const s of [-1, 1]) k.p.stroke([[k.tcx + s * .55 * k.Ta, k.chin + 14 * u], [k.tcx + s * .62 * k.Ta, k.torsoBot - 10 * u]], 2 * u, 'rgba(255,255,255,.28)');
}});
const lerpN = (a: number, b: number, k: number) => a + (b - a) * k;

// ---------------- golf-dents (2026-12-07) ----------------
/** bowler hat: a tall rounded felt dome sitting on the head + a narrow brim curled up at the sides, a ribbon band */
export const bowler = (col = '#1e1c1f', band = '#3a3438'): Costume => ({head: k => {
  const lay = k.p.layer; k.p.layer = 0; try {
    const u = k.u, y0 = k.crown + .34 * k.Hb, w = k.Ha * 1.22, h = .62 * k.Hb;
    const dome: P2[] = ellipse(300, y0, .98 * k.Ha, h, 180, 360, 40);
    fill(k, dome, col, .55);
    k.p.band([[300 - .97 * k.Ha, y0 - 6 * u], [300 + .97 * k.Ha, y0 - 6 * u]], band, 7 * u, 1.2 * u);
    const brim: P2[] = [[300 - w, y0 - 8 * u], [300 - w * .82, y0 + 2 * u], [300, y0 + 7 * u], [300 + w * .82, y0 + 2 * u], [300 + w, y0 - 8 * u],
      [300 + w * .86, y0 + 9 * u], [300, y0 + 14 * u], [300 - w * .86, y0 + 9 * u]];
    fill(k, brim, shade(col, .95), .6, w);
    gloss(k, 300 - .3 * k.Ha, y0 - .62 * h, .5 * k.Ha, .4 * h, 200, 255);
  } finally { k.p.layer = lay; } }});
/** a tweed jacket's check: faint crossing lines over the torso (clipped to it by the torso hook) */
export const tweed = (line = 'rgba(40,24,12,.22)'): Costume => ({torso: k => {
  const u = k.u;
  for (let i = -6; i <= 6; i++) { const x = k.tcx + i * 14 * u; k.p.stroke([[x, k.chin - 10 * u], [x + 2 * u, k.torsoBot + 20 * u]], 1.6 * u, line); }
  for (let j = 0; j < 14; j++) { const y = k.chin + j * 14 * u; k.p.stroke([[k.tcx - 1.6 * k.Ta, y], [k.tcx + 1.6 * k.Ta, y + 1 * u]], 1.6 * u, line); }
}});
