// Terraced stone houses and a bell tower in the valleys outside the racing line.
const slate = [0.078, 0.065, 0.069, 8],
  shutter = [0.04, 0.04, 0.045, 8],
  stone = [0.46, 0.375, 0.287, 8]
const windowLight = [0.85, 0.347, 0.099, 5]

export function village(b, x, z, peak, radius, yaw) {
  const random = b.random
  const level = (u, v) => peak - (peak + 24) * Math.pow(Math.hypot(u, v) / radius, 1.55)
  b.group(x, 0, z, yaw, () => {
    b.patch(
      84,
      13,
      (t, r) => {
        const a = 2 * Math.PI * t
        const u = Math.cos(a) * r * radius,
          v = Math.sin(a) * r * radius
        return [u, level(u, v) + r * (2.5 * Math.sin(6 * a) + 1.4 * Math.cos(21 * a) + random() * 1.8), v]
      },
      [0.086, 0.096, 0.065, 0],
    )
    function house(u, v, w, d, h, rotation) {
      const y = level(u, v) + h
      b.group(u, y, v, rotation, () => {
        const k = 0.58 + random() * 0.46
        b.box(0, -7, 0, w, 14, d, [0.43 * k, 0.35 * k, 0.28 * k, 8])
        for (const side of [-1, 1]) {
          b.box(0, 0.39, d * 0.25 * side, w + 0.44, 0.39, 0.58 * d, slate, 0, [side * 0.414, 0, 0])
          for (let j = 1; j < w - 1; j += 2.4) {
            b.box(
              j - w * 0.5,
              -1.47,
              side * (d * 0.5 + 0.022),
              0.83,
              1.31,
              0.048,
              random() < 0.26 ? windowLight : shutter,
            )
          }
        }
        b.box(w * 0.32, 0.99, -0.67, 0.67, 2.1, 0.69, stone)
      })
    }
    for (let row = 1; row <= 3; row++) {
      const count = Math.floor(2 * Math.PI * row * 0.87)
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * (i + random() * 0.17)) / count
        const r = 10.6 * row
        if (random() < 0.18) continue
        house(Math.sin(angle) * r, Math.cos(angle) * r, 6 + 3 * random(), 6.2, 5.1 + 3.4 * random(), angle)
      }
    }
    b.box(0, peak + 5, 0, 5.5, 16, 5.5, stone)
    for (let k = 0; k < 4; k++)
      b.group(0, peak + 10.8, 0, (k * Math.PI) / 2, () => {
        for (const side of [-1, 1]) {
          b.box(0.87 * side, 0, 2.762, 1.18, 2.4, 0.046, shutter)
          b.box(0.87 * side, -0.51, 2.811, 0.7, 1.3, 0.056, windowLight)
        }
      })
    b.box(0, peak + 13, 0, 6.17, 0.54, 6.17, slate)
    b.cyl(0, peak + 16.68, 0, 4.27, 7.37, slate, 0.24, [0, Math.PI / 4, 0], 4)
    b.rod([0, peak + 20, 0], [0, peak + 22, 0], 0.133, shutter)
  })
}
