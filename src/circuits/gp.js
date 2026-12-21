import { PlaneGeometry } from 'three'
import { halfWidth, length, point, circuit, barrier } from '../track.js'
import { landscape } from './landscape.js'
import {
  sides,
  steel,
  markers,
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
    strip(
      0,
      length,
      (u, d) => [u ? d + 0.26 : halfWidth - 0.015, -0.005],
      spec.verge ?? [0.84, 0.85, 0.66, 21],
    )
    strip(0, length, (u, d) => [d + 0.26, -0.005 - 4 * u], spec.ground ?? [0.46, 0.49, 0.32, 21])
    if (spec.apron)
      strip(0, length, (u, d) => [halfWidth + 0.01 + u * Math.min(1.47, d - halfWidth), 0.001], spec.apron)
    for (const [sign, a, , , end, , kind] of circuit.runoffs) {
      if (sign !== side) continue
      const surface = kind === 'gravel' ? [0.59, 0.48, 0.34, 0] : [0.185, 0.18, 0.17, 0]
      strip(a, end, (u, d) => [u ? d : halfWidth + 1.16, 0.004], surface)
      strip(
        a,
        end,
        (u, d) => [halfWidth + 1.13 + u * Math.min(1.72, d - halfWidth - 1.13), 0.01],
        spec.paint ?? green,
      )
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
    build(b, sunny) {
      verges(b, spec)
      const land = landscape(b, spec)
      for (const p of spec.garages ?? []) pits(b, ...p)
      for (const p of spec.stands ?? []) stand(b, ...p)
      for (const [a, end, side, h] of spec.fences ?? [])
        for (const sign of side ? [side] : sides) fence(b, a, end, sign, h)
      for (const [a, end, side, color, label = 'RAINLINE', tint = ivory] of spec.signs ?? [])
        boards(b, a, end, side, color, label, tint)
      for (const p of spec.bridges) bridge(b, ...p)
      for (const [s, label] of spec.gantries ?? []) gantry(b, s, label)
      markers(b)
      spec.landmarks?.(b, land, sunny)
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
  { depth = 18, rise = 11, roof = ink, trim = ivory, base = 2.6 } = {},
) {
  const n = Math.ceil((end - a) / 9)
  const pt = (s, x, y) => point(s, side * (offset + x), y).toArray()
  const edge = (x, y, x2, y2, mat) =>
    b.patch(1, n * 5, (u, v) => pt(a + v * (end - a), u ? x2 : x, u ? y2 : y), mat)
  const top = base + rise
  edge(0, -3, 0, base, steel)
  edge(0, base, depth, top, ink)
  edge(depth, top, depth, -3, ink)
  for (const s of [a, end]) b.patch(1, 1, (u, v) => pt(s, depth * u, -3 + v * (base + 3 + rise * u)), ink)
  for (let i = 0; i <= n; i++) {
    const s = a + ((end - a) * i) / n
    if (i < n) {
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
