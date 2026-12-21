import map from './miami.json' with { type: 'json' }
import { event, scarlet, white, terrace, crane, videoWall, flyover } from '../gp.js'
import { place, panel, ink, ivory, steel, ice, ribbon, sides } from '../raceway.js'
import { palm } from '../harbour.js'
import { waterMaterials } from '../water.js'
import { point } from '../../track.js'

const teal = [0.006, 0.46, 0.509, 8],
  coral = [0.88, 0.028, 0.205, 8],
  cyan = [0.008, 0.43, 0.589, 29],
  pink = [0.94, 0.04, 0.235, 29]

// Hard Rock Stadium's white canopy hangs from four corner masts.
// It is visible across the entire infield, including the back straight.
function stadium(b) {
  b.group(-147, 0, 131, -0.558, () => {
    b.box(0, 12, 0, 205, 27, 178, steel)
    for (const s of sides) {
      b.box(0, 38, 95 * s, 268, 2.45, 64, ivory)
      b.box(111 * s, 38, 0, 46, 2.45, 126, ivory)
      for (const k of sides) {
        const x = s * 120,
          z = k * 112
        b.cyl(x, 36, z, 1.61, 78, ivory, 0.87, null, 12)
        b.cyl(x, 75, z, 0.49, 1.69, [4, 0.1, 0.03, 5])
        for (const d of [23, 47, 78, 112]) {
          b.rod([x, 72, z], [x - s * d, 39, 126 * k], 0.215, ivory)
          b.rod([x, 72, z], [131 * s, 39, z - k * d], 0.215, ivory)
        }
        for (const dir of [1, -1]) b.rod([x, 4, z], [x + dir * 11, 37, z], 0.65, ivory)
      }
    }
    for (const a of [0, Math.PI, 0.5 * Math.PI, -0.5 * Math.PI]) {
      b.group(0, 0, 0, a, () => {
        const count = a % Math.PI ? 9 : 10
        const r = a % Math.PI ? 112 : 99
        for (let j = 0; j < count; j++) {
          const x = (j - (count - 1) * 0.5) * 22
          b.box(x, 13, r - 7, 22, 29, 14, ink)
          for (let l = 0; l < 3; l++) {
            panel(b, 2, x, 7 + 7.61 * l, r + 0.22, 21.8, 7.3, 6, 2, [0.87, 1.39, 1.34])
            b.box(x, 10.36 + 7.61 * l, r + 1.6, 22, 0.86, 6, l === 1 ? teal : ivory)
          }
          b.box(x + 10.2, 17, r + 3.1, 1.09, 39, 1.12, ivory)
          b.rod([x - 9, 24, r + 4], [x + 10, 37, r + 4], 0.48, ivory)
          b.box(x, 36.4, r + 12, 22, 1.27, 20, steel)
          b.box(x, 36, r + 22, 21.4, 0.15, 0.4, ice)
        }
      })
    }
  })
}
function marina(b) {
  // The mirrored apron here is a hospitality installation on dry land.
  b.group(-621, 0, 261, Math.PI / 2, () => {
    b.box(0, 0.09, 0, 64, 0.27, 91, [0.09, 0.61, 0.8, 22])
    b.patch(
      24,
      16,
      (u, v) => {
        const a = u * Math.PI * 2,
          r = 14.6 * (1 - 0.98 * v ** 4)
        return [r * Math.cos(a), 2.1 + 2.53 * Math.sin(a) + v ** 6, 40 - 80 * v]
      },
      ivory,
    )
    b.oval(0, 2.6, 39.7, 14.61, 2.32, 1.15, ivory)
    for (let j = 0; j < 4; j++) {
      const y = 4.34 + j * 2.68,
        w = 28 - 2 * j,
        d = 64 - j * 9
      b.round(0, y, 5, w, 0.6, d, 0.27, ivory)
      b.round(0, y + 1.35, 6.6, w - 3, 2.31, d - 6, 1.06, ink)
      b.box(0, y + 1.89, 6.6, w - 2.85, 0.13, d - 5.8, j % 2 ? teal : ice)
      for (const side of sides) {
        b.box(side * w * 0.48, y + 1, 5, 0.078, 0.1, d, steel)
        for (let k = 0; k < 11; k++)
          b.box(side * w * 0.48, y + 0.52, 5 + d * (k / 11 - 0.45), 0.09, 1, 0.081, ivory)
      }
    }
    b.round(0, 15, 6, 22, 0.69, 35, 0.29, ivory)
    for (const side of sides) {
      b.oval(side * 4, 16, 2, 1.88, 1.65, 1.85, ivory)
      for (let i = 0; i < 5; i++) palm(b, side * 28, 0.23, -35 + 16 * i, 9 + 4 * b.random())
    }
  })
}
function club(b) {
  // Beach Club pools inside the long right arc at Turn 12.
  place(
    b,
    3136,
    47,
    () => {
      b.box(0, 0, 0, 27, 1, 69, ivory)
      for (const s of sides) {
        b.box(0, 0.52, 16 * s, 18, 0.14, 24, [0.14, 0.84, 0.99, 22])
        for (let i = 0; i < 6; i++) palm(b, s * 11, 0.38, -28 + i * 11, 9 + 5 * b.random())
      }
    },
    0,
    1.57,
  )
  for (let i = 0; i < 9; i++) {
    const s = 2978 + i * 12
    place(b, s, 39, () => {
      b.box(0, 2, 0, 10, 5, 12, ink)
      b.box(-1, 4.74, 0, 11, 0.4, 12, ivory)
      b.box(-1, 8.48, 0, 11, 0.44, 12, ivory)
      b.box(-6.54, 8.44, 0, 0.24, 0.68, 12, i % 2 ? coral : teal)
      for (const z of [-5.6, 0, 5.6]) b.box(-5, 5, z, 0.28, 7, 0.28, ivory)
    })
  }
}
function suites(b, s, d, count, accent) {
  const side = Math.sign(d)
  for (let i = 0; i < count; i++)
    place(
      b,
      s + 10 * i,
      d,
      () => {
        b.box(0, 4.2, 0, 10, 9.1, 10.4, ink)
        for (const n of [0, 1]) {
          const y = 4.46 * n
          panel(b, 1, 0, y + 2.35, 5.25, 9.84, 4.3, 4, 1, [1.17, 1.67, 1.83])
          b.box(0, y + 4.62, 1.42, 10, 0.4, 14.7, ivory)
          b.box(0, y + 4.38, 8.81, 10, 0.69, 0.19, n === 0 ? accent : ivory)
          b.box(0, y + 1.32, 8.26, 10, 0.11, 0.08, steel)
          b.box(0, y + 4.05, 7.36, 9.1, 0.09, 0.16, ice)
          for (const x of [-4.78, 4.78]) b.box(x, 2.4 + y, 8.26, 0.15, 4.8, 0.15, ivory)
        }
        b.patch(
          6,
          6,
          (u, v) => [
            10 * u - 5,
            9.34 + 2.07 * (1 - Math.max(Math.abs(2 * u - 1), Math.abs(v * 2 - 1))),
            14 * v - 5.3,
          ],
          ivory,
        )
      },
      0,
      (-side * Math.PI) / 2,
    )
}
function landmarks(b, land) {
  stadium(b)
  marina(b)
  club(b)
  suites(b, 4910, -24, 8, teal)
  suites(b, 5034, -22, 5, coral)
  suites(b, 1630, 23, 11, teal)
  suites(b, 2196, 38, 10, coral)
  suites(b, 3623, -47, 13, teal)
  flyover(
    b,
    [
      [459, -71],
      [670, -87],
      [724, -97],
      [772, -71],
      [814, -30],
      [856, 80],
    ],
    13,
    9.5,
    [
      [459, -71],
      [524, -75],
      [579, -78],
      [622, -82],
      [682, -90],
      [714, -95],
      [790, -53],
      [827, 4],
      [856, 80],
    ],
  )
  flyover(
    b,
    [
      [400, -40],
      [604, -32],
      [729, -30],
      [765, -39],
      [803, -69],
      [841, -222],
    ],
    10,
    13,
    [
      [400, -40],
      [454, -38],
      [514, -36],
      [569, -34],
      [646, -31],
      [711, -30],
      [782, -52],
      [814, -111],
      [841, -222],
    ],
  )
  flyover(
    b,
    [
      [785, -293],
      [806, 371],
    ],
    24,
    8.6,
    [
      [785, -293],
      [789, -193],
      [794, -112],
      [797, -35],
      [800, 18],
      [801, 105],
      [802, 189],
      [804, 260],
      [806, 371],
    ],
  )
  terrace(b, -191, 42, -1, 18, { depth: 20, rise: 11, trim: coral, roof: ivory })
  for (const s of [-182, -146, -110, -74, -38, -2, 34])
    place(b, s, 20, () => {
      b.box(0, 13, 0, 14, 5.5, 36, ink)
      b.group(-7.09, 13, 0, -Math.PI / 2, () => panel(b, 1, 0, 0, 0, 36, 5.4, 8, 2))
      b.box(0, 15.92, 0, 19, 0.62, 36, ivory)
      b.box(-9.46, 15.51, 0, 0.58, 0.67, 36, teal)
    })
  for (const [a, end, side] of [
    [151, 281, -1],
    [332, 387, 1],
    [418, 528, -1],
    [921, 1019, 1],
    [1267, 1381, 1],
    [1504, 1558, 1],
    [1988, 2130, -1],
    [2921, 3018, 1],
    [3116, 3176, -1],
    [4646, 4790, 1],
    [4890, 4953, 1],
  ]) {
    for (const [j, m] of [cyan, white, pink, cyan].entries()) {
      const x = 9.16 + j * 1.03
      ribbon(
        b,
        [
          [side * x, 0.023],
          [side * (x + 1.05), 0.023],
        ],
        m,
        a,
        end,
      )
    }
  }
  for (const [start, n, d] of [
    [335, 7, -24],
    [515, 8, -17],
    [780, 9, -18],
    [1021, 7, -30],
    [1850, 6, -18],
    [2226, 10, 18],
    [2469, 7, -21],
    [2660, 6, 15],
    [2857, 8, -18],
    [3211, 7, 32],
    [3612, 20, -18],
    [4522, 10, -16],
    [4968, 6, -23],
  ]) {
    for (let i = 0; i < n; i++) {
      const { x, z } = point(start + i * 15, d)
      if (land.nearby(x, z).room > 5) palm(b, x, land.height(x, z), z, 8 + 9 * b.random())
    }
  }
  for (const [s, d] of [
    [208, -72],
    [1035, 68],
    [1482, 78],
    [2046, 49],
    [3140, -69],
    [3519, 58],
    [4739, 67],
    [5121, 55],
  ])
    crane(b, s, d)
  for (const [s, d, a] of [
    [197, 22, -0.72],
    [1010, -17, 0.57],
    [1334, 41, -0.49],
    [3123, -41, 0.4],
    [4719, -27, 0.58],
  ])
    videoWall(b, s, d, a)
}

export default event({
  map,
  ...waterMaterials,
  continuous: true,
  bracing: true,
  trim: teal,
  colors: ['#18c6c2', '#fff', '#f22574'],
  kerbs: [scarlet, white],
  paint: cyan,
  ground: [1.21, 0.92, 0.58, 21],
  relief: 0.037,
  sun: (sunny) => (sunny ? [0.97, 0.64, -0.37] : [-0.45, 0.079, 0.9]),
  spacing: 14,
  treeHeight: 14,
  forest(s, side, d, x, z) {
    if (x > -800 && x < 831 && z > -216 && z < 462) return 0
    return d > 48 ? 0.46 : 0.12
  },
  garages: [[-194, 22, 1]],
  stands: [
    [83, -1, 6, true, 21],
    [172, -1, 11, true, 57],
    [346, 1, 7, false, 48],
    [484, 1, 5, true, 24],
    [924, 1, 8, true, 49],
    [1204, 1, 11, true, 51],
    [1377, 1, 5, true, 47],
    [1484, 1, 6, true, 36],
    [2937, 1, 6, true, 55],
    [3090, -1, 9, true, 46],
    [4635, 1, 9, true, 52],
    [4763, 1, 6, true, 54],
    [4844, 1, 8, true, 46],
  ],
  bridges: [[23, true], [544], [922], [1657], [1980], [2285], [2739], [3207], [3657], [4206], [4599], [5150]],
  gantries: [
    [169, 'KESTREL'],
    [1166, 'RAINLINE'],
    [2472, 'RAINLINE'],
    [2926, 'KESTREL'],
    [3934, 'RAINLINE'],
    [4705, 'KESTREL'],
  ],
  fences: [[0, 5412]],
  signs: [
    [-179, 156, -1, teal],
    [-211, 110, 1, ink, 'KESTREL'],
    [171, 312, -1, coral],
    [368, 547, 1, teal],
    [612, 1023, -1, ink, 'KESTREL'],
    [912, 1081, 1, teal],
    [1111, 1521, 1, coral],
    [1542, 1831, -1, teal],
    [1865, 2251, 1, ink, 'KESTREL'],
    [2088, 2341, -1, coral],
    [2421, 2702, 1, teal],
    [2886, 3024, 1, ink, 'KESTREL'],
    [3049, 3253, -1, teal],
    [3286, 3443, 1, coral],
    [3341, 3514, -1, ink, 'KESTREL'],
    [3524, 3900, 1, teal],
    [3970, 4540, -1, ink, 'KESTREL'],
    [4212, 4498, 1, coral],
    [4540, 4794, 1, ink, 'KESTREL'],
    [4839, 5101, 1, teal],
    [5156, 5218, -1, coral],
  ],
  landmarks,
})
