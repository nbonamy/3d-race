import { CatmullRomCurve3, Vector3 } from 'three'
import { bell, mix } from '../bodywork.js'
import { decal } from '../livery.js'

// Centreline of the fairing. The straight inner face is lettered separately
// from the crown. Each cross-section thins out as it meets the cockpit sides.
const hoop = new CatmullRomCurve3(
  [
    [-0.292, 0.739, 0.306],
    [-0.317, 0.872, 0.004],
    [-0.314, 0.942, -0.201],
    [-0.267, 0.973, -0.351],
    [-0.166, 0.998, -0.439],
    [0, 1.008, -0.481],
    [0.166, 0.998, -0.439],
    [0.267, 0.973, -0.351],
    [0.314, 0.942, -0.201],
    [0.317, 0.872, 0.004],
    [0.292, 0.739, 0.306],
  ].map((p) => new Vector3(...p)),
)
const length = hoop.getLength()
const ink = [0.009, 0.008, 0.027, 8],
  carbon = [0.82, 0.85, 0.96, 16]
const black = [0.003, 0.005, 0.009, 8],
  white = [0.915, 0.937, 0.982, 8]
const rose = [0.985, 0.361, 0.596, 8]

function shell(t, d, h) {
  const centre = hoop.getPointAt(t)
  const tangent = hoop.getTangentAt(t)
  const width = Math.hypot(tangent.x, tangent.z)
  const tip = bell((t - 0.5) * length, 0.111)
  const taper = 0.57 + 0.43 * bell(t - 0.5, 0.223)
  const distance = d * taper - 0.023 * tip * Math.max(0, -d / 0.067)
  return [
    centre.x - (tangent.z / width) * distance,
    centre.y + h * (0.86 + 0.14 * taper),
    centre.z + (tangent.x / width) * distance,
  ]
}

// Painted shoulders run from the mirror mounts back to the headrest.
// The raised inner bolster and seal border the driver's opening.
function surround(b, s, alpine, alternate) {
  const panel = alpine ? (alternate ? [0.957, 0.32, 0.553, 27] : [0.008, 0.106, 0.476, 19]) : [0.009, 0.028, 0.112, 27]
  const edge = (t, u, lift = 0) => {
    const z = -0.488 + 0.776 * t
    const radius = 0.219 + 0.024 * Math.sin(t * 3.1)
    const w = 0.123 + 0.025 * Math.sin(t * 4.6)
    return [
      s * (radius + w * u),
      0.728 + 0.035 * t + 0.009 * Math.sin(u * Math.PI) - 0.081 * u ** 3 + lift,
      z + 0.032 * (1 - u) ** 3,
    ]
  }
  b.patch(23, 9, edge, panel)
  for (const u of [0, 1]) b.patch(22, 2, (t, v) => edge(t, u, -v * 0.14), carbon)
  b.patch(10, 2, (u, v) => edge(0, u, -v * 0.124), carbon)
  b.patch(24, 1, (t, v) => edge(t, 0.435 + 0.011 * v, 0.0009), ink)
  b.patch(24, 1, (t, v) => edge(t, 0.032 + 0.022 * v, 0.0013), ink)
  const seal = Array.from({ length: 25 }, (_, i) => edge(i / 24, 0, -0.002))
  b.tube(seal, 0.008, black, false, 24)
  const pad = Array.from({ length: 13 }, (_, i) => edge(0.017 + (0.14 * i) / 12, 0.086, -0.002))
  b.tube(pad, 0.013, carbon, false, 12)
  decal(
    b,
    alpine ? 'ALPINE' : 'ORACLE',
    (u, v) => edge(0.249 + (u - 0.5) * 0.181 * s, 0.187 + s * (v - 0.5) * 0.137, 0.0015),
    white,
  )
  for (const t of [0.131, 0.448]) {
    const [x, y, z] = edge(t, 0.374, 0.0008)
    b.cyl(x, y, z, 0.005, 0.002, [0.124, 0.143, 0.177, 24], 0.005, null, 9)
    b.cyl(x, y + 0.0011, z, 0.0026, 0.0008, black, 0.0026, null, 6)
  }
  if (s > 0) b.patch(4, 4, (u, v) => edge(0.087 + 0.069 * v, 0.563 + 0.25 * u * (1 - v), 0.0014), [0.97, 0.64, 0.01, 8])
}

export function halo(b, alpine, alternate) {
  const cap = alpine ? (alternate ? [0.014, 0.132, 0.57, 8] : rose) : [0.009, 0.015, 0.029, 8]
  const top = (t, v, rise = 0) =>
    shell(t, mix(0.033, -0.048, v), 0.011 + 0.0095 * v + 0.004 * Math.sin(Math.PI * v) + rise)
  const inner = (t, v, lift = 0) => shell(t, 0.034 - 0.001 * v + lift, -0.022 + 0.033 * v)
  function profile(points, mat) {
    b.patch(86, points.length - 1, (t, v) => shell(t, ...points[Math.round(v * (points.length - 1))]), mat)
  }
  profile(
    [
      [0.034, -0.022],
      [0.031, -0.025],
      [0.019, -0.027],
      [-0.016, -0.025],
      [-0.048, -0.018],
      [-0.064, -0.009],
    ],
    carbon,
  )
  profile(
    [
      [-0.064, -0.009],
      [-0.068, 0.002],
      [-0.063, 0.014],
      [-0.056, 0.019],
      [-0.048, 0.0205],
    ],
    cap,
  )
  b.patch(96, 6, (t, v) => top(t, v), cap)
  b.patch(96, 2, (t, v) => inner(t, v), ink)
  // Carbon pressure strips run down both sides, tapering into the root.
  for (const s of [-1, 1]) {
    surround(b, s, alpine, alternate)
    const trim = (u, v) => top(0.5 + s * (0.135 + 0.342 * u), (0.13 + 0.74 * v) * Math.min(u * 4.5, 1), 0.0008)
    b.patch(30, 4, trim, carbon)
    b.patch(
      30,
      1,
      (u, v) => top(0.5 + s * (0.16 + 0.313 * u), 0.062 + 0.057 * v, 0.001),
      alpine ? cap : [0.033, 0.184, 0.539, 8],
    )
  }
  const label = (name, face, shift, w, from, to, mat) =>
    decal(b, name, (u, v, level) => face(0.5 + (shift + (u - 0.5) * w) / length, mix(from, to, v), 0.0014 + level), mat)
  if (alpine) {
    const print = alternate ? white : [0.068, 0.007, 0.052, 8]
    label('eni', top, -0.155, 0.123, 0.14, 0.87, print)
    label('MSC', top, 0.155, 0.137, 0.14, 0.87, print)
    b.patch(16, 2, (u, v) => inner(0.5 + ((u - 0.5) * (0.103 + 0.022 * v)) / length, v, 0.00077), cap)
    label('BWT', inner, 0, 0.076, 0.135, 0.861, alternate ? white : [0.014, 0.024, 0.094, 8])
    label('ALPINE', inner, -0.168, 0.14, 0.285, 0.72, white)
    label('RACING', inner, 0.168, 0.126, 0.233, 0.761, white)
    for (const s of [-1, 1]) {
      label('Alpine A', inner, s * 0.287, 0.039, 0.19, 0.77, white)
      for (let i = 0; i < 3; i++) {
        const c = [[0.01, 0.066, 0.661, 8], white, [0.911, 0.011, 0.04, 8]][i]
        b.patch(
          2,
          1,
          (u, v) => inner(0.5 + (s * 0.335 + 0.009 * (i + u - 1.5) + 0.004 * v) / length, 0.265 + v * 0.48, 0.001),
          c,
        )
      }
    }
  } else {
    label('ORACLE', inner, 0, 0.234, 0.18, 0.84, white)
    for (const s of [-1, 1]) {
      label('Red Bull', top, s * 0.169, 0.146, 0.13, 0.86, white)
      label('RACING', inner, s * 0.219, 0.097, 0.225, 0.755, white)
    }
  }
  // Slim forged support with a flared foot and a carbon trailing edge.
  const spar = (u, v) => {
    const a = 2 * Math.PI * u,
      r = 0.01 + 0.017 * (1 - v) ** 8 + 0.012 * v ** 9
    return [r * Math.sin(a), 0.696 + 0.3 * v, -0.556 + 0.069 * v + (0.031 + 0.009 * v) * Math.cos(a)]
  }
  b.patch(22, 16, spar, alpine ? cap : carbon)
  b.patch(
    6,
    15,
    (u, v) => {
      const [x, y, z] = spar((u - 0.5) * 0.178, v)
      return [x, y, z + 0.0008]
    },
    black,
  )
  b.rod([0, 0.657, -0.563], [0, 0.77, -0.331], 0.027, carbon)
}
