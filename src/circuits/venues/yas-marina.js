import { palm, yacht } from '../harbour.js'
import { ice, ink, ivory, sides, steel, warm } from '../raceway.js'
import { lakes, waterMaterials } from '../water.js'

const aqua = [0.054, 1.07, 1.54, 5],
  glass = [0.019, 0.095, 0.16, 9],
  limestone = [0.68, 0.59, 0.46, 8],
  teak = [0.38, 0.234, 0.13, 8]

// From the north breakwater around the hotel island, the trackside berths
// and the yacht club. The entrance opens directly onto the sea channel.
const island = [
  [151, 207],
  [174, 211],
  [194, 227],
  [205, 257],
  [208, 294],
  [205, 331],
  [194, 360],
  [174, 375],
  [135, 377],
]
const promenade = [
  [345, 490],
  [321, 308],
]
const shore = [
  [438, 222],
  [301, 241],
  [294, 191],
  [251, 197],
  [236, 84],
  [136, 98],
  ...island,
  [97, 389],
  [18, 403],
  [31, 485],
  [136, 550],
  [264, 560],
  [256, 502],
  ...promenade,
  [451, 290],
]
const channel = [
  [477, 420],
  [479, 583],
  [564, 671],
  [820, 549],
  [772, 267],
  [670, 72],
  [560, -139],
  [514, -547],
  [482, -952],
  [409, -1013],
  [309, -735],
  [294, -553],
  [331, -262],
  [391, 3],
]

// Cut the terrain back under the stone walk. Otherwise the landscape's
// 12 m grid can leave sloping banks above water between the pontoons.
const walk = 9.5
function normal(i) {
  const [x, z] = shore[i],
    [x1, z1] = shore[i + 1]
  const length = Math.hypot(x1 - x, z1 - z)
  return [(z - z1) / length, (x1 - x) / length]
}
const edge = shore.map(([x, z], i) => {
  const [a, c] = normal(Math.max(0, i - 1)),
    [d, e] = normal(Math.min(shore.length - 2, i))
  const scale = 1 / (1 + a * d + c * e)
  return (w) => [x + w * (a + d) * scale, z + w * (c + e) * scale]
})
const points = [...edge.map((p) => p(walk)), ...channel]

export const coast = {
  ...waterMaterials,
  water: () => lakes([{ points }], -2.7, [0.045, 0.34, 0.39, 22]),
}

// Keep local +X along the quay and the bows pointing out over local -Z.
function along(b, [x, z], [endX, endZ], fn) {
  const dx = endX - x,
    dz = endZ - z
  b.group(x, 0, z, Math.atan2(-dz, dx), () => fn(Math.hypot(dx, dz)))
}

// The floating fingers sit below the stone walk. Leave the mitred corners
// closed even where the quay doubles back into the smaller marina.
function quay(b) {
  const last = shore.length - 1
  const strip = (front, back, mat) =>
    b.patch(
      1,
      last,
      (u, v) => {
        const [width, y] = u ? back : front
        const [x, z] = edge[Math.round(v * last)](width)
        return [x, y, z]
      },
      mat,
    )
  strip([0, -1.6], [0, 3.13], limestone)
  strip([-0.1, 2.71], [-0.1, 2.89], warm)
  strip([0, 3.13], [walk, 3.13], limestone)
  strip([walk, 3.13], [walk, -1.6], limestone)
}

// Low cabin launches beside the hotel and flybridge cruisers at the club.
function launch(b, x, length) {
  b.group(x, 0, -length * 0.5 - 4.7, 0, () => {
    const r = length * 0.15,
      h = Math.max(1, length / 13)
    b.patch(
      8,
      5,
      (u, v) => {
        const a = u * 2 * Math.PI
        return [
          r * Math.cos(a) * (1 - 0.96 * v ** 4),
          h * (0.34 + 0.88 * Math.sin(a) + 0.67 * v ** 3),
          length * (0.5 - v),
        ]
      },
      ivory,
    )
    b.box(0, 0.59 * h, 0.47 * length, 1.76 * r, 1.06 * h, 0.061 * length, ivory)
    b.box(0, 1.42 * h, 0, 1.51 * r, h, 0.44 * length, glass)
    b.box(0, 1.96 * h, 0.4, 1.62 * r, 0.16 * h, 0.51 * length, b.random() > 0.28 ? ivory : ink)
    b.box(0, 1.79 * h, 0.224 * length, 1.19 * r, 0.14, 0.24, warm)
    if (length > 15) {
      b.box(0, 2.42 * h, 0.6, 1.1 * r, 0.93 * h, 0.28 * length, glass)
      b.box(0, 2.93 * h, 0.8, 1.19 * r, 0.22, 0.34 * length, ivory)
      b.box(0, 3.46 * h, 0, 0.11, 1.1 * h, 0.12, steel)
      b.box(0, 4 * h, 0, 0.22, 0.2, 0.22, ice)
    }
  })
}

function berths(b, start, end, lengths) {
  along(b, start, end, (width) => {
    const pitch = width / lengths.length
    b.box(width / 2, 0.27, -2.1, width, 0.91, 4.2, teak)
    b.box(width / 2, 0.36, -4.23, width, 0.46, 0.17, ivory)
    for (const [i, length] of lengths.entries()) {
      const x = (i + 0.5) * pitch
      if (length <= 25) launch(b, x, length)
      else {
        const size = length / 32
        yacht(b, x, -5.7 - 15.3 * size, 0, size, 0.07)
        for (const side of sides) {
          const cleat = x + side * pitch * 0.38
          b.box(cleat, 0.85, -3.2, 0.23, 0.36, 0.23, ink)
          b.rod([cleat, 0.91, -3.2], [x + side * 3 * size, 2.2 * size, -6.35], 0.054, ivory, 0.054, 4)
        }
      }
      if (i % 2 === 0) {
        const depth = 0.77 * length
        b.box(i * pitch, 0.29, -4.2 - depth / 2, 1.3, 0.81, depth, teak)
        b.box(i * pitch, 0.39, -4.2 - depth, 0.52, 2.78, 0.52, ink)
        b.box(i * pitch, 1.84, -4.2 - depth, 0.48, 0.27, 0.48, aqua)
      }
    }
  })
}

// White shells sweep over the waterfront restaurants. The observation
// tower flares out into a glazed lookout above the northern wing.
function club(b, width) {
  b.box(width / 2, -1.94, walk + 34, width, 4, 68, limestone)
  for (const [x, z, rx, rz, h] of [
    [48, 36, 39, 23, 10],
    [116, 35, 29, 21, 12],
    [150, 35, 27, 24, 16],
  ]) {
    const rim = (u, r, y) => {
      const a = u * 2 * Math.PI
      return [x + rx * r * Math.cos(a), y, z - rz * r * Math.sin(a)]
    }
    b.patch(32, 1, (u, v) => rim(u, 0.9 + 0.07 * v, h * v), glass)
    for (const f of [0.41, 0.79]) {
      b.patch(32, 1, (u, v) => rim(u, 0.98, h * f + 0.42 * v), ivory)
      b.patch(32, 1, (u, v) => rim(u, 0.98, h * f - 0.22 * v), warm)
    }
    b.oval(x, h, z, rx, 2.46, rz, ivory, null, 24)
    b.oval(x - rx * 0.26, h + 1.08, z, rx * 0.39, 4.18, rz * 0.46, glass, null, 16)
    for (let i = 0; i < 15; i++) b.rod(rim(i / 28, 0.91, 0), rim(i / 28, 0.99, h), 0.22, ivory, 0.37, 5)
  }
  b.group(154, 0, 23, 0, () => {
    b.cyl(0, 17.5, 0, 1.4, 35, ivory, 9.41, null, 28)
    b.cyl(0, 39.1, 0, 9.42, 8.3, glass, 12.22, null, 28)
    for (let i = 0; i < 24; i++)
      b.group(0, 0, 0, (i * Math.PI) / 12, () => {
        b.rod([0, 34.99, 9.43], [0, 43.26, 12.31], 0.12, steel, 0.12, 4)
      })
    b.cyl(0, 34.95, 0, 9.53, 0.42, aqua, 9.6, null, 28)
    b.cyl(0, 43.39, 0, 12.36, 0.32, ice, 12.48, null, 28)
    b.cyl(0, 43.96, 0, 13.2, 0.86, ivory, 12.1, null, 28)
    b.cyl(0, 47.8, 0, 0.18, 8.4, steel, 0.08, null, 6)
    b.box(0, 52, 0, 0.39, 0.46, 0.39, [2.41, 0.08, 0.014, 5])
  })
  for (let x = 7; x < width; x += 16) {
    palm(b, x, 0, 4.5, 9 + b.random() * 4.5)
    b.box(x, 0.91, 1, 0.32, 1.82, 0.32, steel)
    b.box(x, 1.98, 1, 0.37, 0.36, 0.37, warm)
  }
}

export function marina(b, land, water) {
  b.group(0, water.level, 0, 0, () => {
    quay(b)
    // The longest stern-to berths follow the outside of Turns 10–12.
    berths(b, [151, 551], [252, 559], [53, 46, 61, 58, 48])
    berths(b, [55, 500], [121, 541], [42, 34, 39, 35, 44])
    berths(b, [19, 411], [30, 478], [32, 36, 40, 35])
    berths(b, [125, 380], [81, 392], [27, 29, 22])
    for (let i = 2; i < 6; i++) berths(b, island[i], island[i + 1], [11, 9, 12, 10, 9])
    berths(b, [137, 105], [150, 200], [16, 23, 21, 25, 26, 23, 22, 24])
    berths(b, [249, 183], [237, 93], [14, 11, 13, 9, 12, 11, 13, 10, 12, 13, 11, 14])
    along(b, ...promenade, (width) => {
      for (const x of [57, 138]) {
        berths(b, [x, 0], [x, -81], [18, 23, 22, 21, 25, 23, 20])
        berths(b, [x, -81], [x, 0], [22, 18, 21, 25, 23, 21, 24])
      }
      b.group(0, 3.13, 0, 0, () => club(b, width))
    })
    yacht(b, 544, 406, -0.5, 1.48, 0.07)
    yacht(b, 464, 68, 0.24, 1.77, 0.07)
  })
  for (let z = 343; z <= 490; z += 24) {
    const x = 434 + (z - 343) * 0.13
    palm(b, x, land.height(x, z), z, 10.5 + b.random() * 3)
  }
}
