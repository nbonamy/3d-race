import map from './lusail.json' with { type: 'json' }
import { event, white, terrace, crane, videoWall } from '../gp.js'
import { place, panel, ink, ivory, steel, ice, red, warm, sides, ribbon } from '../raceway.js'
import { palm } from '../harbour.js'
import { point, barrier, circuit } from '../../track.js'
import { apronEdge } from '../../pavement.js'

const wine = [0.27, 0.006, 0.052, 8],
  turquoise = [0.024, 0.51, 0.51, 29],
  raspberry = [0.48, 0.014, 0.112, 29],
  glass = [0.023, 0.081, 0.123, 9],
  amber = [1.81, 0.86, 0.37, 5],
  blue = [0.093, 1.31, 1.68, 5]
const tau = Math.PI * 2

// Fifty doors over the length of the 402 m paddock. Projecting
// hospitality suites interrupt the grid above the illuminated garages.
function pits(b) {
  const pitch = 402 / 50
  ribbon(
    b,
    [
      [10, 0.018],
      [18.6, 0.018],
    ],
    [0.23, 0.19, 0.181, 8],
    -188,
    235,
  )
  ribbon(
    b,
    [
      [10.9, 0.023],
      [11.03, 0.023],
    ],
    white,
    -188,
    235,
  )
  for (let i = 0; i < 50; i++)
    place(b, -177 + (i + 0.5) * pitch, 30, () => {
      const front = i % 10 < 6
      b.box(0, 5.5, 0, 22, 14.4, pitch + 0.04, steel)
      b.box(-11.15, 2.1, 0, 0.39, 4.7, 7.86, ivory)
      b.box(-11.38, 2.04, 0, 0.18, 4, 7.25, i % 5 ? glass : ink)
      for (const z of [-3.49, 3.49]) b.box(-11.48, 2.3, z, 0.29, 4.41, 0.2, ice)
      b.box(-11.55, 4.04, 0, 0.31, 0.25, 7.24, ice)
      b.box(-11.31, 4.74, 0, 1.02, 1.01, 8, [wine, ink, turquoise, red][Math.floor(i / 5) % 4])
      for (const y of [5.46, 9.23, 12.95]) {
        const d = front ? 14 : 12
        b.box(-2, y, 0, 2 * d - 3.1, 0.38, pitch + 0.08, ivory)
        b.box(-d - 0.52, y - 0.19, 0, 0.11, 0.15, 7.94, y < 6 ? blue : warm)
        if (y === 12.95) continue
        b.group(-11.27, y + 1.88, 0, -Math.PI / 2, () =>
          panel(b, 2, 0, 0, 0, pitch, 3.57, 3, 1, [1.34, 1.18, 0.92]),
        )
        b.box(-d - 0.47, y + 0.98, 0, 0.08, 0.105, pitch, steel)
        for (const z of [-3.6, -1.2, 1.2, 3.6]) b.box(-d + 0.12, y + 1.95, z, 0.096, 3.73, 0.11, ivory)
      }
      if (i < 11 || i > 39) b.box(-2.61, 14.9, 0, 18, 3.55, pitch + 0.04, glass)
    })
  for (const [a, end] of [
    [-176, -92],
    [-82, 97],
    [108, 227],
  ]) {
    ribbon(
      b,
      [
        [14.8, 14.46],
        [24.8, 18.3],
        [42, 18.55],
      ],
      ivory,
      a,
      end,
    )
    for (let i = a; i < end; i += 7.94)
      place(b, i, 31, () => {
        b.rod([0, 8, 0], [0, 18, 0], 0.28, ivory)
        b.rod([0, 16.3, 0], [-15, 14.6, 0], 0.126, steel)
      })
  }
  for (let s = -218; s < 244; s += 17) {
    place(b, s, 52, () => palm(b, 0, -1.66, 0, 14.8 + b.random() * 3))
    place(b, s, 60, () => palm(b, 0, -1.66, 0, 14.8 + b.random() * 3))
  }
  // South race control.
  place(b, -204, 32, () => {
    b.box(0, 10, 0, 20, 23, 36, ivory)
    for (const h of [6, 10, 14, 18, 22]) {
      b.box(0, h, 0, 21, 3.25, 37, glass)
      b.box(0, h + 1.7, 0, 23, 0.32, 39, ice)
    }
    b.cyl(0, 32, 0, 0.13, 20, steel)
    b.oval(0, 42, 0, 0.31, 0.37, 0.31, [3, 0.02, 0.006, 5])
  })
}
// Curved glass suites sit inside Turn 1. Radial branches carry the broad
// floating disc over the roof. Split the rings into triangulated chords.
function pavilion(b) {
  place(b, 470, 72, () => {
    for (let i = 0; i < 4; i++) {
      const y = 2.7 + i * 4.32,
        r = 22.3 - i * 1.29
      b.cyl(0, y, 0, r, 5.4, glass, r, null, 48)
      b.cyl(0, y + 1.94, 0, r + 3.1, 0.84, ivory, r + 3.1, null, 56)
      b.cyl(0, y + 2.25, 0, r + 3.2, 0.19, i % 2 ? blue : warm, r + 3.2, null, 56)
      for (let n = 0; n < 40; n++)
        b.group(0, y, 0, (n * tau) / 40, () => {
          b.box(0, 0, r, 0.26, 4.1, 0.34, steel)
          if (n % 4) b.box(1.48, 0.93, r + 0.06, 1.8, 0.26, 0.12, amber)
        })
    }
    const pos = (n, d, h = 29) => [Math.cos((tau * n) / 48) * d, h, Math.sin((tau * n) / 48) * d]
    for (let j = 0; j < 48; j++) {
      for (const r of [12, 22, 32]) {
        b.rod(pos(j, r), pos(j + 1, r), 0.27, r === 32 ? ice : ivory, 0.27, 6)
        b.rod(pos(j, r), pos(j + 2, r - 10), 0.15, ivory, 0.15, 4)
        b.rod(pos(j, r), pos(j - 2, r - 10), 0.13, warm, 0.13, 4)
      }
      if (j % 8 === 0) {
        b.rod(pos(j, 13, 16), pos(j, 13, 24), 0.83, ivory, 0.55, 9)
        for (const dir of [-3, 0, 3]) b.rod(pos(j, 13, 23), pos(j + dir, 26), 0.64, ivory, 0.17, 6)
      }
    }
    b.cyl(0, 29.27, 0, 31.97, 0.41, ivory, 31.97, null, 64)
    for (const s of sides) b.cyl(0, 29.86 + s * 0.41, 0, 32, 0.26, s > 0 ? blue : ice, 32, null, 64)
  })
}
// The painted aprons expand with the safety zones. A serrated white
// edge separates the maroon band from the blue bands on the straights.
function runoffs(b) {
  for (const [side, a, , , end] of circuit.runoffs) {
    const n = Math.ceil((end - a) / 5.5)
    for (const [lo, hi, mat] of [
      [0, 0.69, raspberry],
      [0.69, 0.75, white],
      [0.75, 0.91, turquoise],
      [0.91, 1, [0.031, 0.235, 0.63, 29]],
    ]) {
      b.patch(
        1,
        n * 4,
        (u, v) => {
          const s = a + (end - a) * v
          const edge = apronEdge(s, side)
          const width = Math.max(0, Math.min(11, barrier(s, side) - edge - 0.3))
          const offset = u ? hi : lo
          const serration = offset === 0.69 ? 0.105 * Math.abs(2 * ((v * n) % 1) - 1) : 0
          return point(s, side * (edge + width * (offset - serration)), 0.018).toArray()
        },
        mat,
      )
    }
  }
}
function lightBank(b, s, d, h) {
  place(
    b,
    s,
    d,
    () => {
      b.cyl(0, h / 2 - 2, 0, 0.247, h + 4, steel, 0.17, null, 7)
      b.box(0, h, 0, 6.1, 2.1, 0.28, ink)
      for (let i = 0; i < 6; i++)
        for (let j of sides) b.box(i - 2.5, h + 0.5 * j, 0.17, 0.76, 0.62, 0.14, [4.6, 4.7, 5.6, 5])
      b.oval(0, h + 1.46, 0, 0.124, 0.15, 0.124, [2, 0.03, 0.01, 5])
    },
    0,
    -Math.sign(d) * 0.8,
  )
}

function landmarks(b) {
  pits(b)
  pavilion(b)
  runoffs(b)
  terrace(b, -199, 116, -1, 15, { depth: 22, rise: 15, base: 2, roof: ivory, trim: wine })
  terrace(b, 123, 241, -1, 15, { depth: 16, rise: 9, base: 2, roof: null, trim: wine, bracing: true })
  // Low marshal shelters and reflective openings on the desert side.
  for (const s of [
    657, 1004, 1226, 1352, 1663, 1853, 2069, 2225, 2408, 2630, 2821, 3121, 3420, 3601, 3859, 4081, 4260, 4536,
    4829,
  ]) {
    const side = barrier(s, 1) > barrier(s, -1) ? -1 : 1
    const d = side * (barrier(s, side) + 3.6)
    place(b, s, d, () => {
      b.box(0, 0.19, 0, 3.8, 4, 5.13, ivory)
      b.box(0, 3.04, 0, 3.6, 1.94, 4.87, glass)
      for (const i of sides) {
        b.box(i * 1.76, 3.01, -2.36, 0.096, 2.1, 0.14, steel)
        b.box(i * 1.76, 3.01, 2.36, 0.096, 2.1, 0.14, steel)
      }
      b.box(0, 4.09, 0, 4.47, 0.29, 5.82, wine)
      b.box(0, 3.89, 0, 4.25, 0.126, 5.67, warm)
      b.cyl(0, 5.68, 0, 0.052, 3.02, steel, 0.047, null, 5)
      b.box(0, 7.23, 0, 0.23, 0.22, 0.23, [2.73, 0.46, 0.012, 5])
    })
  }
  for (const [a, end, side, h] of [
    [255, 832, -1, 20],
    [1332, 1776, -1, 18],
    [1882, 2241, 1, 13],
    [2308, 2814, -1, 15],
    [3295, 4139, -1, 22],
    [4497, 4900, -1, 19],
    [-185, 105, -1, 26],
  ]) {
    for (let s = a; s < end; s += 57) lightBank(b, s, side * (barrier(s, side) + (s < 249 ? 35 : 6)), h)
  }
  // Additional low hospitality platforms around Turns 2, 3 and 16.
  for (const [s, d, n] of [
    [788, -22, 5],
    [1010, -48, 7],
    [4485, -27, 6],
    [4903, -26, 5],
  ])
    for (let i = 0; i < n; i++)
      place(b, s + 12 * i, d, () => {
        b.box(0, 2.4, 0, 9, 7.49, 11.67, ivory)
        b.box(0, 4.52, 0, 9.21, 2.65, 11.87, glass)
        b.box(0, 6.11, 0, 10.64, 0.33, 12.1, amber)
        b.cyl(0, 8.35, 0, 7.86, 3.8, ivory, 0.45, [0, Math.PI / 4, 0], 4)
      })
  for (const [s, d, h, angle] of [
    [273, 62, 32, 0.3],
    [1102, 43, 20, 0.46],
    [1970, 54, 24, 0.21],
    [3021, 45, 21, 0],
    [3740, 64, 26, 0.17],
    [4246, -42, 27, 0.56],
    [4722, 59, 32, 0.52],
  ])
    crane(b, s, d, h, angle)
  for (const p of [
    [226, -26, 0.6],
    [555, -68, 0.59],
    [934, 56, -0.68],
    [1504, -56, 0.56],
    [1952, 45, -0.56],
    [2507, -45, 0.45],
    [3177, 46, -0.59],
    [3682, -58, 0.65],
    [4001, -61, 0.62],
    [4437, -56, 0.72],
    [4667, -65, 0.53],
    [-246, -19, 0.98],
  ])
    videoWall(b, ...p)
}
export default event({
  map,
  night: true,
  continuous: true,
  bracing: true,
  trim: wine,
  colors: ['#8c003e', '#faf2ff', '#01c6bc'],
  kerbs: [wine, white],
  paint: turquoise,
  apron: turquoise,
  relief: 0.32,
  meadow: false,
  ground: [0.412, 0.275, 0.178, 8],
  verge: [0.218, 0.17, 0.121, 8],
  stands: [
    [339, -1, 8, false, 60],
    [460, -1, 10, false, 69],
    [588, -1, 7, false, 65],
    [751, 1, 12, false, 44],
    [820, -1, 8, false, 23],
    [1061, -1, 7, false, 46],
    [1447, -1, 12, false, 56],
    [1982, 1, 7, false, 36],
    [4515, -1, 8, false, 58],
    [4690, -1, 12, false, 64],
    [4987, -1, 12, false, 17],
  ],
  bridges: [[14, true], [314], [863], [1301], [1766], [2175], [2786], [3210], [4118], [4515], [5077]],
  gantries: [
    [660, 'KESTREL'],
    [2441, 'RAINLINE'],
    [3811, 'KESTREL'],
    [4903, 'RAINLINE'],
  ],
  fences: [
    [0, 910],
    [950, 1705, -1],
    [1776, 2432],
    [2623, 3309, -1],
    [3441, 4018, -1],
    [4147, 5419],
  ],
  signs: [
    [-179, 220, -1, wine],
    [-158, 217, 1, wine],
    [319, 589, -1, wine],
    [646, 835, 1, ink, 'KESTREL'],
    [935, 1136, -1, wine],
    [1316, 1663, -1, wine],
    [1800, 2040, 1, wine],
    [2186, 2422, -1, ink, 'KESTREL'],
    [2550, 2791, -1, wine],
    [2837, 3113, 1, wine],
    [3345, 3652, -1, ink, 'KESTREL'],
    [3732, 3914, 1, wine],
    [3879, 4118, -1, wine],
    [4178, 4406, 1, ink],
    [4522, 4845, -1, wine],
    [4850, 5139, 1, ink, 'KESTREL'],
    [4930, 5177, -1, wine],
  ],
  landmarks,
})
