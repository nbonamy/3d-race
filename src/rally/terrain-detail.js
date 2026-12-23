import { Box3 } from 'three'

// Keep every vertex along all four edges. A distant strip can meet a
// full-detail strip (or the other side of the road) without a crack.
function distantGrid(first, width, rows, columns) {
  const stride = width + 1
  const triangles = []
  for (let y = 0, next; y < rows; y = next) {
    next = y === 0 || y === rows - 1 ? y + 1 : Math.min(y + 4, rows - 1)
    for (let i = 1; i < columns.length; i++) {
      const left = columns[i - 1], right = columns[i]
      const a = first + y * stride + left, b = first + next * stride + left
      const c = b + right - left, d = a + right - left
      if (y === 0) {
        for (let j = a; j < d; j++) triangles.push(j, b, j + 1)
      } else if (left === 0) {
        for (let j = a; j < b; j += stride) triangles.push(j, j + stride, d)
      } else triangles.push(a, b, d)
      if (next === rows) {
        for (let j = b; j < c; j++) triangles.push(j, j + 1, d)
      } else if (right === width) {
        for (let j = d; j < c; j += stride) triangles.push(b, j + stride, j)
      } else triangles.push(b, c, d)
    }
  }
  return Uint32Array.from(triangles)
}

// The three surveyed grids are emitted first in the world. The detailed
// and distant indices both address their original vertices and textures.
export function terrainTiles({ road, banks }) {
  const tiles = []
  let base = 0
  for (const mesh of [road, ...banks]) {
    const { widthSegments: width, heightSegments: height } = mesh.parameters
    const { position } = mesh.attributes
    const columns = mesh === road ? [0, 3, 6, 9, 12, 15, 18] : [0, 5, 8, 10, 11, 12, 13, 14]
    for (let y = 0; y < height; y += 48) {
      const rows = Math.min(48, height - y)
      const a = y * (width + 1)
      const end = a + (rows + 1) * (width + 1)
      const bounds = new Box3().setFromArray(position.array.subarray(3 * a, 3 * end))
      const indices = new Uint32Array(mesh.index.array.subarray(6 * width * y, 6 * width * (y + rows)))
      for (let i = 0; i < indices.length; i++) indices[i] += base
      tiles.push({ bounds, indices, distant: distantGrid(base + a, width, rows, columns) })
    }
    base += position.count
  }
  return tiles
}
