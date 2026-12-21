import { Shape, ShapeGeometry } from 'three'
import { steel, ivory, ink } from './raceway.js'

export const waterMaterials = {
  textures: { lake: 'lake.png' },
  surfaces: [
    {
      id: 22,
      texture: 'lake',
      projection: 'xz',
      tileSize: 46,
      roughness: 0.22,
      relief: 0.075,
      reflection: 0.52,
    },
  ],
}

export function lakes(features, level, color = [0.13, 0.34, 0.45, 22]) {
  const basins = features.map(({ points }) => {
    const xs = points.map((p) => p[0]),
      zs = points.map((p) => p[1])
    const left = Math.min(...xs),
      right = Math.max(...xs),
      top = Math.min(...zs),
      bottom = Math.max(...zs)
    return {
      points,
      inside(x, z) {
        if (x < left || x > right || z < top || z > bottom) return false
        let hit = false
        for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
          const [a, b] = points[i],
            [c, d] = points[j]
          if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) hit = !hit
        }
        return hit
      },
    }
  })
  return {
    contains: (x, z) => basins.some((f) => f.inside(x, z)),
    level,
    build(b) {
      for (const { points } of basins) {
        const outline = new Shape()
        outline.moveTo(points[0][0], -points[0][1])
        for (let i = 1; i < points.length; i++) outline.lineTo(points[i][0], -points[i][1])
        b.emit(new ShapeGeometry(outline).rotateX(-Math.PI / 2).translate(0, level, 0), color)
        b.patch(
          1,
          points.length,
          (u, v) => {
            const [x, z] = points[Math.round(v * points.length) % points.length]
            return [x, level + 0.095 - u * 3.1, z]
          },
          [0.19, 0.213, 0.178, 0],
        )
      }
    },
  }
}

export function dinghy(b, x, y, z, yaw, sail) {
  b.group(x, y, z, yaw, () => {
    b.oval(0, 0.15, 0, 1.31, 0.45, 3.8, ivory)
    b.box(0, 0.67, 0.22, 1.42, 0.61, 2.13, steel)
    b.cyl(0, 5, -0.35, 0.067, 10, ivory, 0.046, null, 6)
    b.rod([0, 8.8, -0.35], [0, 0.44, 3.35], 0.029, ink)
    if (sail) b.patch(1, 1, (u, v) => [0, 1.42 + v * 7.72, -0.3 + u * (1 - v) * 3.1], sail)
  })
}
