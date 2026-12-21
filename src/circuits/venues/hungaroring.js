import map from './hungaroring.json' with { type: 'json' }
import { event, scarlet, white, green, terrace, crane, videoWall } from '../gp.js'
import { place, panel, ink, ivory, red, steel, ice, ribbon } from '../raceway.js'

const emerald = [0.012, 0.179, 0.096, 8],
  graphite = [0.057, 0.069, 0.081, 8]
function paddock(b) {
  // Five-storey pit building with deeply shaded balconies and a projecting
  // metal cornice. Each bay follows the grade of the start straight.
  for (let i = 0; i < 29; i++)
    place(b, -305 + 12 * i, 23, () => {
      b.box(0, 13.07, 0, 14.7, 7.37, 12.05, graphite)
      for (let j = 0; j < 2; j++) {
        const y = 11.66 + j * 3.54
        b.group(-7.41, y, 0, -Math.PI / 2, () => panel(b, 1, 0, 0, 0, 12, 3.54, 5, 1, [1.11, 1.27, 1.4]))
        b.box(-8.14, y - 1.6, 0, 3.66, 0.42, 12.02, ivory)
        b.box(-9.85, y - 0.51, 0, 0.12, 0.1, 12.02, steel)
        for (const z of [-5.7, -2, 2, 5.7]) b.box(-9.85, y - 1, z, 0.1, 1.05, 0.1, steel)
      }
      const reach = 10.63 + Math.sin(i * 0.27) * 0.62
      b.box(0, 17.41, 0, reach * 2, 0.89, 12.04, ivory, 0, [0, 0, -0.083])
      b.box(-reach, 18.16, 0, 0.34, 0.81, 12.03, graphite)
      b.box(-reach, 17.74, 0, 0.31, 0.087, 12.04, ice)
      b.rod([-9.7, 10, -5.89], [-7.93, 17.8, -5.89], 0.24, steel)
      if (i % 3 === 0)
        for (let k = 0; k < 3; k++) b.box(-10.04, 7.81 - 0.48 * k, 0, 0.11, 0.48, 6, [red, ivory, emerald][k])
    })
  terrace(b, -324, 1, -1, 18, { depth: 23, rise: 14, base: 3.47, trim: graphite, roof: ivory })
  for (let s = -320; s < 1; s += 10)
    place(b, s, -40, () => {
      b.box(-1.3, 17.5, 0, 0.55, 13.5, 0.51, steel)
      b.rod([-1.3, 24, 0], [22.7, 23.24, 0], 0.156, steel)
      b.rod([-1.3, 24, 0], [7, 22.17, 0], 0.136, steel)
    })
}

function landmarks(b) {
  paddock(b)
  // The grass bowl beneath the final turn overlooks the start straight.
  terrace(b, 3770, 3873, -1, 31, { rise: 13, depth: 18, trim: red, bracing: true, roof: null })
  for (const [a, end, side] of [
    [295, 439, -1],
    [798, 922, 1],
    [1446, 1613, 1],
    [2830, 2934, -1],
    [3187, 3310, -1],
    [3659, 3859, -1],
  ]) {
    for (const [n, c] of [scarlet, white, green].entries()) {
      const d = 9.14 + n * 0.94
      ribbon(
        b,
        [
          [d * side, 0.019],
          [(d + 0.94) * side, 0.019],
        ],
        c,
        a,
        end,
        1.5,
      )
    }
  }
  for (const [s, d] of [
    [170, -65],
    [449, -78],
    [753, 46],
    [1398, -32],
    [1748, -68],
    [2311, 51],
    [2818, -62],
    [3150, -92],
    [3950, -41],
  ])
    crane(b, s, d)
  for (const [s, d, yaw] of [
    [291, 33, -0.46],
    [856, -26, 0.77],
    [1529, -27, 0.58],
    [3207, 29, -0.44],
    [3667, 29, -0.41],
  ])
    videoWall(b, s, d, yaw)
}

export default event({
  map,
  continuous: true,
  bracing: true,
  trim: red,
  colors: ['#dc2530', '#fff', '#197544'],
  kerbs: [scarlet, white],
  paint: green,
  ground: [1.05, 0.951, 0.592, 21],
  relief: 0.94,
  spacing: 12.4,
  treeHeight: 17,
  sun: (sunny) => (sunny ? [0.75, 0.54, -0.54] : [-0.69, 0.097, -0.88]),
  forest(s, side, d, x, z) {
    if (d > 87) return x < -156 || x > 600 || z < -667 || z > 266 ? 0.68 : 0.22
    if (s < 512 || s > 3165) return d > 76 ? 0.51 : 0
    if (
      (side > 0 && s > 710 && s < 926) ||
      (side > 0 && s > 1302 && s < 1612) ||
      (side < 0 && s > 1661 && s < 2190) ||
      (side < 0 && s > 2720 && s < 3008) ||
      (side > 0 && s > 2266 && s < 2470)
    )
      return d > 82 ? 0.6 : 0
    if (s > 996 && s < 2073) return d > 15 ? 0.89 : 0.29
    return d > 14 ? 0.58 : 0.19
  },
  garages: [[-305, 29, 1]],
  stands: [
    [22, -1, 9, false, 19],
    [158, -1, 8, false, 44],
    [277, -1, 10, false, 71],
    [472, -1, 6, false, 48],
    [769, 1, 8, false, 54],
    [1410, 1, 9, false, 65],
    [1999, -1, 10, false, 51],
    [2331, 1, 7, false, 49],
    [2815, -1, 8, false, 59],
    [3489, -1, 7, false, 23],
    [3890, -1, 9, false, 31],
  ],
  bridges: [[23, true], [267], [728], [1365], [1953], [2698], [3127], [3947]],
  gantries: [
    [522, 'KESTREL'],
    [1174, 'RAINLINE'],
    [2298, 'RAINLINE'],
    [2957, 'KESTREL'],
    [3483, 'RAINLINE'],
  ],
  fences: [
    [-436, 478],
    [534, 982, 1],
    [1106, 1550],
    [1611, 2118, -1],
    [2220, 2656, 1],
    [2775, 3348, -1],
    [3413, 3941],
  ],
  signs: [
    [-334, 150, -1, emerald],
    [-278, 120, 1, ink, 'KESTREL'],
    [212, 427, -1, red],
    [513, 682, -1, emerald],
    [793, 969, 1, ink, 'KESTREL'],
    [1116, 1320, -1, red],
    [1386, 1611, 1, emerald],
    [1723, 1961, -1, ink, 'KESTREL'],
    [2007, 2123, -1, red],
    [2311, 2582, 1, emerald],
    [2730, 2933, -1, ink, 'KESTREL'],
    [3146, 3311, -1, emerald],
    [3368, 3540, 1, red],
    [3682, 3920, -1, ink, 'KESTREL'],
  ],
  landmarks,
})
