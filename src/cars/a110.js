import { bell, clamp01, mix, section } from '../bodywork.js'
import { decal } from '../livery.js'

const blue = [.006, .078, .465, 27], white = [.94, .965, 1, 27], red = [.96, .005, .029, 27]
const black = [.003, .004, .008, 8], ink = [.007, .01, .022, 27], rubber = [.015, .016, .02, 8]
const carbon = [1, 1, 1, 16], mesh = [1.7, 1.7, 1.7, 17], glass = [.003, .012, .027, 30]
const alloy = [.64, .69, .76, 24], steel = [.11, .13, .16, 24], lamp = [1.32, 1.59, 2, 5]
const sides = [-1, 1], pi = Math.PI
const path = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n))
const blend = (a, b, t) => a.map((v, i) => mix(v, b[i], t))
const band = (b, a, end, mat, n = 24) => b.patch(n, 1, (u, v) => (v ? end : a)(u), mat)
const smooth = x => { const t = clamp01(x); return t * t * (3 - 2 * t) }

// The axle centres are at ±1.21. From the middle of the car each transverse
// section dips either side of the bonnet spine, rolls up over the wheel and
// drops to the shoulder. The two end sections bend around the bumper corners.
// [station, half width, bonnet, crown of fender, shoulder]
const nose = -2.047, tail = 2.049
const body = [
  [nose, .849, .541, .607, .592],
  [-1.987, .863, .595, .657, .617],
  [-1.83, .872, .668, .729, .657],
  [-1.63, .882, .73, .774, .683],
  [-1.42, .891, .764, .818, .726],
  [-1.21, .895, .789, .839, .74],
  [-.91, .871, .822, .851, .771],
  [-.55, .849, .824, .856, .794],
  [.02, .841, .824, .858, .796],
  [.48, .852, .842, .871, .788],
  [.84, .879, .864, .887, .763],
  [1.21, .895, .882, .893, .759],
  [1.442, .884, .896, .885, .753],
  [1.652, .872, .898, .859, .739],
  [1.927, .843, .846, .816, .702],
  [tail, .813, .813, .779, .676],
]
function station(z, f) {
  const front = clamp01((-z - 1.566) / .481) ** 1.22
  const rear = clamp01((z - 1.557) / .492) ** 1.36
  return z + front * (.279 * f ** 2 + .076 * f ** 6) - rear * (.146 * f ** 2 + .134 * f ** 6)
}
const span = f => f * (1.042 - .042 * Math.abs(f) ** 23)
function deck(f, z, lift = 0) {
  const [, w, centre, crown, edge] = section(body, z)
  const t = Math.abs(f)
  const shoulder = mix(centre, crown, smooth((t - .34) / .437))
  const drop = (crown - edge) * (1 - Math.sqrt(Math.max(0, 1 - clamp01((t - .777) / .223) ** 2)))
  const spine = (.014 * bell(t, .266) + .015 * bell(t, .043)) * bell(z + 1.82, .58)
  return [w * span(f), shoulder - drop + spine + lift, station(z, f)]
}
const floor = z => .191 + .021 * smooth((-z - 1.571) / .453) + .074 * smooth((z - 1.578) / .47)
function side(s, z, y, lift = 0) {
  const [, w, , , edge] = section(body, z)
  const t = clamp01((edge - y) / (edge - floor(z)))
  const door = bell(z + .123, .669)
  const scallop = .052 * bell(t - .794, .189) * door
  const sill = .031 + .026 * door - .037 * smooth((-z - 1.578) / .337)
  const returnEdge = .048 * smooth((z - 1.579) / .468) * bell(y - .483, .133)
  const flare = .013 * Math.sin(pi * t) + .014 * bell(t - .134, .183) * door * Math.sin(pi * t)
  return [s * (w + flare - sill * t ** 3 - scallop - returnEdge + lift), y, station(z, 1)]
}
function face(z, f, y, lift = 0) {
  const [w] = side(1, z, y)
  const t = clamp01((y - floor(z)) / (deck(f, z)[1] - floor(z)))
  const end = (1 - f ** 6) * (1 - t ** 14)
  // Proud upper lip, recessed radiator and the scallops below each lamp.
  const cheek = bell(Math.abs(f) - .822, .118)
  const front = .018 + .042 * bell(y - .487, .083) + .015 * bell(y - .221, .028)
    - .069 * cheek * bell(y - .351, .115)
  const plate = smooth((.488 - Math.abs(f)) / .122) * smooth((.67 - y) / .035) * smooth((y - .466) / .039)
  const rear = -.037 * bell(t - .828, .156) - .032 * bell(t - .338, .257) - .015 * (1 - t) - .021 * plate
  return [w * span(f), y, station(z, f) + Math.sign(z) * (lift + end * (z === nose ? front : rear))]
}
function shell(b, color) {
  b.patch(68, 26, (u, v) => deck(Math.sin(pi * (u - .5)), mix(-1.02, nose, v)), color)
  for (const z of [nose, tail]) {
    const cap = (f, t) => face(z, f, mix(floor(z), deck(f, z)[1], t))
    b.patch(64, 21, (u, v) => cap(2 * u - 1, v), color)
    const splitter = f => {
      const [x, y, p] = cap(f, 0)
      return z === nose
        ? [x * 1.007, y - .008, p - .04]
        : [x, y - .008, p - .037]
    }
    band(b, u => cap(2 * u - 1, 0), u => splitter(2 * u - 1), carbon, 48)
    b.patch(48, 3, (u, v) => {
      const [x, y, p] = splitter(2 * u - 1)
      const depth = z === nose ? .041 + .044 * (2 * u - 1) ** 2 : .073
      return [x, y - v * depth, p - Math.sign(z) * v * .009]
    }, carbon)
    band(b, u => splitter(2 * u - 1), u => [(u - .5) * 1.276, .15, Math.sign(z) * 1.569], black, 48)
  }
  b.box(0, .372, -.02, 1.277, .459, 3.585, black)
  for (const s of sides) {
    const panel = (a, end, n, arch = false) => {
      b.patch(n, 16, (u, v) => {
        const z = mix(a, end, arch ? .5 - .5 * Math.cos(pi * u) : u)
        const bottom = arch ? .325 + .375 * Math.sin(pi * u) : floor(z)
        return side(s, z, mix(bottom, section(body, z)[4], v))
      }, color)
      if (!arch) band(b, u => side(s, mix(a, end, u), floor(mix(a, end, u))),
        u => [s * .627, .139, station(mix(a, end, u), 1)], carbon, n)
    }
    let from = nose
    for (const axle of [-1.21, 1.21]) {
      const r = .372, a = axle - r, end = axle + r
      panel(from, a, from === nose ? 22 : 52)
      panel(a, end, 44, true)
      const lip = (u, d = 0) => side(s, axle - (r + d) * Math.cos(pi * u), .325 + (.375 + d) * Math.sin(pi * u), .003)
      band(b, u => lip(u), u => lip(u, .012), rubber, 44)
      band(b, u => lip(u), u => [s * .624, ...lip(u).slice(1)], black, 44)
      for (const z of [a, end])
        band(b, u => side(s, z, mix(floor(z), .325, u)), u => [s * .625, mix(floor(z), .325, u), z], black, 6)
      b.cyl(s * .628, .422, axle, .29, .023, black, .29, [0, 0, pi / 2], 32)
      b.rod([s * .525, .225, axle + .15], [s * .71, .31, axle], .02, steel)
      from = end
    }
    panel(from, tail, 22)
    b.round(s * .777, .174, 0, .139, .094, 1.673, .021, carbon, null, 1)
    for (const [a, end] of [[nose, -1.582], [1.582, tail]]) {
      b.patch(26, 6, (u, v) => {
        const z = mix(a, end, u), [x, y, p] = side(s, z, floor(z))
        return [x - s * .013 * v, mix(y, .127 + .014 * u + .071 * smooth((z - 1.644) / .387), v), p]
      }, carbon)
    }
  }
}

function doors(b, stripe, number, print) {
  for (const s of sides) {
    const panel = (z, y, d) => side(s, z, y, d)
    // The four tapered bars follow the same pressed-in door as the number.
    const wrap = (u, v) => {
      const z = mix(.009 - .299 * v, .737 - .344 * v ** 2.4, u)
      return panel(z, .239 + .403 * v + .011 * u, .003)
    }
    b.patch(26, 22, wrap, stripe)
    for (let i = 0; i < 4; i++) b.patch(2, 22, (u, v) =>
      panel(.006 - .299 * v - .087 * (i + 1) + u * (.054 - .011 * i), .239 + .403 * v, .003), stripe)
    decal(b, number, (u, v) => panel(.446 - s * (u - .5) * .397 - .078 * v, .284 + v * .146, .006), print)
    b.tube([pillar(s, -.678, .021), panel(-.709, .765), panel(-.74, .49), panel(-.748, .211), panel(-.667, .187), panel(.579, .187),
      panel(.689, .246), panel(.596, .606), panel(.597, .788), pillar(s, .56, .023)], .0032, rubber, false, 52)
    const [x] = panel(.398, .746)
    b.oval(x, .745, .398, .006, .042, .054, ink, null, 12)
    b.round(x + s * .011, .748, .396, .031, .022, .193, .011, blue, null, 1)
    decal(b, 'Alpine A', (u, v) => panel(-.819 - s * (u - .5) * .091, .649 + v * .055, .004), alloy)
  }
}

// The glass narrows towards the cant rails. The leading edge of the
// windscreen bows across the scuttle, and the rear screen runs down nearly
// to the base of the wing. Stations hold height, roof width and sill x/y.
const canopy = [
  [-1.03, .786, .705, .767, .813],
  [-.903, .879, .672, .754, .844],
  [-.648, 1.014, .625, .75, .855],
  [-.303, 1.165, .564, .743, .864],
  [-.139, 1.214, .548, .74, .868],
  [.159, 1.252, .543, .738, .878],
  [.473, 1.232, .538, .737, .889],
  [.762, 1.174, .54, .737, .895],
  [1.096, 1.083, .548, .737, .89],
  [1.394, .969, .563, .722, .884],
  [1.656, .872, .585, .685, .854],
  [1.773, .824, .61, .672, .823],
]
function roof(f, z, lift = 0) {
  const [, y, w] = section(canopy, z)
  const bow = .026 * f * f + .044 * f ** 8
  return [f * w, y - bow * (1 - .46 * smooth((z - .674) / .811)) + lift, z]
}
function pillar(s, z, t, lift = 0) {
  const [, , , sill, bottom] = section(canopy, z)
  const [w, y] = roof(1, z)
  return [s * (mix(sill, w, t) + .019 * Math.sin(pi * t) + lift), mix(bottom, y, t), z]
}
function cabin(b, color) {
  b.patch(68, 70, (u, v) => deck(Math.sin(pi * (u - .5)), mix(tail, -1.02, v)), color)
  for (const s of sides) {
    b.rod([s * .733, .841, -.65], [s * .877, .913, -.564], .029, blue, .019)
    b.oval(s * .902, .945, -.571, .088, .063, .083, ink)
    b.oval(s * .902, .942, -.518, .078, .041, .035, alloy)
    b.oval(s * .901, .92, -.569, .089, .041, .08, blue)
  }
  const screen = (f, z, d = 0) => roof(f, z + f * f * (.133 * bell(z + .814, .573) - .075 * bell(z - 1.15, .55)), d)
  for (const [a, end, mat] of [[-1.03, -.889, ink], [-.889, -.315, glass], [-.315, -.19, ink],
    [-.19, .824, color], [.824, .886, rubber], [.886, 1.511, glass], [1.511, 1.723, ink]]) {
    b.patch(34, 20, (u, v) => screen(2 * u - 1, mix(a, end, v)), mat)
  }
  decal(b, 'ALPINE', (u, v) => screen((.5 - u) * 1.384, -.302 + .091 * v, .004), white)
  b.tube(path(24, u => screen(2 * u - 1, .824, .002)), .009, black)
  for (const s of sides) {
    b.patch(54, 6, (u, v) => {
      const z = mix(-.864, 1.577, u)
      return blend(pillar(s, z, 0), [s * .659, .782, z], v)
    }, color)
    // The slanted B-post and quarter light sit within one ovoid opening.
    const pane = (u, v, lift) => {
      const t = .042 + .845 * v
      const z = mix(-.688 + .283 * t + .297 * t ** 5, .82 - .134 * t - .276 * t ** 4, u)
      return pillar(s, z, t, lift)
    }
    for (const t of [0, 1]) {
      b.patch(7, 18, (u, v) => blend(pane(t, v, 0), pillar(s, t ? 1.002 : -.862, .042 + .845 * v), u), red)
      b.patch(42, 3, (u, v) => pillar(s, mix(-.862, 1.002, u), mix(t, .042 + .845 * t, v)), t ? red : color)
    }
    b.patch(16, 8, (u, v) => pillar(s, mix(1.002, 1.574, u), v), color)
    b.patch(47, 18, (u, v) => pane(u, v, .003), glass)
    for (const t of [0, 1]) {
      b.tube(path(24, u => pane(u, t, .005)), .009, rubber)
      b.tube(path(12, v => pane(t, v, .005)), .011, rubber, false, 16)
    }
    b.patch(9, 18, (u, v) => {
      const z = mix(.434 + .104 * v, pane(1, v, 0)[2], u)
      return pillar(s, z, .042 + .845 * v, .009)
    }, ink)
    b.tube(path(14, v => pillar(s, .434 + .104 * v, .042 + .845 * v, .012)), .009, rubber, false, 15)
    const port = pillar(s, .628, .379, .017)
    b.cyl(...port, .026, .012, steel, .027, [0, 0, pi / 2], 14)
    b.tube(path(28, u => roof(s, mix(-.802, 1.493, u))), .013, ink, false, 38)
    b.tube(path(22, u => pillar(s, mix(1.002, 1.485, u), .787)), .016, black, false, 22)
    b.tube(path(12, u => screen(s * (.04 + .816 * u), -.892 + .039 * u, .005)), .008, black, false, 12)
    b.rod(screen(s * .67, -.929, .007), screen(s * .387, -.875, .006), .007, steel)
    // Roll cage, bucket seats and the two helmets just below the cant rails.
    b.rod([s * .571, .738, .409], [s * .502, 1.143, .365], .022, alloy)
    b.rod([s * .502, 1.143, .365], [-s * .57, .724, 1.079], .019, alloy)
    b.round(s * .337, .926, .263, .38, .44, .145, .058, black, [.205, 0, 0], 1)
    b.oval(s * .34, .999, .052, .123, .134, .146, steel)
    b.oval(s * .34, 1.016, -.026, .126, .057, .093, ink)
    b.oval(s * .34, .808, .049, .197, .151, .136, black)
    b.oval(s * .34, .974, .049, .132, .012, .147, blue)
    for (const k of sides) {
      b.rod([s * .341 + k * .125, .916, .018], [s * .341 + k * .057, .792, -.078], .026, ink)
      b.rod([s * .341 + k * .152, .85, -.013], [s * .341 + k * .14, .8, -.255], .054, rubber)
    }
    b.rod([s * .53, 1.141, .369], [s * .531, 1.128, -.215], .018, alloy)
  }
  b.rod([-.546, 1.141, .367], [.546, 1.141, .367], .019, alloy)
  b.round(0, .841, -.566, 1.336, .109, .318, .052, black, null, 1)
  b.ring(-.338, .846, -.281, .137, .018, rubber, [-.371, 0, 0], 24)
  b.rod([-.34, .826, -.29], [-.34, .763, -.5], .059, black)
  b.patch(28, 16, (u, v) => roof(2 * u - 1, -.183 + 1.011 * v, -.011), black)
  b.patch(25, 16, (u, v) => screen(2 * u - 1, -.889 + .574 * v, -.007), glass)
  b.box(0, .803, -.022, 1.421, .086, 1.532, black)
  b.box(0, .918, .531, 1.245, .233, .044, rubber)
  b.round(0, .866, 1.155, 1.109, .113, .395, .048, carbon, null, 1)
  for (let k = 0; k < 6; k++) b.box(0, .922, .998 + .057 * k, .65, .011, .027, black)
  // Low roof scoop. The open leading lip feeds the cabin.
  b.patch(24, 14, (u, v) => {
    const a = pi * u
    return [.154 * Math.cos(a) * (1 - .185 * v), 1.221 + .084 * Math.sin(a) ** .42 * (1 - v ** 2), -.128 + .493 * v]
  }, carbon)
  b.round(0, 1.261, -.124, .264, .052, .017, .008, black, null, 1)
  b.rod([.034, 1.238, .395], [.034, 1.301, .478], .007, rubber, .003)
}

// Sweep the housing back with the fender, keeping the round projector
// aimed forward. The lower running light follows the rim of the housing.
function headlight(b, s) {
  const rim = u => {
    const a = u * 2 * pi
    const oval = n => Math.sign(n) * Math.abs(n) ** .728
    const x = oval(Math.cos(a)), y = oval(Math.sin(a))
    const f = s * (.707 + .144 * x + .032 * y - .025 * x * y)
    const z = nose + .151 + .144 * y - .016 * x - .012 * x * y
    const p = deck(f, z, .006)
    p[2] -= .004
    return p
  }
  const lens = (u, r, lift) => {
    const x = r * Math.cos(2 * pi * u), y = r * Math.sin(2 * pi * u)
    return [s * (.639 + x), .682 + y, -1.884 + .326 * x + .427 * y - lift]
  }
  const housing = (u, v) => {
    const p = blend(rim(u), lens(u, .058, 0), v)
    p[2] -= .016 * Math.sin(pi * v)
    return p
  }
  b.patch(42, 9, housing, ink)
  b.tube(path(42, rim), .004, steel, false, 44)
  b.tube(path(28, u => housing(.469 + .465 * u, .163)), .005, alloy, false, 28)
  b.tube(path(18, u => housing(.47 + .269 * u, .214)), .004, lamp, false, 18)
  for (const [outer, inner, depth, end, mat] of [[.058, .053, 0, .009, steel], [.053, .049, .009, .01, alloy],
    [.049, .044, .01, .003, steel], [.044, .016, .003, .017, ink], [.016, 0, .017, .019, lamp]])
    band(b, u => lens(u, outer, depth), u => lens(u, inner, end), mat, 32)
}
function front(b, color, number, print) {
  const opening = t => .805 - .185 * (1 - Math.sqrt(Math.max(0, 1 - t ** 1.14)))
  const grille = (f, t, lift) => face(nose, f * opening(t), .245 + .155 * t - .008 * f * f, lift)
  b.patch(48, 21, (u, v) => grille(2 * u - 1, v, .005), mesh)
  for (const t of [0, 1]) {
    b.tube(path(30, u => grille(2 * u - 1, t, .006)), .006, black, false, 32)
    b.tube(path(16, u => grille(2 * t - 1, u, .006)), .007, black, false, 18)
  }
  for (const f of [-.399, .399]) b.tube(path(10, t => grille(f / opening(t), t, .007)), .004, steel, false, 10)
  // Shallow central inlet in the rolled lower edge of the splitter.
  const inlet = (u, v) => {
    const f = (u - .5) * (.806 + .047 * v)
    const [x, , z] = face(nose, f, floor(nose))
    return [x * 1.007, .177 + .024 * v, z - .036 - .005 * v]
  }
  b.patch(32, 3, inlet, mesh)
  b.tube(path(24, u => inlet(u, 1)), .0015, steel, false, 24)
  decal(b, 'ALPINE', (u, v) => face(nose, (.5 - u) * .483, .458 + .027 * v, .004), alloy)
  decal(b, number, (u, v) => deck(-.205 + (.5 - u) * .327, -1.921 + .182 * v, .004), print)
  for (const s of sides) {
    b.tube(path(28, u => deck(s * (.428 + .154 * smooth(u * 3.65) - .027 * u), -1.951 + .978 * u, .002)), .0028, ink, false, 28)
    b.tube(path(18, u => deck(s * .428 * u, -1.951, .003)), .0028, ink, false, 18)
    b.patch(18, 3, (u, v) => deck(s * (.452 + .041 * Math.cos(2 * pi * u) * v),
      -1.748 + .051 * Math.sin(2 * pi * u) * v, .004), rubber)
    const duct = (u, v, d) => face(nose, s * (.882 + .03 * v + .048 * u - .034 * Math.sin(pi * v) * (1 - u)),
      .269 + .245 * v + .029 * u, d)
    b.patch(8, 24, (u, v) => duct(u, v, .006), ink)
    b.tube(path(17, v => duct(1, v, .007)), .005, steel, false, 18)
    b.patch(12, 3, (u, v) => face(nose, s * (.832 + .101 * u), .382 + .012 * v + .016 * u, .012), color)
    headlight(b, s)
    // Tape crosses the auxiliary high beams in their recessed buckets.
    b.group(s * .386, .565, -1.981, -s * .288, () => {
      b.oval(0, 0, .1, .098, .103, .156, color)
      b.oval(0, 0, -.024, .085, .083, .053, ink)
      b.ring(0, .007, -.05, .079, .005, steel, [.21, 0, 0], 28)
      b.oval(0, .009, -.047, .064, .061, .031, steel)
      b.oval(0, .01, -.058, .047, .045, .023, ink)
      for (const sign of sides) b.box(0, .011, -.082, .016, .156, .004, white, 0, [.185, 0, sign * .941])
    })
    b.tube(path(16, u => deck(s * (.841 + .159 * u), -1.837 + .161 * u, .002)), .002, ink, false, 18)
  }
  b.patch(10, 2, (u, v) => face(nose, -.608 + .109 * u, .435 + .011 * v, .004), black)
  b.patch(3, 5, (u, v) => face(nose, -.571 + .023 * u - .021 * v, .455 + .054 * v, .005), red)
}

function rear(b, stripe, number, print, led) {
  // Wrap the white band below the lamp tips. The plate sits in a shallow
  // pressed recess that follows the curvature of the rear bumper.
  const panel = (f, t) => face(tail, f * (.79 + .208 * (1 - (1 - t) ** 3)),
    .483 + .291 * t + (.037 - .105 * t) * f ** 4, .005)
  b.patch(64, 24, (u, v) => panel(2 * u - 1, v), stripe)
  decal(b, 'ALPINE', (u, v) => face(tail, (u - .5) * .443, .701 + .031 * v, .01), print)
  decal(b, number, (u, v) => face(tail, (u - .5) * .379, .497 + .114 * v, .011), print)
  b.patch(24, 3, (u, v) => face(tail, (u - .5) * .427, .641 + .012 * v, .009), ink)
  b.patch(64, 7, (u, v) => {
    const f = u * 2 - 1
    return face(tail, f, .768 + .044 * v - .082 * f ** 4, .009)
  }, carbon)
  const lip = (u, v) => {
    const f = u * 2 - 1, [x, y, z] = deck(f, tail)
    return [x, y + .014 * v, z + .011 * v]
  }
  band(b, u => lip(u, 1), u => deck(2 * u - 1, 1.965), carbon, 64)
  b.patch(64, 3, lip, ink)
  for (const s of sides) {
    const lens = (u, v, d) => face(tail, s * (.412 + .558 * u + .071 * (.5 - v) * (1 - u)),
      .709 - .029 * u ** 2 + (v - .5) * (.064 + .061 * Math.sin(pi * u) ** .68), d)
    b.patch(30, 11, (u, v) => lens(u, v, .009), ink)
    b.patch(30, 6, (u, v) => lens(.056 + .885 * u, .073 + .674 * v, .012), [.067, .001, .008, 27])
    for (const line of [.228, .468]) b.patch(36, 2, (u, v) =>
      lens(.063 + .875 * u, line + .087 * v + .17 * (1 - smooth((u - .205) / .481)), .015), [1, .007, .012, led])
    b.tube(path(24, u => lens(u, .974, .01)), .005, steel)
    b.tube(path(16, u => deck(s * (1 - .049 * u), 1.508 + .535 * u, .002)), .0025, ink, false, 18)
    b.patch(10, 4, (u, v) => face(tail, s * (.115 + .082 * u), .646 + .011 * v, .012), steel)
  }
  b.patch(15, 2, (u, v) => face(tail, .631 + .098 * u, .511 + .016 * v, .011), ink)
  b.patch(4, 8, (u, v) => face(tail, .667 + .026 * u + .033 * v, .536 + .052 * v, .009), red)
  diffuser(b)
  wing(b)
}

function diffuser(b) {
  const rim = (f, t, d = 0) => {
    const w = f * (.852 - .095 * smooth(t))
    const p = face(tail, w, .185 + .194 * t - .034 * f ** 6, d)
    p[2] -= .104 * (1 - smooth(t / .42))
    return p
  }
  b.patch(60, 16, (u, v) => rim(2 * u - 1, v, .007), carbon)
  b.patch(48, 13, (u, v) => rim((u * 2 - 1) * .923, .026 + .789 * v, .012), black)
  b.tube(path(32, u => rim(2 * u - 1, 1, .01)), .008, steel, false, 36)
  b.tube(path(32, u => rim(2 * u - 1, .836, .013)), .008, black, false, 36)
  for (const s of sides) {
    b.tube(path(18, t => rim(s, t, .008)), .011, rubber, false, 18)
    for (let k = 0; k < 4; k++) {
      const f = s * (.239 + k * .182)
      const [x, y, z] = rim(f, .604, .022)
      b.patch(10, 3, (u, v) => [x * (.967 + .033 * u), mix(.125 + .061 * u ** 3,
        mix(.157, y, u), v), mix(1.603, z - .043 * (1 - v) ** 2, u)], carbon)
      b.rod([x, y, z], [x, .189, z - .043], .009, carbon)
    }
  }
  // The rolled surround continues down the inside of the centre outlet.
  const outline = [[-.063, .224], [-.118, .288], [-.091, .318], [.091, .318], [.118, .288], [.063, .224]]
  const exhaust = (u, size, z) => {
    const [x, y] = outline[Math.round(u * 6) % 6]
    return [x * size, .269 + (y - .269) * size, z]
  }
  for (const [a, end, mat] of [[[1.15, 2.013], [1, 2.057], steel], [[1, 2.057], [.875, 2.057], alloy],
    [[.875, 2.057], [.786, 2.05], steel], [[.786, 2.05], [0, 2.05], black]])
    band(b, u => exhaust(u, ...a), u => exhaust(u, ...end), mat, 6)
}
function wing(b) {
  for (const s of sides) {
    const support = s * .437
    const stay = (u, v) => [support, .849 + .236 * v, mix(1.676 + .138 * v, 1.848 - .024 * v, u)]
    for (const t of [0, 1]) b.tube(path(9, v => stay(t, v)), .013, alloy, false, 10)
    b.rod(stay(0, .076), stay(1, .076), .01, alloy)
    b.tube([stay(0, .853), stay(0, 1), [support, 1.085, 1.904], [support, 1.052, 1.908]], .013, alloy, false, 14)
    b.patch(16, 5, (u, v) => [s * .832, 1.044 + .051 * u + (.097 + .059 * u) * (v - .5),
      1.755 + .273 * u - .034 * v ** 2], carbon)
    for (const p of [1.804, 1.946]) b.cyl(s * .835, 1.043 + .27 * (p - 1.842), p, .006, .005, steel, .006, [0, 0, pi / 2], 8)
  }
  b.patch(38, 18, (u, v) => [(u - .5) * 1.664, 1.051 + .032 * Math.cos(2 * pi * v) + .014 * Math.sin(2 * pi * v)
    - .016 * (2 * u - 1) ** 2, 1.88 + .113 * Math.cos(2 * pi * v)], carbon)
}

export function a110Cover(b, spec, alternate) {
  b.group(0, 0, (spec.axles[0] + spec.axles[1]) / 2, 0, () => cabin(b, alternate ? white : blue))
}
export function a110Body(b, spec, alternate, led) {
  const color = alternate ? white : blue, stripe = alternate ? blue : white
  const number = alternate ? '37' : '36', print = alternate ? white : ink
  b.group(0, 0, (spec.axles[0] + spec.axles[1]) / 2, 0, () => {
    shell(b, color)
    doors(b, stripe, number, print)
    front(b, color, number, alternate ? ink : white)
    rear(b, stripe, number, print, led)
  })
}
