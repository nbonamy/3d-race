import { Matrix4 } from 'three'
import { sides, steel, ink, ivory } from './raceway.js'

// Rotate the rim about its axle. Suspended cabins translate on the same
// circle but remain upright. Each item starts at its true park coordinates.
export function observationWheel(
  b,
  rotors,
  x,
  y,
  z,
  yaw,
  r,
  { count = 32, period = 600, paint = ivory, lights = [2.6, 0.126, 0.048, 5] } = {},
) {
  const width = r * 0.141,
    rise = r * 1.17
  const center = new Matrix4().makeRotationY(yaw).setPosition(x, y + rise, z)
  const inverse = center.clone().invert()
  const speed = (Math.PI * 2) / period
  const local = (fn) => b.group(x, y + rise, z, yaw, fn)
  local(() => {
    for (const side of sides) {
      for (const dir of sides)
        b.rod(
          [0, 0, side * width],
          [dir * r * 0.47, -rise - 2, side * width * 2.35],
          r * 0.024,
          paint,
          r * 0.051,
          9,
        )
      b.rod(
        [-0.42 * r, -rise * 0.88, side * 2.14 * width],
        [0.42 * r, -rise * 0.88, side * 2.14 * width],
        r * 0.021,
        paint,
      )
    }
    b.cyl(0, 0, 0, r * 0.087, 3.8 * width, ink, r * 0.087, [Math.PI / 2, 0, 0])
  })
  // The supports stay static. The rim and each cabin have independent poses.
  b = b.motion ?? b
  const rim = {
    position(time, mat) {
      return mat
        .makeRotationZ(time * speed)
        .premultiply(center)
        .multiply(inverse)
    },
  }
  rotors.push(rim)
  b.movable(rim, () =>
    local(() => {
      for (const k of sides) {
        b.ring(0, 0, k * width * 0.49, r, 0.012 * r, paint, [0, 0, 0], count * 2)
        b.ring(0, 0, k * width * 0.49, 0.918 * r, 0.009 * r, paint, [0, 0, 0], count * 2)
        b.ring(0, 0, k * width * 0.62, 0.99 * r, 0.006 * r, lights, [0, 0, 0], count * 2)
      }
      for (let i = 0; i < count; i++) {
        const a = (2 * Math.PI * i) / count
        const spoke = (a, f, z) => [r * f * Math.cos(a), r * f * Math.sin(a), z * width]
        for (const k of sides) {
          b.rod([0, 0, k * 1.2 * width], spoke(a, 0.92, 0.49 * k), 0.0035 * r, paint, 0.0035 * r, 4)
          b.rod(
            spoke(a, 1, k * 0.49),
            spoke(a + Math.PI / count, 0.92, k * 0.49),
            0.005 * r,
            paint,
            0.005 * r,
            4,
          )
        }
        b.rod(spoke(a, 1, -0.55), spoke(a, 1, 0.55), 0.013 * r, steel)
      }
    }),
  )
  for (let j = 0; j < count; j++) {
    const a = (j * Math.PI * 2) / count
    const cx = Math.cos(a) * r,
      cy = Math.sin(a) * r
    const cabin = {
      position(time, mat) {
        const u = a + time * speed,
          dx = r * Math.cos(u) - cx
        return mat.makeTranslation(dx * Math.cos(yaw), r * Math.sin(u) - cy, -dx * Math.sin(yaw))
      },
    }
    rotors.push(cabin)
    b.movable(cabin, () =>
      local(() => {
        const size = Math.min(3.2, r * 0.05)
        b.box(cx, cy - 1.42 * size, 0, 1.53 * size, 1.48 * size, size * 1.48, ink)
        for (const k of sides)
          b.box(cx, cy - (1.4 + k * 0.69) * size, 0, size * 1.66, size * 0.45, size * 1.6, paint)
        b.box(cx, cy - 0.29 * size, 0, size * 0.14, size * 0.64, size * 0.15, steel)
      }),
    )
  }
}
