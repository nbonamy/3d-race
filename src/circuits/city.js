import { panel, steel, ink, ivory, sides } from './raceway.js'

// A four-sided shell built out of regular bays. Each tier can be set back
// independently to form an office crown, podium or rooftop plant.
export function tower(b, x, y, z, w, d, h, yaw, kind = 2, tint = [1, 1, 1]) {
  b.group(x, y, z, yaw, () => {
    b.box(0, h * 0.5 - 1, 0, w, h + 2, d, steel)
    const rows = Math.ceil(h / 26)
    for (const k of sides)
      for (const [angle, length, offset] of [
        [(Math.PI * k) / 2, d, w * 0.5],
        [k < 0 ? Math.PI : 0, w, d * 0.5],
      ]) {
        b.group(0, 0, 0, angle, () => {
          const cols = Math.ceil(length / 32)
          for (let i = 0; i < cols; i++)
            for (let j = 0; j < rows; j++) {
              panel(
                b,
                kind,
                length * ((i + 0.5) / cols - 0.5),
                (h * (j + 0.5)) / rows,
                offset + 0.09,
                length / cols,
                h / rows,
                Math.min(8, Math.ceil(length / cols / 4)),
                Math.ceil(h / rows / 3.5),
                tint,
              )
            }
        })
      }
    b.box(0, h + 0.25, 0, w + 0.57, 0.55, d + 0.57, ivory)
    b.box(-w * 0.1, h + 1.49, -d * 0.13, w * 0.54, 2.7, d * 0.42, ink)
  })
}
export function towers(b, land, x, z, width, depth, count, peak) {
  for (let i = 0; i < count; i++) {
    const u = b.random(),
      v = b.random()
    const xx = x + width * (u - 0.5),
      zz = z + depth * (v - 0.5)
    const w = 17 + b.random() * 21,
      d = 18 + b.random() * 19
    if (land.nearby(xx, zz).room < Math.hypot(w, d) * 0.51 + 20) continue
    const h = (0.19 + 0.78 * b.random() ** 1.49) * peak
    const shade = 0.68 + b.random() * 0.75
    const yaw = (Math.round(b.random() * 6) * Math.PI) / 12
    tower(b, xx, land.height(xx, zz) - 2, zz, w, d, h, yaw, i % 3, [shade, shade, shade * 1.03])
    if (i % 5 === 0) b.cyl(xx, h, zz, 0.17, 28, steel, 0.091, null, 6)
  }
}
