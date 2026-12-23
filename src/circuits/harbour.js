import { tunnels, at, point, barrier, halfWidthAt, length, tunnel, shelter } from '../track.js'
import { fan } from '../grove.js'
import { lettering } from '../lettering.js'
import {
  boards,
  sides,
  ink,
  ivory,
  red,
  steel,
  ice,
  warm,
  place,
  panel,
  ribbon,
  stand,
  pits,
  gantry,
  markers,
  fence,
} from './raceway.js'

const stone = [0.63, 0.58, 0.47, 8],
  stucco = [0.98, 0.77, 0.53, 8],
  slate = [0.095, 0.128, 0.16, 9],
  bronze = [0.12, 0.28, 0.24, 24],
  green = [0.042, 0.118, 0.043, 8]
const tau = Math.PI * 2
const trims = [
  [1, 0.94, 0.87],
  [1, 0.77, 0.56],
  [0.79, 0.9, 1],
  [0.85, 0.79, 0.69],
  [1, 0.68, 0.57],
]
function tower(b, x, y, z, w, d, floors, angle, id, near = false, covered = false) {
  const h = 3.24 * floors
  const tint = trims[Math.floor(b.random() * trims.length)]
  b.group(x, y, z, angle, () => {
    if (!covered) b.box(0, -32, 0, w, 64, d, stone)
    b.box(0, h / 2, 0, w - 0.12, h, d - 0.12, slate)
    for (let i = 0; i < 4; i++)
      b.group(0, 0, 0, (i * Math.PI) / 2, () => {
        const width = i % 2 ? d : w,
          depth = i % 2 ? w : d
        for (let level = 0; level < floors; level += 8) {
          const rows = Math.min(8, floors - level)
          panel(
            b,
            id,
            0,
            (level + rows * 0.5) * 3.24,
            depth / 2,
            width,
            3.24 * rows,
            Math.min(8, Math.round(width / 3.5)),
            rows,
            tint,
          )
        }
        if (near && i === 0) {
          for (let n = 1; n < floors; n++) {
            const v = n * 3.24
            b.box(0, v, depth / 2 + 0.39, width + 0.29, 0.201, 1.31, ivory)
            b.box(0, v + 0.94, depth / 2 + 0.92, width + 0.12, 0.09, 0.08, steel)
            if (n === 1 || n === floors - 1)
              b.box(0, v - 0.13, depth / 2 + 0.93, width - 0.15, 0.065, 0.09, warm)
          }
          for (let j = 0; j <= 4; j++)
            b.box(width * (j / 4 - 0.5), h * 0.5, depth / 2 + 0.51, 0.18, h, 1.18, stone)
        }
      })
    b.box(0, h, 0, w + 0.66, 0.48, d + 0.66, ivory)
    b.box(-w * 0.1, h + 1.24, 0, w * 0.53, 2.4, d * 0.6, id === 1 ? [0.39, 0.154, 0.089, 8] : stone)
    if (near) {
      b.box(w * 0.36, h + 1, 1, 1.83, 1.65, 2.62, steel)
      const cloth = [bronze, ivory, [0.58, 0.185, 0.092, 8], slate][Math.floor(b.random() * 4)]
      b.box(0, 3.62, d * 0.5 + 0.56, w, 0.47, 2.71, cloth)
      for (let j = 0; j < 4; j++) {
        const y = 3.24 * (1 + ((j * 7 + floors) % Math.max(1, floors - 1))) - 0.41
        b.box((w * (j - 1.5)) / 4, y, d / 2 + 1.04, w * 0.23, 0.09, 1.85, cloth, 0, [0.28, 0, 0])
      }
    }
  })
}
export function palm(b, x, y, z, h) {
  b.group(x, y, z, b.random() * tau, () => {
    b.cyl(0, -2.62, 0, 1.3, 6, stone, 1.35, null, 8)
    b.cyl(0, 0.37, 0, 1.46, 0.21, ivory, 1.47, null, 8)
    b.oval(0, 0.5, 0, 1.32, 0.56, 1.35, green, null, 8)
    b.rod([0, -0.7, 0], [0.28, h, 0], h * 0.039, [0.23, 0.137, 0.085, 8], h * 0.022, 7)
    for (let i = 0; i < 16; i++) {
      const a = 2.4 * i,
        r = h * (0.26 + 0.26 * b.random()),
        lift = 0.32 * b.random()
      const mat = [0.045 + 0.08 * b.random(), 0.13 + 0.14 * b.random(), 0.04, 8]
      b.patch(
        2,
        18,
        (u, v) => {
          const fringe = Math.round(v * 18) % 2 ? 0.46 : 1
          const w = (u - 0.5) * r * 0.32 * Math.sin(v * Math.PI) ** 0.6 * fringe
          return [
            0.28 + Math.sin(a) * r * v + w * Math.cos(a),
            h + r * (Math.sin(v * 2.7) * 0.35 + lift * v * 2 - v ** 3 * 0.62) - Math.abs(w) * 0.51,
            Math.cos(a) * r * v - w * Math.sin(a),
          ]
        },
        mat,
      )
    }
  })
}
function city(b) {
  // Keep the seaward half of the skyline open. Terraced high rises climb
  // the foothills inland, behind the closer street-level blocks.
  for (let i = 0; i < 195; i++) {
    const t = b.random(),
      depth = 45 + 225 * b.random()
    const x = t < 0.21 ? -depth : t * 1210 - 254
    const z = t < 0.21 ? 375 - t * 2750 : Math.min(-211, -0.74 * x - 200) - depth
    const y = depth * 0.32 - 11
    tower(
      b,
      x,
      y,
      z,
      19 + b.random() * 21,
      18 + b.random() * 12,
      6 + Math.floor(b.random() * 14),
      b.random() - 0.5,
      i % 3,
    )
  }
  b.patch(
    145,
    12,
    (u, v) => {
      const a = -1.9 + u * 3.06,
        r = 765 + v * 392
      return [
        289 + r * Math.sin(a),
        -31 + Math.sin(v * 2.47) * (179 + 66 * Math.cos(23 * u) + 46 * b.random()),
        -106 - r * Math.cos(a),
      ]
    },
    [0.14, 0.155, 0.14, 8],
  )
  const samples = Array.from({ length: Math.ceil(length / 4) }, (_, i) => at(i * 4))
  function row(start, end, side, offset, height, id, step = 22) {
    for (let s = start; s < end; s += step) {
      const setback = Math.max(offset, barrier(s, side) + 13)
      const { x, y, z } = point(s, side * setback)
      const w = step * (0.84 + 0.13 * b.random()),
        d = 16
      const yaw = -at(s).yaw - (side * Math.PI) / 2
      // Reject footprints which cut across either leg of a switchback.
      const c = Math.cos(yaw),
        t = Math.sin(yaw)
      if (
        samples.some((p) => {
          const dx = p.x - x,
            dz = p.z - z
          return Math.abs(c * dx - t * dz) < w / 2 + 7.7 && Math.abs(t * dx + c * dz) < d / 2 + 7.7
        })
      )
        continue
      tower(
        b,
        x,
        y - 1.6,
        z,
        w,
        d,
        height + Math.floor(b.random() * 5),
        yaw,
        id ?? Math.floor(b.random() * 3),
        true,
      )
    }
  }
  row(-277, 137, -1, 18, 6)
  row(175, 600, -1, 22, 7, 0, 25)
  row(363, 610, -1, 53, 12, 2, 34)
  row(862, 1026, -1, 25, 6, 1)
  row(1038, 1055, -1, 34, 6, 1)
  row(896, 1020, 1, 21, 5, 1)
  row(1380, 1455, -1, 28, 8, 2)
  row(1060, 1166, -1, 22, 10, 0)
  row(1118, 1329, 1, 22, 7, 0)
  row(1317, 1395, -1, 24, 10, 2)
  row(3025, 3380, -1, 64, 11, 0, 31)
  row(1940, 2012, 1, 19, 10, 0)
  row(2900, 2948, -1, 21, 6, 1)
  // Sainte Dévote chapel, campanile and cliff gardens.
  b.group(2, 1, -166, 0.48, () => {
    b.box(0, 7, 0, 12, 14, 17, stucco)
    b.box(-5, 11, 1, 4, 22, 5, ivory)
    b.cyl(-5, 24.6, 1, 3.55, 5.4, bronze, 0.09, null, 4)
    b.box(-5, 28, 1, 0.13, 2, 0.13, warm)
    b.box(-5, 28.2, 1, 1.19, 0.13, 0.13, warm)
    for (const s of sides) b.box(3 * s, 15, 0, 7, 0.6, 18, [0.57, 0.24, 0.13, 8], 0, [0, 0, -s * 0.41])
    b.round(0, 4, 8.52, 4.4, 8, 0.35, 0.17, ink)
    b.cyl(0, 11, 8.6, 1.8, 0.4, warm, 1.8, [Math.PI / 2, 0, 0])
  })
  // The sea-facing hotel is built over the tunnel, on a curved podium.
  for (let s = 1495; s < 1820; s += 29) {
    const p = point(s, 5, 6.6)
    tower(
      b,
      p.x,
      p.y,
      p.z,
      29.3,
      25,
      6 + Math.floor(2 * Math.cos(s / 43)),
      Math.PI / 2 - at(s).yaw,
      0,
      true,
      true,
    )
  }
}
function casino(b) {
  // Belle Époque frontage facing the square, with paired lantern towers.
  b.group(534, 39, -408, -1.09, () => {
    b.box(0, -9, 0, 96, 18, 78, stone)
    b.box(0, 10, 0, 72, 20, 27, stucco)
    b.box(0, 21, 0, 74, 2, 29, slate)
    b.box(0, 24, 0, 64, 5, 22, slate)
    for (const s of sides) {
      const x = 12 * s
      b.box(x, 14, 14, 7.7, 28, 7.6, ivory)
      for (const y of [10, 19, 24, 28]) b.box(x, y, 14, 8.77, 0.57, 8.5, stucco)
      b.cyl(x, 29.3, 14, 4.72, 2.48, slate, 3.23, null, 8)
      b.oval(x, 31.2, 14, 3.67, 4.73, 3.67, bronze)
      b.cyl(x, 36.64, 14, 0.62, 3.68, warm, 0.075)
      for (const y of [6, 14, 22]) b.round(x, y, 17.92, 2.97, 5, 0.31, 0.15, warm)
      b.box(s * 29, 10.4, 13, 14, 20, 6, ivory)
      b.oval(s * 29, 20.44, 12, 7.52, 6.52, 6.21, slate)
    }
    for (let i = -9; i <= 9; i++) {
      if (Math.abs(i) === 3) continue
      const x = i * 3.69,
        z = Math.abs(i) > 5 ? 16.29 : 13.9
      for (const y of [6.8, 15.46]) {
        b.box(x, y, z, 2.45, 4.91, 0.25, ink)
        b.cyl(x, y + 2.34, z, 1.23, 0.26, ink, 1.23, [Math.PI / 2, 0, 0])
        b.box(x, y, z + 0.16, 1.88, 4.29, 0.15, warm)
        b.box(x, y, z + 0.25, 0.13, 4.29, 0.06, slate)
        b.cyl(x - 1.65, y, z + 0.35, 0.36, 7.69, ivory, 0.27)
      }
    }
    for (const y of [2, 10.43, 19.73]) b.box(0, y, 14, 73, 0.64, 5.41, ivory)
    b.box(0, 7.45, 17.2, 21, 0.78, 8.34, bronze)
    b.box(0, 8.21, 21.39, 17.1, 2.49, 0.33, ink)
    lettering(b, 'CASINO', 0, 8.21, 21.6, 1.88, [4.3, 2.52, 0.82])
    b.cyl(0, 21.7, 14, 3.77, 1.3, stone, 3.77, [Math.PI / 2, 0, 0])
    b.cyl(0, 21.7, 14.7, 2.77, 0.19, warm, 2.77, [Math.PI / 2, 0, 0])
    for (const a of [-0.7, 0.93])
      b.box(Math.sin(a), 21.7 + Math.cos(a), 14.9, 0.186, 2.3, 0.14, ink, 0, [0, 0, -a])
  })
  tower(b, 464, 38, -369, 55, 33, 7, 1.22, 1, true)
  for (const s of [625, 647, 689, 721, 768, 801, 849, 876, 912, 939, 977, 1009, 1032]) {
    const p = point(s, 7.53)
    palm(b, p.x, p.y, p.z, 6 + b.random() * 6)
  }
}
function hairpin(b) {
  // Low planted island inside the descending left-hand loop.
  ribbon(
    b,
    [
      [-5.34, 0.04],
      [-5.34, 0.75],
      [-8, 0.75],
    ],
    stone,
    1171,
    1224,
    1,
  )
  for (let s = 1179; s < 1218; s += 3) {
    const p = point(s, -6.62, 0.76)
    b.oval(p.x, p.y, p.z, 1.24, 0.57, 1.19, green, null, 8)
    for (let j = -1; j <= 1; j++)
      b.oval(p.x + j * 0.31, p.y + 0.54, p.z, 0.32, 0.14, 0.29, j ? red : ivory, null, 6)
    if (s % 9 === 0) palm(b, p.x, p.y, p.z, 3 + b.random() * 4)
  }
  tower(b, 695, 13, -459, 43, 22, 9, -2.61, 0, true)
  // The retaining wall below the upper street, around the turn to Portier.
  ribbon(
    b,
    [
      [-6.02, 0],
      [-6.02, 6.83],
      [-6.66, 6.83],
    ],
    slate,
    1241,
    1304,
    1,
  )
  for (const y of [1.01, 2.1, 3.19, 4.28, 5.37, 6.46]) {
    ribbon(
      b,
      [
        [-5.99, y],
        [-5.99, y + 0.04],
      ],
      steel,
      1241,
      1304,
      1,
    )
  }
  for (let s = 1241; s < 1304; s += 8)
    place(b, s, -5.91, () => {
      b.box(0, 3.44, 0, 0.24, 7, 0.21, steel)
      b.box(0.15, 5.7, 0, 0.1, 1.51, 0.25, warm)
    })
  for (const s of [1245, 1261, 1277, 1293])
    place(
      b,
      s,
      -5.8,
      () => {
        b.box(0, 3.78, 0, 6.92, 1.85, 0.13, red)
        lettering(b, 'MONACO', 0, 3.78, 0.086, 0.88, ivory)
      },
      0,
      Math.PI / 2,
    )
  ribbon(
    b,
    [
      [6.1, 0.14],
      [6.1, 0.76],
      [10.23, 0.76],
      [10.23, -26],
    ],
    stone,
    1098,
    1290,
    1,
  )
  for (let s = 1098; s < 1290; s += 17) {
    const p = point(s, 7.83)
    palm(b, p.x, p.y, p.z, 6 + b.random() * 4)
  }
}
const bay = 12
const firstLamp = tunnel[0] + bay / 2
const lampOffset = 1.72
const activeBays = 4
export const galleryLights = Array.from({ length: activeBays * 2 }, () => ({
  spot: { direction: [0, -1, 0], inner: 32, outer: 57, range: [7, 11] },
}))
const concrete = [0.41, 0.36, 0.31, 23]
const frame = [0.115, 0.12, 0.13, 8]

// Cast the soffit separately so the side normals don't round its edges.
function ceiling(b) {
  const [a, z] = tunnel
  for (let s = a; s < z; s += bay)
    ribbon(
      b,
      [
        [-8.5, 5.5],
        [6.9, 5.5],
      ],
      concrete,
      s,
      s + bay,
    )
  ribbon(
    b,
    [
      [6.9, 5.5],
      [6.9, 6.8],
      [-8.5, 6.8],
      [-8.5, 5.5],
    ],
    frame,
    a,
    z,
  )
  for (const side of sides) {
    const x = side * 5.16
    ribbon(
      b,
      [
        [x - side * 0.46, 5.51],
        [x - side * 0.46, 5.36],
        [x + side * 0.46, 5.03],
        [x + side * 0.46, 5.51],
      ],
      ink,
      a,
      z,
    )
    ribbon(
      b,
      [
        [x - side * 0.61, 5.51],
        [x - side * 0.61, 5.35],
        [x - side * 0.46, 5.32],
      ],
      frame,
      a,
      z,
    )
    // Each angled housing has two separate lenses and a dark gap to the next pair.
    for (let d = a + 3; d < z; d += bay / 2)
      for (const dz of [-0.89, 0.89]) {
        ribbon(
          b,
          [
            [x - side * 0.29, 5.28],
            [x + side * 0.29, 5.07],
          ],
          [2.21, 1.45, 0.65, 5],
          d + dz - 0.8,
          d + dz + 0.8,
          1,
        )
      }
  }
  for (let d = firstLamp; d < z; d += bay) {
    place(b, d, 0, () => {
      b.box(0, 5.44, 0, 9.42, 0.18, 0.61, frame)
      for (const side of sides) {
        const x = side * lampOffset
        b.box(x, 5.33, 0, 2.77, 0.16, 0.71, ink)
        for (const row of sides) b.box(x, 5.244, row * 0.146, 2.51, 0.055, 0.195, [2.52, 1.74, 0.94, 5])
      }
    })
  }
}
function gallery(b) {
  const [a, z] = tunnel
  ceiling(b)
  ribbon(
    b,
    [
      [6.43, 0.04],
      [6.43, 5.51],
    ],
    ivory,
    a,
    z,
  )
  for (const y of [1.78, 2.52, 3.26, 4, 4.74])
    ribbon(
      b,
      [
        [6.41, y],
        [6.41, y + 0.022],
      ],
      steel,
      a,
      z,
    )
  for (let s = a + 24; s < z; s += 60)
    place(b, s, 6.25, () => {
      b.box(0, 1.61, 0, 0.24, 3.21, 1.82, slate)
      b.box(-0.135, 1.6, 0, 0.05, 2.96, 1.56, red)
      b.box(-0.17, 3.53, 0, 0.1, 0.32, 1.13, [0.19, 1.75, 0.65, 5])
    })
  for (let s = a; s < z; s += 6) {
    place(b, s, -7.41, () => b.box(0, 2.76, 0, 1.22, 5.92, 1.15, ivory))
    place(b, s, 6.37, () => b.box(0, 2.72, 0, 0.13, 5.65, 0.24, steel))
  }
  for (const v of [a, z])
    place(b, v, 0, () => {
      b.box(0, 6.46, 0, 17.9, 2.34, 0.58, ivory)
      b.box(0, 6.42, 0.34, 13.7, 1.89, 0.27, red)
      lettering(b, 'MONACO', 0, 6.39, 0.52, 1.26, [2, 2, 2])
    })
}
// Only the nearby ceiling fixtures need a dynamic light. Logical positions
// are fixed in the tunnel so their reflections travel past the car.
export function lightGallery(scene, s) {
  const { lamps, fixtureColor } = scene.uniforms
  if (!lamps || !fixtureColor) return
  // Recycle fixtures beyond the chase camera and fade distant pools
  // before their slot moves. Brightness at a given panel is speed independent.
  const rear = 14
  const reach = activeBays * bay - rear
  const [start, end] = tunnels.find(([a, z]) => s + reach >= a && s - rear < z) ?? [0, 0]
  const firstLamp = start + bay / 2
  const first = firstLamp + Math.ceil((s - rear - firstLamp) / bay) * bay
  for (let n = 0; n < activeBays; n++) {
    const d = first + n * bay
    const gain =
      d >= start && d < end ? Math.max(0, Math.min(1, (d - s + rear) / 6, (reach - d + s) / 12)) : 0
    for (const [j, side] of sides.entries()) {
      const i = 4 + n * 2 + j
      if (gain) lamps.value[i].copy(point(d, side * lampOffset, 5.18))
      fixtureColor.value[i].set(18 * gain, 15 * gain, 11 * gain, 0)
    }
  }
}
export function yacht(b, x, z, angle, size, y = -4.41) {
  b.group(x, y, z, angle, () => {
    const shell = b.random() < 0.31 ? slate : ivory
    b.patch(
      10,
      12,
      (u, v) => {
        const a = tau * u,
          r = size * 0.89 * (1 - 0.89 * v ** 6)
        return [
          r * 4.32 * Math.cos(a),
          size * (1.12 + 1.79 * Math.sin(a) + v ** 4 * 1.72),
          size * (15 - 32 * v),
        ]
      },
      shell,
    )
    b.oval(0, 1.09 * size, 15 * size, 3.8 * size, 1.83 * size, 0.29 * size, shell, null, 10)
    for (const side of sides) {
      const x = side * 3.47 * size
      b.box(x, 3.97 * size, 2 * size, 0.063, 0.071, 23 * size, steel)
      for (let i = -2; i <= 3; i++) b.box(x, 3.46 * size, i * 4.4 * size, 0.08, 1.13 * size, 0.08, ivory)
      b.box(x, 4.08 * size, 13 * size, 0.26, 0.17, 0.19, side < 0 ? [3, 0.04, 0.01, 5] : [0.02, 1.4, 0.51, 5])
    }
    const levels = size > 1.12 ? 3 : 2
    for (let i = 0; i < levels; i++) {
      const h = 3.14 + 2.52 * i,
        w = 7.1 - i * 1.09,
        d = 22 - i * 4.4
      b.box(0, size * h, 0, w * size, 0.52 * size, d * size, ivory)
      b.box(0, (h + 1.31) * size, 0, (w - 0.9) * size, 2.4 * size, (d - 3.7) * size, ivory)
      b.box(0, (h + 1.62) * size, 0, (w - 0.84) * size, 1.08 * size, (d - 3.57) * size, slate)
      for (const s of sides)
        b.box(s * (w - 0.92) * 0.5 * size, (h + 1.26) * size, -0.54, 0.18, 0.12, d * 0.65 * size, warm)
    }
    const top = (3.14 + levels * 2.52) * size
    b.box(0, top, 0, 6 * size, 0.33, 15.1 * size, ivory)
    b.cyl(0, top + 2.34, 0, 0.19, 5.63, ivory, 0.069, null, 6)
    b.box(0, top + 3.45, 0, 3.54, 0.14, 0.17, ivory)
    b.oval(0, top + 1.1, 2, 0.81, 0.76, 0.81, ivory, null, 8)
    b.box(0, top + 5.23, 0, 0.22, 0.21, 0.23, ice)
  })
}
function port(b) {
  // Port Hercule. The quay and harbour roads are just above sea level.
  b.box(341, -4.87, 37, 1880, 0.62, 1800, [0.052, 0.128, 0.213, 9])
  for (let x = 129; x < 406; x += 13) yacht(b, x, x > 307 ? -77 : -92, 3.02, 0.72 + 0.69 * b.random())
  for (let i = 0; i < 17; i++) yacht(b, 122 + i * 0.14 * i, 5 + 14 * i, -1.37, 0.93 + 0.56 * b.random())
  for (let i = 0; i < 11; i++) yacht(b, 227 + 14 * i, 292 - i * 4, 2.96, 0.79 + 0.54 * b.random())
  for (const x of [198, 363, 444]) {
    b.box(x, -3.93, 49, 4, 1.28, 172, stone)
    for (const s of sides)
      for (let i = 0; i < 11; i++) yacht(b, x + s * 22, -20 + 13 * i, -s * 1.571, 0.74 + 0.41 * b.random())
  }
  // Stainless pool deck, diving boards and striped lane ropes.
  b.group(41, -2, 119, 0.175, () => {
    b.box(0, -1.12, 0, 32, 2.34, 71, ivory)
    b.box(0, 0.13, 0, 21, 0.11, 51, [0.04, 0.64, 0.89, 9])
    for (let j = -4; j <= 4; j++) b.box(j * 2.16, 0.22, 0, 0.085, 0.11, 50, ivory)
    b.box(0, 3, 28, 2.23, 6, 2.52, ivory)
    for (const y of [2.4, 6]) b.box(0, y, 26, 2.5, 0.23, 6.42, ivory)
  })
  // Red awnings and round terrace inside La Rascasse.
  b.group(149, -2, 354, 0.3, () => {
    b.cyl(0, 4, 0, 11, 8, stucco, 11, null, 16)
    for (const y of [3.8, 7.8]) {
      b.cyl(0, y, 0, 13, 0.66, red, 10, null, 16)
      b.cyl(0, y - 1.6, 0, 11.05, 1.86, slate, 11.05, null, 16)
    }
    for (let j = 0; j < 16; j++)
      b.box(11.25 * Math.cos((j * tau) / 16), 4, 11.25 * Math.sin((j * tau) / 16), 0.37, 8, 0.37, ivory)
    b.cyl(0, 9, 0, 9.3, 1.9, stone, 4.46)
    lettering(b, 'RASCASSE', 0, 9.37, 9.81, 1.72, [3, 2.1, 1.2])
  })
}
function promenade(b) {
  for (const side of sides) {
    // The tarmac goes all the way to the barrier, including the escape
    // road. Start the raised pavement behind the Armco, never across it.
    b.patch(
      1, length,
      (u, v) => {
        const s = v * length
        const x = u ? barrier(s, side) + 0.06 : halfWidthAt(s) - 0.012
        return point(s, side * x, -0.003).toArray()
      },
      [0.104, 0.103, 0.106, 26],
    )
    for (const [start, end, width] of [
      [0, 1086, 2.67],
      [1086, 1318, 0.64],
      [1318, length, 2.67],
    ]) {
      ribbon(
        b,
        [
          [0, -0.02],
          [0, 0.17],
          [side * width, 0.17],
          [side * width, -47],
        ],
        stone,
        start,
        end,
        1,
        (s) => side * barrier(s, side),
      )
    }
    for (const [a, z] of [
      [-352, 155],
      [176, 1100],
      [1266, 1460],
      [1910, 2324],
      [2435, 2814],
      [2927, 2970],
    ])
      fence(b, a, z, side)
    for (let s = 0; s < length; s += 66) {
      if (shelter(s) || (s > 1160 && s < 1240)) continue
      place(b, s, side * (barrier(s, side) + 0.91), () => {
        b.cyl(0, 3.83, 0, 0.109, 7.89, slate, 0.056, null, 7)
        b.rod([0, 7.73, 0], [-side * 1.55, 8.06, 0], 0.065, steel)
        b.box(-side * 1.67, 8.05, 0, 0.88, 0.17, 0.4, slate)
        b.box(-side * 1.67, 7.94, 0, 0.81, 0.087, 0.32, warm)
        b.box(-side * 0.65, 5.65, 0, 1.25, 1.52, 0.04, ivory)
        b.box(-side * 0.65, 6.03, 0, 1.25, 0.76, 0.07, red)
      })
    }
  }
  ribbon(
    b,
    [
      [-6.3, 0],
      [-6.3, 7.91],
      [-8, 7.91],
    ],
    stone,
    198,
    613,
  )
  ribbon(
    b,
    [
      [6.2, 0],
      [6.2, 10.8],
      [8.1, 10.8],
    ],
    stone,
    1906,
    2006,
    1,
    (s) => barrier(s, 1) - 5.48,
  )
  // Keep the straight escape visibly separate from the left-right racing
  // surface. Diagonal hatching stops short of the through lane.
  const white = [0.74, 0.75, 0.72, 29]
  for (let s = 2045; s <= 2120; s += 4) {
    b.patch(1, 4, (u, v) => {
      const t = s + 0.36 * u - 2.4 * v
      const inner = halfWidthAt(t) + 1.2
      const outer = barrier(t, 1) - 9.5
      return point(t, inner + v * (outer - inner), 0.012).toArray()
    }, white)
  }
  ribbon(b, [[-9.62, 0.014], [-9.44, 0.014]], white, 2042, 2125, 1, (s) => barrier(s, 1))
  // Paint wraps the inside of the second apex and ends against the hatch.
  ribbon(b, [[1.7, 0.009], [3.65, 0.009]], [0.02, 0.25, 0.13, 29], 2044, 2066, 1, halfWidthAt)
  // A marshal light marks the rejoin, clear of the straight-through lane.
  place(b, 2119, barrier(2119, 1) + 0.21, () => {
    b.cyl(0, 1.65, 0, 0.07, 3.3, steel, 0.07, null, 8)
    b.box(-0.15, 2.92, 0, 0.53, 1.03, 0.29, ink)
    b.cyl(-0.15, 3.14, 0.16, 0.16, 0.06, [0.18, 0.012, 0.009, 8], 0.16, [Math.PI / 2, 0, 0], 10)
    b.cyl(-0.15, 2.7, 0.16, 0.16, 0.06, [0.04, 1.25, 0.38, 5], 0.16, [Math.PI / 2, 0, 0], 10)
  })
  // Dashes, zebra crossings and pale street markings.
  for (let s = 19; s < length - 21; s += 10)
    ribbon(
      b,
      [
        [-0.055, 0.043],
        [0.055, 0.043],
      ],
      [0.46, 0.46, 0.43, 29],
      s,
      s + 2.84,
      1,
    )
  for (const s of [117, 541, 858, 1027, 1355, 2002, 3033])
    for (let i = -4; i <= 4; i++)
      ribbon(
        b,
        [
          [i - 0.26, 0.045],
          [i + 0.26, 0.045],
        ],
        [0.61, 0.62, 0.58, 29],
        s,
        s + 2.51,
        1,
      )
  // Sector colours follow the race weekend. Keep the artwork Rainline's.
  const navy = [0.027, 0.023, 0.12, 8],
    blue = [0.009, 0.12, 0.43, 8],
    mint = [0.007, 0.39, 0.2, 8]
  const gold = [0.99, 0.64, 0.008, 8],
    ruby = [0.71, 0.008, 0.072, 8]
  for (const [a, z, color, text] of [
    [-165, 110, navy, 'KESTREL'],
    [110, 174, ink, 'MONACO'],
    [174, 466, ink, 'KESTREL'],
    [466, 727, [0.012, 0.076, 0.17, 8], 'RAINLINE'],
    [727, 910, ruby, 'CASINO'],
    [910, 1066, mint, 'RAINLINE'],
    [1066, 1135, blue, 'MONACO'],
    [1135, 1328, ink, 'KESTREL'],
    [1328, 1381, red, 'RAINLINE'],
    [1381, 1479, blue, 'MONACO'],
    [1900, 2015, [0.21, 0.02, 0.062, 8], 'RAINLINE'],
    [2015, 2075, ink, 'MONACO'],
    [2075, 2358, [0.018, 0.22, 0.07, 8], 'KESTREL'],
    [2358, 2605, navy, 'RAINLINE'],
    [2605, 2750, ink, 'MONACO'],
    [2750, 2910, gold, 'KESTREL'],
    [2910, 3030, ink, 'MONACO'],
    [3030, 3172, navy, 'KESTREL'],
  ])
    for (const side of sides) boards(b, a, z, side, color, text, color === gold ? red : ivory)
  // The chevrons on the narrowing right wall point back to the racing lane.
  ribbon(b, [[-0.205, 0], [-0.205, 1.07]], red, 2130, 2172, 0.5, (s) => barrier(s, 1))
  for (let s = 2130; s < 2172; s += 3) {
    for (const sign of sides) b.patch(1, 4, (u, v) => {
      const t = s + 1.2 * u + (1 - v) * 1.48
      return point(t, barrier(t, 1) - 0.216, 0.53 + sign * v * 0.51).toArray()
    }, white)
  }
  // Two lane approach, crossings and the continuous line in the gallery.
  for (const [a, z] of [
    [190, 536],
    [906, 1035],
    [1330, 1364],
    [1480, 1930],
    [1948, 2028],
  ])
    ribbon(
      b,
      [
        [1.55, 0.039],
        [1.68, 0.039],
      ],
      [0.68, 0.65, 0.6, 29],
      a,
      z,
      1,
    )
  for (const s of [1492, 1590, 1694, 1800])
    for (const x of [-1.6, 3])
      place(b, s, x, () => {
        b.box(0, 0.039, 0, 0.2, 0.01, 3.8, ivory)
        for (const side of sides)
          b.box(side * 0.34, 0.039, -1.5, 0.21, 0.01, 1.65, ivory, 0, [0, side * 0.5, 0])
      })
}
function headland(b) {
  // The old town sits above the south side of Port Hercule.
  const limestone = [0.32, 0.276, 0.202, 8]
  b.patch(
    122,
    10,
    (u, v) => {
      const x = -234 + 862 * u,
        ledge = 8 * Math.sin(52 * u) + 5 * Math.cos(172 * u)
      return [x, -8 + 64 * v + 2 * b.random(), 442 + ledge + v * 21 + 17 * Math.sin(9 * u) + 7 * b.random()]
    },
    limestone,
  )
  b.box(210, 24, 551, 830, 62, 136, limestone)
  for (let x = -90; x < 569; x += 23) {
    const z = 481 + 17 * Math.sin(((x + 234) / 862) * 9)
    tower(b, x, 52, z, 25, 29, 3 + Math.floor(b.random() * 4), 3.14 + b.random() * 0.38, 1)
    b.box(x, 51, z - 16, 24, 9, 5, stone)
    b.box(x, 55, z - 18.7, 22, 0.24, 0.14, warm)
    for (let j = 0; j < 4; j++) b.oval(x + 6 * j, 43 + 6 * b.random(), z - 26, 5, 4, 5, green, null, 7)
  }
  for (let x = -70; x < 450; x += 6) {
    const z = 436 + Math.sin(x * 0.31) * 6
    fan(b, 12, x, 29 + b.random() * 14, z, 26, 17 + b.random() * 10, b.random() * 0.75, 0, 1.05)
    if ((x + 70) % 18 === 0) fan(b, 10, x, 48, z, 4, 8 + b.random() * 14, 0.24, 0, 0.82)
  }
  for (let x = 45; x < 190; x += 31) {
    b.box(x, 65, 461, 14, 22, 14, stucco)
    for (let i = -2; i <= 2; i++) b.box(x + i * 2.9, 77, 454, 1.31, 2, 1.18, ivory)
    for (let i = -1; i <= 1; i++) b.box(x + i * 3, 70, 453.8, 1.12, 3, 0.54, warm)
  }
  // Apartments and planted terraces at the foot of the rock.
  for (let x = -25; x < 285; x += 26)
    tower(b, x, -2, 411, 26, 19, 4 + Math.floor(4 * b.random()), 3.14, 1, true)
  b.box(131, -4.47, 406, 462, 4.7, 57, stone)
  b.box(322, -4.02, 356, 256, 3, 33, stone)
  for (let x = 206; x < 440; x += 18) {
    b.cyl(x, 0.75, 343, 0.07, 6.94, steel)
    b.box(x, 4.22, 343, 1.75, 0.28, 0.59, warm)
  }
  for (let x = -93; x <= -13; x += 22) tower(b, x, -1, -190, 23, 20, 7 + Math.floor(b.random() * 6), 0, 1)
  b.box(-47, -3, -168, 188, 5, 57, stone)
}
export function monaco(b) {
  promenade(b)
  city(b)
  port(b)
  casino(b)
  hairpin(b)
  gallery(b)
  headland(b)
  pits(b, -202, 19, 1)
  stand(b, 54, 1, 5, false, 8.5)
  stand(b, 149, 1, 4, false, 8)
  stand(b, 839, -1, 4, false, 10)
  stand(b, 2280, 1, 3, false, 8)
  stand(b, 2343, 1, 10, false, 8)
  stand(b, 2518, -1, 7, false, 7)
  stand(b, 2500, 1, 8, false, 8)
  stand(b, 2691, 1, 9, false, 8)
  gantry(b, 61, 'MONACO', true)
  gantry(b, 357, 'KESTREL')
  gantry(b, 577, 'RAINLINE')
  gantry(b, 956, 'MONACO')
  gantry(b, 2763, 'KESTREL')
  gardens(b)
  waterfront(b)
  markers(b)
}

// Plane trees and clipped pines crown the retaining walls above the port.
// Raised canopies overhang the fence, leaving space for the chase camera.
function gardens(b) {
  for (const [a, z, side, setback, base, h, step] of [
    [28, 105, 1, 8.5, 0, 13, 11],
    [120, 158, -1, 9, 0, 16, 8],
    [185, 582, -1, 8.4, 7.8, 11, 11],
    [270, 566, 1, 9, 0, 10, 24],
    [593, 729, -1, 9, 0, 13, 9],
    [632, 756, 1, 10, 0, 9, 16],
    [772, 810, -1, 8, 0, 11, 11],
    [860, 1025, -1, 8.6, 0, 13, 13],
    [1038, 1098, 1, 10, 0, 11, 9],
    [1106, 1166, 1, 11, 0, 12, 10],
    [1312, 1370, -1, 9, 0, 12, 12],
    [1377, 1450, -1, 9, 0, 9, 13],
    [1918, 2004, 1, 8, 10.6, 10, 12],
    [2065, 2276, 1, 9, 0, 13, 10],
    [2786, 2842, 1, 10, 0, 9, 11],
    [2902, 2966, -1, 10, 0, 13, 12],
    [2970, 3126, -1, 8.9, 0, 11, 18],
    [3150, 3330, -1, 8, 0, 12, 10],
  ]) {
    for (let s = a; s < z; s += step + b.random() * 3) {
      const p = point(s, side * Math.max(setback, barrier(s, side) + 3.8), base)
      const height = h * (0.89 + 0.4 * b.random())
      const trunk = height * 0.55,
        reach = height * 0.69
      b.rod([p.x, p.y - 4, p.z], [p.x, p.y + trunk, p.z], 0.27, [0.23, 0.16, 0.108, 8], 0.14, 6)
      for (let i = 0; i < 5; i++) {
        const angle = i * 2.4 + s
        const x = p.x + Math.sin(angle) * reach * 0.28,
          z = p.z + Math.cos(angle) * reach * 0.28
        const y = p.y + trunk + 2 * b.random()
        b.rod([p.x, p.y + trunk * 0.64, p.z], [x, y, z], 0.13, [0.22, 0.14, 0.078, 8], 0.063, 5)
        for (const rot of [angle, angle + 1.57])
          fan(
            b,
            Math.floor(b.random() * 10),
            x,
            y - 0.78,
            z,
            reach,
            reach * 0.69,
            rot,
            0.16,
            0.88 + 0.65 * b.random(),
          )
      }
      for (let i = 0; i < 3; i++) fan(b, 12, p.x, p.y - 0.15, p.z, 5.25, 3.8, s + i * 1.05, 0.05, 1.3)
    }
  }
  // Beau Rivage has an arcade below the apartment terraces.
  for (let s = 205; s < 605; s += 10)
    place(
      b,
      s,
      -6.18,
      () => {
        b.box(0, 3.72, 0, 8.46, 7.7, 0.12, stucco)
        b.box(0, 2.1, 0.09, 6.28, 4.23, 0.1, slate)
        b.cyl(0, 4.2, 0.09, 3.14, 0.11, slate, 3.14, [Math.PI / 2, 0, 0], 16)
        for (const x of [-3.6, 3.6]) {
          b.box(x, 2.04, 0.28, 0.7, 4.62, 0.45, ivory)
          b.box(x, 4.31, 0.28, 1.08, 0.38, 0.53, stone)
        }
      },
      0,
      Math.PI / 2,
    )
  ribbon(
    b,
    [
      [-6.04, 7.68],
      [-6.04, 8.03],
      [-12, 8.03],
    ],
    ivory,
    198,
    613,
  )
  for (let s = 1170; s <= 1220; s += 6) {
    const p = point(s, 9, 0.48)
    for (let j = 0; j < 2; j++) fan(b, 12 + j, p.x, p.y, p.z, 7, 5, -at(s).yaw + 1.1 + j * 0.74, 0, 1.35)
  }
  // Garden island outside the casino, with stepped beds and a fountain.
  b.group(508, 40, -436, 0.4, () => {
    b.cyl(0, -3, 0, 10, 6, stone, 10, null, 24)
    b.cyl(0, 0.1, 0, 9.3, 0.5, green, 9.2, null, 24)
    for (let j = 0; j < 20; j++) {
      const a = (j * tau) / 20
      b.oval(7.86 * Math.cos(a), 0.48, 7.86 * Math.sin(a), 1.27, 0.64, 1.35, j % 2 ? red : ivory, null, 8)
    }
    b.cyl(0, 0.6, 0, 5, 0.9, ivory, 5.2)
    b.cyl(0, 1.08, 0, 4.78, 0.07, [0.06, 0.54, 0.66, 9])
    b.cyl(0, 2.02, 0, 0.68, 2, stone, 0.42)
    b.cyl(0, 3, 0, 0.41, 0.53, ivory, 2.36)
    b.oval(0, 4.76, 0, 1.9, 1.9, 1.9, steel)
  })
}

function waterfront(b) {
  // Pedestrian crossings at the start, the descent to the hairpin and the pool.
  for (const [s, name, tint] of [
    [-64, 'RAINLINE', ink],
    [83, 'KESTREL', [0.03, 0.026, 0.148, 8]],
    [1127, 'MONACO', ivory],
    [2411, 'RAINLINE', slate],
    [2708, 'MONACO', ink],
  ]) {
    place(b, s, 0, () => {
      for (const side of sides) {
        b.box(6.6 * side, 2.8, 0, 0.41, 5.8, 2.9, steel)
        b.box(0, 5.98, side * 1.62, 17, 1.73, 0.14, tint)
        b.box(0, 7.82, side * 1.61, 17, 0.087, 0.11, steel)
        for (let i = -8; i <= 8; i += 2) b.box(i, 7.22, side * 1.6, 0.062, 1.21, 0.08, steel)
      }
      b.box(0, 5.33, 0, 17, 0.44, 3.23, steel)
      lettering(b, name, 0, 6.02, 1.72, 1.1, tint === ivory ? ink : ivory)
    })
  }
  // Recessed entrance behind the hotel's sea-facing portico.
  place(b, tunnel[0], 0, () => {
    b.box(-7.12, 2.78, 0, 1.81, 5.68, 1.8, stone)
    b.box(6.6, 2.78, 0, 1.26, 5.68, 1.8, stone)
    b.box(0, 8.94, -1, 22, 2.72, 3.54, stucco)
    for (let j = -5; j <= 5; j++) b.box(j * 1.83, 8.92, 0.8, 1.52, 1.87, 0.14, slate)
    for (const y of [7.6, 10.22]) b.box(0, y, 0.76, 22.72, 0.24, 1.34, ivory)
  })
  // White parapet and the paired amber light runs over the harbour gallery.
  ribbon(
    b,
    [
      [-5.58, 0.4],
      [-5.58, 1.62],
      [-7.61, 1.62],
    ],
    stone,
    ...tunnel,
  )
  ribbon(
    b,
    [
      [-6.92, 1.53],
      [-6.92, 3.17],
      [-7.5, 3.17],
    ],
    slate,
    ...tunnel,
  )
  for (const side of sides)
    for (let s = 1482; s < 1900; s += 6)
      place(b, s, side * 4.86, () => b.box(0, 5.14, 0, 0.3, 0.16, 1.15, [4.3, 1.95, 0.49, 5]))
  // Quayside rescue cranes and mooring masts break up the skyline.
  for (const [s, x, h] of [
    [267, 12, 26],
    [1351, -17, 20],
    [2038, -14, 19],
    [2296, -15, 22],
    [2460, -16, 28],
    [2669, -16, 24],
    [2818, -17, 18],
  ]) {
    const yellow = [0.97, 0.49, 0.032, 8]
    place(b, s, x, () => {
      b.box(0, 1, 0, 3.4, 2.6, 7.4, yellow)
      b.box(0, 2.9, 2, 2.51, 1.83, 2.5, slate)
      const end = [0, h, -h * 0.64]
      b.rod([0, 2, 0], end, 0.47, yellow, 0.24, 6)
      b.rod([0, 2, 3], end, 0.081, ink, 0.081, 5)
      b.rod(end, [0, h - 6, end[2]], 0.029, ink, 0.029, 5)
      b.box(0, h - 6, end[2], 0.54, 0.72, 0.48, red)
    })
  }
  // Solid quays support the recovery vehicles and the port grandstands.
  for (const [a, z] of [
    [1900, 2011],
    [2120, 2280],
    [2360, 2420],
    [2490, 2590],
    [2700, 2820],
  ])
    ribbon(
      b,
      [
        [-7, -0.14],
        [-20, -0.14],
        [-20, -6],
      ],
      stone,
      a,
      z,
      1,
    )
  for (const [a, end] of [
    [1960, 2280],
    [2330, 2450],
    [2480, 2770],
  ]) {
    for (let s = a; s < end; s += 9 + b.random() * 6) {
      const h = 11 + 20 * b.random()
      place(b, s, -24 - b.random() * 13, () => {
        b.cyl(0, h / 2, 0, 0.107, h, ivory, 0.046, null, 5)
        b.rod([0, h, 0], [0, 2, 7], 0.02, steel, 0.02, 4)
        b.box(0, h * 0.72, 0, 0.074, 0.073, 4.8, ivory)
        b.box(0, h - 1, 1.25, 0.04, 1.41, 2.5, red)
        b.box(0, h - 1.37, 1.25, 0.06, 0.71, 2.5, ivory)
      })
    }
  }
}
