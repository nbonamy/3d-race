import { PlaneGeometry } from 'three'
import markings from './markings.json' with { type: 'json' }

export function lettering(b, text, x, y, z, height, mat, pitch = 0, roll = 0) {
  const area = markings[text]
  const g = new PlaneGeometry(area.ratio * height * 1.1, height * 1.32)
  const uv = g.attributes.uv
  for (let n = 0; n < 4; n++) {
    uv.setXY(n, (area.x + uv.getX(n) * area.w) / 3072, 1 - (area.y + 128 * (1 - uv.getY(n))) / 1024)
  }
  g.rotateX(pitch).rotateZ(roll).translate(x, y, z)
  b.emit(g, [mat[0], mat[1], mat[2], 25])
}

// Lay vinyl against an existing curved panel in its own local coordinates.
export function wrapLettering(b, text, surface, mat, cols = 16, rows = 6) {
  const area = markings[text]
  const g = new PlaneGeometry(1, 1, cols, rows)
  const { uv, position } = g.attributes
  for (let n = 0; n < uv.count; n++) {
    const u = uv.getX(n),
      v = uv.getY(n)
    position.setXYZ(n, ...surface(u, v))
    uv.setXY(n, (area.x + u * area.w) / 3072, 1 - (area.y + 128 * (1 - v)) / 1024)
  }
  g.computeVertexNormals()
  b.emit(g, [mat[0], mat[1], mat[2], 25])
}
