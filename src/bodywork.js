// Smooth metre-scale body sections. Shape-preserving Hermite interpolation
// prevents overshoot at wheel arches and keeps highlights continuous.
export const mix = (a, b, t) => a + (b - a) * t
export const clamp01 = (x) => Math.max(0, Math.min(1, x))
export const bell = (x, w) => Math.exp(-(x * x) / (w * w))
export function section(rows, z) {
  const n = rows.length - 1
  if (z <= rows[0][0]) return rows[0]
  if (z >= rows[n][0]) return rows[n]
  let i = 0
  while (rows[i + 1][0] < z) i++
  const a = rows[i], b = rows[i + 1], p = rows[Math.max(0, i - 1)], q = rows[Math.min(n, i + 2)]
  const d = b[0] - a[0], t = (z - a[0]) / d, t2 = t * t, t3 = t2 * t
  return a.map((v, k) => {
    if (!k) return z
    const m = (b[k] - v) / d, left = i ? (v - p[k]) / (a[0] - p[0]) : m, right = i + 1 < n ? (q[k] - b[k]) / (q[0] - b[0]) : m
    const slope = (x, y) => x * y <= 0 ? 0 : 2 * x * y / (x + y)
    return (2 * t3 - 3 * t2 + 1) * v + (t3 - 2 * t2 + t) * d * slope(left, m) + (-2 * t3 + 3 * t2) * b[k] + (t3 - t2) * d * slope(m, right)
  })
}
export function airfoil(b, span, chord, y, z, material, sweep = 0, arch = 0) {
  b.patch(48, 20, (u, v) => {
    const x = (u - 0.5) * span, a = v * Math.PI * 2
    return [x, y + 0.022 * Math.sin(a) - 0.035 * Math.cos(a) + arch * (2 * x / span) ** 2, z + Math.cos(a) * chord / 2 + sweep * (2 * x / span) ** 2]
  }, material)
}
