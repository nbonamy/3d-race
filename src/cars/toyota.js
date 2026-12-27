import { CircleGeometry } from 'three'
import { feedSettings, mirrorUV } from './onboard.js'
import { section, mix, clamp01, bell } from '../bodywork.js'
import { decal, white, yellow } from '../livery.js'

// TR010 HYBRID, 2026. Dimensions from page 11 of the Toyota Racing WEC press kit.
// https://toyota-racing-newsroom.com/verwaltung/fafcms-filemanager/filemanager/get-file?id=173426
// The Imola spotter guide supplies the side proportions and axle stations.
// https://www.fiawec.com/en/race/document/download/2328
const sides = [-1, 1]
const red = [.494, .003, .009, 19], ink = [.70, .004, .013, 8]
const pearl = [.829, .853, .902, 27], silver = [.324, .372, .441, 19]
const carbon = [1, 1, 1, 16], mesh = [1, 1, 1, 17]
const black = [.003, .004, .006, 8], rubber = [.011, .013, .018, 8]
const glass = [.002, .004, .009, 30], smoke = [.007, .012, .019, 27]
const alloy = [.49, .54, .62, 24], gunmetal = [.087, .105, .13, 24]
const drl = [1.01, 1.18, 1.38, 5]
const pi = Math.PI
const rise = (x, a, b) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const lerp = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
const path = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n))
const pow = (x, n) => Math.sign(x) * Math.abs(x) ** n

// A narrow section between two curves, useful for the cut edges of panels.
function bridge(b, n, a, c, material) {
  b.patch(n, 1, (u, v) => v ? c(u) : a(u), material)
}

function oval(b, n, surface, material, power = 1, inner = 0) {
  b.patch(n, 1, (u, v) => {
    const t = u * pi * 2, r = inner + v * (1 - inner)
    return surface(r * pow(Math.cos(t), power), r * pow(Math.sin(t), power))
  }, material)
}

function lettering(b, name, surface, z, y, w, h, material = white, lift = .003) {
  decal(b, name, (u, v) => surface(z + (u - .5) * w, y + (v - .5) * h, lift), material)
}

// Set positive screen-right in the viewer's frame. On the right flank it
// points towards the front, on the left it points towards the rear.
function flank(s, surface) {
  return (z, y, lift) => surface(-s * z, y, lift)
}

// The white brushwork breaks into tapered strokes over the shoulder and
// undercuts. Each strip lies on the same curved surface as the paint.
function brush(b, surface, start, end, centre, width, material = pearl) {
  for (const [a, c, offset, scale] of [[.041, .944, 0, 1], [.14, 1, .344, .24], [0, .55, -.322, .278], [.37, .921, -.426, .194]]) {
    b.patch(Math.max(8, Math.ceil(16 * (c - a))), scale === 1 && width > .073 ? 2 : 1, (u, v) => {
      const t = mix(a, c, u), fade = Math.min(1, u * 5, (1 - u) * 2.4)
      const wave = .055 * Math.sin(t * 11) + .038 * Math.sin(t * 31)
      return surface(mix(start, end, t), centre(t) + width * (wave + offset + scale * fade * (v - .5)), .0032 + .001 * offset)
    }, material)
  }
}

// The windscreen and the curved door windows meet along a common tangent.
// Height stations describe width, sill-to-roof height, pillar setback and
// the centre of the screen. The nose meets its lower perimeter exactly.
const canopy = [
  [0, .427, .627, -.456, -1.183, .687],
  [.08, .428, .655, -.457, -1.145, .712],
  [.32, .424, .76, -.454, -.993, .804],
  [.56, .411, .862, -.433, -.816, .897],
  [.72, .391, .932, -.403, -.684, .955],
  [.84, .361, .974, -.372, -.566, .992],
  [.94, .327, .998, -.352, -.491, 1.008],
  [1, .282, 1.007, -.341, -.469, 1.014],
]
const screen = (u, v, lift = 0) => {
  const [, w, y, z, front, h] = section(canopy, v)
  const a = u * pi / 2, f = Math.cos(a), slope = rise(v, .48, .98)
  return [Math.sin(a) * (w + lift), mix(y, h, f * f) + lift * slope, mix(z, front, f) - lift * f * (1 - slope * .8)]
}
const roof = (u, v, lift = 0) => {
  const [x, y, z] = screen(u, 1)
  return [x, y + .009 * Math.sin(v * pi) + lift, mix(z, .20, v)]
}
const windowPoint = (s, u, v, lift = 0) => {
  const [, x, y, z] = section(canopy, v)
  return [s * (x + .006 * Math.sin(pi * u) + lift), y, mix(z, .20, u)]
}

// Rear bulkhead to engine cover. The shoulders roll down into the sidepod
// deck, tapering to a low bridge between the two rear light housings.
const cowl = [
  [.20, .427, .627, 1.014], [.35, .423, .621, 1.003], [.55, .407, .61, .961],
  [.83, .379, .587, .892], [1.21, .347, .552, .787], [1.60, .307, .516, .676],
  [1.97, .264, .49, .58], [2.19, .23, .476, .52], [2.336, .218, .465, .477],
]
function engineCover(s, z, v, lift = 0) {
  const [, w, base, top] = section(cowl, z)
  // Carry the door profile through the roll hoop, round it off as it falls.
  const [, wx, wy] = section(canopy, v)
  const t = rise(z, .20, 1.68), angle = v * pi / 2
  const shoulder = mix(.66, .05, t)
  const x = mix(wx / .427, shoulder + (1 - shoulder) * Math.cos(angle), t)
  const y = mix((wy - .627) / .387, Math.sin(angle), t)
  return [s * (w * x + lift * Math.cos(angle)), mix(base, top, y) + lift * Math.sin(angle), z]
}
function spine(s, z, u) {
  const [x, y] = engineCover(s, z, 1)
  return [x * u, mix(section(cowl, z)[3], y, u * u), z]
}

function bodyCore(b) {
  for (const s of sides) {
    b.patch(34, 13, (u, v) => engineCover(s, mix(.20, 2.336, u), v), red)
    b.patch(34, 4, (u, v) => spine(s, mix(.20, 2.336, u), v), red)
    b.patch(19, 5, (u, v) => engineCover(s, .20 + (.63 - .41 * (1 - v)) * u, .798 + .202 * v, .002), silver)
    b.patch(15, 4, (u, v) => {
      const [x, y, z] = spine(s, .20 + (.89 - .26 * v) * u, v)
      return [x, y + .002, z]
    }, silver)
    brush(b, (z, v, l) => engineCover(s, z, v, l), .209, 1.45, t => .776 + .125 * t, .113)

    // Sill and the curved haunch supporting the glasshouse.
    const tub = (z, y, lift = 0) => {
      const [, w, base] = section(cowl, z)
      return [s * (w + .016 * Math.sin(pi * clamp01((base - y) / .26)) + lift), y, z]
    }
    b.patch(34, 4, (u, v) => {
      const z = mix(-.456, 2.336, u), [, , base] = section(cowl, z)
      return tub(z, mix(z < 1 ? .088 : .403, base, v))
    }, red)
    brush(b, tub, -.364, .845, t => .612 - .026 * t, .034)
    b.patch(12, 4, (u, v) => windowPoint(s, u, .846 + v * .154), silver)
    b.patch(14, 11, (u, v) => windowPoint(s, u, .846 * v), glass)
    // Rounded ceramic mask on the doors and a recessed black roll hoop.
    for (const j of [0, 1]) b.patch(20, 2, (u, v) => {
      const corners = .174 * u ** 10 + .104 * (1 - u) ** 9
      const t = j ? .864 - v * (.134 + corners) : v * (.051 + corners)
      return windowPoint(s, u, t, .002)
    }, black)
    b.patch(3, 17, (u, v) => windowPoint(s, u * (.071 + .054 * Math.sin(pi * v)), .861 * v, .003), rubber)
    b.patch(3, 19, (u, v) => windowPoint(s, 1 - u * (.079 + .109 * (2 * v - 1) ** 8), .86 * v, .003), black)
    b.patch(1, 15, (u, v) => windowPoint(s, .984 + u * .009, v, .0034), rubber)
    for (const v of [.133, .335, .552, .729]) {
      oval(b, 6, (x, y) => windowPoint(s, .069 + x * .006, v + .009 * y, .005), gunmetal)
    }
    // Clear ventilation flap and its small black catches.
    const hatch = (x, y, l) => windowPoint(s, .488 + x * .201, .4 + y * .181, l)
    oval(b, 24, (x, y) => hatch(x, y, .004), rubber, .331, .963)
    for (const t of [-1, 1]) {
      b.patch(2, 1, (u, v) => hatch(.954 + u * .095, .65 * t + .106 * v, .006), gunmetal)
    }
    // Refuelling dry-break, ring and locating pins.
    const filler = (a, c, l) => engineCover(s, .455 + a, .38 + c / .39, l)
    for (const [r, l, m] of [[.078, .003, rubber], [.067, .006, alloy], [.054, .009, gunmetal], [.037, .011, black]]) {
      oval(b, 28, (x, y) => filler(r * x, r * y, l), m)
    }
    for (let i = 0; i < 6; i++) {
      const a = i * pi / 3
      oval(b, 6, (x, y) => filler(.06 * Math.sin(a) + .005 * x, .06 * Math.cos(a) + .005 * y, .008), black)
    }
    // Quarter-turn service catch and the small access cover over the filler.
    oval(b, 18, (x, y) => engineCover(s, .607 + .026 * x, .525 + .052 * y, .004), rubber)
    oval(b, 12, (x, y) => engineCover(s, .607 + .01 * x, .525 + .021 * y, .006), gunmetal)
    oval(b, 20, (x, y) => engineCover(s, .454 + .096 * x, .642 + .065 * y, .003), rubber, .556, .95)
    for (const z of [.391, .517]) oval(b, 8, (x, y) => engineCover(s, z + .008 * x, .642 + .016 * y, .005), gunmetal)
    b.patch(5, 2, (u, v) => engineCover(s, .42 + .067 * u, .634 + .025 * v, .004), alloy)
    // Door release, with a bright pickup tab inside a recessed bezel.
    oval(b, 16, (x, y) => windowPoint(s, .255 + x * .088, .154 + y * .065, .004), gunmetal, .663)
    oval(b, 14, (x, y) => windowPoint(s, .255 + x * .071, .154 + y * .052, .006), black, .663)
    b.patch(2, 1, (u, v) => windowPoint(s, .213 + .078 * u + .012 * v, .134 + .033 * v, .009), yellow)
  }
  b.patch(38, 15, (u, v) => screen(2 * u - 1, v * .766), glass)
  b.patch(38, 1, (u, v) => screen(2 * u - 1, v * .05, .002), rubber)
  b.patch(38, 1, (u, v) => screen(2 * u - 1, .73 + v * .04, .002), black)
  b.patch(38, 5, (u, v) => screen(2 * u - 1, .766 + .234 * v), silver)
  b.patch(14, 11, (u, v) => roof(2 * u - 1, v), silver)
  decal(b, 'DENSO', (u, v) => screen((.5 - u) * .712, .786 + .141 * v, .004), ink)
  // Pantograph wiper follows the double curvature of the windscreen.
  const blade = t => screen(.004 - .217 * t, .043 + .681 * t, .012)
  b.tube(path(14, blade), .009, rubber, false, 16)
  for (const x of [-.018, .018]) {
    const base = screen(x, .033, .012), arm = screen(-.063 + x, .365, .032)
    b.rod(base, arm, .009, black, .007, 6)
    b.rod(arm, blade(.59), .008, black, .005, 6)
  }
  b.oval(...screen(0, .026, .016), .043, .019, .042, red, null, 12)
}

function cockpit(b, accent) {
  // A single pane of tinted glass leaves the tub, steering yoke, harness and
  // instrument pod visible. The bulkhead keeps the engine bay sealed.
  b.box(0, .565, -.268, .828, .096, .925, black)
  b.patch(14, 8, (u, v) => lerp(windowPoint(-1, 1, v), windowPoint(1, 1, v), u), rubber)
  b.patch(16, 5, (u, v) => roof(2 * u - 1, v, -.015), black)
  b.oval(0, .654, -.735, .407, .078, .225, black)
  b.box(.119, .764, .088, .473, .34, .151, black)
  b.oval(.118, .653, -.124, .191, .123, .113, rubber, null, 12)
  b.box(.118, .713, -.397, .194, .071, .053, gunmetal)
  b.box(.118, .722, -.369, .089, .054, .008, smoke)
  for (const s of sides) {
    // Tall seat bolsters, roll cage and instrument cowl absorb light from
    // the opposite door and break up the view through the side windows.
    b.oval(.118 + s * .172, .806, -.026, .058, .126, .168, rubber, null, 12)
    b.rod([s * .262, .974, .124], [s * .364, .649, -.394], .026, black, .032, 8)
    b.rod([s * .296, .961, .184], [s * .373, .635, .126], .036, rubber, .04, 8)
    b.rod([.118 + s * .121, .73, -.161], [.118 + s * .079, .599, -.264], .012, ink, .016, 6)
    b.rod([.118 + s * .103, .658, -.407], [.118 + s * .104, .761, -.391], .018, rubber, .018, 6)
    b.rod([.118 + s * .142, .682, -.143], [.118 + s * .171, .604, -.323], .057, black, .046, 7)
    b.rod([.118 + s * .171, .604, -.323], [.118 + s * .11, .689, -.404], .046, black, .037, 7)
    b.oval(.118 + s * .106, .711, -.4, .041, .047, .035, rubber, null, 8)
    // A carbon upper sill sweeps up to follow the side intrusion structure.
    b.patch(12, 4, (u, v) => [s * (.33 + .051 * v), .607 + .026 * v * v + .04 * u ** 4, -.552 + .715 * u], carbon)
  }
  // Dark helmet with a highly reflective wraparound visor, brow stripe
  // and a contrasting chin bar. The shoulders join the helmet at the neck.
  b.oval(.118, .819, -.143, .124, .135, .147, [.029, .042, .077, 27], null, 18)
  const visor = (u, y, depth = 1) => {
    const a = (u - .5) * 3.74, r = depth * Math.sqrt(1 - ((y - .819) / .145) ** 2)
    return [.118 + .127 * r * Math.sin(a), y, -.15 - .153 * r * Math.cos(a)]
  }
  b.patch(18, 5, (u, v) => visor(u, .807 + v * .06, 1.016), smoke)
  b.patch(18, 2, (u, v) => visor(u, .868 + v * .011, 1.02), [.27, .293, .35, 8])
  b.patch(18, 2, (u, v) => visor(u, .784 + v * .018 + .027 * (u - .5) ** 2, 1.037), accent)
  b.oval(.118, .753, -.192, .105, .064, .116, rubber, null, 12)
  // Small radio aerials and the fins along the roof's outer edges.
  for (const s of sides) {
    const p = roof(s * .53, .05, .001)
    b.rod(p, [p[0], p[1] + (s > 0 ? .127 : .078), p[2] - .026], .004, black, .0017, 6)
    b.patch(18, 2, (u, v) => {
      const [x, y, z] = roof(.64 * s, .05 + .89 * u)
      return [x, y + v * .057 * rise(u, 0, .16) * rise(u, 1, .87), z]
    }, pearl)
    decal(b, 'TOYOTA', (u, v) => {
      const [x, y, z] = roof(.64 * s, .487 - s * .339 * (u - .5))
      return [x + s * .001, y + .014 + .031 * v, z]
    }, ink)
  }

  // Silver intake lip around a recessed carbon airbox. The long tail of
  // the scoop falls into the spine behind the roof-mounted camera.
  const scoop = [
    [.111, .126, 1.056, .064], [.129, .131, 1.057, .065],
    [.186, .131, 1.057, .065], [.292, .125, 1.052, .063],
    [.429, .108, 1.029, .067], [.74, .049, .965, .073], [.978, .016, .85, .041],
  ]
  const duct = (t, z, r = 1) => {
    const [, w, h, d] = section(scoop, z), a = t * 2 * pi
    return [w * pow(Math.cos(a), .61) * r, h + d * pow(Math.sin(a), .64) * r, z]
  }
  b.patch(24, 19, (u, v) => duct(u, .111 + .867 * v), silver)
  bridge(b, 24, u => duct(u, .111), u => duct(u, .111, .873), alloy)
  bridge(b, 24, u => duct(u, .111, .873), u => duct(u, .182, .728), carbon)
  b.patch(24, 1, (u, v) => duct(u, .182, v * .73), black)
  for (const s of sides) decal(b, 'ZENT', (u, v) => {
    const z = .338 - s * (u - .5) * .22, [, w, h] = section(scoop, z)
    return [s * (w + .003 - .002 * (2 * v - 1) ** 2), h + .046 * (v - .5), z]
  }, ink)
  b.oval(0, 1.126, .29, .042, .024, .093, accent, null, 16)
  b.oval(0, 1.126, .378, .019, .016, .011, black, null, 8)
}

// The raised centre body and fenders join at the nose only. Set the curve
// of the blade in plan first, then loft back to the base of the windscreen.
const noseProfile = [
  [-2.397, .419, .461], [-2.338, .43, .486], [-2.219, .421, .515],
  [-2.035, .393, .546], [-1.905, .316, .568], [-1.832, .277, .596],
  [-1.748, .26, .63], [-1.425, .297, .668], [-1.183, .357, .687],
]
const noseFront = u => -2.397 + .058 * u * u
const bonnet = (u, z, lift = 0) => {
  const [, w, h] = section(noseProfile, z)
  return [u * w, h - (.022 + .04 * rise(z, -2.155, -1.84)) * u ** 4 + lift, z]
}
const noseTop = (x, z, lift) => bonnet(x / section(noseProfile, z)[1], z, lift)
function nose(b, number) {
  b.patch(24, 33, (u, v) => bonnet(2 * u - 1, mix(noseFront(2 * u - 1), -1.183, v)), red)
  const blade = (u, v, lift = 0) => {
    const [x, y, z] = bonnet(u, noseFront(u))
    return [x * (1 - .04 * v * v), y - .088 * v, z + .037 * v ** 3 - lift]
  }
  for (const [a, c, m] of [[0, .35, smoke], [.35, .55, drl], [.55, 1, red]]) {
    b.patch(24, 2, (u, v) => blade(2 * u - 1, mix(a, c, v)), m)
  }
  b.patch(27, 3, (u, v) => lerp(blade(2 * u - 1, 1), [(u - .5) * .63, .353, -1.818], v), carbon)
  for (const s of sides) {
    // Smooth wrap into the base of the screen and shoulder of the monocoque.
    const wrap = (u, v, lift = 0) => {
      const [x, y, z] = lerp(bonnet(s * u, -1.183), screen(s * u, 0), v)
      return [x, y + lift, z]
    }
    b.patch(17, 7, (u, v) => wrap(u, v), red)
    const edge = z => z < -1.183 ? bonnet(s, z) : wrap(1, (z + 1.183) / .727)
    b.patch(27, 3, (u, v) => {
      const [x, y, z] = edge(mix(-2.082, -.456, u))
      return [x * (1 - .19 * v * v), mix(y, .093 + .247 * rise(z, -1.41, -2.082), v), z]
    }, red)
    brush(b, (z, q, l) => bonnet(q * s, z, l), -2.235, -1.17, t => .015 + .378 * t, .58)
    b.patch(12, 4, (u, v) => wrap(u * .661, v, .0028), pearl)
    // Raised carbon channels flank the narrow nose inside the wheel pods.
    b.patch(7, 18, (u, v) => {
      const [x, y, z] = edge(mix(-2.339, -.907, v))
      const [, inner, , crown, drop] = section(frontPod, z)
      const valley = (.125 + .122 * v) * Math.sin(pi * u) ** .68 * rise(v, 0, .267)
      return [mix(x, s * inner, u), mix(y, crown - drop, u) - valley, z]
    }, carbon)
    b.patch(8, 4, (u, v) => {
      const z = -1.22 + .18 * v, p = edge(z)
      return [mix(p[0], s * .742, u), .486 + .052 * u - .013 * v, z]
    }, gunmetal)
    // Access panel and quarter-turn fasteners.
    b.patch(20, 1, (u, v) => bonnet(s * u, -1.186 - .003 * v, .004), rubber)
    for (const z of [-1.81, -1.231]) {
      oval(b, 10, (a, c) => bonnet(s * (.879 + .032 * a), z + c * .015, .004), rubber)
    }
  }
  b.patch(18, 19, (u, v) => noseTop((u - .5) * (.23 + .206 * v ** .5), mix(-2.035, -1.183, v), .003), pearl)
  b.patch(14, 8, (u, v) => noseTop((u - .5) * .292, -1.903 + .291 * v, .006), ink)
  decal(b, number, (u, v) => noseTop((.5 - u) * .135, -1.867 + .227 * v, .009), white)
  for (const [name, z, width, material] of [['WEC', -1.56, .21, [.018, .225, .605, 8]], ['ZENT', -1.463, .231, ink], ['AISIN', -1.373, .25, smoke], ['FUJITSU', -1.27, .244, ink]]) {
    decal(b, name, (u, v) => noseTop((.5 - u) * width, z + (v - .5) * .061, .006), material)
  }
  b.patch(9, 3, (u, v) => noseTop(.189 + .146 * u, -2.213 + .102 * v, .003), pearl)
  oval(b, 24, (x, y) => noseTop(.262 + .033 * x, -2.162 + .033 * y, .005), ink)
  b.patch(8, 4, (u, v) => noseTop(-.335 + .129 * u, -2.226 + .137 * v, .003), white)
  b.patch(8, 4, (u, v) => noseTop(-.331 + .121 * u, -2.222 + .129 * v, .004), ink)
  decal(b, 'HY', (u, v) => noseTop(-.226 - .089 * u, -2.201 + .088 * v, .006), white)
  // Ellipses in the front emblem sit on the sloping skin of the blade.
  oval(b, 32, (a, c) => noseTop(a * .063, -2.334 + c * .044, .003), smoke)
  for (const [w, h, z] of [[.064, .045, -2.334], [.015, .041, -2.334], [.049, .016, -2.319]]) {
    oval(b, 32, (a, c) => noseTop(w * a, z + c * h, .006), alloy, 1, .83)
  }
}

function floor(b) {
  const splitter = (u, v) => {
    const x = .994 * u, outer = rise(Math.abs(u), .54, .81)
    return [x, .131 - outer * .046 + .014 * Math.sin(pi * v) - .023 * v, mix(-2.44538 + .083 * u ** 2 + .157 * u ** 10, -1.853, v)]
  }
  b.patch(38, 4, (u, v) => splitter(2 * u - 1, v), carbon)
  b.patch(38, 2, (u, v) => {
    const [x, y, z] = splitter(2 * u - 1, 0)
    return [x, y - .023 * v, z + .011 * v * v]
  }, gunmetal)
  b.tube(path(44, t => splitter((2 * t - 1) * .917, 0)), .0047, alloy, false, 44)
  b.box(0, .079, -.388, 1.196, .037, 3.17, carbon)
  for (const s of sides) {
    b.patch(2, 8, (u, v) => [s * (.12 + .023 * v), mix(.115, .367, u), -2.339 + .422 * v], carbon)
    b.rod([s * .12, .13, -2.339], [s * .12, .361, -2.339], .008, gunmetal, .009, 6)
    b.patch(5, 3, (u, v) => [s * (.127 + u * .51), .107 + .267 * v, -1.958 + .075 * u], mesh)
    b.patch(8, 6, (u, v) => [s * (.567 + .413 * v), .075 + .047 * v ** 7 + .016 * u, mix(-1.049, 1.268, u)], carbon)
    b.patch(32, 3, (u, v) => {
      const z = mix(-1.058, 1.286, u)
      return [s * (.962 + .023 * Math.sin(v * pi)), .067 + .047 * v + .019 * u, z]
    }, carbon)
  }
  b.box(0, .235, -2.056, .223, .231, .417, black)
  b.tube([[-.046, .142, -2.26], [-.046, .142, -2.34], [0, .14, -2.376], [.046, .142, -2.34], [.046, .142, -2.26]], .0057, ink, false, 14)
}

// z, channel edge, outside width, crown, drop to the inner and outer lips.
// The outer lip rolls up over the tyre. Front and rear extraction windows
// pass all the way through to the tread, bounded by dark return flanges.
const frontPod = [
  [-2.339, .430, .923, .47, .006, .032],
  [-2.248, .435, .958, .517, .018, .026],
  [-2.14, .446, .98, .568, .038, .033],
  [-1.988, .46, .989, .679, .093, .045],
  [-1.844, .466, .994, .744, .162, .064],
  [-1.737, .476, .996, .817, .212, .104],
  [-1.62, .48, .997, .812, .205, .053],
  [-1.45, .482, .997, .801, .189, .035],
  [-1.27, .495, .996, .782, .193, .071],
  [-1.09, .527, .99, .744, .182, .136],
  [-.952, .574, .982, .705, .171, .132],
  [-.742, .669, .974, .662, .122, .102],
  [-.623, .715, .967, .62, .083, .056], [-.467, .792, .964, .573, .058, .009],
]
const rearPod = [
  [.546, .573, .946, .626, .052, .111], [.68, .557, .952, .697, .106, .179],
  [.832, .549, .969, .779, .175, .194], [1.052, .558, .989, .833, .203, .156],
  [1.318, .572, .995, .855, .261, .129], [1.49, .574, .998, .851, .254, .119],
  [1.69, .581, .999, .832, .254, .056], [1.873, .595, .998, .799, .228, .089],
  [2.068, .612, .997, .751, .193, .138], [2.235, .62, .991, .718, .182, .127],
  [2.339, .644, .978, .665, .157, .092],
]

function fender(b, car, s, front) {
  const rows = front ? frontPod : rearPod
  const i = front ? 0 : 1, axle = car.axles[i], r = car.radii[i], clearance = r + .042
  const a = axle - clearance, c = axle + clearance
  const first = q => {
    if (!front) return .546 + .164 * (2 * q - 1) ** 2
    const t = .5 - .5 * Math.cos(pi * q)
    return -2.339 + .061 * t + .17 * t * t + .231 * t ** 8
  }
  const last = rows.at(-1)[0]
  const top = (q, z, lift = 0) => {
    const [, inner, w, h, di, d] = section(rows, z)
    const x = mix(inner, w, .5 - .5 * Math.cos(q * pi))
    const y = h - di * Math.max(0, 1 - 2 * q) ** 2.45 - d * Math.max(0, 2 * q - 1) ** 2.55
    return [s * (x - Math.cos(q * pi) * lift), y + Math.sin(q * pi) * lift, z]
  }
  const side = (z, y, lift = 0) => {
    const [, , w] = section(rows, z), low = clamp01((.358 - y) / .252)
    const hip = front ? .018 * rise(z, -.86, -.467) : .014
    return [s * (w - hip * low * low + lift), y, z]
  }
  const start = axle - (front ? .255 : .207), end = axle + (front ? .152 : .23)
  const inner = front ? .411 : .384, outer = front ? .723 : .71
  // Divide at the edges of the cutout. The curved edges have matching
  // vertex positions on the three adjoining sections.
  for (const [left, right, steps] of [[0, inner, 8], [inner, outer, 6], [outer, 1, 7]]) {
    const q = u => mix(left, right, u)
    b.patch(steps, 16, (u, v) => top(q(u), mix(first(q(u)), start, v)), red)
    if (left !== inner) b.patch(steps, 12, (u, v) => top(q(u), mix(start, end, v)), red)
    b.patch(steps, 18, (u, v) => top(q(u), mix(end, last, v)), red)
  }
  const well = (q, z) => [top(q, z)[0], r + Math.sqrt(r ** 2 - (z - axle) ** 2) + .002, z]
  for (const edge of [inner, outer]) {
    const z = t => mix(start, end, t)
    bridge(b, 12, u => top(edge, z(u)), u => well(edge, z(u)), rubber)
    bridge(b, 12, u => top(edge, z(u), .001), u => top(edge + (edge === outer ? .012 : -.011), z(u), .002), red)
  }
  for (const edge of [start, end]) {
    bridge(b, 6, u => top(mix(inner, outer, u), edge), u => well(mix(inner, outer, u), edge), rubber)
  }
  // Fasteners ahead of the brake duct, and a flush panel latch.
  const latch = front ? end + .119 : start - .091
  oval(b, 12, (x, y) => top(.677 + x * .041, latch + y * .046, .003), rubber, .47)
  for (const sign of sides) {
    oval(b, 6, (x, y) => top(.677 + x * .009, latch + sign * .033 + y * .006, .005), alloy)
  }
  for (const z of [start - .022, end + .021]) {
    oval(b, 8, (x, y) => top(.755 + x * .011, z + .008 * y, .004), rubber)
  }
  // The wheel arch has vertical legs below the axle and a radial cut above
  // it. Uniform angular steps maintain a smooth outline at both tangencies.
  const arch = (u, inset = 0, size = clearance) => {
    const z = axle - size * Math.cos(u * pi)
    return side(z, r + size * Math.sin(u * pi), -inset)
  }
  b.patch(44, 4, (u, v) => {
    const [, y, z] = arch(u)
    return side(z, mix(y, top(1, z)[1], v))
  }, red)
  bridge(b, 44, u => arch(u), u => arch(u, .048), rubber)
  bridge(b, 44, u => arch(u, -.001), u => arch(u, -.001, clearance + .007), rubber)
  // Line the exposed wheel well inboard of the lip. The two shoulders
  // stop short of the pressure relief opening so the tyre remains visible.
  for (const [q, edge] of [[0, inner], [1, outer]]) {
    b.patch(30, 2, (u, v) => {
      const [, y, z] = arch(u)
      const [x, h] = top(edge, z)
      return [mix(arch(u, q ? .048 : .347)[0], x, v), mix(y, h - .036, v), z]
    }, rubber)
  }
  for (const [z, t] of [[a, start], [c, end]]) {
    b.patch(9, 6, (u, v) => {
      const p = mix(z, t, u), h = r + Math.sqrt(Math.max(0, clearance ** 2 - (p - axle) ** 2))
      return [s * mix(front ? .627 : .648, .944, v), h, p]
    }, black)
  }
  const depth = front ? .359 : .362
  bridge(b, 36, u => arch(u, depth), u => side(axle, r, -depth), black)
  for (const z of [a, c]) {
    const wall = u => mix(front ? .102 : .158, r, u)
    bridge(b, 6, u => side(z, wall(u)), u => side(z, wall(u), -depth), black)
    bridge(b, 6, u => side(z, wall(u), -depth), u => side(axle, wall(u), -depth), black)
  }
  // Separate leg panels bound the arch, allowing a real opening all the
  // way down to the road. The front number panel continues as a swept vane.
  const bottom = z => front ? .111 : .152 + .073 * rise(z, 2.196, 2.339)
  const plate = (z, y, lift = 0) => {
    const p = side(z, y, lift)
    if (front) p[2] += .163 * clamp01((z + .9) / .433) * rise(y, .551, .168)
    else p[2] += .047 * rise(z, 2.158, 2.339) * Math.sin(pi * clamp01((.61 - y) / .424))
    return p
  }
  for (const [lo, hi] of [[first(1), a], [c, last]]) {
    b.patch(front && hi === a ? 3 : 20, 13, (u, v) => {
      const z = mix(lo, hi, u)
      return plate(z, mix(bottom(z), top(1, z)[1], v))
    }, red)
    bridge(b, 16, u => plate(mix(lo, hi, u), bottom(mix(lo, hi, u))), u => {
      const [x, y, z] = plate(mix(lo, hi, u), bottom(mix(lo, hi, u)))
      return [x * .81, y - .004, z]
    }, carbon)
  }
  // The forward and aft legs also close against the inside of the pod.
  for (const [low, high] of [[first(1), a], [c, last]]) {
    b.patch(10, 4, (u, v) => {
      const z = mix(low, high, u), topY = top(1, z)[1]
      const [x, y, d] = plate(z, mix(bottom(z), topY, v))
      return [x - s * .013, y - .005, d]
    }, rubber)
  }
  b.patch(8, 39, (u, v) => {
    const [x, y, z] = top(0, mix(first(0), last, v))
    return [x + s * .047 * u * u, mix(y, front ? .2 + .159 * rise(z, -1.92, -2.30) : .377, u), z]
  }, carbon)
  return { top, first, last, plate, side, bottom }
}

function frontVane(b, s, f, number, accent) {
  const { top, last, plate, bottom } = f
  // Narrow carbon trailing edge and its return into the large side duct.
  b.patch(14, 8, (u, v) => {
    const [x, y, z] = plate(last, mix(bottom(last), top(1, last)[1], v))
    const p = top(1 - u, last)
    return [mix(x, p[0], u), mix(y, p[1], u), z - .169 * u * (1 - v)]
  }, carbon)
  bridge(b, 20, u => top(u, last), u => {
    const [x, y, z] = top(u, last)
    return [x, y - .024, z + .004]
  }, rubber)
  b.patch(12, 4, (u, v) => {
    const [x, y, z] = plate(last, .115 + .081 * v)
    return [x * (1 - .004 * u), y, mix(z - .012, .047, u)]
  }, red)
  // Illuminated red square with the DHL header, wrapping the inclined blade.
  const field = (u, v, lift) => {
    const y = .2 + .278 * v
    const dz = .163 * rise(y, .551, .168)
    const z = mix(-.773, -.471, u) + .12 * dz
    // Compensate for the sweep of the vane so the number stays upright.
    return plate(-.9 + (z + .9) * .433 / (.433 + dz), y, lift)
  }
  b.patch(12, 12, (u, v) => field(u, v, .003), [.83, .029, .036, 8])
  b.patch(9, 3, (u, v) => field(u, 1 + .295 * v, .004), yellow)
  decal(b, 'DHL', (u, v) => field(.5 - s * (u - .5) * .78, 1.063 + .164 * v, .007), ink)
  decal(b, number, (u, v) => field(.50 - s * (u - .5) * .424, .132 + v * .731, .008), white)
  // The striped end of the fender extends across the number panel's foot.
  brush(b, plate, -1.01, -.538, t => .174 - .009 * t, .043)
  brush(b, (z, q, l) => top(q, z, l), -1.815, -.866, t => .801 + .121 * t, .176)
  lettering(b, 'RAYS', flank(s, plate), s * .914, .53, .204, .045)
  lettering(b, 'Mobil 1', flank(s, plate), s * .925, .42, .167, .036)
  for (const z of [-1.003, -.842]) oval(b, 7, (x, y) => plate(z + .007 * x, .387 + .007 * y, .003), gunmetal)
  // A streamlined mirror standing on a narrow pedestal on the wheel pod.
  const p = top(.47, -.755)
  b.rod(p, [s * .829, .804, -.71], .018, carbon, .013, 8)
  const shell = (u, v) => {
    const a = u * 2 * pi, f = Math.sin(v * pi * .677)
    return [s * (.818 + .113 * f * Math.cos(a)), .813 + .05 * f * Math.sin(a), -.821 + .224 * v + .014 * Math.cos(a) * f]
  }
  b.patch(20, 14, shell, accent)
  decal(b, 'DENSO', (u, v) => {
    const t = .639 - s * (u - .5) * .461
    const a = Math.asin((v - .5) * .513 / Math.sin(t * pi * .677))
    const [x, y, z] = shell(a / (pi * 2), t)
    return [x + s * .003, y, z]
  }, accent === pearl ? ink : white)
  bridge(b, 18, u => shell(u, 1), u => [s * .818, .813, -.591], smoke)
  // On wide screens both wheel-pod mirrors share the dash monitor's feed.
  const lens = new CircleGeometry(1, 36)
  const { position, uv } = lens.attributes
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i)
    position.setXYZ(i, s * .818 + .084 * x, .814 + .036 * y, -.589 + s * .011 * x)
    uv.setXY(i, ...mirrorUV(s, uv.getX(i), uv.getY(i)))
  }
  lens.computeVertexNormals()
  b.emit(lens, [.095, .139, .193, feedSettings.material])
}

function headlights(b, s, f) {
  // The lens edge is the actual front of the pod. A narrow central guide
  // kicks up around the outer bank of individual projector cells.
  const lens = (u, v, lift = 0) => {
    const [x, y, z] = f.top(u, f.first(u))
    const depth = .088 + .05 * Math.sin(pi * u) - .068 * u ** 6
    const wrap = Math.sin(pi * u / 2) * (1 - .884 * rise(u, .685, .919))
    return [x + s * wrap * (.009 * Math.sin(pi * v) + lift), y - depth * v + .34 * lift, z - lift + .037 * v ** 3 * (1 - u ** 4) - .013 * Math.sin(pi * v)]
  }
  b.patch(36, 7, lens, smoke)
  for (const [v, width, colour] of [[.027, .041, gunmetal], [.913, .064, black]]) {
    b.patch(32, 1, (u, t) => lens(u, v + t * width, .002), colour)
  }
  const strip = (u, v, lift) => lens(u, .338 + .214 * Math.sin(pi * u) - .132 * u ** 3 + v * (.214 - .082 * u), lift)
  // The lens is opaque in basic mode. Mount the emitters flush with its outside.
  b.patch(38, 2, (u, v) => strip(u * .892, v, .0155), drl)
  for (let i = 0; i < 10; i++) {
    const u = .219 + .056 * i
    b.patch(2, 1, (a, v) => lens(u + a * .04, .141 + .291 * v, .002), gunmetal)
    b.patch(3, 1, (a, v) => lens(u + a * .032, .176 + .075 * v, .004), alloy)
  }
  b.patch(28, 4, (u, v) => lens(u, v, .011), glass)

  // Rounded cheeks curve under the upper lights and back to the splitter.
  // Leave the central throat open, including the slot inboard of the lamp.
  const jaw = (u, v, lift = 0) => {
    const p = lens(u, 1), inset = rise(v, 0, .471)
    const x = mix(Math.abs(p[0]), .991, .391 * inset)
    const z = mix(-2.187 + .31 * u ** 2, p[2], 1 - v)
    const y = mix(mix(p[1], .404, inset * (1 - u ** 6)), .111, v)
    return [s * (x + (lift - .011 * Math.sin(v * pi)) * u), y, z + .057 * Math.sin(v * pi) * (1 - u) - lift * (1.014 - u)]
  }
  b.patch(32, 12, jaw, red)
  bridge(b, 12, u => jaw(1, u), u => f.plate(f.first(1), jaw(1, u)[1]), red)
  bridge(b, 32, u => jaw(u, 1), u => {
    const [x, , z] = jaw(u, 1)
    return [x, .104 - .043 * rise(Math.abs(x), .65, .85), z]
  }, carbon)
  bridge(b, 12, u => jaw(0, u), u => {
    const [x, y, z] = jaw(0, u)
    return [x, y, z + .188]
  }, carbon)
  b.patch(12, 3, (u, v) => jaw(.014 + .254 * u, .121 + (.233 * u + .018) * v, .008), mesh)
  const pocket = (x, y, l) => jaw(.449 + .203 * x, .553 - .183 * y, l)
  oval(b, 28, (x, y) => pocket(x, y, .011), black, .52)
  oval(b, 28, (x, y) => pocket(x, y, .018), gunmetal, .52, .937)
  for (const pos of [-.445, .29]) {
    const lamp = (x, y, l) => pocket(pos + x * .26, y * .551, l)
    oval(b, 16, (x, y) => lamp(x, y, .035), alloy, .608)
    oval(b, 16, (x, y) => lamp(x * .75, y * .78, .04), [2.4, 2.71, 3.02, 5], .608)
  }
  oval(b, 28, (x, y) => pocket(x * .966, y * .966, .031), glass, .52)
  b.patch(19, 3, (u, v) => {
    const [x, y, z] = jaw(.271 + .662 * u, .874 - .19 * u, .004)
    return [s * Math.min(.999, Math.abs(x) + .061 * v * Math.sin(pi * u)), y - .008 * v, z - .061 * v * Math.sin(pi * u)]
  }, carbon)
  for (const t of [.087, .246, .424, .584, .68, .776, .898]) {
    oval(b, 6, (x, y) => jaw(t + .009 * x, .065 + .016 * y, .006), gunmetal)
  }
  brush(b, (z, q, l) => f.top(q, z, l), -1.969, -1.292, t => .32 - .168 * t, .098)
  brush(b, (z, q, l) => f.top(q, z, l), -2.024, -1.493, t => .648 + .186 * t, .133)
  decal(b, s < 0 ? 'EDIFICE' : 'CASIO', (u, v) => f.top(.513 - s * .215 * (u - .5), -1.884 + .078 * v, .004), white)
  decal(b, s < 0 ? 'AISIN' : 'ADVICS', (u, v) => jaw(.818 - s * .256 * (u - .5), .327 + .112 * (.5 - v), .006), white)
  brush(b, jaw, .661, .996, t => .564 - .09 * t, .111)
  b.patch(10, 4, (u, v) => jaw(.649 + .33 * u, .867 + .126 * v, .004), [.012, .075, .34, 8])
  decal(b, 'MICHELIN', (u, v) => jaw(.813 - s * (u - .5) * .278, .962 - .055 * v, .009), white)
}

function sidepod(b, s, f) {
  // Undercut from the duct behind the front vane to the lower radiator
  // outlet ahead of the rear wheel. Both surfaces recede into the opening.
  const deckStart = u => -.849 + .584 * u ** 1.94
  const shoulders = [
    [-.849, .52, .908, .322], [-.265, .519, .944, .342], [.05, .531, .943, .306],
    [.329, .539, .949, .322], [.554, .55, .952, .354], [.734, .545, .95, .354],
  ]
  const shoulder = z => section(shoulders, z)
  const deck = (u, z, lift = 0) => {
    const [, h, w] = shoulder(z), [, inner, base] = section(cowl, z)
    const edge = z < -.456 ? mix(.357, .427, (z + 1.183) / .727) : inner
    return [s * mix(edge, w, u), mix(base, h, u) + .019 * Math.sin(pi * u) - .023 * u ** 9 + lift, z]
  }
  b.patch(16, 29, (u, v) => deck(u, mix(deckStart(u), .736, v)), red)
  b.patch(15, 6, (u, v) => {
    const [x, y, z] = deck(u, deckStart(u))
    return [x * (1 - .147 * v), mix(y, .138, v), z + .047 * v ** 2]
  }, carbon)
  b.patch(15, 2, (u, v) => {
    const [x, y, z] = deck(u, deckStart(u))
    return [x - s * .013 * v, y - .051 * v, z + .009 * v]
  }, red)
  const wall = (z, y, lift = 0) => {
    const [, h, w] = shoulder(z), corner = rise(y, h - .059, h - .023)
    return [s * (w + .015 * (1 - corner) - .008 * ((y - .42) / .146) ** 2 + lift), y, z]
  }
  b.patch(29, 7, (u, v) => {
    const z = mix(-.265, .734, u), [, h, , knee] = shoulder(z)
    return wall(z, mix(knee, h - .023, v))
  }, red)
  // Tangential roll under the lettered flank into black sculpted channel.
  const undercut = (u, v) => {
    const z = mix(-.265, .546 + .114 * v ** 1.8, u), [, , , knee] = shoulder(z)
    const [x] = wall(z, knee)
    const depth = mix(.198, .046, rise(u, .55, 1))
    return [x - s * depth * (1 - Math.cos(pi / 2 * v)), knee - .139 * Math.sin(pi / 2 * v), z]
  }
  b.patch(22, 9, undercut, rubber)
  b.patch(20, 5, (u, v) => {
    const z = mix(-.265, .744, u), [, , , knee] = shoulder(z)
    return [s * (.73 + .225 * v), mix(knee - .161, .137, v), z]
  }, carbon)
  b.patch(14, 6, (u, v) => {
    const [x, y, z] = deck(.18 + .812 * u, deckStart(.18 + .812 * u))
    return [x - s * v * .034, mix(y - .056, .135, v), z + .016 * v - .003]
  }, mesh)
  // Swept return from the undercut into the forward leg of the rear pod.
  const leg = f.first(1)
  bridge(b, 9, t => undercut(1, t), t => f.plate(leg, undercut(1, t)[1]), red)
  const [x, y, z] = undercut(1, 1)
  bridge(b, 5, u => [x, mix(y, f.bottom(leg), u), z + .018 * u], u => f.plate(leg, mix(y, f.bottom(leg), u)), red)
  brush(b, wall, -.231, .7, t => .461 + .025 * t, .033)
  lettering(b, 'FUJITSU', flank(s, wall), 0, .397, .325, .079)
  lettering(b, 'AISIN', flank(s, wall), -s * .511, .419, .231, .055)
  for (const [r, l, m] of [[.039, .003, black], [.025, .005, gunmetal], [.014, .009, black]]) {
    oval(b, 16, (x, y) => wall(.685 + r * x, .409 + r * y, l), m)
  }

  // The ramp continues along the engine cover and inside the rear fender,
  // falling towards the lower corner of the C-shaped rear lamp.
  const ramp = (q, z) => {
    const p = engineCover(s, z, 0), t = f.top(0, z)
    return [mix(p[0], t[0], q), mix(p[1], t[1], q) - .034 * Math.sin(pi * q) * rise(z, .656, 1.435), z]
  }
  b.patch(11, 33, (u, v) => ramp(u, mix(.71, 2.339, v)), red)
  b.patch(9, 17, (u, v) => {
    const [x, y, z] = ramp(.27 + .72 * u, mix(1.362 + .698 * (1 - u) ** 2, 2.339, v))
    return [x, y + .003, z]
  }, carbon)
  // Inlet at the leading end of each rear wheel pod.
  const inlet = (u, v, lift = 0) => {
    const q = .12 + .73 * u, p = f.top(q, f.first(q))
    return [p[0], mix(p[1], .531, v), p[2] + .076 * v - lift]
  }
  b.patch(22, 5, inlet, mesh)
  b.patch(22, 2, (u, v) => inlet(u, .18 * v, .004), rubber)
  b.patch(19, 1, (u, v) => inlet(u, .57 + .091 * v, .011), gunmetal)
  b.patch(19, 2, (u, v) => {
    const [x, y, z] = inlet(u, 1)
    return [x, y - .033 * v, z - .017 * v]
  }, red)
  // Flush catches and door cut lines follow the raised radiator deck.
  const catchPoint = (z, q) => {
    oval(b, 10, (a, c) => deck(q + .029 * a, z + .017 * c, .003), rubber)
    oval(b, 8, (a, c) => deck(q + .013 * a, z + .009 * c, .005), gunmetal)
  }
  for (const q of [.13, .438, .771]) catchPoint(.326, q)
  b.patch(17, 1, (u, v) => deck(u, .352 + .061 * (1 - u) ** 2 + .0036 * v, .002), rubber)
  b.patch(20, 1, (u, v) => deck(.088 + .041 * u + .006 * v, mix(-.668, .409, u), .002), rubber)
  brush(b, (z, q, l) => deck(q, z, l), -.536, .552, t => .061 + .013 * t, .111)
  // Side radiator outlet and timing display.
  const outlet = (u, v, lift = .003) => f.plate(.868 + .309 * u, .184 + .223 * v, lift)
  b.patch(9, 6, (u, v) => outlet(u, v), mesh)
  for (const v of [0, 1]) b.patch(12, 1, (u, t) => outlet(u, v + .025 * t, .0045), gunmetal)
  for (const u of [0, 1]) b.patch(2, 6, (t, v) => outlet(u + .017 * t, v, .005), gunmetal)
  b.patch(12, 3, (u, v) => outlet(u, 1 + .26 * v), pearl)
  decal(b, 'WEC', (u, v) => outlet(.5 - s * (u - .5) * .67, 1.03 + .197 * v, .006), [.011, .179, .502, 8])
  brush(b, f.side, .734, 1.247, t => .488 + t * .042, .024)
  brush(b, (z, q, l) => f.top(q, z, l), .868, 2.317, t => .801 - .036 * t, .147)
  brush(b, f.plate, 2.107, 2.315, t => .223 + .056 * t, .044)
  lettering(b, 'DENSO', flank(s, f.side), -s * 1.092, .622, .508, .09)
  lettering(b, 'Mobil 1', flank(s, f.plate), -s * 2.214, .522, .188, .047)
  for (const z of [.79, .824, 1.195, 1.228, 2.129, 2.256]) {
    oval(b, 7, (x, y) => f.plate(z + .007 * x, .461 + .007 * y, .003), gunmetal)
  }
}

function tail(b, s, f, led) {
  // A continuous light blade follows the bridge, turns up around the
  // cooling outlet, then returns inwards along the edge of the fender.
  const contour = [
    [0, 0, .456, 2.358], [.22, .45, .459, 2.358], [.315, .637, .469, 2.359],
    [.40, .79, .449, 2.373], [.47, .901, .451, 2.38], [.495, .936, .461, 2.377],
    [.515, .944, .494, 2.37], [.583, .931, .601, 2.36], [.61, .913, .622, 2.359],
    [.66, .855, .64, 2.356], [.74, .716, .624, 2.354], [.79, .653, .59, 2.353],
  ]
  const rear = u => {
    const [, x, y, z] = section(contour, .79 * u)
    return [s * x, y, z]
  }
  const lamp = (u, v, lift) => {
    const [x, y, z] = rear(u)
    const p = rear(clamp01(u - .001)), t = rear(clamp01(u + .001))
    const dx = (t[0] - p[0]) * s, dy = t[1] - p[1]
    const w = v * (.0108 + .012 * bell(u - .683, .088)) / Math.hypot(dx, dy)
    return [x - s * dy * w, y + dx * w, z + lift]
  }
  b.patch(68, 3, (u, v) => lamp(u, 4.38 * (v - .5), -.013), smoke)
  b.patch(68, 3, (u, v) => lamp(u, 3.2 * (v - .5), -.007), red)
  b.patch(68, 2, (u, v) => lamp(u, 2 * v - 1, .003), [.98, .004, .005, led])
  b.patch(54, 1, (u, v) => lamp(u, (v - .5) * .68, .005), [2.26, .029, .017, led])
  bridge(b, 28, u => f.top(u, f.last), u => rear(1 - .307 * u), red)
  bridge(b, 12, u => [s * (.644 * u), .467 + .04 * u ** 7, 2.333], u => rear(.401 * u), red)
  bridge(b, 12, u => [s * .644, mix(.505, .594, u), 2.34], u => rear(.4), carbon)
  const vent = u => rear(.393 + .607 * u)
  bridge(b, 33, vent, u => {
    const [x, y] = vent(u)
    return [x * .957, .549 + .69 * (y - .549), 2.179]
  }, carbon)
  b.patch(17, 3, (u, v) => [s * (.657 + .299 * u), .43 + .212 * v, 2.181], mesh)
  for (const j of [0, 1, 2]) {
    bridge(b, 8, u => [s * (.674 + .245 * u), .49 + j * .038, 2.254], u => [s * (.674 + .245 * u), .496 + j * .038, 2.263], gunmetal)
  }
  const edge = u => f.plate(f.last, mix(f.bottom(f.last), .583, u))
  b.patch(14, 6, (u, v) => {
    const [x, y, z] = edge(u)
    return [x - s * (.091 + .024 * u) * v, y - .014 * Math.sin(pi * v), z - .047 * v * v]
  }, carbon)
  bridge(b, 14, u => edge(u), u => {
    const [x, y, z] = edge(u)
    return [x + s * .002, y, z - .004]
  }, red)
  b.patch(11, 6, (u, v) => {
    const x = .822 + .061 * (1 - u) ** 4
    return [s * x, .214 + u * .251, 2.336 - .291 * v]
  }, carbon)
  // Bar underneath the lamp with a short outer extension to the pod.
  b.patch(9, 4, (u, v) => [s * (.675 + .283 * u), .158 + .02 * (1 - v), 2.148 + .241 * v - .019 * u ** 4], carbon)
  b.box(s * .875, .198, 2.219, .013, .085, .155, carbon)
}

function drivetrain(b) {
  // Rear upright links, half shafts and the cast gearbox remain visible
  // above the diffuser. Dark return walls close the wheel wells behind them.
  b.box(0, .273, 1.87, 1.362, .342, .277, black)
  b.box(0, .344, 2.136, .298, .173, .381, gunmetal)
  b.cyl(0, .362, 2.324, .077, .042, gunmetal, .068, [pi / 2, 0, 0], 10)
  for (let i = -3; i <= 3; i++) b.box(i * .034, .354, 2.325, .007, .112, .02, gunmetal)
  for (const s of sides) {
    b.rod([s * .06, .361, 2.12], [s * .74, .354, 1.969], .025, gunmetal, .023, 10)
    for (const y of [.309, .433]) {
      b.rod([s * .126, y, 2.241], [s * .713, .368, 1.965], .012, gunmetal, .017, 7)
      b.rod([s * .136, y, 2.121], [s * .542, .356, 2.04], .016, carbon, .019, 7)
      b.cyl(s * .165, y, 2.226, .022, .029, alloy, .023, [0, 0, pi / 2], 7)
    }
    b.rod([s * .407, .304, 2.067], [s * .407, .439, 1.974], .029, gunmetal, .026, 8)
    // Burnished hot end with a dark bore and rolled rim.
    const tip = (u, z, r) => [s * (.262 + r * Math.cos(2 * pi * u)), .393 + r * Math.sin(2 * pi * u), z]
    bridge(b, 20, u => tip(u, 2.032, .062), u => tip(u, 2.279, .05), [.204, .143, .095, 24])
    bridge(b, 20, u => tip(u, 2.279, .05), u => tip(u, 2.284, .043), alloy)
    bridge(b, 20, u => tip(u, 2.284, .043), u => tip(u, 2.041, .047), black)
    b.box(s * .26, .393, 2.043, .114, .105, .021, black)
  }
  // Diffuser roof with rounded outer shoulders, five flow fences and
  // a recessed centre cutout carrying the red recovery loop.
  const floor = (u, v) => {
    const x = u * (.593 + .112 * v ** 4)
    return [x, .074 + .217 * v ** 1.64 - .059 * u ** 20 * v ** 2 - .047 * rise(Math.abs(x), .105, .078) * v ** 8, 1.145 + 1.305 * v]
  }
  b.patch(40, 11, (u, v) => floor(2 * u - 1, v), carbon)
  bridge(b, 54, u => floor(2 * u - 1, 1), u => {
    const [x, y, z] = floor(2 * u - 1, 1)
    return [x, y + .021, z - .009]
  }, gunmetal)
  for (const q of [-1, -.547, 0, .547, 1]) {
    b.patch(15, 2, (u, v) => {
      const [x, y, z] = floor(q, u)
      return [x, mix(.061, y + .006, v), z]
    }, carbon)
    const [x, y, z] = floor(q, 1)
    b.box(x, .031 + y / 2, z - .007, .007, y - .06, .014, gunmetal)
  }
  b.box(0, .317, 2.39, .142, .115, .084, rubber)
  b.box(0, .367, 2.404, .134, .016, .066, alloy)
  b.tube([[-.049, .375, 2.432], [-.049, .312, 2.435], [-.032, .289, 2.435], [0, .281, 2.435], [.032, .289, 2.435], [.049, .312, 2.435], [.049, .375, 2.432]], .0077, [.94, .012, .008, 27], false, 18)
}

function dorsal(b, s, number) {
  const panel = (z, y, lift = 0) => [s * (.007 + .012 * (1.15 - y) + lift), y, z]
  const point = (u, v) => {
    const z = mix(.508 + .131 * v, 1.821 + .152 * v, u)
    const h = 1.15 - .042 * rise(u, .187, 0)
    return panel(z, mix(section(cowl, z)[3] - .012, h, v))
  }
  b.patch(28, 4, point, red)
  bridge(b, 28, u => point(u, 1), u => {
    const [, y, z] = point(u, 1)
    return [0, y, z]
  }, pearl)
  bridge(b, 5, u => point(1, u), u => {
    const [, y, z] = point(1, u)
    return [0, y, z]
  }, red)
  b.patch(28, 3, (u, v) => {
    const [, y, z] = point(u, 1)
    return panel(z, y - (.123 - .096 * u) * v, .002)
  }, pearl)
  brush(b, panel, .668, 1.806, t => 1.01 + .104 * t, .025)
  b.patch(3, 3, (u, v) => panel(.751 + .132 * u, 1.012 + .124 * v, .004), ink)
  lettering(b, 'HY', flank(s, panel), -s * .817, 1.075, .103, .091, white, .006)
  lettering(b, 'TOYOTA', flank(s, panel), -s * 1.537, .989, .51, .082)
  lettering(b, 'RACING', flank(s, panel), -s * 1.537, .91, .491, .039)
  oval(b, 20, (x, y) => panel(1.176 + .038 * x, 1.103 + .038 * y, .004), ink)
  // Endplates with inboard car numbers and small outboard winglets.
  const outer = (z, y, l = 0) => [s * (.905 + l), y, z]
  const inner = (z, y, l) => [s * (.896 - l), y, z]
  const end = (u, v) => outer(mix(2.023, 2.437, u), mix(.725 + .108 * u, 1.147, v))
  b.patch(8, 5, end, red)
  b.patch(5, 3, (u, v) => {
    const [x, y, z] = end(u, v)
    return [x - s * .009, y, z]
  }, carbon)
  for (const v of [0, 1]) bridge(b, 3, u => end(u, v), u => {
    const [x, y, z] = end(u, v)
    return [x - s * .009, y, z]
  }, red)
  b.patch(6, 5, (u, v) => {
    const [x, y, z] = end(u, 0)
    return [x - s * .07 * v, mix(y, .656, v), z - .112 * v]
  }, carbon)
  b.patch(6, 2, (u, v) => [s * (.902 + .082 * v), 1.011 + .058 * u, 2.134 + .299 * u], carbon)
  b.patch(6, 3, (u, v) => [s * .984, mix(.942 + .036 * (2 * u - 1) ** 2, 1.083, v), 2.134 + .299 * u], red)
  const plate = (z, y, l) => [s * (.984 + l), y, z]
  lettering(b, 'TOYOTA', flank(s, plate), -s * 2.282, 1.022, .218, .04)
  lettering(b, 'JFE', flank(s, outer), -s * 2.253, .886, .207, .063)
  // Adjustment plate for the slotted flap, with alternate mounting holes.
  b.patch(6, 3, (u, v) => inner(2.184 + .096 * u, 1.064 - (.057 - .025 * u) * v, .004), gunmetal)
  for (const [z, y, m] of [[2.207, 1.024, alloy], [2.403, 1.047, rubber], [2.403, 1.023, rubber], [2.403, .999, rubber]]) {
    oval(b, 7, (u, v) => inner(z + .007 * u, y + .007 * v, .008), m)
  }
  lettering(b, number, (z, y, l) => inner(s * z, y, l), s * 2.36, .917, .045, .081)
  lettering(b, 'TOYOTA', (z, y, l) => inner(s * z, y, l), s * 2.202, .924, .204, .046)
}

function wing(b, led) {
  // A dipped centre and raised outboard tips on both airfoils.
  const foil = (x, t, flap) => {
    const a = pi * 2 * t, q = (1 - Math.cos(a)) / 2
    const lift = .101 * rise(Math.abs(x), .363, .889)
    const camber = flap ? .967 + .026 * q ** 2 : .977 - .044 * Math.sin(2.077 * q)
    const chord = flap ? 2.272 + .158 * q : 2.026 + .302 * q
    const thickness = (flap ? .016 : .031) * Math.sin(a) * (1.15 - .746 * q)
    return [x, camber + lift + thickness, chord]
  }
  for (const flap of [false, true]) {
    b.patch(48, 16, (u, v) => foil((u - .5) * 1.803, v, flap), carbon)
    bridge(b, 48, u => foil((u - .5) * 1.803, .5, flap), u => {
      const [x, y, z] = foil((u - .5) * 1.803, .5, flap)
      return [x, y + .007, z]
    }, gunmetal)
  }
  // Swan-neck pylons wrap over the leading edge and bolt onto the mainplane.
  const arch = [
    [0, 2.116, .482, .079], [.28, 2.026, .79, .073],
    [.49, 1.979, .956, .034], [.625, 2.015, 1.028, .028],
    [.78, 2.117, 1.055, .026], [1, 2.167, .948, .033],
  ]
  for (const s of sides) {
    const bracket = (t, a) => {
      const [, z, h, d] = section(arch, t)
      const tilt = rise(t, .35, .998) * pi
      return [s * (.162 + .017 * Math.cos(a)), h + Math.sin(tilt) * d * Math.sin(a), z - Math.cos(tilt) * d * Math.sin(a)]
    }
    b.patch(10, 29, (u, v) => bracket(v, u * 2 * pi), carbon)
    b.patch(12, 4, (u, v) => {
      const t = u * pi * 2
      return [s * (.162 + (.036 - .019 * v) * Math.cos(t)), mix(.495, .609, v), 2.103 + (.109 - .031 * v) * Math.sin(t)]
    }, red)
    for (const x of [.162, .612]) {
      const y = .965 + .101 * rise(x, .363, .889)
      b.box(s * x, y, 2.293, .009, .063, .057, gunmetal)
      b.cyl(s * x, y + .031, 2.289, .008, .005, alloy, .007, null, 6)
    }
    b.box(s * .162, .96, 2.157, .044, .014, .12, gunmetal)
    for (const z of [2.116, 2.201]) b.cyl(s * .162, .968, z, .006, .006, alloy, .005, null, 6)
    b.patch(6, 1, (u, v) => [s * (.896 + .013 * v), .832 + .306 * u, 2.44], [1.73, .01, .003, led])
  }
}

export function toyotaCover(b, car, alternate) {
  bodyCore(b)
  cockpit(b, alternate ? pearl : red)
}

export function toyota(b, car, alternate, led) {
  const number = alternate ? '8' : '7', accent = alternate ? pearl : red
  floor(b)
  nose(b, number)
  for (const s of sides) {
    const front = fender(b, car, s, true)
    const rear = fender(b, car, s, false)
    frontVane(b, s, front, number, accent)
    headlights(b, s, front)
    sidepod(b, s, rear)
    tail(b, s, rear, led)
    dorsal(b, s, number)
  }
  drivetrain(b)
  wing(b, led)
}
