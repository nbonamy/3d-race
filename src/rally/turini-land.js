import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three'
import { at, circuit, halfWidthAt, length } from '../track.js'
import { vegetation } from '../circuits/alpine.js'
import { landscapeSection } from '../scenery.js'
import { noise } from './ground.js'
import { smooth } from './gravel.js'

// Reuse the same vertices for the shoulders and the cut in the mountainside.
// Left bank runs uphill, then the right bank returns to the start.
export function bankPoint(map, s, side) {
  const d = (s + 48) / 4
  const i = 3 * (side < 0 ? Math.floor(d) : 2 * map.rim - 1 - Math.floor(d))
  const p = new Vector3().fromArray(map.vertices, i)
  if (d % 1) p.lerp(new Vector3().fromArray(map.vertices, i - 3 * side), d % 1)
  p.multiplyScalar(0.1)
  p.y -= circuit.altitude
  return p
}

// Size crowns against both legs of a hairpin. A two-metre sampling interval
// adds less than 15 cm to the apparent clearance at the road edge.
function plantingSpace() {
  const cells = new Map()
  const key = (x, z) => Math.floor(x / 24) * 65536 + Math.floor(z / 24)
  for (let s = -48; s <= length + 116; s += 2) {
    const { x, z } = at(s)
    const r = halfWidthAt(s) + 0.64
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const k = key(x, z) + i * 65536 + j
        if (!cells.has(k)) cells.set(k, [])
        cells.get(k).push({ x, z, r })
      }
  }
  return (p) => {
    let gap = 12
    const nearby = cells.get(key(p.x, p.z))
    if (nearby)
      for (const { x, z, r } of nearby) {
        const d2 = (p.x - x) ** 2 + (p.z - z) ** 2
        if (d2 < (r + gap) ** 2) gap = Math.sqrt(d2) - r
      }
    return 2 * gap
  }
}

// Split on material boundaries only. Keeping common normals across these
// boundaries preserves the relief of the original IGN elevation surface.
function surface(b, positions, normals, faces, id) {
  const pos = [],
    norm = [],
    indices = [],
    vertices = new Map()
  for (const i of faces) {
    if (!vertices.has(i)) {
      vertices.set(i, vertices.size)
      pos.push(positions[3 * i], positions[3 * i + 1], positions[3 * i + 2])
      norm.push(normals[3 * i], normals[3 * i + 1], normals[3 * i + 2])
    }
    indices.push(vertices.get(i))
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new Float32BufferAttribute(norm, 3))
  g.setIndex(indices)
  b.emit(g, [1, 1, 1, id])
  const color = g.attributes.pigment
  for (let i = 0; i < color.count; i++) {
    const x = pos[i * 3],
      y = pos[i * 3 + 1] + circuit.altitude,
      z = pos[i * 3 + 2]
    const up = norm[i * 3 + 1]
    const broad = noise(x * 0.021, z * 0.024)
    const fine = noise(z * 0.291, x * 0.21)
    const shade = 0.83 + 0.29 * broad + 0.21 * fine
    const field = smooth((broad * 0.6 + fine * 0.34 + 0.58 * up - 0.55) * 1.6)
    const dry = (0.55 * field + 0.12) * (1.3 + 0.72 * fine)
    // Both maps meet at the same vertex. Match their average linear
    // reflectance there so the shapes of the terrain triangles disappear.
    const outcrop = smooth((0.75 - up) * 2.18 + 0.17 * fine)
    const bare = Math.max(outcrop, smooth((y - 1510 + fine * 94) / 367))
    const r = (0.83 + dry * 1.7) * (1 - bare) + 4.65 * bare
    const g = (0.86 + 0.47 * dry) * (1 - bare) + 2.36 * bare
    const b = (0.95 + 0.38 * dry) * (1 - bare) + 3.27 * bare
    if (id === 23) {
      // Snow settles on the upper shelves, leaving the steep faces bare.
      const snow = smooth((y - 1650 - (1 - up) * 550 + 140 * fine) / 310)
      color.setXYZ(
        i,
        shade * r * 0.203 + 3.1 * snow,
        shade * g * 0.373 + 3.6 * snow,
        shade * b * 0.261 + 4.4 * snow,
      )
    } else {
      color.setXYZ(i, shade * r, shade * g, shade * b)
    }
  }
}

export function mountains(b, map) {
  const { vertices, triangles, rim } = map
  const pos = Float32Array.from(vertices, (v, i) => v * 0.1 - (i % 3 === 1 ? circuit.altitude : 0))
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setIndex(triangles)
  g.computeVertexNormals()
  const normal = g.attributes.normal.array
  const cover = { 21: [], 22: [], 23: [] }
  const firs = [
    [0.57, 0.76, 0.83],
    [0.76, 0.91, 0.87],
    [0.58, 0.69, 0.58],
  ].map((t) => vegetation(b, true, t))
  // The three Mediterranean crowns replace the branch strip in the
  // upper right of the spruce atlas. The bottom row is still for cars.
  const crowns = [
    [0.82, 1, 0.86],
    [0.57, 0.76, 0.76],
  ].map((t) => vegetation(b, false, t, true))
  const bushes = vegetation(b, false, [0.67, 0.81, 0.78])
  const planted = new Set()
  const space = plantingSpace()

  for (let i = 0; i < triangles.length; i += 3) {
    const u = triangles[i],
      v = triangles[i + 1],
      w = triangles[i + 2]
    const x = pos[u * 3],
      y = pos[u * 3 + 1],
      z = pos[u * 3 + 2]
    const up = (normal[u * 3 + 1] + normal[v * 3 + 1] + normal[w * 3 + 1]) / 3
    const size = Math.max(
      Math.abs(x - pos[v * 3]),
      Math.abs(z - pos[v * 3 + 2]),
      Math.abs(x - pos[w * 3]),
      Math.abs(z - pos[w * 3 + 2]),
    )
    const village = x < 640 && z > -80 && z < 430
    const steep = up < 0.48 || (size < 22 && up < 0.58)
    const bore = x > 1045 && x < 1115 && z > 768 && z < 858
    const rock = steep || bore || y + circuit.altitude > 1770 + 145 * noise(x * 0.029, z * 0.031)
    cover[rock ? 23 : size < 12 ? 21 : 22].push(u, v, w)
    if (size > 64 || up < 0.49 || y > 1140 || u < 2 * rim || planted.has(u)) continue
    planted.add(u)
    if (village && b.random() > 0.32) continue
    const n = Math.min(7, Math.ceil(size / 6))
    for (let j = 0; j < n; j++) {
      const a = j ? b.random() * 0.72 : 0
      const d = j ? b.random() * (1 - a) : 0
      const sample = (k) => (1 - a - d) * pos[3 * u + k] + a * pos[3 * v + k] + d * pos[3 * w + k]
      const p = { x: sample(0), y: sample(1) - 0.37, z: sample(2) }
      const density = noise(p.x * 0.081, p.z * 0.08) + 0.36 * noise(p.z * 0.17, p.x * 0.21)
      if (density < -0.41 || b.random() > 0.72 + 0.28 * density) continue
      const r = b.random()
      const width = space(p)
      if (width < 1.8) continue
      const h = Math.min(width, (7 + 15 * b.random()) * (size < 11 ? 0.61 : 1))
      const high = smooth((p.y + circuit.altitude - 980) / 530)
      if (h < 4 || (size < 10 && r < 0.48)) {
        const height = Math.min(width / 1.82, 1.24 + 1.55 * b.random())
        bushes.plant(p, 3, 1.81 * height, height)
      } else if (r < 0.85 - 0.7 * high) {
        const species = r < 0.24 ? 6 : r < 0.56 ? 4 : 5
        crowns[Math.floor(b.random() * 2)].plant(p, species, h * (0.69 + 0.25 * b.random()), h * 0.87)
      } else {
        firs[Math.floor(b.random() * 3)].plant(
          p,
          Math.floor(b.random() * 3),
          h * (0.47 + 0.22 * b.random()),
          h,
        )
      }
    }
  }
  b.section(landscapeSection, () => {
    for (const id of [21, 22, 23]) surface(b, pos, normal, cover[id], id)
  })
  for (const trees of [...firs, ...crowns, bushes]) trees.finish()
}
