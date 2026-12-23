import map from './singapore.json' with { type: 'json' }
import { event, scarlet, white, terrace, flyover, crane, videoWall } from '../gp.js'
import { place, panel, ink, steel, ivory, warm, ice, red, ribbon } from '../raceway.js'
import { lakes, waterMaterials } from '../water.js'
import { tower, skyline } from '../city.js'
import { palm } from '../harbour.js'
import { observationWheel } from '../wheel.js'
import { barrier, point } from '../../track.js'

const teal = [0.006, 0.225, 0.161, 8],
  indigo = [0.041, 0.039, 0.181, 8],
  purple = [0.79, 0.084, 2.25, 5],
  gold = [1.83, 0.77, 0.174, 5]
const stone = [0.77, 0.68, 0.55, 8],
  blue = [0.019, 0.13, 0.426, 29]

// River mouth, the promenade, the reclaimed platform and the harbour shore.
// Water lies under Anderson and Esplanade bridges.
const bay = [
  [-1850, 455],
  [-1548, 453],
  [-1490, 473],
  [-1393, 487],
  [-1310, 402],
  [-1269, 391],
  [-1212, 369],
  [-1137, 352],
  [-1050, 421],
  [-874, 342],
  [-798, 296],
  [-776, 305],
  [-598, 312],
  [-578, 331],
  [-446, 344],
  [-428, 312],
  [-349, 322],
  [-311, 369],
  [-226, 414],
  [-63, 422],
  [37, 366],
  [91, 283],
  [113, 26],
  [85, -311],
  [180, -457],
  [624, -465],
  [754, 579],
  [494, 915],
  [266, 663],
  [25, 518],
  [-92, 491],
  [-175, 494],
  [-266, 510],
  [-413, 541],
  [-472, 575],
  [-523, 587],
  [-573, 731],
  [-754, 1063],
  [-883, 1033],
  [-1110, 849],
  [-1119, 681],
  [-1133, 606],
  [-1151, 547],
  [-1175, 520],
  [-1235, 530],
  [-1283, 561],
  [-1464, 583],
  [-1654, 548],
  [-1850, 572],
]

function anderson(b) {
  const begin = 2756,
    end = 2826
  // Three steel trusses carry two parallel lanes. Since 2015 the race uses the left span.
  for (const x of [-7.8, 7.8, 21.8]) {
    const arch = (t) => 5.96 + 7.5 * Math.sin(Math.PI * t)
    const pt = (t, h) => point(begin + (end - begin) * t, x, h).toArray()
    for (let i = 0; i < 20; i++) {
      const t = i / 20,
        u = (i + 1) / 20
      const h = arch(t),
        k = arch(u)
      for (const dy of [0, 0.83]) {
        b.rod(pt(t, h + dy), pt(u, k + dy), 0.22, ivory, 0.22, 6)
        b.rod(pt(t, 0.67 + dy), pt(u, 0.67 + dy), 0.13, steel, 0.13, 5)
      }
      b.rod(pt(t, 0.9), pt(t, h + 0.79), 0.153, stone, 0.153, 6)
      b.rod(pt(t, h), pt(u, k + 0.81), 0.11, stone, 0.11, 5)
      b.rod(pt(t, h + 0.84), pt(u, k + 0.84), 0.083, gold, 0.083, 5)
      if (i % 2 === 0) b.rod(pt(t, 1.3), pt(u, k), 0.072, steel, 0.072, 5)
    }
    for (const s of [begin, end])
      place(b, s, x, () => {
        b.box(0, 2.86, 0, 1.46, 10.94, 2, stone)
        for (let j = 0; j < 12; j++) b.box(0, 0.71 * j, 0, 1.52, 0.62, 2.09, ivory)
        b.box(0, 8.48, 0, 1.96, 0.29, 2.5, ivory)
        b.box(0, 8.94, 0, 1.51, 0.66, 1.93, stone)
        b.oval(0, 9.49, 0, 0.4, 0.56, 0.4, warm)
      })
  }
  for (const s of [begin, end]) {
    for (const [cx, r] of [
      [0, 7.84],
      [14.8, 7.1],
    ])
      place(b, s, cx, () => {
        b.box(0, 7.12, 0, r * 2, 0.68, 1.96, stone)
        b.box(0, 7.56, 0, r * 2, 0.22, 2.14, ivory)
        b.box(0, 7.66, 1.115, r * 2, 0.09, 0.11, warm)
        b.patch(
          32,
          1,
          (u, v) => [r * (u * 2 - 1), v ? 6.86 : 4.7 + 2.01 * Math.sqrt(1 - (2 * u - 1) ** 2), 0.98],
          ivory,
        )
        for (const side of [-1, 1]) {
          b.box(side * (r - 0.59), 4.17, 0, 0.36, 5.51, 2.18, ivory)
          b.box(side * (r - 0.78), 5.03, 1.14, 0.18, 2.34, 0.15, warm)
        }
      })
  }
  for (let s = 2764; s < 2826; s += 9) {
    const y = 5.8 + 7.4 * Math.sin((Math.PI * (s - begin)) / (end - begin))
    place(b, s, 0, () => {
      b.box(7, y, 0, 29.3, 0.24, 0.31, ivory)
      b.box(0, y - 0.18, 0, 6.6, 0.15, 0.38, warm)
    })
  }
  ribbon(
    b,
    [
      [-8, -0.1],
      [22, -0.1],
      [22, -1.34],
      [-8, -1.34],
    ],
    ink,
    2751,
    2832,
    2,
  )
}

function colonnade(b, x, z, a, n, h) {
  b.group(x, -2, z, a, () => {
    const w = n * 7
    for (const dir of [-1, 1])
      b.group(dir * (w * 0.5 + 3.6), 0, -12, (dir * Math.PI) / 2, () => {
        panel(b, 0, 0, h * 0.5, 0, 24, h - 3, 6, 6, [1.2, 1.16, 0.85])
        for (const k of [-10.2, -4, 4, 10.2]) b.box(k, h * 0.5, 0.34, 0.92, h, 0.69, stone)
        b.box(0, h - 2.37, 0.95, 24, 0.15, 0.35, gold)
      })
    b.box(0, h * 0.5, -12, w + 7, h, 24, stone)
    for (const y of [5, h - 3, h]) b.box(0, y, -11.4, w + 9, 1, 29, ivory)
    for (let i = 0; i < n; i++) {
      const u = 7 * (i - (n - 1) * 0.5)
      panel(b, 0, u, h * 0.5 + 0.9, 0.14, 6.94, h - 4, 2, 6, [1.22, 0.96, 0.6])
      b.cyl(u, 0.5 * h + 1, 2.35, 0.86, h - 8, ivory, 0.68, null, 9)
      b.cyl(u, 5.91, 2.35, 1.08, 1.81, stone, 1.02, null, 8)
      b.cyl(u, h - 4, 2.35, 0.77, 1.27, ivory, 1.14, null, 8)
      b.box(u, 5.58, 2.97, 1.26, 0.14, 0.36, warm)
    }
    b.box(0, h + 1.97, -9, w - 2, 3.8, 16, steel)
    b.box(0, h - 2.37, 3.16, w + 8, 0.15, 0.24, gold)
  })
}

// Esplanade's twin shells have staggered triangular aluminium sunshades.
function esplanade(b, x, z, rotation) {
  b.group(x, 1, z, rotation, () => {
    const dome = (u, v, h = 0) => {
      const a = Math.PI * 2 * u,
        t = 1.57 * v
      return [
        (43 + h) * Math.cos(a) * Math.cos(t),
        7 + (28 + h) * Math.sin(t),
        (34 + h) * Math.sin(a) * Math.cos(t),
      ]
    }
    b.cyl(0, 1, 0, 32, 12.5, ink, 34)
    b.patch(44, 17, (u, v) => dome(u, v), [0.038, 0.052, 0.079, 8])
    for (let j = 0; j < 15; j++) {
      const n = 2 * Math.ceil(24 * Math.cos(j * 0.094))
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5 * (j % 2)) / n,
          v = j / 16
        const a = dome(u, v, 0.29),
          c = dome(u + 1 / n, v, 0.29),
          top = dome(u + 0.5 / n, v + 0.066, 1.9)
        b.patch(1, 1, (t, q) => (q ? top : t ? c : a), (j + i) % 6 ? stone : warm)
      }
    }
    for (let i = 0; i < 40; i++) b.rod(dome(i / 40, 0), dome((i + 1) / 40, 0), 0.26, warm, 0.26, 6)
  })
}

function sands(b) {
  b.group(-410, 0, 900, -2.047, () => {
    for (const dx of [-111, 0, 111]) {
      tower(b, dx, -3, 0, 72, 48, 195, 0, 1, [0.71, 0.89, 1.01])
      for (const side of [-1, 1]) {
        for (let i = 0; i < 10; i++) b.box(dx - 35.8 + i * 7.9, 95, 24.45 * side, 0.69, 192, 1.14, ivory)
        for (const z of [-20, 20]) b.box(dx + 36.14 * side, 95, z, 0.42, 192, 4, stone)
        b.box(dx + 36.38 * side, 95, 24.07, 0.59, 192, 0.64, gold)
      }
    }
    b.box(0, 196, 0, 318, 9, 47, stone)
    for (const x of [-159, 159]) b.cyl(x, 196, 0, 23.5, 9, stone, 23.5)
    for (const side of [-1, 1]) {
      b.box(0, 200.3, side * 23.69, 318, 1.23, 0.67, warm)
      b.box(0, 192.05, side * 23.69, 318, 0.64, 0.65, gold)
    }
    b.box(14, 202, 0, 239, 3.4, 29, ink)
    for (let x = -129; x < 139; x += 12) b.oval(x, 205.7, 6, 6, 4.7, 5, [0.031, 0.127, 0.072, 8])
  })
}

function lightTruss(b, start, end, side) {
  const offset = (s) => side * (barrier(s, side) - 0.34)
  const pt = (s, y) => point(s, offset(s), y).toArray()
  for (let s = start; s < end; s += 4) {
    const d = Math.min(end, s + 4)
    for (const h of [9.44, 10]) b.rod(pt(s, h), pt(d, h), 0.062, ivory, 0.062, 5)
    b.rod(pt(s, 9.44), pt((s + d) / 2, 10), 0.046, steel, 0.046, 4)
    b.rod(pt((s + d) / 2, 10), pt(d, 9.44), 0.046, steel, 0.046, 4)
    place(b, s, offset(s), () => {
      b.box(0, 9.27, 0, 0.68, 0.32, 1.42, ink)
      b.box(-side * 0.076, 9.09, 0, 0.64, 0.12, 1.33, [3.2, 3.55, 3.73, 5], 0, [0, 0, -0.55 * side])
      if ((s - start) % 20 === 0) {
        b.box(side * 0.93, 5.08, 0, 0.145, 10, 0.23, steel)
        b.box(side * 0.47, 9.94, 0, 1.13, 0.19, 0.24, ivory)
      }
    })
  }
}

function landmarks(b, land, sunny, rotors, water, geo) {
  for (const [a, end, side] of [
    [-86, 182, 1],
    [917, 1565, -1],
    [2146, 2450, 1],
    [2960, 3240, -1],
    [3241, 3436, 1],
    [3736, 4116, 1],
    [4335, 4503, -1],
  ])
    lightTruss(b, a, end, side)
  skyline(
    b,
    land,
    geo.buildings,
    (x, z) => (x > -510 && x < -265 && z > 721 && z < 1082) || (x > -1040 && x < -890 && z > 100 && z < 323),
  )
  sands(b)
  esplanade(b, -999, 262, 0.44)
  esplanade(b, -943, 177, 0.79)
  colonnade(b, -1224, 583, 2.185, 14, 30)
  colonnade(b, -1206, 608, 1.705, 6, 30)
  tower(b, -1169, -2, 661, 23, 126, 14, -0.138, 1, [1.13, 1.04, 0.92])
  tower(b, -1062, -2, 809, 62, 70, 111, 0.23, 1)
  tower(b, -1211, -2, 763, 64, 61, 163, 0.21, 2)
  tower(b, -1024, -2, 831, 36, 49, 97, 0.27, 0)
  colonnade(b, -1374, 144, 1.083, 24, 23)
  tower(b, -770, -3, 93, 123, 54, 102, -0.059, 2)
  tower(b, -547, -3, 138, 88, 52, 135, -0.058, 1)
  // Hotel, offices, and convention halls on the north side of the circuit.
  tower(b, -759, -2, -193, 149, 97, 46, -0.53, 0)
  tower(b, -1167, -2, -214, 65, 58, 214, 0.5, 2)
  tower(b, -918, -2, -274, 64, 61, 195, 0.51, 1)
  tower(b, -1086, -2, -268, 85, 54, 132, 0.52, 3)
  anderson(b)
  observationWheel(b, rotors, -110, 2, 255, 0.66, 75, {
    count: 28,
    period: 1800,
    lights: [0.163, 0.594, 3.33, 5],
  })
  b.group(-110, 0, 255, 0.66, () => {
    b.box(0, 1, 0, 102, 12, 59, ink)
    for (const side of [-1, 1]) {
      for (let i = -45; i < 50; i += 10) panel(b, 1, i, 4, 29.66 * side, 10, 5.6, 3, 2, [0.81, 0.9, 1.45])
      b.box(0, 7.1, 29.7 * side, 103, 0.31, 0.4, purple)
      b.box(0, 1.15, 29.7 * side, 103, 0.31, 0.4, ice)
    }
  })
  flyover(
    b,
    [
      [218, -278],
      [-22, -232],
      [-86, -214],
      [-132, -187],
      [-176, -147],
      [-209, -116],
      [-244, -63],
      [-262, -10],
      [-272, 44],
      [-279, 228],
      [-288, 491],
      [-298, 904],
    ],
    25,
    14.4,
    [
      [114, -258],
      [-83, -216],
      [-138, -181],
      [-212, -111],
      [-251, -45],
      [-277, 112],
      [-279, 195],
      [-282, 281],
      [-286, 389],
      [-288, 497],
      [-295, 647],
      [-296, 795],
    ],
  )
  terrace(b, -109, 173, 1, 12, { depth: 19, rise: 11, base: 2, trim: indigo, bracing: true, roof: null })
  for (let s = -167; s <= 122; s += 12)
    place(b, s, -18.54, () => {
      b.box(0, 11.86, 0, 15, 3.4, 11.94, ink)
      b.group(7.59, 11.89, 0, Math.PI / 2, () => panel(b, 1, 0, 0, 0, 12, 3, 5, 1, [0.68, 1.18, 1.67]))
      b.box(0, 13.66, 0, 18, 0.42, 12.11, ivory)
      b.box(9.07, 13.71, 0, 0.18, 0.16, 12.16, purple)
    })
  for (const [a, end, d] of [
    [463, 691, 39],
    [792, 866, -41],
    [1042, 1200, 29],
    [1669, 1836, 38],
    [2156, 2388, -46],
    [2401, 2671, 35],
    [3188, 3380, -21],
    [3686, 4090, 24],
    [4605, 4772, 38],
  ]) {
    for (let s = a; s < end; s += 21.5 + b.random() * 9) {
      const { x, z } = point(s, d + b.random() * 4)
      if (land.nearby(x, z).room > 10 && !water.contains(x, z))
        palm(b, x, land.height(x, z), z, 9 + b.random() * 8)
    }
  }
  for (const [s, d] of [
    [252, 65],
    [506, 38],
    [803, -69],
    [1529, -45],
    [2451, -73],
    [3248, -64],
    [3867, 43],
    [4221, 72],
    [4686, 53],
  ])
    crane(b, s, d)
  for (const [s, d, a] of [
    [213, -18, 0.41],
    [398, 39, -0.6],
    [1593, -19, 0.71],
    [2325, 27, -0.67],
    [4109, 25, -0.68],
    [4529, 37, -0.7],
  ])
    videoWall(b, s, d, a)
}

export default event({
  map,
  wall: [0.42, 0.425, 0.416, 8],
  continuous: true,
  bracing: true,
  trim: indigo,
  colors: ['#dc204a', '#ffffff', '#e50d36'],
  kerbs: [scarlet, white],
  paint: blue,
  secondaryKerb: [1, 0.245, 0.009, 29],
  escapeLine: [1, 0.245, 0.009, 29],
  ...waterMaterials,
  water: () => lakes([{ points: bay }], -3.23, [0.021, 0.123, 0.208, 22]),
  sun: () => [-0.43, 0.93, -0.28],
  relief: 0.02,
  meadow: false,
  ground: [0.116, 0.135, 0.151, 8],
  verge: [0.195, 0.191, 0.197, 8],
  apron: [0.14, 0.143, 0.152, 8],
  lanes: [
    [974, 1618, [-1.85, 1.85]],
    [1744, 1837, [0]],
    [1933, 2031, [-1.85, 1.85]],
    [2207, 2459, [0]],
    [3012, 3418, [-1.85, 1.85]],
    [3775, 4153, [-1.85, 1.85]],
  ],
  garages: [[-167, 25, -1]],
  stands: [
    [189, 1, 6, false, 29],
    [271, 1, 6, false, 34],
    [348, -1, 5, false, 22],
    [421, 1, 7, false, 35],
    [617, -1, 6, true, 16],
    [763, 1, 6, false, 14],
    [1459, 1, 13, false, 17],
    [2151, -1, 8, false, 15],
    [2310, -1, 10, false, 16],
    [2586, 1, 6, false, 18],
    [4304, 1, 7, false, 24],
    [4418, 1, 9, false, 19],
    [4649, 1, 8, false, 28],
  ],
  bridges: [
    [29, true],
    [211],
    [553],
    [798],
    [1229],
    [1560],
    [1798],
    [2049],
    [2291],
    [2596],
    [3640],
    [4059],
    [4521],
    [4769],
  ],
  gantries: [
    [1002, 'KESTREL'],
    [1410, 'RAINLINE'],
    [1931, 'KESTREL'],
    [2453, 'RAINLINE'],
    [3833, 'RAINLINE'],
    [4385, 'KESTREL'],
  ],
  fences: [
    [0, 2754],
    [2829, 4927],
  ],
  signs: [
    [-144, 204, 1, indigo],
    [-133, 159, -1, teal],
    [216, 420, 1, red],
    [441, 625, -1, teal],
    [645, 865, 1, ink, 'KESTREL'],
    [848, 1175, -1, indigo],
    [1219, 1490, 1, teal],
    [1512, 1691, 1, red],
    [1846, 2042, -1, indigo],
    [2156, 2407, -1, teal],
    [2243, 2418, 1, ink, 'KESTREL'],
    [2482, 2676, 1, red],
    [2872, 3242, 1, teal],
    [3210, 3452, -1, [0.026, 0.4, 0.64, 8]],
    [3462, 3700, -1, red, 'KESTREL'],
    [3654, 3911, 1, indigo],
    [3815, 4077, -1, teal],
    [4118, 4241, -1, red],
    [4318, 4492, 1, indigo],
    [4572, 4775, 1, teal],
  ],
  landmarks,
})
