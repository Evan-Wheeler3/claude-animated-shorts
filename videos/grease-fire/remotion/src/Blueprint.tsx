// The blueprint breakdown (owner 2026-12-07: "good zoom in blueprint breakdown explanations for the science"). An SVG over
// the 3D frame (the 3D camera holds a side view of the pan underneath). Design space 1080 x 1920. Pure function of t.
// L03: a cut-away of the pan; the water drops in and sinks under the oil (1.00 vs 0.92 g/mL).
// L04: a thermometer climbs to 600 F; zoom into the water: it boils; the steam bubble swells x1,700 (counter).
// L05: the steam blasts up, the oil is torn into a mist of droplets, and they all light at once.
import React from 'react';
import {AbsoluteFill} from 'remotion';

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => { const t = clamp01(x); return t * t * t * (t * (t * 6 - 15) + 10); };
const ss = (a: number, b: number, t: number) => smooth((t - a) / (b - a));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const rnd = (i: number, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

type Times = Record<string, number>;
const LINE = '#eaf3ff', DIM = 'rgba(234,243,255,.55)', WATER = '#8fe1ff', HOT = '#ffb347', MONO = '"DejaVu Sans Mono", "Liberation Mono", monospace';
// pan cut-away (design units)
const PX0 = 228, PX1 = 852, BX0 = 268, BX1 = 812, TOPY = 858, BOTY = 1060, OILY = 965;
const wallX = (y: number, left: boolean) => { const k = (y - TOPY) / (BOTY - TOPY); return left ? lerp(PX0, BX0, k) : lerp(PX1, BX1, k); };
const PAN_IN = `M ${PX0} ${TOPY} L ${BX0} ${BOTY} L ${BX1} ${BOTY} L ${PX1} ${TOPY}`;
const OIL_POLY = `M ${wallX(OILY, true)} ${OILY} L ${BX0} ${BOTY} L ${BX1} ${BOTY} L ${wallX(OILY, false)} ${OILY} Z`;

/** a little flame outline (teardrop with a flicker), base at (x, y), height h */
const flamePath = (x: number, y: number, h: number, t: number, i: number) => { const w = h * .32, sw = 10 * Math.sin(t * 9 + i * 2.1), tip = y - h;
  return `M ${x - w} ${y} C ${x - w * 1.1} ${y - h * .45}, ${x - w * .3 + sw * .4} ${y - h * .6}, ${x + sw} ${tip} C ${x + w * .4 + sw * .4} ${y - h * .6}, ${x + w * 1.1} ${y - h * .45}, ${x + w} ${y} Z`; };
/** zoom keys: [t, scale, focus x, focus y] */
const zoomAt = (t: number, T: Times) => {
  const K: [number, number, number, number][] = [
    [T.bpIn, .82, 540, 980], [T.heavier, 1.12, 540, 985], [T.bottom + .2, 1.18, 540, 1000],
    [T.l4 + .1, 1.0, 520, 960], [T.boils - .25, 1.0, 520, 960], [T.boils + .35, 2.7, 540, 1024], [T.seventeen - .05, 2.7, 540, 1024],
    [T.bigger + .35, .66, 540, 820], [T.blasts, .66, 540, 820], [T.rips + .2, .62, 540, 760], [T.ctch, .58, 540, 740]];
  let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++;
  const [ta, za, xa, ya] = K[i], [tb, zb, xb, yb] = K[i + 1], k = smooth((t - ta) / Math.max(.01, tb - ta));
  return {z: lerp(za, zb, k), fx: lerp(xa, xb, k), fy: lerp(ya, yb, k)};
};

export const Blueprint: React.FC<{t: number; a: number; T: Times; w: number; h: number}> = ({t, a, T, w, h}) => {
  const {z, fx, fy} = zoomAt(t, T);
  const wipe = ss(T.bpIn, T.bpIn + .5, t);                         // circular reveal from the pan
  const draw = ss(T.bpIn + .1, T.bpIn + .7, t);                    // line drawing of the pan
  // ---- water blob: falls in, sinks to the bottom ----
  const wr0 = 34, fall = ss(T.bpIn + .25, T.heavier - .05, t), sink = ss(T.heavier - .05, T.bottom, t);
  const wy = lerp(lerp(640, OILY - wr0 * .2, fall), BOTY - wr0 - 6, sink);
  // ---- L04: thermometer, boiling, the swelling steam bubble ----
  const therm = ss(T.l4, T.degrees, t), boil = ss(T.boils - .1, T.boils + .3, t), grow = ss(T.seventeen - .1, T.bigger + .3, t);
  const steamR = lerp(wr0, wr0 * 11.93, grow);                      // 1,700x the volume = 11.93x the radius
  const count = Math.round(Math.exp(lerp(0, Math.log(1700), grow)));
  // ---- L05: blast up, the oil torn into droplets, ignition ----
  const blast = ss(T.blasts - .15, T.rips + .25, t), rip = ss(T.blasts, T.droplets, t), ign = ss(T.all - .05, T.ctch + .05, t);
  const steamShow = grow > 0 && blast < 1;
  const oilLeft = 1 - rip;
  const flameH = (h0: number) => h0 * (1 - .7 * ss(T.blasts - .2, T.blasts + .2, t));
  const cx = 540, cy = BOTY - wr0 - 6;                              // where the water sits at the bottom
  const S = w / 1080;
  const dash = (len: number, k: number) => ({strokeDasharray: len, strokeDashoffset: len * (1 - k)});
  // droplets of oil flung up into a mist
  const drops = Array.from({length: 150}, (_, i) => { const x0 = lerp(BX0 + 20, BX1 - 20, rnd(i, 1)), y0 = lerp(OILY + 8, BOTY - 8, rnd(i, 2));
    const ang = -Math.PI / 2 + (rnd(i, 3) - .5) * 1.9, dist = 250 + 620 * rnd(i, 4), k = smooth(clamp01((rip - .15 * rnd(i, 5)) / .85));
    const x = x0 + Math.cos(ang) * dist * k + 30 * Math.sin(t * 2 + i) * k, y = y0 + Math.sin(ang) * dist * k;
    const on = clamp01((ign - .55 * (Math.hypot(x - 540, y - 640) / 650)) / .3);
    return {x, y, r: 9 + 12 * rnd(i, 6), on, show: rip > .02}; });
  const scr = (x: number, y: number) => [540 + (x - fx) * z, 1000 + (y - fy) * z];
  return <AbsoluteFill style={{opacity: a}}>
    <svg width={w} height={h} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>
      <defs>
        <radialGradient id="bpbg" cx="50%" cy="50%" r="70%"><stop offset="0" stopColor="#2c69b6" /><stop offset=".7" stopColor="#1d4f91" /><stop offset="1" stopColor="#123667" /></radialGradient>
        <pattern id="g1" width="27" height="27" patternUnits="userSpaceOnUse"><path d="M 27 0 L 0 0 0 27" fill="none" stroke="rgba(255,255,255,.07)" strokeWidth="1.2" /></pattern>
        <pattern id="g2" width="135" height="135" patternUnits="userSpaceOnUse"><path d="M 135 0 L 0 0 0 135" fill="none" stroke="rgba(255,255,255,.17)" strokeWidth="2" /></pattern>
        <pattern id="hatch" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><line x1="0" y1="0" x2="0" y2="16" stroke="rgba(255,196,110,.55)" strokeWidth="3" /></pattern>
        <clipPath id="wipe"><circle cx="540" cy="1000" r={1500 * wipe} /></clipPath>
        <clipPath id="panIn"><path d={`${PAN_IN} Z`} /></clipPath>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        <radialGradient id="fireDot"><stop offset="0" stopColor="#fff6c8" /><stop offset=".45" stopColor="#ffb347" /><stop offset="1" stopColor="rgba(255,90,20,0)" /></radialGradient>
      </defs>
      <g clipPath="url(#wipe)">
        <rect width="1080" height="1920" fill="url(#bpbg)" /><rect width="1080" height="1920" fill="url(#g1)" /><rect width="1080" height="1920" fill="url(#g2)" />
        <g transform={`translate(540 1000) scale(${z}) translate(${-fx} ${-fy})`}>
          {/* burner + gas flames */}
          <line x1={BX0 + 40} y1={BOTY + 30} x2={BX1 - 40} y2={BOTY + 30} stroke={DIM} strokeWidth={4} {...dash(500, draw)} />
          {Array.from({length: 13}, (_, i) => { const x = BX0 + 70 + i * 34; return <path key={i} d={flamePath(x, BOTY + 26, 14 + 3 * Math.sin(t * 20 + i), t, i)} fill="none" stroke={WATER} strokeWidth={2.5} opacity={draw} />; })}
          {/* oil: hatched body (torn away as it rips) */}
          <g clipPath="url(#panIn)" opacity={draw * (.25 + .75 * oilLeft)}>
            <path d={OIL_POLY} fill="rgba(255,180,80,.16)" /><path d={OIL_POLY} fill="url(#hatch)" />
            <path d={`M ${wallX(OILY, true)} ${OILY + 4 * Math.sin(t * 3)} Q 540 ${OILY - 8 * Math.sin(t * 2.3)} ${wallX(OILY, false)} ${OILY + 4 * Math.sin(t * 3 + 1)}`} fill="none" stroke={HOT} strokeWidth={4} />
          </g>
          {/* the pan wall, drawn on */}
          <path d={PAN_IN} fill="none" stroke={LINE} strokeWidth={10} strokeLinejoin="round" {...dash(1400, draw)} />
          <path d={`M ${PX0 - 16} ${TOPY - 4} L ${BX0 - 14} ${BOTY + 12} L ${BX1 + 14} ${BOTY + 12} L ${PX1 + 16} ${TOPY - 4}`} fill="none" stroke={DIM} strokeWidth={3} {...dash(1440, draw)} />
          <path d={`M ${PX1 + 10} ${TOPY + 26} L 1070 ${TOPY - 30} L 1076 ${TOPY - 6} L ${PX1 + 4} ${TOPY + 50}`} fill="none" stroke={LINE} strokeWidth={5} {...dash(520, draw)} />
          {/* dimension: pan width */}
          <g opacity={draw * (1 - ss(T.l4, T.l4 + .3, t))} fontFamily={MONO} fontSize={26} fill={DIM}>
            <line x1={PX0} y1={TOPY - 60} x2={PX1} y2={TOPY - 60} stroke={DIM} strokeWidth={2} /><line x1={PX0} y1={TOPY - 74} x2={PX0} y2={TOPY - 20} stroke={DIM} strokeWidth={2} /><line x1={PX1} y1={TOPY - 74} x2={PX1} y2={TOPY - 20} stroke={DIM} strokeWidth={2} />
          </g>
          {/* flames over the oil (blueprint style, flickering) */}
          <g opacity={draw * (1 - blast) * (1 - ss(T.boils - .45, T.boils - .1, t))}>
            {Array.from({length: 9}, (_, i) => { const x = lerp(PX0 + 70, PX1 - 70, i / 8), hh = flameH(95 + 60 * Math.sin(i * 1.7) ** 2) * (.85 + .15 * Math.sin(t * 7 + i));
              return <path key={i} d={flamePath(x, OILY - 6, hh, t, i)} fill="rgba(255,150,60,.12)" stroke={HOT} strokeWidth={4} />; })}
          </g>
          {/* thermometer in the oil */}
          <g opacity={ss(T.l4 - .1, T.l4 + .2, t) * (1 - blast)}>
            <rect x={322} y={770} width={26} height={270} rx={13} fill="rgba(10,30,60,.5)" stroke={LINE} strokeWidth={4} />
            <circle cx={335} cy={1046} r={24} fill="#ff6a3a" stroke={LINE} strokeWidth={4} />
            <rect x={330} y={lerp(1030, 790, therm)} width={10} height={lerp(10, 250, therm)} fill="#ff6a3a" />
            {[0, 1, 2, 3, 4].map(i => <line key={i} x1={352} x2={366} y1={800 + i * 55} y2={800 + i * 55} stroke={LINE} strokeWidth={3} />)}
            <text x={300} y={760} fontFamily={MONO} fontWeight={700} fontSize={44} fill="#ffd27a" textAnchor="end" opacity={ss(T.six - .1, T.degrees, t)}>{`${Math.round(lerp(70, 600, therm))}°F`}</text>
          </g>
          {/* the water: a blob that sinks; boils; becomes the steam bubble */}
          {!steamShow && blast < .01 && <g>
            <circle cx={cx} cy={wy} r={wr0 * (1 + .08 * boil * Math.sin(t * 40))} fill="rgba(143,225,255,.28)" stroke={WATER} strokeWidth={4} />
            {Array.from({length: 7}, (_, i) => <circle key={i} cx={cx + 16 * Math.cos(i * 2.4)} cy={wy + 14 * Math.sin(i * 2.4)} r={3} fill={WATER} />)}
            {/* boiling: little bubbles leaving the blob */}
            {boil > 0 && Array.from({length: 10}, (_, i) => { const u = ((t * 1.6 + i / 10) % 1); return <circle key={i} cx={cx + (rnd(i, 1) - .5) * 50 + 6 * Math.sin(t * 9 + i)} cy={wy - wr0 - u * 70} r={3 + 6 * u} fill="none" stroke={WATER} strokeWidth={2} opacity={boil * (1 - u)} />; })}
          </g>}
          {steamShow && <g opacity={1 - blast}>
            <circle cx={cx} cy={cy - (steamR - wr0)} r={steamR} fill="rgba(235,245,255,.16)" stroke="#ffffff" strokeWidth={5} strokeDasharray="22 12" />
            {Array.from({length: 24}, (_, i) => { const a = i / 24 * 6.283 + t * .5, rr = steamR * (.25 + .6 * rnd(i, 3)); return <circle key={i} cx={cx + Math.cos(a) * rr} cy={cy - (steamR - wr0) + Math.sin(a) * rr} r={4 + 3 * rnd(i, 4)} fill="#fff" opacity={.7} />; })}
          </g>}
          {/* L05: the blast and the mist of oil droplets */}
          {blast > 0 && blast < 1 && [0, 1, 2].map(i => { const y = lerp(cy, 260, clamp01(blast * 1.3 - i * .15)); return <path key={i} d={`M ${cx - 140} ${y + 90} L ${cx} ${y} L ${cx + 140} ${y + 90}`} fill="none" stroke="#fff" strokeWidth={14} strokeLinecap="round" opacity={(1 - blast) * (1 - i * .25)} />; })}
          {drops.map((d, i) => d.show && <g key={i}>
            {d.on > 0 && <circle cx={d.x} cy={d.y} r={d.r * (2.4 + 1.2 * d.on)} fill="url(#fireDot)" opacity={d.on} />}
            <circle cx={d.x} cy={d.y} r={d.r} fill={d.on > .5 ? '#ffe9a8' : 'rgba(255,196,110,.25)'} stroke={d.on > .5 ? 'none' : HOT} strokeWidth={2.5} />
          </g>)}
        </g>
        {/* labels, screen space (anchored to points in the drawing) */}
        <g fontFamily={MONO} fontWeight={700}>
          {(() => { const [ox, oy] = scr(700, 1015), o = ss(T.oil3 - .3, T.oil3 + .1, t) * (1 - ss(T.l4 - .2, T.l4, t));
            return <g opacity={o}><line x1={ox} y1={oy} x2={ox + 120} y2={oy + 150} stroke={LINE} strokeWidth={4} /><circle cx={ox} cy={oy} r={7} fill={LINE} />
              <text x={ox + 40} y={oy + 205} fontSize={60} fill="#ffd27a">OIL</text><text x={ox + 40} y={oy + 255} fontSize={40} fill={LINE}>0.92 g/mL</text></g>; })()}
          {(() => { const [bx, by] = scr(cx - wr0, wy), o = ss(T.heavier - .25, T.heavier + .1, t) * (1 - ss(T.l4 - .2, T.l4, t));
            return <g opacity={o}><line x1={bx} y1={by} x2={150} y2={by - 190} stroke={LINE} strokeWidth={4} /><circle cx={bx} cy={by} r={7} fill={LINE} />
              <text x={70} y={by - 250} fontSize={60} fill={WATER}>WATER</text><text x={70} y={by - 202} fontSize={40} fill={LINE}>1.00 g/mL</text></g>; })()}
          {(() => { const [bx, by] = scr(cx + wr0, wy), o = ss(T.sinks - .2, T.sinks + .1, t) * (1 - ss(T.l4 - .2, T.l4, t));
            return <g opacity={o}>{[0, 1, 2].map(i => <path key={i} d={`M ${bx + 40} ${by - 70 + i * 34 + 14 * ((t * 2) % 1)} l 22 22 l 22 -22`} fill="none" stroke={WATER} strokeWidth={6} opacity={1 - i * .25} />)}
              <text x={bx + 110} y={by - 10} fontSize={52} fill={WATER}>SINKS</text></g>; })()}
          {(() => { const [bx, by] = scr(cx, wy + wr0), o = ss(T.boils - .5, T.boils - .2, t) * (1 - ss(T.seventeen - .25, T.seventeen, t));
            return <g opacity={o}><text x={540} y={560} fontSize={50} fill={WATER} textAnchor="middle">WATER BOILS AT 212°F</text></g>; })()}
        </g>
        {/* screen-fixed: figure title, the x1,700 counter, the mist label */}
        <g fontFamily={MONO} fontWeight={700}>
          <text x={60} y={250} fontSize={36} fill={DIM} opacity={draw}>FIG. {t < T.l4 ? 1 : t < T.l5 ? 2 : 3}</text>
          <text x={60} y={300} fontSize={50} fill={LINE} opacity={draw}>{t < T.l4 ? 'WATER vs. OIL' : t < T.l5 ? 'WATER → STEAM' : 'STEAM BLAST'}</text>
          <line x1={60} y1={322} x2={640} y2={322} stroke={DIM} strokeWidth={2} opacity={draw} />
        </g>
        <g opacity={ss(T.seventeen - .2, T.seventeen + .1, t) * (1 - ss(T.blasts - .2, T.blasts + .1, t))} filter="url(#glow)">
          <text x={540} y={480} textAnchor="middle" fontFamily="LilitaOneLocal, Arial Black, sans-serif" fontSize={150} fill="#ffffff" stroke="#0d2a55" strokeWidth={10} paintOrder="stroke fill">{`×${count.toLocaleString('en-US')}`}</text>
          <text x={540} y={545} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={36} fill={DIM}>STEAM VOLUME</text>
        </g>
        <g opacity={ss(T.mist - .2, T.mist + .1, t) * (1 - ss(T.all - .1, T.all + .2, t))} fontFamily={MONO} fontWeight={700}>
          <text x={540} y={430} textAnchor="middle" fontSize={60} fill="#ffd27a">BURNING OIL MIST</text>
        </g>
      </g>
    </svg>
  </AbsoluteFill>;
};
