import { barrier, halfWidthAt, point } from '../../track.js'
import { IcosahedronGeometry, EdgesGeometry } from 'three'
import { edgeBands, event, scarlet, white, terrace, green, crane, videoWall } from '../gp.js'
import { place, sides, ink, steel, ivory, red, ribbon } from '../raceway.js'
import { lakes, waterMaterials } from '../water.js'
import map from './montreal.json' with { type: 'json' }

const navy = [0.018, 0.09, 0.19, 8],
  orange = [1, 0.245, 0.009, 29],
  concrete = [0.61, 0.62, 0.58, 0]
function biosphere(b) {
  // Geodesic steel shell above Île Sainte-Hélène, across the channel.
  b.group(-638, 25, -1365, 0, () => {
    const cage = new EdgesGeometry(new IcosahedronGeometry(38, 7), 1)
    const pos = cage.attributes.position
    for (let i = 0; i < pos.count; i += 2) {
      if (pos.getY(i) < -25 || pos.getY(i + 1) < -25) continue
      const a = (j) => [pos.getX(j), pos.getY(j), pos.getZ(j)]
      b.rod(a(i), a(i + 1), 0.29, ivory, 0.29, 5)
    }
    for (let n = 0; n < 3; n++) b.box(0, n * 8 - 17, 0, 20 + n * 3, 7, 26, steel)
    cage.dispose()
  })
}
function casino(b) {
  b.group(-182, -1, -373, 0.53, () => {
    for (let i = 0; i < 7; i++) {
      const h = i * 5
      b.box(0, h, 0, 74 + i * 2.9, 5, 49 + i * 3, navy)
      b.box(0, h + 1.6, 0, 78 + i * 3, 2, 53 + i * 3, ivory)
      b.cyl(-34, h, -27, 13 + i * 1.35, 5, ink, 13 + i * 1.35, null, 23)
      b.cyl(-34, h + 1.56, -27, 14 + i * 1.45, 2, ivory, 14 + i * 1.45, null, 23)
    }
    for (const k of sides) b.box(30 * k, 18, 37, 8, 41, 9, ivory)
    for (const x of [-30, -12, 6, 24]) b.cyl(x, 36, 0, 4.2, 9, steel)
  })
}
function landmarks(b) {
  biosphere(b)
  casino(b)
  // Wide painted tarmac outside the hairpin, fading to the exit kerb.
  edgeBands(b, 2840, 2960, -1, [[0.008, 0.314, 0.61, 29]], 10)
  // The orange return line continues the outer row of the last apex
  // kerb along the inside of the chicane bypass.
  ribbon(b, [[-1.46, 0.018], [-1.25, 0.018]], orange, 4158, 4218, 1, (s) => -halfWidthAt(s))
  // The open bleachers almost encircle the hairpin.
  terrace(b, 2718, 2846, -1, 31, { roof: null, trim: red, rise: 11 })
  terrace(b, 2864, 2910, -1, 43, { roof: null, depth: 20, rise: 16, trim: navy })
  terrace(b, 2935, 3040, -1, 33, { roof: null, depth: 17, rise: 14, trim: red })
  terrace(b, 4128, 4358, 1, 18, { roof: null, trim: navy, rise: 12 })
  terrace(b, 3, 242, 1, 18, { roof: null, trim: navy })
  for (let i = 0; i < 23; i++)
    place(b, -87 + 12 * i, -20, () => {
      const t = i % 2 ? 1 : -1
      b.patch(1, 1, (u, v) => [27 * (u - 0.5), 11.38 + t * 1.38 * (v - 0.5) + u * 1.3, 12 * (v - 0.5)], ivory)
      b.box(13.45, 12.41, 0, 0.29, 0.42, 12, red, [-t * 0.114, 0, 0])
      b.cyl(10, 11.06, 5.8, 0.11, 3.54, steel)
    })
  // Red and white concrete runs all the way to the final left-hand exit.
  for (let s = 4136; s < 4244; s += 6) {
    ribbon(
      b,
      [
        [-0.18, 0.03],
        [-0.18, 1.31],
        [0.54, 1.31],
      ],
      s % 12 === 8 ? ivory : red,
      s,
      s + 6,
      1,
      (t) => barrier(t, 1),
    )
  }
  for (let a = 4136; a < 4232; a += 24) {
    b.patch(
      20,
      1,
      (u, v) => {
        const s = a + 15 * (1 - u)
        return point(s, barrier(s, 1) - 0.2, 0.06 + v * 1.192).toArray()
      },
      [1.65, 1.65, 1.65, 20],
    )
  }
  for (const [s, d] of [
    [615, -44],
    [1311, 32],
    [2150, -44],
    [2826, -47],
    [3514, 37],
    [4090, -34],
  ])
    crane(b, s, d)
  for (const [s, d, yaw] of [
    [409, -27, 0.5],
    [1397, -21, 0.64],
    [2711, 18, -0.21],
    [4002, 24, -0.86],
  ])
    videoWall(b, s, d, yaw)
}
export default event({
  map,
  title: 'Montréal',
  continuous: true,
  relief: 0.23,
  trim: red,
  colors: ['#df202b', '#ffffff', '#df202b'],
  kerbs: [scarlet, white],
  paint: green,
  escapeSurface: [0.34, 0.135, 0.116, 0],
  secondaryKerb: orange,
  verge: concrete,
  ...waterMaterials,
  water: (geo) => lakes(geo.water, -1.47, [0.115, 0.24, 0.257, 22]),
  spacing: 11.5,
  treeHeight: 19,
  forest(s, side, d, x, z) {
    if (d > 87) return x < 110 && x > -920 && z > -1660 && z < 740 ? 0.59 : 0.15
    if (s < 654 || s > 3968 || (s > 2620 && s < 3080) || (s > 1340 && s < 1590) || (s > 2115 && s < 2363))
      return d > 51 ? 0.4 : 0
    if (s > 3030 && side < 0) return d > 17 ? 0.07 : 0
    return d > 7 ? 0.92 : 0
  },
  garages: [[-87, 23, -1]],
  stands: [
    [335, 1, 9, false, 36],
    [469, -1, 9, false, 49],
    [607, -1, 6, false, 29],
    [1415, 1, 6, false, 39],
    [1484, 1, 7, false, 32],
    [2139, -1, 9, false, 32],
    [3092, -1, 6, false, 20],
    [4022, 1, 6, false, 22],
  ],
  bridges: [[23, true], [794], [1621], [2490], [3261], [3952]],
  gantries: [
    [358, 'RAINLINE'],
    [1344, 'KESTREL'],
    [2113, 'RAINLINE'],
    [2764, 'KESTREL'],
    [3540, 'RAINLINE'],
  ],
  fences: [
    [-208, 662],
    [666, 2160],
    [2178, 2450],
    [2480, 3090],
    [3100, 4150],
  ],
  signs: [
    [0, 225, 1, red],
    [-93, 170, -1, navy],
    [332, 477, 1, navy],
    [497, 590, -1, ink, 'KESTREL'],
    [742, 899, 1, red],
    [945, 1223, 1, navy],
    [1396, 1474, 1, ink, 'KESTREL'],
    [1521, 1770, -1, red],
    [1960, 2223, -1, navy],
    [2251, 2363, 1, red],
    [2500, 2708, -1, ink, 'KESTREL'],
    [2763, 3023, -1, navy],
    [3098, 3464, -1, red],
    [3477, 3730, 1, ink, 'KESTREL'],
    [3800, 4046, -1, navy],
    [4053, 4110, -1, red],
    [4244, 4342, 1, ivory, 'RAINLINE', red],
  ],
  landmarks,
})
