import map from './zandvoort.json' with { type: 'json' }
import { event, white, terrace, green, crane, videoWall } from '../gp.js'
import { place, panel, ink, ivory, steel } from '../raceway.js'
import { tower } from '../city.js'
import { point, barrier } from '../../track.js'

const orange = [1, 0.189, 0.009, 8],
  navy = [0.018, 0.042, 0.154, 8]
const grass = [1.09, 0.874, 0.552, 21]
function dunes(b, land) {
  // Low, overlapping ridges of sand and marram grass. Limit the height by
  // clearance from both sides of the track, including any adjacent turn.
  for (const [a, end, side, h] of [
    [292, 620, -1, 8],
    [992, 1277, -1, 9],
    [1040, 1378, 1, 6],
    [1296, 1584, -1, 9],
    [1467, 1750, 1, 9],
    [1644, 1972, -1, 13],
    [2000, 2342, -1, 6],
    [2225, 2455, 1, 5],
    [2459, 2733, 1, 10],
    [2611, 3006, -1, 6],
    [2817, 3051, 1, 6],
    [3498, 3677, -1, 7],
    [3741, 3983, -1, 8],
  ]) {
    const mat = [0.94 + b.random() * 0.38, 0.87 + b.random() * 0.26, 0.58, 21]
    b.patch(
      20,
      Math.ceil((end - a) / 5),
      (u, v) => {
        const s = a + (end - a) * v
        const { x, z, y } = point(s, side * (barrier(s, side) + 2 + u * (79 + 12 * Math.sin(s * 0.034))))
        const loc = land.nearby(x, z)
        const hill = Math.sin(Math.PI * u) ** 1.39 * Math.sin(Math.PI * v) ** 0.44
        const top =
          y - 1.6 + hill * h * (1 + 0.29 * Math.sin(s * 0.079 + u * 5) + 0.085 * Math.sin(s * 0.21 - u * 21))
        const t = Math.max(0, Math.min(1, (loc.room - 5) / 14))
        const ground = land.height(x, z, loc) - 1.3
        return [x, ground + t * (top - ground) - Math.max(0, 0.15 - Math.min(u, 1 - u, v, 1 - v)) * 21, z]
      },
      mat,
    )
  }
}
function landmarks(b, land) {
  dunes(b, land)
  terrace(b, -80, 192, -1, 18, { depth: 19, rise: 11, roof: ivory, trim: orange })
  terrace(b, 3070, 3160, -1, 42, { depth: 15, roof: null, trim: orange, bracing: true })
  for (let i = 0; i < 16; i++)
    place(b, -59 + 15 * i, -33, () => {
      b.cyl(0, 19, 0, 0.069, 14, steel, 0.047, null, 5)
      b.patch(7, 2, (u, v) => [u * 3.1, 23 + v * 2.7, 0.3 * Math.sin(u * 9 + i) + u * 3.7], orange)
    })
  for (let i = 0; i < 8; i++) {
    const x = -326 - 40 * i,
      z = 255 + 33 * i
    tower(b, x, land.height(x, z) - 2, z, 39, 23, 20 + 32 * b.random(), 0.45, 0, [1.34, 1.28, 1.15])
  }
  for (const s of [98, 134, 170, 206, 242]) {
    place(b, s, 22, () => {
      b.box(0, 11.67, 0, 14, 3.83, 35.88, ink)
      for (let j = 0; j < 3; j++)
        b.group(-7.11, 11.76, (j - 1) * 11.88, -Math.PI / 2, () =>
          panel(b, 2, 0, 0, 0, 11.86, 3.38, 4, 1, [1.15, 1.33, 1.54]),
        )
      b.box(0, 13.8, 0, 17, 0.46, 35.92, ivory)
      b.box(-8.51, 13.65, 0, 0.32, 0.78, 35.94, orange)
    })
  }
  for (const [s, d] of [
    [311, -62],
    [721, -47],
    [995, 46],
    [1850, -65],
    [2505, -42],
    [2890, -41],
    [3183, -65],
    [3701, -54],
  ])
    crane(b, s, d)
  for (const [s, d, yaw] of [
    [342, 29, -0.65],
    [839, -22, 0.8],
    [3081, 29, -0.7],
    [3546, 33, -0.5],
  ])
    videoWall(b, s, d, yaw)
}

export default event({
  map,
  continuous: true,
  bracing: true,
  trim: orange,
  colors: ['#fc6923', '#fff', '#18649a'],
  kerbs: [[1, 0.189, 0.009, 29], white],
  paint: green,
  ground: grass,
  verge: [1.15, 0.88, 0.62, 21],
  relief: 0.72,
  sun: (sunny) => (sunny ? [0.68, 0.56, 0.67] : [-0.51, 0.091, -1]),
  spacing: 16,
  treeHeight: 10,
  forest(s, side, d, x, z) {
    if (d > 94) return x > 390 || z > 454 ? 0.4 : 0.036
    if (s < 1060 || s > 2890) return d > 75 ? 0.111 : 0
    return d > 24 ? 0.27 : 0
  },
  garages: [[86, 14, 1]],
  stands: [
    [227, -1, 8, false, 34],
    [393, -1, 9, false, 57],
    [554, 1, 6, false, 23],
    [2911, -1, 10, false, 25],
    [3174, -1, 5, true, 49],
    [3249, 1, 10, false, 34],
    [3430, -1, 7, false, 27],
    [3543, -1, 9, false, 47],
    [3977, -1, 11, true, 28],
  ],
  bridges: [[29, true], [303], [973], [1625], [2860], [3382], [3992]],
  gantries: [
    [568, 'KESTREL'],
    [1370, 'RAINLINE'],
    [2062, 'KESTREL'],
    [2487, 'RAINLINE'],
    [3021, 'RAINLINE'],
    [3690, 'KESTREL'],
  ],
  fences: [
    [-259, 552],
    [649, 979],
    [1340, 1826, -1],
    [1836, 2192, -1],
    [2498, 2746, 1],
    [2880, 3982],
  ],
  signs: [
    [-81, 177, 1, navy],
    [-180, 320, -1, orange],
    [360, 523, -1, navy],
    [667, 784, -1, orange],
    [819, 973, 1, ink, 'KESTREL'],
    [1110, 1390, 1, orange],
    [1641, 1909, -1, navy],
    [2016, 2350, -1, ink, 'KESTREL'],
    [2419, 2654, 1, orange],
    [2778, 3011, -1, navy],
    [3053, 3208, -1, orange],
    [3262, 3444, 1, navy],
    [3496, 3694, -1, ink, 'KESTREL'],
    [3728, 3976, -1, orange],
  ],
  landmarks,
})
