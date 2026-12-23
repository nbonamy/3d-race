import { point } from '../../track.js'
import map from './melbourne.json' with { type: 'json' }
import { edgeBands, event, terrace, green, yellow, scarlet, crane, videoWall } from '../gp.js'
import { place, ink, ivory, steel, red, sides } from '../raceway.js'
import { lakes, waterMaterials, dinghy } from '../water.js'
import { towers } from '../city.js'
const emerald = [0.014, 0.247, 0.145, 8]
const blue = [0.014, 0.048, 0.29, 8]
function landmarks(b, land, sunny, rotors, water) {
  terrace(b, -196, 196, -1, 15, { depth: 19, rise: 11, roof: ivory, trim: emerald })
  // White fabric shades with twin masts on the temporary pit suites.
  for (let i = 0; i < 16; i++)
    place(b, -170 + 20 * i, 21, () => {
      b.patch(
        8,
        8,
        (u, v) => [
          15 * (u - 0.5),
          11.7 + 4.8 * (1 - Math.max(Math.abs(2 * u - 1), Math.abs(2 * v - 1))) ** 1.8,
          20.05 * (v - 0.5),
        ],
        ivory,
      )
      b.cyl(0, 14.18, 0, 0.087, 6.1, steel)
      for (const k of sides) b.box(7.43 * k, 11.44, 0, 0.29, 0.48, 20, emerald)
    })
  // Lake Drive's sailing fleet.
  for (const [s, d, sail] of [
    [2218, 39, ivory],
    [2248, 49, ivory],
    [2262, 37, red],
    [2690, 47, red],
    [2742, 54, ivory],
    [2860, 39, ivory],
    [2885, 54, ivory],
    [2940, 43, emerald],
    [3002, 45, ivory],
    [3077, 44, red],
    [3139, 43, ivory],
    [3162, 57, ivory],
  ]) {
    const { x, z } = point(s, d)
    if (water.contains(x, z)) dinghy(b, x, water.level, z, 0.85 + b.random() * 0.61, sail)
  }
  let count = 0
  for (let i = 0; i < 220 && count < 39; i++) {
    const x = -422 + 1122 * b.random(),
      z = -1140 + 1460 * b.random()
    if (!water.contains(x, z) || land.nearby(x, z).room < 23) continue
    dinghy(b, x, water.level, z, 1.3 + b.random(), count % 4 === 0 ? (count % 8 ? ivory : red) : null)
    count++
  }
  towers(b, land, -195, -1690, 790, 135, 32, 158)
  towers(b, land, 774, -594, 330, 940, 23, 92)
  towers(b, land, 220, -1470, 180, 180, 9, 65)
  for (const [s, d] of [
    [244, 44],
    [1104, -63],
    [1991, -43],
    [2840, -47],
    [3520, 55],
    [4220, -49],
  ])
    crane(b, s, d)
  for (const [s, d, yaw] of [
    [985, 28, -0.48],
    [1807, 27, -0.8],
    [3256, -31, 0.65],
    [4039, 30, -0.83],
    [4633, -31, 0.58],
  ])
    videoWall(b, s, d, yaw)
  for (const [a, end, side] of [
    [337, 479, -1],
    [1126, 1245, 1],
    [1770, 1878, -1],
    [3327, 3432, -1],
    [4125, 4214, -1],
    [4653, 4770, 1],
  ]) {
    edgeBands(b, a, end, side, [green, yellow, green], 0.52)
  }
  // Narrow grass and turf strips replace the aprons at the two fast exits.
  for (const [a, end] of [[1878, 1947], [3432, 3527]])
    edgeBands(b, a, end, -1, [[0.38, 0.58, 0.19, 21]], 2.5)
}
export default event({
  map,
  continuous: true,
  relief: 0.035,
  trim: emerald,
  colors: ['#006239', '#ffd830', '#006239'],
  kerbs: [green, yellow],
  secondaryKerb: scarlet,
  paint: green,
  ground: [0.92, 0.845, 0.6, 21],
  ...waterMaterials,
  water: (geo) => lakes(geo.water, -0.97),
  spacing: 12,
  treeHeight: 17,
  forest(s, side, d, x, z) {
    if (d > 87) return x < 900 && x > -850 && z > -1480 && z < 480 ? 0.55 : 0.13
    if (s < 440 || s > 4700 || (s > 925 && s < 1250) || (s > 3220 && s < 3530) || (s > 3920 && s < 4210))
      return d > 53 ? 0.52 : 0
    if (side > 0 && s > 1920 && s < 3912) return 0.054
    return d > 11 ? 0.76 : 0
  },
  garages: [[-176, 26, 1]],
  stands: [
    [231, -1, 11, true, 38],
    [285, 1, 6, false, 23],
    [445, -1, 6, false, 23],
    [889, -1, 10, false, 35],
    [1042, -1, 8, true, 40],
    [1173, 1, 7, false, 35],
    [1320, -1, 8, false, 29],
    [1790, -1, 10, false, 32],
    [3220, 1, 9, false, 36],
    [3350, -1, 12, false, 39],
    [3934, -1, 8, false, 36],
    [4057, -1, 7, true, 39],
    [4501, 1, 10, false, 32],
    [4694, -1, 9, true, 38],
    [4888, -1, 11, true, 19],
  ],
  bridges: [[29, true], [854], [2308], [3200], [3968]],
  gantries: [
    [585, 'RAINLINE'],
    [1550, 'KESTREL'],
    [2817, 'KESTREL'],
    [4903, 'RAINLINE'],
  ],
  fences: [
    [-300, 519],
    [522, 1270],
    [1290, 2065],
    [2070, 3125, -1],
    [3140, 3550],
    [3610, 4851],
    [4870, 4970, -1],
  ],
  signs: [
    [-280, 177, 1, emerald],
    [-180, 374, -1, emerald],
    [394, 642, 1, blue],
    [895, 1101, -1, blue],
    [1120, 1260, 1, emerald],
    [1421, 1611, -1, ink, 'KESTREL'],
    [1730, 1922, -1, blue],
    [2090, 2480, -1, emerald],
    [2650, 3010, -1, ink, 'KESTREL'],
    [3250, 3472, -1, emerald],
    [3540, 3911, 1, blue],
    [3990, 4250, -1, blue],
    [4350, 4614, 1, emerald],
    [4730, 4973, -1, ink, 'KESTREL'],
  ],
  landmarks,
})
