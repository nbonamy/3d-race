import { BufferGeometry, Float32BufferAttribute, PlaneGeometry } from 'three'

// UVs refer to tools/trackside.js. Crowd and wire both use filtered coverage.
// The adjacent opaque rectangle gives the barriers their creases and seams.
export const tracksideMaterials = [
  { id: 6, texture: 'facades', alphaMode: 'blend', roughness: 0.88 },
  { id: 7, texture: 'facades', roughness: 0.68 },
]

export function wireUV(u, v, h) {
  return [(24 + 720 * u) / 2048, (490 - 468 * (1 - v) * Math.min(1, (h - 0.8) / 3.3)) / 3584]
}

// Tilt clusters towards approaching cars. Adjacent pairs overlap at grazing
// angles, leaving sky between heads without drawing a wall of flat stripes.
export function spectators(b, point, roof, narrow = false) {
  const corner = point(0, 0, 0),
    right = point(1, 0, 0),
    rear = point(0, 1, 0)
  const dx = right[0] - corner[0],
    dz = right[2] - corner[2]
  const width = Math.hypot(dx, dz)
  const depth = Math.hypot(rear[0] - corner[0], rear[2] - corner[2])
  const down = dx * (rear[2] - corner[2]) - dz * (rear[0] - corner[0]) > 0
  let seed = Math.floor(corner[0] * 757 + corner[1] * 157 + corner[2] * 937)
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const positions = [],
    uv = [],
    indices = []
  const rows = Math.max(1, Math.round(depth / 0.85))
  const columns = Math.max(1, Math.round(width / (narrow ? 1.18 : 2.45)))
  const people = Math.max(2, Math.round(width / columns / 0.58))
  const stairs = width > 6 && rand() < 0.32
  const margin = (stairs ? 0.83 : 0.1) / width
  // Back to front so another row shows through the gaps between spectators.
  for (let r = rows - 1; r >= 0; r--) {
    const row = Math.floor(rand() * 8)
    for (let i = 0; i < columns; i++) {
      const col = down ? i : columns - i - 1
      const start = Math.floor(rand() * (41 - people))
      const tilt = (0.37 + 0.28 * rand()) / rows
      const z = (r + 0.48 + 0.13 * (rand() - 0.5)) / rows
      const height = 1.65 + 0.3 * rand()
      const a = positions.length / 3
      for (const t of [0, 1])
        for (const u of [0, 1]) {
          const along = (col + u) / columns
          const v = down ? 1 - along : along
          positions.push(...point(0.5 * margin + (1 - margin) * v, z + tilt * (u - 0.5), t * height - 0.16))
          uv.push((24 + (start + u * people) * 50) / 2048, (1413 - row * 128 + 121 * t) / 3584)
        }
      indices.push(a, a + 1, a + 2, a + 2, a + 1, a + 3)
    }
  }
  const fans = new BufferGeometry()
  fans.setAttribute('position', new Float32BufferAttribute(positions, 3))
  fans.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  fans.setIndex(indices)
  fans.computeVertexNormals()
  const light = roof ? 1.17 : 1.49
  b.emit(fans, [light, light, 0.96 * light, 6])
  b.patch(
    1,
    rows * 2,
    (u, v) => {
      const step = Math.round(v * rows * 2)
      return point(u, Math.ceil(step / 2) / rows, step % 2 ? -(rear[1] - corner[1]) / rows : 0)
    },
    [0.105, 0.119, 0.14, 8],
  )
}

export function crowd(b, roof) {
  spectators(b, (u, v, h) => [(u - 0.5) * 11.96, 2.8 + 6.53 * v + h, 5.25 - 9.7 * v], roof, true)
  const rail = [0.24, 0.27, 0.3, 9]
  for (const x of [-5.79, 0, 5.79]) b.box(x, 3.3, 5.32, 0.052, 1, 0.05, rail)
  for (const y of [3.28, 3.78]) b.box(0, y, 5.32, 11.67, 0.044, 0.044, rail)
}

export function print(b, start, end, side, face, height, color) {
  const count = Math.ceil((end - start) / 4)
  const w = (end - start) / count
  for (let i = 0; i < count; i++) {
    const panel = new PlaneGeometry(1, 1, 8, 1)
    const { position, uv } = panel.attributes
    for (let n = 0; n < position.count; n++) {
      const u = uv.getX(n),
        v = uv.getY(n)
      position.setXYZ(n, ...face(start + w * (i + u), -0.035 + (height + 0.035) * v, 0.165))
      uv.setXY(n, (824 + 1160 * u) / 2048, (436 - 336 * (1 - v)) / 3584)
    }
    panel.computeVertexNormals()
    const shade = 1.1 + 0.044 * Math.sin(start + i * 7.07 + side)
    b.emit(panel, [color[0] * shade, color[1] * shade, color[2] * shade, 7])
  }
}
