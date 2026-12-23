import map from './baku.json' with { type: 'json' }
import { event, scarlet, white, terrace, crane, videoWall } from '../gp.js'
import { fan } from '../../grove.js'
import { place, panel, ink, steel, ivory, warm, ice, red } from '../raceway.js'
import { lakes, waterMaterials } from '../water.js'
import { tower, skyline } from '../city.js'
import { point, barrier } from '../../track.js'

const sand = [0.78, 0.654, 0.489, 23],
  coping = [0.873, 0.776, 0.632, 23]
const aqua = [0.044, 0.478, 0.639, 8],
  indigo = [0.023, 0.051, 0.157, 8],
  sea = [0.008, 0.232, 0.149, 8]
const tau = Math.PI * 2
// The ramparts follow the uphill road, with round bastions sitting
// behind the wall on the inside of the double kink.
function fortress(b, start, end, side = -1) {
  const edge = (s, v, h) => point(s, side * (barrier(s, side) + 1.2 + v), h).toArray()
  const top = (s) => 10.53 + 0.25 * Math.sin(s * 0.051) + 0.07 * Math.sin(s * 0.52)
  const skin = (x, y, j, k, m) =>
    b.patch(
      1,
      Math.ceil((end - start) / 1.53),
      (u, v) => {
        const s = start + (end - start) * v
        const h = u ? k : y
        return edge(s, u ? j : x, h < 0 ? h : top(s) - h)
      },
      m,
    )
  skin(0, -5, 0.68, 0.8, sand)
  skin(0.68, 0.8, 0.49, 0.5, coping)
  skin(0.49, 0.5, 0.49, 0, sand)
  skin(0.49, 0, 2.14, 0, coping)
  skin(2.14, 0, 2.14, -4, sand)
  for (let s = start + 1; s < end; s += 1.51)
    place(b, s, side * (barrier(s, side) + 2.32), () => {
      b.box(0, top(s) + 0.48, 0, 1.18, 1.05, 0.86, sand)
      b.box(0, top(s) + 1.036, 0, 1.23, 0.137, 0.9, coping)
      if (b.random() < 0.42) b.box(-side * 0.628, top(s) - 2.36, 0, 0.15, 0.73, 0.11, ink)
    })
}
function bastion(b, s, d, r, h) {
  place(b, s, d, () => {
    b.cyl(0, (h - 5) * 0.5, 0, r + 0.86, h + 5, sand, r, null, 23)
    b.cyl(0, h, 0, r, 0.76, coping, r + 0.52, null, 23)
    b.cyl(0, h + 0.5, 0, r + 0.54, 0.31, sand, r + 0.54, null, 23)
    for (let i = 0; i < 18; i++)
      b.group(0, 0, 0, (2 * Math.PI * i) / 18, () => {
        b.box(0, h + 1.23, r, 0.98, 1.21, 0.97, sand)
        b.box(0, h + 1.88, r, 1.08, 0.18, 1.09, coping)
        b.box(0, h - 0.56, r - 0.03, 0.46, 0.99, 0.53, coping)
        if (i % 2) b.box(0, h - 2.37, r + 0.1, 0.138, 0.81, 0.21, ink)
      })
  })
}

// Curved glazed faces sweeping up to a different pointed crown on each tower.
function flame(b, x, z, h, yaw) {
  b.group(x, 31, z, yaw, () => {
    const shell = (u, v, r = 1) => {
      const a = tau * u
      const section = 1 - 0.12 * v - 0.86 * Math.pow(v, 6)
      const lip = 27 * Math.pow(v, 3)
      return [39 * r * section * Math.cos(a) - lip, h * v - 15, 28 * r * section * Math.sin(a) + lip * 0.41]
    }
    b.patch(30, 26, (u, v) => shell(u, v), [0.055, 0.184, 0.259, 27])
    for (let i = 1; i < 37; i++) {
      const h = i / 37
      b.patch(30, 1, (u, v) => shell(u, h + v * 0.0034, 1.016), i % 4 ? steel : aqua)
    }
    for (let i = 0; i < 20; i++)
      b.patch(1, 18, (u, v) => shell((i + u * 0.054) / 20, v, 1.017), i % 5 ? steel : ice)
    b.oval(...shell(0, 1), 0.6, 0.6, 0.6, [3, 0.08, 0.008, 5])
  })
}

function maiden(b) {
  place(b, 4562, -44, () => {
    b.cyl(0, 10, 0, 10.36, 35, sand, 8.48, null, 43)
    b.box(-4, 9, -12, 6, 36, 13, sand)
    b.cyl(0, 27.56, 0, 8.66, 0.57, coping, 8.66, null, 42)
    for (let i = 0; i < 14; i++) {
      const y = 8.2 + i * 1.35,
        r = 9.76 - i * 0.084
      b.cyl(0, y, 0, r, 0.63, coping, r, null, 40)
    }
    for (let i = 0; i < 4; i++) b.box(9.89 - i * 0.256, 6.52 + 4.49 * i, 0, 1.21, 1.74, 0.61, ink)
  })
}

function government(b) {
  // Deep arcades and square towers behind the pits on Azadliq Square.
  b.group(-82, 0.5, -186, 0.408, () => {
    b.box(0, 15, 0, 142, 36, 35, sand)
    for (const x of [-63, -25, 0, 25, 63]) {
      const h = x === 0 ? 39 : 33
      b.box(x, 17, 17, 24, h, 15, coping)
      for (let j = 0; j < 3; j++) b.box(x, 7 + 11 * j, 24.67, 25, 0.76, 1.38, ivory)
      for (let i = -2; i <= 2; i++) {
        b.box(x + 3.91 * i, 22, 24.51, 2.25, 10, 1, ink)
        b.oval(x + 3.91 * i, 26.8, 24.66, 1.13, 1.3, 0.57, ink)
        b.box(x + 3.91 * i, 11, 24.51, 2.21, 4.52, 0.88, ink)
      }
      for (const side of [-1, 1]) {
        const u = x + side * 11.54
        b.box(u, 18, 23, 3.8, h + 4, 4, coping)
        b.box(u, h + 2.7, 23, 4.27, 1.15, 4.38, ivory)
      }
    }
    for (const side of [-1, 1])
      for (let i = 0; i < 7; i++) {
        const x = (34 + i * 3.1) * side
        b.box(x, 17, 18.3, 1.16, 30, 1.48, coping)
        b.box(x + 1.6, 17, 17.58, 1.65, 22, 0.55, ink)
      }
    b.cyl(0, 43, 20, 0.172, 14, steel)
    for (const [j, color] of [sea, red, aqua].entries())
      b.patch(
        12,
        1,
        (u, v) => [u * 8, 45 + 1.46 * (j + v) + 0.37 * Math.sin(5.4 * u), 20 + 0.54 * Math.sin(8 * u)],
        color,
      )
  })
}

// Bay windows, limestone cornices and wrought-iron balconies sit above the fence.
function boulevard(b, land, start, end, side, setback, stories) {
  for (let s = start; s < end - 10; s += 15) {
    const pos = point(s, side * (setback + 7.5))
    if (land.nearby(pos.x, pos.z).room < 9) continue
    place(
      b,
      s,
      side * setback,
      () => {
        const h = 3.68 * (stories + Math.floor(b.random() * 3) - 1)
        const paint = [coping, sand, [0.79, 0.641, 0.414, 8], [0.63, 0.442, 0.284, 8]][
          Math.floor(b.random() * 4)
        ]
        b.box(0, (h - 5) / 2, -7.4, 15.3, h + 5, 14.6, paint)
        b.box(0, h, -7, 15.53, 0.76, 15.57, coping)
        b.box(0, h + 1.32, -8, 14.91, 2.26, 12.41, steel)
        panel(b, 0, 0, (h + 3.8) * 0.5, 0.04, 13.3, h - 4.91, 4, stories - 1, [1.21, 1.02, 0.841])
        for (const x of [-6.74, -3.3, 0, 3.3, 6.74]) b.box(x, h * 0.5, 0.13, 0.43, h, 0.51, paint)
        b.box(0, 4, 0.21, 15.1, 0.64, 0.77, coping)
        for (const [a, x, z] of [
          [Math.PI, 0, -14.8],
          [Math.PI / 2, 7.77, -7.42],
          [-Math.PI / 2, -7.77, -7.42],
        ]) {
          b.group(x, 0, z, a, () => {
            panel(b, 2, 0, (h + 3.8) * 0.5, 0, 13.13, h - 4.9, 4, stories - 1, [1.02, 1.03, 1.016])
            for (let i = 4; i < h; i += 3.67) b.box(0, i, 0.07, 14.61, 0.33, 0.32, coping)
          })
        }
        for (const j of [-3.23, 3.23]) b.box(j, 1.72, 0.067, 2.1, 3.48, 0.1, ink)
        if (b.random() > 0.63) {
          b.box(0, 4.27, 0.97, 12, 0.21, 1.93, indigo, 0, [0.18, 0, 0])
          b.box(0, 3.8, 1.89, 12, 0.57, 0.07, aqua)
        }
        for (let y = 7.6; y < h - 2; y += 3.67) {
          b.box(0, y, 0, 15, 0.29, 1.24, paint)
          if (b.random() < 0.58) {
            b.box(0, y, 0.72, 7.86, 0.34, 1.69, coping)
            for (const d of [0.53, 1.18]) b.box(0, y + d, 1.49, 7.96, 0.07, 0.07, ink)
            for (let i = -7; i <= 7; i++) b.box(0.554 * i, y + 0.62, 1.49, 0.067, 1.17, 0.067, ink)
          }
        }
      },
      0,
      (-side * Math.PI) / 2,
    )
  }
}

// Ornamental double lanterns line the long avenues.
function avenue(b, land, a, end, side, trees = true) {
  for (let s = a; s < end; s += 32) {
    const d = side * (barrier(s, side) + 2.35)
    place(b, s, d, () => {
      b.cyl(0, 3.8, 0, 0.139, 10.4, ink, 0.079, null, 6)
      b.cyl(0, 0.62, 0, 0.38, 3, steel, 0.23, null, 6)
      for (const k of [-1, 1]) {
        b.rod([0, 8.52, 0], [0, 9.25, 1.05 * k], 0.061, ink, 0.054, 5)
        b.rod([0, 9.25, 1.05 * k], [0, 9.14, 1.51 * k], 0.064, ink, 0.045, 5)
        b.cyl(0, 9.56, 1.49 * k, 0.27, 0.68, warm, 0.36, null, 8)
        b.cyl(0, 10.06, 1.49 * k, 0.497, 0.42, ink, 0.021, null, 8)
      }
    })
    if (!trees) continue
    const p = point(s + 11, side * (barrier(s + 11, side) + 5.58))
    if (land.nearby(p.x, p.z).room < 5) continue
    const h = 10 + 6 * b.random(),
      id = Math.floor(b.random() * 6),
      yaw = 2 * b.random()
    b.cyl(p.x, p.y + 1.5, p.z, 0.257, 8, ink, 0.18, null, 6)
    for (const a of [yaw, yaw + Math.PI * 0.5]) fan(b, id, p.x, p.y - 1.6, p.z, 9.57, h, a, 0, 0.9)
  }
}
function landmarks(b, land, sunny, rotors, water, geo) {
  for (const [a, end, side, trees] of [
    [253, 412, -1],
    [586, 1322, 1],
    [677, 1291, -1],
    [1435, 1531, 1],
    [1689, 1862, 1],
    [2175, 2304, 1],
    [2884, 3110, 1, false],
    [3168, 3441, 1],
    [3738, 3875, 1],
    [4138, 4328, -1],
    [5011, 5655, -1],
    [5032, 5734, 1],
  ])
    avenue(b, land, a, end, side, trees)
  skyline(
    b,
    land,
    geo.buildings,
    (x, z) => (x < -2180 && z > 1280) || (x > -207 && x < 50 && z > -266 && z < -56),
  )
  government(b)
  tower(b, 293, -2, -287, 58, 77, 142, 0.36, 1)
  tower(b, 513, -2, -358, 89, 82, 127, 0.23, 2)
  tower(b, -313, -2, -74, 59, 48, 129, 0.41, 1)
  flame(b, -2335, 1426, 182, 0.34)
  flame(b, -2259, 1331, 167, -0.9)
  flame(b, -2235, 1506, 201, 1.78)
  maiden(b)
  fortress(b, 2593, 2731)
  fortress(b, 2791, 3036)
  fortress(b, 3062, 3130)
  fortress(b, 3348, 3522)
  for (const [s, x, r, h] of [
    [2616, -13, 5.9, 13],
    [2675, -13.1, 4.64, 12.4],
    [2701, -14.5, 4.52, 13],
    [2807, -15.71, 5, 12],
    [2884, -15.4, 5.2, 12.8],
    [2981, -16.3, 5.42, 12],
    [3090, -16, 5.03, 13.2],
    [3396, -16.58, 5.36, 14],
    [3498, -15, 4.86, 12.7],
  ])
    bastion(b, s, x, r, h)
  for (const a of [
    [221, 496, 1, 27, 6],
    [272, 439, -1, 22, 6],
    [580, 939, 1, 19, 6],
    [672, 957, -1, 24, 5],
    [963, 1350, 1, 19, 4],
    [1019, 1325, -1, 22, 5],
    [1449, 1583, 1, 22, 5],
    [1698, 1878, 1, 18, 5],
    [1745, 1880, -1, 21, 6],
    [2080, 2352, 1, 19, 4],
    [2452, 2583, 1, 16, 5],
    [2579, 2684, 1, 13, 4],
    [2744, 2779, 1, 14, 4],
    [2829, 3113, 1, 14, 4],
    [3233, 3471, 1, 18, 4],
    [3704, 3847, 1, 22, 5],
    [4139, 4347, -1, 26, 4],
    [4645, 4869, -1, 17, 5],
    [5018, 5701, -1, 36, 6],
  ])
    boulevard(b, land, ...a)
  terrace(b, -186, 66, 1, 16, { depth: 20, rise: 11, base: 2, trim: aqua, roof: ivory, bracing: true })
  for (const [s, d] of [
    [238, 47],
    [508, 68],
    [1269, -39],
    [1589, -60],
    [2119, 53],
    [2799, 49],
    [3282, 39],
    [3575, 72],
    [3908, -48],
    [4573, 36],
    [5117, 58],
    [5595, 47],
  ])
    crane(b, s, d)
  for (const [s, d, a] of [
    [131, -22, 0.54],
    [493, -26, 0.6],
    [1378, -32, 0.63],
    [2222, 26, -0.64],
    [2577, 24, -0.58],
    [3548, -24, 0.64],
    [3919, -28, 0.57],
    [5084, 24, -0.64],
  ])
    videoWall(b, s, d, a)
}

export default event({
  map,
  continuous: true,
  bracing: true,
  trim: aqua,
  wall: [0.54, 0.52, 0.49, 8],
  colors: ['#029bcb', '#e42c3e', '#079262'],
  kerbs: [scarlet, white],
  paint: [0.026, 0.404, 0.657, 29],
  ...waterMaterials,
  textures: { ...waterMaterials.textures, limestone: 'limestone.png' },
  surfaces: [
    ...waterMaterials.surfaces,
    { id: 23, texture: 'limestone', projection: 'triplanar', roughness: 0.92, relief: 0.074, tileSize: 5.86 },
  ],
  water: () =>
    lakes(
      [
        {
          points: [
            [-1649, 1425],
            [-1366, 1217],
            [-1193, 1017],
            [-1084, 862],
            [-836, 665],
            [-671, 569],
            [-366, 454],
            [17, 266],
            [292, 142],
            [954, -189],
            [1000, 2242],
            [-1904, 2242],
          ],
        },
      ],
      -4.26,
      [0.071, 0.35, 0.46, 22],
    ),
  relief: 0.7,
  meadow: false,
  ground: [0.29, 0.31, 0.25, 8],
  verge: [0.195, 0.191, 0.197, 8],
  apron: [0.15, 0.149, 0.158, 8],
  sun: (sunny) => (sunny ? [0.43, 0.78, 0.62] : [1, 0.12, -0.4]),
  spacing: 13.8,
  treeHeight: 12.4,
  forest(s, side, d, x, z) {
    if (d > 104) return x > 0 || z > 422 ? 0.085 : 0.03
    if (s > 4030 && s < 5750 && side === 1) return d > 15 ? 0.88 : 0.26
    if (s > 2967 && s < 3751 && d > 25) return 0.3
    return d > 5 && d < 13 && s < 2380 ? 0.38 : 0
  },
  lanes: [
    [243, 451, [-2, 2]],
    [596, 1331, [-1.85, 1.85]],
    [1699, 1908, [0]],
    [2120, 2329, [0]],
    [3667, 3901, [0]],
    [4093, 4363, [-1.81, 1.81]],
    [4960, 5762, [-2, 2]],
  ],
  garages: [[-147, 25, -1]],
  stands: [
    [95, 1, 10, true, 36],
    [535, 1, 6, false, 29],
    [1350, 1, 8, true, 40],
    [2115, 1, 7, false, 19],
    [2355, 1, 8, false, 29],
    [3183, 1, 6, false, 36],
    [3810, -1, 8, true, 22],
    [3924, 1, 7, false, 41],
    [4485, 1, 9, true, 26],
    [4974, 1, 7, false, 20],
    [5562, 1, 9, false, 19],
  ],
  bridges: [
    [23, true],
    [346],
    [648],
    [1162],
    [1499],
    [1894],
    [2265],
    [2833],
    [3218],
    [3740],
    [4054],
    [4354],
    [4848],
    [5302],
    [5745],
  ],
  gantries: [
    [467, 'KESTREL'],
    [886, 'RAINLINE'],
    [1342, 'KESTREL'],
    [1743, 'RAINLINE'],
    [2492, 'KESTREL'],
    [3446, 'RAINLINE'],
    [3894, 'KESTREL'],
    [4618, 'RAINLINE'],
    [5120, 'KESTREL'],
    [5528, 'RAINLINE'],
  ],
  fences: [
    [0, 2588],
    [2588, 2785, 1],
    [2785, 6003],
  ],
  signs: [
    [-212, 152, 1, sea],
    [-99, 193, -1, indigo],
    [225, 519, 1, red],
    [559, 817, -1, sea],
    [773, 1118, 1, indigo],
    [1137, 1409, 1, ink, 'KESTREL'],
    [1456, 1613, -1, sea],
    [1642, 1881, 1, red],
    [1981, 2241, -1, indigo],
    [2139, 2356, 1, sea],
    [2435, 2675, 1, indigo],
    [2501, 2699, -1, sea],
    [2732, 3002, -1, ink, 'KESTREL'],
    [3102, 3294, 1, red],
    [3321, 3605, -1, sea],
    [3639, 3929, 1, indigo],
    [4013, 4226, 1, sea],
    [4288, 4501, -1, red],
    [4542, 4744, 1, indigo],
    [4782, 5051, 1, sea],
    [4962, 5231, -1, ink, 'KESTREL'],
    [5343, 5625, -1, red],
    [5480, 5780, 1, indigo],
  ],
  landmarks,
})
