import { PlaneGeometry } from 'three'

// The same projection is used over adjacent panels so a stripe can wrap
// continuously around a flare. Pixel coordinates start at the upper left.
export function wrap(b, columns, rows, surface, chart) {
  const panel = new PlaneGeometry(1, 1, columns, rows)
  const { position, uv } = panel.attributes
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i), v = 1 - uv.getY(i)
    const p = surface(u, v)
    position.setXYZ(i, ...p)
    const [x, y] = typeof chart === 'function'
      ? chart(...p, u, v)
      : [chart[0] + chart[2] * u, chart[1] + chart[3] * v]
    uv.setXY(i, x / 2048, 1 - y / 2048)
  }
  panel.computeVertexNormals()
  b.emit(panel, [1, 1, 1, 14])
}
