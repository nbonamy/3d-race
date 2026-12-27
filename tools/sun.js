// node tools/sun.js. One world-space field of broken sunlight plus the
// elevation-derived cast shadows along the Turini stage.
import fs from 'node:fs'
import { maskBounds } from '../src/daylight.js'
import { PNG } from 'pngjs'
import { fileURLToPath } from 'node:url'
const publicDir = fileURLToPath(new URL('../public/', import.meta.url))
const smooth = (x) => {
  x = Math.max(0, Math.min(1, x))
  return (3 - 2 * x) * x * x
}
const mix = (a, b, t) => a + (b - a) * t
const hash = (x, z) => {
  let h = Math.imul(x, 1836311903) + Math.imul(z, -1640531527)
  h = Math.imul(h ^ (h >>> 15), 2246822507)
  h = Math.imul(h ^ (h >>> 13), 3266489909)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
function noise(x, z) {
  const i = Math.floor(x),
    j = Math.floor(z),
    a = smooth(x - i),
    b = smooth(z - j)
  return mix(mix(hash(i, j), hash(i + 1, j), a), mix(hash(i, j + 1), hash(i + 1, j + 1), a), b)
}
function cloud(x, z) {
  const u = x * 0.0035 - z * 0.00166 + 18.47,
    v = z * 0.005 + x * 0.00198 + 38.5
  const a = noise(u, v),
    b = noise(v * 2.18, u * 1.95),
    c = noise(u * 4.16 + 0.75 * a, v * 3.79),
    d = noise(v * 9.17 + 0.42 * a, u * 9.18)
  const bank = a * 0.55 + b * 0.266 + c * 0.13 + d * 0.054
  return smooth((bank - 0.394) / 0.163)
}
function relief(sun) {
  const { vertices, triangles, rim } = JSON.parse(fs.readFileSync(publicDir + 'maps/turini.json', 'utf8'))
  const len = Math.hypot(sun[0], sun[2]),
    ux = sun[0] / len,
    uz = sun[2] / len,
    slope = sun[1] / len
  const n = 3600,
    step = 5,
    mid = n / 2,
    weights = new Float32Array(n * n).fill(-1e8)
  const pos = (x, z) => [
    mid + ((x - 2500) * ux + (z - 400) * uz) / step,
    mid + ((z - 400) * ux - (x - 2500) * uz) / step,
  ]
  const points = []
  for (let i = 0; i < vertices.length; i += 3) {
    const [x, y] = pos(vertices[i] * 0.1, vertices[i + 2] * 0.1)
    points.push([x, y, vertices[i + 1] * 0.1 - slope * step * (x - mid)])
  }
  function tri(i, j, k) {
    const [ax, ay, ah] = points[i],
      [bx, by, bh] = points[j],
      [cx, cy, ch] = points[k]
    const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx))),
      x1 = Math.min(n - 1, Math.floor(Math.max(ax, bx, cx)))
    const y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy))),
      y1 = Math.min(n - 1, Math.floor(Math.max(ay, by, cy)))
    const det = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
    if (Math.abs(det) < 1e-8 || x1 < x0 || y1 < y0) return
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const u = ((x - ax) * (cy - ay) - (y - ay) * (cx - ax)) / det,
          v = ((y - ay) * (bx - ax) - (x - ax) * (by - ay)) / det
        if (u >= -1e-6 && v >= -1e-6 && u + v <= 1.000001) weights[y * n + x] = ah + u * (bh - ah) + v * (ch - ah)
      }
  }
  for (let i = 0; i < triangles.length; i += 3) tri(...triangles.slice(i, i + 3))
  for (let i = 0; i < rim - 1; i++) {
    const j = 2 * rim - 1 - i
    tri(i, i + 1, j)
    tri(i + 1, j - 1, j)
  }
  const visibility = new Float32Array(n * n)
  for (let row = 0; row < n * n; row += n) {
    let high = -1e9
    for (let x = n - 1; x >= 0; x--) {
      const h = weights[row + x]
      if (x + 8 < n) high = Math.max(high, weights[row + x + 8])
      visibility[row + x] = h < -1e7 ? 1 : 1 - smooth((high - h + 2) / 12)
    }
  }
  // The low sun is broader through the thin cloud. Filter the hard horizon in world space.
  for (let k = 0; k < 2; k++) {
    for (let z = 1; z < n - 1; z++)
      for (let p = z * n + 1; p < (z + 1) * n - 1; p++)
        weights[p] = 0.25 * (visibility[p - 1] + visibility[p + 1]) + 0.5 * visibility[p]
    for (let p = n + 1; p < n * n - n; p++) visibility[p] = 0.25 * (weights[p - n] + weights[p + n]) + 0.5 * weights[p]
  }
  return (x, z) => {
    const [i, j] = pos(x, z),
      a = Math.floor(i),
      b = Math.floor(j)
    if (a < 0 || b < 0 || a > n - 2 || b > n - 2) return 1
    const p = a + b * n
    return mix(
      mix(visibility[p], visibility[p + 1], i - a),
      mix(visibility[p + n], visibility[p + n + 1], i - a),
      j - b,
    )
  }
}
function bake(name, width, height, options) {
  const [origin, size] = maskBounds(name.replace(/-wet$/, ''))
  const { sun, cloudiness, offset = [0, 0] } = options,
    getSun = sun ? relief(sun) : () => 1
  const shade = (x, z) =>
    name === 'alpine'
      ? 1 -
        0.86 *
          smooth((6 - x + 12 * (noise(x * 0.019, z * 0.026) - 0.45)) / 38) *
          (1 - smooth((-x - 65) / 117)) *
          (1 - smooth((Math.abs(z + 755) - 42) / 62))
      : 1
  const sample = (x, z) => getSun(x, z) * shade(x, z) * (1 - cloudiness * (1 - cloud(x + offset[0], z + offset[1])))
  const png = new PNG({ width, height })
  for (let j = 0, p = 0; j < height; j++)
    for (let i = 0; i < width; i++) {
      const x = (i + 0.5) / width,
        z = (j + 0.5) / height,
        t = sample(x * size[0] + origin[0], z * size[1] + origin[1])
      const f = smooth(Math.min(x, z, 1 - x, 1 - z) * 18)
      png.data[p++] = png.data[p++] = png.data[p++] = Math.round(255 * mix(1, t, f))
      png.data[p++] = 255
    }
  const bytes = PNG.sync.write(png, { colorType: 0 })
  fs.writeFileSync(publicDir + 'light-' + name + '.png', bytes)
}

bake('clouds', 896, 896, { cloudiness: 0.61, offset: [100, 128] })
bake('turini', 2048, 1536, { sun: [-0.58, 0.82 * 0.669, 0.74], cloudiness: 0.44 })
bake('turini-wet', 2048, 1536, { sun: [-0.73, 0.083, 0.46], cloudiness: 0.42 })
bake('alpine', 768, 1152, { cloudiness: 0.86 })
bake('argentiera', 768, 640, { cloudiness: 0.88 })
bake('ruuhimaki', 768, 896, { cloudiness: 0.67, offset: [-400, 0] })
