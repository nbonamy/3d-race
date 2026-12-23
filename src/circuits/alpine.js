import { BoxGeometry, BufferGeometry, Float32BufferAttribute, PlaneGeometry } from 'three'
import { at, circuit, halfWidth, length, point, rail } from '../track.js'
import { gantry, ice, ink, ivory, place, ribbon, sides, steel, warm } from './raceway.js'

const rock = [0.78, 0.76, 0.73, 23],
  grass = [0.93, 0.88, 0.92, 22],
  amber = [1, 0.37, 0.012, 8]
const railMetal = [0.152, 0.174, 0.198, 9]
const paint = [0.8, 0.8, 0.75, 29]
const from = -48
const inside = (s, [a, b]) => s >= a && s <= b

function highway(b) {
  const end = length + 116
  for (let s = from; s < end; s += 9)
    ribbon(
      b,
      [
        [-0.072, 0.043],
        [0.072, 0.043],
      ],
      paint,
      s,
      s + 3,
      1,
    )
  for (const side of sides) {
    const strip = (pairs, mat, spacing = 2) =>
      ribbon(
        b,
        pairs.map(([x, y]) => [x * side, y]),
        mat,
        from,
        end,
        spacing,
      )
    strip(
      [
        [halfWidth - 0.25, 0.017],
        [halfWidth - 0.106, 0.017],
      ],
      paint,
      1,
    )
    strip(
      [
        [halfWidth, 0],
        [rail + 0.59, -0.014],
        [rail + 0.59, -1.62],
        [0, -1.62],
      ],
      [0.17, 0.165, 0.146, 8],
      1,
    )
    if (side > 0)
      strip(
        [
          [rail - 0.08, 0.01],
          [rail - 0.04, 0.148],
          [rail + 0.56, 0.15],
        ],
        [0.27, 0.26, 0.23, 23],
      )
    // A single beam on the exposed edge. Snow poles mark the cut side.
    const spans = side < 0 ? [[from, end]] : [circuit.bridge, circuit.tunnel, [length - 120, end]]
    for (const [a, z] of spans) {
      ribbon(
        b,
        [
          [0, 0.32],
          [-0.074, 0.39],
          [0, 0.47],
          [-0.074, 0.55],
          [0, 0.62],
          [0.11, 0.62],
        ].map(([x, y]) => [side * (rail + x), y]),
        railMetal,
        a,
        z,
        1.8,
      )
      for (let s = a; s < z; s += 4)
        place(b, s, side * rail, () => {
          b.box(0.07 * side, 0.31, 0, 0.108, 0.69, 0.095, steel)
          if ((s - a) % 12) return
          b.box(0, 0.697, 0, 0.124, 0.184, 0.094, ink)
          b.box(0, 0.71, 0.052, 0.09, 0.11, 0.02, side > 0 ? [1.32, 0.08, 0.008, 5] : ice)
        })
    }
  }
  for (let s = 18; s < length - 130; s += 32) {
    if (inside(s, circuit.bridge) || inside(s, circuit.tunnel)) continue
    place(b, s, rail + 0.19, () => {
      b.box(0, 0.64, 0, 0.135, 1.16, 0.11, ivory)
      b.box(0, 1.01, 0, 0.143, 0.29, 0.118, ink)
      b.box(0, 1.01, 0.066, 0.081, 0.155, 0.018, [1.34, 0.08, 0.012, 5])
    })
  }
  for (let s = 0; s < length; s += 14) {
    const curve = at(s).curve
    if (Math.abs(curve) < 0.012 || inside(s, circuit.tunnel)) continue
    const sign = Math.sign(curve)
    place(
      b,
      s,
      -sign * (rail + 0.57),
      () => {
        b.box(0, 0.78, 0, 0.09, 1.8, 0.09, steel)
        b.box(0, 1.89, 0, 1.04, 1.22, 0.065, ink)
        for (const j of sides)
          b.box(0, 1.89 + j * 0.235, 0.041, 0.252, 0.69, 0.036, amber, 0, [0, 0, sign * j * 0.636])
      },
      0,
      -sign * 0.29,
    )
  }
  gantry(b, length, 'RAINLINE')
  for (const s of [0, length]) {
    for (let i = 0; i < 24; i++)
      for (let j = 0; j < 2; j++) {
        const x = (i / 12 - 1) * halfWidth
        ribbon(
          b,
          [
            [x, 0.046],
            [x + halfWidth / 12, 0.046],
          ],
          (i + j) % 2 ? paint : ink,
          s + j * 0.4,
          s + (j + 1) * 0.4,
        )
      }
  }
  for (const side of sides)
    for (let s = length - 114; s <= length + 30; s += 12)
      place(b, s, side * (rail + 0.82), () => {
        b.box(0, 2.1, 0, 0.065, 4.5, 0.065, steel)
        b.box(side * 0.42, 2.91, 0, 0.83, 2.96, 0.045, ink)
        for (let i = 0; i < 3; i++)
          b.box(side * 0.42, 3.98 - i * 0.32, 0.03, 0.815, 0.228, 0.045, amber, 0, [0, 0, -side * 0.22])
        b.box(side * 0.42, 1.76, 0.03, 0.81, 0.56, 0.05, amber)
      })
}

function viaduct(b) {
  const [a, z] = circuit.bridge
  for (const s of [a + 80, z - 80]) {
    place(b, s, 0, () => {
      b.box(0, -2.8, 0, 21, 3.3, 4, ivory)
      for (const side of sides) {
        b.box(side * 6, -25, 0, 4.4, 45, 4, ivory)
        b.rod([side * 9.2, -2, 0], [side * 1, 43, 0], 1.61, ivory, 1.16, 8)
        b.rod([side * 1, 43, 0], [side * 1, 46, 0], 1.17, ink, 1.17, 8)
        b.box(side, 46.17, 0, 0.45, 0.28, 0.45, [2, 0.03, 0.008, 5])
        for (let i = 0; i < 12; i++) {
          const y = 20 + 1.89 * i
          for (const j of sides)
            b.rod(
              [side * (8.8 - y * 0.182), y, 0],
              [side * 6.7, -0.31, j * (14 + 5.68 * i)],
              0.076,
              steel,
              0.096,
              5,
            )
        }
      }
      b.box(0, 13, 0, 12, 1.44, 1.83, ivory)
    })
  }
  for (const side of sides) {
    ribbon(
      b,
      [
        [side * (rail + 0.3), -0.08],
        [side * 7.4, -0.08],
        [side * 7.4, -1.71],
        [side * 4, -3.3],
        [0, -3.3],
      ],
      steel,
      a,
      z,
    )
    ribbon(
      b,
      [
        [side * 7, 0.98],
        [side * 7, 1.09],
        [side * 7.08, 1.09],
      ],
      ivory,
      a,
      z,
    )
    for (let s = a; s <= z; s += 4)
      place(b, s, side * 7, () => {
        b.box(0, 0.48, 0, 0.085, 1.16, 0.085, steel)
        if ((s - a) % 32) return
        b.rod([0, 0, 0], [0, 7, 0], 0.112, ink, 0.07, 6)
        b.rod([0, 7, 0], [-side * 1.6, 7.44, 0], 0.075, ink)
        b.box(-side * 1.61, 7.4, 0, 0.86, 0.084, 0.25, ice)
      })
  }
}

function bore(b) {
  const [a, z] = circuit.tunnel
  b.patch(
    10,
    110,
    (u, v) =>
      point(a + v * (z - a), (u - 0.5) * 29, 14 + Math.sin(v * Math.PI) * (8 + b.random() * 3)).toArray(),
    rock,
  )
  const arch = (radius) =>
    Array.from({ length: 25 }, (_, i) => {
      const theta = (i / 24 - 0.5) * Math.PI
      return [radius * Math.sin(theta), 0.42 + radius * 0.93 * Math.cos(theta)]
    })
  ribbon(b, arch(6.46), [0.24, 0.222, 0.19, 23], a, z, 2)
  for (const side of sides) {
    ribbon(
      b,
      [
        [side * 14.5, 14],
        [side * 16.5, 5],
        [side * 18, -5],
        [side * 31, -44],
      ],
      rock,
      a,
      z,
      2,
    )
    const line = (coords, mat) =>
      ribbon(
        b,
        coords.map(([x, y]) => [x * side, y]),
        mat,
        a,
        z,
        2,
      )
    line(
      [
        [5.94, -0.4],
        [5.94, 2.52],
        [6.36, 2.53],
      ],
      ivory,
    )
    line(
      [
        [5.91, 0.89],
        [5.91, 1.37],
      ],
      amber,
    )
    line(
      [
        [1.53, 6.19],
        [1.53, 5.75],
        [1.94, 5.75],
        [1.94, 6.19],
      ],
      ink,
    )
    for (let s = a + 6; s < z; s += 12)
      place(b, s, side * 1.72, () => {
        b.box(0, 5.66, 0, 0.33, 0.18, 4.5, warm, 0, [at(s).pitch, 0, 0])
        b.box(0, 5.55, 0, 0.27, 0.065, 4.39, ice, 0, [at(s).pitch, 0, 0])
      })
  }
  for (let s = a; s <= z; s += 12) ribbon(b, arch(6.33), ink, s, s + 0.21)
  for (const s of [a, z]) {
    // Talus shoulders break up the cut around each concrete tunnel mouth.
    const dir = s === a ? -1 : 1
    for (const side of sides) {
      for (let i = 0; i < 8; i++) {
        const q = point(s + dir * (i * 2 - 4), side * (12.4 + b.random() * 3), 0)
        const h = 12 - i * 0.94 + b.random() * 3
        b.patch(
          14,
          8,
          (u, v) => {
            const r = (0.8 + b.random() * 0.4) * Math.min(1, (1 - v) * 3.1) ** 0.42
            return [
              q.x + 5 * r * Math.cos(u * 6.283),
              q.y - 3 + h * v * 1.72 - 44 * Math.max(0, 1 - 3 * v),
              q.z + 5 * r * Math.sin(u * 6.283),
            ]
          },
          rock,
        )
        woodland(b, q.x, q.y + h, q.z, 9 + b.random() * 10)
      }
    }
    for (let i = 0; i < 12; i++) {
      const p = point(s - dir * (2 + b.random() * 5), i * 2.15 - 12, 13)
      woodland(b, p.x, p.y, p.z, 6 + b.random() * 13)
    }
    // Carry the rock on either side of the arch to the lake bed.
    for (const side of sides) {
      b.patch(1, 1, (u, v) => point(s, side * (6.26 + u * 8.33), 0.42 + u * 13.58 - v * 48).toArray(), rock)
      ribbon(
        b,
        [
          [side * 6.26, -1],
          [side * 6.26, 0.42],
        ],
        ivory,
        s - 0.16,
        s + 0.16,
      )
    }
    const inner = arch(6.26)
    b.patch(
      24,
      1,
      (u, v) => {
        const [x, y] = inner[Math.round(24 * u)]
        return point(s, x * (1 + v * 1.33), v ? 14 : y).toArray()
      },
      rock,
    )
    b.patch(
      24,
      1,
      (u, v) => {
        const [x, y] = arch(6.26 + v * 0.78)[Math.round(u * 24)]
        return point(s + (s === a ? -0.12 : 0.12), x, y).toArray()
      },
      ivory,
    )
  }
}

const cols = [0, 467, 1024, 1536]
function woodland(b, x, y, z, h, near = false) {
  const rand = b.random
  const type = Math.floor(rand() * 3)
  const yaw = rand() * Math.PI
  const tint = 0.58 + rand() * 0.45
  const width = h * (0.41 + rand() * 0.17)
  for (let i = 0; i < 2; i++) {
    const g = new PlaneGeometry(width, h)
    const uv = g.attributes.uv
    const mirror = rand() < 0.5
    for (let n = 0; n < 4; n++) {
      const u = mirror ? 1 - uv.getX(n) : uv.getX(n)
      uv.setXY(
        n,
        (cols[type] + u * (cols[type + 1] - cols[type])) / 3072,
        1 - (4 + (1 - uv.getY(n)) * 760) / 1024,
      )
    }
    g.translate(0, h / 2, 0)
      .rotateY(yaw + i * 1.57)
      .translate(x, y, z)
    b.emit(g, [tint, tint, tint, 25])
  }
  if (!near) return
  b.cyl(x, y + h * 0.32, z, h * 0.014, h * 0.7, [0.068, 0.048, 0.036, 8], 0.032, null, 7)
  for (let i = 0; i < 33; i++) {
    const t = i / 33
    const reach = width * (0.32 + 0.14 * rand()) * (1 - t * 0.79)
    const g = new PlaneGeometry(reach, reach * 0.32, 2, 1)
    const { position, uv } = g.attributes
    for (let j = 0; j < position.count; j++) {
      const u = uv.getX(j)
      position.setY(j, position.getY(j) - reach * 0.31 * u * (1.45 - u * 0.6))
      uv.setXY(j, 0.51 + u * 0.46, 1 - (8 + (1 - uv.getY(j)) * 190) / 1024)
    }
    g.translate(reach / 2, 0, 0)
      .rotateY(yaw + i * 2.39)
      .translate(x, y + h * (0.25 + 0.68 * t), z)
    b.emit(g, [tint, tint, tint, 25])
  }
}

const cell = 7
// The two sides of a switchback can be tens of metres apart vertically.
// Bound the pitch of the soil between them, then round the creases.
// Cliffs and retaining walls are separate meshes.
export function valleyGrid() {
  const samples = []
  for (let s = -680; s < length + 850; s += 6) samples.push(at(s))
  const rows = []
  for (let j = 0; j <= 490; j++) {
    const z = 200 - cell * j
    const row = []
    for (let i = 0; i <= 158; i++) {
      const x = -690 + cell * i
      let nearest,
        dist2 = Infinity
      for (const p of samples) {
        const d = (p.x - x) ** 2 + (p.z - z) ** 2
        if (d < dist2) {
          nearest = p
          dist2 = d
        }
      }
      const d = Math.sqrt(dist2)
      const inland = (x - nearest.x) * Math.cos(nearest.yaw) + (z - nearest.z) * Math.sin(nearest.yaw) > 0
      const inlet = Math.max(0, 1 - Math.abs(z + 1460) / 215)
      const rise = inland ? 0.44 + 0.104 * Math.sin(z * 0.014) + 0.083 * Math.sin(x * 0.021) : -1.28
      const folds =
        6 * Math.sin(x * 0.065 + z * 0.038) +
        3 * Math.sin(z * 0.09 - x * 0.037) +
        2 * Math.cos(x * 0.167 + z * 0.061)
      // The forested ridge turns down before the panoramic mountains.
      const run = inland ? Math.min(d, 213) - Math.max(0, d - 218) * 0.73 : d
      const y =
        nearest.y -
        4 +
        Math.max(0, run - 9) * rise +
        folds * Math.min(1, Math.max(0, d - 14) / 41) -
        inlet * 104
      row.push({ x, y: Math.max(-12, y), z, d, inland })
    }
    rows.push(row)
  }
  // Forward and reverse distance sweeps only lower points, so the road
  // cut stays clear even where the upper and lower roads nearly touch.
  for (const step of [1, -1]) {
    for (let j = step > 0 ? 0 : rows.length - 1; rows[j]; j += step) {
      const row = rows[j]
      for (let i = step > 0 ? 0 : row.length - 1; row[i]; i += step) {
        const prev = Math.min(row[i - step]?.y ?? Infinity, rows[j - step]?.[i].y ?? Infinity)
        row[i].y = Math.min(row[i].y, prev + cell * 1.35)
      }
    }
  }
  for (let pass = 0; pass < 4; pass++) {
    for (const [j, row] of rows.entries()) {
      for (const [i, p] of row.entries()) {
        const sum =
          (row[i - 1] ?? p).y + (row[i + 1] ?? p).y + (rows[j - 1]?.[i] ?? p).y + (rows[j + 1]?.[i] ?? p).y
        p.next = Math.min(p.y + (p.d < 14 ? 0 : 1.6), 0.25 * p.y + 0.1875 * sum)
      }
    }
    for (const row of rows) for (const p of row) p.y = p.next
  }
  return rows
}

function valley(b) {
  const rand = b.random
  const rows = valleyGrid()
  const w = rows[0].length - 1,
    h = rows.length - 1
  b.patch(
    w,
    h,
    (u, v) => {
      const p = rows[Math.round(v * h)][Math.round(u * w)]
      return [p.x, p.y, p.z]
    },
    [0.55, 0.61, 0.8, 21],
  )
  // Sample roots on the rendered triangles. Group taller firs into stands
  // with clearings, leaving the water side open below the road.
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const p = rows[j][i]
      if (!p.inland || p.d < 22 || p.d > 320 || p.y < 3) continue
      const density =
        0.53 +
        0.32 * Math.sin(p.x * 0.081 + Math.cos(p.z * 0.07)) +
        0.25 * Math.sin(p.z * 0.049 - p.x * 0.036)
      if (rand() > density) continue
      const u = rand(),
        v = rand() * (1 - u)
      const y = p.y + (rows[j][i + 1].y - p.y) * u + (rows[j + 1][i].y - p.y) * v
      woodland(b, p.x + u * cell, y - 1.6, p.z - v * cell, 6 + rand() * 12 + 5 * density)
    }
  // Lakeshore and the lower folds of the opposite massif.
  b.patch(110, 320, (u, v) => [-2200 + 3100 * u, 0.18 * rand(), 860 - 5360 * v], [0.034, 0.34, 0.407, 31])
  for (const [x, z] of [
    [-488, -430],
    [-558, -553],
    [-437, -1510],
    [-455, -1584],
    [-548, -1940],
    [-519, -2435],
    [-563, -2840],
    [-502, -3025],
  ]) {
    b.group(x, 0.22, z, rand() * 3, () => {
      b.oval(0, 0.15, 0, 1.94, 1.48, 6.85, ivory)
      b.rod([0, 1, 0], [0, 16, 0], 0.078, steel)
      for (const side of sides)
        b.patch(
          3,
          1,
          (u, v) => [
            1.16 * Math.sin(u * 3.14) * (1 - v),
            2 + v * (side === 1 ? 14 : 11),
            side * (0.21 + u * 5 * (1 - v)),
          ],
          side === 1 ? ivory : amber,
        )
    })
  }
  return rows
}

// From the strand to two receding ridgelines. Keep the low shelf narrow,
// then open it out under the hamlets. The far flank drops back out of sight.
export function shoreProfile(z) {
  const town = Math.max(
    0,
    1 - Math.min(...[-302, -972, -1700, -2650, -3280].map((c) => Math.abs(z - c))) / 137,
  )
  const bank = -612 - 155 * fracture(z / 259) - 48 * fracture(z / 79) - 11 * fracture(z / 21)
  const row = [
    { x: bank + 6, y: -3, z },
    { x: bank, y: 1 + fracture(z / 14) * 2, z },
  ]
  for (let i = 1; i <= 53; i++) {
    const d = i * 8 + Math.max(0, i - 24) * 11
    const x = bank - d
    const spur = 84 * fracture(z / 183 + d / 385) + 32 * fracture(z / 62 + d / 220)
    const crags = 15 * fracture(z / 37 - d / 71) + 6 * fracture(z / 13 + d / 35)
    const ridge = Math.min(1, d / 181) * (54 + spur) - Math.max(0, d - 182) * 0.72
    const back =
      116 + 137 * fracture(z / 287 - d / 589) + 42 * fracture(z / 104 + d / 256) - Math.abs(d - 471) * 0.67
    const y =
      2 + (Math.max(ridge, back) + crags - 9) * Math.min(1, d / 43) * (1 - town * Math.max(0, 1 - d / 165))
    row.push({ x, y, z, town })
  }
  return row
}

function lakeside(b, nearRows) {
  const rand = b.random
  const rows = Array.from({ length: 601 }, (_, i) => shoreProfile(400 - i * 8))
  const w = rows.length - 1,
    h = rows[0].length - 1
  b.patch(
    w,
    h,
    (u, v) => {
      const { x, y, z } = rows[Math.round(w * u)][Math.round(h * v)]
      return [x, y, z]
    },
    [1, 1, 1, 20],
  )
  const forest = vegetation(b, true)
  for (let j = 0; j < w; j++) {
    const row = rows[j]
    for (let i = 2; i < h; i++) {
      const p = row[i]
      const { x, y, z, town } = p
      if (y < 3) continue
      const slope = Math.abs((row[i + 1].y - row[i - 1].y) / (row[i + 1].x - row[i - 1].x))
      if (town > 0.32 && i < 11 && slope < 0.5 && i % 3 === 0 && z % 24 === 0 && rand() < 0.75) {
        chalet(b, p)
      } else if (slope < 0.91 && rand() < forestCover(x, z) * (i < 10 ? 1 - town : 1)) {
        // Offset the trees along the mesh edges to break up rows.
        const t = rand(),
          q = rows[j + 1][i]
        const root = { x: x + t * (q.x - x), y: y + t * (q.y - y), z: z + t * (q.z - z) }
        const height = 10 + rand() * 15
        forest.plant(root, Math.floor(rand() * 3), height * (0.44 + rand() * 0.21), height)
      }
    }
  }
  // Keep the near bank below the sightline from the guardrail.
  for (const row of nearRows) {
    for (const p of row) {
      if (p.inland || p.d < 19 || p.y < 3 || rand() > forestCover(p.x, p.z)) continue
      const height = 6 + rand() * 9
      forest.plant(p, Math.floor(rand() * 3), height * 0.53, height)
    }
  }
  forest.finish()
}

function forestCover(x, z) {
  return Math.max(
    0,
    Math.min(
      1,
      1.52 * fracture(x * 0.014 + z * 0.019 + fracture(z * 0.01)) +
        0.92 * fracture(z * 0.023 - x * 0.017) -
        0.62,
    ),
  )
}

function chalet(b, { x, y, z }) {
  const rand = b.random
  const w = 4 + rand() * 1.7,
    d = 4 + rand() * 3,
    h = 4.8 + rand() * 4
  const roof = rand() < 0.52 ? [0.23, 0.065, 0.028, 8] : [0.052, 0.049, 0.043, 8]
  const wood = [0.12, 0.05, 0.024, 8]
  const wall = rand() < 0.17 ? [0.32, 0.18, 0.1, 8] : [0.61 + rand() * 0.35, 0.53 + rand() * 0.23, 0.42, 8]
  b.group(x, y, z, rand() * 0.65 - 0.32 + (rand() < 0.35 ? Math.PI / 2 : 0), () => {
    b.box(0, h / 2 - 3, 0, 2 * w, h + 6, 2 * d, wall)
    b.box(0, h, 0, w * 1.35, 1.8, 2 * d, wood)
    for (const side of sides) {
      const reach = w + 1
      b.box((side * reach) / 2, h + reach * 0.22, 0, reach * 1.12, 0.53, 2 * d + 2, roof, 0, [
        0,
        0,
        -side * 0.42,
      ])
      for (const pos of [-0.56, 0, 0.56]) {
        b.box(side * w, h - 1.6, pos * d, 0.26, 1.85, 1.56, ink)
        b.box(pos * w, h - 1.6, side * d, 1.54, 1.85, 0.26, ink)
      }
      b.box(side * (w + 0.46), h - 3, 0, 1.22, 0.84, 2 * d, wood)
    }
    b.box(-w * 0.54, h + 1.5, d * 0.48, 1, 3.8, 1, wood)
  })
}

// Split blocks with chipped corners, tilted caps and bedding that follows
// the road cut. Keep the wide faces of fallen slabs parallel to the verge.
function slab(b, s, x, width, depth, height, y = 0) {
  const rand = b.random
  const p = point(s, x, y)
  const yaw = at(s).yaw + (rand() - 0.5) * 0.8
  const cos = Math.cos(yaw),
    sin = Math.sin(yaw)
  const tilt = (rand() - 0.5) * 0.99
  const lean = (rand() - 0.38) * 0.56
  const shear = (rand() - 0.5) * 0.82
  const shade = 0.35 + rand() * 0.54
  const g = width > 0.38 ? new BoxGeometry(2, 2, 2, 2, 2, 2) : new BoxGeometry(2, 2, 2)
  const pos = g.attributes.position
  // Shared corners get the same displacement on all three faces.
  const cuts = Array.from({ length: 27 }, () => rand())
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i),
      v = pos.getY(i),
      w = pos.getZ(i)
    const cut = cuts[13 + u + 3 * v + 9 * w]
    const edge = Math.abs(u) + Math.abs(v) + Math.abs(w)
    const scale = (0.86 + cut * 0.23) / edge ** 0.39
    const dx = width * (u * scale + lean * v * 0.55)
    const dz = depth * (w * scale + shear * v * 0.48)
    const dy = height * (0.19 + v * scale * 0.71 + w * tilt * 0.34 + u * 0.12 + cut * 0.092)
    pos.setXYZ(i, p.x + dx * cos - dz * sin, p.y + dy, p.z + dx * sin + dz * cos)
  }
  g.computeVertexNormals()
  b.emit(g, [shade, shade * 0.97, shade * 0.87, 23])
}

// Batch the verge as crossed cutouts from the lower right of the alpine atlas.
export function vegetation(b, fir = false, tint = [0.64, 0.8, 0.82], broadleaf = false) {
  let shrubs = 0
  const positions = [],
    indices = [],
    uv = []
  function plant(p, id, w, h) {
    const angle = b.random() * Math.PI
    // Thin the undergrowth on Low. Consume the same random sample so all
    // trees, rocks and subsequent scenery keep their original positions.
    if (b.reduced && !fir && h < 1.6 && ++shrubs % 3 === 0) return
    const left = broadleaf ? 3 + (id % 8) * 384 : fir ? cols[id] : 1544 + (id % 3) * 512
    const top = broadleaf ? 3 + Math.floor(id / 8) * 384 : fir ? 4 : id < 3 ? 216 : 500
    const width = broadleaf ? 378 : fir ? cols[id + 1] - left : 496
    const height = broadleaf ? 378 : fir ? 760 : 260
    for (const a of [angle, angle + 1.57]) {
      const dx = Math.cos(a) * w * 0.5,
        dz = Math.sin(a) * w * 0.5
      const n = positions.length / 3
      for (const side of sides) {
        for (const y of [0, 1]) {
          positions.push(p.x + side * dx, p.y + h * (y - 0.13), p.z + side * dz)
          uv.push((left + ((side + 1) * width) / 2) / 3072, 1 - (top + height * (1 - y)) / 1024)
        }
      }
      indices.push(n, n + 2, n + 1, n + 1, n + 2, n + 3)
    }
  }
  function finish() {
    const mesh = new BufferGeometry()
    mesh.setAttribute('position', new Float32BufferAttribute(positions, 3))
    mesh.setAttribute('uv', new Float32BufferAttribute(uv, 2))
    mesh.setIndex(indices)
    b.emit(mesh, [...tint, 25])
  }
  return { plant, finish }
}

// Interpolate irregular faults instead of repeating a wave along the face.
function fracture(x) {
  const n = Math.floor(x)
  const value = (k) => {
    const f = Math.sin(30.63 * k + 18.19) * 4351.49
    return f - Math.floor(f)
  }
  return value(n) * (n + 1 - x) + value(n + 1) * (x - n)
}

function cut(b, start, end, high, foliage) {
  const rand = b.random
  const segments = Math.ceil((end - start) / 1.22)
  const section = (s, u) => {
    const h = Math.max(0, high(s))
    const y = u * (2 + h * (17 + 7 * fracture(s * 0.082) + 2 * fracture(s * 0.51))) - 1.9
    // Offset the vertical joints through each inclined rock layer.
    const fault = s + (0.64 - 1.11 * fracture(s * 0.026)) * y + 1.9 * fracture(s * 0.082)
    const bed = y + 0.19 * s + 1.7 * fracture(fault * 0.088)
    const joint = fracture(fault * 0.23)
    const face =
      3.5 * fracture(fault * 0.135) +
      1.23 * fracture(0.57 * fault) +
      0.66 * fracture(bed * 0.69) +
      2.21 * joint ** 3
    // Round the joint across neighbouring rows. A hard step stretches
    // the rock projection where the strata narrow at the end of a cut.
    const layer = bed * 0.24 + 0.18 * fracture(s * 0.47)
    const t = Math.max(0, (layer - Math.floor(layer) - 0.68) / 0.32)
    const ledge = 1.84 * (Math.floor(layer) + t * t * (3 - 2 * t) - bed * 0.24)
    const base = 1.56 + 2.9 * fracture(0.033 * s) + 2.4 * fracture(0.074 * s)
    const x = rail + Math.max(1.74, base + face + ledge - 2.25) + u * (3.4 + 3.1 * fracture(s * 0.04))
    return [x, y]
  }
  const ridge = (s, u) => {
    const [x, y] = section(s, 1)
    return point(
      s,
      x + 7 * u,
      y - 0.08 + u * (1.9 * fracture(s * 0.12) - 1.2) - u ** 3 * (Math.max(1, y) + 4),
    )
  }
  b.patch(
    18,
    segments,
    (u, v) => {
      const s = start + (end - start) * v
      const [x, y] = section(s, u)
      return point(s, x, y).toArray()
    },
    [0.59, 0.61, 0.62, 23],
  )
  b.patch(
    5,
    segments,
    (u, v) => {
      const s = start + (end - start) * v
      return ridge(s, u).toArray()
    },
    [0.67, 0.73, 0.68, 22],
  )
  for (let i = 0; i < segments; i++) {
    const s = start + ((end - start) * i) / segments
    if (inside(s, circuit.tunnel) || high(s) < 0.16) continue
    const [x, y] = section(s, 1)
    // Let soil and windblown foliage spill over the lip.
    if (rand() < 0.74) {
      const p = point(s, x - 0.07, y - 0.19)
      foliage.plant(p, rand() < 0.66 ? 3 : 4, 1.3 + rand() * 2, 0.74 + rand() * 0.84)
    }
    if (rand() < 0.18 + 0.36 * fracture(s * 0.05)) {
      const p = ridge(s, 0.2)
      woodland(b, p.x, p.y - 0.9, p.z, 3.8 + rand() * 9.7)
    }
    if (rand() < 0.13) {
      const size = 0.48 + rand() * 0.91
      slab(b, s, x + 0.28 * size, size, size * 1.78, size * 0.74, y - 0.52 * size)
    }
    if (rand() < 0.54) {
      const u = (3 + Math.floor(rand() * 10)) / 18
      const [d, rise] = section(s, u)
      if (rise < 1.6) continue
      // Only plant upward-facing breaks in the rock, on the face itself.
      if (section(s, u + 1 / 18)[0] - d > 0.46) {
        const scale = 0.54 + rand()
        foliage.plant(point(s, d, rise - 0.15), rand() < 0.73 ? 3 : 4, 2.4 * scale, scale)
      }
    }
  }
}

function verge(b) {
  const foliage = vegetation(b)
  const rand = b.random
  const [a, z] = circuit.bridge
  for (const [start, end] of [
    [from, a],
    [z, length + 116],
  ]) {
    const high = (s) =>
      Math.min(1, Math.max(0, Math.min((s - start) / 64, (end - s) / 85))) *
      (0.19 +
        0.56 * fracture(s * 0.024) +
        0.34 * Math.cos(0.019 * s) +
        0.29 * Math.sin(0.046 * s) -
        0.12 * fracture(s * 0.068))
    // The retaining face drops straight away on the lake side.
    ribbon(
      b,
      [
        [-rail - 0.28, -0.04],
        [-rail - 0.38, -2],
        [-rail - 3, -14],
        [-rail - 14, -32],
      ],
      rock,
      start,
      end,
      1.5,
    )
    ribbon(
      b,
      [
        [rail + 0.24, 0.058],
        [rail + 1.85, 0.29],
        [rail + 5, 1.4],
        [rail + 15, 2],
        [rail + 21, -2],
      ],
      grass,
      start,
      end,
      1.5,
    )
    cut(b, start, end, high, foliage)
    for (let s = start; s < end; s += 2 + rand() * 5.4) {
      if (inside(s, circuit.tunnel)) continue
      const h = Math.max(0, high(s))
      if (rand() < 0.24 + h * 0.58) {
        const r = 0.68 + rand() * 1.97
        const rise = r * (0.42 + rand() * 0.49 + h * 0.8)
        slab(b, s, rail + 1.13 + r, r, r * (0.82 + rand() * 0.7), rise)
        for (let i = 0, count = 2 + Math.floor(rand() * 4); i < count; i++) {
          const size = r * (0.085 + rand() * 0.36)
          slab(
            b,
            s + (rand() - 0.5) * r * 3,
            rail + 0.66 + size + rand() * 0.48,
            size,
            size * (0.85 + rand()),
            size * (0.35 + rand() * 0.59),
            0.13,
          )
        }
      }
      if (rand() < (h < 0.37 ? 0.85 : 0.19)) {
        const p = point(s, rail + 4.4 + rand() * 3, 0.45)
        woodland(b, p.x, p.y, p.z, 6 + rand() * 8, true)
        for (let i = 0; i < 8; i++) {
          const d = 2 + rand() * 3.6
          const root = point(s + rand() * 6 - 3, rail + d, 0.14 + (d - 1.85) * 0.35)
          const r = 0.42 + rand() * 0.7
          foliage.plant(root, rand() < 0.48 ? 3 : 4, 2.1 * r, r)
        }
      }
    }
    for (let s = start; s < end; s += 0.26 + rand() * 0.69) {
      if (inside(s, circuit.tunnel)) continue
      const out = 0.55 + rand() ** 2 * 2.7
      const tall = 0.46 + 0.29 * Math.sin(s * 0.38) + 0.21 * Math.sin(s * 1.1)
      if (rand() < 0.32) {
        const r = 0.065 + rand() * 0.24
        slab(b, s, rail + out, r, r * (0.82 + rand()), r * 0.79, 0.09 + 0.13 * out)
      }
      for (let i = 0, count = 1 + Math.floor(rand() * 4); i < count; i++) {
        const d = out + rand() * 0.62
        const p = point(s + rand() * 0.9, rail + d, 0.01 + 0.13 * d + Math.max(0, d - 1.85) * 0.21)
        const id = rand() < 0.65 ? Math.floor(rand() * 3) : 3 + Math.floor(rand() * 3)
        const height = (0.27 + rand() * 0.46) * (0.57 + tall) * (id === 3 ? 1.57 : 1)
        foliage.plant(p, id, Math.min(1.7 * d, height * (1.17 + rand() * 0.76)), height)
      }
    }
  }
  foliage.finish()
}

// Bake patches of moss, run-off stains and soil variation into the mesh
// colours. World coordinates keep adjoining patches continuous.
export function weatherBanks({ attributes: { pigment, position, normal } }) {
  for (let i = 0; i < position.count; i++) {
    const id = pigment.getW(i)
    if (id !== 20 && id !== 21 && id !== 22 && id !== 23) continue
    const x = position.getX(i),
      z = position.getZ(i),
      y = position.getY(i)
    const exposure = fracture(x * 0.041 + z * 0.053 + fracture(z * 0.12))
    const wash = fracture(z * 0.18 + x * 0.123 + 0.24 * fracture(y * 0.26))
    const grit = fracture(x * 0.81 + y * 0.71 - z * 0.57)
    const slope = Math.max(0, normal.getY(i))
    if (id === 20) {
      const rock = y < 3 ? 1.4 : Math.max(0, Math.min(1, (0.75 - slope) * 5 + grit * 0.45))
      const grass = Math.max(0, 1 - rock) * (1 - 0.91 * forestCover(x, z))
      const tone = 0.45 + 0.62 * exposure + 0.56 * grit
      pigment.setXYZ(
        i,
        tone * (0.072 + 0.88 * grass + 1.1 * rock),
        tone * (0.158 + 1.15 * grass + 1 * rock),
        tone * (0.083 + 0.32 * grass + 0.86 * rock),
      )
    } else if (id === 23) {
      const stain = 0.35 + 0.44 * wash + 0.32 * grit + 0.18 * exposure
      const moss = Math.min(0.75, Math.max(0, 1.8 * exposure + 0.57 * wash + 0.85 * slope - 1.72))
      pigment.setXYZ(
        i,
        pigment.getX(i) * stain * (1 - 0.59 * moss),
        pigment.getY(i) * stain * (1 - 0.16 * moss),
        pigment.getZ(i) * stain * (1 - 0.8 * moss),
      )
    } else {
      const tone = 0.37 + 0.71 * exposure + 0.31 * grit
      pigment.setXYZ(
        i,
        pigment.getX(i) * tone * (0.78 + 0.38 * wash),
        pigment.getY(i) * tone,
        pigment.getZ(i) * tone,
      )
    }
  }
}

export function alpine(b) {
  highway(b)
  viaduct(b)
  bore(b)
  const rows = valley(b)
  verge(b)
  lakeside(b, rows)
}
