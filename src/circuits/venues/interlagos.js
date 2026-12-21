import map from './interlagos.json' with { type: 'json' }
import { event, terrace, green, white, yellow, crane, videoWall } from '../gp.js'
import { place, panel, ink, ivory, steel, ice, ribbon } from '../raceway.js'
import { lakes, waterMaterials } from '../water.js'
import { towers } from '../city.js'

const emerald = [0.009, 0.187, 0.066, 8],
  navy = [0.013, 0.044, 0.177, 8]
function flags(b, s, d, h, n) {
  for (let i = 0; i < n; i++)
    place(b, s + 15 * i, d, () => {
      b.cyl(0, (h - 1) * 0.5, 0, 0.082, h + 2, steel, 0.047, null, 6)
      const flag = (x, y, r) => [
        x * 0.6 - 0.09 * r,
        h - 2.49 + y * 2.35,
        x * (0.81 + 0.12 * Math.sin(x * 3 + i)) + 0.15 * y,
      ]
      b.patch(10, 3, (u, v) => flag(3.9 * u, v, 0), emerald)
      b.patch(10, 4, (u, v) => flag(3.9 * (0.5 + 0.386 * (u + v - 1)), 0.5 + 0.4 * (u - v), 1), yellow)
      b.patch(
        20,
        1,
        (u, v) => flag(1.95 + 0.56 * Math.sin(6.283 * u) * v, 0.5 + 0.227 * Math.cos(6.283 * u) * v, 2),
        navy,
      )
    })
}

function landmarks(b, land) {
  // The pit building follows the uphill straight opposite sectors A, B and M.
  terrace(b, -317, -66, 1, 18, { depth: 19, rise: 11, roof: null, trim: emerald })
  terrace(b, -59, 63, 1, 17, { depth: 20, rise: 13, roof: ivory, trim: navy })
  terrace(b, 72, 212, 1, 18, { depth: 16, rise: 10, roof: steel, trim: emerald })
  terrace(b, 838, 1197, 1, 18, { depth: 15, roof: null, trim: emerald })
  flags(b, 878, 34, 19, 17)
  flags(b, 3870, 57, 15, 7)
  for (let s = -103; s < 190; s += 12)
    place(b, s, -25, () => {
      b.box(0, 11.02, 0, 15, 2.4, 11.97, navy)
      b.group(7.53, 11.12, 0, Math.PI / 2, () => panel(b, 1, 0, 0, 0, 11.89, 2.21, 6, 1, [0.93, 1.3, 1.38]))
      b.box(0, 12.42, 0, 20, 0.43, 12.04, ivory)
      b.box(10, 12.57, 0, 0.27, 0.54, 12.04, emerald)
      b.box(10, 12.14, 0, 0.3, 0.28, 12.04, yellow)
      b.cyl(6, 11.15, 5.6, 0.15, 3.8, ice)
    })
  place(b, 216, -32, () => {
    b.box(0, 10, 0, 12, 22, 11, ivory)
    for (let i = 0; i < 5; i++) {
      b.cyl(0, 9 + i * 3.1, 0, 9.3, 3.16, navy, 9.3, null, 12)
      b.cyl(0, 10.36 + i * 3.1, 0, 10.1, 0.69, ivory, 10.1, null, 12)
    }
    b.cyl(0, 28, 0, 0.19, 13, steel)
  })
  // The return leg sits high above the bowl. A ribbed concrete retaining
  // wall holds the bank behind Laranjinha where there is no room for a slope.
  ribbon(
    b,
    [
      [-12.6, 0.02],
      [-13.65, 0.02],
      [-13.65, -22],
    ],
    [0.36, 0.354, 0.31, 0],
    3570,
    4018,
    1.64,
  )
  for (let s = 3571; s < 4018; s += 7)
    place(b, s, -13.68, () => {
      b.box(0, -10.28, 0, 0.51, 20.52, 0.42, steel)
    })
  // Adjacent coloured bands make the downhill entry legible in the rain.
  for (const [a, end, side] of [
    [278, 352, 1],
    [362, 445, -1],
    [476, 679, 1],
    [1281, 1540, 1],
    [1945, 2145, -1],
    [2626, 2762, -1],
    [3177, 3356, 1],
  ]) {
    for (const [n, c] of [green, yellow, white, green].entries()) {
      const d = 9.94 + n * 0.62
      ribbon(
        b,
        [
          [d * side, 0.02],
          [(d + 0.62) * side, 0.02],
        ],
        c,
        a,
        end,
        1.5,
      )
    }
  }
  // The urban fringe is dense beyond the grandstands. Preserve the open bowl.
  towers(b, land, -257, -208, 156, 1172, 43, 78)
  towers(b, land, 295, -973, 1031, 202, 29, 53)
  towers(b, land, 209, 603, 867, 220, 36, 82)
  towers(b, land, 831, 84, 181, 722, 26, 65)
  for (const [s, d] of [
    [222, 58],
    [548, 58],
    [1270, 74],
    [1755, -36],
    [2035, -64],
    [2621, 39],
    [3012, 62],
    [3420, 69],
    [3952, 42],
  ])
    crane(b, s, d)
  for (const [s, d, yaw] of [
    [303, -31, 0.65],
    [1301, -34, 0.68],
    [2279, 29, -0.39],
    [3133, -39, 0.54],
    [3825, -29, 0.5],
  ])
    videoWall(b, s, d, yaw)
}

export default event({
  map,
  continuous: true,
  trim: emerald,
  colors: ['#12904d', '#ffdc25', '#18379e'],
  relief: 0.88,
  ground: [0.96, 0.965, 0.58, 21],
  kerbs: [green, yellow, white],
  paint: green,
  ...waterMaterials,
  water: (geo) => lakes(geo.water, -44.1, [0.13, 0.28, 0.26, 22]),
  sun: (sunny) => (sunny ? [0.82, 0.81, -0.33] : [-0.51, 0.114, -1]),
  spacing: 13,
  treeHeight: 16,
  forest(s, side, d, x, z) {
    const outside = x < -119 || z > 328 || z < -761 || x > 613
    if (d > 90) return outside ? 0.59 : 0.09
    if (s < 1236 || s > 3740) return d > 53 ? 0.52 : 0
    if ((s > 1890 && s < 3008) || (s >= 3008 && side < 0)) return d > 48 ? 0.1 : 0
    return d > 14 ? 0.48 : 0
  },
  garages: [[-103, 25, -1]],
  stands: [
    [281, 1, 7, true, 45],
    [471, 1, 7, true, 46],
    [665, 1, 10, true, 43],
    [1206, 1, 9, false, 75],
    [1957, -1, 9, true, 57],
    [3459, 1, 10, false, 51],
  ],
  bridges: [[23, true], [726], [1220], [1914], [2809], [3509]],
  gantries: [
    [202, 'RAINLINE'],
    [928, 'KESTREL'],
    [1821, 'RAINLINE'],
    [2517, 'KESTREL'],
    [3144, 'RAINLINE'],
    [3908, 'KESTREL'],
  ],
  fences: [
    [-349, 338],
    [363, 1297, 1],
    [1450, 1802, 1],
    [1873, 2186, -1],
    [2230, 2395, -1],
    [2522, 2782, -1],
    [2858, 3484, 1],
    [3500, 3959],
  ],
  signs: [
    [-340, 238, 1, emerald],
    [-116, 182, -1, navy],
    [289, 405, 1, navy],
    [491, 740, 1, emerald],
    [796, 1124, 1, ink, 'KESTREL'],
    [1267, 1524, 1, emerald],
    [1667, 1894, -1, navy],
    [1920, 2171, -1, ink, 'KESTREL'],
    [2222, 2382, -1, emerald],
    [2409, 2538, 1, navy],
    [2618, 2752, -1, emerald],
    [2860, 3182, 1, navy],
    [3190, 3434, 1, emerald],
    [3490, 3727, 1, ink, 'KESTREL'],
    [3740, 3940, -1, emerald],
  ],
  landmarks,
})
