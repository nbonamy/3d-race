import { at, barrier, length, bank } from '../track.js'
import { vegetation } from './alpine.js'
import { fan } from '../grove.js'

function terrain(map, x, z) {
  const { left, top, right, bottom, gridSize: n, heights } = map
  const grid = (t) => Math.max(0, Math.min(n - 1.00001, t * (n - 1)))
  const u = grid((x - left) / (right - left)),
    v = grid((bottom - z) / (bottom - top))
  const i = Math.floor(u),
    j = Math.floor(v)
  const row = (k) => heights[k * n + i] * (1 - u + i) + heights[k * n + i + 1] * (u - i)
  return row(j) * (1 - v + j) + row(j + 1) * (v - j)
}

// The DEM includes the tops of buildings, tree canopies and bridges. Cut a
// bed for the track and interpolate back to the survey beyond the barriers.
// Bucket the centreline so planting also checks against nearby switchbacks.
export function landscape(b, spec, water) {
  const { map, relief = 1, forest, firs, ground = [0.64, 0.72, 0.54, 21] } = spec
  const zero = terrain(map, 0, 0)
  const grid = new Map()
  const cell = (x) => Math.floor(x / 48)
  const key = (x, z) => cell(x) + cell(z) * 2048
  let x0 = 0,
    z0 = 0,
    x1 = 0,
    z1 = 0
  for (let s = 0; s < length; s += 5) {
    const p = at(s)
    x0 = Math.min(x0, p.x)
    z0 = Math.min(z0, p.z)
    x1 = Math.max(x1, p.x)
    z1 = Math.max(z1, p.z)
    const row = {
      ...p,
      y: p.y + Math.min(0, bank(s, -20)?.rise ?? 0, bank(s, 20)?.rise ?? 0),
      s,
      left: barrier(s, -1),
      right: barrier(s, 1),
      dx: Math.cos(p.yaw),
      dz: Math.sin(p.yaw),
    }
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++) {
        const k = key(p.x, p.z) + i + j * 2048
        if (!grid.has(k)) grid.set(k, [])
        grid.get(k).push(row)
      }
  }
  function nearby(x, z) {
    let ceiling = Infinity,
      distance = Infinity,
      p
    for (const a of grid.get(key(x, z)) ?? []) {
      const ds = (a.x - x) ** 2 + (a.z - z) ** 2
      // Near a crossing or switchback, every nearby road constrains the
      // ground. A single cell can span two different elevations.
      if (ds < 6400) {
        const edge = (x - a.x) * a.dx + (z - a.z) * a.dz < 0 ? a.left : a.right
        if (ds < (edge + 17) ** 2) ceiling = Math.min(ceiling, a.y - 0.55)
      }
      if (ds < distance) {
        p = a
        distance = ds
      }
    }
    if (!p) return { room: Infinity }
    const side = (x - p.x) * p.dx + (z - p.z) * p.dz < 0 ? -1 : 1
    return { p, side, ceiling, room: Math.sqrt(distance) - (side < 0 ? p.left : p.right) }
  }
  function height(x, z, { p, room, ceiling } = nearby(x, z)) {
    if (water?.contains(x, z)) return water.level - 0.61
    const raw = (terrain(map, x, z) - zero) * relief - 2
    if (room >= 84) return raw
    const t = Math.max(0, (room - 18) / 66)
    return Math.min(ceiling, p.y - 1.4 + (raw - p.y + 1.4) * t * t * (3 - 2 * t))
  }
  const pad = 685
  const w = x1 - x0 + 2 * pad,
    h = z1 - z0 + 2 * pad
  b.patch(
    Math.ceil(w / (spec.terrainStep ?? 12)),
    Math.ceil(h / (spec.terrainStep ?? 12)),
    (u, v) => {
      const x = x0 - pad + u * w,
        z = z1 + pad - v * h
      return [x, height(x, z), z]
    },
    ground,
  )
  if (forest) {
    const groves =
      firs &&
      [
        [0.56, 0.63, 0.66],
        [0.82, 0.88, 0.86],
        [1.02, 1.05, 0.95],
      ].map((c) => vegetation(b, true, c))
    const rand = b.random
    const step = spec.spacing ?? 10
    for (let i = x0 - 485; i < x1 + 485; i += step) {
      for (let j = z0 - 485; j < z1 + 485; j += step) {
        const x = i + rand() * step,
          z = j + rand() * step
        const local = nearby(x, z)
        const { p, side, room } = local
        if (room < 6 || water?.contains(x, z)) continue
        const density = forest(p?.s, side, room, x, z)
        if (!density || rand() > density) continue
        const y = height(x, z, local)
        const h = (spec.treeHeight ?? 20) * (0.54 + rand() * 0.78)
        const w = h * (firs ? 0.43 + rand() * 0.25 : 0.65 + rand() * 0.49)
        if (room < w * 0.63) continue
        if (firs) groves[Math.floor(rand() * 3)].plant({ x, y, z }, Math.floor(rand() * 3), w, h)
        else {
          const yaw = rand() * Math.PI,
            shade = 0.52 + rand() * 0.67
          const id = Math.floor(rand() * 10)
          for (const a of [yaw, yaw + Math.PI / 2]) fan(b, id, x, y - 0.08 * h, z, w, h, a, 0, shade)
        }
      }
    }
    if (groves) for (const trees of groves) trees.finish()
  }
  return { height, nearby }
}
