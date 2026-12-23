import map from './madrid.json' with { type: 'json' }
import { event, scarlet, yellow, terrace, crane, videoWall } from '../gp.js'
import { place, panel, ink, ivory, steel, ice, red, warm, sides, ribbon } from '../raceway.js'
import { point, tunnels, halfWidthAt, barrier } from '../../track.js'
import { towers } from '../city.js'

const ochre = [0.835, 0.385, 0.012, 8],
  crimson = [0.55, 0.006, 0.02, 8],
  sand = [0.48, 0.382, 0.25, 8],
  glass = [0.042, 0.108, 0.16, 9]
const concrete = [0.48, 0.435, 0.39, 23]
function banner(b, s, d, h, n = 1, w = h * 0.43) {
  for (let j = 0; j < n; j++)
    place(
      b,
      s + 10 * j,
      d,
      () => {
        b.cyl(0, 0.5 * h - 2, 0, 0.005 * h, h + 4, steel, 0.003 * h, null, 7)
        for (const [a, end, mat] of [
          [0, 0.25, red],
          [0.25, 0.75, [1, 0.59, 0.004, 8]],
          [0.75, 1, red],
        ]) {
          b.patch(
            10,
            2,
            (u, v) => [
              u * w,
              h - (a + v * (end - a)) * 0.58 * w - 0.09 * w * u * u,
              0.094 * w * u * Math.sin(10 * u + j * 0.19),
            ],
            mat,
          )
        }
      },
      0,
      0.68,
    )
}
// Ribera del Sena and the return to IFEMA cross under the same motorway.
// Adapt both vaults to the changing road grade and the two portal angles.
function passages(b) {
  for (const [a, end] of tunnels) {
    for (let s = a; s < end; s += 12) {
      ribbon(
        b,
        [
          [-8.87, 5.63],
          [8.87, 5.63],
        ],
        concrete,
        s,
        s + 12,
        1.5,
      )
      for (const side of sides) {
        const x = side * 8.46
        ribbon(
          b,
          [
            [x, -1.7],
            [x, 4.52],
            [x - side * 0.87, 5.58],
          ],
          concrete,
          s,
          s + 12,
          1.5,
        )
        for (const y of [1.71, 3.98])
          ribbon(
            b,
            [
              [x - side * 0.062, y],
              [x - side * 0.062, y + 0.24],
            ],
            y === 1.71 ? red : ivory,
            s,
            s + 12,
            1.5,
          )
        place(b, s + 6, side * 1.72, () => {
          b.box(0, 5.39, 0, 0.66, 0.29, 5.85, ink)
          b.box(0, 5.22, 0, 0.45, 0.082, 5.48, warm)
        })
      }
      place(b, s, 0, () => {
        b.box(0, 5.58, 0, 17, 0.29, 0.26, steel)
        for (const side of sides) b.box(8.36 * side, 2.52, 0, 0.18, 6, 0.25, steel)
      })
    }
    for (const s of [a, end])
      place(b, s, 0, () => {
        b.box(0, 6.83, 0, 66, 2.62, 0.97, concrete)
        for (const k of sides) {
          b.box(k * 20.69, 2, 0, 24.67, 8, 0.95, concrete)
          b.box(k * 8.52, 2.54, 0, 0.63, 6.33, 1.14, ink)
          b.box(k * 9.39, 4.38, 0, 1.07, 1.05, 1.19, ochre)
          b.box(k * 9.39, 1.81, 0, 0.98, 3.64, 1.16, red)
        }
        b.box(0, 7.63, 0, 66, 0.51, 1.12, steel)
        b.box(0, 5.63, 0, 17, 0.24, 1.12, red)
        for (const k of [-5, 0, 5]) b.box(k, 6.39, 0, 0.96, 0.28, 1.04, [0.11, 2, 0.427, 5])
        for (let i = -16; i < 17; i += 2) b.box(i, 8.84, 0, 0.08, 1.64, 0.08, steel)
        b.box(0, 9.57, 0, 33, 0.11, 0.13, steel)
      })
  }
  // A cut through the embankment, with a noise fence along the M-11.
  const deck = (u, v, h = 0) => [
    -1190 + 1050 * u,
    20.86 - 11.51 * Math.min(1, Math.max(0, (u - 0.32) / 0.44)) + h,
    -913 + 102 * Math.min(1, u * 3.4) + 68 * u + v * 22,
  ]
  b.patch(48, 1, (u, v) => deck(u, 2 * v - 1), steel)
  for (const side of sides) {
    b.patch(48, 1, (u, v) => deck(u, side, -2 + v * 3.35), concrete)
    b.patch(48, 1, (u, v) => deck(u, side, 1.33 + v * 0.21), ivory)
    for (let i = 0; i < 100; i++) {
      const u = i / 100,
        x = -1190 + 1050 * u
      if (Math.abs(x + 875) < 42 || Math.abs(x + 398) < 46) continue
      b.patch(1, 1, (f, v) => deck(u + f * 0.01, side, -29 * v), sand)
    }
  }
}
// IFEMA. Long, low exhibition halls with ribbed zinc cladding,
// sawtooth skylights and red portal frames at the service entrances.
function hall(b, x, z, w, d, h, angle = 0.174) {
  b.group(x, -2, z, angle, () => {
    b.box(0, 0.5 * h - 2, 0, w, h + 4, d, [0.42, 0.451, 0.49, 9])
    const bays = Math.round(w / 18)
    for (let j = 0; j < bays; j++) {
      const xx = w * ((j + 0.5) / bays - 0.5)
      b.box(xx, h + 0.81, 0, w / bays + 0.12, 0.45, d + 0.19, ivory, 0, [0, 0, 0.087])
      b.box(xx + (w / bays) * 0.49, h, 0, 0.37, 2.96, d, glass)
    }
    for (const side of sides)
      for (const [width, depth, yaw] of [
        [w, d, side === 1 ? 0 : Math.PI],
        [d, w, Math.PI * 0.5 * side],
      ]) {
        b.group(0, 0, 0, yaw, () => {
          b.box(0, h - 2, depth * 0.5, width, 3, 0.44, ink)
          b.box(0, h, depth * 0.5, width + 0.66, 0.45, 0.89, ivory)
          b.box(0, h - 4, depth * 0.5, width + 0.63, 0.64, 0.85, red)
          b.box(0, h - 4.58, depth * 0.5, width + 0.63, 0.26, 0.85, ochre)
          for (let i = -width / 2 + 3.33; i < width / 2; i += 6.66)
            b.box(i, h / 2 - 2, depth * 0.5, 0.34, h + 4, 0.56, steel)
          for (let i = -width / 2 + 12; i < width / 2 - 6; i += 26) {
            b.box(i, 5, depth * 0.5 + 0.52, 11.4, 11.7, 0.58, crimson)
            b.box(i, 5.15, depth * 0.5 + 0.94, 9.48, 9.42, 0.37, glass)
            for (const y of [4, 6, 8]) b.box(i, y, depth * 0.5 + 1.15, 9.45, 0.14, 0.18, steel)
          }
        })
      }
  })
}
function convention(b) {
  for (const [x, z, w, d, h] of [
    [-355, -116, 173, 85, 23],
    [-353, -238, 152, 91, 21],
    [-398, -354, 174, 88, 22],
    [-434, -475, 166, 107, 25],
    [-474, -563, 149, 46, 19],
    [-125, -141, 172, 78, 22],
    [-175, -247, 145, 98, 22],
    [-208, -363, 167, 87, 23],
    [-212, -489, 149, 112, 23],
    [67, -116, 109, 91, 24],
    [38, -225, 109, 89, 29],
    [-566, -116, 123, 136, 18],
  ])
    hall(b, x, z, w, d, h)
  // Red steel barrel vault spanning the glazed front of the north hall.
  b.group(-259, 1, -570, -2.974, () => {
    b.box(0, 14, -30, 129, 32, 62, steel)
    for (let i = -5; i <= 5; i++) b.box(i * 10.4, 13, 2, 1.15, 30, 0.97, i % 4 === 0 ? red : ivory)
    for (const y of [5, 13, 21]) b.box(0, y, 2, 121, 0.49, 2.4, ivory)
    for (let i = 0; i < 8; i++) panel(b, 2, 16 * (i - 3.5), 13, 1.1, 16, 29, 5, 8, [0.8, 1.18, 1.4])
    for (const s of sides) b.box(s * 61, 15, 2, 7, 30, 7, red)
    const top = (u, v) => [u * 124 - 62, 27 + 15 * Math.sin(Math.PI * u), v * 46 - 25]
    b.patch(36, 1, top, [0.49, 0.082, 0.026, 8])
    for (let i = 0; i < 25; i++) {
      b.rod(top(i / 25, 1), top((i + 1) / 25, 1), 0.57, red)
      b.rod(top(i / 25, 1), top(i / 25, 0), 0.3, red)
      b.rod(top(i / 25, 1), [i * 4.96 - 62, 20, 7], 0.19, steel)
    }
  })
}
// Flat paint between the edge line and the inside wall. Subdivide across
// the apron to follow the changing banking as the slope levels off.
function shoulder(b, from, to, colors) {
  for (const [i, color] of colors.entries()) {
    b.patch(4, to - from, (u, v) => {
      const s = from + (to - from) * v
      const w = halfWidthAt(s), outer = barrier(s, 1) - 0.18
      return point(s, w + (outer - w) * (i + u) / colors.length, 0.025).toArray()
    }, color)
  }
}

function landmarks(b, land) {
  convention(b)
  passages(b)
  const stripes = [scarlet, yellow, scarlet]
  shoulder(b, 2476, 2580, stripes)
  shoulder(b, 2580, 2818, [[0.008, 0.067, 0.21, 29]])
  shoulder(b, 2818, 2958, stripes)
  shoulder(b, 3332, 3416, stripes)
  // Two rakes follow the full outside of the bank, with radial gangways
  // and a continuous red rail catching the sun above the concourse.
  terrace(b, 2420, 3005, -1, 35, { depth: 22, rise: 12.4, base: 2, trim: crimson, roof: null })
  terrace(b, 2430, 2998, -1, 58, {
    depth: 16,
    rise: 12,
    base: 15.7,
    roof: null,
    trim: crimson,
    bracing: true,
  })
  ribbon(
    b,
    [
      [-57, 14.7],
      [-57, 16.3],
    ],
    crimson,
    2428,
    2998,
  )
  ribbon(
    b,
    [
      [-73, 27.7],
      [-73, 29.3],
    ],
    crimson,
    2430,
    2998,
  )
  for (let i = 2440; i < 2990; i += 36) {
    banner(b, i, -74, 36, 1, 8.1)
    for (const [x, h, d, r] of [
      [35, 2.4, 22, 12.4],
      [58, 16.1, 16, 12],
    ]) {
      b.patch(1, 8, (u, v) => point(i + 1.6 * u, -x - v * d, h + r * v).toArray(), steel)
      for (let j = 0; j < 20; j++) {
        const v = j / 20
        b.rod(
          point(i, -x - v * d, h + r * v + 0.04).toArray(),
          point(i + 1.6, -x - v * d, h + r * v + 0.04).toArray(),
          0.06,
          ivory,
          0.06,
          4,
        )
      }
    }
  }
  for (let i = 0; i < 29; i++)
    place(b, -66 + 12 * i, 22, () => {
      b.box(0, 12.41, 0, 15, 4.6, 12.12, steel)
      b.group(-7.56, 12.44, 0, -Math.PI / 2, () => panel(b, 2, 0, 0, 0, 12, 4, 4, 2, [1.11, 1.22, 1.47]))
      b.box(-1.5, 15, 0, 19.5, 0.68, 12.1, ivory)
      b.box(-11.5, 14.82, 0, 0.43, 0.98, 12.1, i % 10 < 7 ? red : ochre)
      b.box(-11.68, 14.29, 0, 0.21, 0.091, 11.67, ice)
      for (const z of [-5.63, -1.23, 3.54]) b.box(-8.23, 12.29, z, 0.91, 4.65, 0.23, red, 0, [-0.42, 0, 0])
    })
  for (const [x, z, w, d, count, h] of [
    [-1140, -393, 340, 780, 37, 42],
    [-1265, -1244, 462, 544, 24, 52],
    [-972, -2111, 770, 332, 28, 38],
    [-491, 492, 1312, 315, 38, 61],
  ])
    towers(b, land, x, z, w, d, count, h)
  for (const p of [
    [488, -39, 43],
    [296, 31, 16, 6],
    [734, -31, 17, 7],
    [1812, -46, 16, 7],
    [3150, -39, 14, 9],
    [4590, -28, 16, 8],
    [5347, -22, 13, 6],
  ])
    banner(b, ...p)
  for (const p of [
    [544, 37, 37],
    [1468, -29, 24],
    [1843, 49, 32],
    [2455, 24, 33],
    [2967, 37, 29],
    [3266, 44, 26],
    [3907, -39, 27],
    [4695, 32, 31],
  ])
    crane(b, ...p)
  for (const p of [
    [511, -45, 0.45],
    [812, 24, -0.43],
    [1459, 45, -0.29],
    [1761, 34, -0.6],
    [2187, -42, 0.6],
    [2467, 18, -0.86],
    [2692, 32, -0.53],
    [3038, -36, 0.41],
    [3371, 41, -0.49],
    [3888, 38, -0.54],
    [4690, -24, 0.64],
    [5217, -32, 0.75],
  ])
    videoWall(b, ...p)
}

export default event({
  map,
  continuous: true,
  bracing: true,
  trim: crimson,
  colors: ['#de051e', '#ffc82e', '#ec0019'],
  kerbs: [scarlet, yellow],
  paint: scarlet,
  escapeLine: yellow,
  textures: { concrete: 'concrete.png' },
  surfaces: [{ id: 23, texture: 'concrete', relief: 0.002, roughness: 0.92 }],
  sun: () => [-0.38, 0.85, 0.39],
  relief: 0.49,
  ground: [1.2, 0.86, 0.54, 21],
  wall: [0.649, 0.62, 0.58, 8],
  verge: [0.245, 0.203, 0.17, 8],
  spacing: 14,
  treeHeight: 12.4,
  forest(s, k, r, x, z) {
    if (x > 214 || z > 155) return r > 24 ? 0.56 : 0.19
    if (x < -775 && z > -712) return r > 10 ? 0.174 : 0
    if (z < -855 && r > 92) return 0.076
    return 0
  },
  garages: [[-66, 29, 1]],
  stands: [
    [-84, -1, 29, true, 14],
    [308, -1, 11, false, 17],
    [459, 1, 6, false, 45],
    [578, -1, 9, false, 27],
    [851, 1, 14, false, 13],
    [1171, -1, 18, false, 27],
    [1725, -1, 10, false, 18],
    [1910, -1, 8, false, 27],
    [2099, -1, 11, false, 31],
    [2268, 1, 8, false, 28],
    [3038, -1, 15, false, 19],
    [3222, 1, 9, false, 31],
    [3400, -1, 10, false, 33],
    [3700, 1, 14, false, 32],
    [4242, -1, 10, true, 15],
    [4534, -1, 13, false, 25],
    [4828, -1, 7, false, 27],
    [5007, -1, 13, false, 18],
  ],
  bridges: [
    [29, true],
    [387],
    [763],
    [1090],
    [1484],
    [1814],
    [2222],
    [2381],
    [3146],
    [3542],
    [3892],
    [4295],
    [4732],
    [5147],
  ],
  gantries: [
    [283, 'KESTREL'],
    [896, 'RAINLINE'],
    [1274, 'KESTREL'],
    [2071, 'RAINLINE'],
    [3031, 'KESTREL'],
    [3797, 'RAINLINE'],
    [4527, 'KESTREL'],
    [5359, 'RAINLINE'],
  ],
  fences: [
    [0, 1632],
    [1692, 4073],
    [4145, 5414],
  ],
  lanes: [[848, 1480, [-3.4, 0, 3.4]]],
  signs: [
    [-153, 127, -1, crimson],
    [-111, 83, 1, ink, 'KESTREL'],
    [163, 448, 1, red],
    [380, 606, -1, ink],
    [714, 865, 1, crimson],
    [841, 1091, -1, ink, 'KESTREL'],
    [1194, 1483, 1, red],
    [1466, 1632, -1, crimson],
    [1711, 1953, 1, ink],
    [2023, 2251, -1, crimson],
    [2279, 2416, 1, ink, 'KESTREL'],
    [2475, 2706, -1, crimson],
    [2488, 2687, 1, ink],
    [2734, 2942, 1, red],
    [3071, 3321, -1, ink, 'KESTREL'],
    [3315, 3487, 1, red],
    [3536, 3819, -1, crimson],
    [3892, 4064, 1, ink],
    [4145, 4363, -1, red],
    [4484, 4701, 1, ink, 'KESTREL'],
    [4789, 4972, -1, crimson],
    [4988, 5234, 1, ink],
    [5185, 5255, -1, red],
  ],
  landmarks,
})
