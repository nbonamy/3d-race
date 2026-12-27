import { Matrix4, Vector3 } from 'three'
import { clamp } from './race.js'
export const lensCapacity = 48

// Small beads cling until the airflow pulls them away from the optical centre.
export function lens(random = Math.random) {
  let drops = [],
    carry = 0,
    last = null,
    angle = 0
  const toGlass = new Matrix4(),
    origin = new Vector3(),
    ray = new Vector3()
  return (scene, speed, dt, visible, cabin = null) => {
    if (cabin !== last) {
      drops.length = 0
      angle = cabin?.bladeAngle ?? 0
      last = cabin
    }
    if (!visible) {
      drops = []
      carry = 0
      scene.setLensDrops?.([])
      return
    }
    const airflow = clamp(speed / 55, 0, 1)
    // Unproject drops onto the physical plane of the wiper. Use the full
    // interval between strokes, so a fast blade cannot skip drops at 30 Hz.
    const min = cabin && Math.min(cabin.bladeAngle, angle) - 0.035
    const max = cabin && Math.max(cabin.bladeAngle, angle) + 0.035
    if (cabin) {
      const { camera } = scene
      camera.updateMatrixWorld()
      toGlass.multiplyMatrices(cabin.frame, cabin.bladePivot).invert().multiply(camera.matrixWorld)
      origin.setFromMatrixPosition(toGlass)
      toGlass.multiply(camera.projectionMatrixInverse)
      angle = cabin.bladeAngle
    }
    const onGlass = (x, y) => {
      if (!cabin) return true
      ray
        .set(2 * x - 1, 2 * y - 1, 0)
        .applyMatrix4(toGlass)
        .sub(origin)
      if (ray.z >= 0) return false
      ray.multiplyScalar(-origin.z / ray.z).add(origin)
      // Stay within the glass. Leave the inside mirror, pillars and dash dry.
      const offset = ray.x + cabin.bladePivot.elements[12] + cabin.eye[0]
      if (
        ray.y < 0.074 ||
        ray.y > 0.658 * cabin.glass ||
        Math.abs(offset) > (cabin.id === 'tr010' ? 0.439 : 0.753) - 0.24 * ray.y
      )
        return false
      if (cabin.id !== 'tr010' && x > 0.54 && x < 0.88 && y > 0.722) return false
      const a = Math.atan2(ray.y, ray.x),
        r = ray.length()
      return r > cabin.bladeLength || r < 0.32 * cabin.bladeLength || a < min || a > max
    }
    carry += dt * (cabin ? 92 + 110 * airflow : 8 + 23 * airflow)
    while (carry >= 1) {
      carry--
      const x = random(),
        y = random()
      if (drops.length >= lensCapacity || (!cabin && Math.abs(x - 0.5) < 0.2 && y > 0.133 && y < 0.71)) continue
      const size = cabin ? 0.003 + 0.014 * random() ** 3 : 0.005 + 0.031 * random() ** 3
      drops.push({
        x,
        y,
        size,
        aspect: 0.78 + random() * 0.42,
        age: 0,
        lifetime: 0.48 + 1.36 * random(),
        opacity: 0,
      })
    }
    for (const d of drops) {
      d.age += dt
      const slip = Math.max(0, d.age / d.lifetime - 0.62) ** 2 * airflow
      d.x += (d.x - 0.5) * slip * dt * 7
      d.y += ((d.y - 0.56) * slip * 5 - d.size * 0.48) * dt
      d.opacity = 0.58 * clamp(d.age * 16, 0, 1) * clamp((d.lifetime - d.age) * 3.2, 0, 1)
    }
    drops = drops.filter((d) => d.age < d.lifetime && d.x > 0 && d.x < 1 && d.y > 0 && d.y < 1 && onGlass(d.x, d.y))
    scene.setLensDrops?.(drops)
  }
}
