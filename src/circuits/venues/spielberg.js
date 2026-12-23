import map from './spielberg.json' with { type: 'json' }
import { circuit } from '../../track.js'
import { edgeBands, event, green, scarlet, terrace, crane, videoWall, white, yellow } from '../gp.js'
import { place, panel, ink, ivory, red, steel, ice, sides } from '../raceway.js'

const navy = [0.018, 0.032, 0.17, 8],
  copper = [0.36, 0.129, 0.054, 9]
function arch(b, land) {
  // A welded, faceted silhouette on the knoll above the infield.
  const x = -258,
    z = -369
  b.group(x, land.height(x, z), z, 0.4, () => {
    b.cyl(0, -0.55, 0, 10.8, 2.4, steel, 9.21, null, 14)
    b.ring(0, 8.35, 0, 8.41, 0.56, steel, [0, 1.57, 0.14], 42)
    b.ring(-0.14, 8.35, 0, 8.08, 0.12, ice, [0, 1.57, 0.14], 42)
    const plate = (x, y, z, rx, ry, rz, rot) => b.oval(x, y, z, rx, ry, rz, copper, [0, 0, rot], 8)
    plate(-0.44, 9.4, 0, 5.84, 2.61, 2.13, -0.09)
    plate(-4.3, 9.23, 0, 2.67, 2.41, 2.3, 0.12)
    plate(3.55, 9.15, 0, 3.54, 3.48, 2.81, -0.32)
    plate(7.43, 7.26, 0, 2.66, 1.78, 1.96, -0.55)
    for (const k of sides) {
      const l = k * 1.48
      const leg = (a, c, r, t) => b.rod(a, c, r, copper, t, 7)
      leg([-4, 9, l], [-5.37, 5.9, l], 1.27, 0.91)
      leg([-5.37, 5.9, l], [-8.26, 3.5 + k, l], 0.95, 0.49)
      leg([-8.26, 3.5 + k, l], [-10, 1.5 + 0.6 * k, l], 0.48, 0.35)
      leg([4.32, 8, l], [4.46, 4.21, l], 1.18, 0.76)
      leg([4.46, 4.21, l], [2 + k, 2.41, l], 0.8, 0.47)
      leg([7.98, 7.45, l], [9.67, 7.39, l * 2.35], 0.48, 0.3)
      leg([9.67, 7.39, l * 2.35], [10.45, 8.8, l * 2.7], 0.31, 0.024)
      for (let j = 0; j < 7; j++) leg([j - 3.78, 11.21, k * 1.09], [j - 3.28, 7.18, k * 1.16], 0.21, 0.17)
    }
    b.tube(
      [
        [-5.5, 10, 0],
        [-8, 10.1, 0.19],
        [-10, 12.86, 1.5],
        [-11.55, 12.12, 2.3],
      ],
      0.19,
      copper,
    )
  })
}

function landmarks(b, land) {
  arch(b, land)
  terrace(b, -200, 166, -1, 15, { depth: 17, rise: 11, roof: ivory, trim: navy })
  terrace(b, 424, 803, -1, 19, { depth: 23, rise: 12, roof: null })
  // Wave of shallow roof panels above the start straight.
  for (let i = 0; i < 14; i++)
    place(
      b,
      -183 + i * 24,
      23,
      () => {
        b.patch(
          1,
          12,
          (u, v) => [u * 21 - 9, 11.6 + Math.sin(v * Math.PI) * 2.22 + u * 1.47, 24 * v - 12],
          [0.78, 0.81, 0.82, 9],
        )
        for (const k of sides) b.rod([0, 8.33, k * 11.83], [12, 12.98, k * 11.83], 0.16, steel)
      },
      0,
      Math.PI,
    )
  place(b, 163, 25, () => {
    b.cyl(0, 7, 0, 9.13, 18, steel, 9.6, null, 28)
    for (let j = 0; j < 5; j++) {
      b.cyl(0, 4.63 + j * 2.55, 0, 10.34, 0.42, ivory)
      b.cyl(0, 5.93 + j * 2.55, 0, 9.85, 2.13, ink)
    }
    b.cyl(0, 17.53, 0, 11.1, 0.63, ivory)
    b.cyl(0, 21, 0, 0.1, 9, steel)
    b.box(1.56, 24.2, 0, 3, 1.74, 0.07, red)
    b.box(1.56, 24.2, 0, 3, 0.6, 0.095, ivory)
  })
  // The final two turns have narrow gravel strips, then painted tarmac.
  // Leave the gravel beds at turns 4 and 6 open beyond the blue shoulder.
  const gravel = [0.59, 0.48, 0.34, 0]
  edgeBands(b, 223, 349, -1, [scarlet, white, scarlet], 0.91)
  edgeBands(b, 352, 491, -1, [navy, green], 0.75)
  edgeBands(b, 1134, 1291, -1, [navy, yellow, scarlet], 1.1)
  edgeBands(b, 1291, 1450, -1, [navy, yellow, scarlet], 0.52)
  edgeBands(b, 1949, 2060, -1, [navy, scarlet], 1.18)
  edgeBands(b, 2122, 2247, -1, [navy], 0.43)
  edgeBands(b, 2662, 2826, 1, [navy], 0.43)
  for (const [side, a, end, width] of circuit.gravelStrips) {
    edgeBands(b, a, end, side, [gravel], width)
    edgeBands(b, a, end, side, [scarlet, white, scarlet], 0.91, width)
  }
  for (const [s, d] of [
    [561, 63],
    [1304, -84],
    [2901, -80],
    [3690, -94],
  ])
    crane(b, s, d, 31, 0.38)
  for (const [s, d] of [
    [292, 35],
    [1148, 38],
    [1970, 56],
    [3630, 44],
  ])
    videoWall(b, s, d, -0.5)
  // Chalet roofs on the pasture beyond the far hairpin.
  for (let i = 0; i < 8; i++) {
    const x = -755 + i * 39,
      z = -831 - 65 * b.random()
    b.group(x, land.height(x, z), z, b.random(), () => {
      b.box(0, 2.3, 0, 21, 10, 11, ivory)
      for (const side of sides)
        b.box(0, 8.32, side * 3.47, 23.5, 0.51, 8, [0.27, 0.065, 0.028, 8], 0, [side * 0.47, 0, 0])
      panel(b, 1, 0, 4.1, 5.56, 20.56, 6.21, 6, 2)
    })
  }
}

export default event({
  map,
  continuous: true,
  firs: true,
  sky: 'brume',
  colors: ['#ef173b', '#fff', '#ef173b'],
  kerbs: [scarlet, white],
  paint: scarlet,
  forest(s, side, d, x, z) {
    if (d > 87) return z < -935 || (z < -446 && x > 0) || x > 514 || x < -990 ? 0.89 : 0.035
    if (d < 48 || side > 0 || s < 750 || s > 3820 || (s > 2770 && s < 3350)) return 0
    return s > 1240 && s < 1750 ? 0.074 : 0.78
  },
  garages: [[-187, 28, 1]],
  stands: [
    [207, -1, 7, true, 43],
    [842, -1, 13, false, 29],
    [1176, -1, 9, false, 43],
    [1360, -1, 12, false, 28],
    [1931, -1, 9, true, 54],
    [2061, -1, 7, false, 58],
    [2332, 1, 8, false, 34],
    [3063, 1, 11, false, 21],
    [3590, -1, 7, true, 52],
    [3794, -1, 9, true, 43],
  ],
  bridges: [[34, true], [937], [1840], [3480]],
  gantries: [
    [641, 'KESTREL'],
    [2310, 'RAINLINE'],
  ],
  fences: [
    [-229, 410],
    [426, 967, -1],
    [1160, 1510, -1],
    [1840, 2120, -1],
    [2480, 2710, 1],
    [3560, 3950, -1],
  ],
  signs: [
    [-226, 236, 1, navy],
    [-205, 150, -1, red],
    [162, 383, -1, navy],
    [465, 801, -1, ink, 'KESTREL'],
    [826, 1078, 1, red],
    [1107, 1366, -1, navy],
    [1661, 2021, -1, red],
    [2130, 2440, -1, ink, 'KESTREL'],
    [2570, 2781, 1, navy],
    [3210, 3460, -1, red],
    [3550, 3902, -1, navy],
    [3882, 4075, 1, red],
  ],
  landmarks,
})
