// The blueprint breakdown for boot-slits (same look as grease-fire's). An SVG over the 3D frame, 1080 x 1920. Pure f(t).
// L08: a side cut-away of the boot coming down on the wet deck; as it lands the sole flexes and the slits spread open.
// L09: the slits close: a smooth sole floats on the water film and slides (inset: a puck on ice). The slits come back:
//      each edge is a squeegee; the film under the sole is wiped up into the slits; the rubber touches the deck: GRIP.
// L10: the sole curls into a tire with the same slits.
import React from 'react';
import {AbsoluteFill} from 'remotion';

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => { const t = clamp01(x); return t * t * t * (t * (t * 6 - 15) + 10); };
const ss = (a: number, b: number, t: number) => smooth((t - a) / (b - a));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const rnd = (i: number, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

type Times = Record<string, number>;
const LINE = '#eaf3ff', DIM = 'rgba(234,243,255,.55)', WATER = '#8fe1ff', GUM = '#ffc27a', GRIP = '#9dff8a', MONO = '"DejaVu Sans Mono", "Liberation Mono", monospace';
const X0 = 150, X1 = 930, DECK = 1130, FILM = 18, THICK = 92, SLITS = 7;
const slitX = (i: number) => lerp(X0 + 120, X1 - 120, i / (SLITS - 1));

/** zoom keys: [t, scale, focus x, focus y] */
const zoomAt = (t: number, T: Times) => {
  const K: [number, number, number, number][] = [
    [T.every - .2, .9, 540, 980], [T.lands, 1.05, 540, 1010], [T.open + .3, 1.25, 540, 1060],
    [T.l9, 1.0, 540, 1000], [T.ice, 1.0, 540, 1000], [T.each + .2, 1.2, 540, 1060], [T.wipes, 1.75, 470, 1100], [T.rubber, 1.75, 470, 1100], [T.grips + .3, 1.15, 540, 1060],
    [T.l10, 1.0, 540, 1000], [T.slits10 + .4, .95, 540, 980], [T.l11, .95, 540, 980]];
  let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++;
  const [ta, za, xa, ya] = K[i], [tb, zb, xb, yb] = K[i + 1], k = smooth((t - ta) / Math.max(.01, tb - ta));
  return {z: lerp(za, zb, k), fx: lerp(xa, xb, k), fy: lerp(ya, yb, k)};
};

export const SoleBlueprint: React.FC<{t: number; a: number; T: Times; w: number; h: number}> = ({t, a, T, w, h}) => {
  const {z, fx, fy} = zoomAt(t, T);
  const wipe = ss(T.every - .25, T.every + .3, t), draw = ss(T.every - .1, T.every + .5, t);
  // ---- the sole's state ----
  const drop = ss(T.every, T.lands + .05, t);                                    // L08: coming down
  const open8 = ss(T.lands - .05, T.open + .1, t);                               // slits spread as it lands + flexes
  const smoothK = ss(T.l9 - .15, T.smooth + .2, t) * (1 - ss(T.each - .2, T.each + .2, t));   // L09: the slits gone
  const slitVis = 1 - smoothK;
  const float = ss(T.floats - .2, T.floats + .2, t) * (1 - ss(T.each - .2, T.each + .2, t));
  const slide = t > T.floats && t < T.each + .4 ? Math.sin((t - T.floats) * 2.2) * 70 * float : 0;   // drifting on the film
  const squee = ss(T.squeegee - .25, T.squeegee + .1, t);
  const drain = ss(T.wipes - .1, T.away + .3, t);                                 // the film under the sole wiped into the slits
  const grip = ss(T.rubber - .15, T.grips + .1, t);
  const toTire = ss(T.l10 - .1, T.later + .4, t);
  const open = t < T.l9 ? open8 : Math.max(.35 * slitVis, squee * .9);
  // sole bottom: in the air -> on the film (floats) -> on the deck (grip)
  const onFilm = DECK - FILM, sb = lerp(DECK - 300, t < T.l9 ? onFilm + FILM * .35 * open8 : onFilm, drop) + FILM * grip;
  const flex = t < T.l9 ? 18 * open8 * (1 - ss(T.open + .2, T.l9, t)) : 0;     // the sole bends as it rolls heel -> toe
  const ox = slide;
  const bottomY = (x: number) => sb - flex * Math.sin(Math.PI * (x - X0) / (X1 - X0));
  // sole outline with slit notches cut up from the bottom
  const depth = 62, wid = (k: number) => 3 + 24 * k;
  const pts: string[] = [`M ${X0 + ox} ${sb - THICK + 14}`, `Q ${X0 + ox - 30} ${sb - THICK / 2} ${X0 + ox + 8} ${bottomY(X0 + 8)}`];
  for (let i = 0; i < SLITS; i++) { const x = slitX(i) + ox, wv = wid(open) * slitVis; if (wv < .5) continue;
    pts.push(`L ${x - wv / 2} ${bottomY(slitX(i))}`, `L ${x - 1.2} ${bottomY(slitX(i)) - depth * slitVis}`, `L ${x + 1.2} ${bottomY(slitX(i)) - depth * slitVis}`, `L ${x + wv / 2} ${bottomY(slitX(i))}`); }
  pts.push(`L ${X1 + ox - 6} ${bottomY(X1 - 6)}`, `Q ${X1 + ox + 18} ${sb - THICK / 2} ${X1 + ox} ${sb - THICK + 10}`, 'Z');
  const solePath = pts.join(' ');
  const S = w / 1080;
  const dash = (len: number, k: number) => ({strokeDasharray: len, strokeDashoffset: len * (1 - k)});
  const scr = (x: number, y: number) => [540 + (x - fx) * z, 1000 + (y - fy) * z];
  // the boot's upper (dim line art above the sole)
  const top = sb - THICK;
  const upper = `M ${X0 + 20 + ox} ${top + 10} C ${X0 + 10 + ox} ${top - 150}, ${X0 + 220 + ox} ${top - 200}, ${X0 + 380 + ox} ${top - 230} L ${X0 + 470 + ox} ${top - 620} L ${X1 - 40 + ox} ${top - 620} L ${X1 - 20 + ox} ${top - 120} C ${X1 + ox} ${top - 60}, ${X1 + ox} ${top - 20}, ${X1 - 10 + ox} ${top + 10}`;
  // the water film: full under the sole until it is wiped away (then only beyond the sole's ends)
  const filmUnder = FILM * (1 - drain);
  // droplets squeezed out of the slits (C) and flung out the ends
  const spurts = drain > 0 && drain < 1 ? Array.from({length: 40}, (_, i) => { const sl = i % SLITS, k = clamp01((drain - .3 * rnd(i, 1)) / .7), x = slitX(sl) + ox + (rnd(i, 2) - .5) * 30 * k;
    return {x, y: sb - depth * .5 - 70 * k * rnd(i, 3), r: 4 + 4 * rnd(i, 4), o: Math.sin(Math.PI * k)}; }) : [];
  // the tire (L10)
  const TC = [540, 900], TR = 330;
  return <AbsoluteFill style={{opacity: a}}>
    <svg width={w} height={h} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>
      <defs>
        <radialGradient id="bpbg" cx="50%" cy="50%" r="70%"><stop offset="0" stopColor="#2c69b6" /><stop offset=".7" stopColor="#1d4f91" /><stop offset="1" stopColor="#123667" /></radialGradient>
        <pattern id="g1" width="27" height="27" patternUnits="userSpaceOnUse"><path d="M 27 0 L 0 0 0 27" fill="none" stroke="rgba(255,255,255,.07)" strokeWidth="1.2" /></pattern>
        <pattern id="g2" width="135" height="135" patternUnits="userSpaceOnUse"><path d="M 135 0 L 0 0 0 135" fill="none" stroke="rgba(255,255,255,.17)" strokeWidth="2" /></pattern>
        <pattern id="hatch" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><line x1="0" y1="0" x2="0" y2="16" stroke="rgba(255,194,122,.55)" strokeWidth="3" /></pattern>
        <pattern id="wood" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><line x1="0" y1="0" x2="0" y2="22" stroke="rgba(234,243,255,.25)" strokeWidth="2" /></pattern>
        <clipPath id="wipe"><circle cx="540" cy="1150" r={1500 * wipe} /></clipPath>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      </defs>
      <g clipPath="url(#wipe)">
        <rect width="1080" height="1920" fill="url(#bpbg)" /><rect width="1080" height="1920" fill="url(#g1)" /><rect width="1080" height="1920" fill="url(#g2)" />
        <g transform={`translate(540 1000) scale(${z}) translate(${-fx} ${-fy})`}>
          {/* the deck: planks in section */}
          <g opacity={draw}>
            <rect x={-200} y={DECK} width={1480} height={120} fill="url(#wood)" />
            <line x1={-200} y1={DECK} x2={1280} y2={DECK} stroke={LINE} strokeWidth={8} {...dash(1480, draw)} />
            {Array.from({length: 9}, (_, i) => <line key={i} x1={-150 + i * 180} y1={DECK} x2={-150 + i * 180} y2={DECK + 120} stroke={DIM} strokeWidth={3} />)}
          </g>
          {/* the water film on the deck */}
          <g opacity={draw * (1 - toTire)}>
            <rect x={-200} y={DECK - FILM} width={X0 + ox + 200} height={FILM} fill="rgba(143,225,255,.35)" />
            <rect x={X1 + ox} y={DECK - FILM} width={400} height={FILM} fill="rgba(143,225,255,.35)" />
            <rect x={X0 + ox} y={DECK - filmUnder} width={X1 - X0} height={filmUnder} fill="rgba(143,225,255,.45)" />
            <path d={`M -200 ${DECK - FILM} ${Array.from({length: 60}, (_, i) => `L ${-200 + i * 26} ${DECK - FILM + 2.5 * Math.sin(t * 4 + i)}`).join(' ')}`} fill="none" stroke={WATER} strokeWidth={3} />
          </g>
          {/* the boot: upper (line art) + the gum sole in section with its slits */}
          <g opacity={draw * (1 - toTire)} transform={toTire > 0 ? `translate(${540 * toTire * .0} ${-200 * toTire}) ` : undefined}>
            <path d={upper} fill="rgba(10,25,50,.35)" stroke={DIM} strokeWidth={5} strokeLinejoin="round" {...dash(2400, draw)} />
            <path d={solePath} fill="rgba(255,194,122,.14)" stroke="none" />
            <path d={solePath} fill="url(#hatch)" stroke={GUM} strokeWidth={6} strokeLinejoin="round" />
            {/* water pulled up into the slits */}
            {drain > 0 && Array.from({length: SLITS}, (_, i) => { const x = slitX(i) + ox, wv = wid(open) * slitVis, by = bottomY(slitX(i)), d = depth * slitVis * drain * .8;
              return <path key={i} d={`M ${x - wv / 2 * (1 - .2 * drain)} ${by} L ${x - 1} ${by - d} L ${x + 1} ${by - d} L ${x + wv / 2 * (1 - .2 * drain)} ${by} Z`} fill={WATER} opacity={.85} />; })}
            {/* squeegee: the slit edges light up */}
            {squee > 0 && Array.from({length: SLITS}, (_, i) => { const x = slitX(i) + ox, wv = wid(open), by = bottomY(slitX(i));
              return <g key={i} opacity={squee * (1 - .6 * grip)} filter="url(#glow)"><line x1={x - wv / 2} y1={by} x2={x - wv / 2 - 22} y2={by} stroke="#ffffff" strokeWidth={6} strokeLinecap="round" /><line x1={x + wv / 2} y1={by} x2={x + wv / 2 + 22} y2={by} stroke="#ffffff" strokeWidth={6} strokeLinecap="round" /></g>; })}
            {spurts.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={d.r} fill={WATER} opacity={d.o} />)}
            {/* sliding: speed lines behind the floating sole */}
            {float > .05 && [0, 1, 2].map(i => <line key={i} x1={(slide > 0 ? X0 - 40 : X1 + 40) + ox} y1={sb - 20 - i * 26} x2={(slide > 0 ? X0 - 150 : X1 + 150) + ox} y2={sb - 20 - i * 26} stroke={LINE} strokeWidth={5} strokeLinecap="round" opacity={float * Math.abs(Math.cos((t - T.floats) * 2.2)) * (1 - i * .25)} />)}
            {/* grip: contact ticks under the sole */}
            {grip > 0 && Array.from({length: 16}, (_, i) => { const x = lerp(X0 + 30, X1 - 30, i / 15) + ox; return <path key={i} d={`M ${x - 10} ${DECK - 2} l 10 14 l 10 -14`} fill="none" stroke={GRIP} strokeWidth={5} opacity={grip * (i % 2 ? .7 : 1)} />; })}
          </g>
          {/* L10: the tire with the same slits */}
          {toTire > 0 && <g opacity={toTire}>
            <circle cx={TC[0]} cy={TC[1]} r={TR} fill="rgba(10,25,50,.35)" stroke={LINE} strokeWidth={10} {...dash(2 * Math.PI * TR, toTire)} />
            <circle cx={TC[0]} cy={TC[1]} r={TR - 70} fill="none" stroke={DIM} strokeWidth={5} {...dash(2 * Math.PI * (TR - 70), toTire)} />
            <circle cx={TC[0]} cy={TC[1]} r={150} fill="none" stroke={DIM} strokeWidth={5} opacity={toTire} />
            {Array.from({length: 5}, (_, i) => { const an = i / 5 * 6.283 + .3; return <line key={i} x1={TC[0] + Math.cos(an) * 40} y1={TC[1] + Math.sin(an) * 40} x2={TC[0] + Math.cos(an) * 148} y2={TC[1] + Math.sin(an) * 148} stroke={DIM} strokeWidth={6} />; })}
            <circle cx={TC[0]} cy={TC[1]} r={40} fill="none" stroke={DIM} strokeWidth={5} />
            {/* tread blocks around the rim, each with a slit (sipe) */}
            {Array.from({length: 30}, (_, i) => { const an = i / 30 * 6.283 + t * .15, k = clamp01(toTire * 1.4 - i / 30 * .4), r0 = TR - 2, r1 = TR + 34, da = .085;
              const p = (r: number, d: number) => `${TC[0] + Math.cos(an + d) * r} ${TC[1] + Math.sin(an + d) * r}`;
              const hi = ss(T.slits10 - .2, T.slits10 + .2, t);
              return <g key={i} opacity={k}><path d={`M ${p(r0, -da)} L ${p(r1, -da * .85)} L ${p(r1, da * .85)} L ${p(r0, da)} Z`} fill="url(#hatch)" stroke={GUM} strokeWidth={4} />
                <line x1={TC[0] + Math.cos(an) * (r1 - 2)} y1={TC[1] + Math.sin(an) * (r1 - 2)} x2={TC[0] + Math.cos(an) * (r1 - 26)} y2={TC[1] + Math.sin(an) * (r1 - 26)} stroke={hi > .5 ? '#ffffff' : '#0d2a55'} strokeWidth={hi > .5 ? 6 : 5} filter={hi > .5 ? 'url(#glow)' : undefined} /></g>; })}
          </g>}
        </g>
        {/* labels, screen space */}
        <g fontFamily={MONO} fontWeight={700}>
          {(() => { const [sx, sy] = scr(slitX(3) + ox, bottomY(slitX(3)) - 20), o = ss(T.slits8 - .25, T.slits8 + .1, t) * (1 - ss(T.l9 - .3, T.l9, t));
            return <g opacity={o}><line x1={sx} y1={sy} x2={sx + 80} y2={sy + 230} stroke={LINE} strokeWidth={4} /><circle cx={sx} cy={sy} r={7} fill={LINE} /><text x={sx + 40} y={sy + 290} fontSize={64} fill={GUM}>SLITS</text></g>; })()}
          {(() => { const [sx, sy] = scr(X1 - 60, DECK - FILM / 2), o = ss(T.water9 - .5, T.water9, t) * (1 - ss(T.each - .3, T.each, t));
            return <g opacity={o}><line x1={sx} y1={sy} x2={sx - 60} y2={sy + 220} stroke={LINE} strokeWidth={4} /><circle cx={sx} cy={sy} r={7} fill={LINE} /><text x={sx - 260} y={sy + 280} fontSize={60} fill={WATER}>WATER</text></g>; })()}
          {(() => { const [sx, sy] = scr(slitX(2) + ox + 30, bottomY(slitX(2))), o = ss(T.squeegee - .3, T.squeegee, t) * (1 - ss(T.rubber - .3, T.rubber, t));
            return <g opacity={o}><line x1={sx} y1={sy} x2={sx - 30} y2={sy - 260} stroke={LINE} strokeWidth={4} /><circle cx={sx} cy={sy} r={7} fill={LINE} /><text x={sx - 200} y={sy - 290} fontSize={58} fill="#ffffff">SQUEEGEE</text></g>; })()}
          {(() => { const [, sy] = scr(540, DECK + 60), o = grip * (1 - ss(T.l10 - .2, T.l10 + .1, t));
            return <g opacity={o} filter="url(#glow)"><text x={540} y={sy + 70} fontSize={96} fill={GRIP} textAnchor="middle">GRIP</text></g>; })()}
          {(() => { const o = ss(T.tires10 - .3, T.tires10, t);
            return <g opacity={o}><text x={540} y={1400} fontSize={72} fill={GUM} textAnchor="middle">SAME SLITS</text></g>; })()}
        </g>
        {/* inset: a puck sliding on ice (L09) */}
        {(() => { const o = ss(T.puck - .3, T.puck + .05, t) * (1 - ss(T.each - .3, T.each + .05, t)); if (o <= 0) return null; const px = 790 + 90 * Math.sin((t - T.puck) * 2.4);
          return <g opacity={o}>
            <circle cx={790} cy={560} r={190} fill="rgba(10,30,60,.55)" stroke={LINE} strokeWidth={5} />
            <line x1={620} y1={640} x2={960} y2={640} stroke={WATER} strokeWidth={6} />
            {[0, 1, 2, 3].map(i => <line key={i} x1={640 + i * 85} y1={655} x2={680 + i * 85} y2={690} stroke={DIM} strokeWidth={3} />)}
            <ellipse cx={px} cy={628} rx={58} ry={14} fill="#0d2a55" stroke={LINE} strokeWidth={5} />
            <rect x={px - 58} y={600} width={116} height={28} fill="#0d2a55" stroke="none" />
            <line x1={px - 58} y1={600} x2={px - 58} y2={628} stroke={LINE} strokeWidth={5} /><line x1={px + 58} y1={600} x2={px + 58} y2={628} stroke={LINE} strokeWidth={5} />
            <ellipse cx={px} cy={600} rx={58} ry={14} fill="#1d4f91" stroke={LINE} strokeWidth={5} />
            {[0, 1].map(i => <line key={i} x1={px - 80 * Math.sign(Math.cos((t - T.puck) * 2.4)) - i * 0} y1={600 + i * 22} x2={px - 150 * Math.sign(Math.cos((t - T.puck) * 2.4))} y2={600 + i * 22} stroke={LINE} strokeWidth={4} strokeLinecap="round" opacity={.8} />)}
            <text x={790} y={470} fontFamily={MONO} fontWeight={700} fontSize={40} fill={LINE} textAnchor="middle">PUCK ON ICE</text>
          </g>; })()}
        {/* figure title */}
        <g fontFamily={MONO} fontWeight={700} opacity={draw}>
          <text x={60} y={250} fontSize={36} fill={DIM}>FIG. {t < T.l9 ? 1 : t < T.each - .1 ? 2 : t < T.l10 ? 3 : 4}</text>
          <text x={60} y={300} fontSize={50} fill={LINE}>{t < T.l9 ? 'SLIT SOLE, LANDING' : t < T.each - .1 ? 'SMOOTH SOLE' : t < T.l10 ? 'SLIT SOLE' : 'CAR TIRE'}</text>
          <line x1={60} y1={322} x2={640} y2={322} stroke={DIM} strokeWidth={2} />
        </g>
      </g>
    </svg>
  </AbsoluteFill>;
};
