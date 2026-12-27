import { section, mix, clamp01, bell } from '../bodywork.js'
import { wrap } from './wrap.js'

// Original GR Yaris Rally1 gravel body. Vehicle coordinates are metres,
// forward is -Z. The arches are cut from the same sections as the doors.
const red = [.845, .004, .011, 27], white = [.96, .975, 1, 27]
const black = [.003, .004, .006, 8], rubber = [.012, .015, .019, 8]
const carbon = [1, 1, 1, 16], mesh = [1, 1, 1, 17], ink = [.007, .01, .016, 27]
const glass = [.003, .008, .015, 30], alloy = [.56, .61, .67, 24]
const steel = [.106, .12, .15, 24], lamp = [1.32, 1.59, 2, 5]
const sides = [-1, 1]
const pi = Math.PI
const path = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n))
const blend = (a, b, t) => a.map((v, i) => mix(v, b[i], t))
const profile = (a, b, u) => mix(a, b, .5 - .5 * Math.cos(pi * u))
const flank = side => (x, y, z) => [1024 - side * 455 * z, 676 + (side < 0 ? 0 : 660) - 440 * y]
const band = (b, a, end, mat, n = 20) => b.patch(n, 1, (u, v) => (v ? end : a)(u), mat)

const smooth = v => { const t = clamp01(v); return t * t * (3 - 2 * t) }

// [station, belt half width, belt height, flare width, crease height, skirt width].
// The overhangs are separate from the compact three-door passenger cell.
// These stations use the wheel centres as the common datum for the side,
// front and rear references in Toyota's 2026 Rally1 gallery.
const sections = [
  [-1.665, .713, .859, .914, .744, .927],
  [-1.581, .716, .878, .925, .785, .933],
  [-1.371, .719, .926, .934, .822, .929],
  [-1.122, .726, .967, .937, .848, .932],
  [-.978, .731, .983, .937, .864, .935],
  [-.842, .742, .986, .936, .891, .918],
  [-.783, .744, .987, .928, .893, .821],
  [-.733, .745, .988, .811, .847, .745],
  [-.421, .745, .997, .797, .802, .696],
  [.076, .746, 1.029, .799, .765, .692],
  [.389, .743, 1.064, .805, .73, .692],
  [.584, .735, 1.086, .832, .709, .724],
  [.755, .719, 1.104, .865, .683, .803],
  [.968, .696, 1.119, .923, .682, .925],
  [1.207, .683, 1.123, .936, .802, .935],
  [1.408, .677, 1.114, .937, .831, .934],
  [1.538, .669, 1.091, .936, .814, .927],
  [1.686, .663, 1.07, .936, .751, .929],
  [1.764, .668, 1.039, .932, .702, .933],
  [1.859, .675, .982, .928, .661, .932],
]
function waist(s, z, y, lift = 0) {
  const [, w, top, flare, crease, skirt] = section(sections, z)
  const t = clamp01((top - y) / (top - crease))
  const depth = clamp01((crease - y) / (crease - floor(z)))
  const rear = smooth((z - .48) / .62)
  // Carry the projecting shoulder over the front wheel. At the rear a
  // second shelf kicks out from the narrow hatch above the exposed arch.
  const ledge = .59 * Math.sqrt(1 - (1 - t) ** 2) + .41 * Math.sin(t * pi / 2)
  const haunch = .5 * smooth(t * 2.2) + .5 * smooth((t - .631) * 2.816)
  const upper = mix(w, flare, mix(ledge, haunch, rear))
  const curve = (.026 + .019 * bell(z, .48)) * Math.sin(pi * depth)
  const sill = mix(upper, skirt, depth) + curve * (1 - smooth((flare - .829) / .084))
  return [s * (sill + lift), y, z]
}
function shoulder(s, z) {
  const [, x, y] = section(sections, z)
  return [s * x, y, z]
}
const floor = z => .163 + .143 * smooth((z - 1.009) / .468)
function shell(b, spec) {
  b.round(0, .391, -.058, 1.265, .442, 3.559, .115, black)
  b.round(0, .173, -.145, 1.272, .042, 3.702, .021, steel)
  for (const s of sides) {
    for (const z of spec.axles) {
      b.rod([s * .52, .208, z - .24], [s * .748, .278, z], .022, steel)
      b.rod([s * .52, .208, z + .24], [s * .748, .278, z], .022, steel)
      b.rod([s * .68, .253, z], [s * .62, .779, z], .044, black)
      b.cyl(s * .625, .4, z, .397, .041, black, .397, [0, 0, pi / 2], 32)
    }
    function paint(a, end, samples, cutout = false) {
      wrap(b, samples, 24, (u, v) => {
        const z = cutout ? profile(a, end, u) : mix(a, end, u)
        const bottom = cutout ? .341 + .417 * Math.sin(pi * u) : floor(z)
        return waist(s, z, profile(section(sections, z)[2], bottom, v))
      }, flank(s))
    }
    const radius = .393
    let start = sections[0][0]
    for (const axle of spec.axles) {
      const p = axle - radius, q = axle + radius
      paint(start, p, Math.max(6, Math.ceil(86 * (p - start))))
      paint(p, q, 66, true)
      const lip = (u, dr = 0) => {
        const a = pi * (1 - u), z = axle + (radius + dr) * Math.cos(a)
        return waist(s, z, .341 + (.417 + dr) * Math.sin(a), .004)
      }
      band(b, u => lip(u), u => lip(u, .012), rubber, 44)
      for (const end of sides) {
        const z = axle + end * radius
        const base = floor(z)
        b.patch(1, 4, (u, v) => waist(s, z + end * u * .012, mix(base, .341, v), .004), rubber)
        band(b, u => waist(s, z, mix(base, .341, u)), u => [s * .626, mix(base, .341, u), z], black, 6)
      }
      band(b, u => lip(u), u => [s * .625, ...lip(u).slice(1)], black, 44)
      const flap = (u, v) => [s * (.669 + u * .25), .341 - .25 * v + .011 * u * u,
        q + .01 + (axle > 0 ? .162 : .051) * v ** 2 + .013 * u]
      b.patch(4, 8, flap, rubber)
      start = q
    }
    paint(start, 1.859, 8)
    for (const [a, end] of [[-1.665, -1.613], [-.827, 1.017], [1.803, 1.859]]) {
      band(b, u => waist(s, mix(a, end, u), floor(mix(a, end, u))),
        u => [s * .62, .17 + .136 * smooth((mix(a, end, u) - 1.009) / .468), mix(a, end, u)], carbon, 38)
    }
    const skirt = (u, v) => {
      const z = -.803 + 1.797 * u, kick = u ** 7
      return [s * (.848 + .083 * kick + .019 * Math.sin(v * pi)), .164 + .073 * v + kick * (.055 + .236 * v), z]
    }
    b.patch(52, 4, skirt, carbon)
    band(b, u => skirt(u, 1), u => waist(s, skirt(u, 1)[2], skirt(u, 1)[1] + .013), ink, 52)
    band(b, u => skirt(u, 0), u => [s * .67, .164, -.803 + u * 1.797], rubber, 42)
    b.tube(path(45, u => skirt(u, .91)), .0052, steel, false, 44)
    const door = u => {
      const z = .596 - .207 * (1 - u) ** 2
      return waist(s, z, mix(section(sections, z)[2], .264, u), .002)
    }
    b.tube(path(31, door), .0036, rubber)
    b.tube(path(21, u => waist(s, -.721 + .036 * u, .26 + .72 * u, .002)), .003, ink)
    b.tube(path(32, u => waist(s, mix(-.72, .595, u), .249 + .015 * u, .002)), .004, rubber)
    b.tube(path(36, u => shoulder(s, mix(-.68, 1.196, u))), .005, ink)
    b.oval(...waist(s, .185, .91), .018, .029, .105, [.37, .001, .008, 9])
    b.oval(...waist(s, .181, .918, .018), .019, .017, .102, red)
    // Rear quarter louvres lie on a sloping intake shoulder.
    const duct = (u, v, d) => {
      const z = .548 + .488 * u + .105 * v
      return waist(s, z, .92 + .058 * Math.sin(pi * u) + .077 * u - .117 * v, d)
    }
    b.patch(25, 7, (u, v) => duct(u, v, .006), ink)
    b.patch(22, 6, (u, v) => duct(.074 + .87 * u, .109 + .768 * v, .009), mesh)
    for (let k = 1; k < 7; k++) b.tube(path(7, v => duct(.129 * k + .052, v, .012)), .004, steel, false, 7)
  }
}
function badge(b, y, z, r, front) {
  const dir = front ? -1 : 1
  b.oval(0, y, z, r, r * .677, .013, black)
  for (const [w, h, off] of [[1, .655, 0], [.267, .604, 0], [.77, .307, .31]]) {
    b.tube(path(30, t => [w * r * Math.cos(t * pi * 2), y + r * (off + h * Math.sin(t * pi * 2)), z + dir * .015]).slice(0, -1), .004, alloy, true, 36)
  }
}


// Seven transverse edges set the depth of the splitter, the inset radiator,
// the projecting nose and the headlamp pockets. Columns correspond across
// the edges so the cut-outs are genuine recesses, even in a side view.
const lip = [
  [0, 0, .144, -2.105], [.55, .431, .144, -2.099], [.79, .628, .145, -2.068],
  [.94, .759, .146, -2.023], [1, .808, .152, -1.989],
]
const step = [
  [0, 0, .199, -2.104], [.55, .426, .199, -2.099], [.79, .633, .2, -2.074],
  [.94, .756, .201, -2.023], [1, .802, .202, -1.986],
]
const chin = [
  [0, 0, .238, -2.003], [.55, .431, .237, -1.994], [.702, .547, .244, -1.969],
  [.822, .643, .268, -1.945], [.97, .743, .304, -1.911], [1, .768, .339, -1.9],
]
const rim = [
  [0, 0, .55, -2.061], [.604, .448, .55, -2.046], [.722, .555, .548, -2.021],
  [.79, .599, .512, -2.011], [.884, .683, .519, -1.966], [.968, .737, .556, -1.934], [1, .762, .591, -1.903],
]
const brow = [
  [0, 0, .608, -2.054], [.505, .411, .609, -2.037], [.71, .533, .607, -2.014],
  [.804, .613, .592, -1.991], [.912, .703, .617, -1.933], [1, .77, .662, -1.845],
]
const sill = [
  [0, 0, .677, -1.995], [.128, .093, .68, -1.998], [.425, .317, .69, -1.979],
  [.54, .394, .703, -1.96], [.653, .501, .66, -1.923], [.829, .653, .685, -1.851],
  [.931, .726, .73, -1.761], [.975, .739, .797, -1.698], [1, .713, .859, -1.665],
]
const edge = [
  [0, 0, .731, -1.991], [.088, .067, .736, -1.993], [.143, .106, .762, -1.985],
  [.406, .305, .759, -1.972], [.54, .394, .729, -1.961], [.702, .527, .781, -1.857],
  [.874, .657, .833, -1.711], [.965, .698, .849, -1.677], [1, .713, .859, -1.665],
]
const rail = (s, row, u) => {
  const [, x, y, z] = section(row, u)
  return [s * x, y, z]
}
function nose(s, row, next, u, v, recess = 0) {
  const p = blend(rail(s, row, u), rail(s, next, u), v)
  p[2] += recess
  return p
}
function bonnet(s, u, v) {
  const [x0, y0, z0] = rail(s, edge, u)
  const z = mix(z0, -.994 + .157 * u * u, v)
  const top = shoulder(s, z)
  // Two ridges diverge around the centre pressing and feed the extractor.
  const ridge = .026 * bell(u - .498 - .176 * v, .111) + .022 * bell(u - .928, .109)
  const fade = Math.sin(pi * v)
  const y = mix(y0, .996 - .011 * u * u, v) + (.039 + ridge) * fade
  return [mix(x0, top[0] * u, smooth(v)), mix(y, top[1], u ** 7), z]
}
function projectors(b, s) {
  const optic = (u, v, d) => {
    const p = nose(s, sill, edge, .541 + .459 * u, v)
    const curve = Math.sin(pi * u) * Math.sin(pi * v)
    p[0] += s * (.011 * curve + d) * u
    p[1] += .012 * curve + d * .566
    p[2] -= .024 * curve + d
    return p
  }
  b.patch(42, 9, (u, v) => optic(u, v, .002), carbon)
  b.patch(36, 7, (u, v) => optic(.083 + .798 * u, .123 + .771 * v, .005), steel)
  b.patch(36, 7, (u, v) => optic(.101 + .766 * u, .154 + .698 * v, .008), ink)
  for (let j = 0; j < 3; j++) {
    const a = .17 + j * .204, w = .186
    b.patch(7, 5, (u, v) => optic(a + w * u - .049 * v, .214 + v * .519, .011), alloy)
    b.patch(7, 5, (u, v) => optic(a + .013 + (w - .026) * u - .047 * v, .26 + v * .415, .014), [.069, .124, .205, 9])
    const [x, y, z] = optic(a + .065, .492, .017)
    b.oval(x, y, z, .026, .016, .023, [.81, .935, 1, 9], [0, s * .647, 0], 12)
    b.oval(x + .007 * s, y + .004, z - .008, .016, .012, .018, lamp, null, 12)
  }
  b.tube(path(23, u => optic(.068 + .796 * u, .871 - .086 * u ** 6, .014)), .0047, alloy)
  b.tube([optic(.169, .224, .014), optic(.331, .164, .014), optic(.652, .162, .014),
    optic(.752, .201, .014), optic(.807, .526, .014), optic(.834, .854, .014)], .0057, lamp)
}
function front(b) {
  for (const s of sides) {
    b.patch(34, 3, (u, v) => nose(s, lip, step, u, v), carbon)
    b.patch(42, 6, (u, v) => nose(s, step, chin, u, v ** 1.491, -.011 * Math.sin(v * pi)), red)
    const grille = (u, v, inset = 0) => {
      const t = smooth((1 - u) * 21 + .25)
      return nose(s, chin, rim, u, v, inset + t * .046 * Math.sin(pi * v))
    }
    b.patch(49, 12, (u, v) => grille(u, v), black)
    b.patch(32, 7, (u, v) => grille(u * (.558 + .196 * smooth(v)), .052 + .833 * v, -.008), mesh)
    b.patch(24, 5, (u, v) => grille(.716 * u, .719 + .093 * v, -.012), [.194, .201, .209, 17])
    b.tube(path(18, v => grille(.558 + .196 * smooth(v), v, -.011)), .012, ink)
    b.tube(path(45, u => grille(u, .999, -.005)), .009, ink)
    // The intake fences turn outward to meet the swept lower lip.
    b.patch(15, 5, (u, v) => grille(.541 + .453 * u, .045 + v * (.134 + .279 * u), -.044 * (1 - u)), ink)
    b.patch(11, 5, (u, v) => grille(.761 + .214 * u, .603 + .277 * v + .079 * u, -.009), mesh)
    b.patch(44, 5, (u, v) => nose(s, rim, brow, u, v, -.008 * Math.sin(pi * v)), red)
    b.patch(54, 7, (u, v) => nose(s, brow, sill, u, v, -.009 * Math.sin(pi * v)), red)
    b.patch(22, 4, (u, v) => nose(s, sill, edge, u * .543, v, .009 * Math.sin(pi * v)), ink)
    projectors(b, s)
    wrap(b, 36, 38, (u, v) => bonnet(s, u, v), (x, y, z) => [576 - 535 * x, 1310 + 455 * (-z - .55)])
    b.tube(path(26, u => bonnet(s, u, 0)), .003, rubber)
    b.tube(path(29, v => bonnet(s, .413 + .276 * v, v)), .0028, [.296, .001, .005, 9])
    // Swept brake ducts sit proud of the grille surround. The rounded
    // returns tuck behind the bumper before meeting the front wheel well.
    const rows = [lip, step, chin, rim, brow, sill]
    const radii = [.934, .931, .928, .924, .914, .713]
    const ends = [.163, .216, .357, .625, .744, .859]
    const wing = (i, u, v) => {
      const a = nose(s, rows[i], rows[i + 1], 1, v)
      const h = mix(ends[i], ends[i + 1], v)
      const end = waist(s, -1.665, h)
      const t = u * pi * .5
      const w = mix(radii[i], radii[i + 1], v)
      const x = mix(a[0], s * w, Math.sin(t)) + (end[0] - s * w) * u ** 4
      const y = mix(a[1], h, u)
      const z = mix(a[2], end[2], 1 - Math.cos(t))
      return [x, y, z]
    }
    for (let i = 0; i < 5; i++) {
      const skin = (u, v) => wing(i, u, v)
      b.patch(16, 5, skin, i ? red : carbon)
    }
    const blade = (u, v) => {
      const p = wing(2, u, v)
      p[0] += s * .005
      p[2] -= .003
      return p
    }
    band(b, v => blade(.021, v), v => blade(.112 - .036 * v, v), carbon, 11)
    band(b, u => rail(s, lip, u), u => [s * u * .661, .164, -1.612], rubber, 28)
    const extractor = (u, v, lift) => {
      const [x, y, z] = bonnet(s, .651 + .292 * u + .016 * v, .362 + v * .599 + .014 * u)
      return [x, y + lift, z]
    }
    b.patch(18, 19, (u, v) => extractor(u, v, .006), carbon)
    b.patch(12, 12, (u, v) => extractor(.039 + .916 * u, .041 + .922 * v, .009), mesh)
    for (let j = 0; j < 4; j++)
      b.patch(4, 13, (u, v) => extractor(.088 + .218 * j + .09 * u, .013 + .965 * v, .011 + .023 * Math.sin(pi * v) * u), ink)
    b.tube(path(19, v => extractor(.01, v, .007)), .005, rubber)
    const [x, y, z] = bonnet(s, .621, .253)
    b.oval(x, y + .007, z, .014, .009, .036, black, [.249, s * .29, 0])
  }
  badge(b, .685, -2.009, .083, true)
  wrap(b, 5, 1, (u, v) => nose(-1, rim, brow, .422 + u * .124, .949 - v * .72, -.011), [1519, 1970, 149, 67])
}

// From the cowl to the trailing hatch glass. The screen bows forward
// between its A-pillars, and the lower window line rises into the C-pillar.
const cabin = [
  [-.837, .986, .742], [-.729, 1.048, .703], [-.449, 1.213, .624],
  [-.213, 1.339, .576], [-.045, 1.394, .559], [.266, 1.427, .549],
  [.549, 1.423, .552], [.823, 1.401, .563], [1.052, 1.371, .569],
  [1.172, 1.342, .579], [1.295, 1.277, .592], [1.49, 1.147, .621],
  [1.577, 1.103, .639], [1.687, 1.071, .666], [1.859, .982, .675],
]
function roof(u, z, d = 0) {
  const [, y, w] = section(cabin, z)
  const bow = 1 - u * u
  const screen = smooth((.193 - z) / 1.028)
  return [u * w, y + (.036 - .026 * screen) * bow + d, z - .157 * bow * screen]
}
function pane(s, z, v, d = 0) {
  const p = blend(shoulder(s, z), roof(s, z), v)
  p[0] += s * (.035 * Math.sin(pi * v) + d)
  return p
}
function greenhouse(b, alternate) {
  b.patch(44, 64, (u, v) => roof(2 * u - 1, -.837 + 2.696 * v), glass)
  b.patch(44, 26, (u, v) => roof(2 * u - 1, .013 + 1.383 * v, .004), white)
  b.patch(40, 4, (u, v) => roof(2 * u - 1, -.836 + .067 * v, .004), ink)
  wrap(b, 36, 7, (u, v) => roof(.978 - 1.956 * u, .024 - .166 * v, .007), [1141, 1319, 897, 139])
  for (const s of sides) {
    b.patch(5, 48, (u, v) => roof(s * (.944 + .055 * u), -.831 + 2.37 * v, .006), ink)
    wrap(b, 105, 13, (u, v) => pane(s, -.837 + u * 2.696, v), flank(s))
    const lower = z => .014 + .056 * smooth((z - .321) / .645)
    const upper = z => .931 - .133 * bell(z + .024, .17) - .14 * bell(z - 1.064, .135)
    const sideWindow = (u, v, t) => {
      const leading = -.625 + .139 * v + .157 * v ** 3
      const trailing = .991 + .097 * Math.sin(v * pi) - .116 * v ** 3
      const z = mix(leading, trailing, u)
      return pane(s, z, mix(lower(z), upper(z), v), t)
    }
    b.patch(52, 14, (u, v) => sideWindow(u, v, .005), ink)
    for (const [a, end] of [[.013, .611], [.657, .987]]) {
      b.patch(36, 9, (u, v) => sideWindow(mix(a, end, u), .047 + .879 * v, .011), glass)
    }
    for (const v of [0, 1]) b.tube(path(27, u => sideWindow(u, v, .009)), .006, black)
    for (const u of [.612, .651]) b.tube(path(16, v => sideWindow(u, v, .012)), .005, black)
    for (const v of [.188, .695])
      b.tube(path(7, u => sideWindow(.27 + u * .143, v, .013)), .0028, steel, false, 8)
    for (const u of [.27, .413])
      b.tube(path(7, v => sideWindow(u, .188 + v * .507, .014)), .0028, steel, false, 8)
    b.oval(...sideWindow(.381, .358, .015), .012, .012, .012, alloy, null, 8)
    b.tube(path(39, u => roof(s, -.833 + 2.029 * u, .004)), .012, white, false, 36)
    b.tube(path(14, u => roof(s, 1.192 + .374 * u)), .012, ink)
    b.tube(path(15, u => bonnet(s, .849 - .826 * u, .972 - .054 * u)), .006, rubber, false, 18)
    // The thin mirror stalk doubles as a fence over the front wheel outlet.
    b.patch(6, 3, (u, v) => [s * (.737 + .249 * u), .982 + .021 * u, -.672 + .165 * v + u * .036], carbon)
    b.rod(waist(s, -.585, .939), [s * .952, 1.008, -.559], .016, black, .012)
    b.round(s * .98, 1.078, -.573, .081, .165, .093, .031, ink, [.134, -s * .12, -s * .053])
    b.round(s * .98, 1.079, -.529, .068, .14, .011, .005, steel, [.134, 0, 0])
    // Two bucket seats and diagonal cage braces behind tinted glazing.
    b.round(.354 * s, .967, .582, .441, .623, .172, .073, black, [.18, 0, 0])
    b.rod([s * .654, .879, -.704], [s * .518, 1.346, .115], .02, alloy)
    b.rod([s * .529, 1.321, .787], [s * .653, .916, 1.53], .021, steel)
    b.rod([s * .529, 1.321, .787], [-s * .59, .916, 1.322], .021, steel)
    b.rod([s * .531, 1.355, .104], [s * .529, 1.321, .787], .021, steel)
    b.oval(s * .347, .914, .302, .222, .148, .174, ink)
    b.oval(s * .347, 1.12, .299, .141, .153, .151, steel)
    b.oval(s * .347, 1.125, .254, .137, .063, .139, black)
    b.oval(s * .347, 1.073, .208, .12, .047, .092, ink)
    for (const k of sides) {
      const x = s * .347 + k * .154
      b.rod([x, .969, .279], [x, 1.001, -.081], .048, ink, .037)
      b.oval(x, 1.024, -.09, .04, .056, .054, rubber)
    }
  }
  b.round(0, .963, -.531, 1.405, .093, .502, .039, ink)
  b.round(0, .899, .383, 1.435, .138, 1.894, .059, rubber)
  b.ring(-.351, 1.007, -.122, .138, .017, rubber, [.225, 0, 0])
  for (let i = 0; i < 4; i++)
    b.tube(path(15, u => roof(1.86 * u - .93, 1.395 + i * .041, .004)), .0016, steel, false, 15)
  const scoop = (u, v) => {
    const t = 2 * u - 1
    const x = t * (.257 - .052 * v), z = -.252 + .455 * v + .026 * t * t
    const p = roof(x / section(cabin, z)[2], z)
    p[1] += .005 + (.107 - .044 * v) * (1 - t ** 6) * (1 - v ** 3)
    return p
  }
  b.patch(27, 16, scoop, alternate ? red : carbon)
  band(b, u => scoop(u, 0), u => {
    const [x, y, z] = scoop(u, 0)
    return [x, y - .109 * (1 - (u * 2 - 1) ** 6), z]
  }, black, 28)
  b.tube(path(26, u => scoop(u, 0)), .005, steel)
  for (const [x, z, h] of [[-.149, .632, .183], [.151, .86, .136]]) {
    const p = roof(x / .579, z)
    b.cyl(...p, .018, .017, black, .013, null, 10)
    b.rod(p, [x, p[1] + h, z + .036], .0031, black, .0014, 6)
  }
}

// The bumper extends well past the narrower hatch and leaves both rear
// tyres exposed below it. A recessed centre panel sits under the light bar.
const tail = [
  [.303, .899, 2.01, .151], [.339, .929, 2.017, .158],
  [.54, .929, 2.022, .161], [.627, .927, 2.011, .15],
  [.676, .918, 1.979, .119], [.712, .809, 1.956, .097],
  [.793, .799, 1.916, .067], [.831, .718, 1.919, .067],
  [.882, .682, 1.933, .079], [.987, .676, 1.959, .11],
  [1.046, .655, 1.949, .104], [1.082, .622, 1.894, .056],
]
function aft(x, y, d = 0) {
  const [, w, z, arc] = section(tail, y)
  const cut = smooth((.573 - Math.abs(x)) / .097) * smooth((y - .626) / .094) * smooth((.901 - y) / .056)
  return [x, y, z - arc * (x / w) ** 4 - .041 * cut + d]
}
function rear(b, led) {
  const brake = [.68, .002, .004, led], ruby = [.266, .002, .003, 27]
  const width = y => section(tail, y)[1]
  b.patch(84, 55, (u, v) => {
    const y = .303 + .779 * v
    return aft(width(y) * (2 * u - 1), y)
  }, ink)
  band(b, u => roof(2 * u - 1, 1.577), u => aft(width(1.082) * (2 * u - 1), 1.082), ink, 41)
  const line = (u, y, d) => aft((u - .5) * 1.773, y + .064 * (u * 2 - 1) ** 4, d)
  band(b, u => line(u, .602, .004), u => line(u, .648, .006), carbon, 56)
  b.tube(path(45, u => line(u, .636, .009)), .006, steel, false, 44)
  for (const s of sides) {
    b.patch(14, 33, (u, v) => {
      const y = .306 + .776 * v
      const start = y < .982 ? waist(s, 1.859, y) : shoulder(s, 1.859 - (y - .982) * 2.21)
      return blend(start, aft(s * width(y), y), u)
    }, ink)
    b.patch(26, 7, (u, v) => {
      const z = 1.418 + .431 * u
      return waist(s, z, section(sections, z)[2] - .179 * (1 - v), .004)
    }, ink)
    const lampShape = [
      [.073, .937], [.282, .936], [.368, .93], [.424, .907], [.484, .859], [.548, .853],
      [.622, .878], [.648, .927], [.649, .996], [.63, 1.012], [.514, 1.014], [.421, 1.012],
    ]
    const lights = d => lampShape.map(([x, y]) => aft(s * x, y, d))
    b.tube(lights(.012), .024, ruby, false, 52)
    b.tube(lights(.027), .0107, brake, false, 52)
    b.patch(17, 4, (u, v) => aft(s * (.533 + .076 * u), .911 + .069 * v + .011 * u, .016), steel)
    for (let k = 0; k < 2; k++) b.tube(path(10, u => aft(s * (.541 + .086 * u), .928 + .029 * k + .009 * u, .023)), .006, white, false, 9)
    b.tube([aft(s * .647, 1.015, .027), ...path(13, t => {
      const z = 1.755 - t * .286
      return waist(s, z, section(sections, z)[2] - .031, .016)
    })], .012, brake)
    b.tube([aft(s * .532, .844, .006), aft(s * .484, .705, .006), aft(s * .39, .659, .007),
      aft(s * .012, .651, .006)], .005, black)
    // The recess turns up under the rear lamps. A narrow reflector on
    // either return keeps the width of the bumper legible in chase view.
    b.patch(32, 4, (u, v) => aft(s * .647 * u, .312 + v * (.066 + .18 * u ** 5), .004), carbon)
    b.tube(path(30, u => aft(s * .647 * u, .378 + .18 * u ** 5, .006)), .005, rubber)
    b.patch(10, 3, (u, v) => aft(s * (.749 + .036 * u - .023 * v), .389 + .126 * v, .006), black)
    b.patch(7, 3, (u, v) => aft(s * (.754 + .026 * u - .023 * v), .395 + .114 * v, .009), ruby)
  }
  badge(b, .98, 1.965, .072, false)
  wrap(b, 15, 5, (u, v) => aft((u - .5) * .419, .797 - .075 * v, .008), [1519, 1970, 489, 65])
  b.patch(48, 4, (u, v) => {
    const x = 1.843 * (u - .5)
    return aft(x, .283 + .043 * v + .028 * (x / .93) ** 6, .016)
  }, carbon)
  band(b, u => aft((u - .5) * 1.84, .307, .016), u => [(u - .5) * 1.27, .216, 1.619], rubber, 45)
  for (let i = -3; i <= 3; i++) {
    const x = .155 * i
    b.box(x, .254, 1.915, .012, .098, .189, rubber, 0, [-.096, 0, 0])
  }
  b.cyl(.61, .271, 1.936, .056, .147, steel, .056, [pi / 2, 0, 0])
  b.cyl(.61, .271, 2.013, .05, .008, black, .05, [pi / 2, 0, 0])
  b.ring(.61, .271, 2.017, .053, .004, alloy, [0, 0, 0])
  b.ring(-.565, .28, 1.986, .029, .006, red, [0, 0, 0])
}

function wing(b) {
  const blade = (u, v, top, lift = 0) => {
    const t = 2 * u - 1
    return top
      ? [t * .774, 1.341 + .172 * v - .019 * t ** 8, 2.029 + .048 * v - .049 * t * t + .027 * Math.sin(pi * v) + lift]
      : [t * .842, 1.093 + .126 * v + .011 * t ** 6 - .039 * Math.sin(pi * v) + lift, 1.53 + .585 * v - .062 * t * t]
  }
  for (const top of [true, false]) {
    const t = top ? .042 : .028
    for (const d of [0, -t]) b.patch(45, 10, (u, v) => blade(u, v, top, d), carbon)
    for (const v of [0, 1]) band(b, u => blade(u, v, top), u => blade(u, v, top, -t), ink, 45)
    for (const u of [0, 1]) band(b, v => blade(u, v, top), v => blade(u, v, top, -t), ink, 10)
  }
  wrap(b, 44, 9, (u, v) => blade(.042 + .916 * u, .883 - v * .811, true, .002), [1140, 1491, 899, 113])
  for (const s of sides) {
    // Moulded bridge and downturned lower winglet.
    const tip = (u, v) => {
      const lip = (1 - v) ** 4
      return [s * (.774 + .032 * lip - .019 * Math.sin(v * pi)), 1.173 + .324 * v + .022 * u,
        1.726 + u * .31 + .137 * v * (1 - u) - .21 * lip * (1 - u)]
    }
    b.patch(13, 14, tip, carbon)
    b.tube(path(14, t => tip(t, 1)), .009, ink)
    b.tube(path(14, v => tip(1, v)), .009, ink)
    b.patch(16, 5, (u, v) => [s * (.842 + .008 * v),
      1.044 + .212 * v + .072 * u - .089 * (1 - u) * v, 1.507 + .564 * u], carbon)
    for (const a of [1.695, 1.908])
      b.rod([s * .56, 1.045, 1.754], [s * .567, 1.151, a], .019, carbon)
    b.rod([s * .341, 1.184, 2.034], [s * .316, 1.37, 2.02], .008, steel)
  }
}
export function yarisCover(b, spec, alternate) {
  greenhouse(b, alternate)
}
export function yarisBody(b, spec, alternate, led) {
  shell(b, spec)
  front(b)
  rear(b, led)
  wing(b)
}
