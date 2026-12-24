import { bell, mix, section } from '../bodywork.js'
import { frontSuspension, rearSuspension } from '../formula.js'
import { decal, white, yellow } from '../livery.js'

const blue = [.004, .076, .423, 27], pink = [.922, .119, .412, 27]
const navy = [.004, .009, .042, 27], carbon = [1, 1, 1, 16], mesh = [1, 1, 1, 17]
const black = [.003, .004, .007, 8], rubber = [.012, .015, .02, 8]
const alloy = [.443, .509, .597, 24], steel = [.112, .128, .159, 24]
const pi = Math.PI, sides = [-1, 1]
const path = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n))
const pow = (x, power) => Math.sign(x) * Math.abs(x) ** power
const panel = (b, a, end, mat, n = 24) => b.patch(n, 1, (u, v) => (v ? end : a)(u), mat)

// Tapered survival cell. The lower surface clears the front suspension
// before dropping into the keel. Stations are [z, half width, base, top].
const tub = [
  [-2.661, .052, .179, .236],
  [-2.6, .108, .146, .324],
  [-2.36, .116, .183, .411],
  [-1.888, .138, .262, .521],
  [-1.56, .164, .237, .568],
  [-1.105, .202, .164, .641],
  [-.845, .235, .084, .683],
  [-.555, .284, .067, .706],
  [-.393, .307, .06, .71],
  [.267, .325, .058, .736],
  [.709, .34, .058, .68],
  [1.124, .257, .065, .545],
  [1.81, .173, .157, .431],
]
function cell(a, z, lift = 0) {
  const [, w, bottom, top] = section(tub, z)
  return [pow(Math.sin(a), .605) * (w + lift),
    (top + bottom) / 2 + pow(Math.cos(a), .595) * ((top - bottom) / 2 + lift), z]
}
function nose(b, paint, contrast, number) {
  b.patch(52, 72, (u, v) => cell((u - .5) * 2 * pi, mix(-2.661, -.481, v)), carbon)
  b.patch(38, 72, (u, v) => cell((u - .5) * 2.98, mix(-2.661, -.481, v), .003), paint)
  b.patch(42, 6, (u, v) => {
    const [x, y, z] = cell((u - .5) * 2 * pi, -2.661, .003)
    return [x * v, mix(.206, y, v), z - .012 * Math.sqrt(1 - v * v)]
  }, paint)
  b.patch(32, 54, (u, v) => {
    const f = u * 2 - 1
    return cell(f * (.584 + .169 * v), mix(-2.362 + .119 * f * f, -.485, v), .006)
  }, contrast)
  const label = (name, width, length, z, mat) => {
    decal(b, name, (u, v) => {
      const t = z + (v - .5) * length
      const x = (.5 - u) * width / section(tub, t)[1]
      return cell(Math.asin(pow(x, 1 / .605)), t, .01)
    }, mat)
  }
  label('Alpine A', .127, .136, -2.487, white)
  label('eni', .102, .066, -2.237, navy)
  label('MSC', .122, .078, -2.095, navy)
  label('BWT', .172, .107, -1.834, navy)
  label(number, .202, .291, -1.219, navy)
  label('ALPINE', .229, .039, -.779, navy)
  for (const z of [-2.018, -1.647, -.907])
    b.tube(path(22, u => cell((u - .5) * 2.82, z - .026 * Math.sin(pi * u), .007)), .0017, black)
  for (const [z, h] of [[-1.026, .099], [-.948, .125], [-.826, .087]]) {
    const y = section(tub, z)[3]
    b.rod([0, y, z], [0, y + h, z + .01], .004, black, .002, 6)
    b.rod([0, y + h, z + .01], [0, y + h, z - .035], .003, steel, .002, 6)
  }
  b.patch(44, 58, (u, v) => cell(.923 + (2 * pi - 1.846) * u, mix(-.481, 1.81, v)), carbon)
  b.round(0, .419, -.018, .53, .392, 1.278, .08, black, null, 1)
  panel(b, u => cell((u - .5) * 1.93, -.481), u => [(u - .5) * .449, .511, -.463], black)
  b.patch(24, 26, (u, v) => cell((u - .5) * 2.071, mix(.288, 1.784, v)), carbon)
  for (const s of sides) {
    b.patch(14, 33, (u, v) => cell(s * (.654 + .839 * u - .22 * Math.sin(pi * v)), mix(-.481, .685, v), .004), paint)
    b.tube(path(22, t => cell(s * .683, mix(-.481, .659, t), .006)), .014, rubber)
    b.rod([s * .122, .153, -2.538], [s * .098, .264, -2.344], .016, black)
  }
}

// The cooling inlet has a long upper lip and a deep undercut. Its outside
// edge curves back inboard below the shoulder, then descends to the floor.
// [z, centre, half width, centre height, height above, depth below]
const radiators = [
  [-.545, .435, .173, .551, .086, .074],
  [-.429, .464, .231, .529, .122, .118],
  [-.24, .501, .261, .529, .139, .144],
  [.116, .514, .264, .513, .158, .157],
  [.484, .495, .249, .463, .175, .159],
  [.841, .439, .222, .39, .186, .152],
  [1.105, .37, .168, .328, .174, .143],
  [1.345, .266, .125, .316, .122, .117],
  [1.531, .219, .081, .355, .079, .095],
]
function pod(s, a, z, lift = 0) {
  const [, x, w, y, high, low] = section(radiators, z)
  const t = pow(Math.sin(a), .695)
  const scoop = 1 - .393 * Math.max(0, -t) ** 1.43
  const lip = .061 * (t + .25) * bell(z + .545, .157)
  return [s * (x + (w + lift) * pow(Math.cos(a), .599) * scoop), y + ((t >= 0 ? high : low) + lift) * t, z - lip]
}
function sidepods(b, s, paint, contrast) {
  b.patch(46, 60, (u, v) => pod(s, (u - .5) * 2 * pi, mix(-.545, 1.531, v)), paint)
  b.patch(22, 38, (u, v) => pod(s, -2.695 + 1.871 * u, mix(-.545, 1.531, v), .003), carbon)
  b.patch(44, 6, (u, v) => {
    const [x, y, z] = pod(s, u * 2 * pi, -.545)
    return [mix(s * .436, x, v), mix(.549, y, v), z + .089 * (1 - v)]
  }, black)
  b.tube(path(36, u => pod(s, u * 2 * pi, -.545)), .009, navy, false, 40)
  b.rod([s * .293, .49, -.474], [s * .319, .623, -.58], .009, black)
  b.rod([s * .567, .487, -.474], [s * .58, .604, -.58], .007, black)
  b.patch(26, 10, (u, v) => {
    const z = .147 + u * 1.148
    const [x, y] = pod(s, -.926, z)
    return [mix(x, s * .148, v), mix(y, .138, v) - .049 * Math.sin(pi * v), z]
  }, carbon)
  b.patch(22, 24, (u, v) => pod(s, .784 + u * 1.366, .557 + v * .58, .004), navy)
  for (let k = 0; k < 8; k++) b.patch(16, 2, (u, v) => pod(s, .839 + 1.247 * u, .599 + .065 * k + v * .039 + .064 * u, .007), black)
  decal(b, 'BWT', (u, v) => pod(s, -.607 + v * 1.30, .252 - s * (u - .5) * .812, .006), contrast)
  decal(b, 'MSC', (u, v) => pod(s, .003 + v * .49, -.34 - s * (u - .5) * .269, .006), white)
  decal(b, 'Delphi', (u, v) => pod(s, -.328 + v * .308, .889 - s * (u - .5) * .229, .007), white)
}

function floor(b, s) {
  const edge = [
    [-1.036, .445, .141], [-.834, .748, .094], [-.493, .805, .074],
    [.685, .817, .065], [1.147, .793, .068], [1.242, .557, .087],
    [1.82, .539, .121], [2.089, .481, .176],
  ]
  const at = (u, v, d = 0) => {
    const [z, w, h] = section(edge, mix(-1.036, 2.089, u))
    return [s * w * v, h + d + .024 * (1 - v) ** 2, z]
  }
  b.patch(86, 10, at, carbon)
  b.patch(86, 6, (u, v) => at(u, v, -.027), rubber)
  panel(b, u => at(u, 1), u => at(u, 1, -.027), carbon, 86)
  panel(b, u => at(0, u), u => at(0, u, -.027), black)
  for (let k = 0; k < 3; k++) {
    const fence = (u, v) => [s * (.658 + .093 * k + .054 * u - .019 * v),
      .064 + (.282 - .097 * u) * v, -.991 + .053 * k + .309 * u + .027 * v]
    b.patch(12, 4, fence, carbon)
    b.tube(path(10, u => fence(u, 1)), .007, rubber, false, 12)
  }
  for (let k = 0; k < 3; k++) b.patch(12, 3, (u, v) =>
    [s * (.801 + .078 * v), .077 + .052 * k + .019 * u + .011 * Math.sin(pi * v), -.793 + .647 * u], carbon)
  b.rod([s * .797, .088, .82], [s * .51, .341, 1.072], .005, steel)
  b.rod([s * .801, .083, .26], [s * .582, .32, .394], .005, steel)
}

// A narrow airbox stays high over the hybrid installation. The shark fin
// carries the livery aft while the main body closes around the exhaust.
const cowl = [
  [.327, .242, .698, .859],
  [.456, .301, .647, 1.109],
  [.557, .336, .582, 1.148],
  [.744, .347, .536, 1.105],
  [1.029, .344, .465, .988],
  [1.296, .305, .438, .832],
  [1.523, .239, .437, .728],
  [1.779, .149, .435, .633],
  [1.892, .107, .449, .596],
]
function cover(s, z, t, lift = 0) {
  const [, w, y, top] = section(cowl, z)
  const x = w * ((1 - t) ** 1.47 + .295 * Math.sin(pi * t) + .133 * Math.sin(pi * t) ** 5)
  return [s * (x + lift), mix(y, top, t), z]
}
function engineCover(b, s, paint, contrast) {
  const station = u => mix(.327, 1.892, u)
  b.patch(64, 24, (u, v) => cover(s, station(u), v), paint)
  panel(b, u => cover(s, 1.892, u), u => [0, cover(s, 1.892, u)[1], 1.896], black)
  panel(b, u => cover(s, .327, u), u => [0, cover(s, .327, u)[1], .314], paint)
  panel(b, u => cover(s, station(u), 0), u => [s * .152, .214, station(u)], carbon, 64)
  const fin = (z, v, lift) => {
    const [, , , y] = section(cowl, z)
    return [s * (.008 + lift), mix(y - .021, 1.144 - .271 * (z - .635), v), z]
  }
  b.patch(40, 4, (u, v) => fin(.624 + u * 1.213, v, 0), carbon)
  b.patch(24, 10, (u, v) => cover(s, mix(1.044 + .295 * v, 1.694 + .046 * v, u), .269 + .725 * v, .004), contrast)
  b.patch(22, 4, (u, v) => fin(1.338 + .385 * u, v * .751, .002), contrast)
  decal(b, 'Alpine A', (u, v) => cover(s, 1.418 - s * (u - .5) * .446, .327 + .591 * v, .008), white)
  decal(b, 'eni', (u, v) => cover(s, .875 - s * (u - .5) * .31, .534 + .288 * v, .006), white)
  decal(b, 'Alpine A', (u, v) => cover(s, .601 - s * (u - .5) * .121, .699 + .135 * v, .006), white)
  for (let k = 0; k < 5; k++) b.patch(12, 2, (u, v) =>
    cover(s, .619 + u * .36 + .023 * k, .1 + .051 * k + v * .028, .006), black)
  b.patch(10, 4, (u, v) => [s * (.076 + .188 * u), 1.02 - .049 * u + .014 * Math.sin(v * pi), .54 + .127 * v + .048 * u], carbon)
}
function cockpit(b, paint, contrast, alternate) {
  // Halo, wind deflector, instrument column and mirror stays. Leave the
  // steering gear and articulated arms open to the on-board camera.
  const arch = [
    [-.285, .736, .314], [-.321, .88, -.112], [-.239, .942, -.32],
    [0, .968, -.429], [.239, .942, -.32], [.321, .88, -.112], [.285, .736, .314],
  ]
  b.tube(arch, .032, contrast, false, 64)
  b.tube(arch.map(([x, y, z]) => [x, y - .03, z]), .005, navy, false, 64)
  b.rod([0, .691, -.538], [0, .969, -.427], .021, contrast, .015)
  b.round(0, .704, -.534, .088, .038, .105, .017, contrast, null, 1)
  b.rod([0, .624, -.569], [0, .817, -.356], .031, steel)
  const screen = (u, v) => {
    const a = pi * (u - .5)
    return [.267 * Math.sin(a), .644 + .091 * v, -.429 - .132 * Math.cos(a) + .03 * v]
  }
  b.patch(36, 5, screen, [.004, .011, .019, 30])
  b.tube(path(28, u => screen(u, 1)), .003, navy)
  b.oval(0, .651, .134, .252, .142, .243, rubber)
  b.round(0, .739, .299, .453, .196, .154, .071, navy, null, 1)
  const helmet = alternate ? yellow : [.016, .598, .912, 27]
  b.oval(0, .864, .11, .16, .177, .167, helmet, null, 36)
  b.oval(0, .885, .044, .167, .084, .156, navy, null, 32)
  b.oval(0, .881, .02, .158, .063, .147, [.029, .077, .113, 24], null, 32)
  for (const s of sides) {
    for (const [t, w, mat] of [[.323, .112, white], [.451, .139, contrast], [.617, .188, navy]]) {
      b.patch(5, 28, (u, v) => {
        const x = t + w * u, r = Math.sqrt(1 - x * x)
        return [s * .161 * x, .864 + .179 * r * Math.sin(pi * v), .11 + .168 * r * Math.cos(pi * v)]
      }, mat)
    }
    b.oval(s * .157, .889, .095, .01, .033, .033, steel, null, 12)
    b.rod([s * .172, .659, .113], [s * .2, .624, -.052], .055, navy)
    b.rod([s * .237, .643, -.457], [s * .616, .733, -.533], .012, carbon)
    b.rod([s * .602, .608, -.52], [s * .605, .734, -.526], .008, carbon)
    const mirror = [-.126, -s * .246, 0]
    b.round(s * .635, .751, -.536, .211, .071, .096, .022, navy, mirror, 1)
    b.round(s * .628, .755, -.491, .185, .052, .017, .008, alloy, mirror, 1)
    b.rod([s * .534, .771, -.55], [s * .736, .771, -.516], .006, paint)
    b.tube([[s * .24, .69, .117], [s * .235, .789, .265], [s * .157, .85, .345]], .056, paint, false, 18)
  }
  // Recessed roll-hoop inlet and twin ducts either side of the web.
  const hoop = (u, v) => {
    const a = u * 2 * pi
    return [.13 * Math.sin(a) * (1 + .119 * Math.cos(a)) * v, 1.023 + .12 * pow(Math.cos(a), .857) * v, .359 + .045 * (1 - v)]
  }
  b.patch(40, 8, (u, v) => hoop(u, v), black)
  b.tube(path(40, u => hoop(u, .974)), .012, navy, false, 40)
  panel(b, u => hoop(u, 1), u => {
    const [x, y] = hoop(u, 1)
    return [x * .821, y - .018, .609]
  }, paint, 40)
  b.rod([0, .908, .364], [0, 1.134, .364], .008, rubber)
  b.rod([0, 1.107, .478], [0, 1.242, .502], .027, carbon)
  b.round(0, 1.249, .52, .305, .05, .107, .02, alternate ? yellow : black, null, 1)
  b.cyl(0, 1.249, .578, .017, .014, steel, .017, [pi / 2, 0, 0], 14)
  for (const s of sides) b.rod([s * .036, 1.258, .505], [s * .041, 1.292, .536], .009, black, .006)
}

// Front and rear foils are skinned around their chord, including the
// underside. Vinyl uses the same surface so it moves with the flap.
function foil(b, point, mat, n = 48) {
  b.patch(n, 20, (u, v) => point(u, .5 - .5 * Math.cos(v * 2 * pi), Math.sin(v * 2 * pi)), mat)
}
const rise = f => .078 * bell(Math.abs(f) - .744, .288) + .025 * f * f
function frontWing(b, paint, contrast) {
  foil(b, (u, v, t) => {
    const f = u * 2 - 1
    return [.869 * f, .076 + .075 * v ** 1.8 + .012 * t + rise(f) * .75,
      -2.8 + .313 * v + .048 * f * f]
  }, carbon, 64)
  for (const s of sides) {
    const fence = (u, v, d) => [s * (.876 + d - .012 * v), .062 + (.085 + .211 * Math.sin(pi * .561 * u) ** .76) * v,
      -2.747 + .513 * u - .028 * v]
    b.patch(30, 7, (u, v) => fence(u, v, 0), carbon)
    b.patch(30, 7, (u, v) => fence(u, v, .01), contrast)
    b.tube(path(24, u => fence(u, 1, .005)), .008, carbon)
    b.tube(path(24, u => fence(u, 0, .005)), .008, carbon)
    b.patch(18, 5, (u, v) => [s * (.864 + .084 * v), .064 + .032 * v * v + .024 * u, -2.751 + .519 * u + .007 * v], carbon)
    b.patch(12, 4, (u, v) => [s * (.861 + .076 * u), .305 + .012 * v + .018 * u * u, -2.427 + .157 * v + .011 * u], carbon)
    b.rod([s * .865, .154, -2.295], [s * .866, .307, -2.297], .01, paint)
    b.rod([s * .12, .13, -2.62], [s * .109, .211, -2.51], .014, carbon)
  }
}
function rearWing(b, contrast, lamp) {
  foil(b, (u, v, t) => [1.103 * (u - .5), .7 + .065 * v * v + .014 * t + .032 * (u * 2 - 1) ** 2,
    1.866 + .156 * v], carbon)
  for (const s of sides) {
    // The wing mounts straddle the central exhaust. Outboard fences
    // neck in to the crash structure between the two rear tyres.
    b.tube([[s * .102, .414, 1.906], [s * .092, .595, 1.923], [s * .105, .753, 1.978]], .018, carbon)
    const plate = [
      [.202, .321, 1.965, 2.227],
      [.388, .34, 1.886, 2.263],
      [.657, .534, 1.833, 2.285],
      [.737, .552, 1.832, 2.287],
      [.945, .553, 1.872, 2.295],
    ]
    const fence = (u, y, d) => {
      const [, x, z, end] = section(plate, y)
      return [s * (x + d), y, mix(z, end, u)]
    }
    b.patch(12, 38, (u, v) => fence(u, .202 + .743 * v, 0), carbon)
    b.patch(12, 10, (u, v) => fence(u, .682 + .263 * v, .003), contrast)
    decal(b, 'eni', (u, v) => fence(.5 - s * (u - .5) * .573, .768 + .111 * v, .008), navy)
    b.tube(path(32, u => fence(1, .202 + .743 * u, 0)), .005, black, false, 36)
    b.tube(path(32, u => fence(0, .202 + .743 * u, 0)), .005, black, false, 36)
    b.rod([s * .097, .531, 2.059], [s * .091, .598, 1.919], .021, steel)
    b.rod([s * .121, .321, 2.034], [s * .332, .367, 2.087], .015, steel)
  }
  b.round(0, .487, 2.057, .316, .19, .069, .026, carbon, null, 1)
  b.cyl(0, .544, 1.971, .061, .275, steel, .056, [pi / 2, 0, 0], 24)
  b.cyl(0, .544, 2.111, .049, .008, black, .049, [pi / 2, 0, 0], 24)
  b.ring(0, .544, 2.11, .053, .004, [.289, .18, .082, 24], [0, 0, 0], 24)
  b.round(0, .31, 2.069, .156, .206, .143, .024, steel, null, 1)
  b.round(0, .31, 2.141, .137, .174, .017, .008, mesh, null, 1)
  for (let k = 0; k < 18; k++) {
    const a = k * pi / 9
    b.cyl(.044 * Math.sin(a), .31 + .044 * Math.cos(a), 2.154, .0071, .009, lamp, .0071, [pi / 2, 0, 0], 8)
  }
}
export function a526Flaps(b, car) {
  const contrast = car.alternate ? blue : pink
  b.movable(car.frontFlap, () => {
    for (const s of sides) {
      const flap = (u, v, t) => {
        const f = .142 + .837 * u
        return [s * .878 * f, rise(f) * .739 + .044 + .062 * v + .006 * t, .108 + .119 * v + .045 * f * f]
      }
      foil(b, (u, v, t) => {
        const [x, y, z] = flap(u, v, t)
        return [x, y - .053, z - .123]
      }, carbon)
      foil(b, flap, contrast)
      decal(b, 'BWT', (u, v) => flap(.486 - s * (u - .5) * .803, .065 + .851 * v, 1.5), navy)
    }
  })
  b.movable(car.rearFlap, () => {
    const flap = (u, v, t) => [1.099 * (u - .5), .009 + .007 * t + .024 * (2 * u - 1) ** 2, .098 + .158 * v]
    foil(b, (u, v, t) => [1.099 * (u - .5), .007 * t + .024 * (2 * u - 1) ** 2, .094 * v], carbon)
    foil(b, flap, carbon)
    decal(b, 'ALPINE', (u, v) => flap(.5 + .665 * (u - .5), .165 + .673 * v, -1.6), white)
    panel(b, u => flap(u, .999, -1), u => flap(u, .999, 1), contrast)
  })
}

export function a526Body(b, spec, alternate, led) {
  const paint = alternate ? pink : blue, contrast = alternate ? blue : pink
  nose(b, paint, contrast, alternate ? '43' : '10')
  cockpit(b, paint, contrast, alternate)
  frontWing(b, paint, contrast)
  for (const s of sides) {
    frontSuspension(b, s, spec.axles[0])
    sidepods(b, s, paint, contrast)
    engineCover(b, s, paint, contrast)
    floor(b, s)
  }
  rearSuspension(b)
  rearWing(b, contrast, [1, .007, .01, led])
}
