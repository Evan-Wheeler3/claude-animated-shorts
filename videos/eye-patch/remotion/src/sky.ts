// daylight sky with cumulus (from volcano-bomb)
export const SKY_VS = 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
export const SKY_FS = `uniform float night, rot; uniform vec3 zen, hor, nH, nZ, cW, cB, sunDir; varying vec3 vP;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 6; i++){ s += a * n(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.1; a *= .5; } return s; }
  void main(){ vec3 d = normalize(vP); float c = cos(rot), s = sin(rot); vec3 r = vec3(c * d.x - s * d.z, d.y, s * d.x + c * d.z);
    float el = max(d.y, 0.);
    // daylight: deep blue zenith to a pale hazy horizon; sun glow (Mie) + disc
    vec3 day = mix(hor, zen, pow(smoothstep(0., 1., el), .4));
    float sd = max(dot(d, normalize(sunDir)), 0.);
    day += vec3(1., .93, .8) * (.18 * pow(sd, 6.) + .5 * pow(sd, 64.) + 6. * smoothstep(.9994, .9997, sd));
    // cumulus: soft, lumpy, lit on the sun side with blue-grey bases, thinning into the haze at the horizon
    vec2 uv = r.xz / (r.y + .1) * .55;
    float base = fbm(uv), det = fbm(uv * 3.3 + 2.);
    float den = smoothstep(.56, .76, base + .22 * det - .1);
    float lit = clamp(.55 + 3.2 * (base - fbm(uv + normalize(sunDir.xz) * .06)), 0., 1.);
    vec3 cc = mix(cB, cW, lit) + vec3(1., .95, .85) * .25 * pow(sd, 4.) * (1. - den);
    den *= smoothstep(.0, .22, d.y) * (1. - .5 * smoothstep(.0, .08, -d.y));
    // high cirrus streaks
    float ci = smoothstep(.56, .9, fbm(vec2(uv.x * .35, uv.y * 2.2) + 9.)) * smoothstep(.05, .35, d.y) * .35;
    day = mix(day, cW, ci);
    day = mix(day, cc, den * .96);
    day = mix(day, hor, smoothstep(.06, -.02, d.y));
    vec3 nite = mix(nH, nZ, smoothstep(0., .5, el));
    nite = mix(nite, vec3(.05, .055, .08), den * .8);
    float st = step(.9965, h(floor(r.xz / (r.y + .3) * 220.))) * smoothstep(.05, .3, d.y) * (1. - den);
    vec3 col = mix(day, nite + st, night);
    gl_FragColor = vec4(col, 1.); }`;

