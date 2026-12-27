import { bell, clamp01, mix, section } from '../bodywork.js'
import { decal } from '../livery.js'

const emerald = [.003, .155, .017, 19], orange = [.81, .105, .006, 19]
const piano = [.004, .006, .009, 27], glass = [.003, .008, .016, 30]
const carbon = [1, 1, 1, 16], mesh = [1, 1, 1, 17]
const rubber = [.011, .013, .016, 8], black = [.001, .002, .003, 8]
const steel = [.58, .62, .66, 24], gunmetal = [.126, .144, .162, 24]
const white = [.96, .975, 1, 8], red = [.59, .004, .002, 8]
const sides = [-1, 1], pi = Math.PI
const step = (a, b, x) => {
  const v = clamp01((x - a) / (b - a))
  return v * v * (3 - 2 * v)
}
const blend = (p, q, t) => p.map((c, i) => mix(c, q[i], t))
const sample = (a, u) => a[Math.round(u * (a.length - 1))]
const span = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n))
const bezier = (a, b, c, d, t) =>
  a * (1 - t) ** 3 + 3 * t * (1 - t) ** 2 * b + 3 * t * t * (1 - t) * c + t ** 3 * d

// Map a square patch onto a disk with evenly spaced rim vertices. The
// centre has a single normal, with no collapsed triangles at the pole.
function disk(b, n, surface, material) {
  b.patch(n, n, (u, v) => {
    const x = 2 * u - 1, y = 2 * v - 1, r = Math.max(Math.abs(x), Math.abs(y))
    if (!r) return surface(0, 0)
    const angle = Math.abs(x) > Math.abs(y)
      ? (x < 0 ? .5 : 0) + y / (8 * x)
      : (y < 0 ? .75 : .25) - x / (8 * y)
    return surface(angle, r)
  }, material)
}

// Each side of a pointed panel runs from the tip to the middle of the base.
function wedge(b, n, surface, material) {
  b.patch(n, n, (u, v) => {
    const r = 1 - u + u * v
    return surface(r ? (1 - u) * (1 - .5 * v) / r : 0, r)
  }, material)
}

// GT3 Evo in metres. The 2026 ADAC side view was scaled to a 2.625 m wheelbase.
// z, centre, sill of glazing, fender crown, belt, half width, bumper sweep.
const profile = [
  [-2.235, .553, .553, .553, .553, .983,  .366],
  [-2.220, .583, .590, .594, .565, .9835, .356],
  [-2.160, .626, .646, .659, .594, .991,  .311],
  [-2.036, .664, .702, .710, .623, 1.003, .199],
  [-1.905, .701, .736, .748, .660, 1.009, .098],
  [-1.810, .725, .754, .770, .686, 1.012, .047],
  [-1.630, .751, .776, .795, .719, 1.015, .005],
  [-1.430, .769, .786, .802, .737, 1.015, 0],
  [-1.200, .788, .798, .814, .740, 1.013, 0],
  [-1.030, .803, .813, .818, .730, 1.005, 0],
  [ -.830, .821, .830, .830, .716, .982, 0],
  [ -.575, .838, .843, .840, .721, .949, 0],
  [ -.350, .849, .852, .844, .728, .926, 0],
  [ -.050, .862, .858, .853, .734, .913, 0],
  [  .375, .872, .864, .861, .750, .925, 0],
  [  .695, .879, .870, .871, .766, .962, 0],
  [  .918, .883, .876, .878, .782, .998, 0],
  [ 1.195, .895, .884, .891, .790, 1.015, 0],
  [ 1.440, .901, .891, .887, .776, 1.010, -.017],
  [ 1.590, .904, .894, .882, .761, 1.000, -.067],
  [ 1.790, .868, .877, .864, .746, .982, -.176],
  [ 1.986, .850, .848, .839, .746, .968, -.319],
  [ 2.094, .845, .834, .823, .758, .962, -.411],
  [ 2.164, .836, .821, .808, .776, .959, -.466],
  [ 2.192, .819, .803, .797, .782, .9581, -.490],
  [ 2.202, .782, .782, .782, .782, .958, -.498],
]
const nose = profile[0][0], tail = profile.at(-1)[0], rail = .765
const cowl = -.350, hatch = 1.590, floor = .091
const station = (z) => section(profile, z)
const sweep = (u, back) => {
  const t = clamp01(Math.abs(u)), round = 1 - Math.sqrt(1 - t * t)
  return mix(t ** 3.2, round, back ? .35 : .65)
}
const wrap = (row, x) => row[0] + row[6] * sweep(x / row[5], row[0] > 0)
const cheekWidth = (row, y) => row[5] - .012 * ((row[4] - y) / (row[4] - floor)) ** 2

// Convert a longitudinal coordinate on the outside of an arch back to
// the corresponding swept body section. Wheels stay perfectly circular.
function archStation(z) {
  if (!station(z)[6]) return z
  let a = nose, c = tail
  for (let i = 0; i < 21; i++) {
    const m = (a + c) / 2
    if (m + station(m)[6] < z) a = m
    else c = m
  }
  return (a + c) / 2
}

function centre(x, z, lift = 0) {
  const row = station(z), u = x / rail
  const front = z < 0
  const blendToScreen = front ? clamp01((z - nose) / (cowl - nose)) : clamp01((tail - z) / (tail - hatch))
  const bend = (front ? -.186 : .153) * (1 - u * u) * blendToScreen ** 2
  const ridge = step(nose, -1.94, z) * step(-.41, -.84, z)
  // Radiator extraction ramp with two stiffening swages alongside it.
  const exit = step(-1.862, -1.738, z) * step(-1.035, -1.70, z)
  const cut = step(.344, .244, Math.abs(x) - .055 * (z + 1.74)) * exit
  const y = mix(row[1], row[2], u * u) +
    ridge * (.014 * bell(Math.abs(x) - .396 - .036 * (z + 1.8), .056) -
             .011 * bell(Math.abs(x) - .547, .105)) - cut * .083
  return [x, y + lift, wrap(row, x) + bend]
}

// The last control point is directly below the third one. This rolls the
// highlight from the horizontal shoulder down the vertical cheek.
function shoulder(s, z, t, lift = 0) {
  const row = station(z), [, , sill, peak, belt, width] = row
  const x = bezier(rail, mix(rail, width, .44), width, width, t)
  const y = bezier(sill, peak + .004, peak + .004, belt, t)
  return [s * (x + lift * t), y + lift * (1 - t), wrap(row, x)]
}

const low = (z) => .254 + .139 * step(-.72, .955, z)
const high = (z) => .684 + .039 * step(-.98, .73, z)
const throat = (v) => -.987 + .056 * (1 - v) + .266 * (1 - v) ** 2
const sillTop = (z) => low(z) - .044
const sillBack = (v) => .684 - .116 * v ** 1.5
const sillRim = (z) => .111 + .273 * step(.560, .813, z)
function sideWidth(z, y, edge) {
  const [, , , , belt, width] = station(z)
  const v = clamp01((y - low(z)) / (high(z) - low(z)))
  const inset = step(throat(v) - .018, throat(v) + .145, z) * step(.813, .30, z)
  const lip = step(.002, .105, v) * step(1.015, .912, v)
  const scoop = (.051 + .070 * step(-.48, -.84, z)) * inset * lip
  const sill = (1.001 - width) * step(.57, .16, y)
  const waist = .012 * Math.sin(clamp01((belt - y) / (belt - floor)) * pi)
  const h = clamp01((y - .123) / (sillTop(z) - .123))
  const pipe = .053 * step(-.28, .024, z) * step(sillBack(h), sillBack(h) - .060, z) *
    step(0, .206, h) * step(1, .811, h)
  return width + (sill - waist - scoop - pipe) * step(0, .068, edge)
}

// The rocker and outlet turn sharply into the door skin. Project the panel
// gaps and vent trim onto the same two triangles used by each builder cell.
function doorPanel(b, paint, start, end) {
  const rows = span(92, (u) => {
    const z = mix(start, end, u), upper = high(z), lower = low(z)
    const levels = [floor, .111, .123, ...span(4, (t) => mix(.143, sillTop(z), t)),
      lower - .015, lower, lower + .012, lower + .026, lower + .046,
      ...span(7, (t) => mix(lower + .071, upper - .056, t)),
      upper - .029, upper - .013, upper, upper + .009, upper + .019, station(z)[4]]
    return levels.map((y) => [sideWidth(z, y, Math.min(z - start, end - z)), y, z])
  })
  for (const s of sides) {
    b.patch(rows.length - 1, rows[0].length - 1, (u, v) => {
      const [x, y, z] = sample(sample(rows, u), v)
      return [s * x, y, z]
    }, paint)
  }
  return (s, z, y, lift = 0) => {
    const col = clamp01((z - start) / (end - start)) * (rows.length - 1)
    const i = Math.min(rows.length - 2, Math.floor(col)), u = col - i
    const left = rows[i], right = rows[i + 1]
    let j = 0
    while (j < left.length - 2 && mix(left[j + 1][1], right[j + 1][1], u) < y) j++
    const a = left[j], c = left[j + 1], e = right[j], f = right[j + 1]
    const dy = y - mix(a[1], e[1], u), w = (c[1] - a[1]) * (1 - u)
    const x = mix(a[0], e[0], u) + (c[0] - a[0]) * Math.min(dy, w) / (c[1] - a[1]) +
      (f[0] - e[0]) * Math.max(0, dy - w) / (f[1] - e[1])
    return [s * (x + lift), y, z]
  }
}

function shell(b, car, paint) {
  // Shape the central panels to the actual curved foot of each screen. Leave
  // the cockpit hollow, including under the sloping rear window.
  for (const [edge, end, rows] of [[cowl, nose, 62], [hatch, tail, 26]]) {
    b.patch(42, rows, (u, v) => {
      const t = 2 * u - 1, x = t * rail
      const z = mix(edge, end, 1 - (1 - v) ** 1.45)
      return centre(x, z)
    }, paint)
  }
  // Roll the shoulder continuously over each wheel. Sample in polar angle
  // around the tyres so the last segments meet the sill vertically.
  const arches = car.axles.map((z, i) => {
    const radius = car.radii[i], gap = radius + .035
    return span(40, (u) => [archStation(z - gap * Math.cos(u * pi)), radius + gap * Math.sin(u * pi)])
  })
  const front = arches[0][0][0], back = arches[1].at(-1)[0]
  const start = arches[0].at(-1)[0], end = arches[1][0][0]
  const strips = [
    span(17, (t) => [mix(nose, front, t ** 1.55), floor]), arches[0],
    span(92, (t) => [mix(start, end, t), floor]), arches[1],
    span(21, (t) => [mix(tail, back, (1 - t) ** 1.55), floor]),
  ]
  const rows = strips.flatMap((points, i) => i ? points.slice(1) : points)
  doors(b, paint, doorPanel(b, paint, start, end))
  for (const s of sides) {
    b.patch(rows.length - 1, 11, (u, v) => shoulder(s, sample(rows, u)[0], v), paint)
    for (const [i, strip] of strips.entries()) {
      if (i === 2) continue
      const arch = i === 1 || i === 3
      const wall = (u, v, skirt = false) => {
        const [z, min] = sample(strip, u), row = station(z)
        const y = skirt ? mix(floor, .141, v) : mix(arch ? min : .141, row[4], v)
        const x = arch ? row[5] : cheekWidth(row, y)
        return [s * x, y, wrap(row, row[5])]
      }
      b.patch(strip.length - 1, 6, (u, v) => wall(u, v), paint)
      if (!arch) {
        b.patch(strip.length - 1, 2, (u, v) => wall(u, v, true), carbon)
        continue
      }
      const well = (u, d, lift) => {
        const [z, y] = sample(strip, u), a = u * pi, row = station(z)
        return [s * (row[5] + lift), y + d * Math.sin(a), wrap(row, row[5]) - d * Math.cos(a)]
      }
      const rolledEdge = (u, v) => well(u, sample([.024, .012, .005, 0, -.002], v),
        sample([-.012, .003, .008, .0095, .004], v))
      b.patch(40, 4, rolledEdge, paint)
      b.patch(40, 3, (u, v) => well(u, -.002 + .019 * v, .004 - .355 * v), black)
      b.patch(40, 1, (u, v) => {
        const [x, y, z] = well(u, .017, -.351)
        return [x, mix(y, .077, v), z]
      }, black)
      for (const [edge, [z, y]] of [strip[0], strip.at(-1)].entries()) {
        const row = station(z)
        const atDoor = i === 1 ? edge === 1 : edge === 0
        const base = atDoor ? Math.min(y - .008, sillRim(z)) : .141
        b.patch(4, 5, (u, v) => {
          const [x, , depth] = rolledEdge(edge, u)
          const bottom = row[5] - (atDoor ? 0 : .010)
          return [s * mix(bottom, s * x, v), mix(base, y, v), depth]
        }, paint)
        b.patch(1, 1, (u, v) => [s * mix(.67, row[5] - .012 * (1 - v), u), mix(floor, y, v), wrap(row, row[5])], black)
      }
    }
    bumperSeams(b, car, s)
  }
  b.box(0, .089, -.047, 1.35, .038, 3.80, black)
}

const tailRadii = [[.09, -.12], [.32, -.058], [.459, -.011], [.505, .032],
  [.566, .038], [.605, .025], [.624, .003], [.716, -.011], [.782, 0]]
function face(x, y, back, lift = 0) {
  const row = back ? profile.at(-1) : profile[0]
  const u = Math.abs(x) / row[5]
  const t = clamp01((row[4] - y) / (row[4] - floor))
  const bow = back ? section(tailRadii, y)[1] : .054 * t * t - .019 * Math.sin(t * pi)
  return [x * (1 - .012 * t * t / row[5]), y, wrap(row, x) + bow * (1 - u ** 4) + (back ? lift : -lift)]
}

// Each bumper joint starts under the lamp and finishes at a rolled arch lip.
function bumperSeams(b, car, s) {
  for (const [i, x, start, corner, end] of [[0, .826, .553, .553, .504], [1, .906, .703, .662, .626]]) {
    const back = i === 1, row = back ? profile.at(-1) : profile[0]
    const sign = back ? 1 : -1, axle = car.axles[i], r = car.radii[i]
    const gap = r + .035, z = axle + sign * (Math.sqrt(gap ** 2 - (end - r) ** 2) + .008)
    b.patch(10, 1, (u, v) => {
      const t = 1 - (1 - u) ** 2
      return face(s * mix(x, row[5], t), mix(start, corner, u) - .0035 * v, back, .002)
    }, rubber)
    b.patch(13, 1, (u, v) => {
      const depth = mix(row[0] + row[6], z, u), y = mix(corner, end, u) - .0035 * v
      const wall = station(archStation(depth))
      const width = Math.abs(depth - axle) < gap ? wall[5] : cheekWidth(wall, y)
      return [s * (width + .002), y, depth]
    }, rubber)
  }
}

// z, roof rail height, width to rail, transverse crown, windscreen wrap.
const roofLine = [
  [ cowl, .852, rail, -.003, -.186],
  [-.203, .966, .710, .014, -.158],
  [-.040, 1.067, .648, .032, -.121],
  [ .129, 1.144, .597, .042, -.086],
  [ .270, 1.174, .582, .046, -.055],
  [ .482, 1.190, .577, .048, -.012],
  [ .668, 1.185, .584, .047, .017],
  [ .801, 1.167, .598, .046, .044],
  [ .993, 1.118, .637, .046, .087],
  [1.216, 1.040, .682, .037, .127],
  [1.433, .949, .733, .020, .151],
  [hatch, .894, rail, .010, .153],
]
function roof(u, z, lift = 0) {
  const [, y, w, crown, bend] = section(roofLine, z), k = 1 - u * u
  return [u * w, y + crown * k + lift, z + bend * k + station(z)[6] * sweep(u * w / station(z)[5], true)]
}

function flank(s, z, v, lift = 0) {
  const foot = centre(s * rail, z), peak = roof(s, z)
  const p = blend(foot, peak, v)
  p[0] += s * (lift + .019 * Math.sin(pi * v) * Math.min(1, (peak[1] - foot[1]) * 5))
  return p
}

// Orthographic side-window outline. Values are fractions of the distance
// between the belt and roof, so the opening follows both curves exactly.
const sideGlass = [
  [-.171, .053, .071], [-.126, .053, .218], [-.070, .044, .415], [.026, .038, .632],
  [ .152, .032, .782], [ .286, .027, .839], [ .495, .024, .859], [.740, .027, .852],
  [ .894, .050, .847], [1.052, .141, .817], [1.182, .267, .732], [1.235, .388, .637],
  [1.25, .519, .528],
]
function windowPoint(s, z, t, lift = 0) {
  const [, lower, upper] = section(sideGlass, z)
  // The door's B-pillar leans rearward, just ahead of the filler couplings.
  const skew = .105 * bell(z - .741, .220) * (t - .5)
  return flank(s, z + skew, mix(lower, upper, t), lift)
}

function windows(b, paint) {
  const front = .124, rear = .847
  for (const [a, c, mat] of [[cowl, front, glass], [front, rear, piano], [rear, hatch, glass]]) {
    b.patch(32, 18, (u, v) => roof(2 * u - 1, mix(a, c, v)), mat)
    if (mat === glass) {
      for (const s of sides)
        b.patch(2, 18, (u, v) => roof(s * (.920 + .080 * u), mix(a, c, v), .003), black)
      for (const z of [a, c])
        b.patch(32, 2, (u, v) => roof(2 * u - 1, z + (z === a ? 1 : -1) * (z === front || z === rear ? .100 : .030) * v, .003), black)
    }
  }
  for (const s of sides) {
    for (const [tip, edge] of [[cowl, -.171], [hatch, 1.25]])
      wedge(b, 7, (v, r) => flank(s, mix(tip, edge, r), v), paint)
    for (const [a, c, mat, n] of [[-.171, .741, glass, 29], [.741, 1.25, carbon, 19]]) {
      const window = (u, v, lift) => windowPoint(s, mix(a, c, u), v, lift)
      b.patch(n, 7, (u, v) => window(u, v, 0), mat)
      for (const edge of [0, 1]) {
        b.patch(n, 4, (u, v) => {
          const z = mix(a, c, u)
          const dz = .105 * bell(z - .741, .220) * (edge - .5)
          const h = section(sideGlass, z)[edge + 1]
          return flank(s, z + dz * (1 - v), mix(h, edge, v))
        }, paint)
        b.patch(n, 1, (u, v) => window(u, mix(edge, 1 - edge, .06 * v), .003), black)
      }
    }
    b.patch(2, 10, (u, v) => windowPoint(s, .712 + .043 * u, v, .004), rubber)
    b.patch(2, 10, (u, v) => windowPoint(s, .722 + .020 * u, v, .005), carbon)

    // Paired vents along each edge of the rear screen.
    for (const z of [1.124, 1.293]) {
      const slot = (u, r, lift) => {
        const a = 2 * pi * u
        return roof(s * (.838 + .021 * r * Math.cos(a)), z + .073 * r * Math.sin(a), lift)
      }
      disk(b, 6, (u, v) => slot(u, v, .004), black)
      b.patch(24, 1, (u, v) => slot(u, .895 + .105 * v, .005), gunmetal)
    }

    // Flush quarter-panel refuelling ports with recessed push valves.
    const sockets = s < 0 ? [.919, 1.065] : [.982]
    for (const z of sockets) {
      const port = (u, r, lift) => {
        const a = u * 2 * pi, dz = r * .073 * Math.cos(a), dy = r * .069 * Math.sin(a)
        return flank(s, z + dz, .488 + 3.78 * (dy + dz * .205), lift)
      }
      disk(b, 6, (u, v) => port(u, .56 * v, .006), black)
      for (const [start, end, lift, mat] of [[.56, .67, .010, gunmetal],
        [.67, .84, .008, black], [.84, 1, .011, steel]])
        b.patch(20, 1, (u, v) => port(u, mix(start, end, v), lift), mat)
      for (let i = 0; i < 6; i++)
        b.oval(...port(i / 6, .915, .011), .003, .004, .004, black, null, 5)
    }
  }
  const wiper = (u, v) => roof(mix(-.855, .432, u), cowl + .051 + v * .021 + .023 * Math.sin(pi * u), .011)
  b.patch(25, 1, wiper, rubber)
  b.rod(roof(.42, cowl + .011, .018), wiper(.42, 1), .008, black, .006)
  b.rod(roof(.42, cowl + .011, .018), wiper(.46, 0), .006, rubber, .004)
  b.oval(...roof(0, .74, .005), .027, .015, .040, rubber, null, 10)
  b.rod(roof(0, .745, .010), [0, 1.347, .780], .004, black, .0015, 6)
  const [x, y, z] = roof(0, .937, .005)
  b.oval(x, y, z, .026, .018, .039, piano, null, 10)
  b.ring(x, y, z + .036, .010, .002, gunmetal, null, 12)
  b.oval(x, y, z + .038, .009, .009, .004, [.014, .038, .072, 27], null, 8)
  // The rescue hatch sits in the black roof.
  for (const s of sides) {
    b.patch(27, 1, (u, v) => roof(s * (.776 + .008 * v), .23 + u * .501, .002), rubber)
    b.patch(27, 1, (u, v) => roof((u - .5) * 1.552, .4805 + s * (.2505 + .005 * v), .002), rubber)
  }
}

function mirrors(b) {
  for (const s of sides) {
    const foot = flank(s, -.154, .086)
    b.oval(...foot, .021, .034, .068, rubber, null, 12)
    b.rod(foot, [s * .91, .923, -.083], .019, piano, .013)
    b.rod([s * .91, .923, -.083], [s * .984, .937, -.074], .016, piano, .022)
    const mirror = (u, r, z) => {
      const a = u * 2 * pi, x = r * Math.cos(a), y = r * Math.sin(a)
      return [s * (1.004 + .135 * x), .969 + .056 * y * (1 - .18 * x), -.067 + z + .041 * x]
    }
    disk(b, 14, (u, v) => mirror(u, Math.sin(v * pi / 2), -.112 * Math.cos(v * pi / 2)), piano)
    b.patch(24, 2, (u, v) => mirror(u, 1 - .11 * v * v, .036 * v), carbon)
    disk(b, 8, (u, v) => mirror(u, .895 * v, .039 - .005 * v ** 2), [.175, .225, .263, 27])
  }
}

// Helmet sections are measured up from the base. The chin bar extends
// forward beyond the smoked visor, which sits below a narrow peak.
const helmet = [
  [.875, .072, .142, .385], [.887, .106, .156, .379], [.911, .124, .161, .377],
  [.953, .130, .157, .386], [1.035, .131, .154, .395], [1.070, .123, .146, .397],
  [1.103, .106, .129, .399], [1.132, .073, .082, .398], [1.149, .005, .006, .395],
]
function driver(b, x, paint) {
  const shell = (a, y, d = 0) => {
    const [, w, l, z] = section(helmet, y)
    return [x + (w + d) * Math.sin(a), y, z - (l + d) * Math.cos(a)]
  }
  const porcelain = [.303, .336, .381, 27]
  b.patch(24, 14, (u, v) => shell(2 * pi * u, mix(.875, 1.149, v)), porcelain)
  for (const [bottom, top, mat] of [[.893, .913, rubber], [.916, .929, paint], [1.065, 1.105, paint]]) {
    b.patch(24, 2, (u, v) => shell(2 * pi * u, mix(bottom, top, v) + .008 * Math.cos(2 * pi * u), .002), mat)
  }
  const visor = (u, v, d) => {
    const t = 2 * u - 1
    return shell(t * 1.612, mix(.961 + .027 * t * t, 1.053 - .009 * t * t, v), d)
  }
  b.patch(21, 6, (u, v) => visor(u, v, .004), black)
  b.patch(21, 5, (u, v) => visor(u, .113 + .773 * v, .007), [.049, .022, .007, 27])
  b.patch(21, 1, (u, v) => visor(u, .897 + .096 * v, .010), rubber)
  for (const s of sides) {
    b.oval(...shell(1.544 * s, 1.011, .006), .005, .017, .017, rubber, null, 8)
    b.oval(...shell(1.544 * s, 1.011, .011), .003, .007, .007, steel, null, 6)
    b.patch(8, 2, (u, v) => shell(s * (.09 + .408 * u), .925 + .012 * v + .011 * u, .004), black)
  }
  // Side net between the seat and centre console.
  const strap = (u, v) => [-.103, .791 + .299 * v * (.672 + .328 * u), -.044 + .825 * u]
  for (let i = 0; i <= 3; i++)
    b.patch(1, 1, (u, v) => strap(u, .306 * i + .081 * v), black)
  for (let i = 0; i <= 6; i++)
    b.patch(1, 1, (u, v) => strap(.160 * i + .028 * u, v), rubber)
}

function cockpit(b, paint) {
  windows(b, paint)
  mirrors(b)
  const cage = [.089, .099, .11, 24]
  b.box(0, .408, .495, 1.50, .513, 1.934, black)
  b.box(0, .717, 1.171, 1.444, .24, .720, rubber)
  b.box(0, .732, -.323, 1.447, .173, .433, rubber)
  b.oval(-.33, .801, -.163, .248, .110, .201, carbon, null, 12)
  b.box(0, .726, .117, .247, .145, .523, carbon, 0, [.147, 0, 0])
  for (const s of sides) {
    b.box(s * .739, .727, .505, .032, .233, 1.932, rubber)
    b.patch(19, 2, (u, v) => {
      const z = mix(-.269, 1.091, u)
      const p = flank(s, z, .022)
      p[0] -= s * v * .092
      return p
    }, black)
    b.patch(15, 2, (u, v) => {
      const z = mix(-.108, .946, u)
      const p = flank(s, z, .869)
      p[0] -= s * v * .108
      return p
    }, rubber)
    b.rod([s * .681, .729, .795], [s * .534, 1.131, .796], .021, cage)
    b.rod([s * .534, 1.131, .796], [s * .534, 1.105, .118], .021, cage)
    b.rod([s * .534, 1.105, .118], [s * .678, .813, -.309], .021, cage)
    b.rod([s * .529, 1.108, .786], [-s * .596, .750, .789], .018, cage)
    b.rod([s * .499, 1.106, .803], [s * .61, .766, 1.531], .018, cage)
    b.rod([s * .516, 1.109, .811], [-s * .593, .793, 1.385], .015, cage)
  }
  b.rod([-.543, 1.133, .797], [.543, 1.133, .797], .022, cage)
  b.rod([-.534, 1.106, .119], [.534, 1.106, .119], .021, cage)
  // Carbon bucket, driver, head restraint, reflective visor and harness.
  const left = -.339
  b.box(left, .874, .581, .413, .491, .091, carbon, 0, [-.143, 0, 0])
  b.oval(left, .786, .370, .183, .216, .109, rubber, null, 12)
  driver(b, left, paint)
  b.box(left, .847, .038, .236, .097, .032, carbon, 0, [-.207, 0, 0])
  for (const s of sides) {
    b.oval(left + s * .158, .997, .50, .038, .097, .148, rubber, null, 10)
    b.rod([left + s * .089, .922, .360], [left + s * .057, .697, .273], .022, red, .017)
    b.rod([left + s * .139, .830, .362], [left + s * .183, .716, .197], .054, rubber, .042)
    b.rod([left + s * .183, .716, .197], [left + s * .124, .844, .039], .045, rubber, .036)
    b.oval(left + s * .117, .850, .037, .034, .055, .029, black, null, 8)
  }
}

function doors(b, paint, door) {
  for (const s of sides) {
    // The outlet turns in behind the front tyre and discharges along the door.
    const outlet = (u, v, lift) => {
      const t = .078 + .875 * v
      const z = throat(t) + u * (.108 + .011 * Math.sin(pi * v))
      return door(s, z, mix(low(z), high(z), t), lift)
    }
    b.patch(9, 26, (u, v) => outlet(u, v, .005), mesh)
    b.patch(2, 26, (u, v) => outlet(.13 * u, v, .008), black)
    b.patch(18, 1, (u, v) => {
      const z = mix(-.983, -.480, u)
      return door(s, z, high(z) - .017 + v * .008, .005)
    }, black)

    // Panel reveals cross the upper shoulder, then turn down around the
    // scalloped door. Follow the sill's rising crease at the bottom.
    for (const [a, z, y] of [[-.363, -.480, .343], [.684, .748, .515]]) {
      b.patch(13, 1, (u, v) => shoulder(s, mix(a, z, u) + (v - .5) * .005, u, .002), rubber)
      b.patch(20, 1, (u, v) => {
        const top = station(z)[4]
        return door(s, z + (z > 0 ? -.032 : -.007) * u ** 3 + (v - .5) * .005, mix(top, y, u), .003)
      }, rubber)
    }
    b.patch(60, 1, (u, v) => {
      const z = mix(-.459, .569, u)
      return door(s, z, low(z) + .053 + (v - .5) * .0055, .004)
    }, rubber)
    for (const [z, r, start] of [[-.459, -.028, .343], [.569, .147, .515]])
      b.patch(12, 1, (u, v) => door(s, z + (r + Math.sign(r) * (v - .5) * .005) * Math.sin(pi / 2 * u),
        mix(start, low(z) + .053 - (v - .5) * .0055, Math.cos(pi / 2 * u)), .004), rubber)

    // On the orange car the door graphics follow the rising lower crease.
    if (paint === orange) {
      const ink = (z, h) => door(s, z, mix(low(z) + .080, high(z) - .072, h), .003)
      b.patch(36, 4, (u, v) => ink(mix(-.455, .572 + .097 * v, u), (.296 - .178 * u) * v), rubber)
      b.patch(28, 1, (u, v) => ink(mix(-.455, .253 - .012 * v, u), .36 + .062 * v), rubber)
      b.patch(42, 1, (u, v) => ink(mix(-.455, .668, u), .505 + .058 * v), rubber)
      for (const [start, width] of [[-.452, .041], [-.210, .032], [-.064, .023], [.036, .015]]) {
        b.patch(3, 5, (u, v) => ink(start + .066 * (1 - v) + width * u, .563 + .399 * v), rubber)
        b.patch(4, 1, (u, v) => ink(start + 3.2 * width * u, .962 + .038 * v), rubber)
      }
      b.patch(21, 4, (u, v) => ink(mix(.166 - .042 * v, .648 + .025 * v, u), .658 + .247 * v), rubber)
    }

    // A flush painted pull with a finger recess beneath it.
    const pull = (u, r, lift) => shoulder(s, .502 + Math.cos(2 * pi * u) * .098 * r,
      .774 + Math.sin(2 * pi * u) * .152 * r, lift)
    disk(b, 6, (u, v) => pull(u, v, .005), rubber)
    b.patch(24, 2, (u, v) => pull(u, .85 + v * .15, .006), paint)
    b.patch(15, 5, (u, v) => shoulder(s, .402 + .201 * u, .698 + .108 * v,
      .006 + .021 * Math.sin(pi * u) + .006 * Math.sin(pi * v)), paint)

    // Carbon rocker and the kick up to the rear brake inlet.
    b.patch(28, 4, (u, v) => {
      const z = mix(-1.055, .8075, u), y = mix(.067, sillRim(z), v)
      const [x] = door(s, z, y)
      return [s * mix(1.019, Math.abs(x) + .004, v ** 3), y, z]
    }, carbon)
    b.patch(3, 1, (u, v) => [s * mix(.65, 1.019, u), .067, mix(-1.055, .8075, v)], black)
    for (const z of [-1.055, .8075]) {
      b.patch(2, 3, (u, v) => [s * mix(.67, 1.019 - .018 * v, u), mix(.067, sillRim(z), v), z], black)
    }
    for (let i = 0; i < 6; i++) {
      const vent = (u, v, lift) => {
        const z = -.585 + .089 * i - .071 * v + (i === 5 ? .118 : .060) * u
        return door(s, z, mix(.130, sillTop(z), v), lift)
      }
      b.patch(2, 4, (u, v) => vent(-.102 + .108 * u, v, .001 + .004 * u), paint)
      b.patch(4, 4, (u, v) => vent(u, v, .004), mesh)
      b.patch(1, 4, (u, v) => vent(.825 + .175 * u, v, .004 + .009 * u), carbon)
      b.patch(2, 4, (u, v) => vent(1 + .098 * u, v, .013 - .012 * u), paint)
    }
    b.patch(11, 12, (u, v) => {
      const z = mix(sillBack(v) - .1, sillBack(v) - .019, u)
      return door(s, z, mix(.131, sillTop(z) - .009, v), .006)
    }, mesh)

    // Rolled, heat-stained pipe end. The outboard side is slash cut.
    const pipe = (u, r, x) => {
      const a = 2 * pi * u, z = .114 + r * .080 * Math.cos(a)
      return [s * (x - (z - .114) * .13), .191 + r * .047 * Math.sin(a) + .092 * (z - .114), z]
    }
    b.patch(24, 3, (u, v) => pipe(u, 1 + .21 * v, .978 - .049 * v), black)
    b.patch(24, 3, (u, v) => pipe(u, .84 + .16 * v, .981 - .007 * v), [.235, .168, .091, 24])
    b.patch(24, 2, (u, v) => pipe(u, .785 + .074 * v, .983), steel)
    b.patch(24, 2, (u, v) => pipe(u, .786, .983 - .022 * v), gunmetal)
    disk(b, 6, (u, v) => pipe(u, v * .791, .962), black)
  }
}

// A small jewelled star. Each blade has a raised central facet and a dark
// reverse bevel. The normal points along the badge axis in the YZ plane.
function star(b, base, r, ny, nz) {
  const local = (x, y, d) => [base[0] + x * r, base[1] + r * (y * Math.abs(nz) + d * ny),
    base[2] + r * (d * nz - y * Math.sign(nz) * ny)]
  const circle = (u, radius, depth) => local(radius * Math.sin(2 * pi * u), radius * Math.cos(2 * pi * u), depth)
  const n = r > .08 ? 40 : 24
  disk(b, n / 4, (u, v) => circle(u, v, -.046), piano)
  b.patch(n, 1, (u, v) => circle(u, 1, mix(-.14, .016, v)), gunmetal)
  b.patch(n, 1, (u, v) => circle(u, .912, mix(-.046, .016, v)), gunmetal)
  if (r > .08) b.patch(n, 2, (u, v) => circle(u, 1 - .155 * v, -.14 - .920 * v), rubber)
  b.patch(n, 3, (u, v) => circle(u, .912 + .088 * v, .016 + .022 * Math.sin(pi * v)), steel)
  for (let i = 0; i < 3; i++) {
    const a = i * 2 * pi / 3, x = Math.sin(a), y = Math.cos(a)
    for (const sign of sides) {
      wedge(b, 1, (v, t) => {
        const d = mix(.95, .008 + .075 * v, t), width = sign * .147 * v * t
        return local(x * d - y * width, y * d + x * width, .034 + .064 * t - .069 * v * t)
      }, sign < 0 ? steel : [.326, .352, .394, 24])
    }
  }
}

const grille = [
  [0, 0, .529], [.135, .245, .523], [.225, .382, .502], [.310, .470, .459],
  [.398, .562, .374], [.479, .634, .283], [.534, .655, .221],
  [.592, .640, .168], [.685, .551, .131], [.800, .372, .119], [1, 0, .115],
]
const frontPoint = (x, y, lift) => face(x, y, false, lift)
function panamericana(b, paint) {
  // Build outwards from the opening into the rolled bumper. The mesh sits
  // behind the lip, with enough room for both the vane depth and its shadow.
  const width = profile[0][5]
  for (const s of sides) {
    const perimeter = [
      ...span(20, (t) => [width * Math.sin(t * pi / 2), .553]),
      ...span(12, (t) => [width, mix(.553, floor, t)]).slice(1),
      ...span(20, (t) => [width * Math.cos(t * pi / 2), floor]).slice(1),
    ]
    const mouth = (u, v, lift) => {
      const [, x, y] = section(grille, u)
      return frontPoint(s * x * v, mix(.327, y, v), lift)
    }
    b.patch(52, 12, (u, v) => {
      const [, x, y] = section(grille, u), [ex, ey] = sample(perimeter, u)
      return frontPoint(s * mix(x, ex, v), mix(y, ey, v), .005 * (1 - v) ** 4)
    }, paint)
    b.patch(52, 3, (u, v) => mouth(u, 1 - .022 * v, .005 - .012 * v * v), paint)
    b.patch(52, 1, (u, v) => mouth(u, .978 - .042 * v, -.007 - .084 * v), rubber)
    b.patch(26, 10, (u, v) => frontPoint(s * .67 * u, .110 + v * .425, -.091), mesh)
  }

  const upper = grille.slice(0, 7).map(([, x, y]) => [x, y])
  for (let i = -7; i <= 7; i++) {
    const x = .0815 * i
    const vane = (u, v, lift = 0) => {
      const X = x * (1.014 - .044 * v) + u
      const y = mix(.211, section(upper, Math.abs(x * .97))[1] - .004, v)
      return frontPoint(X, y, -.015 + .022 * Math.sin(pi * v) + lift)
    }
    for (const s of sides) {
      b.patch(1, 9, (u, v) => vane(s * (.005 + .009 * u), v, -.083 * u), rubber)
    }
    b.patch(2, 9, (u, v) => vane((u - .5) * .012, v, .002 * Math.sin(pi * u)), steel)
  }
  b.patch(47, 3, (u, v) => frontPoint((u - .5) * 1.291, .206 + .012 * v, -.053 * v), carbon)
  for (const s of sides) {
    b.patch(2, 4, (u, v) => frontPoint(s * (.323 + .021 * u), .117 + v * .096, -.024), rubber)
    for (let i = 0; i < 4; i++)
      b.patch(18, 1, (u, v) => frontPoint(s * u * (.46 + i * .049), .14 + i * .016 + .004 * v, -.046), gunmetal)
  }
  star(b, [0, .366, -2.273], .127, 0, -1)
  star(b, centre(0, -2.166, .004), .039, .890, -.456)
  b.ring(-.511, .371, -2.203, .033, .006, red, [1.50, -.36, 0], 20)
  b.rod([-.511, .373, -2.171], [-.509, .371, -2.074], .008, red)
}

// Convert the distance around a lamp from the vertical bumper skin to the
// bonnet and then onto the fender. This is also the datum for the optics.
const lensHeights = profile.slice(0, 7).map(([z, , y]) => [y, z])
function headlight(s, x, h, lift = 0) {
  if (h <= .553) return frontPoint(s * x, h, lift)
  const z = section(lensHeights, h)[1]
  let p
  if (x <= rail) p = centre(s * x, z)
  else {
    const w = station(z)[5]
    let a = 0, c = 1
    for (let i = 0; i < 10; i++) {
      const t = (a + c) / 2
      if (bezier(rail, mix(rail, w, .44), w, w, t) < x) a = t
      else c = t
    }
    p = shoulder(s, z, (a + c) / 2)
  }
  const theta = 1.22 * step(0, .114, h - .553)
  p[1] += lift * Math.sin(theta)
  p[2] -= lift * Math.cos(theta)
  return p
}

const optic = [
  [0, .546, .477, .490], [.050, .552, .454, .516], [.125, .571, .438, .536],
  [.325, .648, .443, .582], [.554, .735, .464, .631], [.761, .819, .523, .677],
  [.905, .883, .613, .708], [.976, .907, .677, .728], [1, .913, .707, .718],
]
const running = [1.10, 1.27, 1.51, 5]
function lamps(b, s) {
  const lamp = (u, v, d) => {
    const [, x, bottom, top] = section(optic, u)
    return headlight(s, x, mix(bottom, top, v), d + .005 * Math.sin(v * pi) * Math.sin(u * pi))
  }
  b.patch(33, 14, (u, v) => lamp(u, v, .008), piano)
  for (const edge of [0, 1]) {
    b.patch(33, 2, (u, v) => lamp(u, edge, .001 + .008 * v), rubber)
    b.patch(33, 1, (u, v) => lamp(u, mix(edge, 1 - edge, .040 * v), .010), black)
  }
  // Individually stepped projectors, with dark masks between the reflectors.
  for (let i = 0; i < 4; i++) {
    const cell = (u, v, d = 0) => lamp(.229 + .149 * i + .132 * u + .044 * v,
      .312 + v * (.386 - .016 * i), .012 + d)
    b.patch(3, 5, (u, v) => cell(u, v), gunmetal)
    b.patch(1, 5, (u, v) => cell(.758 + .203 * u, v, .002), steel)
    b.patch(3, 1, (u, v) => cell(u, .044 + .095 * v, .003), steel)
    b.patch(4, 4, (u, v) => cell(.118 + .511 * u, .20 + .674 * v, .004), [.014, .023, .04, 27])
    b.patch(1, 5, (u, v) => cell(.174 + .156 * u, .282 + .542 * v, .006), [.477, .584, .685, 5])
  }
  // Hooked light guide with a thin chrome return below the optics.
  b.patch(26, 2, (u, v) => lamp(.065 + .826 * u, .755 + .115 * v, .020), running)
  b.patch(17, 1, (u, v) => lamp(.067 + .537 * u, .235 + .074 * v, .019), running)
  b.patch(10, 2, (u, v) => {
    const a = mix(-pi / 2, pi / 2, u)
    return lamp(.072 - (.028 + .020 * v) * Math.cos(a), .528 + (.237 + .071 * v) * Math.sin(a), .020)
  }, running)
  b.patch(18, 1, (u, v) => lamp(.115 + .566 * u, .14 + .019 * v, .014), gunmetal)

  // Optional endurance lamps occupy the lower pockets in the Evo bumper.
  const aux = (u, v, d) => frontPoint(s * (.685 + .175 * u + .064 * (1 - v)), .172 + .207 * v, d)
  const pocket = (u, v, d) => {
    const x = (u - .5) * 2
    const h = Math.pow(1 - .987 * Math.abs(x) ** 5, .2)
    return aux(u, .5 + (v - .5) * h, d)
  }
  b.patch(15, 7, (u, v) => pocket(u, v, .007), piano)
  for (const edge of [0, 1])
    b.patch(15, 2, (u, v) => pocket(u, edge, v * .007), rubber)
  for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) {
    const cell = (u, v, d) => aux(.101 + .385 * i + .326 * u + .087 * v, .084 + j * .287 + .244 * v, d)
    b.patch(5, 3, (u, v) => cell(u, v, .009 + .007 * Math.abs(u - .5)), gunmetal)
    b.patch(4, 1, (u, v) => cell(u, .076 + .214 * v, .014), steel)
    b.patch(2, 2, (u, v) => cell(.822 + .149 * u, v, .016), steel)
    b.patch(3, 3, (u, v) => cell(.157 + .514 * u, .324 + .479 * v, .015), [.101, .15, .201, 27])
    b.patch(2, 1, (u, v) => cell(.228 + .362 * u, .439 + .252 * v, .017), [.64, .75, .83, 5])
  }
}

function splitter(b, car) {
  const edge = (u, v) => {
    const t = Math.sin(pi * (u - .5))
    return [t * (car.width / 2 - .003 * v), .054 + v * .039, -car.length / 2 + .554 * sweep(t, false)]
  }
  b.patch(58, 4, (u, v) => edge(u, v), carbon)
  for (const line of [0, 1])
    b.patch(58, 2, (u, v) => {
      const [x, y, z] = edge(u, line)
      return [x, y, mix(z, -1.808, v)]
    }, carbon)
  for (const s of sides) {
    const flic = (u, v, lift = 0) => {
      const x = mix(.628, profile[0][5], u), y = .126 + .152 * u ** 4
      const p = frontPoint(s * x, y, .002)
      const curve = Math.sin(u * pi)
      p[0] += s * (.064 * v * curve + .014 * u * v + .003 * u ** 16)
      p[1] += lift + (.012 - .042 * curve) * v
      p[2] += .006 * u ** 16 - .085 * curve * v
      return p
    }
    b.patch(20, 3, (u, v) => flic(u, v), carbon)
    b.patch(20, 1, (u, v) => flic(u, 1, -.007 * v), rubber)
    b.patch(20, 1, (u, v) => {
      const point = flic(u, 0)
      point[1] = mix(.084, point[1], v)
      return point
    }, carbon)
  }
}

const tailPoint = (x, y, lift) => face(x, y, true, lift)
function badge(b, point, mat) {
  // The narrow bars and the word share one baseline.
  for (let i = 0; i < 5; i++)
    b.patch(1, 1, (u, v) => point(.052 * i + u * (.044 - .004 * i) + .049 * v, v), mat)
  decal(b, 'AMG', (u, v) => point(.27 + .691 * u + .039 * v, v), mat)
}

function taillights(b, s, led) {
  const shape = [
    [0, .310, .630, .637], [.078, .339, .615, .675], [.164, .385, .611, .707],
    [.394, .566, .627, .716], [.663, .751, .644, .730], [.836, .864, .669, .742],
    [.959, .927, .695, .748], [1, .945, .731, .745],
  ]
  const lens = (u, v, d) => {
    const [, x, lower, upper] = section(shape, u)
    return tailPoint(s * x, mix(lower, upper, v), d + .008 * Math.sin(pi * v) * Math.sin(pi * u))
  }
  b.patch(32, 9, (u, v) => lens(u, v, .008), piano)
  for (const edge of [0, 1]) {
    b.patch(32, 2, (u, v) => lens(u, edge, .001 + v * .008), rubber)
    b.patch(32, 1, (u, v) => lens(u, mix(edge, 1 - edge, v * .053), .010), black)
  }
  const lensRed = [.178, .002, .004, 27], stop = [2.28, .012, .008, led]
  // Discrete facets above the light guide and a pale outer indicator.
  b.patch(28, 4, (u, v) => lens(.04 + .900 * u, .15 + .738 * v, .011), lensRed)
  b.patch(25, 3, (u, v) => lens(.08 + .754 * u, .417 + .337 * v, .013), piano)
  for (let i = 0; i < 18; i++) {
    const facet = (u, v, d) => lens(.112 + i * .0378 + .026 * u + .018 * v, .445 + .246 * v, d)
    b.patch(2, 1, (u, v) => facet(u, v, .016), [.116, .025, .030, 24])
    b.patch(1, 1, (u, v) => facet(.72 * u, .05 + .86 * v, .017), [.59, .002, .002, led])
  }
  b.patch(30, 2, (u, v) => lens(.058 + .740 * u, .177 + .212 * v + .110 * u ** 7, .018), stop)
  b.patch(30, 1, (u, v) => lens(.102 + .754 * u, .762 + .124 * v, .016), [.98, .003, .003, led])
  b.patch(7, 3, (u, v) => lens(.788 + .11 * u + .032 * v, .228 + .482 * v, .017), gunmetal)
  b.patch(7, 1, (u, v) => lens(.811 + .078 * u + .032 * v, .381 + .085 * v, .020), steel)
}

const apronY = (x) => .392 - .125 * step(.560, .792, Math.abs(x))
const apronEnd = (x) => {
  const p = tailPoint(x, apronY(x))
  p[2] += .034
  return p
}
const apron = (x, v) => {
  const p = blend(tailPoint(x, .493), apronEnd(x), v)
  p[2] += .011 * Math.sin(pi * v)
  return p
}
const rampY = (x) => .279 - .131 * step(.504, .746, Math.abs(x))
const rampZ = (x) => 2.227 - .057 * (x / .8) ** 2 - .186 * step(.578, .811, Math.abs(x))
function lip(x, v) {
  const p = blend([x, rampY(x) + .017, rampZ(x) - .010], apronEnd(x), v)
  p[2] -= .016 * Math.sin(pi * v)
  return p
}

function diffuser(b, paint) {
  // The diffuser floor flares out behind the axle and rises to a thin,
  // bowed carbon lip. Its strakes run right back under the gearbox.
  const ceiling = (x, t) => mix(.088, rampY(x), t * t)
  const bottom = (x, t) => [x, ceiling(x, t), mix(1.495, rampZ(x), t)]
  b.patch(56, 10, (u, v) => bottom((u - .5) * 1.625, v), carbon)
  b.patch(56, 2, (u, v) => {
    const x = (u - .5) * 1.625
    return [x, rampY(x) + .018 * v, rampZ(x) - .009 * v]
  }, rubber)
  b.patch(56, 1, (u, v) => {
    const x = (u - .5) * 1.625
    return [x, mix(.063, ceiling(x, .325), v), 1.69]
  }, black)
  for (const s of sides) {
    for (const [j, w] of [.158, .306, .473, .638].entries()) {
      const fin = (u, v, dx) => {
        const x = s * (w * (.947 + .053 * u) + dx)
        const p = bottom(x, u)
        p[1] = mix(.067 + (j < 3 ? .006 : .015) * u, p[1] + .003, v)
        p[2] -= .022 * (1 - v) ** 2
        return p
      }
      for (const edge of sides)
        b.patch(10, 2, (u, v) => fin(u, v, .005 * edge), carbon)
      b.patch(1, 2, (u, v) => fin(1, v, (u - .5) * .010), rubber)
    }
    const duct = (u, v) => lip(.811 * s * u, v)
    b.patch(30, 7, (u, v) => duct(u, v), carbon)
    b.patch(20, 5, (u, v) => {
      const p = duct(.165 + .534 * u, .101 + .641 * v)
      return [p[0], p[1], p[2] + .005]
    }, mesh)
    for (let i = 0; i < 6; i++)
      b.oval(...duct(.105 + .146 * i, .84), .006, .006, .005, gunmetal, null, 5)
  }
  b.ring(.446, .352, 2.216, .033, .006, red, [1.173, .036, 0], 24)
  b.rod([.445, .339, 2.186], [.446, .352, 2.080], .010, red)

  // Tall exits behind the rear tyres. The black inlet surfaces turn into
  // the wing-shaped lower edge of the bumper on each corner.
  for (const s of sides) {
    const cheek = (u, v) => tailPoint(s * mix(.924 - .072 * v, .958, u), mix(.493, .141, v))
    const side = (u, v) => {
      const edge = v <= .625 ? apron(.811 * s, v / .625) : lip(.811 * s, (1 - v) / .375)
      const p = blend(edge, cheek(0, v), u)
      const h = Math.sin(pi * u) * Math.sin(pi * v)
      const top = tailPoint(s * mix(.811, .924, u), .493)
      p[2] += (top[2] - mix(apron(.811 * s, 0)[2], cheek(0, 0)[2], u)) * (1 - v) - .049 * h
      p[0] -= s * .092 * h
      return p
    }
    b.patch(12, 16, side, mesh)
    b.patch(6, 8, cheek, paint)
    // Close the recess back onto the lip and the flat floor at the tyre.
    const corner = [s * .811, rampY(.811), rampZ(.811)]
    b.patch(12, 4, (u, v) => blend(side(u, 1), blend(corner, tailPoint(s * .852, floor), u), v), carbon)
    b.patch(6, 3, (u, v) => blend(cheek(u, 1), tailPoint(s * mix(.852, .958, u), floor), v), carbon)
    b.patch(6, 4, (u, v) => blend(tailPoint(s * mix(.852, .958, u), floor), [s * mix(.665, .946, u), floor, 1.583], v), black)
    wedge(b, 5, (u, v) => blend(corner, tailPoint(s * mix(.852, .958, u), floor), v), carbon)
  }
}

function rear(b, paint, led) {
  // The broad convex bumper breaks under the hatch into an undercut apron.
  b.patch(74, 20, (u, v) => tailPoint(.958 * Math.sin(pi * (u - .5)), mix(.493, .782, v)), paint)
  b.patch(52, 8, (u, v) => apron((2 * u - 1) * .811, v), paint)
  for (const s of sides) {
    taillights(b, s, led)
    b.patch(1, 12, (u, v) => tailPoint(s * (.348 + .036 * v + .005 * u), .667 + .115 * v, .003), rubber)
    b.patch(1, 22, (u, v) => centre(s * (.384 + .005 * u), mix(tail, hatch, v), .003), rubber)
    b.patch(19, 1, (u, v) => tailPoint(s * .330 * u, .607 + .004 * v, .003), black)
    // Quick-release quarter-turn hatch catches.
    const pin = (u, v, d) => tailPoint(s * (.245 + .055 * v * Math.cos(2 * pi * u)),
      .694 + .034 * v * Math.sin(2 * pi * u), d)
    disk(b, 6, (u, v) => pin(u, v, .004), rubber)
    b.patch(19, 1, (u, v) => pin(u, .34 + .049 * v, .007), gunmetal)
    b.patch(1, 1, (u, v) => tailPoint(s * (.235 + .022 * u), .685 + .010 * u + .006 * v, .008), steel)
    // The small cooling vent on the peak of the rear fender.
    b.patch(8, 3, (u, v) => shoulder(s, 1.33 + .278 * u, .190 + .191 * v * (.13 + .87 * u), .017 * u), paint)
    b.patch(8, 1, (u, v) => shoulder(s, 1.608, .190 + .191 * u, .002 + .015 * v), black)
  }
  star(b, tailPoint(0, .689, .008), .053, 0, 1)
  b.patch(20, 3, (u, v) => tailPoint((u - .5) * .294, .749 + .030 * v, .004), black)
  b.patch(20, 2, (u, v) => tailPoint((u - .5) * .266, .757 + .013 * v, .007), [.495, .002, .001, led])
  b.patch(20, 8, (u, v) => tailPoint((u - .5) * .452, .509 + .092 * v, .005), rubber)
  b.patch(20, 8, (u, v) => tailPoint((u - .5) * .434, .516 + .077 * v, .009), piano)
  for (const s of sides) b.oval(...tailPoint(.192 * s, .554, .011), .005, .005, .003, steel, null, 6)
  badge(b, (u, v) => tailPoint((u - .5) * .274, .536 + .039 * v, .014), white)
  diffuser(b, paint)
}

function wing(b, car, paint) {
  // A single inverted foil, with two swan-neck brackets and a small Gurney.
  const foil = (u, t, side) => {
    const x = (2 * u - 1) * .973, v = (1 - Math.cos(t * pi)) / 2
    const camber = .017 * Math.sin(pi * v) + .008 * x * x
    const thickness = .018 * Math.sin(pi * t) * (1.3 - .7 * v)
    return [x, 1.168 + .053 * v - camber + side * thickness, 1.948 + .388 * v + .011 * x * x]
  }
  for (const s of sides) {
    b.patch(20, 17, (u, v) => foil(u, v, s), carbon)
    const plate = (u, v, dx = 0) => {
      const t = 2 * u - 1, rounding = .013 * t ** 28
      return [s * (.973 + dx), mix(1.034 + .060 * u ** 1.62 + rounding, 1.238 - rounding, v),
        mix(1.899, car.length / 2, u)]
    }
    for (const sign of sides) {
      b.patch(21, 4, (u, v) => plate(u, v, sign * .004), sign < 0 ? carbon : paint)
      b.patch(21, 1, (u, v) => plate(u, sign < 0 ? 0 : 1, (v - .5) * .008), rubber)
      b.patch(1, 1, (u, v) => plate(sign < 0 ? 0 : 1, v, (u - .5) * .008), rubber)
    }
    badge(b, (u, v) => [.979 * s, 1.120 + .037 * v, 2.135 - .296 * (u - .5) * s], black)
    for (const t of [.165, .778]) {
      const y = 1.168 + .053 * t - .017 * Math.sin(pi * t) - .0076
      b.oval(s * .979, y, 1.958 + t * .388, .003, .005, .005, steel, null, 6)
    }
    // Bracket and its triangular lightening cut-out, in the YZ plane.
    const outer = [[.828, 1.917], [1.020, 2.045], [1.157, 1.915], [1.21, 1.902],
      [1.228, 1.924], [1.215, 2.144], [1.180, 2.182], [1.096, 2.142],
      [.934, 2.220], [.825, 2.141], [.817, 2.007], [.828, 1.917]]
    const inner = [[.866, 1.997], [.977, 2.077], [.980, 2.081], [.983, 2.085],
      [.984, 2.091], [.984, 2.097], [.982, 2.104], [.977, 2.108],
      [.904, 2.139], [.869, 2.106], [.861, 2.061], [.866, 1.997]]
    const bracket = (u, v, dx) => [s * (.401 + dx), ...blend(sample(outer, u), sample(inner, u), v)]
    for (const sign of sides) {
      b.patch(11, 1, (u, v) => bracket(u, v, .010 * sign), carbon)
      b.patch(11, 1, (u, v) => bracket(u, sign < 0 ? 0 : 1, (v - .5) * .020), rubber)
      for (const [y, z] of [[.926, 2.163], [.953, 2.151], [.985, 2.136], [1.008, 2.120], [1.187, 1.957]])
        b.oval(s * (.401 + sign * .011), y, z, .003, .008, .008, steel, null, 6)
    }
    b.patch(9, 3, (u, v) => centre(s * (.371 + .067 * v), 1.927 + .256 * u, .005), carbon)
  }
  b.patch(20, 1, (u, v) => {
    const p = foil(u, 1, 1)
    p[1] += .012 * v
    return p
  }, rubber)
}

function bonnet(b) {
  // Exit mesh follows the steep front wall of the recessed radiator ramp.
  const exit = (u, v, lift) => {
    const x = (u - .5) * 2
    const z = -1.834 + .104 * v + .023 * x ** 4
    return centre(x * (.257 + .006 * v), z, lift)
  }
  b.patch(28, 8, (u, v) => exit(u, v, .006), mesh)
  for (const edge of [0, 1]) {
    b.patch(28, 1, (u, v) => exit(u, mix(edge, 1 - edge, v * .088), .008), rubber)
    b.patch(1, 8, (u, v) => exit(mix(edge, 1 - edge, .019 * u), v, .008), rubber)
  }
  b.patch(32, 1, (u, v) => centre((2 * u - 1) * .508, -2.104 + .006 * v, .002), rubber)
  b.patch(34, 1, (u, v) => centre((2 * u - 1) * .698, -.576 + .006 * v, .002), rubber)
  for (const s of sides) {
    b.patch(49, 1, (u, v) => {
      const x = .508 + .177 * step(0, .807, u) + .014 * Math.sin(pi * u / 2)
      return centre(s * (x + .005 * v), mix(-2.10, -.578, u), .002)
    }, rubber)
    // Locks on the removable bonnet and the circular pneumatic jack port.
    for (const [x, z] of [[.470, -1.996], [.646, -.678]]) {
      const pin = (u, v, d) => centre(s * (x + .031 * v * Math.cos(2 * pi * u)),
        z + .059 * v * Math.sin(2 * pi * u), d)
      disk(b, 6, (u, v) => pin(u, v, .003), rubber)
      b.patch(18, 1, (u, v) => pin(u, .673 + .134 * v, .005), piano)
      b.patch(1, 1, (u, v) => centre(s * (x + (u - .5) * .012), z + (v - .5) * .056, .007), gunmetal)
      b.oval(...centre(s * x, z, .008), .008, .003, .008, steel, null, 8)
    }
    const jack = (u, v, d) => shoulder(s, -.737 + .044 * v * Math.cos(2 * pi * u),
      .68 + .143 * v * Math.sin(2 * pi * u), d)
    disk(b, 6, (u, v) => jack(u, v, .005), rubber)
    b.patch(20, 1, (u, v) => jack(u, .733 + .098 * v, .007), gunmetal)
    b.patch(20, 1, (u, v) => jack(u, .292 + .165 * v, .009), steel)

    const grille = (u, v, d) => centre(s * (.396 + u * .220),
      -.863 + .112 * v + .079 * u, d)
    b.patch(12, 4, (u, v) => grille(u, v, .004), mesh)
    for (const edge of [0, 1]) b.patch(12, 1, (u, v) => grille(u, edge - (edge - .5) * .084 * v, .006), rubber)

    // Each fender outlet has a recessed dark bed and six individually
    // rolled vanes. Their chord varies across the curvature of the arch.
    const gill = (u, v, d) => {
      const breadth = .42 + .58 * step(0, .255, v) - .141 * step(.84, 1, v)
      return shoulder(s, -1.798 + .552 * v + .059 * (u - .5), .347 + (u - .5) * .616 * breadth, d)
    }
    b.patch(11, 22, (u, v) => gill(u, v, .003), black)
    for (let i = 0; i < 6; i++) {
      const vane = (u, v) => {
        const height = (.010 + .009 * Math.sin(pi * u)) * v
        return gill(u, (i + .74 * v) / 6, .004 + height)
      }
      b.patch(10, 3, vane, carbon)
      b.patch(10, 1, (u, v) => blend(vane(u, 1), gill(u, (i + .75) / 6, .003), v), black)
    }
  }
}

export function amgCover(b, car, alternate) {
  cockpit(b, alternate ? orange : emerald)
}

export function amg(b, car, alternate, led) {
  const paint = alternate ? orange : emerald
  shell(b, car, paint)
  rear(b, paint, led)
  wing(b, car, paint)
  panamericana(b, paint)
  bonnet(b)
  splitter(b, car)
  for (const s of sides) lamps(b, s)
}
