import { circuit, at, point, rail, length, tunnel, shelter } from '../track.js'
import { lettering } from '../lettering.js'
import {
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
      b.box(0, 3.62, d * 0.5 + 0.56, w, 0.47, 2.71, red)
    }
  })
}
function palm(b, x, y, z, h) {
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
      const { x, y, z } = point(s, side * offset)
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
  row(175, 600, -1, 19, 7, 0, 25)
  row(363, 610, -1, 53, 12, 2, 34)
  row(862, 1055, -1, 25, 6, 1)
  row(1060, 1166, -1, 22, 10, 0)
  row(1118, 1329, 1, 22, 7, 0)
  row(1317, 1395, -1, 24, 10, 2)
  row(3025, 3380, -1, 64, 11, 0, 31)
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
const concrete = [0.57, 0.53, 0.48, 23]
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
          [1.32, 1.36, 1.43, 5],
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
        for (const row of sides) b.box(x, 5.244, row * 0.146, 2.51, 0.055, 0.195, [2.52, 2.19, 1.68, 5])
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
  const first = firstLamp + Math.ceil((s - rear - firstLamp) / bay) * bay
  for (let n = 0; n < activeBays; n++) {
    const d = first + n * bay
    const gain =
      d >= tunnel[0] && d < tunnel[1] ? Math.max(0, Math.min(1, (d - s + rear) / 6, (reach - d + s) / 12)) : 0
    for (const [j, side] of sides.entries()) {
      const i = 4 + n * 2 + j
      if (gain) lamps.value[i].copy(point(d, side * lampOffset, 5.18))
      fixtureColor.value[i].set(18 * gain, 15 * gain, 11 * gain, 0)
    }
  }
}
function yacht(b, x, z, angle, size) {
  b.group(x, -4.41, z, angle, () => {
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
    // Raised pavements and the seaward retaining wall, with a narrow section
    // where Beau Rivage and the run out of the chicane pass one another.
    for (const [start, end, width] of [
      [0, 1086, 8.15],
      [1086, 1318, 6.12],
      [1318, length, 8.15],
    ]) {
      ribbon(
        b,
        [
          [side * 4.68, -0.02],
          [side * rail, 0.005],
          [side * rail, 0.17],
          [side * width, 0.17],
          [side * width, -47],
        ],
        stone,
        start,
        end,
        1.5,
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
      place(b, s, side * (rail + 0.91), () => {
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
      [6.2, 21.8],
      [8.1, 21.8],
    ],
    stone,
    1906,
    2017,
  )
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
  for (const s of [117, 541, 858, 1027, 1355, 3033])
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
  for (const [a, z, side] of [
    [26, 99, -1],
    [165, 349, -1],
    [456, 583, -1],
    [784, 892, -1],
    [947, 1032, 1],
    [1106, 1155, -1],
    [1401, 1471, 1],
    [1904, 2010, 1],
    [2083, 2292, 1],
    [2340, 2426, 1],
    [2511, 2602, 1],
    [2690, 2760, -1],
    [3012, 3210, -1],
  ]) {
    for (let s = a; s < z - 7; s += 9) {
      if (circuit.stops.some((d) => Math.abs(s - d - 8) < 9) || Math.abs(at(s).curve) > 0.027) continue
      const roll = -side * at(s).pitch
      place(
        b,
        s,
        side * (rail + 0.12),
        () => {
          const r = Math.floor(s / 30) % 2 === 0
          b.box(0, 1.25, 0, 8.58, 1.07, 0.091, r ? red : ink, 0, [0, 0, roll])
          lettering(
            b,
            r ? 'MONACO' : 'KESTREL',
            0,
            1.24,
            0.058,
            r ? 0.82 : 0.68,
            r ? [2.52, 2.4, 2.3] : [2.26, 1.72, 0.59],
            0,
            roll,
          )
        },
        0,
        (-side * Math.PI) / 2,
      )
    }
  }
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
  stand(b, 54, 1, 5, false)
  stand(b, 227, 1, 5, false)
  stand(b, 875, -1, 4, false)
  stand(b, 2351, 1, 8, false)
  stand(b, 2518, -1, 6, false)
  stand(b, 2691, 1, 7, false)
  gantry(b, 61, 'MONACO', true)
  gantry(b, 357, 'KESTREL')
  gantry(b, 956, 'MONACO')
  gantry(b, 2160, 'KESTREL')
  gantry(b, 2560, 'RAINLINE')
  markers(b)
}
