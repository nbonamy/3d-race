import { PlaneGeometry } from 'three'
import { ice, ink, ivory, sides, steel, warm } from '../raceway.js'

const stone = [0.61, 0.53, 0.43, 8]
const bronze = [0.066, 0.114, 0.103, 9]
const silver = [0.68, 0.72, 0.78, 9]
const beacon = [2.4, 0.025, 0.006, 5]
const pale = [0.94, 0.88, 0.74]
const glass = [0.55, 0.83, 1.15]
const black = [0.31, 0.43, 0.61]
const terra = [0.88, 0.39, 0.22]
const trim = [0.68, 0.46, 0.23, 5]
const frost = [0.47, 0.65, 0.82, 5]

// Three 16-by-16 window sheets and a sheet of street signs share the
// fourth-channel light mask in chicago-city.png. Inset the UVs for mipmaps.
function face(b, x, y, z, width, height, u, v, w, h, tint, yaw = 0) {
  const g = new PlaneGeometry(width, height)
  const { uv } = g.attributes
  for (let i = 0; i < 4; i++) {
    uv.setXY(i, (u + 1 + uv.getX(i) * (w - 2)) / 2048, 1 - (v + 1 + (1 - uv.getY(i)) * (h - 2)) / 2048)
  }
  g.rotateY(yaw).translate(x, y, z)
  b.emit(g, [...tint, 23])
}

export function sign(b, id, x, y, z, width, height, yaw = 0) {
  const full = id < 2
  face(b, x, y, z, width, height, 1024 + (full ? 0 : (id % 2) * 512),
    1024 + 128 * (full ? id : 2 + Math.floor((id - 2) / 2)), full ? 1024 : 512, 128, [1, 1, 1], yaw)
}

// Set whole bays on each face so the street grid and the window grid line
// up even where a tower splits into several wings at different heights.
function slab(b, x, y, z, w, d, h, kind, tint, storey = 3.65) {
  // At a kilometre the depth buffer can't separate glazing from a backing
  // wall. Close the four faces with a recessed roof instead.
  b.box(x, y + h - 0.39, z, w - 0.24, 0.78, d - 0.24, ink)
  const floors = Math.max(1, Math.round(h / storey))
  for (const side of sides) {
    for (const alongX of [true, false]) {
      const span = alongX ? w : d
      const bays = Math.max(1, Math.round(span / (kind === 1 ? 3.05 : 4.12)))
      const yaw = alongX ? (side === 1 ? 0 : Math.PI) : side * Math.PI / 2
      for (let j = 0; j < floors; j += 16) {
        const rows = Math.min(16, floors - j)
        for (let i = 0; i < bays; i += 16) {
          const cols = Math.min(16, bays - i)
          const shift = span * ((i + cols / 2) / bays - 0.5)
          const u = Math.floor(b.random() * (17 - cols))
          const v = Math.floor(b.random() * (17 - rows))
          face(b, x + (alongX ? shift : side * 0.5 * w),
            y + (j + rows / 2) * h / floors, z + (alongX ? side * 0.5 * d : shift),
            span * cols / bays, h * rows / floors,
            1024 * (kind % 2) + u * 64, 1024 * Math.floor(kind / 2) + v * 64, cols * 64, rows * 64, tint, yaw)
        }
      }
    }
  }
}

function antenna(b, x, y, z, h) {
  b.cyl(x, y + h / 2, z, 0.87, h, silver, 0.26, null, 6)
  for (let i = 1; i <= 3; i++) b.cyl(x, y + h * i / 3, z, 0.79, 1.25, beacon, 0.79, null, 6)
}

// The two dark bundled towers bookend the city. NEMA steps up on the
// Roosevelt end of the park. Willis is farther west across the Loop.
function bundled(b, willis) {
  const tube = willis ? 23 : 15.6
  const heights = willis ? [199, 346, 273, 346, 442, 442, 273, 346, 199] :
    [180, 236, 150, 225, 273, 252, 195, 234, 207]
  for (let i = 0; i < 9; i++) {
    const x = ((i % 3) - 1) * tube, z = (Math.floor(i / 3) - 1) * tube, h = heights[i]
    slab(b, x, -3, z, tube - 0.27, tube - 0.27, h + 3, willis ? 0 : 2, willis ? black : [0.42, 0.87, 1.24])
    b.box(x, h, z, tube, 1.1, tube, willis ? ink : silver)
    if (!willis) {
      for (const side of sides) b.box(x + side * (tube / 2 - 0.3), h / 2, z - tube / 2, 0.72, h, 0.95, ivory)
      b.box(x, h - 1.59, z - tube / 2, tube, 0.89, 0.81, ice)
      for (let j = 14; j < h - 3; j += 14)
        b.box(x, j, z, tube + 0.19, 0.53, tube + 0.19, ivory)
    }
  }
  if (willis) {
    for (const x of [0, tube]) {
      b.box(x, 444, 0, tube, 4, tube, [0.57, 0.69, 0.91, 5])
      antenna(b, x, 446, 0, 81)
    }
  }
}

// One Museum Park's glass bow and silver sail face the front straight.
function museumPark(b) {
  slab(b, -12, -3, 1, 25, 36, 208, 2, [0.57, 0.91, 1.5])
  slab(b, 5, -3, 24, 39, 26, 167, 2, black)
  for (let i = 0; i < 32; i++) {
    const a = i * Math.PI / 16
    b.group(6 + 21 * Math.sin(a), 0, -14 - 21 * Math.cos(a), -a, () => {
      for (let j = 0; j < 4; j++) {
        face(b, 0, 26.25 + j * 52.5, 0, 4.16, 52.5, (i % 16) * 64, 0, 64, 1024,
          [0.83, 1.23, 1.64], Math.PI)
      }
      b.box(2.03, 105, -0.23, 0.41, 210, 0.67, ivory)
      b.box(0, 207.8, -0.28, 4.2, 1.35, 0.78, frost)
    })
  }
  b.cyl(6, 210, -14, 21, 1.2, ivory, 21, null, 32)
  for (let i = 0; i < 6; i++) {
    const r = 19 - 2.55 * i
    b.cyl(6 - i * 2.55, 211.4 + i * 2.1, -14, r, 2.12, i % 2 ? frost : ivory, r - 0.19, null, 24)
  }
}

// River North's stepped glass tower, with a round river-facing corner.
function riverTower(b) {
  for (const [y, h, x, w, d] of [[-3, 123, 0, 65, 82], [120, 80, 5, 50, 68], [200, 145, -4, 36, 53]]) {
    slab(b, x, y, 0, w, d, h, 0, [0.62, 1.12, 1.56])
    for (let j = 0; j < 6; j++) {
      const a = Math.PI * j / 12
      b.group(x + w * 0.31 + 14 * Math.sin(a), y, d * 0.39 + 14 * Math.cos(a), a, () => {
        for (let k = 0; k < 3; k++) face(b, 0, (k + 0.5) * h / 3, 0, 3.77, h / 3, j * 64, 0, 64, 832, glass)
        b.box(0, h, 0, 3.88, 1.91, 0.95, frost)
      })
    }
    b.box(x, y + h, 0, w + 1.1, 3.2, d + 1.1, silver)
  }
  b.cyl(0, 350, 0, 13, 12, silver, 11)
  antenna(b, 0, 356, 0, 67)
}

// Alternating tapered sections. Align the three towers at the same levels
// so the sloping edges meet at the waist of each stack.
function regis(b) {
  for (let k = 0; k < 3; k++) {
    const x = (k - 1) * 29
    const storeys = [8, 6, 4][k]
    for (let j = 0; j < storeys; j++) {
      const lower = j % 2 ? 11.6 : 14.45, upper = 26.05 - lower
      for (let side = 0; side < 4; side++) {
        const g = new PlaneGeometry(1, 1)
        const { position, uv } = g.attributes
        for (let i = 0; i < 4; i++) {
          const v = uv.getY(i), u = uv.getX(i)
          const r = v ? upper : lower
          position.setXYZ(i, r * (2 * u - 1), (j + v) * 45.4, r)
          uv.setXY(i, (j % 2 + u) * 0.249, 1 - v * 0.374)
        }
        g.computeVertexNormals()
        b.emit(g.rotateY(side * Math.PI / 2).translate(x, 0, 0), [0.32, j % 2 ? 1.37 : 0.76, 1.54, 23])
      }
    }
    b.box(x, storeys * 45.4, 0, 29, 1.4, 29, frost)
  }
}

function northTowers(b, id, w, d, h) {
  if (id === 64388609) { // Aon Center
    slab(b, 0, -3, 0, w, d, h + 3, 0, black)
    for (const side of sides) {
      for (let i = -9; i <= 9; i++) {
        const color = i % 9 ? [1.46, 1.48, 1.39, 8] : frost
        b.box(i * w / 18, h / 2, side * d / 2, 1.88, h, 1.93, color)
        b.box(side * w / 2, h / 2, i * d / 18, 1.88, h, 1.93, color)
      }
    }
    b.box(0, h, 0, w, 2.1, d, ice)
  } else if (id === 64388666) { // Two Prudential Plaza
    slab(b, 0, -3, 0, w, d, h - 53, 0, glass)
    for (let i = -4; i <= 4; i++) {
      const height = 265 - Math.abs(i) * 6
      b.box(i * w / 9, height / 2, d / 2, 1.44, height, 2.5, ivory)
    }
    for (let j = 0; j < 7; j++) {
      b.box(0, 252 + j * 4.5, 0, w - j * 5.85, 5, d - j * 7.3, silver)
      b.box(0, 254 + j * 4.5, 0, w + 1 - j * 5.85, 1.05, d + 1 - j * 7.3, ice)
    }
    antenna(b, 0, 282, 0, 21)
  } else if (id === 127107034) {
    slab(b, 0, -3, 0, w, d, 29, 1, pale)
    slab(b, 0, 26, 0, w * 0.82, 29, 157, 1, [0.68, 0.78, 0.81])
    b.box(0, h, 0, w * 0.82 + 1, 1.45, 30, ice)
    antenna(b, 32, h, 0, 95)
  } else if (id === 95486960) { // Blue Cross Blue Shield Tower
    slab(b, 0, -3, 0, w * 0.87, d * 0.85, h - 10, 0, [0.59, 1.08, 1.7])
    for (let y = 16; y < h - 12; y += 9) {
      b.box(0, y, 0, w * 0.88, 1.24, d * 0.87, silver)
    }
    b.box(0, h - 6, 0, w * 0.67, 14, d * 0.67, steel)
    for (let i = -5; i <= 5; i++) b.box(i * w * 0.067, h - 6, d * 0.34, 1.16, 14, 0.83, frost)
    b.box(0, h - 14, 0, w * 0.88, 1.6, d * 0.88, ice)
  } else { // Crain Communications, sloping split roof
    slab(b, 0, -3, 0, w, d, h - 24, 0, pale)
    for (const x of [-w / 4, w / 4]) {
      b.patch(1, 1, (u, v) => [x + (u - 0.5) * (w / 2 - 1), h - 28 * v, d * (v - 0.5)], ivory)
      for (let j = 0; j < 9; j++)
        b.box(x, h - 26 + j * 3, -(j * d) / 18, w / 2 - 1.5, 2.95, d * (1 - j / 9), steel)
    }
  }
}

// The folded glass wall of the Spertus Institute sits between the masonry
// buildings on Michigan. Each pane shares its corners with its neighbours.
function foldedGlass(b, w, d, h) {
  slab(b, -1.7, -3, 0, w - 3.4, d, h + 3, 0, black)
  const pane = (i, j) => [
    w / 2 - 0.63 + 1.24 * Math.sin(0.82 * i + j * 0.61) + 0.37 * Math.cos(2.33 * i - j * 0.42),
    j * h / 12,
    (i / 9 - 0.5) * d,
  ]
  for (let i = 0; i < 9; i++) {
    for (let j = 0; j < 12; j++) {
      const a = pane(i, j)
      b.patch(1, 1, (u, v) => pane(i + u, j + v), [0.09, 0.22, 0.32, 27])
      b.rod(a, pane(i + 1, j), 0.047, silver, 0.047, 4)
      b.rod(a, pane(i, j + 1), 0.053, silver, 0.053, 4)
    }
  }
}

function arch(b, x, y, z, radius, depth, mat) {
  b.patch(10, 1, (u, v) => {
    const a = u * Math.PI, r = radius + depth * v
    return [x, y + r * Math.sin(a), z + r * Math.cos(a)]
  }, mat)
}

// East-facing masonry along South Michigan. Lift the arched arcades and
// cornices off the window planes so the columns pass in front of the glazing.
function streetWall(b, id, w, d, h) {
  const congress = id === 147077307
  const hilton = id === 145203365
  const blackstone = id === 147077312
  const auditorium = id === 124873917
  const tint = hilton || blackstone ? terra : congress || auditorium ? pale :
    [terra, [0.59, 0.53, 0.42], pale, [0.62, 0.62, 0.61]][id % 4]
  const front = w / 2
  const top = auditorium ? 46 : h
  const bays = Math.max(3, Math.round(d / 5.2))
  const span = d / bays
  const limestone = auditorium ? [0.39, 0.31, 0.24, 8] : congress ? [0.82, 0.68, 0.49, 8] : stone
  const arcade = congress || blackstone || auditorium || id === 124873931
  const showcase = id % 3 === 1 || hilton || congress
  slab(b, -2, 8, 0, w - 4, d, top - 8, 1, tint)
  b.box(0, 2.45, 0, w, 11, d, limestone)
  b.box(front, 4.25, 0, 0.2, 6.5, d, ink)
  for (let i = 0; i < bays; i++) {
    const z = -d / 2 + span * (i + 0.5)
    b.box(front + 0.29, 3.9, z - span / 2, 0.84, 7.98, 0.92, limestone)
    b.box(front + 0.46, 1.05, z - span / 2, 0.95, 0.85, 1.15, limestone)
    b.box(front + 0.46, 5.19, z - span / 2, 0.9, 0.29, 1.08, ivory)
    face(b, front + 0.245, 3.97, z, span - 1.01, 5.7, (i % 7) * 128, 64 * (id % 12),
      128, 64, showcase ? [1.32, 1.09, 0.91] : glass, Math.PI / 2)
    b.box(front + 0.38, 4, z, 0.17, 5.68, 0.19, bronze)
    b.box(front + 0.45, 5.6, z, 0.16, 0.15, span - 1.21, showcase ? trim : bronze)
    if (arcade) {
      b.patch(10, 1, (u, v) => {
        const a = u * Math.PI, r = (span - 0.95) / 2
        return [front + 0.58, v ? 8 : 5.01 + r * Math.sin(a), z + r * Math.cos(a)]
      }, limestone)
      arch(b, front + 0.74, 5.01, z, (span - 1.04) / 2, 0.21, ivory)
      b.box(front + 0.79, 5 + span / 2, z, 0.19, 0.56, 0.39, ivory)
    }
    if ((congress || hilton || blackstone) && i % 4 !== 0) {
      b.box(front + 1.25, 4.87, z, 2.4, 0.16, span - 0.16, congress ? [0.44, 0.016, 0.022, 8] : bronze,
        0, [0, 0, -0.24])
      b.box(front + 2.38, 4.36, z, 0.2, 0.48, span - 0.16, bronze)
      b.box(front + 2.41, 4.09, z, 0.09, 0.08, span - 0.17, trim)
    }
  }
  for (const y of [8.05, top - 9.2, top - 1.2, top]) {
    b.box(0, y, 0, w + 1.55, 0.71, d + 0.76, stone)
    if (y === top || y === 8.05) b.box(front + 0.31, y - 0.44, 0, 0.36, 0.19, d, trim)
  }
  // Projecting wings on the former Stevens Hotel and the two linked halves
  // of the Congress. Set the roof lettering on a real truss above the parapet.
  const wings = hilton ? 4 : congress ? 2 : 1
  for (let i = 0; i < wings; i++) {
    const z = ((i + 0.5) / wings - 0.5) * d
    const width = d / wings * (hilton ? 0.59 : congress ? 0.88 : 0.965)
    slab(b, front - 2, 8.4, z, 4.27, width, top - 8.43, 1, tint)
    const columns = Math.round(width / 3.05)
    const pitch = width / columns
    const cap = congress || auditorium ? top - 13.4 : 15.3
    for (let j = 0; j < columns; j++) {
      const az = z - width / 2 + pitch * (j + 0.5)
      if (arcade || hilton) {
        const mat = hilton || blackstone ? [0.41, 0.185, 0.102, 8] : limestone
        b.box(front + 0.205, (8.4 + cap) / 2, az - pitch * 0.5, 0.42, cap - 8.4, 0.37, mat)
        arch(b, front + 0.51, cap - 0.65, az, pitch * 0.403, 0.24, mat)
        b.box(front + 0.36, cap + 1.29, az, 0.86, 0.43, pitch + 0.01, limestone)
      } else if (j % 2 === 0) {
        b.box(front + 0.26, (top + 8.4) / 2, az - pitch * 0.5, 0.44, top - 8.4, 0.41, limestone)
      }
    }
    for (const s of sides) {
      const edge = z + s * (width / 2 - 0.42)
      b.box(front + 0.55, (top + 8.1) / 2, edge, 0.77, top - 8.1, 0.91, stone)
    }
    if (hilton || blackstone) {
      slab(b, front - 2, top - 10, z, 4.63, width, 9.12, 1, pale)
      b.box(front - 7, top + 0.5, z, 17.4, 1.2, width + 1.55, stone)
      for (let j = -2; j <= 2; j++) b.box(front + 0.61, top - 5, z + width * j / 5, 0.9, 9.8, 0.56, ivory)
    }
  }
  if (congress) {
    for (let i = -4; i <= 4; i++) b.box(front - 4.6, h + 3, 5.6 * i - 33, 0.32, 6, 0.31, steel)
    sign(b, 1, front - 4.28, h + 4.05, -33, 47, 5.64, Math.PI / 2)
    b.box(front + 2.53, 5.36, 0, 6.4, 0.85, 15, bronze)
    sign(b, 1, front + 5.77, 5.54, 0, 14.6, 1.89, Math.PI / 2)
    for (const side of sides) {
      sign(b, 1, front + 2.48, 5.49, 7.58 * side, 6.43, 0.88, side > 0 ? 0 : Math.PI)
      b.cyl(front + 4.81, 2.8, side * 6.69, 0.15, 5.63, bronze)
      b.box(front + 2.58, 4.9, side * 7.51, 6.27, 0.14, 0.2, warm)
    }
  }
  if (hilton || blackstone) {
    const edge = (blackstone ? 1 : -1) * d / 2
    for (let j = 0; j < 9; j++) {
      const x = w * ((j + 0.5) / 9 - 0.5)
      b.box(x, 4.78, edge, 4.18, 5.55, 0.51, bronze)
      b.box(x, 7.26, edge, 3.61, 0.24, 0.55, trim)
      b.box(x, top - 5.4, edge, 1.03, 9.18, 1.23, ivory)
      b.box(x, top - 10.02, edge, 2.27, 0.7, 1.24, stone)
      b.box(x - w / 18, (top - 2) / 2, edge, 0.81, top - 18, 0.86, [0.4, 0.16, 0.093, 8])
    }
    for (const y of [10.8, 14.4, top - 11.6]) b.box(0, y, edge, w, 0.53, 1.26, stone)
    b.box(front + 3.5, 5.5, 0, 7.36, 1.24, 11.2, bronze)
    b.box(front + 3.5, 4.85, 0, 7.41, 0.11, 11.37, warm)
    for (const s of sides) {
      b.cyl(front + 6.21, 2.24, s * 4.78, 0.23, 5.44, bronze)
      b.rod([front + 1, 6.1, s * 4.78], [front + 6.21, 8, s * 4.78], 0.075, silver)
    }
  }
  if (blackstone) {
    const copper = [0.097, 0.31, 0.242, 9]
    b.box(0, h + 2.8, 0, w - 4, 6.5, d - 2, copper)
    for (const s of sides) {
      b.box(0, h + 3, s * (d / 2 - 1.4), w - 3, 8.6, 0.69, copper, 0, [-s * 0.37, 0, 0])
      b.box(s * (front - 1.44), h + 3, 0, 0.86, 8.6, d - 3, copper, 0, [0, 0, s * 0.37])
    }
    for (let j = -2; j <= 2; j++) {
      b.oval(front - 0.57, h + 2.23, j * 4.46, 1.17, 1.86, 1.03, stone, null, 8)
      b.box(front + 0.21, h + 2.14, j * 4.46, 0.6, 1.53, 1.08, trim)
    }
    for (let j = -5; j <= 5; j++) {
      b.box(j * 4.58, h + 3, d / 2 - 0.86, 0.36, 8.6, 0.34, bronze, 0, [-0.37, 0, 0])
      b.oval(j * 4.58, h + 2.37, d / 2 - 0.39, 1.17, 1.85, 1.16, stone, null, 8)
      b.box(j * 4.58, h + 2.3, d / 2 + 0.53, 1.1, 1.52, 0.39, bronze)
    }
  }
  if (auditorium) {
    slab(b, -15, 46, -9, 31, 28, h - 46, 1, pale)
    b.box(-15, h, -9, 34, 1.7, 31, ivory)
  }
}

function classical(b, w, d, h) {
  b.box(0, h * 0.37, 0, w, h * 0.94, d, stone)
  b.box(0, 0.9 * h, 0, w + 1, 0.14 * h, d + 1, ivory)
  for (const side of sides) {
    b.box(0, 0.46 * h, d * 0.5 * side, 0.43 * w, h * 0.7, 1, bronze)
    for (let i = -4; i <= 4; i++) {
      const x = i * 0.055 * w
      b.cyl(x, 0.5 * h, side * (d / 2 + 3), 0.014 * w, 0.81 * h, stone, 0.012 * w, null, 10)
      b.box(x, 0.85 * h, side * (d / 2 + 3), 0.036 * w, 1.4, w * 0.036, ivory)
    }
    b.box(0, h * 0.94, side * (d / 2 + 3), w * 0.51, 2.55, 7, ivory)
    b.patch(2, 1, (u, v) => [w * (u - 0.5) * 0.51, h * 0.98 + (u === 0.5 ? 7 * v : 0), side * (d / 2 + 6)], stone)
    b.box(0, h * 0.87, side * (d / 2 + 6.6), w * 0.5, 0.22, 0.25, trim)
  }
}

export function chicagoSkyline(b, buildings) {
  // Extend the distant Loop behind the park terrain to the riverfront.
  b.box(-808, -2.86, -1500, 2720, 1.02, 1420, ink)
  b.box(-1350, -2.89, 350, 1150, 1.08, 2430, ink)
  b.group(-1326, 0, -356, 0.026, () => bundled(b, true))
  // Art Institute, Jackson wing and the Field Museum on Museum Campus.
  b.group(-264, -1.5, -433, -Math.PI / 2, () => classical(b, 90, 51, 20))
  b.group(-77, -1.7, -359, 0.02, () => slab(b, 0, -2, 0, 62, 82, 21, 1, pale))
  b.group(322, -3, 1111, 0.02, () => classical(b, 166, 84, 24))
  for (const { id, bounds: [x, z, width, depth], height: h } of buildings) {
    const w = width * 0.946, d = depth * 0.945
    b.group(x, 0, z, 0.02, () => {
      if (id === 509032412) return bundled(b, false)
      if (id === 151479984) return museumPark(b)
      if (id === 147077313) return foldedGlass(b, w, d, h)
      if (id === 64594680) return riverTower(b)
      if (id === 464802811) return regis(b)
      if (id === 124865485) return slab(b, 0, -2, 0, w, d, h + 2, 0, [2.4, 0.17, 0.115])
      if ([64388609, 64388666, 127107034, 95486960, 210671717].includes(id))
        return northTowers(b, id, w, d, h)
      if (x > -411 && x < -326 && z > -450 && z < 955 && h <= 100)
        return streetWall(b, id, w, d, h)
      if (id === 1013794039) { // 1000M widens towards its upper floors
        for (let j = 0; j < 5; j++) slab(b, j * 2, j * 48, 0, 38 + j * 3, d, 48, 2, glass)
        b.box(8, h, 0, 51, 1.22, d + 0.6, ice)
        return
      }
      const residential = z > 550 || id === 95486962
      const ratio = id === 95486962 ? 0.49 : id === 147478372 ? 0.74 : 0.91
      const tint = residential ? glass : [glass, pale, black, [0.68, 1.04, 1.02]][id % 4]
      const kind = residential ? 2 : h > 125 ? 0 : id % 2
      const step = h > 120 ? 21 : 0
      slab(b, 0, -3, 0, w * ratio, d * ratio, h + 3 - step, kind, tint)
      if (step) {
        slab(b, -0.067 * w, h - step, 0, w * (ratio - 0.15), d * ratio, step, kind, tint)
        b.box(-0.067 * w, h, 0, w * (ratio - 0.14), 0.96, d * ratio + 0.6, id % 2 ? trim : ice)
        b.cyl(0, h + 1, 0, 0.72, 1.34, beacon, 0.67, null, 6)
      }
      b.box(0, h + 1.69, 0, w * 0.3, 3.17, d * 0.36, steel)
    })
  }
}
