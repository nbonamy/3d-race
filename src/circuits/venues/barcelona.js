import map from './barcelona.json' with { type: 'json' }
import { event, scarlet, white, green, yellow, terrace, crane, videoWall } from '../gp.js'
import { place, panel, ink, ivory, red, steel, ice, ribbon, sides } from '../raceway.js'
const cobalt = [0.016, 0.093, 0.43, 29],
  brick = [0.76, 0.054, 0.014, 8],
  emerald = [0.015, 0.181, 0.099, 8]

// A three-storey suspended lounge between the paddock and the stadium.
// The lowest floor is 16 m above the second straight.
function rooftop(b) {
  place(b, 3057, 0, () => {
    for (const k of sides) {
      b.box(k * 37.5, 12, 0, 10, 35, 16.3, brick)
      b.box(k * 37.5, 12, 8.2, 6, 35.6, 0.68, ink)
      b.box(k * 37.5, 11, 8.7, 1.58, 37, 0.51, red)
      b.box(k * 37.5, 30, 0, 10.64, 0.72, 17.4, ivory)
      for (let i = 0; i < 6; i++) b.box(k * 37.5, 4 + i * 4.5, 8.87, 7, 0.14, 0.72, steel)
      for (let n = -4; n < 5; n++) b.box(n * 8, 15.92, k * 6.67, 7.99, 0.23, 0.55, ice)
    }
    b.box(0, 21, 0, 68, 10.28, 13, ink)
    for (const k of sides)
      for (let f = 0; f < 3; f++) {
        const y = 17.92 + 3.46 * f
        b.box(0, y - 1.68, 6.99 * k, 69, 0.38, 1.37, brick)
        for (let i = -4; i <= 4; i++) panel(b, 1, i * 7.42, y, k * 6.56, 7.41, 3.31, 4, 1, [1.15, 1.38, 1.48])
        for (let i = -9; i <= 9; i++) b.box(i * 3.71, y, 6.66 * k, 0.11, 3.48, 0.21, steel)
      }
    for (const k of sides)
      for (let i = 0; i < 12; i++) {
        const x = -33 + i * 5.5
        b.rod([x, 16, k * 7.08], [x + 5.5, 26.82, k * 7.08], 0.23, brick, 0.23, 5)
        b.rod([x, 26.82, k * 7.08], [x + 5.5, 16, k * 7.08], 0.17, ivory, 0.17, 5)
      }
    b.box(0, 26.91, 0, 70, 0.7, 16, brick)
    b.box(0, 27.56, 0, 70, 0.51, 15.9, ivory)
    for (const k of sides) b.box(0, 28.77, 7.87 * k, 70, 0.12, 0.1, steel)
    b.patch(1, 1, (u, v) => [u * 29 - 14.5, 14.18 + v * 2.7, 7.57], [1.84, 1.84, 1.84, 20])
  })
}

function landmarks(b) {
  rooftop(b)
  // The double tier beneath the long cantilever on the main straight.
  terrace(b, -246, 92, -1, 22, { depth: 12, rise: 6.5, roof: null, trim: red })
  terrace(b, -246, 92, -1, 34, { depth: 19, rise: 11, base: 11, roof: ivory, trim: brick })
  for (let s = -243; s < 93; s += 8) {
    place(b, s, -47, () => {
      b.box(0, 26.42, 0, 17, 0.21, 7.7, ink, 0, [0, 0, 0.079])
      b.box(-7.88, 28.6, 0, 0.34, 8, 0.35, steel)
      b.rod([-7.88, 32, 0], [16, 27.74, 0], 0.083, ivory)
    })
  }
  // Glass timing tower and the brick and white pit complex.
  place(b, 150, 29, () => {
    b.box(0, 10.1, 0, 19, 23, 20, brick)
    for (let i = 0; i < 4; i++) {
      b.cyl(0, 14 + i * 3.88, 0, 14, 4, ink, 14, null, 16)
      b.cyl(0, 15.68 + i * 3.88, 0, 14.8, 0.67, ivory, 14.8, null, 16)
    }
    b.cyl(0, 31, 0, 0.17, 15, steel)
  })
  // Red, gold and blue stripes across the heavy braking zones.
  for (const [a, end, side] of [
    [462, 612, -1],
    [624, 736, 1],
    [1766, 1932, 1],
    [2197, 2311, 1],
    [3176, 3304, 1],
    [4021, 4266, -1],
  ]) {
    for (const [j, color] of [cobalt, scarlet, yellow, scarlet, yellow, scarlet, cobalt].entries()) {
      const d = 9.91 + 0.45 * j
      ribbon(
        b,
        [
          [d * side, 0.019],
          [(d + 0.45) * side, 0.019],
        ],
        color,
        a,
        end,
        1.2,
      )
    }
  }
  for (const [s, d] of [
    [309, -35],
    [598, -74],
    [1179, -67],
    [1489, -78],
    [2224, 58],
    [2731, -69],
    [3139, 82],
    [3592, -63],
    [4074, -58],
  ])
    crane(b, s, d)
  for (const [s, d, yaw] of [
    [506, 37, -0.53],
    [1368, 41, -0.43],
    [2167, -33, 0.51],
    [3092, -25, 0.78],
    [3707, 31, -0.36],
  ])
    videoWall(b, s, d, yaw)
}

export default event({
  map,
  continuous: true,
  trim: brick,
  colors: ['#e62020', '#ffd022', '#e62020'],
  title: 'Barcelona · Catalunya',
  kerbs: [scarlet, white],
  paint: green,
  ground: [1.19, 0.86, 0.54, 21],
  verge: [1.09, 0.92, 0.72, 21],
  relief: 0.77,
  sun: (sunny) => (sunny ? [0.67, 0.88, -0.73] : [-0.65, 0.105, -1]),
  spacing: 14,
  treeHeight: 16,
  forest(s, side, d, x, z) {
    if (x > -425 && x < -307 && z > -8 && z < 186) return 0
    if (d > 93) return x < -565 || z < -780 || z > 440 ? 0.72 : 0.19
    if (s < 725 || (s > 2995 && s < 3315) || s > 3504) return d > 75 ? 0.41 : 0
    if ((s > 1896 && s < 2216) || (s > 2820 && s < 3011)) return d > 35 ? 0.22 : 0
    return d > 12 ? 0.57 : 0.16
  },
  garages: [[-196, 27, 1]],
  stands: [
    [187, -1, 9, false, 23],
    [312, -1, 10, false, 38],
    [484, -1, 9, false, 76],
    [1272, 1, 7, false, 24],
    [1530, 1, 6, false, 23],
    [2541, -1, 10, false, 67],
    [3537, -1, 9, false, 64],
    [3651, -1, 15, false, 65],
    [3830, -1, 10, false, 54],
    [4023, -1, 8, false, 62],
    [4169, -1, 10, true, 63],
  ],
  bridges: [[29, true], [467], [1330], [2110], [2843], [4304]],
  gantries: [
    [810, 'KESTREL'],
    [1719, 'RAINLINE'],
    [2482, 'RAINLINE'],
    [3522, 'KESTREL'],
    [3994, 'RAINLINE'],
  ],
  fences: [
    [-339, 571],
    [591, 1280, -1],
    [1283, 1627],
    [1802, 2215, 1],
    [2264, 2766, -1],
    [3023, 3322],
    [3404, 4220, -1],
    [4238, 4314],
  ],
  signs: [
    [-270, 170, -1, brick],
    [-195, 116, 1, ink, 'KESTREL'],
    [263, 566, -1, brick],
    [759, 1076, -1, ink, 'KESTREL'],
    [1140, 1453, 1, brick],
    [1480, 1710, -1, emerald],
    [1769, 1901, 1, brick],
    [2114, 2325, 1, ink, 'KESTREL'],
    [2550, 2760, -1, brick],
    [2850, 3034, -1, emerald],
    [3121, 3273, 1, brick],
    [3425, 3762, -1, ink, 'KESTREL'],
    [3808, 4140, -1, brick],
    [4188, 4356, 1, emerald],
  ],
  landmarks,
})
