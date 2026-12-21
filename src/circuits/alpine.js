import { PlaneGeometry } from 'three'
import { at, circuit, halfWidth, length, point, rail } from '../track.js'
import { fan } from '../grove.js'
import { gantry, ice, ink, ivory, place, ribbon, sides, steel, warm } from './raceway.js'

const rock = [0.78, 0.76, 0.73, 23],
  grass = [0.097, 0.117, 0.059, 0],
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
            const r = (0.8 + b.random() * 0.4) * Math.sin(Math.PI * v) ** 0.43
            return [
              q.x + 5 * r * Math.cos(u * 6.283),
              q.y - 3 + h * v * 1.72,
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

function woodland(b, x, y, z, h, near = false) {
  const rand = b.random
  const type = Math.floor(rand() * 3)
  const yaw = rand() * Math.PI
  const tint = 0.58 + rand() * 0.45
  const width = h * (0.41 + rand() * 0.17)
  const cols = [0, 467, 1024, 1536]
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
    const g = new PlaneGeometry(reach, reach * 0.32, 3, 1)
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

// Sample the nearest part of the survey in each valley row. The rock
// slopes carry on under the deck to leave a separate inlet on its east.
function valley(b) {
  const rand = b.random
  const [a, z] = circuit.bridge
  const samples = []
  for (let s = from - 60; s < length + 240; s += 5) if (s < a || s > z) samples.push({ ...at(s), s })
  const rows = []
  for (let j = 0; j <= 490; j++) {
    const depth = 200 - 7 * j
    const row = samples.filter((p) => Math.abs(p.z - depth) < 210)
    const heights = []
    for (let i = 0; i <= 158; i++) {
      const x = -690 + i * 7
      let r = Infinity,
        near
      for (const p of row) {
        const d = (p.x - x) ** 2 + (p.z - depth) ** 2
        if (d < r) {
          r = d
          near = p
        }
      }
      const d = Math.sqrt(r)
      const side = (x - near.x) * Math.cos(near.yaw) + (depth - near.z) * Math.sin(near.yaw)
      const cove = Math.max(0, 1 - Math.abs(depth + 1460) / 197)
      const slope = side > 0 ? 0.58 : -2.35
      const noise =
        rand() * 5 + 5 * Math.sin(0.033 * depth + 0.062 * x) + 4 * Math.cos(x * 0.17 - depth * 0.041)
      const h =
        near.y -
        4 +
        Math.max(0, d - 10) * (slope + 0.16 * Math.sin(depth * 0.014)) +
        noise * Math.min(1, Math.max(0, d - 12) / 17) -
        cove * 157
      heights.push([x, h, depth])
      if (
        h > 3 &&
        side > 0 &&
        d > 30 &&
        d < 265 &&
        rand() < 0.31 + 0.27 * Math.sin(x * 0.085 + Math.cos(depth * 0.06))
      )
        woodland(b, x, h - 5, depth, 7 + rand() * 14)
    }
    rows.push(heights)
  }
  b.patch(158, 490, (u, v) => rows[Math.round(v * 490)][Math.round(u * 158)], grass)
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
  for (let i = 0; i < 2; i++)
    b.patch(
      22,
      710,
      (u, v) => {
        const x = -682 - i * 207 - 370 * u + 98 * Math.sin(29 * v + 3 * i) + 57 * Math.cos(v * 68)
        return [
          x,
          -18 +
            u *
              (81 +
                34 * i +
                25 * Math.sin(v * 41 + i) +
                11 * Math.cos(115 * v) +
                7 * rand() +
                8 * Math.sin(210 * v + u * 3) +
                4 * Math.sin(v * 512 + u * 2)),
          370 - 4760 * v,
        ]
      },
      [0.023, 0.073, 0.078, 8],
    )
}

// Each fault follows the same tilted bedding planes up the rock cut.
// The longitudinal samples overlap the smaller blocks at its foot.
function crag(b, s, x, h, r, y = 0) {
  const rand = b.random
  const p = point(s, x, y)
  const n = h > 4 ? 12 : 7
  const ribs = Array.from({ length: n }, () => 0.73 + 0.27 * rand())
  const colour = 0.63 + rand() * 0.45
  const angle = rand() * 6.28
  const count = h > 4 ? 7 : 4
  b.patch(
    n,
    count,
    (u, v) => {
      const a = angle + u * Math.PI * 2
      const radius = r * ribs[Math.round(u * n) % n] * (v === 1 ? 0 : 1 - 0.31 * v + 0.083 * Math.sin(v * 18))
      return [
        p.x + radius * Math.cos(a) + r * 0.22 * v,
        p.y + h * (v * 1.35 - 0.32 + (1 - v) * (0.22 * Math.cos(a) + rand() * 0.1)),
        p.z + radius * Math.sin(a),
      ]
    },
    [0.84 * colour, 0.822 * colour, 0.8 * colour, 23],
  )
}

function verge(b) {
  const rand = b.random
  const [a, z] = circuit.bridge
  for (const [start, end] of [
    [from, a],
    [z, length + 116],
  ]) {
    const high = (s) =>
      Math.min(1, Math.max(0, Math.min((s - start) / 64, (end - s) / 85))) *
      (0.51 + 0.36 * Math.cos(0.019 * s) + 0.23 * Math.sin(0.046 * s) + 0.085 * Math.sin(0.088 * s))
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
    b.patch(
      22,
      Math.ceil((end - start) / 1.44),
      (u, v) => {
        const s = start + (end - start) * v
        const height = Math.max(0, high(s)) * (26 + 3 * Math.sin(s * 0.37) + rand() * 3)
        const fault =
          s + u * (4 + 4 * Math.sin(s * 0.069)) + 2.7 * Math.sin(s * 0.153) + 1.4 * Math.cos(s * 0.46)
        const face =
          0.51 * Math.sin(0.63 * fault) +
          0.57 * Math.cos(fault * 1.53) +
          rand() * 0.76 +
          1.24 * Math.sin(s * 0.167)
        const shelf = 0.53 * Math.sin(52 * u + Math.sin(s * 0.24))
        return point(s, rail + 2.7 + u * 6.6 + Math.max(-2, face + shelf), -2 + u * (height + 3)).toArray()
      },
      rock,
    )
    for (let s = start; s < end; s += 1.3 + rand() * 2.2) {
      if (inside(s, circuit.tunnel)) continue
      const h = Math.max(0, high(s))
      if (rand() < 0.23 + h * 0.33) {
        const r = 0.62 + rand() * 2.6
        crag(b, s, rail + 0.66 + r, r * (0.5 + rand() * 1.14 + h), r)
      }
      if (rand() < 0.74)
        crag(b, s, rail + 1 + rand() * 0.64, 0.22 + rand() * 0.68, 0.33 + rand() * 0.56, 0.03)
      if (rand() < 0.52) {
        const p = point(s, rail + 0.91 + rand() * 0.7, 0.05)
        fan(
          b,
          12 + Math.floor(rand() * 4),
          p.x,
          p.y,
          p.z,
          1.1 + rand(),
          0.47 + rand() * 0.89,
          rand() * 3,
          0,
          0.78,
        )
      }
      if (h < 0.31 && rand() < 0.54) {
        const p = point(s, rail + 4.4 + rand() * 3, 0.45)
        woodland(b, p.x, p.y, p.z, 6 + rand() * 8, true)
      }
    }
  }
}

export function alpine(b) {
  highway(b)
  viaduct(b)
  bore(b)
  valley(b)
  verge(b)
}
