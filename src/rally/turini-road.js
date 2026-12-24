import { BufferGeometry, DodecahedronGeometry, Float32BufferAttribute } from 'three'
import { at, barrier, circuit, halfWidthAt, length, point } from '../track.js'
import { sides } from '../circuits/raceway.js'
import { vegetation } from '../circuits/alpine.js'
import { roadHeight } from '../pavement.js'
import { bankPoint } from './turini-land.js'
import { noise, mix } from './ground.js'
import { smooth } from './gravel.js'

const stone = [0.87, 0.86, 0.83, 31]
const bedrock = [0.97, 0.94, 0.85, 23]
const ivory = [0.68, 0.69, 0.65, 29]
const zinc = [0.245, 0.272, 0.285, 9]
const rails = [
  // Open stretches above the Vésubie, then the upper forest road.
  [1, 142, 522],
  [-1, 804, 962],
  [1, 1432, 1788],
  [1, 2048, 2264],
  [1, 2970, 3142],
  [1, 5576, 5808],
  [-1, 7422, 7522],
  [1, 8468, 8692],
  [1, 9756, 10164],
  [-1, 10628, 10748],
  [1, 11076, 11552],
  [1, 12486, 12986],
  [1, 13386, 13704],
  [1, 14186, 14484],
]

// Rows of road furniture with UVs measured in metres, including the
// uphill return face of each parapet. Separate strips give the caps a
// hard edge and the toe of the wall a continuous band of contact shade.
function strip(b, rows, columns, mat, sample) {
  const pos = [],
    uv = [],
    indices = [],
    tones = []
  for (let j = 0; j < rows.length; j++) {
    for (let k = 0; k < columns; k++) {
      const [p, u, v, tone = 1] = sample(rows[j], k)
      pos.push(p.x, p.y, p.z)
      uv.push(u / 4.6, v / 4.6)
      tones.push(tone)
      const n = j * columns + k
      if (j && k) indices.push(n - columns - 1, n - columns, n - 1, n - 1, n - columns, n)
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  b.emit(g, mat)
  const { pigment } = g.attributes
  for (let i = 0; i < tones.length; i++) {
    const t = tones[i]
    pigment.setXYZ(i, t * mat[0], t * mat[1], t * mat[2])
  }
}

export function edge(map, s, side) {
  const rim = bankPoint(map, s, side)
  const h = rim.y - at(s).y
  const x = side * (barrier(s, side) - 0.22)
  const tone = 0.77 + 0.19 * noise(s * 0.46, side * 13) + 0.13 * noise(s * 2.7, h)
  const [a, end] = circuit.tunnels[0]
  const tunnel = smooth(Math.min(s - a + 7, end - s + 7) / 7)
  const bridge = circuit.bridges.find(([lo, hi]) => s >= lo && s <= hi)
  const parapet = 0.57 + 0.14 * smooth((-h - 2) / 4)
  // Low stone kerb at the foot of a natural cut. Where the slope is
  // terraced, the same masonry continues up to the bank.
  const ledge = 0.37 + 2.4 * smooth(0.48 + noise(0.057 * s, 31 * side))
  const wall = mix(parapet, Math.max(0.32, Math.min(h + 0.08, ledge)), smooth(h / 1.1))
  const rail = rails.some(([dir, a, b]) => side === dir && s >= a && s <= b)
  const gate = smooth((Math.min(s, length - s) - 42) / 12)
  const top = mix(0.51, mix(rail ? 0.16 : bridge ? 0.76 : wall, 2.4, tunnel), gate)
  return { s, x, h, top, tone, rim, bridge, side }
}

function roadside(b, map, side, brush, grass) {
  const rows = []
  for (let s = -48; s <= length + 116; s++) rows.push(edge(map, s, side))
  if (side < 0) rows.reverse()
  strip(b, rows, 3, [0.215, 0.194, 0.162, 29], ({ s, x, tone }, k) => {
    const w = mix(halfWidthAt(s) * side, x, k === 1 ? 0.63 : k / 2)
    return [point(s, w, k === 1 ? -0.027 : 0), s, w, tone * [0.88, 1, 0.32][k]]
  })
  const wall = rows.filter((r) => !(r.s % 2))
  strip(b, wall, 3, stone, ({ s, x, top, tone }, k) => {
    const rise = k === 0 ? -0.07 : k === 1 ? 0.14 : top
    return [point(s, x, rise), s, rise + side * 0.56, tone * [0.26, 0.79, 0.91][k]]
  })
  strip(b, wall, 3, stone, ({ s, x, top, tone }, k) => [
    point(s, x + side * [0, -0.024, 0.36][k], top + [-0.004, 0.076, 0.076][k]),
    s,
    0.61 + [0, 0.076, 0.46][k],
    tone * [0.46, 1.03, 1.19][k],
  ])
  const spans = []
  let current
  for (const r of wall) {
    const { s, h, top, rim, x, bridge } = r
    const cut = h > top + 0.26
    if (!current || current.cut !== cut) {
      const last = current?.rows.at(-1)
      current = { cut, rows: last ? [last] : [] }
      spans.push(current)
    }
    current.rows.push(r)
    if (bridge || Math.abs(h) > 5 || s < 45 || s > length - 100) continue
    const clump = noise(0.19 * s, side * 22)
    if ((cut && clump > -0.15) || (h < 0 && h > -1.6 && clump > 0.19)) {
      const p = point(s, x + side * 0.37, top + 0.04).lerp(rim, 0.79)
      const size = 0.34 + b.random() * 0.48
      brush.plant(p, 3 + Math.floor(b.random() * 3), size * 1.87, size)
    }
    if (clump > 0.14 && h > -0.1 && h < top + 1.6) {
      const p = point(s, x + side * 0.36, top + 0.076).lerp(rim, 0.32)
      grass.plant(p, 7, 0.6 + 0.5 * b.random(), 0.27 + 0.3 * b.random())
    }
  }
  for (const { cut, rows } of spans) {
    if (rows.length === 1) continue
    const n = cut ? Math.min(18, Math.max(4, Math.ceil(Math.max(...rows.map((r) => r.h - r.top)) / 1.7))) : 2
    strip(b, rows, n + 1, cut ? bedrock : stone, ({ s, x, top, h, tone, rim, bridge }, k) => {
      const t = k / n
      const foot = point(s, x + side * 0.36, top + 0.076)
      const p = foot.lerp(rim, t)
      // The seam shared with an uncut two-segment bank must stay straight.
      if (cut && k && k < n && s !== rows[0].s && s !== rows.at(-1).s) {
        const rough = noise(0.97 * s, k * 22)
        const weight = smooth((h - top - 0.28) / 1.17)
        const seam = noise(s * 0.42, k * 1.41)
        const projection = 0.56 + 0.59 * rough + Math.min(0.83, (h - top) * 0.09) * seam
        p.lerp(point(s, x + side * Math.max(0.1, projection), top + (h - top) * t), 0.8 * weight)
        p.y += 0.28 * rough * weight
      }
      // The biggest viaduct has an open span above the gorge.
      if (s >= 1945 && s <= 1988 && bridge) {
        const arch = Math.sqrt(Math.max(0, 1 - ((s - 1966) / 19) ** 2))
        if (arch) p.y = at(s).y + mix(top + 0.076, -1.1 - 14 * (1 - arch), t)
      }
      const shade = cut
        ? 0.93 + 0.27 * noise(0.51 * s, p.y * 0.98) + 0.19 * noise(s * 0.133, p.y * 0.36)
        : 0.86
      return [p, s, p.y - at(s).y, tone * shade]
    })
  }
}

// Corrugated safety rail on galvanised uprights. Keep the two ridges at
// the same offset as the stonework so contact always matches the verge.
function guardrails(b) {
  const fold = [
    [0.115, 0.42],
    [0, 0.49],
    [0.054, 0.592],
    [0, 0.69],
    [0.105, 0.77],
  ]
  for (const [side, a, end] of rails) {
    const rows = []
    for (let s = a; s <= end; s += 2) {
      rows.push(s)
      if ((s - a) % 4) continue
      const p = point(s, side * (barrier(s, side) - 0.11), 0.433)
      const rot = [0, -at(s).yaw, 0]
      b.box(p.x, p.y, p.z, 0.115, 0.625, 0.135, zinc, 0, rot)
      if ((s - a) % 24 === 0) {
        b.box(p.x, p.y + 0.372, p.z, 0.107, 0.166, 0.064, [0.11, 0.12, 0.12, 8], 0, rot)
        b.box(p.x, p.y + 0.386, p.z, 0.085, 0.081, 0.069, [0.98, 0.97, 0.85, 5], 0, rot)
      }
    }
    if (side < 0) rows.reverse()
    strip(b, rows, fold.length, zinc, (s, k) => {
      const [x, y] = fold[k]
      return [point(s, side * (barrier(s, side) - 0.22 + x), y), s, y, [0.38, 0.88, 0.55, 0.93, 1.08][k]]
    })
  }
}

function snowPosts(b, map) {
  for (let s = 11460; s < 14670; s += 39)
    for (const side of sides) {
      const { x, top } = edge(map, s, side)
      if (top > 1.15) continue
      const p = point(s, x + 0.196 * side, top + 1.04)
      const red = [0.72, 0.061, 0.018, 8]
      b.cyl(p.x, p.y, p.z, 0.027, 2.1, red, 0.024, null, 5)
      b.cyl(p.x, p.y + 0.51, p.z, 0.031, 0.45, [0.92, 0.86, 0.67, 8], 0.029, null, 5)
    }
}

// Broken shelves break up the transitions between the vertical road
// cutting, the rock above the portal and the sloped height field.
function rocks(b, map) {
  const limestone = (s, x, y, rx, ry, rz) => {
    const stone = new DodecahedronGeometry(1)
    stone.rotateY(b.random() * 3.14).scale(rx, ry, rz)
    stone.rotateZ((b.random() - 0.5) * 0.24)
    stone.rotateX(-0.29 + b.random() * 0.21)
    stone.rotateY(-at(s).yaw)
    const t = 0.69 + 0.38 * b.random()
    b.emit(stone.translate(...point(s, x, y).toArray()), [t, t * 0.94, t * 0.8, 23])
  }
  for (const [i, s] of circuit.tunnels[0].entries()) {
    const out = i ? 1 : -1
    for (let n = 0; n < 42; n++) {
      const x = (2 * b.random() - 1) * (map.rimWidth + 1.3)
      const y = 6.8 + (n % 6) * 1.76
      if (y > Math.max(7, edge(map, s, Math.sign(x)).h)) continue
      limestone(
        s + out * 0.4,
        x,
        y,
        1.35 + 2.6 * b.random(),
        0.47 + 0.73 * b.random(),
        0.85 + 1.38 * b.random(),
      )
    }
    for (const side of sides) {
      for (let k = 0; k < 8; k++) {
        const x = side * (map.rimWidth + 0.3 + 0.34 * b.random())
        limestone(s, x, 1.69 + k * 1.18, 1.21, 0.91, 1.33 + b.random() * 0.86)
      }
    }
    // Buttresses fan out into the gorge. Spread their seams across the
    // junction between the stone arch and the natural face of the ridge.
    for (let k = 0; k < 17; k++) {
      for (let j = 0; j < 4; j++) {
        const x = map.rimWidth + 1.3 + j * 2.35
        const y = k * 2.12 - 3.1
        const depth = 1.65 + j * 0.36 + noise(x, y) * 1.5
        limestone(s - out * (k * 0.33 + j * 0.77), x, y, 1.96 + b.random(), 1.42 + b.random(), depth)
      }
    }
  }
  for (const [a, end] of [
    [4200, 4690],
    [4800, 4915],
    [4980, 5060],
    [10700, 11450],
  ]) {
    for (let s = a; s < end; s += 2.6 + 4 * b.random()) {
      const { top, h, x } = edge(map, s, -1)
      if (h < top + 1.7) continue
      for (let y = top + 1.32; y < h; y += 1.3 + 2 * b.random())
        limestone(
          s,
          x - 2.12 - 0.13 * b.random(),
          y,
          1.38 + b.random() * 0.34,
          1.23 + b.random(),
          1.53 + 1.4 * b.random(),
        )
    }
  }
}

// The exposed dolomite over the bore is continuous with the ridge.
// Recess the vaulted lining behind a pale cut-stone portal at each end.
function tunnel(b, map) {
  const [a, z] = circuit.tunnels[0]
  const span = edge(map, a, 1).x
  // The vault widens with the road. Keep its crown below the lintel.
  const band = (s, u, r = span) =>
    point(s, -r * Math.cos(Math.PI * u), 2.4 + (2.8 + (r - span) * 0.82) * Math.sin(Math.PI * u))
  b.patch(18, z - a, (u, v) => band(a + (z - a) * v, u).toArray(), [0.24, 0.23, 0.22, 23])
  b.patch(
    5,
    28,
    (u, v) => {
      const s = a + (z - a) * v
      const p = bankPoint(map, s, -1).lerp(bankPoint(map, s, 1), u)
      p.y = Math.max(at(s).y + 6.65, p.y)
      return p.toArray()
    },
    bedrock,
  )
  for (const s of [a, z]) {
    const direction = s === a ? -1 : 1
    b.patch(
      24,
      21,
      (u, v) => {
        const crest = bankPoint(map, s, -1).lerp(bankPoint(map, s, 1), u)
        crest.y = Math.max(at(s).y + 6.65, crest.y)
        const p = band(s, u).lerp(crest, v)
        const rise = p.y - at(s).y
        const shelf = 0.97 + 1.73 * noise(u * 15, rise * 2.7) + 0.62 * noise(u * 61, rise * 15)
        const reach = direction * smooth((rise - 5.8) / 4) * shelf
        return p.lerp(point(s + reach, (2 * u - 1) * map.rimWidth, rise), Math.min(1, 7 * v * (1 - v))).toArray()
      },
      bedrock,
    )
    for (let i = 0; i < 23; i++) {
      b.patch(
        1,
        1,
        (u, v) => band(s + direction * 0.17, (i + 0.018 + u * 0.964) / 23, span - 0.045 + 0.52 * v).toArray(),
        i % 2 ? [0.47, 0.43, 0.36, 9] : [0.55, 0.5, 0.43, 9],
      )
    }
    for (const side of sides) {
      const outer = bankPoint(map, s, side)
      const base = band(s, (side + 1) / 2)
      b.patch(
        1,
        1,
        (u, v) =>
          base
            .clone()
            .lerp(outer, u)
            .lerp(point(s, side * map.rimWidth, 0), v)
            .toArray(),
        bedrock,
      )
      const footing = side * (span + 0.24)
      const post = (x, y, w, h, d, m) => {
        const p = point(s + direction * 0.22, x, y)
        b.box(p.x, p.y, p.z, w, h, d, m, 0, [0, -at(s).yaw, 0])
      }
      for (let i = 0; i < 6; i++) post(footing, i * 0.4 + 0.2, 0.53, 0.391, 0.49, [0.39, 0.36, 0.32, 8])
      post(footing, 2.4, 0.61, 0.16, 0.58, [0.59, 0.55, 0.47, 8])
      for (let i = 0; i < 5; i++)
        post(
          footing - side * 0.29,
          0.97 + i * 0.22,
          0.195,
          0.22,
          0.59,
          i % 2 ? [0.71, 0.043, 0.028, 8] : ivory,
        )
    }
    const rows = Array.from({ length: 25 }, (_, i) => i / 24)
    if (s !== a) rows.reverse()
    strip(b, rows, 2, stone, (u, k) => {
      const bottom = band(s + direction * 0.11, u, span + 0.45)
      const x = -Math.cos(Math.PI * u) * (span + 0.45)
      const p = k ? point(s + direction * 0.11, x, 6.03) : bottom
      return [p, x, p.y - at(s).y, k ? 0.93 : 0.61]
    })
    const lintel = point(s + direction * 0.24, 0, 6.05)
    b.box(lintel.x, lintel.y, lintel.z, span * 2 + 1.25, 0.26, 0.68, [0.4, 0.37, 0.31, 8], 0, [0, -at(s).yaw, 0])
  }
  for (let i = a + 4; i < z; i += 8) {
    for (const side of sides) {
      const p = point(i, side * (span - 0.05), 0.76)
      b.box(p.x, p.y, p.z, 0.12, 0.19, 0.09, [1.1, 0.64, 0.19, 5], 0, [0, -at(i).yaw, 0])
    }
  }
}

export function roadFurniture(b, map) {
  const brush = vegetation(b)
  const grass = vegetation(b, false, [0.97, 0.94, 0.75], true)
  for (const side of sides) roadside(b, map, side, brush, grass)
  brush.finish()
  grass.finish()
  guardrails(b)
  snowPosts(b, map)
  tunnel(b, map)
  rocks(b, map)
  // Carry the ravine floor beneath the span and connect the arch soffit.
  b.patch(
    1,
    22,
    (u, v) =>
      bankPoint(map, 1944 + v * 44, -1)
        .lerp(bankPoint(map, 1944 + v * 44, 1), u)
        .toArray(),
    bedrock,
  )
  b.patch(
    1,
    22,
    (u, v) => {
      const s = 1944 + v * 44
      return point(
        s,
        (u * 2 - 1) * map.rimWidth,
        -15.1 + 14 * Math.sqrt(Math.max(0, 1 - ((s - 1966) / 19) ** 2)),
      ).toArray()
    },
    bedrock,
  )
  // Faded French centre dashes on the two-lane M70.
  for (let s = 3350; s < length + 100; s += 9.9) {
    const fade = 0.82 + 0.16 * noise(s, 0.1)
    b.patch(
      1,
      3,
      (u, v) => {
        const d = s + v * 3,
          x = (u - 0.5) * 0.117
        return point(d, x, 0.01 + roadHeight(d, x)).toArray()
      },
      ivory.map((c, i) => (i === 3 ? c : c * fade)),
    )
  }
}
