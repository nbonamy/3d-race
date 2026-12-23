import map from './yas.json' with { type: 'json' }
import { event, scarlet, white, crane, videoWall } from '../gp.js'
import { place, panel, ink, ivory, steel, ice, red, warm, sides, ribbon } from '../raceway.js'
import { hotel } from './yas-hotel.js'
import { stands } from './yas-stands.js'
import { marina, coast } from './yas-marina.js'
import { palm } from '../harbour.js'
import { tower } from '../city.js'
import { point, circuit, barrier } from '../../track.js'
import { apronEdge } from '../../pavement.js'

const teal = [0.012, 0.498, 0.596, 29],
  azure = [0.043, 0.175, 0.44, 29],
  navy = [0.014, 0.046, 0.128, 8],
  glass = [0.025, 0.074, 0.11, 9]
const aqua = [0.066, 1.04, 1.59, 5],
  gold = [2.19, 1.24, 0.47, 5],
  tau = 2 * Math.PI

// The sun tower sits on the extension of the grid's sight line. The
// lower diagonal braces rise into a flared, glazed viewing gallery.
function shams(b) {
  b.group(335, 0, -49, 0.128, () => {
    for (const k of sides) {
      b.box(0, 3.8, 73 * k, 28, 12, 123, ivory)
      b.box(0, 8.2, 73 * k, 28.5, 2.95, 123, glass)
      for (let i = 0; i < 11; i++) {
        const z = k * (18 + 11 * i)
        b.box(0, 10.2, z, 32, 1.14, 10.88, steel, 0, [0, 0, 0.095])
        b.box(-15.9, 8.72, z, 0.29, 0.2, 10.9, aqua)
        b.box(-13.8, 3.53, z, 0.9, 11.3, 0.54, ivory)
        b.box(-14.21, 3.73, z, 0.21, 10.5, 0.1, ice)
      }
    }
    const polar = (t, r, y) => [Math.cos(t) * r, y, Math.sin(t) * r]
    b.cyl(0, 13, 0, 10.63, 34, glass, 11.95, null, 40)
    for (let j = 0; j < 5; j++) {
      const y = j * 5.61 + 1.31,
        r = 11.4 + j * 0.21
      b.cyl(0, y, 0, r, 0.63, ivory, r, null, 40)
      for (let i = 0; i < 8; i++) {
        const a = ((i + (j % 2) * 0.5) * tau) / 8
        for (const k of sides)
          b.rod(polar(a, r, y), polar(a + (k * tau) / 16, r + 0.21, y + 5.61), 0.83, ivory, 0.83, 6)
        b.rod(
          polar(a, r, y + 2.6),
          polar(a, r, y + 4.4),
          0.52,
          [i % 2 ? 0.92 : 0.02, i % 2 ? 0.023 : 0.58, 0.048, 5],
          0.29,
          5,
        )
      }
    }
    b.cyl(0, 37, 0, 12.58, 15.7, glass, 18.64, null, 48)
    for (let i = 0; i < 48; i++) {
      const a = (i * tau) / 48
      b.rod(polar(a, 12.65, 29.3), polar(a, 18.78, 44.86), 0.114, steel, 0.14, 5)
      if (i % 3 === 0) b.rod(polar(a, 15.61, 44), polar(a, 15.61, 48.66), 0.185, ivory, 0.17, 6)
    }
    for (const [y, r, mat] of [
      [29.2, 12.85, aqua],
      [34.81, 14.95, ink],
      [40.07, 17, ink],
      [44.86, 18.86, warm],
      [47.99, 19.65, ice],
    ])
      b.cyl(0, y, 0, r, 0.34, mat, r, null, 48)
    const top = (t, f) =>
      polar(t, 20.36 * (1 - f) + 0.16, 48 + 9.3 * f ** 3 + 1.08 * (1 - f) * Math.cos(16 * t))
    b.patch(80, 10, (u, v) => top(u * tau, v), ivory)
    for (let i = 0; i < 16; i++)
      for (let n = 0; n < 6; n++)
        b.rod(top((i * tau) / 16, n / 6), top((i * tau) / 16, (n + 1) / 6), 0.15, ice, 0.085, 5)
    b.cyl(0, 60, 0, 0.16, 10.6, steel)
    // Flag on the tent peak. Shared fold at each colour boundary.
    for (const [a, end, l, h, c] of [
      [0, 0.25, 0, 1, red],
      [0.25, 1, 0, 1 / 3, [0.013, 0.29, 0.12, 8]],
      [0.25, 1, 1 / 3, 2 / 3, ivory],
      [0.25, 1, 2 / 3, 1, ink],
    ])
      b.patch(
        Math.round(20 * (end - a)),
        2,
        (u, v) => {
          const t = a + u * (end - a)
          return [Math.sin(t * 8) * t * 0.96, 64.9 - 3.66 * (l + v * (h - l)) - t * 0.65, -7.12 * t]
        },
        c,
      )
  })
}

// A low, three-lobed roof at the north end with a glass oculus pulled
// down through its centre. The eastern spur sweeps down to the ground.
function park(b) {
  b.group(210, -1, -1494, 0, () => {
    const shape = (angle, u, h = 0) => {
      const lobe = (0.5 + 0.5 * Math.cos(3 * (angle - 2.084))) ** 4
      const r = 50 + (152 + 221 * lobe) * u
      return [Math.cos(angle) * r, 48 - (18 + 26 * lobe) * u ** 2 + h, Math.sin(angle) * r]
    }
    b.cyl(0, 23, 0, 9, 47, glass, 50, null, 48)
    b.patch(150, 16, (u, v) => shape(u * tau, v), [0.97, 0.016, 0.018, 8])
    b.patch(150, 1, (u, v) => shape(u * tau, 0.896, -52 * v), glass)
    b.patch(150, 1, (u, v) => shape(u * tau, 1, -v * 2.7), [1.23, 0.019, 0.016, 5])
    b.patch(150, 1, (u, v) => shape(u * tau, 1, -2.73 - v * 0.48), ice)
    for (let i = 0; i < 90; i++) {
      const t = (i * tau) / 90
      b.rod(shape(t, 0.9, -45), shape(t, 0.9), 0.77, steel, 0.53, 5)
      b.rod(shape(t, 0.9, -12), shape(t, 0.987, -1.7), 0.74, ivory, 0.36, 5)
    }
    // The launch track undulates beyond the paddock. Supports meet the
    // running rails at the same sample stations.
    const rail = (u, k) => [
      -517 + 850 * u,
      6 + 42 * (0.5 + 0.5 * Math.cos(tau * 3.1 * u)) ** 1.87,
      384 + 39 * Math.sin(10 * u) + k * 1.24,
    ]
    for (let i = 0; i < 100; i++) {
      for (const k of sides) b.rod(rail(i / 100, k), rail((i + 1) / 100, k), 0.47, red, 0.47, 4)
      if (i % 2 === 0) {
        const [x, y, z] = rail(i / 100, 0)
        for (const k of sides) b.rod([x, -5, z + k * y * 0.19], rail(i / 100, k), 0.73, ivory, 0.45, 4)
        b.box(x, y - 0.15, z, 0.55, 0.72, 3.13, steel)
      }
    }
  })
}

// Paint follows the bank right through Turn 9. Generate the rings
// in track coordinates so they lie flush on the sloping aprons.
function aprons(b) {
  for (const [side, a, lo, hi, end, width] of circuit.runoffs) {
    const band = (l, r, c) =>
      b.patch(
        1,
        Math.ceil((end - a) / 1.44),
        (u, v) => {
          const s = a + (end - a) * v
          const edge = apronEdge(s, side)
          const w = barrier(s, side) - edge - 0.07
          return point(s, side * (edge + w * (u ? r : l)), 0.017).toArray()
        },
        c,
      )
    band(0, 0.82, teal)
    band(0.82, 0.85, white)
    band(0.85, 1, azure)
    if (width < 23) continue
    const edge = apronEdge((lo + hi) / 2, side)
    const size = (width - edge) * 0.32
    for (let i = 1; i <= 5; i++)
      b.patch(
        1,
        64,
        (u, v) => {
          const r = (size * (i - 0.35 * u)) / 5
          return point(
            (lo + hi) * 0.5 + r * Math.cos(v * tau),
            side * (edge + size * 1.23 + r * Math.sin(v * tau)),
            0.025,
          ).toArray()
        },
        i === 5 ? white : azure,
      )
  }
}

// The support paddock sits inside the narrow triangle between the
// north hairpin and the long back straight. Raised rooms over pit bays.
function academy(b) {
  ribbon(
    b,
    [
      [-10, 0.01],
      [-19.8, 0.01],
    ],
    [0.16, 0.172, 0.181, 8],
    1490,
    1824,
  )
  for (let i = 0; i < 34; i++)
    place(b, 1495 + i * 9.51, -31, () => {
      b.box(0, 2.1, 0, 22, 8, 9.56, ivory)
      b.box(11.13, 2.28, 0, 0.26, 4.52, 8.85, glass)
      b.box(11.4, 4.78, 0, 0.48, 0.19, 8.88, i % 5 ? ice : aqua)
      b.box(11.22, 5.51, 0, 0.9, 0.98, 9.55, navy)
      if (i % 11 === 10) return
      b.group(9, 8.31, 0, Math.PI / 2, () => panel(b, 2, 0, 0, 0, 9.45, 4.36, 3, 1, [1.17, 1.26, 1.37]))
      b.box(0, 8.28, 0, 17.92, 4.65, 9.53, ink)
      b.box(0, 10.52, 0, 22.03, 0.47, 9.56, ivory)
      b.box(11, 10.55, 0, 0.14, 0.18, 9.5, aqua)
      for (const z of [-4.6, 0, 4.6]) b.box(10.47, 8.18, z, 0.13, 4.43, 0.16, steel)
    })
}

// The grassy general admission ridge is shared by the esses and
// the back straight. Each row gives its west foot, crest and east foot.
function hill(b) {
  const rows = [
    [-41, -34, -22, -634, 0],
    [-66, -38, -3, -591, 9],
    [-91, -52, 8, -539, 16],
    [-115, -56, -19, -451, 18],
    [-139, -52, -20, -390, 17],
    [-147, -37, 32, -333, 16],
    [-159, -29, 102, -259, 14],
    [-142, -57, 8, -208, 8],
    [-82, -71, -59, -186, -2],
  ]
  const grass = [0.96, 1.14, 0.86, 21]
  for (const dir of sides) {
    b.patch(
      8,
      rows.length - 1,
      (u, v) => {
        const [west, c, east, z, y] = rows[Math.round(v * (rows.length - 1))]
        return [c + ((dir > 0 ? east : west) - c) * u, y - (y + 5) * u ** 1.42, z]
      },
      grass,
    )
  }
  // Long ribbons of spectators along the two faces, with white pavilions
  // and an illuminated rail on the top.
  for (let i = 1; i < rows.length - 2; i++) {
    const [w, c, e, z, y] = rows[i],
      [w2, c2, e2, z2, y2] = rows[i + 1]
    const n = Math.ceil((z2 - z) / 13)
    b.rod([c, y + 1, z], [c2, y2 + 1, z2], 0.067, gold, 0.067, 5)
    for (let j = 0; j < n; j++) {
      const mix = (a, h) => a + ((h - a) * (j + 0.5)) / n
      const x = mix(c, c2),
        h = mix(y, y2),
        dz = mix(z, z2)
      b.cyl(x, h + 0.5, dz, 0.081, 1.35, steel, 0.081, null, 5)
      if (j % 3 === 0) {
        b.box(x, h + 0.72, dz, 6.1, 4.89, 7.44, ink)
        b.cyl(x, h + 4.49, dz, 5.55, 2.77, ivory, 0.18, [0, Math.PI * 0.25, 0], 4)
        b.box(x, h + 3.07, dz, 7.68, 0.125, 7.68, ice)
        for (const dir of sides) {
          b.box(x + 3.09 * dir, h + 2.25, dz, 0.125, 0.51, 6.62, warm)
          for (const k of [-3, 0, 3]) b.box(x + 3.18 * dir, h + 1.57, dz + k, 0.11, 3.11, 0.19, steel)
        }
      } else if (j % 3 === 1) {
        b.cyl(x, h + 3.24, dz, 0.094, 6.75, ivory, 0.054, null, 5)
        b.patch(
          1,
          8,
          (u, v) => [x + 0.34 * Math.sin(v * 6) * u, h + 2.24 + 4.32 * v, dz + u * (1 + 0.4 * v)],
          i % 2 ? aqua : ivory,
        )
      }
      if (j === 0) continue
      for (const side of sides) {
        const end = side < 0 ? mix(w, w2) : mix(e, e2)
        if (Math.abs(x - end) < 35) continue
        const grade = Math.atan2(0.82 * (h + 5), Math.abs(x - end))
        const skew = Math.atan2((c2 - c) * 0.76 + (side < 0 ? w2 - w : e2 - e) * 0.24, z2 - z)
        b.group(
          x + (end - x) * 0.24,
          h - (h + 5) * 0.24 ** 1.42 + 0.47,
          dz,
          (side * Math.PI) / 2 + skew,
          () => {
            panel(b, 3, 0, 0, 0, 11.44, 9.21, 8, 7, [2.19, 2.23, 2.43], grade - Math.PI / 2)
          },
        )
      }
    }
  }
}

function surroundings(b, land) {
  hill(b)
  // Low office parks on the mainland side and the hotel cluster
  // southwest of the South Grandstand leave the sea horizon open.
  for (const [x, z, w, d, h, yaw] of [
    [-722, 219, 75, 29, 39, 0.2],
    [-781, 306, 39, 116, 43, -0.43],
    [-618, 407, 58, 66, 33, 0.32],
    [-814, 478, 54, 136, 36, -0.28],
    [-665, 522, 62, 54, 37, 0.31],
    [-781, 575, 51, 59, 48, 0.65],
    [-922, 665, 80, 54, 33, 0.22],
    [-482, 486, 83, 32, 31, 0.7],
    [-450, 542, 42, 49, 22, 0.58],
    [-538, 182, 52, 23, 26, 0.42],
    [-589, 212, 69, 39, 23, 0.51],
    [-315, 691, 56, 84, 38, -0.4],
    [-172, 822, 73, 54, 29, 0.55],
    [-386, -335, 44, 124, 14, 0.32],
    [-329, -504, 56, 156, 15, 0.34],
    [-251, -742, 38, 61, 17, 0.42],
    [239, -700, 39, 107, 14, 0.12],
    [190, -552, 74, 89, 13, -0.3],
    [210, -438, 75, 41, 12, -0.36],
    [63, -178, 62, 39, 12, 0.2],
    [-153, -99, 54, 25, 11, 0.12],
    [-204, -124, 36, 55, 14, 0.25],
    [-224, 102, 72, 41, 13, 0.14],
  ])
    tower(b, x, land.height(x, z) - 1, z, w, d, h, yaw, 2, [0.87, 0.91, 1.04])

  // Gardens along the uphill esses and the west straight.
  for (const [a, end, delta, d] of [
    [307, 469, 18, -35],
    [492, 647, 18, -39],
    [791, 1031, 17, 29],
    [1077, 1190, 15, 37],
    [1730, 2130, 20, 60],
    [2070, 2340, 17, -36],
    [3624, 3821, 15, 62],
    [4552, 4744, 18, 37],
  ]) {
    for (let s = a; s < end; s += delta) {
      const { x, z } = point(s, d + b.random() * 3)
      if (land.nearby(x, z).room > 9) palm(b, x, land.height(x, z), z, 10 + 6 * b.random())
    }
  }
  // Projection screens and telescoping TV cameras at braking zones.
  for (const p of [
    [225, -26, 0.57],
    [419, 48, -0.41],
    [686, 37, -0.63],
    [1139, -43, 0.52],
    [1307, 39, -0.54],
    [1806, 35, -0.65],
    [2286, -29, 0.5],
    [2517, 30, -0.38],
    [3134, -25, 0.49],
    [3442, -31, 0.58],
    [4052, -42, 0.57],
    [4704, -32, 0.67],
    [4935, 29, -0.44],
  ])
    videoWall(b, ...p)
  for (const p of [
    [262, 56, 28, 0.53],
    [704, 56, 32, 0.72],
    [1058, 44, 31, 0.33],
    [1602, 44, 27, 0.56],
    [2191, 48, 30, 0.19],
    [2620, -44, 27, 0.57],
    [3168, 55, 21, 0.14],
    [3653, 60, 28, 0.9],
    [3946, -32, 23, 0.58],
    [4535, 51, 26, 0.59],
    [4978, -37, 32, -0.33],
  ])
    crane(b, ...p)
}

function landmarks(b, land, sunny, rotors, water) {
  shams(b)
  hotel(b)
  marina(b, land, water)
  stands(b)
  park(b)
  academy(b)
  aprons(b)
  surroundings(b, land)
}

export default event({
  map,
  ...coast,
  night: true,
  sky: 'twilight',
  sun: () => [-0.99, 0.052, 0.11],
  sunlight: (sunny) => (sunny ? [0.92, 0.427, 0.25] : [0.42, 0.325, 0.33]),
  hazeColor: [0.089, 0.066, 0.101],
  colors: ['#017583', '#fcffff', '#00e8e4'],
  kerbs: [scarlet, white],
  paint: teal,
  apron: teal,
  wall: [0.39, 0.45, 0.48, 8],
  ground: [0.34, 0.259, 0.19, 8],
  verge: [0.23, 0.241, 0.237, 8],
  relief: 0.13,
  bridges: [[22, true], [453], [918], [1173], [1543], [2026], [2301], [2741], [3200], [3825], [4795], [5099]],
  gantries: [
    [679, 'KESTREL'],
    [1913, 'RAINLINE'],
    [2473, 'KESTREL'],
    [3383, 'RAINLINE'],
    [4070, 'KESTREL'],
  ],
  fences: [
    [0, 296],
    [303, 613, 1],
    [677, 1118, -1],
    [1126, 1480],
    [1480, 1932, 1],
    [1941, 2345, -1],
    [2345, 2716],
    [2797, 3384, 1],
    [3375, 3744, -1],
    [3733, 3918, 1],
    [4021, 4260, -1],
    [4324, 4554, 1],
    [4570, 4834, -1],
    [4855, 5281],
  ],
  signs: [
    [-162, 204, -1, navy],
    [-158, 173, 1, ink, 'KESTREL'],
    [237, 429, 1, navy],
    [477, 665, -1, ink],
    [632, 809, 1, navy],
    [862, 956, -1, navy],
    [1011, 1192, 1, ink, 'KESTREL'],
    [1203, 1430, 1, navy],
    [1468, 1855, -1, navy],
    [1537, 1823, 1, ink, 'KESTREL'],
    [2029, 2237, 1, navy],
    [2126, 2422, -1, ink, 'KESTREL'],
    [2434, 2575, 1, navy],
    [2532, 2650, -1, navy],
    [2778, 3132, 1, navy],
    [3131, 3273, -1, ink, 'KESTREL'],
    [3350, 3642, 1, navy],
    [3681, 3855, -1, navy],
    [3921, 4165, 1, ink, 'KESTREL'],
    [4191, 4407, -1, navy],
    [4367, 4535, 1, ink],
    [4587, 4817, -1, navy],
    [4804, 5076, 1, ink, 'KESTREL'],
    [4903, 5094, -1, navy],
  ],
  landmarks,
})
