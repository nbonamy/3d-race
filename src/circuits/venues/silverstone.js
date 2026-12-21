import map from './silverstone.json' with { type: 'json' }
import { event, terrace, crane, videoWall, white, scarlet } from '../gp.js'
import { place, panel, ink, ivory, steel, red, ribbon, sides } from '../raceway.js'
import { point } from '../../track.js'

const blue = [0.009, 0.052, 0.25, 8],
  tin = [0.49, 0.55, 0.57, 9]

// The Wing's aluminium roof rises to a blade at Abbey. The front and rear
// eaves have different heights, creating a folded underside over the balconies.
function wing(b) {
  const tips = [
    [-173, 19],
    [-100, 13],
    [-90, 16],
    [-26, 13],
    [-15, 18],
    [63, 14],
    [190, 29],
  ]
  const beam = (s, y, x) => point(s, x, y).toArray()
  for (let i = 1; i < tips.length; i++) {
    const [a, y] = tips[i - 1],
      [end, h] = tips[i]
    const divisions = Math.ceil((end - a) / 5)
    b.patch(
      1,
      divisions,
      (u, v) => beam(a + (end - a) * v, (1 - u) * (y + (h - y) * v) + u * 12.3, 13.4 + u * 24),
      tin,
    )
    b.patch(1, divisions, (u, v) => beam(a + (end - a) * v, y + (h - y) * v - 0.93 * u, 13.4), ivory)
    b.patch(1, divisions, (u, v) => beam(a + (end - a) * v, y + (h - y) * v + 0.2 * u, 13.35), red)
    for (let n = 0; n < divisions; n++) {
      const s = a + ((end - a) * n) / divisions
      const top = y + ((h - y) * n) / divisions
      b.rod(beam(s, 10, 31), beam(s, top - 0.24, 13.47), 0.18, steel)
      b.rod(beam(s, 10, 19), beam(s, top - 1.6, 17), 0.16, ink)
    }
  }
  for (let i = 0; i < 27; i++)
    place(
      b,
      -162 + i * 12,
      24.9,
      () => {
        b.box(0, 11.67, 0, 12.1, 3.54, 11.44, ink)
        panel(b, 2, 0, 11.84, 5.75, 12, 2.9, 7, 1, [1.27, 1.43, 1.64])
        b.box(0, 10.6, 6.42, 12.02, 0.12, 3, steel)
        b.box(0, 11.46, 7.9, 12.06, 0.08, 0.08, ivory)
      },
      0,
      -Math.PI / 2,
    )
  // Hotel and its glazed skywalk, across the pit straight.
  for (let i = 0; i < 7; i++)
    place(
      b,
      62 + 14 * i,
      -34,
      () => {
        b.box(0, 8.05, 0, 14.22, 19, 17, steel)
        panel(b, 1, 0, 9, 8.55, 14, 16.9, 6, 5, [1.56, 1.59, 1.62])
        b.box(-6.75, 8.89, 8.62, 0.42, 17.4, 0.51, ivory)
        b.box(0, 17.64, 1, 14.2, 0.53, 16, ivory)
      },
      0,
      Math.PI / 2,
    )
  place(b, 89, 0, () => {
    b.box(0, 11.9, 0, 55, 3.56, 4.2, ink)
    for (let i = -1; i <= 1; i++) panel(b, 2, i * 18, 11.9, 2.12, 18, 3.32, 8, 1, [1.45, 1.55, 1.78])
    for (const y of [10.1, 13.76]) b.box(0, y, 0, 55, 0.42, 4.98, ivory)
    for (let i = -8; i <= 8; i++)
      b.box(i * 3, 11.9, 2.25, 0.18, 4.4, 0.22, tin, 0, [0, 0, i % 2 ? 0.66 : -0.66])
  })
}

function landmarks(b) {
  wing(b)
  for (const [s, d, yaw] of [
    [325, -58, -0.7],
    [868, 46, -0.38],
    [1985, 49, 0.46],
    [2880, -79, 1.2],
    [3940, -79, 0.78],
    [4635, -59, 0.4],
    [5242, 45, 1.07],
  ])
    crane(b, s, d, 25 + (s % 13), yaw)
  for (const [s, d, yaw] of [
    [721, 32, -0.64],
    [1110, -39, 0.62],
    [1845, -33, 0.43],
    [3354, 42, -0.89],
    [3970, 49, -0.43],
    [4970, 38, -0.76],
    [5511, 44, -0.73],
  ])
    videoWall(b, s, d, yaw)
  terrace(b, -82, 46, -1, 18, { depth: 20, rise: 11, roof: ivory, trim: blue })
  terrace(b, 2890, 3020, -1, 56, { rise: 12, trim: blue, roof: tin })
  terrace(b, 5550, 5698, -1, 41, { depth: 23, rise: 12, trim: blue })
  // Black and white kerbs, a strip of red, white and blue on the outside.
  for (const [side, a, end] of [
    [-1, 188, 425],
    [-1, 2796, 3130],
    [1, 3430, 3548],
    [-1, 3808, 3992],
    [1, 4058, 4250],
    [-1, 4810, 5164],
    [-1, 5500, 5718],
  ]) {
    for (const [i, mat] of [white, [0.021, 0.067, 0.25, 29], scarlet].entries()) {
      const x = 10.14 + i * 1.1
      ribbon(
        b,
        [
          [side * x, 0.016],
          [side * (x + 1.1), 0.016],
        ],
        mat,
        a,
        end,
        1.6,
      )
    }
  }
  // Wartime hangars in the infield, with arched roof sheets and sliding doors.
  for (const [s, d] of [
    [1451, -134],
    [1524, -137],
    [4228, 109],
    [4314, 105],
    [4396, 101],
  ]) {
    place(
      b,
      s,
      d,
      () => {
        b.box(0, 2.6, 0, 58, 8, 22, steel)
        b.patch(
          16,
          1,
          (u, v) => [(v - 0.5) * 58, 6.52 + 4.57 * Math.sin(u * Math.PI), Math.cos(u * Math.PI) * 11.3],
          tin,
        )
        for (let j = -3; j <= 3; j++) b.box(j * 7.9, 3.2, 11.1, 7.55, 6.4, 0.22, ink)
        for (const sign of sides)
          b.patch(
            1,
            16,
            (u, v) => [sign * 29.1, 6.48 + 4.57 * Math.sin(v * Math.PI) * u, Math.cos(v * Math.PI) * 11.3],
            tin,
          )
      },
      0,
      (-Math.sign(d) * Math.PI) / 2,
    )
  }
  for (const s of [390, 1450, 1905, 2780, 3300, 4345, 5050, 5230]) {
    place(b, s, 62, () => {
      b.cyl(0, 7, 0, 0.14, 18, steel, 0.071, null, 7)
      for (let i = 0; i < 5; i++)
        b.cyl(
          0.55 * i,
          15.95 - 0.083 * i,
          0,
          0.45 - 0.05 * i,
          0.6,
          i % 2 ? ivory : red,
          0.4 - 0.05 * i,
          [0, 0, 1.42],
          12,
        )
    })
  }
}
export default event({
  map,
  continuous: true,
  relief: 0.66,
  spacing: 19,
  treeHeight: 14,
  colors: ['#1245b0', '#ffffff', '#ee143d'],
  kerbs: [[0.021, 0.023, 0.024, 29], white],
  paint: scarlet,
  forest(s, side, d, x, z) {
    if (d > 90) return x > 960 || x < 0 || z < -1120 || z > 710 ? 0.43 : 0.015
    if (side > 0 || d < 44) return 0
    return (s > 4380 && s < 4800) || (s > 3150 && s < 3360) || (s > 1310 && s < 1640) ? 0.62 : 0.024
  },
  garages: [
    [-162, 27, 1],
    [2540, 26, 1],
  ],
  stands: [
    [171, -1, 7, true, 40],
    [592, -1, 9, false, 24],
    [732, -1, 8, true, 40],
    [992, -1, 7, false, 24],
    [1645, 1, 11, true, 48],
    [1830, 1, 7, false, 48],
    [1990, -1, 7, true, 43],
    [2229, -1, 7, true, 44],
    [2468, -1, 9, true, 35],
    [2610, -1, 17, true, 19],
    [3104, -1, 8, false, 46],
    [3540, -1, 10, false, 38],
    [3770, -1, 11, true, 37],
    [3920, -1, 6, true, 41],
    [4130, -1, 10, false, 28],
    [4810, -1, 13, false, 49],
    [5002, -1, 8, true, 49],
    [5270, 1, 10, false, 41],
    [5395, -1, 7, false, 44],
  ],
  bridges: [[29, true], [1448], [2602], [4545]],
  gantries: [
    [708, 'RAINLINE'],
    [3300, 'KESTREL'],
    [5195, 'RAINLINE'],
  ],
  fences: [
    [-153, 192],
    [620, 1225, -1],
    [1620, 1890, 1],
    [2020, 2570, -1],
    [2500, 2840],
    [2880, 3140, -1],
    [3430, 4190, -1],
    [4790, 5130, -1],
    [5270, 5720],
  ],
  signs: [
    [-188, 178, 1, blue],
    [-171, 240, -1, red],
    [665, 825, -1, ink, 'KESTREL'],
    [1360, 1820, 1, blue],
    [1840, 2120, -1, red],
    [2260, 2640, -1, blue],
    [2480, 2920, 1, ink, 'KESTREL'],
    [2840, 3110, -1, red],
    [3540, 3700, -1, blue],
    [3800, 3970, -1, ink],
    [4100, 4480, 1, blue],
    [4620, 5030, -1, red],
    [5270, 5440, 1, ink, 'KESTREL'],
    [5450, 5710, -1, blue],
  ],
  landmarks,
})
