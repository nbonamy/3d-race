// Native counterparts to the skies in horizon.js. The storm deck also uses
// the shared atmosphere that lights the car and road.
const clouds = /* wgsl */ `
fn cloudBank(uv: vec2f) -> f32 {
  var p = uv;
  var f = 0.0;
  var a = .51;
  for (var i = 0; i < 6; i++) {
    f += a * noise(p);
    p = mat2x2f(1.62, -1.23, 1.23, 1.62) * p + 5.23;
    a *= .52;
  }
  return f;
}
`
const storm = /* wgsl */ `
fn atmosphere(d: vec3f, air: vec3f) -> vec3f {
  let h = max(0.0, d.y);
  let p = d.xz / (.12 + h);
  let drift = u.time * vec2f(.0013, .0005);
  let lower = cloudBank(p * 2.55 + drift + 33.0);
  let upper = cloudBank(p * 5.69 + drift * .7 + lower * .79);
  let bank = lower * .54 + upper * .46;
  let west = pow(max(0.0, dot(d, u.solar)), 12.0);
  let opening = smoothstep(.499, .782, bank + .084 * upper - .05);
  let high = smoothstep(.081, .223, h);
  let storm = vec3f(.009, .016, .034) + vec3f(.053, .081, .139) * lower * upper * 2.25;
  let blue = vec3f(.194, .391, .77) * (.52 + upper * upper * 3.2);
  let tear = cloudBank(p * 7.2 + .49 * lower + drift);
  let veil = .66 + .78 * tear;
  var c = mix(storm * veil, blue * veil, opening * (.19 + .81 * high));
  c += min(air, vec3f(2.0)) * (.048 + .34 * opening);
  let shelf = cloudBank(d.xz * 4.3 + vec2f(h * 3.0, 1.0) + drift + tear * .18);
  let overcast = smoothstep(.15, .295, h + .15 * (shelf - .48) + .09 * (lower - .53));
  c = mix(c, storm * vec3f(.66, .83, 1.08) * (.82 + .61 * tear), overcast * (.96 - .3 * upper));
  c += vec3f(.045, .085, .145) * exp(-abs(h - .163 + .052 * (shelf - .48)) * 32.0) * upper;
  let gap = exp(-abs(h - .089 + .042 * (bank - .5)) * 47.0);
  c += mix(vec3f(.134,.048,.062), vec3f(1.46,.337,.109), west) * gap * (.22 + .78 * smoothstep(.29,.64,upper));
  c += vec3f(.56,.17,.082) * west * opening * exp(-h * 9.0);
  let scatter = cloudBank(p * vec2f(12, 7) + tear * 1.72 + drift);
  let veilLight = clamp(.24 + 1.6 * scatter, .65, 1.3);
  c *= mix(1.0, veilLight, .68 * opening + .18);
  let flare = length(d - u.solar);
  c += vec3f(1, .476, .198) * (.052 / (.033 + flare)) * exp(-flare * 4.0);
  c += vec3f(1, .694, .395) * 3.8 * veilLight * (1.0 - smoothstep(.006, .0085, flare));
  c += vec3f(.18, .22, .295) * smoothstep(.38, .93, h);
`

// Each cloudBank call lies in [0, .51 * (1 - .52**6) / .48]  ⊂ [0, 1.043].
// With rock <= 1, ridge + .001 <= .158 - .032*j + .103*exp(-.67*j) - .088*west.
// Once the conservative bound falls below the ray it stays below for all
// subsequent ridges, and smoothstep gives the detailed rock exactly zero weight.
const mountains = (sunny, id) => /* wgsl */ `
  if (h > .261 - .088 * west) { return c; }
  let bearing = normalize(d.xz);
  for (var i = 0; i < 4; i++) {
    let j = f32(i);
    if (d.y >= .159 - j * .032 + .103 * exp(-j * .67) - .088 * west) { break; }
    let a = bearing * (2.3 + j * 1.1) + 33.0 * j;
    let crest = cloudBank(a);
    let rock = 1.0 - abs(cloudBank(a * 3.2) - .48) * 2.0;
    let peaks = cloudBank(a * 2.35 + rock * .104);
    var ridge = -.032 + .144 * crest + .03 * rock - j * .032 - .088 * west;
    ridge += .098 * peaks * exp(-j * .67) + .006 * noise(a * 25.0) + .002 * noise(a * 121.0);
    ${id === 'monaco' ? 'ridge *= smoothstep(-.25, .25, -bearing.y - .58 * bearing.x);' : ''}
    if (d.y >= ridge + .001) { continue; }
    let rockUV = bearing * (42.0 + h * 23.0) + j * 19.0;
    let face = cloudBank(rockUV + crest * .60);
    let crag = cloudBank(rockUV * 2.12 + face * .5);
    let wash = exp(-abs(h - .052 + j * .013 + .039 * (face - .5)) * 38.0);
    var hill = mix(vec3f(.04, .067, .111), vec3f(.015, .023, .039), j * .31);
    hill *= .74 + .39 * face + .14 * crag;
    let ledge = smoothstep(.45, .65, crag - .21 * face) * smoothstep(.085, .171, h);
    hill += vec3f(.013, .023, .037) * ledge;
    hill += vec3f(.026, .04, .063) * wash * (.54 + .7 * crag) + vec3f(.132, .043, .028) * west * exp(-j);
    let lowCloud = cloudBank(bearing * (12.0 + h * 61.0) + drift + 33.0);
    hill = mix(hill, vec3f(.135, .199, .292), smoothstep(.44, .67, lowCloud) * .145 * exp(-abs(h - .105 + j * .024) * 42.0));
    let fogline = .024 + .046 * cloudBank(bearing * 4.0 + drift);
    hill = mix(hill, vec3f(.046, .070, .116), .4 * (1.0 - smoothstep(.0, fogline, h)));
    ${sunny ? 'hill = hill * 3.1 + vec3f(.048, .116, .135) + vec3f(.12, .17, .19) * (3.0 - j);' : ''}
    c = mix(c, hill, 1.0 - smoothstep(ridge - .0016, ridge + .001, d.y));
  }
`

const day = /* wgsl */ `
fn atmosphere(d: vec3f, air: vec3f) -> vec3f {
  let h = max(0.0, d.y);
  let p = d.xz / (.12 + h);
  let drift = u.time * vec2f(.0013, .0005);
  let west = pow(max(0.0, dot(d, u.solar)), 12.0);
  let sunDist = length(d - u.solar);
  let cloud = cloudBank(p * 1.72 + drift + 33.0);
  let swell = cloudBank(p * 4.9 + drift + cloud * .67);
  let edge = smoothstep(.57, .696, cloud * .75 + swell * .25);
  var c = mix(vec3f(.91, 1.31, 1.84), vec3f(.055, .292, .78), smoothstep(.0, .52, h));
  c = mix(c, vec3f(1.98, 2.14, 2.25) * (.55 + .84 * swell), edge);
  c += vec3f(1, .865, .57) * (.28 * west + .056 / (.013 + sunDist) + 8.0 * (1.0 - smoothstep(.008, .015, sunDist)));
`

const dusk = /* wgsl */ `
fn atmosphere(d: vec3f, air: vec3f) -> vec3f {
  let h = max(0.0, d.y);
  let west = pow(max(0.0, dot(d, u.solar)), 6.0);
  let flare = length(d - u.solar);
  let p = d.xz / (.12 + h) + u.time * vec2f(.0006, .0002);
  let high = cloudBank(p * vec2f(.91, 2.4));
  let wisp = cloudBank(p * vec2f(2.4, 8.5) + high * .59);
  let veil = smoothstep(.48, .69, .66 * high + .34 * wisp);
  let horizon = mix(vec3f(.32, .134, .18), vec3f(1.72, .41, .094), west);
  let sky = mix(vec3f(.08, .091, .212), vec3f(.009, .028, .105), smoothstep(.07, .53, h));
  var c = mix(sky, horizon, exp(-h * 12.0));
  c += vec3f(.17, .042, .034) * exp(-abs(h - .087) * 21.0);
  c = mix(c, vec3f(.057, .043, .105) + vec3f(.476, .134, .087) * (.45 + west) * exp(-h * 4.0), veil * .71);
  c += vec3f(1, .51, .196) * (.049 / (.019 + flare)) * exp(-flare * 4.0);
  c += vec3f(4, 2.8, 1.56) * (1.0 - smoothstep(.007, .009, flare)) * (1.0 - veil * .5);
  return c;
}
`

const night = sunny => /* wgsl */ `
fn atmosphere(d: vec3f, air: vec3f) -> vec3f {
  let h = max(0.0, d.y);
  let bank = cloudBank(d.xz * 4.4 / (.42 + h) + u.time * vec2f(.002, .0008));
  let glow = vec3f(.036, .024, .044) * exp(-h * 6.4);
  return vec3f(.0017, .0039, .012) + glow + vec3f(.022, .025, .038) * bank * bank * ${sunny ? '.46' : '2.05'};
}
`

const alps = sunny => /* wgsl */ `
  let az = atan2(d.x, -d.z);
  let el = asin(clamp(d.y, -1.0, 1.0));
  let x = .5 + asin(sin(az + .32)) / 3.14159265;
  let y = .465 + el * 1.84;
  let uv = clamp(vec2f(x, y), vec2f(.002), vec2f(.998));
  let texel = textureSample(panorama, panoramaSampler, uv).rgb;
  let ridge = mix(vec3f(.14, .213, .27), texel, smoothstep(.32, .815, y) * .92);
  c = mix(ridge, c, smoothstep(.86, 1.08, y));
  c = mix(c, vec3f(dot(c, vec3f(.25, .65, .10))), ${sunny ? '.14' : '.45'});
  return c * ${sunny ? '1.14' : '.54'} + west * vec3f(.28, .18, .08);
}
`

export function skyWGSL(sunny, id) {
  if (id === 'night') return clouds + night(sunny)
  if (id === 'alpine') return clouds + day + alps(sunny)
  if (id === 'twilight' && sunny) return clouds + dusk
  const sky = clouds + (sunny ? day : storm)
  if (id === 'argentiera') return sky + (sunny
    ? 'return mix(vec3f(.71, 1, 1.38), c * vec3f(.66, .803, .935), smoothstep(.0, .163, h)); }'
    : 'return mix(vec3f(.14, .211, .342), c, smoothstep(.0, .076, h)); }')
  const hills = id === 'twilight' || id === 'monza' ? '' : mountains(sunny, id)
  return sky + hills + '  return c;\n}\n'
}
