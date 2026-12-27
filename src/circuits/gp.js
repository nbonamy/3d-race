import { spectators } from './grandstand.js'
import { apronEdge, apronWidth, returnEdge, roadHeight } from '../pavement.js'
import { masts } from './night.js'
import { PlaneGeometry } from 'three'
import { halfWidthAt, length, point, circuit, barrier, escapeAt } from '../track.js'
import { landscape } from './landscape.js'
import {
  sides,
  ribbon,
  steel,
  markers,
  panel,
  fence,
  boards,
  pits,
  stand,
  place,
  gantry,
  ink,
  ice,
  ivory,
} from './raceway.js'

export const yellow = [0.95, 0.57, 0.012, 29]
export const scarlet = [0.73, 0.038, 0.015, 29]
export const white = [0.86, 0.86, 0.81, 29]
export const green = [0.016, 0.26, 0.092, 29]

// A band follows the local edge, including the break in camber at the
// kerb. Narrow it when the pit wall or a marshal opening leaves less room.
export function edgeBands(b, from, to, side, colors, width, gap = 0, height = 0.02) {
  const columns = circuit.banks ? Math.ceil(width / 0.6) : 1
  for (const [i, color] of colors.entries()) {
    b.patch(columns, Math.ceil((to - from) / 1.5), (u, v) => {
      const s = from + (to - from) * v
      const start = apronEdge(s, side) + gap
      const span = Math.max(0, Math.min(colors.length * width, barrier(s, side) - 0.18 - start))
      return point(s, side * (start + (i + u) * span / colors.length), height).toArray()
    }, color)
  }
}

// Alternating protective panels against the existing collision face.
export function pads(b, start, end, side, colors, size = 6) {
  const edge = (s) => side * barrier(s, side)
  for (let a = start, i = 0; a < end; a += size, i++) {
    const face = -0.15 * side
    ribbon(b, [[face, 0.01], [face, 1.02], [0.39 * side, 1.02]],
      colors[i % colors.length], a, Math.min(end, a + size), 1.4, edge)
  }
}

// Leave a flat shoulder beyond the kerb, then follow the expanding barrier
// with gravel or paved escape roads. End the shoulder in a cut into the DEM.
function verges(b, spec) {
  for (const side of sides) {
    const strip = (start, end, section, material) =>
      b.patch(
        1,
        Math.ceil((end - start) / 1.5),
        (u, v) => {
          const s = start + (end - start) * v
          const [x, y] = section(u, barrier(s, side), s)
          return point(s, x * side, y).toArray()
        },
        material,
      )
    // Bank fades over the first two metres. A single triangle from the
    // white line to a distant wall would sit above the paint on the low
    // side of the banking and bury it on the high side.
    const surface = (a, end, inner, extra, y, material) => {
      const banked = circuit.banks?.some(([start, , , finish]) => start < end && finish > a)
      const columns = banked ? (extra > 0 ? 3 : 5) : 1
      const transition = banked ? 2 * columns / (columns - 1) : 0
      b.patch(columns, Math.ceil((end - a) / 1.5), (u, v) => {
        const s = a + (end - a) * v
        const from = inner(s), to = barrier(s, side) + extra
        const x = u === 1 ? to : from + u * Math.min(to - from, transition)
        return point(s, side * x, y).toArray()
      }, material)
    }
    const verge = spec.verge ?? [0.84, 0.85, 0.66, 21]
    surface(0, length, (s) => halfWidthAt(s) - 0.015, 0.26, -0.005, verge)
    strip(
      0,
      length,
      (u, d, s) => [d + 0.26, -0.005 - (spec.overpass && Math.abs(s - spec.overpass) < 42 ? 1.45 : 4) * u],
      spec.retaining ?? [0.135, 0.142, 0.078, 0],
    )
    if (spec.apron)
      strip(
        0,
        length,
        (u, d, s) => {
          const w = halfWidthAt(s)
          return [w + 0.01 + u * Math.min(1.47, d - w), 0.001]
        },
        spec.apron,
      )
    const paving = [0.185, 0.18, 0.17, 0]
    const gravel = [0.59, 0.48, 0.34, 0]
    for (const [sign, a, , , end, , kind] of circuit.runoffs) {
      if (sign !== side) continue
      const trap = kind?.startsWith('gravel')
      surface(a, end, trap ? (s) => apronEdge(s, side) : halfWidthAt, 0, 0.004, trap ? gravel : paving)
      if (kind === 'gravel-road') {
        strip(a, end, (u, d, s) => [u ? d : returnEdge(s, side), 0.009], paving)
        strip(a, end, (u, d, s) => [Math.min(d, returnEdge(s, side) + u * 0.15), 0.014], white)
      } else if (kind !== 'gravel-edge') {
        edgeBands(b, a, end, side, [spec.paint ?? green], apronWidth(a), 0, 0.012)
      }
    }
    // At linked chicanes the escape extends past the first corner's
    // normal runoff, all the way to the join on the next straight.
    for (const [sign, a, , , end] of circuit.escapes ?? []) {
      if (sign !== side) continue
      const escape = escapeAt(a, side)
      const extent = (u, d, s) => {
        const start = apronEdge(s, side)
        if (!escape.lane) return u ? d : start
        const bounds = escape.lane(s, escape.edge(s), escape.across(s))
        return Math.max(start, Math.min(d, bounds[u]))
      }
      if (escape.lane)
        strip(a, end, (u, d, s) => [u ? d : apronEdge(s, side), 0.006], verge)
      strip(a, end, (u, d, s) => [extent(u, d, s), 0.008], spec.escapeSurface ?? paving)
      if (spec.escapeLine) {
        strip(a, end, (u, d, s) => {
          const outer = extent(1, d, s)
          const line = Math.max(extent(0, d, s), outer - 5.2)
          return [Math.min(outer, line + u * 0.19), 0.021]
        }, spec.escapeLine)
      }
    }
  }
}

// Event bridge with box-section truss, column protection and start lights.
export function bridge(b, s, lights = false) {
  const width = Math.max(barrier(s, -1), barrier(s, 1)) + 1
  const h = 2.16
  place(b, s, 0, () => {
    b.box(0, 6.56, 0, width * 2 + 0.45, h, 0.38, ink)
    b.patch(1, 1, (u, v) => [width * (2 * u - 1), 5.48 + h * v, 0.21], [1.58, 1.58, 1.58, 20])
    for (const x of [-width, width]) {
      for (const z of [-0.57, 0.14]) b.box(x, 3.8, z, 0.25, 7.62, 0.25, steel)
      b.box(x, 1.15, 0, 0.68, 2.38, 1.55, ink)
      for (let i = 0; i < 5; i++) b.rod([x, i, -0.57], [x, i + 1, 0.14], 0.052, steel)
      b.box(x * 0.61, 5.39, 0.14, 2.1, 0.1, 0.38, ice)
    }
    b.box(0, 7.68, 0, width * 2 + 0.68, 0.09, 0.94, steel)
    if (lights) {
      b.box(0, 4.91, 0.1, 4.45, 1.2, 0.43, ink)
      for (let i = -2; i <= 2; i++) {
        for (const y of [4.67, 5.09]) {
          b.cyl(i * 0.85, y, 0.35, 0.19, 0.12, [0.08, 1.9, 0.26, 5], 0.19, [Math.PI / 2, 0, 0], 12)
        }
      }
    }
  })
}
export function event(spec) {
  return {
    ...spec,
    build(b, sunny, rotors = [], geography) {
      verges(b, spec)
      for (const [a, end, offsets] of spec.lanes ?? []) {
        for (let s = a; s < end - 3; s += 9)
          for (const offset of offsets) {
            b.patch(
              1,
              3,
              (u, v) => {
                const d = s + 3 * v,
                  x = offset + 0.117 * u
                return point(d, x, roadHeight(d, x) + 0.007).toArray()
              },
              [0.423, 0.411, 0.375, 29],
            )
          }
      }
      if (circuit.night || circuit.streetlights) masts(b)
      const water = spec.water?.(geography)
      const land = landscape(b, spec, water)
      water?.build(b)
      for (const p of spec.garages ?? []) pits(b, ...p)
      for (const row of spec.stands ?? []) {
        const [start, side, bays, covered, setback] = row
        if (spec.continuous)
          terrace(b, start - 5, start + bays * 12 - 6, side, setback, {
            depth: 12,
            rise: 7.5,
            roof: covered ? ivory : null,
            trim: spec.trim ?? scarlet,
            bracing: spec.bracing,
            ground: land.height,
          })
        else stand(b, ...row)
      }
      for (const [a, end, side, h] of spec.fences ?? [])
        for (const sign of side ? [side] : sides) fence(b, a, end, sign, h)
      for (const [a, end, side, color, label = 'RAINLINE', tint = ivory] of spec.signs ?? [])
        boards(b, a, end, side, color, label, tint)
      for (const p of spec.bridges) bridge(b, ...p)
      for (const [s, label] of spec.gantries ?? []) gantry(b, s, label)
      markers(b)
      spec.landmarks?.(b, land, sunny, rotors, water, geography)
    },
  }
}

// A continuous bank of bleachers built in track coordinates. Each seating
// section follows both the curve and the grade, even along steep hillsides.
export function terrace(
  b,
  a,
  end,
  side,
  offset,
  { depth = 18, rise = 11, roof = ink, trim = ivory, base = 2.6, bracing = false, ground } = {},
) {
  const n = Math.ceil((end - a) / 9)
  // Run the posts down to the actual terrain. At two-level crossings the
  // seats can be a storey above the ground behind the stand.
  const pt = (s, x, y) => {
    const p = point(s, side * (offset + x), y)
    if (ground && y <= -3) p.y = Math.min(p.y, ground(p.x, p.z) - 1.5)
    return p.toArray()
  }
  const edge = (x, y, x2, y2, mat) =>
    b.patch(1, n * 5, (u, v) => pt(a + v * (end - a), u ? x2 : x, u ? y2 : y), mat)
  const top = base + rise
  edge(0, -3, 0, base, steel)
  if (!b.trackside) edge(0, base, depth, top, ink)
  if (bracing) {
    // Open scaffolding keeps the view through adjacent temporary stands.
    edge(depth, top, depth, top - 1.1, trim)
    edge(depth, base, depth, base + 0.25, steel)
    for (let i = 0; i < n; i++) {
      const s = a + ((end - a) * i) / n,
        next = a + ((end - a) * (i + 1)) / n
      b.rod(pt(s, depth, -6), pt(s, depth, top), 0.21, steel, 0.17, 6)
      b.rod(pt(s, depth, 0), pt(next, depth, top - 1), 0.124, steel, 0.124, 5)
      b.rod(pt(s, depth, top - 1), pt(next, depth, 0), 0.124, steel, 0.124, 5)
      b.rod(pt(s, depth * 0.53, -4), pt(s, depth * 0.53, base + rise * 0.53), 0.18, steel, 0.17, 5)
    }
  } else edge(depth, top, depth, -3, ink)
  for (const s of [a, end]) b.patch(1, 1, (u, v) => pt(s, depth * u, -3 + v * (base + 3 + rise * u)), ink)
  for (let i = 0; i <= n; i++) {
    const s = a + ((end - a) * i) / n
    if (i < n && b.trackside) {
      spectators(b, (u, v, h) => pt(s + (end - a) * u / n, depth * v, base + rise * v + h), roof)
    } else if (i < n) {
      const bays = Math.ceil(depth / 10)
      for (let j = 0; j < bays; j++) {
        const g = new PlaneGeometry(1, 1, 6, 2)
        const { uv, position } = g.attributes
        for (let k = 0; k < uv.count; k++) {
          const u = uv.getX(k),
            v = uv.getY(k),
            t = (v + j) / bays
          position.setXYZ(k, ...pt(s + ((end - a) / n) * u, t * depth, base + 0.14 + t * rise))
          uv.setXY(k, 0.505 + 0.49 * u, 0.006 + 0.488 * v)
        }
        g.computeVertexNormals()
        b.emit(g, [1.78, 1.71, 1.59, 31])
      }
    }
    b.rod(pt(s, 0, base + 0.21), pt(s, depth, top + 0.21), 0.14, steel, 0.14, 4)
    if (roof) {
      b.rod(pt(s, depth - 0.5, top), pt(s, depth - 0.5, top + 4.4), 0.18, steel)
      b.rod(pt(s, depth - 0.5, top + 1), pt(s, depth * 0.23, top + 5.25), 0.155, steel)
    }
  }
  if (roof) {
    edge(-3, top + 5.6, depth + 1, top + 4.1, roof)
    edge(-3, top + 5.3, -3, top + 5.99, trim)
    edge(-2.87, top + 5.26, -2.87, top + 5.37, ice)
  }
}

// Telescopic camera jib and lift basket behind the spectators.
export function crane(b, s, d, height = 28, yaw = 0) {
  const yellow = [0.89, 0.46, 0.028, 8]
  place(
    b,
    s,
    d,
    () => {
      b.box(0, 1.22, 0, 9, 2.7, 3.8, ink)
      b.box(-3.2, 3, 0, 3.31, 2, 3.5, yellow)
      b.box(-3.25, 4.87, 0, 2.78, 1.69, 3.1, steel)
      for (const sign of sides) {
        for (let i = 0; i < 3; i++)
          b.rod(
            [i * 5.2, 2 + (i * height) / 3, sign * 0.46],
            [5.2 + i * 5.2, 2 + ((i + 1) * height) / 3, sign * 0.46],
            0.49 - 0.094 * i,
            i === 0 ? yellow : steel,
            0.49 - 0.094 * i,
            6,
          )
        b.rod([-4, 2, sign * 1.1], [4.3, 1 + height * 0.28, sign * 0.47], 0.195, steel)
      }
      b.box(15.6, height + 2, 0, 3.81, 0.71, 2.82, yellow)
      b.box(15.6, height + 3.4, 0, 3.8, 1.03, 2.74, ink)
      b.box(15.6, height + 4.4, 0, 0.62, 0.97, 1.36, ink)
      b.cyl(15.6, height + 4.5, 0.87, 0.29, 0.8, steel, 0.35, [Math.PI / 2, 0, 0], 8)
    },
    0,
    yaw,
  )
}

export function videoWall(b, s, d, yaw = 0) {
  place(
    b,
    s,
    d,
    () => {
      for (const x of [-4, 4]) b.box(x, 4, 0, 0.54, 11, 0.51, steel)
      b.box(0, 9, 0, 17, 9.85, 0.89, ink)
      panel(b, 3, 0, 9, 0.46, 16.3, 9, 8, 7, [0.53, 0.61, 0.8])
      b.box(0, 8.7, 0.58, 16.3, 2.26, 0.15, ink)
      b.patch(1, 1, (u, v) => [16.2 * (u - 0.5), 7.67 + 2.01 * v, 0.69], [2.5, 2.5, 2.5, 20])
      b.box(0, 13.95, 0, 17.1, 0.14, 1.02, steel)
    },
    0,
    yaw,
  )
}

// Elevated concrete road decks. Explicit pier stations leave the racing
// surface and its runoff clear, including where two flyovers converge.
export function flyover(b, path, width, height, piers = []) {
  const cement = [0.49, 0.47, 0.44, 8]
  for (let i = 1; i < path.length; i++) {
    const [x, z] = path[i - 1],
      [xx, zz] = path[i],
      yaw = -Math.atan2(zz - z, xx - x),
      span = Math.hypot(xx - x, zz - z)
    b.group(0.5 * (xx + x), height, 0.5 * (zz + z), yaw, () => {
      b.box(0, 0, 0, span + 1, 1.26, width, cement)
      b.box(0, -0.8, 0, span + 0.56, 1.02, width * 0.72, steel)
      for (const k of sides) {
        b.box(0, 0.98, k * (width * 0.5 - 0.17), span + 1, 1.14, 0.36, cement)
        b.box(0, 1.67, k * (width * 0.5 - 0.17), span + 1, 0.13, 0.1, steel)
        b.box(0, -0.54, k * width * 0.5, span + 0.61, 0.19, 0.16, ivory)
      }
    })
  }
  for (const [x, z] of piers) {
    b.cyl(x, height / 2 - 3, z, 1.32, height + 5, cement, 1.51, null, 12)
    b.cyl(x, height - 2.27, z, 1.51, 2.52, cement, Math.min(width * 0.41, 4.1), null, 12)
  }
}
