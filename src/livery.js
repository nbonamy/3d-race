import { BufferGeometry, Float32BufferAttribute } from 'three'
import decals from './livery-decals.json' with { type: 'json' }

export const navy = [0.009, 0.029, 0.14, 27]
export const blue = [0.015, 0.12, 0.52, 27]
export const red = [0.88, 0.012, 0.035, 27]
export const yellow = [0.94, 0.60, 0.006, 8]
export const white = [0.96, 0.98, 1, 8]

// Flat vinyl triangles follow the body or tyre surface without a new texture
// or draw call. A small layer lift prevents overlapping logo colours flickering.
export function decal(b, name, surface, material) {
  for (const [layer, data] of decals[name].layers.entries()) {
    const g = new BufferGeometry()
    const positions = [], indices = [], vertices = new Map()
    const map = ([u, v]) => surface(u, v, layer * 0.00018)
    function vertex(uv) {
      const key = uv.map((n) => n.toFixed(7)).join(',')
      if (!vertices.has(key)) {
        vertices.set(key, positions.length / 3)
        positions.push(...map(uv))
      }
      return vertices.get(key)
    }
    function triangle(a, b, c, depth = 0) {
      const mid = (p, q) => p.map((v, i) => (v + q[i]) / 2)
      const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a)
      const pa = map(a), pb = map(b), pc = map(c)
      const error = (uv, p, q) => map(uv).some((v, i) => Math.abs(v - (p[i] + q[i]) / 2) > 0.001)
      // Subdivide only where the vinyl bends. Large logo triangles otherwise
      // cut through a convex nose/engine cover and disappear into the paint.
      if (depth < 5 && (error(ab, pa, pb) || error(bc, pb, pc) || error(ca, pc, pa))) {
        triangle(a, ab, ca, depth + 1)
        triangle(ab, b, bc, depth + 1)
        triangle(ca, bc, c, depth + 1)
        triangle(ab, bc, ca, depth + 1)
      } else indices.push(vertex(c), vertex(b), vertex(a))
    }
    for (let i = 0; i < data.indices.length; i += 3)
      triangle(...data.indices.slice(i, i + 3).map((j) => data.points[j]))
    g.setAttribute('position', new Float32BufferAttribute(positions, 3))
    g.setIndex(indices)
    g.computeVertexNormals()
    b.emit(g, material ?? (data.color === 'ffd300' ? yellow : red))
  }
}
