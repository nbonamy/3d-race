import map from './shanghai.json' with { type: 'json' }
import { event, scarlet, white, green, terrace, crane, videoWall } from '../gp.js'
import { place, panel, ink, ivory, red, steel, ice } from '../raceway.js'
import { lakes, waterMaterials } from '../water.js'

const chinaRed = [0.68, 0.016, 0.009, 8],
  jade = [0.018, 0.194, 0.151, 8],
  pearl = [0.71, 0.76, 0.78, 8]
const tau = Math.PI * 2

// Media centre and sky restaurant. Both have a glazed gallery hung between
// the upper seating tier and the cantilevered towers on the paddock side.
function gallery(b, s) {
  place(b, s, 0, () => {
    b.box(38, 11, 0, 20, 26, 21, pearl)
    b.cyl(-44, 11, 0, 6.45, 27, pearl, 6.94, null, 20)
    b.cyl(-44, 23, 0, 6.96, 2.52, steel, 9.24, null, 20)
    for (let i = 0; i < 6; i++) {
      let h = 4.5 + 3.46 * i
      b.cyl(32, h, 0, 12.7, 3.54, ink, 13.3, null, 24)
      b.cyl(32, h + 1.6, 0, 13.8, 0.56, pearl, 13.9, null, 24)
      for (let j = 0; j < 12; j++) {
        const a = (tau * j) / 24 + tau * 0.25
        b.rod(
          [32 + 12.6 * Math.cos(a), h - 1.6, 12.6 * Math.sin(a)],
          [32 + 13.22 * Math.cos(a), h + 1.6, 13.22 * Math.sin(a)],
          0.102,
          steel,
          0.102,
          5,
        )
      }
    }
    b.box(0, 29, 0, 81, 8, 19, ink)
    for (const side of [-1, 1]) {
      for (let i = 0; i < 10; i++) {
        let x = -36 + 8 * i
        b.group(x, 29, 9.58 * side, side === 1 ? 0 : Math.PI, () =>
          panel(b, 1, 0, 0, 0, 8, 7.88, 4, 2, [0.58, 1.31, 1.59]),
        )
        b.box(x - 4, 29, 9.7 * side, 0.19, 8.2, 0.33, pearl)
      }
      b.box(0, 29, 9.78 * side, 79, 0.14, 0.12, steel)
      b.box(0, 24.83, 10 * side, 80, 0.11, 0.14, ice)
    }
    for (const h of [24.64, 33.6]) {
      const radius = h > 31 ? 16.8 : 12.45
      b.box(-1, h, 0, 76, 1.14, 2 * radius, pearl)
      for (const x of [-39, 37]) b.cyl(x, h, 0, radius, 1.16, pearl, radius, null, 44)
    }
    for (const i of [-1, 1])
      for (let j = 0; j < 12; j++) {
        const a = (tau * j) / 24
        b.cyl(i * 39 + 12.07 * Math.sin(a) * i, 28.96, 12.07 * Math.cos(a), 0.24, 8.5, pearl, 0.24, null, 7)
      }
    for (const x of [-39, 37]) b.cyl(x, 29, 0, 11.89, 8.14, ink, 11.89)
  })
}
function mainStand(b) {
  terrace(b, -116, 235, -1, 18, { base: 2.1, depth: 18, rise: 11, roof: null, trim: chinaRed })
  terrace(b, -116, 235, -1, 36, { base: 14, depth: 18, rise: 12.4, roof: null, trim: pearl })
  place(b, 59.5, 0, () => {
    b.box(-35.5, 33.6, 0, 48.2, 1.16, 352, pearl)
    b.box(-11.5, 33.41, 0, 0.26, 0.4, 352, steel)
    b.box(-35.5, 13.15, 0, 1.36, 0.97, 352, chinaRed)
    b.box(-17.8, 1.86, 0, 0.53, 0.74, 352, ivory)
    for (let j = -10; j <= 10; j++) {
      b.cyl(-53, 16, 16 * j, 0.82, 35.6, pearl, 0.84, null, 10)
      // Coloured lanterns punctuate the deep overhang.
      for (let i = 0; i < 7; i++) {
        const x = -16.1 - 5.3 * i,
          z = j * 16 + (i % 2 ? 4 : -3.7)
        b.cyl(x, 32.96, z, 1.91, 0.145, steel, 1.91, null, 16)
        b.cyl(
          x,
          32.87,
          z,
          1.63,
          0.092,
          [chinaRed, [0.88, 0.5, 0.039, 8], [0.058, 0.173, 0.371, 8]][(i + 3 * j + 33 + ((j * j) % 4)) % 3],
          1.6,
          null,
          16,
        )
        if (i === 1 || i === 5) b.cyl(x, 32.77, z + 4, 0.56, 0.18, ice, 0.56, null, 10)
      }
    }
  })
  gallery(b, -121)
  gallery(b, 247)
}

// Layered saucers around the hairpin, with a higher row behind the first.
function lotuses(b, start, end, d) {
  terrace(b, start, end, -1, d, { base: 2.4, rise: 15, depth: 25, roof: null, trim: chinaRed })
  for (let s = start + 11; s < end; s += 22)
    for (const rear of [0, 1]) {
      place(b, s + 10 * rear, -d - 5.5 - 13 * rear, () => {
        let h = 17.6 + 6.6 * rear
        b.cyl(0, (h - 1) * 0.5, 0, 0.42, h + 2, pearl, 0.51, null, 7)
        b.cyl(0, h, 0, 1.5, 2.4, steel, 12.3, null, 28)
        b.cyl(0, h + 1.32, 0, 12.44, 0.43, chinaRed, 12.56, null, 28)
        b.cyl(0, h + 1.71, 0, 12.49, 0.46, pearl, 5.3, null, 28)
        for (let j = 0; j < 12; j++) {
          const a = (tau * j) / 12
          b.rod([0, h - 2.4, 0], [11.4 * Math.cos(a), h + 0.98, 11.4 * Math.sin(a)], 0.103, pearl, 0.045, 5)
        }
      })
    }
}

function landmarks(b, land, sunny, rotors, water) {
  mainStand(b)
  lotuses(b, 4331, 4591, 61)
  lotuses(b, 4833, 5045, 44)
  // Glass pavilions on piles in the paddock lake.
  for (let x = -154; x <= 55; x += 31)
    for (let z = -184; z < -64; z += 28) {
      if (!water.contains(x, z)) continue
      b.group(x, -1.7, z, 0.224, () => {
        for (const i of [-7, 7]) for (const j of [-7, 7]) b.cyl(i, -0.31, j, 0.47, 5.1, steel, 0.47, null, 7)
        b.box(0, 2, 0, 19, 0.78, 19, pearl)
        b.box(0, 4.24, 0, 16, 4.3, 16, ink)
        for (const a of [0, Math.PI / 2, Math.PI, Math.PI * 1.5])
          b.group(0, 4.38, 0, a, () => panel(b, 1, 0, 0, 8.06, 16, 4.27, 5, 1, [0.82, 1.25, 1.17]))
        b.box(0, 6.6, 0, 21, 0.58, 21, steel)
      })
    }
  for (const [s, d] of [
    [320, -81],
    [912, 69],
    [1525, -84],
    [1975, 98],
    [2325, -84],
    [2717, 57],
    [3043, 94],
    [3540, -62],
    [4138, 66],
    [4723, -93],
    [5079, 76],
  ])
    crane(b, s, d)
  for (const [s, d, a] of [
    [408, 29, -0.51],
    [1446, 36, -0.58],
    [2234, 31, -0.7],
    [2954, -30, 0.6],
    [4592, 34, -0.6],
    [5042, -23, 0.45],
  ])
    videoWall(b, s, d, a)
}

export default event({
  map,
  continuous: true,
  bracing: true,
  trim: chinaRed,
  colors: ['#df191a', '#f7be30', '#df191a'],
  kerbs: [scarlet, white],
  secondaryKerb: scarlet,
  paint: green,
  ...waterMaterials,
  water: (geo) => lakes(geo.water, -2.81, [0.081, 0.251, 0.27, 22]),
  relief: 0.46,
  ground: [1.03, 1, 0.71, 21],
  spacing: 16,
  treeHeight: 12,
  forest(s, side, d, x, z) {
    if (x > -310 && x < 195 && z > -222 && z < 132) return 0
    if (d > 105) return 0.45
    return d > 58 ? 0.26 : 0
  },
  sun: (sunny) => (sunny ? [0.51, 0.91, -0.38] : [-0.813, 0.136, 0.493]),
  garages: [[-93, 26, 1]],
  stands: [
    [394, -1, 10, false, 65],
    [519, -1, 9, false, 69],
    [1044, -1, 12, false, 31],
    [1345, -1, 10, false, 66],
    [1521, -1, 13, false, 71],
    [2319, -1, 11, false, 68],
    [2901, 1, 12, false, 61],
    [3121, -1, 9, false, 81],
    [3372, -1, 11, false, 71],
  ],
  bridges: [[38, true], [298], [960], [1308], [1915], [2386], [2788], [3110], [3610], [4118], [4510], [4906]],
  gantries: [
    [662, 'KESTREL'],
    [1676, 'RAINLINE'],
    [2086, 'KESTREL'],
    [2621, 'RAINLINE'],
    [3337, 'KESTREL'],
    [3884, 'RAINLINE'],
    [4310, 'KESTREL'],
  ],
  fences: [
    [-234, 618],
    [716, 981, 1],
    [1015, 1650, -1],
    [1776, 2087, 1],
    [2197, 2545],
    [2886, 3369],
    [3631, 4034, 1],
    [4257, 5196],
  ],
  signs: [
    [-209, 343, -1, chinaRed],
    [-96, 280, 1, ink, 'KESTREL'],
    [328, 556, -1, jade],
    [631, 780, 1, red],
    [897, 1136, 1, ink, 'KESTREL'],
    [1182, 1398, -1, jade],
    [1449, 1691, -1, chinaRed],
    [1796, 2009, 1, ink, 'KESTREL'],
    [2169, 2370, -1, jade],
    [2536, 2677, 1, red],
    [2890, 3100, 1, ink, 'KESTREL'],
    [3178, 3368, -1, chinaRed],
    [3566, 3919, 1, jade],
    [4021, 4303, -1, ink, 'KESTREL'],
    [4351, 4693, -1, chinaRed],
    [4825, 5036, -1, jade],
    [5056, 5202, 1, ink, 'KESTREL'],
  ],
  landmarks,
})
