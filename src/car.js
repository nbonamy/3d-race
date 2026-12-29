import { axleZ, halfTrack } from './ride.js'
import { below, gearDisplay, shiftLights, updateDisplay } from './cars/instruments.js'
import { rsRearSteer } from './dynamics.js'
import { formula, slick, steeringWheel, sideMarks, wingFlaps } from './formula.js'
import { helmet, helmetPose } from './cars/helmet.js'
import { sleeve } from './cars/gloves.js'
import { makeDriver, column } from './cars/driver.js'
import { Euler, Matrix4, Vector3 } from 'three'
import { lettering } from './lettering.js'
import { at, point, bank, circuit, shelter } from './track.js'
import { getCar, wheelbase } from './vehicles.js'
import { sportsWheel, sportsCaliper, wheelFace } from './cars/wheels.js'
import { positionCabin, hideCabin } from './cars/cockpit.js'
import { porsche, porscheCover, rsFlap, rsHinge } from './cars/porsche.js'
import { amg, amgCover } from './cars/amg.js'
import { toyota, toyotaCover } from './cars/toyota.js'
import { a526Body, a526Flaps } from './cars/a526.js'
import { a110Body, a110Cover } from './cars/a110.js'
import { mirrorRange } from './cars/onboard.js'
import { yarisBody, yarisCover } from './cars/yaris.js'
import { landHeight } from './rally/ground.js'
import { rallyWheelAngle } from './rally/physics.js'

export const rivalLED = 18
const covers = { 'amg-gt3': amgCover, 'gt3-rs': porscheCover, tr010: toyotaCover, yaris: yarisCover, a110: a110Cover }
const bodywork = { 'amg-gt3': amg, 'gt3-rs': porsche, tr010: toyota, yaris: yarisBody, a110: a110Body, a526: a526Body }
const ice = [0.86, 0.94, 1, 27],
  lime = [0.837, 0.593, 0.096, 27]
const glass = [0.004, 0.008, 0.012, 30],
  rubber = [0.048, 0.046, 0.046, 9],
  carbon = [0.013, 0.018, 0.026, 9]
const alloy = [0.682, 0.694, 0.727, 24],
  graphite = [0.223, 0.235, 0.256, 24],
  black = [0.002, 0.002, 0.003, 8]
const sides = [-1, 1],
  half = Math.PI / 2
export function vehicle(open = false, { alternate = false, remote = false } = {}) {
  const spec = getCar(open), axles = axleZ(spec.id)
  open = spec.open
  const driver = open ? makeDriver(true) : null
  return {
    open,
    carId: spec.id,
    spec,
    alternate,
    remote,
    body: {},
    pose: new Matrix4(),
    driver,
    helmet: {},
    steering: driver?.steering ?? {},
    steeringPose: new Matrix4(),
    frontFlap: {},
    rearFlap: {},
    arms: driver?.arms ?? [],
    kph: Array.from({ length: open ? 21 : 0 }, () => ({})),
    aeroLamp: {},
    segments: Array.from({ length: 7 }, () => ({})),
    lights: Array.from({ length: open ? 13 : 0 }, () => ({})),
    wheels: sides.flatMap((side) => axles.map((z) => ({ side, z, blur: {}, ...(open && { sidewall: {} }), ...(!open && spec.performance && { caliper: {}, face: {} }) }))),
  }
}
const bell = (v, w) => Math.exp(-(v * v) / (w * w))
const width = (z) => 0.933 + 0.106 * bell(Math.abs(z) - 1.4, 0.51) - 0.15 * (Math.abs(z) / 2.23) ** 10
const crown = (z) => 0.796 + 0.076 * Math.tanh(z + 0.6) - 0.186 * (Math.max(0, -z) / 2.24) ** 5
function top(x, z) {
  const u = Math.abs(x) / width(z)
  return (
    crown(z) +
    0.048 * (1 - u * u) +
    (0.148 * bell(Math.abs(z) - 1.4, 0.6) - 0.026) * bell(u - 0.84, 0.15) -
    0.079 * u ** 12
  )
}
function arch(z) {
  const d = Math.min(Math.abs(z + 1.42), Math.abs(z - 1.37))
  return d < 0.407 ? 0.33 + Math.sqrt(0.407 ** 2 - d * d) : 0.138
}
function deck(b, paint, start, end) {
  b.patch(
    42,
    Math.ceil((start - end) * 22),
    (u, v) => {
      const z = start + (end - start) * v,
        x = (2 * u - 1) * width(z)
      return [x, top(x, z), z]
    },
    paint,
  )
  for (const [x, w, mat] of [
    [-0.31, 0.112, lime],
    [-0.41, 0.026, ice],
  ]) {
    b.patch(
      5,
      Math.ceil((start - end) * 14.4),
      (u, v) => {
        const px = x + w * (u - 0.5),
          z = start + (end - start) * v
        return [px, top(px, z) + 0.004, z]
      },
      mat,
    )
  }
}
function shell(b, paint) {
  deck(b, paint, -1.11, -2.23)
  for (const s of sides) {
    b.patch(
      200,
      8,
      (u, v) => {
        const z = 4.251 * u - 2.23,
          w = width(z)
        return [s * (w + 0.021 * Math.sin(v * 4) - 0.041 * v ** 5), top(w, z) * (1 - v) + arch(z) * v, z]
      },
      paint,
    )
    for (const z of [-1.42, 1.37]) {
      const arc = Array.from({ length: 25 }, (_, i) => {
        const a = (i / 24) * Math.PI,
          p = z + 0.414 * Math.cos(a)
        return [s * (width(p) + 0.014), 0.334 + 0.406 * Math.sin(a), p]
      })
      b.tube(arc, 0.018, carbon)
    }
    // Panel reveals follow the convex shoulder, instead of floating above it.
    const seam = (z, v) => {
      const w = width(z)
      return [
        s * (w + 0.021 * Math.sin(v * 4) - 0.041 * v ** 5 + 0.002),
        top(w, z) * (1 - v) + arch(z) * v,
        z,
      ]
    }
    for (const z of [-0.87, 0.715]) {
      b.tube(
        Array.from({ length: 10 }, (_, i) => seam(z - 0.042 * Math.sin(i * 0.35), i / 10)),
        0.0045,
        carbon,
      )
    }
    b.tube(
      Array.from({ length: 20 }, (_, i) => seam(-0.866 + (1.57 * i) / 19, 0.905)),
      0.005,
      carbon,
    )
    b.tube(
      Array.from({ length: 32 }, (_, i) => seam(-1.11 + (2 * i) / 31, 0.03)),
      0.006,
      carbon,
    )
    b.round(s * 0.94, 0.127, 0, 0.135, 0.115, 1.98, 0.034, carbon)
    b.box(s * 1.01, 0.167, 0, 0.012, 0.034, 1.88, lime)
    b.round(s * 0.953, 0.668, 0.451, 0.022, 0.032, 0.172, 0.009, carbon)
    b.patch(42, 1, (u, v) => seam(-0.95 + 1.85 * u, 0.72 + 0.119 * u + 0.031 * v), ice)
    b.patch(42, 1, (u, v) => seam(-0.95 + 1.85 * u, 0.76 + 0.119 * u + 0.063 * v), lime)
    b.group(s * 0.959, 0.46, -0.08, s * half, () => {
      b.round(0, 0, 0, 0.552, 0.398, 0.013, 0.006, ice)
      b.box(0, 0.157, 0.01, 0.55, 0.073, 0.008, carbon)
      lettering(b, 'RAINLINE', 0, 0.159, 0.016, 0.054, ice)
      lettering(b, '27', 0, -0.031, 0.012, 0.271, carbon)
    })
    for (let i = 0; i < 4; i++)
      b.box(s * 0.976, 0.52 + i * 0.046, -0.924, 0.025, 0.022, 0.18, black, 0, [0.1, 0, 0])
  }
  b.tube(
    [
      [-0.62, 0.809, -1.132],
      [-0.278, 0.826, -1.136],
      [0.288, 0.811, -1.134],
    ],
    0.011,
    black,
  )
  b.rod([0.56, 0.772, -1.177], [-0.191, 0.822, -1.145], 0.008, carbon)
  b.box(0, 0.35, 0, 1.41, 0.46, 4.27, black)
  b.round(0, 0.309, -2.015, 1.79, 0.366, 0.46, 0.115, paint)
  b.round(0, 0.111, -2.023, 1.876, 0.082, 0.56, 0.04, carbon)
  b.round(0, 0.511, -2.198, 1.534, 0.113, 0.074, 0.025, carbon)
  for (const s of sides) {
    b.box(s * 0.04, 0.503, -2.25, 0.031, 0.072, 0.012, ice, 0, [0, 0, -s * 0.55])
    for (let j = 0; j < 5; j++) b.box(s * 0.694, 0.248 + j * 0.038, -2.253, 0.269, 0.012, 0.01, rubber)
  }
  for (let j = -7; j <= 7; j++) b.box(0.059 * j, 0.292, -2.282, 0.012, 0.211, 0.009, carbon)
  b.round(0, 0.293, -2.219, 1.02, 0.277, 0.121, 0.056, black)
  for (const s of sides) {
    b.round(s * 0.694, 0.324, -2.207, 0.304, 0.205, 0.083, 0.04, carbon)
    b.round(s * 0.636, 0.492, -2.227, 0.456, 0.132, 0.086, 0.04, black)
    for (const x of [0.551, 0.699]) {
      b.cyl(s * x, 0.496, -2.271, 0.053, 0.019, graphite, 0.053, [half, 0, 0])
      b.ring(s * x, 0.496, -2.284, 0.044, 0.006, alloy, [0, 0, 0], 24)
      b.cyl(s * x, 0.496, -2.283, 0.028, 0.011, [1.6, 2.16, 2.8, 5], 0.028, [half, 0, 0])
    }
    b.rod([s * 0.454, 0.539, -2.285], [s * 0.397, 0.447, -2.27], 0.008, ice)
    b.tube(
      Array.from({ length: 24 }, (_, j) => {
        const x = 0.48 + 0.184 * Math.sin((j / 23) * 2.37),
          z = -2.214 + j * 0.041
        return [s * x, top(x, z) + 0.002, z]
      }),
      0.004,
      carbon,
    )
    for (let i = 0; i < 5; i++) {
      const z = -1.751 + i * 0.081
      b.patch(
        8,
        1,
        (u, v) => {
          const x = 0.062 + 0.168 * u,
            p = z + v * 0.046 - u * 0.052
          return [s * x, top(x, p) + 0.007, p]
        },
        carbon,
      )
    }
    for (let j = 0; j < 2; j++)
      b.box(s * 0.637, 0.439 + 0.112 * j, -2.288, 0.358, 0.009, 0.012, [2, 2.4, 3, 5])
  }

}
// Cabin cross sections, from the base of the windscreen to the hatch.
function canopy(b, paint) {
  deck(b, paint, 2.21, -1.11)
  for (const s of sides) {
    b.rod([s * 0.81, 0.82, -0.65], [s * 1.06, 0.899, -0.6], 0.023, carbon)
    b.oval(s * 1.087, 0.932, -0.608, 0.137, 0.064, 0.09, paint)
    b.oval(s * 1.09, 0.93, -0.556, 0.108, 0.051, 0.041, alloy)
  }
  const sections = [
    [-1.22, 0.7, 0.84],
    [-0.92, 0.94, 0.79],
    [-0.39, 1.247, 0.68],
    [-0.21, 1.294, 0.661],
    [0.15, 1.312, 0.664],
    [0.51, 1.291, 0.67],
    [0.696, 1.248, 0.676],
    [1.54, 0.902, 0.786],
    [1.68, 0.862, 0.806],
  ]
  const section = (i, u) => {
    const a = sections[i],
      c = sections[i + 1]
    return a.map((n, j) => n + (c[j] - n) * u)
  }
  for (let i = 0; i < sections.length - 1; i++) {
    const roof = i >= 2 && i <= 5
    const panel = (start, end, mat, raise = 0) =>
      b.patch(
        24,
        2,
        (u, v) => {
          const [z, y, w] = section(i, v),
            f = start + u * (end - start)
          return [f * w, y + 0.05 * (1 - f * f) + raise, z]
        },
        mat,
      )
    panel(-1, 1, roof ? paint : glass)
    if (roof) {
      panel(-0.541, -0.369, lime, 0.003)
      panel(-0.631, -0.59, ice, 0.003)
    }
    for (const s of sides) {
      const pillar = i === 0 || i > 5
      b.patch(
        3,
        3,
        (u, v) => {
          const [z, y, w] = section(i, v)
          return [s * (w + (0.867 - w) * u), y * (1 - u) + (top(0.867, z) - 0.02) * u, z]
        },
        pillar ? paint : glass,
      )
      b.rod(
        ...[0, 1].map((t) => {
          const [z, y, w] = section(i, t)
          return [s * w, y, z]
        }),
        0.026,
        paint,
      )
    }
  }
  for (const s of sides) b.rod([s * 0.666, 1.29, 0.403], [s * 0.866, 0.823, 0.488], 0.03, carbon)
  b.round(0, 0.886, 0.13, 1.53, 0.093, 2.38, 0.043, black)
  b.round(-0.354, 0.931, 0.02, 0.405, 0.21, 0.272, 0.076, carbon)
  for (const s of sides)
    b.rod([-0.354 + s * 0.174, 0.926, 0.06], [-0.354 + s * 0.184, 1.029, -0.316], 0.048, carbon)
  b.oval(-0.354, 1.063, -0.069, 0.145, 0.164, 0.149, ice)
  b.oval(-0.354, 1.088, -0.122, 0.15, 0.077, 0.136, carbon)
  b.oval(-0.354, 1.167, -0.067, 0.126, 0.069, 0.113, lime)
  b.ring(-0.354, 0.981, -0.344, 0.133, 0.018, carbon, [0.24, 0, 0])
  b.tube(
    [
      [-0.63, 1.254, 0.695],
      [0, 1.31, 0.695],
      [0.63, 1.254, 0.695],
    ],
    0.012,
    carbon,
  )
  for (const s of sides) {
    b.round(s * 0.38, 1.024, 0.16, 0.28, 0.285, 0.184, 0.078, carbon)
    b.rod([s * 0.62, 1.238, 0.516], [s * 0.76, 0.862, 1.404], 0.023, carbon)
    b.rod([s * 0.58, 1.183, 0.61], [-s * 0.52, 0.921, 0.87], 0.021, [0.17, 0.155, 0.132, 3])
  }
  // The heated filaments follow the same curved pane as the hatch glass.
  for (let i = 1; i <= 7; i++) {
    b.patch(
      24,
      1,
      (u, v) => {
        const [z, y, w] = section(6, i / 8 + 0.009 * v)
        const f = 1.84 * (u - 0.5)
        return [f * w, y + 0.05 * (1 - f * f) + 0.004, z]
      },
      [0.116, 0.105, 0.099, 8],
    )
  }
  b.box(0, 1.253, 0.745, 0.35, 0.017, 0.041, [0.52, 0.004, 0.008, 9])
}

// Wrap each bumper across the quarters, with a tighter return at the corners.
function fascia(b, sections, material) {
  b.patch(
    64,
    sections.length - 1,
    (u, v) => {
      const [y, w, z, returnDepth] = sections[Math.round(v * (sections.length - 1))]
      const f = 2 * u - 1
      return [w * f, y + 0.012 * f * f, z - returnDepth * (0.21 * f * f + 0.79 * f ** 8)]
    },
    material,
  )
}
function wing(b) {
  // A concave aerofoil with a rolled leading edge and gold gurney flap.
  const profile = (u, v) => {
    const x = 1.896 * (u - 0.5),
      a = 2 * Math.PI * v
    return [
      x,
      1.203 + 0.043 * x * x + 0.016 * Math.sin(a) + 0.025 * Math.cos(a) + 0.014 * Math.cos(2 * a),
      2.029 + 0.177 * Math.cos(a) + x * x * 0.039,
    ]
  }
  b.patch(42, 32, profile, carbon)
  b.patch(
    42,
    3,
    (u, v) => {
      const [x, y, z] = profile(u, 0)
      return [x, y + 0.018 * v, z + 0.004]
    },
    lime,
  )
  for (const s of sides) {
    b.patch(
      1,
      16,
      (u, v) => [s * (0.94 + 0.033 * v), 1.142 + 0.192 * v + 0.045 * u, 1.86 + 0.446 * u + 0.036 * v],
      carbon,
    )
    b.rod([s * 0.95, 1.197, 1.926], [s * 0.95, 1.231, 2.284], 0.006, lime)
    b.patch(
      1,
      12,
      (u, v) => [
        s * (0.559 + 0.054 * v),
        0.918 + 0.295 * v,
        1.777 + 0.213 * v + 0.127 * u - 0.041 * Math.sin(Math.PI * v),
      ],
      graphite,
    )
    b.rod([s * 0.559, 0.92, 1.91], [s * 0.613, 1.211, 2.115], 0.011, carbon)
    for (const z of [1.804, 1.889]) {
      b.box(s * 0.566, 0.922, z, 0.114, 0.019, 0.082, carbon)
      for (const x of [0.527, 0.602]) b.cyl(s * x, 0.94, z, 0.009, 0.012, alloy, 0.009, null, 6)
    }
  }
}

function tail(b, paint, led) {
  const red = [1, 0.006, 0.012, led]
  b.round(0, 0.524, 1.98, 1.84, 0.723, 0.44, 0.156, paint, null, 5)
  b.round(0, 0.193, 1.95, 1.856, 0.145, 0.57, 0.057, carbon)
  fascia(
    b,
    [
      [0.193, 0.87, 2.14, 0.186],
      [0.28, 0.9, 2.198, 0.209],
      [0.376, 0.915, 2.222, 0.223],
      [0.419, 0.943, 2.265, 0.28],
      [0.489, 0.952, 2.277, 0.31],
      [0.543, 0.948, 2.261, 0.267],
      [0.61, 0.934, 2.244, 0.189],
      [0.78, 0.935, 2.236, 0.165],
      [0.855, 0.905, 2.232, 0.177],
      [0.891, 0.86, 2.192, 0.18],
      [0.91, 0.735, 2.118, 0.12],
    ],
    paint,
  )
  fascia(
    b,
    [
      [0.581, 0.828, 2.244, 0.156],
      [0.62, 0.865, 2.265, 0.157],
      [0.788, 0.874, 2.263, 0.157],
      [0.84, 0.858, 2.261, 0.156],
      [0.857, 0.839, 2.24, 0.154],
    ],
    [0.006, 0.011, 0.021, 9],
  )
  fascia(
    b,
    [
      [0.837, 0.93, 2.237, 0.18],
      [0.856, 0.939, 2.263, 0.19],
      [0.899, 0.945, 2.274, 0.222],
      [0.904, 0.94, 2.26, 0.209],
      [0.904, 0.886, 2.173, 0.179],
    ],
    paint,
  )
  lettering(b, 'RAINLINE', 0, 0.613, 2.278, 0.049, [0.85, 0.88, 0.94, 8])
  b.round(0, 0.468, 2.28, 0.556, 0.172, 0.028, 0.013, carbon)
  lettering(b, 'GT', -0.039, 0.467, 2.3, 0.113, [2.2, 2.15, 2.1, 8])
  lettering(b, '27', 0.113, 0.467, 2.301, 0.087, [2, 0.175, 0.038, 8])
  // Undercut at the diffuser throat, with flared exits and a tow eye.
  fascia(
    b,
    [
      [0.087, 0.956, 2.261, 0.153],
      [0.129, 0.963, 2.286, 0.153],
      [0.168, 0.957, 2.273, 0.156],
      [0.182, 0.923, 2.162, 0.118],
      [0.332, 0.908, 2.234, 0.169],
      [0.368, 0.903, 2.245, 0.19],
    ],
    carbon,
  )
  for (let j = -4; j <= 4; j++) {
    const x = j * 0.191
    b.patch(
      1,
      8,
      (u, v) => [x * (0.96 + 0.04 * v), 0.063 + u * (0.07 + 0.165 * v * v), 1.82 + v * 0.49 - 0.063 * x * x],
      graphite,
    )
  }
  b.ring(-0.355, 0.314, 2.263, 0.042, 0.009, [0.957, 0.038, 0.004, 27], [0, 0, 0])
  b.box(-0.355, 0.351, 2.239, 0.046, 0.017, 0.05, graphite)
  for (const s of sides) {
    const lens = (u, v, offset = 0) => {
      const x = 0.539 + 0.326 * u
      return [s * x, 0.727 + 0.022 * u + 0.113 * v * (1 - 0.18 * u * u), 2.3 - 0.146 * x ** 4 + offset]
    }
    b.patch(32, 6, (u, v) => lens(2 * u - 1, 2 * v - 1), [0.081, 0.002, 0.006, 9])
    const loop = []
    for (const end of sides)
      for (let i = 0; i <= 14; i++) {
        const a = (i / 14 - 0.5) * Math.PI
        loop.push(lens(end * (0.745 + 0.19 * Math.cos(a)), end * 0.624 * Math.sin(a), 0.012))
      }
    b.tube(loop, 0.018, [0.264, 0.009, 0.006, 9], true, 64)
    b.tube(
      loop.map(([x, y, z]) => [x, y, z + 0.019]),
      0.012,
      [0.68, 0.002, 0.006, led],
      true,
      64,
    )
    for (let i = 0; i < 8; i++) {
      const u = 0.126 + 0.087 * i
      b.box(...lens(u, 0, 0.009), 0.011, 0.062 - 0.002 * i, 0.012, red, 0, [0, 0, -s * 0.44])
    }
    for (let j = 0; j < 3; j++)
      b.box(s * (0.031 + 0.025 * j), 0.735, 2.282, 0.014, 0.067 - 0.011 * j, 0.012, ice, 0, [0, 0, -s * 0.54])
    b.group(s * 0.69, 0.477, 2.201, -s * 0.48, () => {
      b.round(0, 0, 0, 0.24, 0.049, 0.043, 0.015, carbon)
      b.round(0, 0, 0.024, 0.222, 0.022, 0.012, 0.006, [0.72, 0.013, 0.008, 9])
    })
    for (const x of [0.526, 0.702]) {
      const z = 2.295 - 0.089 * x * x
      b.cyl(s * x, 0.267, z - 0.052, 0.077, 0.172, graphite, 0.084, [half, 0, 0])
      b.cyl(s * x, 0.267, z + 0.033, 0.076, 0.006, black, 0.076, [half, 0, 0])
      b.ring(s * x, 0.267, z + 0.036, 0.08, 0.006, alloy, [0, 0, 0], 32)
      b.ring(s * x, 0.267, z + 0.035, 0.071, 0.003, [0.29, 0.223, 0.171, 24], [0, 0, 0], 24)
    }
    b.tube(
      Array.from({ length: 16 }, (_, i) => {
        const z = 1.52 + i * 0.044,
          x = 0.491 + 0.054 * Math.sin(i * 0.22)
        return [s * x, top(x, z) + 0.002, z]
      }),
      0.004,
      carbon,
    )
    // Rear quarter extractor slots and aircraft-style flush fasteners.
    for (let j = 0; j < 4; j++) {
      const z = 1.48 + 0.071 * j
      b.patch(
        9,
        1,
        (u, v) => {
          const x = 0.736 + 0.144 * u,
            p = z + 0.029 * v + 0.04 * u
          return [s * x, top(x, p) + 0.006, p]
        },
        black,
      )
    }
    b.cyl(s * 0.691, top(0.691, 2.071) + 0.003, 2.071, 0.029, 0.006, alloy)
    b.cyl(s * 0.691, top(0.691, 2.071) + 0.007, 2.071, 0.016, 0.005, carbon)
  }
  wing(b)
}
function wheel(b, s) {
  const axle = [0, 0, half],
    face = [0, half, 0]
  b.cyl(0, 0, 0, 0.351, 0.257, rubber, 0.351, axle, 56)
  b.ring(s * 0.119, 0, 0, 0.309, 0.043, rubber, face, 56)
  b.ring(s * 0.157, 0, 0, 0.271, 0.012, graphite, face, 56)
  b.ring(s * 0.162, 0, 0, 0.253, 0.006, alloy, face, 56)
  b.cyl(s * 0.134, 0, 0, 0.244, 0.017, black, 0.244, axle, 48)
  b.cyl(s * 0.144, 0, 0, 0.213, 0.008, [0.265, 0.278, 0.294, 24], 0.213, axle, 48)
  b.cyl(s * 0.15, 0, 0, 0.109, 0.012, carbon, 0.109, axle, 32)
  for (let j = 0; j < 20; j++) {
    const a = (j * Math.PI) / 10,
      cs = Math.cos(a),
      sn = Math.sin(a)
    for (const r of [0.166, 0.193]) b.cyl(s * 0.149, r * cs, r * sn, 0.005, 0.003, black, 0.005, axle, 5)
    if (j % 4) continue
    for (const fork of [-1, 1]) {
      const arm = a + 0.29 * fork
      b.rod(
        [s * 0.171, 0.059 * cs, 0.059 * sn],
        [s * 0.159, 0.258 * Math.cos(arm), 0.258 * Math.sin(arm)],
        0.021,
        alloy,
        0.013,
        6,
      )
    }
    b.cyl(s * 0.187, 0.054 * cs, 0.054 * sn, 0.01, 0.016, alloy, 0.01, axle, 6)
  }
  b.cyl(s * 0.168, 0, 0, 0.073, 0.035, graphite, 0.073, axle)
  b.cyl(s * 0.192, 0, 0, 0.032, 0.014, lime, 0.032, axle, 6)
  b.cyl(s * 0.201, 0, 0, 0.017, 0.007, carbon, 0.017, axle, 12)
}
export function buildCar(b, car, sunny = false) {
  const paint = car.alternate ? [0.86, 0.048, 0.014, 27] : [0.014, 0.061, 0.326, 27]
  const cover = () => car.carId === 'gt' ? canopy(b, paint) : covers[car.carId](b, car.spec, car.alternate)
  b.movable(car.body, () => {
    if (!car.open && !car.cabin) cover()
    const led = car.remote ? rivalLED : 28
    if (car.spec.performance) return bodywork[car.carId](b, car.spec, car.alternate, led)
    if (car.open) return formula(b, car.alternate, led)
    shell(b, paint)
    tail(b, paint, led)
  })
  if (car.cabin) b.movable(car.cabin.cover, cover)
  if (car.carId === 'gt3-rs') b.movable(car.rearFlap, () => rsFlap(b, car.spec, car.alternate))
  if (car.open) {
    b.movable(car.helmet, () => helmet(b, car.carId === 'a526', car.alternate))
    b.movable(car.steering, () => steeringWheel(b))
    for (const arm of car.arms) b.movable(arm, () => sleeve(b, arm, car.carId === 'a526'))
    gearDisplay(b, car.segments, car.kph, car.aeroLamp)
    if (car.carId === 'a526') a526Flaps(b, car)
    else wingFlaps(b, car)
    shiftLights(b, car.lights)
  }
  for (const w of car.wheels) {
    if (w.caliper) {
      const front = w.z < 0
      b.movable(w, () => sportsWheel(b, car.spec, w.side, front, sunny))
      b.movable(w.caliper, () => sportsCaliper(b, car.spec, w.side, front))
      b.movable(w.face, () => wheelFace(b, car.spec, w.side, front, false))
      b.movable(w.blur, () => wheelFace(b, car.spec, w.side, front, true))
      continue
    }
    b.movable(w, () => car.open ? slick(b, w.side, w.z < 0, sunny, car.alternate) : wheel(b, w.side))
    if (w.sidewall) b.movable(w.sidewall, () => sideMarks(b, w.z < 0, sunny, false))
    // At speed a concentric face replaces individual spokes in the exposure.
    b.movable(w.blur, () => {
      if (w.sidewall) sideMarks(b, w.z < 0, sunny, true)
      const detailed = car.open
      const radius = car.open ? 0.205 : 0.251
      const x = w.side * (detailed ? car.spec.tyres[w.z < 0 ? 0 : 1] / 2 - 0.011 : 0.177)
      b.cyl(x, 0, 0, radius, 0.006, detailed ? [0.026, 0.03, 0.038, 8] : [0.104, 0.112, 0.128, 3], radius, [0, 0, half], 48)
      for (const f of detailed ? [0.87] : [0.4, 0.64, 0.76, 0.9])
        b.ring(x, 0, 0, radius * f, detailed ? 0.0015 : 0.004, carbon, [0, half, 0])
    })
  }
}
export function park(scene, car) {
  if (car.cabin) hideCabin(car.cabin, scene.model.updateTransform)
  car.driver?.rig.root.position.set(0, -100, 0)
  const cockpit = car.open
    ? [car.helmet, car.steering, car.frontFlap, car.rearFlap, ...car.arms, ...car.kph, car.aeroLamp, ...car.segments, ...car.lights]
    : car.carId === 'gt3-rs' ? [car.rearFlap] : []
  const wheels = car.wheels.flatMap((w) => w.caliper ? [w, w.blur, w.face, w.caliper] : [w, w.blur, ...(w.sidewall ? [w.sidewall] : [])])
  for (const part of [car.body, ...cockpit, ...wheels])
    scene.model.updateTransform(part, below)
}
// Both the driver and the replay articulate the same movable meshes. Only
// the driver's pose feeds the camera, lamps and contact shadow.
function poseCar(car, race, update, { pose: body, steeringPose, driver } = car) {
  const road = at(race.s)
  const cant = bank(race.s, race.offset)
  // Follow the changing grade of the chosen lane at the start and end of the banking.
  // Rally suspension solves body and hub heights in the world frame.
  const pitch = car.spec.rally ? 0 : cant
    ? Math.atan2(
        point(race.s + 1, race.offset).y - point(race.s - 1, race.offset).y,
        2 * Math.max(0.2, 1 - road.curve * race.offset),
      )
    : road.pitch
  const base = new Matrix4()
    .makeRotationFromEuler(new Euler(pitch, -road.yaw, cant?.roll ?? 0, 'YXZ'))
    .setPosition(point(race.s, race.offset, 0.001))
    .multiply(new Matrix4().makeRotationY(-race.bodyHeading))
  const { ride } = race
  const tilt = new Matrix4()
    .makeRotationFromEuler(new Euler(ride.pitch, 0, ride.roll))
    .setPosition(0, ride.height, 0)
  body.multiplyMatrices(base, tilt)
  update(car.body, body)
  if (car.carId === 'gt3-rs') {
    const wing = new Matrix4().makeRotationX(0.43 * race.aero).setPosition(...rsHinge)
    update(car.rearFlap, wing.premultiply(body))
  }
  if (car.open) {
    update(car.helmet, helmetPose(body, race))
    const angle = -race.steer * Math.min(1.1, 10 * race.steeringLock)
    const cockpit = steeringPose.copy(column).multiply(new Matrix4().makeRotationZ(angle))
    driver.pose(body, cockpit, angle, race.braking, update)
    cockpit.premultiply(body)
    update(car.steering, cockpit)
    updateDisplay(car, race, cockpit, update)
    const front = new Matrix4().makeRotationX(race.aero * 0.32).setPosition(0, 0.17, -2.482)
    // Alpine pivots both rear flaps at their leading edge. The trailing
    // edge drops toward the main plane as straight-line mode opens.
    const rear = car.carId === 'a526'
      ? new Matrix4().makeRotationX(-.644 + race.aero * .598).setPosition(0, .769, 2.024)
      : new Matrix4().makeRotationX(0.26 + race.aero * 1.14).setPosition(0, 0.815, 2.139)
    update(car.frontFlap, front.premultiply(body))
    update(car.rearFlap, rear.premultiply(body))
  }
  const frontSteer = race.steer * race.steeringLock
  const rearSteer = car.carId === 'gt3-rs' ? rsRearSteer(race.speed, frontSteer) : 0
  for (const [i, w] of car.wheels.entries()) {
    const radius = car.spec.radii[w.z < 0 ? 0 : 1]
    // Lean the tyre towards the wheel well before applying steering.
    // Wheel spin must stay on the local axle, including on the caliper pose.
    const camber = w.caliper ? w.side * (w.z < 0 ? 0.036 : 0.026) : 0
    const rear = car.spec.rally && w.z > 0
    const spin = rear ? race.rearSpin ?? race.spin : race.spin
    const x = w.side * halfTrack(car.carId, w.z < 0)
    const steer = w.z > 0 ? rearSteer : car.spec.rally ? rallyWheelAngle(frontSteer, x, wheelbase(car.spec)) : frontSteer
    const rotation = new Euler(
      (-spin * 0.352) / radius,
      -steer,
      camber,
      'YZX',
    )
    const wheelMatrix = new Matrix4()
      .makeRotationFromEuler(rotation)
      .setPosition(x, radius + ride.contact[i], w.z)
    const pose = base.clone().multiply(wheelMatrix)
    update(w, pose)
    const moving = Math.abs(race.speed) * (rear ? 1 - (race.handbrake ?? 0) : 1) > (w.face ? 17 : 11)
    update(w.blur, moving ? pose : below)
    if (w.sidewall) update(w.sidewall, moving ? below : pose)
    if (w.face) update(w.face, moving ? below : pose)
    if (w.caliper) {
      // The caliper follows steering and suspension, but never wheel spin.
      rotation.x = 0
      wheelMatrix.makeRotationFromEuler(rotation).setPosition(x, radius + ride.contact[i], w.z)
      update(w.caliper, base.clone().multiply(wheelMatrix))
    }
  }
  return base
}

export function ghostParts(car, replay) {
  const parts = []
  const pose = new Matrix4()
  poseCar(
    car,
    replay,
    (item, matrix) => {
      if (item.replay && item.mesh) parts.push({ item, mesh: item.replay() })
      else if (matrix !== below) parts.push({ item, matrix })
    },
    { pose, steeringPose: new Matrix4(), driver: car.driver?.replay() },
  )
  // Replays always show the complete exterior, even from the driver's seat.
  if (car.cabin) parts.push({ item: car.cabin.cover, matrix: pose })
  return parts
}

// Both drivers can take the same line. Fade a passing rival through the car
// and its chase camera, keeping the road visible even during a dead heat.
export function positionRival(scene, car, other, me, mirrors = false) {
  const gap = other.s - me.s
  const side = Math.abs(other.offset - me.offset)
  // A rival directly behind us can obscure a chase camera. In an onboard
  // view keep it opaque for the rear camera until the cars actually overlap.
  const visible = gap > (mirrors ? -mirrorRange - 5 : -13) && gap < 500
  const overlap = visible && (!mirrors || gap > -4.5) && gap < 5.5 && side < 2.15
  if (!visible || overlap) {
    if (!car.parked) park(scene, car)
    car.parked = true
    scene.uniforms.groundTransforms?.value[0].copy(below)
    if (overlap) {
      const separation = Math.max(side / 2.15, gap / 5.5)
      const opacity = 0.06 + 0.43 * separation
      scene.setTranslucentCopies(ghostParts(car, other), { opacity, color: [0.23, 0.8, 1] })
    } else scene.setTranslucentCopies([])
    return null
  }
  if (car.parked) scene.setTranslucentCopies([])
  car.parked = false
  const base = poseCar(car, other, scene.model.updateTransform)
  scene.uniforms.groundTransforms?.value[0].copy(shadowPose(car, other, base))
  if (scene.uniforms.ledIntensities) scene.uniforms.ledIntensities.value[0] = other.braking ? 19 : 6.2
  return base
}

function shadowPose(car, race, base) {
  if (!circuit.gravel) return base
  const ground = landHeight(race.s, race.offset)
  if (race.ride.height > ground + .28) return below
  return Math.abs(ground) > .28 ? car.pose : base
}

export function positionCar(scene, car, race, inside = false, seconds = 0) {
  const base = poseCar(car, race, scene.model.updateTransform)
  if (car.cabin) positionCabin(car, race, inside, seconds, scene.model.updateTransform)
  scene.uniforms.groundTransform?.value.copy(shadowPose(car, race, base))
  scene.uniforms.ledIntensity.value = race.braking ? 19 : 6.2
  // Keep the headlamps level through suspension travel, following the road grade.
  const { lamps, lampColor, fixtureColor, fixtureDirection } = scene.uniforms
  if (!lamps || !lampColor || !fixtureColor || !fixtureDirection) return base // Basic rendering only supports the LED material.
  lampColor.value.set(1, 1, 1)
  const [rearX, rearY, rearZ] = car.spec.tailLight ?? (car.open ? [0.034, 0.31, 2.19] : [0.613, 0.53, 2.39])
  const [frontX, frontY, frontZ] = car.spec.headlight ?? [0.637, 0.492, -2.31]
  const mount = car.spec.performance ? car.pose : base
  const beam = car.open || race.sunny ? 0 : circuit.stage ? 68 + 260 * shelter(race.s) : 680
  for (const [i, s] of sides.entries()) {
    lamps.value[i].set(s * rearX, rearY, rearZ).applyMatrix4(mount)
    fixtureColor.value[i].set(race.braking ? 0.94 : 0.34, 0.002, 0.001, 1)
    lamps.value[i + 2].set(s * frontX, frontY, frontZ).applyMatrix4(mount)
    fixtureColor.value[i + 2].set(beam, beam * 0.882, beam * 0.704, 0)
    fixtureDirection.value[i + 2].set(s * 0.054, -0.045, -1).transformDirection(base)
  }
  return base
}

// Body-local T-cam above the helmet, or a roof mount on the coupé.
// Widen the vertical field on narrow screens to keep both front tyres in shot.
export function mountPod(camera, car) {
  const { open, pose } = car
  camera.position.set(0, open ? 1.321 : car.spec.performance ? car.spec.height + 0.22 : 1.63, open ? 0.392 : 0.04).applyMatrix4(pose)
  camera.quaternion.setFromRotationMatrix(pose)
  camera.rotateX((-(open ? 13.1 : 8) * Math.PI) / 180)
  const vertical = (360 / Math.PI) * Math.atan(0.74 / camera.aspect)
  camera.fov = Math.max(open ? 63.5 : 59, Math.min(105, vertical))
  camera.updateProjectionMatrix()
}
