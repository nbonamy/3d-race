import map from './suzuka.json' with { type: 'json' }
import { edgeBands, event, scarlet, terrace, crane, videoWall, white, green } from '../gp.js'
import { place, ink, ivory, red, steel, ice, sides, ribbon } from '../raceway.js'
import { point } from '../../track.js'
import { observationWheel } from '../wheel.js'

const teal = [0.017, 0.25, 0.16, 8],
  navy = [0.011, 0.052, 0.149, 8]

// Degner runs under the final approach to 130R. Fill the space between
// the upper deck and the cut with wing walls outside the lower Armco.
function crossing(b) {
  const s = 4692
  const pier = [0.36, 0.355, 0.338, 0]
  ribbon(
    b,
    [
      [-10.6, -0.19],
      [-10.6, -1.69],
      [10.6, -1.69],
      [10.6, -0.19],
    ],
    pier,
    s - 34,
    s + 34,
    1,
  )
  for (let i = -9; i <= 9; i += 3)
    ribbon(
      b,
      [
        [i - 0.32, -1.64],
        [i - 0.32, -1.98],
        [i + 0.32, -1.98],
        [i + 0.32, -1.64],
      ],
      steel,
      s - 30,
      s + 30,
      1,
    )
  for (const side of sides) {
    ribbon(
      b,
      [
        [side * 10.77, -1.95],
        [side * 10.77, 1.3],
      ],
      teal,
      s - 42,
      s + 17,
      1,
    )
    ribbon(
      b,
      [
        [side * 10.77, 1.3],
        [side * 10.77, 1.47],
      ],
      ivory,
      s - 42,
      s + 17,
      1,
    )
    const ramp = (d) => Math.min(1, (d - 2283) / 22, (2368 - d) / 22)
    b.patch(
      3,
      85,
      (u, v) => {
        const d = 2283 + 85 * v
        return point(d, side * (u < 0.5 ? 11 : 14), u === 0 || u === 1 ? -2 : 0.8 + 7.54 * ramp(d)).toArray()
      },
      pier,
    )
    b.patch(
      1,
      85,
      (u, v) => {
        const d = 2283 + 85 * v
        return point(d, side * 10.97, 0.46 + 3.45 * ramp(d) + 0.39 * u).toArray()
      },
      teal,
    )
    for (let d = 2295; d < 2360; d += 6) {
      const h = 0.52 + 7.54 * ramp(d)
      place(b, d, side * 10.97, () => b.box(0, h / 2, 0, 0.07, h, 0.061, steel))
    }
    for (const dir of sides) {
      const lo = dir < 0 ? s - 52 : s + 26
      ribbon(
        b,
        [
          [side * 10.48, -12],
          [side * 10.48, -0.1],
          [0, -0.1],
          [0, -12],
        ],
        pier,
        lo,
        lo + 26,
        1,
      )
    }
    ribbon(
      b,
      [
        [side * 8.6, -1.72],
        [side * 8.8, -1.72],
      ],
      ice,
      s - 19,
      s + 19,
    )
  }
  place(
    b,
    s,
    10.86,
    () => {
      b.box(0, -0.55, 0, 28.5, 1.95, 0.28, teal)
      b.patch(1, 1, (u, v) => [23 * (u - 0.5), -1.42 + 1.72 * v, 0.21], [1.84, 1.84, 1.84, 20])
    },
    0,
    Math.PI / 2,
  )
}

function landmarks(b, land, sunny, rotors) {
  crossing(b)
  observationWheel(b, rotors, -130, land.height(-130, -295), -295, -1.03, 23, {
    paint: [0.85, 0.035, 0.15, 8],
    period: 610,
  })
  terrace(b, -173, 130, -1, 15, { depth: 30, rise: 19, roof: ivory, trim: ink })
  for (let i = 0; i < 15; i++)
    place(b, -161 + i * 20, -43, () => {
      for (const k of sides) b.rod([k * 9, 8, 2], [k * 9, 33, 1], 0.22, steel)
      b.rod([-9, 33, 1], [9, 27, -26], 0.095, ivory)
      b.rod([9, 33, 1], [-9, 27, -26], 0.095, ivory)
      b.box(0, 29, 1, 18, 4, 1.2, ivory)
      b.box(0, 29, 0.28, 14, 0.91, 0.08, red)
    })
  // Tall race control at the pit entry and timing pylon at pit exit.
  place(b, -169, 27, () => {
    b.cyl(0, 7, 0, 9, 18, steel, 10, null, 12)
    for (let i = 0; i < 4; i++) {
      b.cyl(0, 9 + i * 3, 0, 11.4, 0.51, ivory, 11.45, null, 12)
      b.cyl(0, 10.6 + i * 3, 0, 10.8, 2.77, navy, 10.84, null, 12)
    }
    b.cyl(0, 21, 0, 11.74, 0.81, ivory)
    b.cyl(0, 23, 0, 0.12, 12, steel)
  })
  place(b, 194, 16, () => {
    b.box(0, 10, 0, 2.86, 23, 1.96, ink)
    for (let i = 0; i < 12; i++) b.box(0, 5 + i * 1.1, 1, 1.81, 0.42, 0.12, i % 3 === 0 ? red : ivory)
    b.box(0, 20, 0, 3.32, 3.23, 2.26, red)
    b.cyl(0, 20, 1.24, 1.31, 0.2, ivory, 1.31, [Math.PI / 2, 0, 0], 24)
  })
  // The painted blue island follows the inside lip of the hairpin.
  edgeBands(b, 2638, 2717, -1, [[0.014, 0.183, 0.534, 29]], 6.5)
  for (const [a, end, side] of [
    [420, 600, -1],
    [681, 876, 1],
    [1600, 1721, 1],
    [2831, 3000, -1],
    [3642, 3781, 1],
    [4670, 4840, 1],
    [5290, 5437, -1],
  ]) {
    for (let s = a; s < end; s += 6) {
      const color = [scarlet, white, green][Math.floor((s - a) / 6) % 3]
      edgeBands(b, s, Math.min(s + 6, end), side, [color], 1.49)
    }
  }
  for (const [s, d, yaw] of [
    [405, 38, -0.64],
    [1252, 37, -0.43],
    [2575, 42, -0.57],
    [4950, -32, 0.75],
    [5213, -45, 1.32],
  ])
    videoWall(b, s, d, yaw)
  for (const [s, d] of [
    [448, -79],
    [1167, 56],
    [1990, -65],
    [2974, -75],
    [3782, 67],
    [5141, -58],
  ])
    crane(b, s, d)
}

export default event({
  map,
  kerbs: [scarlet, white],
  outerKerbs: [green, white],
  overpass: 4692,
  retaining: [0.28, 0.302, 0.29, 0],
  continuous: true,
  bracing: true,
  colors: ['#ef143b', '#fff', '#ef143b'],
  spacing: 17,
  treeHeight: 15,
  sky: 'brume',
  forest(s, side, d, x, z) {
    if (d > 87) return z < -413 || x < -1200 || z > 530 || x > 372 ? 0.65 : 0.16
    if (((s < 1670 || s > 4760) && d < 60) || d < 32 || (x > -235 && z < 0)) return 0
    return s > 2840 && s < 4410 ? 0.78 : 0.34
  },
  garages: [[-147, 26, 1]],
  trim: teal,
  stands: [
    [170, -1, 11, true, 34],
    [348, -1, 11, false, 53],
    [519, -1, 9, false, 53],
    [677, 1, 9, false, 34],
    [922, 1, 9, false, 41],
    [1102, 1, 9, false, 35],
    [1320, -1, 8, false, 34],
    [1500, 1, 8, false, 34],
    [2090, -1, 6, false, 37],
    [2607, 1, 10, false, 38],
    [3522, 1, 8, false, 49],
    [4756, 1, 10, false, 45],
    [5072, -1, 10, false, 38],
    [5205, -1, 12, false, 39],
    [5421, -1, 10, false, 33],
  ],
  bridges: [[23, true], [1824], [4530], [5007]],
  gantries: [
    [308, 'RAINLINE'],
    [2470, 'KESTREL'],
    [3298, 'RAINLINE'],
  ],
  fences: [
    [-193, 335],
    [346, 647, -1],
    [922, 1202, 1],
    [1510, 1870, 1],
    [2022, 2219, -1],
    [2550, 2770, 1],
    [3490, 3840, 1],
    [4740, 4930, 1],
    [5030, 5590, -1],
  ],
  signs: [
    [-191, 309, 1, red],
    [-160, 410, -1, navy],
    [430, 611, -1, teal],
    [810, 1050, 1, navy],
    [1441, 1729, 1, red],
    [1908, 2240, -1, teal],
    [2490, 2722, 1, red],
    [2890, 3110, -1, ink, 'KESTREL'],
    [3500, 3790, 1, navy],
    [3921, 4178, 1, teal],
    [4210, 4560, -1, red],
    [4750, 4940, 1, red],
    [5080, 5190, -1, navy],
    [5310, 5570, -1, red],
  ],
  landmarks,
})
