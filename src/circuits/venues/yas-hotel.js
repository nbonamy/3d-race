import { BufferGeometry, CircleGeometry, Float32BufferAttribute, Vector3 } from 'three'
import { ice, ivory, sides, steel, warm } from '../raceway.js'

const tau = Math.PI * 2
const glass = [0.026, 0.088, 0.15, 9],
  lilac = [0.77, 0.45, 1.72, 5],
  pearl = [0.83, 0.81, 0.93, 9]

// Two levels on the waterfront terrace and ten recessed floors of suites.
function wing(b, x, z, width, depth, rx, rz) {
  b.group(x, 0, z, 0, () => {
    const bays = 56
    const point = (i, y, w, d) => [w * Math.cos((tau * i) / bays), y, d * Math.sin((tau * i) / bays)]
    const band = (w, d, y, h, mat, overhang = 0) =>
      b.patch(bays, 1, (u, v) => point(u * bays, y + h * v, w + overhang * v, d + overhang * v), mat)
    const roof = (w, d, y) =>
      b.emit(
        new CircleGeometry(1, bays)
          .rotateX(-Math.PI / 2)
          .scale(w, 1, d)
          .translate(0, y, 0),
        ivory,
      )
    band(width, depth, -5, 8.3, ivory)
    band(width, depth, 3.3, 4.1, glass)
    for (const y of [3.3, 7.3]) {
      band(width, depth, y, 0.26, pearl, 0.65)
      band(width + 0.65, depth + 0.65, y + 0.26, 0.14, warm)
    }
    roof(width + 0.65, depth + 0.65, 7.7)
    band(width, depth, 7.7, 0.85, [0.19, 0.32, 0.53, 30])
    band(width, depth, 8.55, 0.09, pearl)
    for (let i = 0; i < bays; i++) {
      const [px, , pz] = point(i, 0, width + 0.16, depth + 0.16)
      b.cyl(px, 5.5, pz, 0.15, 4.1, steel, 0.15, null, 6)
      b.rod(point(i, 7.7, rx, rz), point(i, 37.2, rx, rz), 0.087, steel, 0.087, 4)
    }
    band(rx, rz, 7.7, 29.5, glass)
    for (let floor = 0; floor <= 10; floor++) {
      const y = 7.7 + floor * 2.95
      band(rx, rz, y, 0, ivory, 1.25)
      band(rx + 1.25, rz + 1.25, y, 0.36, pearl)
      band(rx + 1.25, rz + 1.25, y + 0.36, 0.081, floor === 10 ? lilac : [0.32, 0.34, 0.43, 5])
      if (floor === 10) break
      for (let i = 0; i < bays; i++) {
        const lamp = Math.sin(i * 42.7 + floor * 67.4 + x) * Math.cos(i * 39 + floor * 11)
        if (lamp < 0.18) continue
        b.patch(
          1,
          1,
          (u, v) => point(i + 0.1 + 0.75 * u, y + 0.56 + v * 2.04, rx + 0.13, rz + 0.13),
          lamp > 0.64 ? [0.53, 0.28, 0.105, 5] : [0.11, 0.16, 0.22, 5],
        )
      }
    }
    roof(rx + 1.25, rz + 1.25, 37.64)
  })
}

// The link flares into the suites at both ends. The oval window follows the
// curved skin, with a continuous sill and mullions around the viewing lounge.
function link(b) {
  for (const side of sides) {
    const shell = (t, angle, offset = 0) => {
      const width = 8.8 + 5.4 * t * t + 1.2 * t - 3.9 * t ** 8
      const center = 299.3 - 5.6 * t * t + 1.3 * t
      return [
        106.5 + 42 * t,
        18.65 + (4.85 + 0.48 * t * t + offset) * Math.sin(angle),
        center + side * (width + offset) * Math.cos(angle),
      ]
    }
    const aperture = (t) => 0.62 * Math.sqrt(Math.max(0, 1 - (t / 0.65) ** 2)) * (1 + t * 0.43)
    for (const sign of sides) {
      b.patch(
        80,
        10,
        (u, v) => {
          const t = 2 * u - 1
          return shell(t, sign * ((1 - v) * aperture(t) + (v * Math.PI) / 2))
        },
        pearl,
      )
      const edge = (i) => {
        const t = (i - 26) / 40
        return shell(t, sign * aperture(t), 0.04)
      }
      b.tube(
        Array.from({ length: 53 }, (_, i) => edge(i)),
        0.11,
        sign === 1 ? ice : lilac,
        false,
        60,
      )
    }
    const pane = (i, v, offset = 0) => {
      // Stop just inside the rim so the end panes retain a finite height.
      const t = Math.max(-0.6499, Math.min(0.6499, (i - 26) / 40))
      return shell(t, (v * 2 - 1) * aperture(t), offset)
    }
    b.patch(52, 6, (u, v) => pane(52 * u, v), [0.022, 0.05, 0.1, 9])
    for (let i = 2; i < 52; i += 2) {
      b.tube(
        Array.from({ length: 7 }, (_, j) => pane(i, j / 6, 0.04)),
        0.067,
        steel,
        false,
        6,
      )
      b.patch(1, 1, (u, v) => pane(i + 0.16 + 1.47 * u, 0.64 + 0.072 * v, 0.08), i % 6 ? warm : lilac)
    }
    for (const a of [-1.23, -0.97]) {
      b.patch(40, 1, (u, v) => shell(2 * u - 1, a + 0.035 * v, 0.045), a < -1 ? lilac : ice)
    }
  }
}

// Sweep a curved roof between the towers. The hem drops beside the suites
// and climbs over the circuit, while the crown dips above the link bridge.
function envelope(u, v) {
  const r = Math.sin((v * Math.PI) / 2)
  const x = 106.5 + u * (108.5 - 9.5 * r * r)
  const swell = (center, width) => Math.exp(-(((x - center) / width) ** 2))
  const neck = swell(106.5, 32)
  const crown = 49 - 11.5 * neck
  const hem = 31 - 17 * swell(48 + 8 * r, 26) - 22 * swell(188 - 6 * r, 38)
  const y = hem + (crown - hem) * Math.cos((v * Math.PI) / 2) * Math.cos((u ** 8 * Math.PI) / 2)
  const z = 291 + 7.7 * neck + 3 * u + (30 - 12 * neck) * r * (1 - 0.5 * Math.abs(u) ** 5)
  return new Vector3(x, y, z)
}

// Alternating points on the same grid form the lamps and the centres of
// the diamond panes. Batch each tint so the thousands of panes and rails
// don't need individual Three.js geometries during circuit loading.
function canopy(b) {
  const n = 164,
    m = 60
  const grid = Array.from({ length: n + 1 }, (_, i) =>
    Array.from({ length: m + 1 }, (_, j) => envelope((2 * i) / n - 1, (2 * j) / m - 1)),
  )
  const colors = [
    [0.072, 0.012, 0.32, 5],
    [0.132, 0.018, 0.41, 5],
    [0.205, 0.035, 0.52, 5],
    [0.295, 0.064, 0.65, 5],
    [0.36, 0.13, 0.73, 5],
    [0.45, 0.23, 0.89, 5],
    [0.63, 0.44, 1.11, 5],
  ]
  const batches = new Map()
  function quad(mat, a, b, c, d) {
    if (!batches.has(mat)) batches.set(mat, { vertices: [], indices: [] })
    const { vertices, indices } = batches.get(mat)
    const k = vertices.length / 3
    for (const p of [a, b, c, d]) vertices.push(p.x, p.y, p.z)
    indices.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  for (let i = 1; i < n; i++)
    for (let j = 1; j < m; j++) {
      const p = grid[i][j]
      const corners = [grid[i - 1][j], grid[i][j + 1], grid[i + 1][j], grid[i][j - 1]]
      const inset = (k) => corners.map((q) => p.clone().lerp(q, k))
      if ((i + j) % 2 === 0) {
        quad(ice, ...inset(0.13))
        continue
      }
      const wave = 0.5 + 0.5 * Math.cos(0.078 * p.x - 0.115 * p.y + 0.017 * p.z)
      quad(colors[Math.round(6 * wave ** 1.65)], ...inset(0.82))
      const frame = inset(0.943)
      for (let k = 0; k < 4; k++) {
        const next = (k + 1) % 4
        quad(steel, corners[k], corners[next], frame[next], frame[k])
      }
    }
  for (const [mat, { vertices, indices }] of batches) {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(vertices, 3))
    g.setIndex(indices)
    b.emit(g, mat)
  }
  const rim = [...grid[0], ...grid.slice(1).map((row) => row[m]), ...grid[n].slice(0, m).reverse()]
  rim.push(
    ...grid
      .slice(1, n)
      .reverse()
      .map((row) => row[0]),
  )
  b.tube(
    rim.map((p) => p.toArray()),
    0.23,
    lilac,
    true,
    180,
  )
  for (const side of sides) {
    for (const x of [22, 53, 73, 144, 178]) {
      const foot = [x, 7.6, (x < 100 ? 292 : 294) + side * 23]
      for (const k of sides) {
        const top = envelope((x + k * 10 - 106.5) / 99, side)
        b.rod(foot, top.toArray(), 0.38, ivory, 0.22, 7)
      }
    }
  }
}

export function hotel(b) {
  wing(b, 40, 292, 41, 51, 34, 17)
  wing(b, 165, 294, 32, 70, 30, 18)
  link(b)
  canopy(b)
}
