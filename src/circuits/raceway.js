import { PlaneGeometry } from 'three'
import { crowd, print, wireUV } from './grandstand.js'
import { length, point, at, circuit, rail, barrier, escapeAt } from '../track.js'
import { lettering, wrapLettering } from '../lettering.js'
export const ink = [0.026, 0.036, 0.056, 8],
  steel = [0.28, 0.32, 0.37, 9],
  ivory = [0.87, 0.86, 0.81, 8],
  red = [0.89, 0.038, 0.024, 8],
  warm = [2.6, 1.69, 0.84, 5],
  ice = [1.49, 1.72, 2.1, 5]
export const sides = [-1, 1]
export function place(b, s, x, fn, y = 0, yaw = 0) {
  b.group(...point(s, x, y).toArray(), -at(s).yaw + yaw, fn)
}
export function ribbon(b, coords, mat, start = 0, end = length, spacing = 3, shift) {
  b.patch(
    coords.length - 1,
    Math.ceil((end - start) / spacing),
    (u, v) => {
      const [x, y] = coords[Math.round(u * (coords.length - 1))]
      const s = start + (end - start) * v
      return point(s, shift ? x + shift(s) : x, y).toArray()
    },
    mat,
  )
}
// UVs address a rectangle of whole window bays in one of four atlas panels.
export function panel(b, id, x, y, z, w, h, cols, rows, tint = [1, 1, 1], pitch = 0) {
  const g = new PlaneGeometry(w, h)
  const uv = g.attributes.uv
  const dx = Math.floor(b.random() * (9 - cols)),
    dy = Math.floor(b.random() * (9 - rows))
  for (let i = 0; i < 4; i++) {
    const u = (dx + 0.025 + uv.getX(i) * (cols - 0.05)) / 8,
      v = (dy + 0.025 + uv.getY(i) * (rows - 0.05)) / 8
    uv.setXY(i, ((id % 2) + u) * 0.5, 1 - (Math.floor(id / 2) + 1 - v) * 0.5)
  }
  g.rotateX(pitch).translate(x, y, z)
  b.emit(g, [...tint, 31])
}
export function stand(b, s, side, n, roof = true, offset = rail + 1) {
  for (let i = 0; i < n; i++)
    place(
      b,
      s + 12 * i,
      side * (offset + 5.4),
      () => {
        b.box(0, 1.38, 0, 12, 2.86, 10.6, steel)
        b.box(0, 1.38, 5.36, 12, 1.58, 0.22, ink)
        if (i % 3 === 0) {
          const flag = circuit.bunting
          const italy = circuit.id === 'monza'
          for (let j = 0; j < 3; j++)
            b.box(
              (j - 1) * 1.5,
              2.1,
              5.51,
              1.5,
              1.45,
              0.05,
              flag ? flag[j] : italy ? [[0.01, 0.36, 0.15, 8], ivory, red][j] : ivory,
            )
          if (!italy && !flag) b.box(0, 2.46, 5.55, 4.5, 0.73, 0.05, red)
        } else b.box(0, 2.27, 5.5, 12, 0.1, 0.07, steel)
        b.box(0, 5.9, -4.88, 12, 7, 0.54, ink)
        if (b.trackside) crowd(b, roof)
        else panel(b, 3, 0, 6.1, 0.07, 12, 12, 8, 8, [1.72, 1.71, 1.64], -0.98)
        for (const x of [-5.87, 5.87]) {
          b.rod([x, 2.82, 5.1], [x, 9.5, -4.87], 0.065, steel)
          b.box(x, 7, -4.87, 0.2, 10, 0.21, steel)
          for (let j = 0; j < 4; j++) b.box(x, 4.35 + j * 1.7, 4.91 - 2.48 * j, 0.056, 1.7, 0.056, steel)
          b.rod([x, 5.2, 5.07], [x, 11.74, -4.88], 0.055, ivory)
          if (roof) b.rod([x, 8, -4.87], [x, 11.93, 2.03], 0.108, steel)
        }
        if (roof) {
          b.box(0, 12.34, -0.53, 12.23, 0.37, 12.1, ivory, 0, [0.084, 0, 0])
          b.box(0, 11.87, 5.54, 12.2, 0.51, 0.18, red)
          b.box(0, 11.55, 5.45, 9, 0.087, 0.09, ice)
        }
      },
      0,
      (-side * Math.PI) / 2,
    )
}
export function gantry(b, s, label, lights = false) {
  const span = Math.max(barrier(s, -1), barrier(s, 1)) + 0.77
  place(b, s, 0, () => {
    for (const side of sides) {
      b.box(side * span, 3.2, 0, 0.42, 6.45, 0.82, steel)
      b.box(side * span, 1, 0, 0.87, 2, 1.23, ink)
      for (let i = 0; i < 3; i++)
        b.box(side * (span - 1.11 - i * 0.41), 6.08, 0.614, 0.235, 1.69, 0.03, ivory, 0, [0, 0, -0.34])
      b.box(side * span * 0.58, 5.09, 0.31, 1.25, 0.09, 0.38, ice)
    }
    b.box(0, 6.09, 0, span * 2 + 0.57, 1.92, 1.12, label === 'KESTREL' ? ink : red)
    b.box(0, 7.04, 0, span * 2 + 0.61, 0.13, 1.22, ivory)
    lettering(
      b,
      label,
      0,
      6.09,
      0.6,
      label === 'KESTREL' ? (span < 8 ? 0.81 : 1) : 1.13,
      label === 'KESTREL' ? [2, 1.65, 0.33] : [2, 2, 2],
    )
    if (lights) {
      b.box(0, 4.74, 0.19, 3.86, 0.87, 0.47, ink)
      for (let i = -2; i <= 2; i++)
        b.cyl(i * 0.716, 4.75, 0.46, 0.214, 0.093, [0.21, 1, 0.28, 5], 0.214, [Math.PI / 2, 0, 0], 12)
    }
  })
}
export function markers(b) {
  const street = circuit.id === 'monaco'
  for (const [i, s] of circuit.stops.entries()) {
    const side = Math.sign(at(s + 6).curve || 1) * -1
    const room = s - (circuit.stops[i - 1] ?? -300)
    for (const d of street ? [100, 50] : [200, 150, 100, 50]) {
      if (room < d + 40) continue
      place(b, s - d, side * (barrier(s - d, side) + 0.13), () => {
        b.box(0, 1.29, -0.15, 0.09, 2.58, 0.115, ink)
        b.box(-side * 0.29, 2.36, 0.1, 1.53, 0.92, 0.08, [1.85, 1.9, 1.99, 8])
        lettering(b, String(d), -side * 0.29, 2.36, 0.16, 0.55, ink)
      })
    }
    if (Math.abs(at(s + 6).curve) > 0.024)
      for (let k = 0; k < 3; k++) {
        place(
          b,
          s + 5 + k * 3,
          side * (barrier(s + 5 + k * 3, side) + (escapeAt(s + 6, side) ? 1.15 : 0.04)),
          () => {
            b.box(0, 1.48, 0, 0.86, 1.07, 0.08, ink)
            for (const sign of sides)
              b.box(0, 1.48 + sign * 0.17, 0.052, 0.56, 0.16, 0.026, [2, 1.6, 0.24, 8], 0, [
                0,
                0,
                sign * side * 0.73,
              ])
          },
          0,
          -side * 0.55,
        )
      }
  }
}
export function fence(b, start, end, side, h = 3.15) {
  for (let s = start; s < end; s += 5) {
    const edge = side * (barrier(s, side) + 0.19)
    const a = point(s, edge, 0.69),
      top = point(s, edge, h)
    // Subdivided bays follow the tight kinks without cutting across the armco.
    const wire = new PlaneGeometry(1, 1, 4, 1)
    const { position, uv } = wire.attributes
    for (let i = 0; i < position.count; i++) {
      const u = uv.getX(i),
        v = uv.getY(i)
      const d = Math.min(end, s + 5 * u)
      const p = point(d, side * (barrier(d, side) + 0.19), 0.8 + (h - 0.8) * v)
      position.setXYZ(i, p.x, p.y, p.z)
      if (b.trackside) uv.setXY(i, ...wireUV(u, v, h))
      else uv.setXY(i, (2912 + 144 * u) / 3072, (16 + 96 * v) / 1024)
    }
    wire.computeVertexNormals()
    b.emit(wire, b.trackside ? [.78, .82, .88, 6] : [0.19, 0.21, 0.23, 25])
    b.rod(a.toArray(), top.toArray(), 0.049, steel, 0.045, 5)
    b.rod(top.toArray(), point(s, edge - side * 0.42, h + 0.63).toArray(), 0.047, steel, 0.04, 5)
  }
  for (const y of [1.32, h - 0.81, h, h + 0.63]) {
    b.patch(
      1,
      Math.ceil((end - start) / 2),
      (u, v) => {
        const s = start + (end - start) * v
        return point(s, side * (barrier(s, side) + (y > h ? -0.23 : 0.19)), y + 0.033 * u).toArray()
      },
      steel,
    )
  }
}

// Continuous vinyl follows both elevation and the outside of each corner.
// The printed face is kept just proud of the corrugated crash barrier.
export function boards(b, start, end, side, color, label, tint = ivory) {
  const height = circuit.id === 'monaco' ? 1.07 : 1.16
  const face = (s, y, d) => point(s, side * (barrier(s, side) - d), y).toArray()
  if (b.trackside) print(b, start, end, side, face, height, color)
  else b.patch(
    1,
    Math.ceil((end - start) * 2),
    (u, v) => face(start + (end - start) * v, -0.035 + u * (height + 0.035), 0.165),
    color,
  )
  for (let s = start + 4; s < end - 3; s += 8) {
    if (at(s).curve * side > 0.031) continue
    const width = label === 'KESTREL' ? 5.85 : 4.95
    wrapLettering(
      b,
      label,
      (u, v) => face(s + side * (0.5 - u) * width, height * (0.09 + 0.82 * v), 0.2),
      tint,
      10,
      1,
    )
  }
}
// Pit suites above the garages. Local +Z faces the racing line.
export function pits(b, start, n, side) {
  for (let i = 0; i < n; i++)
    place(
      b,
      start + i * 12,
      side * (rail + 11.5),
      () => {
        b.box(0, 4.68, 0, 12.17, 10.54, 13.4, ink)
        for (const x of [-3, 3]) {
          b.box(x, 2, 6.71, 5.6, 4, 0.09, steel)
          for (let j = 0; j < 6; j++) b.box(x, 1.1 + j * 0.42, 6.78, 5.59, 0.05, 0.05, ink)
          b.box(x, 3.88, 6.86, 4.8, 0.105, 0.15, ice)
        }
        panel(b, 2, 0, 7.21, 6.73, 12, 5.9, 5, 2, [1.35, 1.36, 1.45])
        for (const y of [4.42, 7.15, 10.11]) {
          b.box(0, y, 1.04, 12.15, 0.275, 14.95, ivory)
          b.box(0, y, 8.56, 12.19, 0.176, 0.085, red)
          if (y < 10) b.box(0, y + 1, 8.45, 12.1, 0.088, 0.085, steel)
        }
        for (let j = -2; j <= 2; j++) b.box(j * 2.88, 7.27, 8.17, 0.109, 5.73, 0.11, ivory)
        b.box(0, 9.88, 8.22, 10, 0.061, 0.092, warm)
      },
      0,
      (-side * Math.PI) / 2,
    )
}
