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

// Align simple stepped towers to the longest edge of each surveyed parcel.
// Long hotel slabs keep their aspect ratio, small ornate wings fall inside
// the setback. Individually modelled landmarks are excluded by the venue.
export function skyline(b, land, buildings, skip = () => false) {
  for (const { id, points, height } of buildings) {
    if (points.length < 3) continue
    let yaw = 0,
      longest = 0
    for (let i = 1; i < points.length; i++) {
      const dx = points[i][0] - points[i - 1][0],
        dz = points[i][1] - points[i - 1][1]
      const span = Math.hypot(dx, dz)
      if (span > longest) {
        yaw = -Math.atan2(dz, dx)
        longest = span
      }
    }
    const c = Math.cos(yaw),
      s = Math.sin(yaw)
    const xs = points.map(([x, z]) => x * c - z * s),
      zs = points.map(([x, z]) => x * s + z * c)
    const left = Math.min(...xs),
      right = Math.max(...xs),
      top = Math.min(...zs),
      bottom = Math.max(...zs)
    const u = (left + right) * 0.5,
      v = (top + bottom) * 0.5
    const x = u * c + v * s,
      z = -u * s + v * c
    if (skip(x, z, id)) continue
    const room = land.nearby(x, z).room
    const w = right - left,
      d = bottom - top
    const scale = Math.min(points.length < 9 ? 0.94 : 0.8, ((room - 3) * 2) / Math.hypot(w, d))
    if (scale < 0.39 || Math.min(w, d) * scale < 7) continue
    const y = land.height(x, z) - 2
    const tint = [
      [0.51, 0.63, 0.94],
      [0.93, 0.84, 0.72],
      [0.58, 0.89, 1.02],
    ]
    // The fourth atlas tile contains the grandstand crowd.
    const style = Math.floor(b.random() * tint.length)
    tower(b, x, y, z, w * scale, d * scale, height + 2, yaw, style, tint[style])
    if (height > 80) {
      b.group(x, y + height + 2, z, yaw, () => {
        const rim = style === 1 ? [1.32, 0.82, 0.39, 5] : [0.25, 0.62, 1.16, 5]
        for (const side of sides) {
          b.box(0, -1.7, side * (d * scale * 0.5 + 0.15), w * scale + 0.32, 0.37, 0.31, rim)
          b.box(side * (w * scale * 0.5 + 0.15), -1.7, 0, 0.32, 0.37, d * scale + 0.32, rim)
        }
        if (height > 140) {
          b.cyl(0, 7, 0, 0.31, 14, steel, 0.14, null, 6)
          b.oval(0, 14.18, 0, 0.3, 0.34, 0.3, [2.1, 0.017, 0.007, 5])
        }
      })
    }
  }
}
