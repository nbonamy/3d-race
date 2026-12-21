import map from './austin.json' with { type: 'json' }
import { event, scarlet, white, terrace, crane, videoWall } from '../gp.js'
import { place, panel, ink, ivory, red, steel, ribbon, sides } from '../raceway.js'

const navy = [0.014, 0.055, 0.23, 8],
  cobalt = [0.016, 0.054, 0.36, 29],
  pavement = [0.268, 0.265, 0.255, 0]

// A pair of helical stairs, an exposed white lattice and a fan of red
// tubes connecting the observation deck to the amphitheatre's stage.
function tower(b, y) {
  b.group(171, y, -276, 0.595, () => {
    b.cyl(0, 34, 0, 2.38, 74, steel, 2.38, null, 12)
    for (const k of sides) {
      b.patch(
        1,
        270,
        (u, v) => {
          const a = v * Math.PI * 18,
            r = 2.3 + 2.32 * u
          return [k * Math.sin(a) * r, v * 70, k * Math.cos(a) * r]
        },
        ivory,
      )
      for (const j of sides) {
        b.rod([k * 6, -3, j * 5], [k * 4.8, 72, j * 4], 0.34, ivory, 0.23, 6)
        for (let i = 0; i < 15; i++) {
          const t = i % 2 ? 1 : -1
          b.rod(
            [k * (6 - i * 0.08), i * 4.72, t * (5 - i * 0.066)],
            [k * (5.92 - i * 0.08), (i + 1) * 4.72, -t * (4.934 - i * 0.066)],
            0.16,
            ivory,
            0.16,
            5,
          )
          b.rod(
            [t * (6 - i * 0.08), i * 4.72, j * (5 - i * 0.066)],
            [-t * (5.92 - i * 0.08), (i + 1) * 4.72, j * (4.934 - i * 0.066)],
            0.16,
            ivory,
            0.16,
            5,
          )
        }
      }
    }
    b.box(0, 69, 2.4, 18, 1.52, 18, ivory)
    b.box(0, 71.5, 2.4, 16.9, 3.54, 16.5, navy)
    panel(b, 2, 0, 71.58, 10.72, 16.9, 3.42, 8, 1)
    b.box(0, 73.33, 2.4, 19, 0.32, 19, steel)
    b.box(0, 6, -36, 43, 17, 21, ink)
    for (let i = -9; i <= 9; i++) {
      const k = i / 9
      b.tube(
        [
          [k * 27, 17, -49],
          [k * 22, 19, -37],
          [k * 11, 21, -21],
          [k * 6, 28, -10],
          [k * 5.2, 46, -7],
          [k * 5.6, 64, -6.8],
          [k * 7, 72, -5],
          [k * 8.6, 75, 0],
          [k * 10, 76, 6],
          [k * 11, 76.4, 13],
        ],
        0.268,
        red,
        false,
        27,
      )
    }
    for (const k of sides) {
      b.rod([k * 6, 30, -10], [k * 19, 14, -38], 0.35, ivory)
      b.rod([k * 6, 35, -6.6], [k * 19, 4, -35], 0.31, ivory)
    }
  })
}
function landmarks(b, land) {
  tower(b, land.height(171, -276))
  terrace(b, -296, 40, 1, 18, { depth: 17, rise: 9, roof: null, trim: navy })
  terrace(b, -296, 40, 1, 36, { depth: 21, rise: 11, base: 13, roof: ivory, trim: red })
  for (let s = -294; s < 38; s += 12)
    place(b, s, 40, () => {
      b.box(0, 12, 0, 12, 2.29, 11.98, steel)
      b.group(-6.07, 12, 0, -Math.PI / 2, () => panel(b, 2, 0, 0, 0, 11.97, 2.3, 5, 1))
      b.rod([16, 21, 0], [16, 34.4, 0], 0.26, ivory)
      b.rod([16, 34, 0], [-7, 29.8, 0], 0.085, steel)
    })
  // Red, white and blue paint fans out towards the outside of each corner.
  for (const [a, end, side] of [
    [169, 398, 1],
    [506, 728, -1],
    [773, 918, 1],
    [952, 980, -1],
    [1115, 1319, -1],
    [1354, 1464, 1],
    [2189, 2350, 1],
    [3371, 3557, 1],
    [3668, 3811, -1],
    [3924, 4057, 1],
    [4156, 4568, -1],
    [4706, 4807, 1],
    [5002, 5113, 1],
  ]) {
    for (const [i, mat] of [scarlet, white, cobalt, white, scarlet].entries()) {
      const d = 10.14 + i * 1.32
      ribbon(
        b,
        [
          [d * side, 0.026],
          [(d + 1.32) * side, 0.026],
        ],
        mat,
        a,
        end,
        1.5,
      )
    }
  }
  for (const [s, d] of [
    [206, 83],
    [581, -74],
    [1150, -61],
    [1574, 35],
    [2208, 75],
    [3170, 34],
    [4220, -83],
    [4552, -75],
    [5050, 71],
  ])
    crane(b, s, d)
  for (const [s, d, yaw] of [
    [264, -30, 0.49],
    [935, 32, -0.47],
    [2200, -35, 0.75],
    [3393, -28, 0.47],
    [4417, 31, -0.67],
    [4951, -28, 0.5],
  ])
    videoWall(b, s, d, yaw)
}

export default event({
  map,
  bracing: true,
  title: 'Circuit of the Americas',
  continuous: true,
  trim: navy,
  colors: ['#d9252a', '#ffffff', '#1744ae'],
  kerbs: [scarlet, white],
  paint: scarlet,
  ground: [1.21, 0.95, 0.56, 21],
  verge: pavement,
  apron: cobalt,
  relief: 1.04,
  sun: (sunny) => (sunny ? [0.67, 0.67, -0.97] : [-0.35, 0.095, -1]),
  spacing: 17,
  treeHeight: 13,
  forest(s, side, d, x, z) {
    if (d > 93) return x > 950 || x < -310 || z > 270 ? 0.65 : 0.16
    if (s < 477 || (s > 3350 && s < 4631) || s > 4811 || (s > 2041 && s < 2320)) return d > 69 ? 0.16 : 0
    return d > 21 ? 0.21 : 0
  },
  garages: [[-261, 25, -1]],
  stands: [
    [187, 1, 11, false, 68],
    [318, 1, 4, false, 72],
    [709, -1, 8, false, 60],
    [929, -1, 9, false, 53],
    [1071, -1, 12, false, 53],
    [1952, 1, 8, false, 54],
    [2151, 1, 9, false, 76],
    [3298, 1, 11, false, 61],
    [3749, 1, 6, false, 29],
    [3943, 1, 7, false, 50],
    [4048, 1, 7, false, 48],
    [4611, -1, 7, true, 57],
    [4772, 1, 10, false, 58],
    [4956, 1, 9, false, 59],
  ],
  bridges: [[40, true], [702], [1468], [2120], [2632], [3243], [3995], [4833], [5191]],
  gantries: [
    [206, 'RAINLINE'],
    [1054, 'KESTREL'],
    [1911, 'RAINLINE'],
    [3026, 'KESTREL'],
    [3868, 'RAINLINE'],
    [4543, 'KESTREL'],
  ],
  fences: [
    [-335, 343],
    [370, 705, -1],
    [721, 1285, -1],
    [1298, 1839, 1],
    [1840, 2345, 1],
    [2664, 3182],
    [3269, 3503, 1],
    [3589, 3945],
    [4175, 4594, -1],
    [4611, 5107],
  ],
  signs: [
    [-334, 81, 1, navy],
    [-261, 103, -1, red],
    [168, 359, 1, red],
    [469, 767, -1, ink, 'KESTREL'],
    [917, 1250, -1, navy],
    [1319, 1551, 1, red],
    [1777, 1911, -1, navy],
    [2204, 2314, 1, ink, 'KESTREL'],
    [2598, 3026, 1, red],
    [3161, 3501, 1, navy],
    [3595, 3791, -1, red],
    [3935, 4116, 1, ink, 'KESTREL'],
    [4156, 4508, -1, navy],
    [4677, 4790, 1, red],
    [4981, 5081, 1, ink, 'KESTREL'],
    [5111, 5393, -1, navy],
  ],
  landmarks,
})
