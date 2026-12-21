import map from './sepang.json' with { type: 'json' }
import { event, scarlet, white, green, terrace, crane, videoWall } from '../gp.js'
import { place, panel, ink, ivory, red, steel, ice } from '../raceway.js'
import { palm } from '../harbour.js'
import { point } from '../../track.js'

const emerald = [0.009, 0.279, 0.199, 8],
  navy = [0.013, 0.047, 0.125, 8]
const fabric = [0.927, 0.745, 0.492, 8],
  tau = 2 * Math.PI

// The central drum and the folded canopy can be seen from both straights.
function umbrella(b) {
  b.group(600, 1, -10, 0, () => {
    b.cyl(0, 4, 0, 5.6, 13, ivory, 5.7)
    b.cyl(0, 9, 0, 6.1, 3.8, ink, 6.1)
    b.cyl(0, 10.85, 0, 7.85, 1.05, ivory, 11.8)
    b.cyl(0, 11.52, 0, 11.65, 0.46, emerald, 11.65)
    for (const s of [-1, 1]) {
      b.box(s * 11, 5.75, 0, 12, 1.32, 14, ivory)
      for (const z of [-5, 5]) b.cyl(s * 14, 2.1, z, 0.61, 7.9, ivory)
      b.box(s * 15.51, 7.59, 0, 0.1, 0.11, 13, steel)
      b.box(s * 15.51, 6.94, 0, 0.1, 0.11, 13, steel)
      for (let i = -6; i <= 6; i += 2) b.box(s * 15.51, 6.89, i, 0.095, 1.36, 0.1, steel)
    }
    for (const r of [12.1, 12.76]) b.ring(0, r, 0, 11.27, 0.063, steel)
    for (let j = 0; j < 20; j++) {
      const a = (tau * j) / 20
      b.group(0, 0, 0, a, () => {
        b.box(11.27, 12.25, 0, 0.1, 1.29, 0.1, ivory)
        b.box(5.92, 9.12, 0, 0.52, 3.7, 0.32, ivory)
        b.rod([3, 11.4, 0], [11.3, 21.3, 0], 0.32, ivory, 0.23, 7)
        b.rod([2.4, 11.35, 0], [24.6, 24.27, 0], 0.216, ivory, 0.11, 6)
        const fold = (u, v) => {
          const angle = (u * tau) / 20
          const r = 2.2 + v * 28
          return [
            r * Math.cos(angle),
            14.7 + 12.6 * Math.sqrt(v) + 1.85 * v * Math.sin(Math.PI * u),
            r * Math.sin(angle),
          ]
        }
        b.patch(8, 9, fold, j % 2 ? ivory : [0.85, 0.85, 0.82, 8])
        for (let i = 0; i < 8; i++) {
          b.rod(fold(i / 8, 1), fold((i + 1) / 8, 1), 0.124, steel, 0.124, 5)
          b.rod(fold(0, i / 8), fold(0, (i + 1) / 8), 0.166, ivory, 0.166, 6)
        }
      })
    }
    b.cyl(0, 19, 0, 2.36, 12, ivory, 1.92)
    b.cyl(0, 28, 0, 0.26, 9, steel, 0.18)
    b.oval(0, 32.6, 0, 0.24, 0.29, 0.24, [2.8, 0.08, 0.008, 5])
  })
}

function canopy(b, start) {
  const panels = 23,
    w = 24
  terrace(b, start, start + panels * w, -1, 17, {
    depth: 19,
    rise: 12.5,
    base: 3.34,
    trim: emerald,
    roof: null,
  })
  for (let i = 0; i < panels; i++) {
    // Four high points and drooping fabric between steel ribs.
    const s = start + i * w
    const skin = (u, v) => {
      const arch = Math.sin(Math.PI * u)
      const depth = 10.4 - 1.42 * arch + (27 + 1.42 * arch) * v
      const h = 21.6 + 4.22 * arch - 1.7 * v + 1.39 * Math.sin(Math.PI * v)
      return point(s + u * w, -depth, h).toArray()
    }
    b.patch(12, 6, skin, fabric)
    for (let j = 0; j < 12; j++) {
      b.rod(skin(j / 12, 0), skin((j + 1) / 12, 0), 0.165, ivory, 0.165, 6)
      b.rod(skin(j / 12, 0.57), skin((j + 1) / 12, 0.57), 0.22, steel, 0.22, 6)
    }
    const mast = point(s, -34, 18).toArray()
    b.rod(point(s, -34, -2).toArray(), mast, 0.64, ivory, 0.51, 8)
    for (const u of [0, 0.5, 1]) b.rod(mast, skin(u, 0), 0.23, ivory, 0.137, 6)
    b.rod(point(s, -34, 13).toArray(), skin(0, 0.27), 0.31, ivory, 0.2, 6)
    place(b, s + 12, -17, () => {
      b.box(0, 2.43, 0, 0.38, 1.44, 24.01, emerald)
      b.box(0.21, 3.16, 0, 0.1, 0.135, 24, ice)
    })
  }
}

function landmarks(b, land) {
  umbrella(b)
  canopy(b, 4167)
  canopy(b, 4980)
  // The curved race control tower marks the exit of pit lane.
  place(b, 26, 38, () => {
    b.cyl(0, 6.7, 0, 9.54, 16, ivory, 9.67)
    for (let j = 0; j < 4; j++) {
      b.cyl(0, 6.4 + j * 3.48, 0, 9.81, 3.45, ink, 10.14)
      b.cyl(0, 7.89 + j * 3.48, 0, 10.83, 0.47, ivory, 10.83)
    }
    b.cyl(0, 19, 0, 12.41, 0.7, steel, 12.41)
    b.cyl(0, 21, 0, 0.19, 8.35, ivory)
  })
  for (let i = 0; i < 27; i++)
    place(b, -308 + 12 * i, 23, () => {
      b.box(0, 12.46, 0, 12.76, 4.76, 12.03, ink)
      b.group(-6.48, 12.38, 0, -Math.PI / 2, () => panel(b, 1, 0, 0, 0, 12, 4.6, 5, 1, [1.02, 1.43, 1.52]))
      b.box(0, 15, 0, 17, 0.57, 12.07, ivory)
      b.box(-8.57, 14.87, 0, 0.25, 0.88, 12.07, emerald)
      b.box(-8.32, 14.37, 0, 0.14, 0.08, 12.02, ice)
    })
  for (const [a, end, d] of [
    [462, 1205, 46],
    [1024, 1216, -68],
    [1470, 1911, -29],
    [1882, 2241, 41],
    [2590, 2692, 32],
    [3001, 3143, 46],
    [3350, 3793, 32],
    [3971, 4382, 46],
    [4495, 4664, 103],
    [5080, 5291, 52],
  ]) {
    for (let s = a; s < end; s += 21 + b.random() * 11) {
      const { x, z } = point(s, d + b.random() * 7)
      if (land.nearby(x, z).room > 9) palm(b, x, land.height(x, z), z, 12 + b.random() * 11)
    }
  }
  for (const [s, d] of [
    [264, -74],
    [755, -83],
    [1281, -79],
    [1729, 86],
    [2133, -68],
    [2393, -76],
    [2916, 56],
    [3435, 48],
    [3923, -89],
    [4642, 87],
    [4952, 100],
  ])
    crane(b, s, d)
  for (const [s, d, a] of [
    [326, 49, -0.41],
    [1240, 34, -0.53],
    [2265, 29, -0.51],
    [2827, -29, 0.59],
    [3890, 36, -0.5],
    [4819, 77, -0.7],
  ])
    videoWall(b, s, d, a)
}

export default event({
  map,
  continuous: true,
  trim: emerald,
  colors: ['#09245c', '#ffe52f', '#dc1128'],
  kerbs: [scarlet, white],
  paint: green,
  ground: [1.13, 1.05, 0.51, 21],
  relief: 0.7,
  sun: (sunny) => (sunny ? [0.38, 0.8, -0.81] : [-1, 0.123, 0.14]),
  spacing: 14,
  treeHeight: 18,
  forest(s, side, d, x, z) {
    if (x > -75 && x < 679 && z > -126 && z < 183) return 0
    if (d > 105) return 0.73
    if (s < 500 || s > 3968 || (s > 1050 && s < 1423) || (s > 2199 && s < 2702) || (s > 2760 && s < 2994))
      return d > 65 ? 0.55 : 0
    return d > 18 ? 0.74 : 0.01
  },
  garages: [[-308, 27, 1]],
  stands: [
    [172, -1, 9, true, 57],
    [304, -1, 10, true, 62],
    [1126, -1, 8, true, 67],
    [1268, -1, 8, false, 71],
    [2217, -1, 12, true, 71],
    [2533, -1, 11, true, 32],
    [3335, 1, 8, false, 37],
    [3719, 1, 7, false, 35],
    [4277, 1, 12, true, 23],
  ],
  bridges: [
    [23, true],
    [182],
    [606],
    [1154],
    [1588],
    [2061],
    [2490],
    [2780],
    [3308],
    [3752],
    [4240],
    [4682],
    [5128],
  ],
  gantries: [
    [737, 'KESTREL'],
    [1370, 'RAINLINE'],
    [1931, 'RAINLINE'],
    [2645, 'KESTREL'],
    [3126, 'RAINLINE'],
    [3991, 'KESTREL'],
    [4562, 'RAINLINE'],
    [5367, 'KESTREL'],
  ],
  fences: [
    [-512, 547],
    [643, 1132, -1],
    [1122, 1459],
    [1577, 1835, 1],
    [2021, 2459, -1],
    [2494, 2987],
    [3026, 3229, 1],
    [3577, 3973, -1],
    [4004, 4893],
    [4915, 5018],
  ],
  signs: [
    [-434, 227, -1, emerald],
    [-333, 134, 1, ink, 'KESTREL'],
    [205, 419, -1, navy],
    [506, 752, 1, emerald],
    [811, 1098, -1, ink, 'KESTREL'],
    [1166, 1377, -1, emerald],
    [1582, 1835, 1, red],
    [1866, 2081, -1, ink, 'KESTREL'],
    [2134, 2412, -1, emerald],
    [2489, 2654, -1, navy],
    [2713, 2922, 1, ink, 'KESTREL'],
    [3001, 3190, -1, red],
    [3351, 3605, 1, emerald],
    [3844, 3992, -1, ink, 'KESTREL'],
    [4048, 4373, -1, navy],
    [4443, 4667, 1, emerald],
    [4744, 4981, 1, red],
    [5077, 5228, 1, ink, 'KESTREL'],
  ],
  landmarks,
})
